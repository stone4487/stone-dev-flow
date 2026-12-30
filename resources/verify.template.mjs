#!/usr/bin/env node
/**
 * 项目中立交付门禁脚本模板（Cross-Agent Verify Gate · 支持 scripts/checks/*.check.mjs 自生长）
 *
 * 任何 Agent（Antigravity / Claude Code / Cursor / Codex / Gemini CLI）
 * 以及 Antigravity Stop Hook 都会自动调用本脚本。
 * 退出码 0 = 放行交付；非 0 = 拦截打回。
 *
 * 自生长用法：每完成一个核心功能或修好一个真 Bug，只需在 scripts/checks/ 下放一个
 * `xx-xxx.check.mjs`（失败时抛错或非 0 退出），本脚本会自动发现并执行，无需手动改主脚本。
 *
 * 用法：node scripts/verify.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const errors = [];

function check(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  [FAIL] ${name}: ${msg}`);
    errors.push(`${name}: ${msg}`);
  }
}

console.log('=== stone-dev-flow 项目交付门禁检查 ===');

// 1. 基础基线：检查源码 JS/MJS 语法
check('JS/MJS 语法检查', () => {
  const dirs = ['src', 'scripts', 'bridge'].filter((d) => fs.existsSync(path.join(root, d)));
  for (const dir of dirs) {
    const stack = [path.join(root, dir)];
    while (stack.length) {
      const cur = stack.pop();
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
        const full = path.join(cur, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (/\.(m?js|cjs)$/.test(entry.name)) {
          const res = spawnSync(process.execPath, ['--check', full], { encoding: 'utf8' });
          if (res.status !== 0) {
            throw new Error(`${path.relative(root, full)}\n${res.stderr || res.stdout}`);
          }
        }
      }
    }
  }
});

// 2. 基础基线：检查工作区无意外副本/临时垃圾文件
check('无多余副本/临时文件', () => {
  const junk = /(副本| - Copy|\scopy\b|\.bak$|\.tmp$|\.old$)/i;
  for (const entry of fs.readdirSync(root)) {
    if (junk.test(entry)) {
      throw new Error(`发现疑似垃圾副本文件：${entry}`);
    }
  }
});

// 3. 自生长业务与 CUJ 断言插件：自动发现并执行 scripts/checks/*.check.mjs
const checksDir = path.join(root, 'scripts', 'checks');
let checkFiles = [];
if (fs.existsSync(checksDir) && fs.statSync(checksDir).isDirectory()) {
  checkFiles = fs
    .readdirSync(checksDir)
    .filter((f) => f.endsWith('.check.mjs') || f.endsWith('.check.js'))
    .sort();
  for (const file of checkFiles) {
    check(`业务门禁 [${file}]`, () => {
      const res = spawnSync(process.execPath, [path.join(checksDir, file)], {
        cwd: root,
        encoding: 'utf8',
        timeout: 30000
      });
      if (res.status !== 0) {
        throw new Error(((res.stderr || res.stdout || '').trim()) || `exit ${res.status}`);
      }
    });
  }
}
if (checkFiles.length === 0) {
  console.log('  [INFO] scripts/checks/ 暂无业务断言：每完成 1 个核心功能或修 1 个真 Bug，请顺手新增 *.check.mjs');
}

if (errors.length > 0) {
  console.error(`\n[GATE BLOCKED] 共 ${errors.length} 项未通过，禁止交付。`);
  process.exit(1);
}

console.log('\n[GATE PASSED] 所有交付门禁已通过。');
