# 将本仓库的 stone-dev-flow 技能一键同步到本机全局 ~/.agents/skills/stone-dev-flow
$ErrorActionPreference = "Stop"
$src = $PSScriptRoot
$dst = Join-Path $env:USERPROFILE ".agents\skills\stone-dev-flow"

if (-not (Test-Path $dst)) {
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
}

$items = @("SKILL.md", "README.md", "THEORY.md", "CHANGELOG.md", "LICENSE", "index.html", "references", "resources")
foreach ($item in $items) {
  $from = Join-Path $src $item
  if (Test-Path $from) {
    Copy-Item -Path $from -Destination $dst -Recurse -Force
  }
}

Write-Host "Synced stone-dev-flow to $dst" -ForegroundColor Green
Write-Host "Start a new Agent session to load the latest version." -ForegroundColor Cyan
