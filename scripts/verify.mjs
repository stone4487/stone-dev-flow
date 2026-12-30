#!/usr/bin/env node
/**
 * stone-dev-flow 仓库自身交付门禁脚本 (scripts/verify.mjs)
 *
 * 自动校验：
 * 1. 所有脚本 JS 语法合法；
 * 2. plugin.json / SKILL.md / CHANGELOG.md 三处版本号完全一致；
 * 3. index.html 与当前 Markdown 源文档完全一致（SSOT 校验）；
 * 4. 7 场景 Stop Hook 拦截与安全阀自测全部通过。
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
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

console.log('=== stone-dev-flow 自身交付门禁检查 ===');

check('hooks/ 与 scripts/ JS 语法检查', () => {
  for (const dir of ['hooks', 'scripts', 'resources']) {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) continue;
    for (const f of fs.readdirSync(abs)) {
      if (/\.(m?js|cjs)$/.test(f)) {
        const full = path.join(abs, f);
        const res = spawnSync(process.execPath, ['--check', full], { encoding: 'utf8' });
        if (res.status !== 0) throw new Error(`${dir}/${f}\n${res.stderr || res.stdout}`);
      }
    }
  }
});

check('plugin.json / SKILL.md / CHANGELOG.md 版本号一致', () => {
  const ver = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8')).version;
  const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  if (!skill.includes(`v${ver}`)) throw new Error(`SKILL.md 未包含 v${ver}`);
  if (!changelog.includes(`## v${ver}`)) throw new Error(`CHANGELOG.md 未包含 ## v${ver}`);
});

check('index.html 单一事实源同步校验 (build-html --check)', () => {
  const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'build-html.mjs'), '--check'], {
    cwd: root,
    encoding: 'utf8'
  });
  if (res.status !== 0) throw new Error((res.stderr || res.stdout || '').trim());
});

check('7 场景 Stop Hook 物理门禁自测', () => {
  const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'test-stop-gate.mjs')], {
    cwd: root,
    encoding: 'utf8',
    timeout: 30000
  });
  if (res.status !== 0) throw new Error((res.stderr || res.stdout || '').trim());
});

if (errors.length > 0) {
  console.error(`\n[GATE BLOCKED] 共 ${errors.length} 项未通过。`);
  process.exit(1);
}
console.log('\n[GATE PASSED] stone-dev-flow 全部门禁已通过。');
