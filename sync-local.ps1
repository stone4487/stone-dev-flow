# 将本仓库的 stone-dev-flow 一键同步为：
# 1) Antigravity 完整三层插件 (~/.gemini/config/plugins/stone-dev-flow)
# 2) 跨 Agent 通用技能包 (~/.agents/skills/stone-dev-flow，供 Cursor/Codex/Gemini CLI 等使用)
$ErrorActionPreference = "Stop"
$src = $PSScriptRoot

# 0. 先从单一事实源自动重新编译 index.html，杜绝文档与 HTML 不同步
node (Join-Path $src "scripts\build-html.mjs")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$pluginDst = Join-Path $env:USERPROFILE ".gemini\config\plugins\stone-dev-flow"
$pluginSkillDst = Join-Path $pluginDst "skills\stone-dev-flow"
$globalSkillDst = Join-Path $env:USERPROFILE ".agents\skills\stone-dev-flow"

foreach ($dir in @($pluginDst, $pluginSkillDst, $globalSkillDst)) {
  if (-not (Test-Path $dir)) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
  }
}

# 1. 同步 Antigravity 插件顶层文件（Rule + Stop Hook + Plugin 清单 + 初始化脚本）
$pluginItems = @("plugin.json", "hooks.json", "hooks", "rules", "scripts", "resources", "README.md", "THEORY.md", "CHANGELOG.md", "LICENSE", "index.html")
foreach ($item in $pluginItems) {
  $from = Join-Path $src $item
  if (Test-Path $from) {
    Copy-Item -Path $from -Destination $pluginDst -Recurse -Force
  }
}

# 2. 同步技能内容到插件内 skills/stone-dev-flow/ 与全局 ~/.agents/skills/stone-dev-flow/
$skillItems = @("SKILL.md", "README.md", "THEORY.md", "CHANGELOG.md", "LICENSE", "index.html", "references", "resources", "scripts")
foreach ($target in @($pluginSkillDst, $globalSkillDst)) {
  foreach ($item in $skillItems) {
    $from = Join-Path $src $item
    if (Test-Path $from) {
      Copy-Item -Path $from -Destination $target -Recurse -Force
    }
  }
}

Write-Host "[OK] Antigravity 三层插件已安装至: $pluginDst" -ForegroundColor Green
Write-Host "[OK] 跨 Agent 通用 Skill 已同步至: $globalSkillDst" -ForegroundColor Green
Write-Host "提示：新开会话即可生效（Antigravity 中如首次安装，可在 Customizations 中确认已启用）。" -ForegroundColor Cyan
