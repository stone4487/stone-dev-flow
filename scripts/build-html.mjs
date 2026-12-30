#!/usr/bin/env node
/**
 * stone-dev-flow · 单一事实源 HTML 自动生成器 (scripts/build-html.mjs)
 *
 * 从 plugin.json + README.md + SKILL.md + rules/AGENTS.md + THEORY.md + CHANGELOG.md
 * 自动编译生成 index.html，彻底消灭手写重复与漏同步。
 *
 * 用法：
 *   node scripts/build-html.mjs          # 重新生成 index.html
 *   node scripts/build-html.mjs --check  # 仅校验当前 index.html 是否与最新源文档一致（不一致返回退出码 1）
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

function readText(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
}

function stripFrontmatter(md) {
  return md.replace(/^---\n[\s\S]*?\n---\n+/, '');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(text) {
  const codeSlots = [];
  let s = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSlots.length;
    codeSlots.push(`<code>${escapeHtml(code)}</code>`);
    return `@@CODE_${idx}@@`;
  });
  s = escapeHtml(s);
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const safeHref = href.replace(/"/g, '%22');
    const isExt = /^https?:\/\//i.test(safeHref);
    const attrs = isExt ? ' target="_blank" rel="noopener"' : '';
    return `<a href="${safeHref}"${attrs}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/@@CODE_(\d+)@@/g, (_, i) => codeSlots[Number(i)]);
  return s;
}

function renderMarkdown(md) {
  const lines = md.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^```/.test(line.trim())) {
      const lang = line.trim().slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const codeHtml = escapeHtml(buf.join('\n'));
      out.push(
        `<div class="code-wrap"><button class="copy-btn" onclick="copyPre(this)">复制</button><pre><code class="lang-${escapeHtml(lang || 'text')}">${codeHtml}</code></pre></div>`
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      out.push('<hr>');
      i++;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (hMatch) {
      const level = Math.min(4, hMatch[1].length + 1); // shift down inside section
      out.push(`<h${level}>${renderInline(hMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const qLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        qLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${qLines.map((l) => renderInline(l)).join('<br>')}</blockquote>`);
      continue;
    }

    // GFM Table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = (r) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || '')}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      out.push(`<ul>${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      out.push(`<ol>${items.map((it) => `<li>${renderInline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>\s?|\s*[-*]\s+|\s*\d+\.\s+|-{3,}$|\*{3,}$)/.test(lines[i])
    ) {
      if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        break;
      }
      pLines.push(lines[i]);
      i++;
    }
    out.push(`<p>${pLines.map((l) => renderInline(l)).join('<br>')}</p>`);
  }

  return out.join('\n');
}

function buildHtml() {
  const pkg = JSON.parse(readText('plugin.json'));
  const version = pkg.version || '2.0.0';
  const readmeHtml = renderMarkdown(readText('README.md'));
  const skillHtml = renderMarkdown(stripFrontmatter(readText('SKILL.md')));
  const ruleHtml = renderMarkdown(readText('rules/AGENTS.md'));
  const theoryHtml = renderMarkdown(readText('THEORY.md'));
  const changelogHtml = renderMarkdown(readText('CHANGELOG.md'));

  return `<!DOCTYPE html>
<!-- AUTO-GENERATED by scripts/build-html.mjs from plugin.json + Markdown sources. DO NOT EDIT BY HAND. -->
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>stone 开发流程（stone-dev-flow · v${escapeHtml(version)}）使用与理论手册</title>
<style>
  :root {
    --bg: #f8fafc;
    --card: #ffffff;
    --fg: #0f172a;
    --muted: #475569;
    --border: #e2e8f0;
    --primary: #2563eb;
    --primary-soft: #eff6ff;
    --green: #059669;
    --green-soft: #ecfdf5;
    --code-bg: #0f172a;
    --code-fg: #e2e8f0;
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    background: var(--bg);
    color: var(--fg);
    line-height: 1.65;
  }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }
  .topbar-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 12px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 16px; }
  .badge {
    display: inline-block; padding: 2px 8px; border-radius: 999px;
    font-size: 12px; font-weight: 600; background: var(--primary-soft);
    color: var(--primary); border: 1px solid #bfdbfe;
  }
  .badge-green { background: var(--green-soft); color: var(--green); border-color: #a7f3d0; }
  .nav { display: flex; gap: 10px; flex-wrap: wrap; font-size: 13.5px; }
  .nav a {
    color: var(--muted); text-decoration: none; font-weight: 500;
    padding: 5px 10px; border-radius: 8px; cursor: pointer;
  }
  .nav a:hover, .nav a.active { color: var(--primary); background: var(--primary-soft); }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 28px 24px 80px; }
  .hero {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #334155 100%);
    color: #ffffff; border-radius: 16px; padding: 32px 34px; margin-bottom: 24px;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.14);
  }
  .hero h1 { margin: 0 0 10px; font-size: 28px; line-height: 1.25; color: #ffffff; }
  .hero p { margin: 0 0 18px; font-size: 15px; color: #e2e8f0; max-width: 860px; }
  .hero-meta { display: flex; gap: 10px; flex-wrap: wrap; font-size: 13px; }
  .hero-chip {
    background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.28);
    padding: 5px 12px; border-radius: 8px; color: #fff; text-decoration: none;
  }
  .hero-chip:hover { background: rgba(255, 255, 255, 0.26); }
  .ssot-banner {
    background: var(--green-soft); border: 1px solid #a7f3d0; color: #065f46;
    border-radius: 10px; padding: 10px 14px; font-size: 13px; margin-bottom: 18px;
  }
  section {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 24px 28px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }
  section h2 {
    margin: 0 0 14px; font-size: 20px; padding-bottom: 10px;
    border-bottom: 1px solid var(--border); color: var(--fg);
  }
  section h3 { margin: 20px 0 8px; font-size: 16px; color: #1e293b; }
  section h4 { margin: 14px 0 6px; font-size: 14.5px; color: #334155; }
  p { margin: 8px 0; color: #334155; }
  ul, ol { margin: 8px 0; padding-left: 22px; }
  li { margin: 4px 0; color: #334155; }
  hr { border: none; border-top: 1px solid var(--border); margin: 18px 0; }
  blockquote {
    margin: 12px 0; padding: 10px 14px; border-left: 4px solid var(--primary);
    background: var(--primary-soft); border-radius: 0 8px 8px 0; color: #1e293b;
  }
  code {
    font-family: Consolas, "Cascadia Code", Menlo, monospace; font-size: 12.8px;
    background: #f1f5f9; color: #0f172a; padding: 1px 5px; border-radius: 4px;
  }
  .code-wrap { position: relative; margin: 10px 0; }
  pre {
    margin: 0; background: var(--code-bg); color: var(--code-fg);
    padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-size: 12.8px; line-height: 1.55;
  }
  pre code { background: transparent; color: inherit; padding: 0; }
  .copy-btn {
    position: absolute; top: 8px; right: 8px; border: 1px solid rgba(255,255,255,0.22);
    background: rgba(255,255,255,0.12); color: #fff; font-size: 12px;
    padding: 3px 10px; border-radius: 6px; cursor: pointer;
  }
  .copy-btn:hover { background: rgba(255,255,255,0.24); }
  .table-wrap { overflow-x: auto; margin: 12px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  th, td { border: 1px solid var(--border); padding: 9px 12px; text-align: left; vertical-align: top; }
  th { background: #f8fafc; font-weight: 600; color: #1e293b; }
  details { border: 1px solid var(--border); border-radius: 10px; padding: 12px 16px; background: #fff; }
  summary { cursor: pointer; font-weight: 600; color: #1e293b; }
  .footer { text-align: center; color: #64748b; font-size: 12.5px; margin-top: 24px; }
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <div class="brand">
      <span>stone 开发流程</span>
      <span class="badge">stone-dev-flow</span>
      <span class="badge badge-green">v${escapeHtml(version)}</span>
    </div>
    <nav class="nav">
      <a href="#readme">安装与使用</a>
      <a href="#rule">第 1 层 · 常驻铁律</a>
      <a href="#skill">第 2 层 · 核心剧本</a>
      <a href="#theory">理论依据</a>
      <a href="#changelog">版本记录</a>
    </nav>
  </div>
</header>

<main class="wrap">
  <div class="hero">
    <h1>${escapeHtml(pkg.displayName || 'stone 开发流程 (stone-dev-flow)')}</h1>
    <p>${escapeHtml(pkg.description || '')}</p>
    <div class="hero-meta">
      <a class="hero-chip" href="${escapeHtml(pkg.homepage || 'https://github.com/stone4487/stone-dev-flow')}" target="_blank" rel="noopener">GitHub: stone4487/stone-dev-flow ↗</a>
      <span class="hero-chip">版本：v${escapeHtml(version)}</span>
      <span class="hero-chip">架构：always_on 铁律 × 按需 Skill × Stop 物理门禁</span>
    </div>
  </div>

  <div class="ssot-banner">
    <strong>单一事实源（SSOT）自动构建</strong>：本页面由 <code>scripts/build-html.mjs</code> 直接从 <code>plugin.json</code>、<code>README.md</code>、<code>rules/AGENTS.md</code>、<code>SKILL.md</code>、<code>THEORY.md</code> 与 <code>CHANGELOG.md</code> 自动编译生成，禁止手工修改，彻底消灭文档与页面不同步问题。
  </div>

  <section id="readme">${readmeHtml}</section>
  <section id="rule">${ruleHtml}</section>
  <section id="skill">${skillHtml}</section>
  <section id="theory">
    <details>
      <summary>展开阅读完整理论依据与方法论溯源（THEORY.md）</summary>
      <div style="margin-top:14px;">${theoryHtml}</div>
    </details>
  </section>
  <section id="changelog">${changelogHtml}</section>

  <div class="footer">
    stone 开发流程（stone-dev-flow · v${escapeHtml(version)}）｜单一事实源自动生成｜MIT License
  </div>
</main>

<script>
function copyPre(btn) {
  var pre = btn.parentNode && btn.parentNode.querySelector('pre');
  if (!pre) return;
  var txt = pre.textContent || '';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(function () { flashBtn(btn); });
  } else {
    var ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); flashBtn(btn); } catch (e) {}
    document.body.removeChild(ta);
  }
}
function flashBtn(btn) {
  var old = btn.textContent;
  btn.textContent = '已复制 ✓';
  setTimeout(function () { btn.textContent = old; }, 1400);
}
</script>
</body>
</html>
`;
}

const isCheck = process.argv.includes('--check');
const targetPath = path.join(root, 'index.html');
const generated = buildHtml();

if (isCheck) {
  const existing = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf8').replace(/\r\n/g, '\n') : '';
  if (existing !== generated) {
    console.error('[FAIL] index.html 与当前 Markdown 源文档不同步！请运行 `node scripts/build-html.mjs` 重新生成。');
    process.exit(1);
  }
  console.log('[PASS] index.html 与源文档完全一致（SSOT 校验通过）');
} else {
  fs.writeFileSync(targetPath, generated, 'utf8');
  console.log(`[OK] 已从源文档自动生成 index.html (${generated.length} chars)`);
}
