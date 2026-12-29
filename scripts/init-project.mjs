#!/usr/bin/env node
/**
 * stone-dev-flow · 一键接入新项目 / 现有老项目初始化脚本
 *
 * 用法：
 *   node H:\AI工具\stone-dev-flow\scripts\init-project.mjs <目标项目路径> [--mode new|brownfield]
 *
 * 功能（安全不覆盖已有文件）：
 * 1. 生成项目根目录 AGENTS.md（跨 Agent 通用规则：Antigravity / Cursor / Codex / Gemini CLI 都自动读）
 * 2. 生成 1 行 CLAUDE.md 指针（让 Claude Code 自动继承 AGENTS.md）
 * 3. 生成跨 Agent 中立门禁脚本 scripts/verify.mjs（Antigravity Stop Hook 与所有 Agent 共用）
 * 4. 新项目模式下同步生成 PROJECT_PROFILE.md / CONTRACTS.md / TASKS.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const kitRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let targetDir = '';
let mode = 'brownfield';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--mode' && args[i + 1]) {
    mode = args[++i];
  } else if (!targetDir && !args[i].startsWith('-')) {
    targetDir = args[i];
  }
}

if (!targetDir) {
  console.error('用法: node scripts/init-project.mjs <目标项目目录> [--mode new|brownfield]');
  process.exit(1);
}

const absTarget = path.resolve(targetDir);
if (!fs.existsSync(absTarget)) {
  fs.mkdirSync(absTarget, { recursive: true });
}

function copyIfMissing(srcRel, dstRel) {
  const src = path.join(kitRoot, srcRel);
  const dst = path.join(absTarget, dstRel);
  if (fs.existsSync(dst)) {
    console.log(`  [SKIP] 已存在，保留原文件: ${dstRel}`);
    return false;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  console.log(`  [CREATE] ${dstRel}`);
  return true;
}

function writeIfMissing(dstRel, content) {
  const dst = path.join(absTarget, dstRel);
  if (fs.existsSync(dst)) {
    console.log(`  [SKIP] 已存在，保留原文件: ${dstRel}`);
    return false;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, content, 'utf8');
  console.log(`  [CREATE] ${dstRel}`);
  return true;
}

console.log(`=== 正在为项目接入 stone-dev-flow (${mode} 模式): ${absTarget} ===`);

// 1. 跨 Agent 根目录规则与 Claude Code 软指针
copyIfMissing('resources/AGENTS.template.md', 'AGENTS.md');
writeIfMissing('CLAUDE.md', '请严格遵循同目录下的 `@AGENTS.md` 与 `scripts/verify.mjs` 交付门禁。\n');

// 2. 跨 Agent 中立门禁脚本
copyIfMissing('resources/verify.template.mjs', 'scripts/verify.mjs');

// 3. 新项目模式：补齐 3 份核心工程契约文档
if (mode === 'new') {
  copyIfMissing('resources/PROJECT_PROFILE.template.md', 'PROJECT_PROFILE.md');
  copyIfMissing('resources/CONTRACTS.template.md', 'CONTRACTS.md');
  copyIfMissing('resources/TASKS.template.md', 'TASKS.md');
}

console.log('\n接入完成！');
console.log('- 在 Antigravity 中：全局插件已自带 always_on 规则与 Stop Hook，会自动调用本项目 scripts/verify.mjs。');
console.log('- 在 Cursor / Claude Code / Codex 中：会自动读取本项目 AGENTS.md / CLAUDE.md，并可统一运行 `node scripts/verify.mjs`。');
