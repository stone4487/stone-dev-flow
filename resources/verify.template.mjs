#!/usr/bin/env node
/**
 * 项目中立交付门禁脚本模板（Cross-Agent Verify Gate）
 *
 * 任何 Agent（Antigravity / Claude Code / Cursor / Codex / Gemini CLI）
 * 以及 Antigravity Stop Hook 都会自动调用本脚本。
 * 退出码 0 = 放行交付；非 0 = 拦截打回。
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

// 1. 检查所有 .js/.mjs 源码语法（可按项目目录调整）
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

// 2. 检查工作区无意外副本/临时垃圾文件
check('无多余副本/临时文件', () => {
  const junk = /(副本| - Copy|\scopy\b|\.bak$|\.tmp$|\.old$)/i;
  for (const entry of fs.readdirSync(root)) {
    if (junk.test(entry)) {
      throw new Error(`发现疑似垃圾副本文件：${entry}`);
    }
  }
});

// 3. 如项目配置了 package.json 的 test/build，按需开启（取消注释即可）
// check('单元测试 (npm test)', () => {
//   const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
//   const res = spawnSync(npmCmd, ['test'], { cwd: root, encoding: 'utf8', timeout: 30000 });
//   if (res.status !== 0) throw new Error(res.stderr || res.stdout || `exit ${res.status}`);
// });

// 4. 在此追加你的核心 CUJ 真实端到端断言（例如 Playwright / 关键接口 / 页面非空断言）
// check('核心 CUJ 真实入口验收', () => { ... });

if (errors.length > 0) {
  console.error(`\n[GATE BLOCKED] 共 ${errors.length} 项未通过，禁止交付。`);
  process.exit(1);
}

console.log('\n[GATE PASSED] 所有交付门禁已通过。');
