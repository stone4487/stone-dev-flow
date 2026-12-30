#!/usr/bin/env node
/**
 * stone-dev-flow · Antigravity Stop Lifecycle Gate (v2.0.0)
 *
 * Fires ONLY when the agent is about to stop and hand results to the user
 * (terminationReason === "NO_TOOL_CALL").
 *
 * Safeguards:
 * 1. Pure Q&A / no file changes -> instant pass-through ({}).
 * 2. Anti-infinite-loop cap -> max 2 forced retries per user turn (STONE_GATE_MAX_RETRIES).
 * 3. Tier-1 project gate -> runs scripts/verify.mjs (or scripts/verify.js / package.json "verify").
 * 4. Tier-2 zero-config baseline guard -> checks JS syntax, JSON syntax, and junk copy files on modified files.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

const MAX_RETRIES = Math.max(1, Number.parseInt(process.env.STONE_GATE_MAX_RETRIES || '2', 10) || 2);
const VERIFY_TIMEOUT_MS = 45_000;
const MAX_OUTPUT_CHARS = 2400;

function allowStop() {
  process.stdout.write('{}\n');
  process.exit(0);
}

function blockStop(reason) {
  process.stdout.write(JSON.stringify({ decision: 'continue', reason }) + '\n');
  process.exit(0);
}

function trimText(text, limit = MAX_OUTPUT_CHARS) {
  const s = String(text || '').trim();
  if (s.length <= limit) return s;
  return s.slice(0, limit) + `\n... (truncated ${s.length - limit} chars)`;
}

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function getStateFilePath(payload) {
  const baseDir = payload.artifactDirectoryPath
    ? path.join(payload.artifactDirectoryPath, 'scratch')
    : path.join(os.tmpdir(), 'stone-dev-flow');
  try {
    fs.mkdirSync(baseDir, { recursive: true });
  } catch {
    // ignore
  }
  const convId = String(payload.conversationId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(baseDir, `.stop-gate-${convId}.json`);
}

function readState(stateFile) {
  try {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8')) || {};
  } catch {
    return {};
  }
}

function writeState(stateFile, patch) {
  try {
    const prev = readState(stateFile);
    fs.writeFileSync(stateFile, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
  } catch {
    // ignore
  }
}

function readRetryCount(stateFile, continuationActive) {
  if (!continuationActive) {
    writeState(stateFile, { retries: 0 });
    return 0;
  }
  return Number(readState(stateFile).retries || 0);
}

function writeRetryCount(stateFile, retries) {
  writeState(stateFile, { retries });
}

function getGitChanges(cwd) {
  try {
    const out = execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain', '-uall'], {
      cwd,
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'ignore']
    });
    const lines = out
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter(Boolean);
    const entries = [];
    for (const line of lines) {
      const status = line.slice(0, 2);
      let filePath = line.slice(3).trim();
      if (filePath.includes(' -> ')) {
        filePath = filePath.split(' -> ').pop().trim();
      }
      if (filePath.startsWith('"') && filePath.endsWith('"')) {
        filePath = filePath.slice(1, -1);
      }
      entries.push({ status, filePath });
    }
    return { isGit: true, entries };
  } catch {
    return { isGit: false, entries: [] };
  }
}

function isCodeOrConfigFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const codeExts = new Set([
    '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
    '.html', '.htm', '.css', '.scss', '.vue', '.svelte',
    '.py', '.go', '.rs', '.java', '.json', '.yaml', '.yml',
    '.ps1', '.sh', '.bat', '.cmd'
  ]);
  return codeExts.has(ext);
}

function findVerifyTargets(cwd) {
  const targets = [];
  const checkDir = (dir, prefix = '') => {
    for (const rel of ['scripts/verify.mjs', 'scripts/verify.js']) {
      const full = path.join(dir, rel);
      if (fs.existsSync(full)) {
        targets.push({
          cwd: dir,
          cmd: process.execPath,
          args: [rel],
          label: `node ${prefix}${rel}`
        });
        return true;
      }
    }
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg && pkg.scripts && pkg.scripts.verify) {
          const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
          targets.push({
            cwd: dir,
            cmd: npmCmd,
            args: ['run', 'verify'],
            label: `${prefix}npm run verify`
          });
          return true;
        }
      } catch {
        // handled by JSON check
      }
    }
    return false;
  };

  if (checkDir(cwd, '')) return targets;

  // Fallback: scan direct 1st-level subdirectories for nested workspace projects
  try {
    for (const entry of fs.readdirSync(cwd, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      checkDir(path.join(cwd, entry.name), `${entry.name}/`);
    }
  } catch {
    // ignore unreadable dirs
  }
  return targets;
}

function computeCodeFingerprint(dirs) {
  const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'tmp', 'cache', 'coverage', 'models', '.doubao-profile']);
  const rows = [];
  const walk = (rootDir, curDir, depth) => {
    if (depth > 3 || rows.length > 1500) return;
    let entries;
    try {
      entries = fs.readdirSync(curDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(curDir, entry.name);
      if (entry.isDirectory()) {
        walk(rootDir, full, depth + 1);
      } else if (isCodeOrConfigFile(entry.name)) {
        try {
          const st = fs.statSync(full);
          rows.push(`${path.relative(rootDir, full)}:${st.size}:${Math.trunc(st.mtimeMs)}`);
        } catch {
          // ignore
        }
      }
    }
  };
  for (const d of dirs) walk(d, d, 0);
  rows.sort();
  return crypto.createHash('sha1').update(rows.join('\n')).digest('hex');
}

function runProjectVerifyTargets(targets) {
  const failures = [];
  for (const t of targets) {
    const res = spawnSync(t.cmd, t.args, {
      cwd: t.cwd,
      encoding: 'utf8',
      timeout: VERIFY_TIMEOUT_MS,
      env: { ...process.env, STONE_STOP_GATE: '1' }
    });
    if ((res.status ?? 1) !== 0) {
      const detail = trimText([res.stdout, res.stderr, res.error?.message].filter(Boolean).join('\n'));
      failures.push(`项目门禁脚本 \`${t.label}\` 失败（退出码 ${res.status ?? 1}）：\n${detail}`);
    }
  }
  return failures;
}

function runBaselineChecks(cwd, entries) {
  const failures = [];
  const junkPattern = /(副本| - Copy|\scopy\b|\.bak$|\.tmp$|\.old$)/i;

  let checkedJs = 0;
  for (const { status, filePath } of entries) {
    if (status.includes('D')) continue; // deleted file
    const absPath = path.resolve(cwd, filePath);
    if (!fs.existsSync(absPath)) continue;

    // 1. Junk/duplicate untracked file guard
    if (status === '??' && junkPattern.test(path.basename(filePath))) {
      failures.push(`发现疑似多余副本/临时文件（未清理）：${filePath}`);
    }

    const ext = path.extname(filePath).toLowerCase();

    // 2. JS/MJS/CJS syntax check
    if ((ext === '.js' || ext === '.mjs' || ext === '.cjs') && checkedJs < 20) {
      checkedJs++;
      const res = spawnSync(process.execPath, ['--check', absPath], {
        cwd,
        encoding: 'utf8',
        timeout: 5000
      });
      if (res.status !== 0) {
        failures.push(`JS 语法错误 (${filePath})：\n${trimText(res.stderr || res.stdout, 500)}`);
      }
    }

    // 3. Strict JSON syntax check (skip JSONC files like tsconfig/plugin.json)
    if (ext === '.json') {
      const base = path.basename(filePath).toLowerCase();
      if (!base.startsWith('tsconfig') && !base.startsWith('jsconfig') && base !== 'plugin.json') {
        try {
          JSON.parse(fs.readFileSync(absPath, 'utf8'));
        } catch (err) {
          failures.push(`JSON 格式错误 (${filePath})：${err.message}`);
        }
      }
    }
  }

  return failures;
}

function main() {
  if (process.env.STONE_GATE_DISABLED === '1') allowStop();

  const payload = readStdinJson();

  // Only gate normal turn completion (AI trying to stop and answer the user)
  if (payload.terminationReason && payload.terminationReason !== 'NO_TOOL_CALL') {
    allowStop();
  }

  const cwd = payload.cwd || (Array.isArray(payload.workspacePaths) ? payload.workspacePaths[0] : '');
  if (!cwd || !fs.existsSync(cwd)) {
    allowStop();
  }

  const git = getGitChanges(cwd);
  const modifiedCodeFiles = git.entries.filter((e) => isCodeOrConfigFile(e.filePath));
  const verifyTargets = findVerifyTargets(cwd);

  // Pure Q&A or docs-only turn with no code changes -> zero-overhead pass-through
  if (git.isGit && modifiedCodeFiles.length === 0) {
    allowStop();
  }
  // Not a git repo and no project verify script (root or 1st-level subproject) -> do not block arbitrary folders
  if (!git.isGit && verifyTargets.length === 0) {
    allowStop();
  }

  const stateFile = getStateFilePath(payload);
  let nonGitFp = null;
  if (!git.isGit) {
    const scanDirs = Array.from(new Set([cwd, ...verifyTargets.map((t) => t.cwd)]));
    nonGitFp = computeCodeFingerprint(scanDirs);
    const prevFp = readState(stateFile).nonGitFp;
    if (!payload.continuationActive && prevFp && prevFp === nonGitFp) {
      // Non-git workspace with zero code mtime/size changes since last green pass -> instant pass-through
      allowStop();
    }
  }

  const currentRetries = readRetryCount(stateFile, Boolean(payload.continuationActive));
  if (currentRetries >= MAX_RETRIES) {
    // Hit safety cap: allow stop so the agent reports the remaining blocker honestly
    allowStop();
  }

  const issues = [];

  // Tier 2: fast baseline hygiene checks on modified files
  if (git.isGit && git.entries.length > 0) {
    issues.push(...runBaselineChecks(cwd, git.entries));
  }

  // Tier 1: project-level deterministic verify script (root or 1st-level subprojects)
  if (verifyTargets.length > 0) {
    issues.push(...runProjectVerifyTargets(verifyTargets));
  }

  if (issues.length > 0) {
    const nextRetry = currentRetries + 1;
    writeRetryCount(stateFile, nextRetry);
    const reason = [
      `[stone-dev-flow Stop 门禁拦截 · 第 ${nextRetry}/${MAX_RETRIES} 次打回]`,
      `检测到代码改动未通过自动化门禁，禁止向用户交付半成品。请定位根因并修复以下问题后再交差：`,
      '',
      ...issues.map((msg, i) => `${i + 1}. ${msg}`)
    ].join('\n');
    blockStop(reason);
  }

  if (!git.isGit && nonGitFp) {
    writeState(stateFile, { nonGitFp, retries: 0 });
  }

  allowStop();
}

main();
