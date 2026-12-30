#!/usr/bin/env node
/**
 * 7 场景自动化实测：验证 Stop 生命周期门禁拦截、项目 verify 校验、防死循环安全阀与 init-project 初始化
 * 用法：node scripts/test-stop-gate.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';

const hookScript = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'stone-dev-flow', 'hooks', 'stop-gate.mjs');
const initScript = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'stone-dev-flow', 'scripts', 'init-project.mjs');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-gate-test-'));
const artDir = path.join(tmpDir, '.art');
fs.mkdirSync(artDir, { recursive: true });

function runHook(payload) {
  const res = spawnSync(process.execPath, [hookScript], {
    input: JSON.stringify(payload),
    encoding: 'utf8'
  });
  if (res.status !== 0) {
    throw new Error(`Hook exited ${res.status}: ${res.stderr || res.stdout}`);
  }
  return JSON.parse(res.stdout.trim());
}

try {
  execFileSync('git', ['init'], { cwd: tmpDir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpDir });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir });
  fs.writeFileSync(path.join(tmpDir, 'app.js'), 'console.log(1);\n');
  execFileSync('git', ['add', '-A'], { cwd: tmpDir });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: tmpDir, stdio: 'ignore' });

  const basePayload = {
    conversationId: 'conv-test-1',
    cwd: tmpDir,
    artifactDirectoryPath: artDir,
    terminationReason: 'NO_TOOL_CALL',
    continuationActive: false
  };

  // Case A: Clean repo (pure Q&A)
  const rA = runHook(basePayload);
  if (rA.decision) throw new Error('Case A failed: ' + JSON.stringify(rA));
  console.log('[PASS] Case A: 纯问答无代码改动 -> 毫秒级放行 {}');

  // Case B: Broken JS syntax
  fs.writeFileSync(path.join(tmpDir, 'app.js'), 'const x = ;\n');
  const rB = runHook(basePayload);
  if (rB.decision !== 'continue' || !rB.reason.includes('JS 语法错误')) {
    throw new Error('Case B failed: ' + JSON.stringify(rB));
  }
  console.log('[PASS] Case B: 故意留 JS 语法错误 -> Stop Hook 成功拦截 (第 1/2 次打回)');

  // Case C: Fixed JS + failing scripts/verify.mjs
  fs.writeFileSync(path.join(tmpDir, 'app.js'), 'const x = 42;\n');
  fs.mkdirSync(path.join(tmpDir, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, 'scripts', 'verify.mjs'), "console.error('CUJ button broken'); process.exit(1);\n");
  const rC = runHook({ ...basePayload, continuationActive: true });
  if (rC.decision !== 'continue' || !rC.reason.includes('第 2/2 次打回') || !rC.reason.includes('CUJ button broken')) {
    throw new Error('Case C failed: ' + JSON.stringify(rC));
  }
  console.log('[PASS] Case C: 项目 verify.mjs 失败 -> Stop Hook 成功拦截 (第 2/2 次打回)');

  // Case D: Hit retry cap (2/2) -> must release so AI does not infinite-loop
  const rD = runHook({ ...basePayload, continuationActive: true });
  if (rD.decision) throw new Error('Case D failed (infinite loop cap): ' + JSON.stringify(rD));
  console.log('[PASS] Case D: 达到 2 次打回上限 -> 防死循环安全阀放行');

  // Case E: New turn + passing verify.mjs + untracked junk copy file
  fs.writeFileSync(path.join(tmpDir, 'scripts', 'verify.mjs'), "console.log('all green'); process.exit(0);\n");
  fs.writeFileSync(path.join(tmpDir, 'app_副本.js'), 'console.log(1);\n');
  const rE = runHook({ ...basePayload, continuationActive: false });
  if (rE.decision !== 'continue' || !rE.reason.includes('副本')) {
    throw new Error('Case E failed: ' + JSON.stringify(rE));
  }
  console.log('[PASS] Case E: 意外生成副本垃圾文件 -> Stop Hook 成功拦截');

  // Case F: Clean junk file + passing verify.mjs -> GREEN LIGHT
  fs.unlinkSync(path.join(tmpDir, 'app_副本.js'));
  const rF = runHook({ ...basePayload, continuationActive: true });
  if (rF.decision) throw new Error('Case F failed: ' + JSON.stringify(rF));
  console.log('[PASS] Case F: 修复并清理完毕 -> 门禁全绿放行 {}');

  // Case G: init-project.mjs scaffolds 6 files cleanly
  const initDir = path.join(tmpDir, 'new-proj');
  execFileSync(process.execPath, [initScript, initDir, '--mode', 'new'], { stdio: 'pipe' });
  for (const f of ['AGENTS.md', 'CLAUDE.md', 'scripts/verify.mjs', 'PROJECT_PROFILE.md', 'CONTRACTS.md', 'TASKS.md']) {
    if (!fs.existsSync(path.join(initDir, f))) throw new Error('init-project missing ' + f);
  }
  console.log('[PASS] Case G: init-project.mjs 新项目 6 件套初始化全部通过');

  // Case H: Non-git workspace with verify.mjs -> passes once, skips on pure Q&A, re-runs on code change
  const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-nongit-test-'));
  const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stone-subproj-test-'));
  try {
    const markerFile = path.join(nonGitDir, '.verify-ran-count');
    fs.mkdirSync(path.join(nonGitDir, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(nonGitDir, 'app.js'), 'export const v = 1;\n');
    fs.writeFileSync(
      path.join(nonGitDir, 'scripts', 'verify.mjs'),
      `import fs from 'node:fs'; const f = ${JSON.stringify(markerFile)}; const n = fs.existsSync(f) ? Number(fs.readFileSync(f,'utf8')) : 0; fs.writeFileSync(f, String(n+1));\n`
    );
    const ngPayload = { ...basePayload, conversationId: 'conv-nongit', cwd: nonGitDir, continuationActive: false };
    const rH1 = runHook(ngPayload);
    if (rH1.decision || fs.readFileSync(markerFile, 'utf8') !== '1') {
      throw new Error('Case H1 failed: expected initial verify run');
    }
    const rH2 = runHook(ngPayload);
    if (rH2.decision || fs.readFileSync(markerFile, 'utf8') !== '1') {
      throw new Error('Case H2 failed: expected instant skip when no code changed in non-git dir');
    }
    fs.writeFileSync(path.join(nonGitDir, 'app.js'), 'export const v = 222;\n');
    const rH3 = runHook(ngPayload);
    if (rH3.decision || fs.readFileSync(markerFile, 'utf8') !== '2') {
      throw new Error('Case H3 failed: expected verify re-run after code change in non-git dir');
    }
    console.log('[PASS] Case H: 非 Git 目录纯问答秒跳过、改代码后自动重跑门禁');

    // Case I: Nested 1st-level subproject auto-discovery when workspace root has no scripts/verify.mjs
    const subProj = path.join(parentDir, 'sub-app');
    fs.mkdirSync(path.join(subProj, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(subProj, 'scripts', 'verify.mjs'), "console.error('sub-app gate fail'); process.exit(1);\n");
    const rI = runHook({ ...basePayload, conversationId: 'conv-subproj', cwd: parentDir, continuationActive: false });
    if (rI.decision !== 'continue' || !rI.reason.includes('sub-app/scripts/verify.mjs') || !rI.reason.includes('sub-app gate fail')) {
      throw new Error('Case I failed: ' + JSON.stringify(rI));
    }
    console.log('[PASS] Case I: 多子项目工作区自动探测一级子目录 scripts/verify.mjs 并拦截');
  } finally {
    fs.rmSync(nonGitDir, { recursive: true, force: true });
    fs.rmSync(parentDir, { recursive: true, force: true });
  }

  console.log('\n=== ALL 9 STOP-GATE TESTS PASSED ===');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
