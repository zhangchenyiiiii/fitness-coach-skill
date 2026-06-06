# 姐姐电脑首次安装 — 在 fitness-coach-skill 根目录运行
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "== 健身教练 skill 安装 ==" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "请先安装 Node.js 20+: https://nodejs.org/" -ForegroundColor Red
  exit 1
}

node --version

$profile = Join-Path $Root 'data\profile.json'
$progress = Join-Path $Root 'data\progress.json'
$logDir = Join-Path $Root 'data\log'

if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir | Out-Null }
if (-not (Test-Path (Join-Path $logDir '.gitkeep'))) {
  New-Item -ItemType File -Path (Join-Path $logDir '.gitkeep') -Force | Out-Null
}

if (-not (Test-Path $profile)) {
  Copy-Item (Join-Path $Root 'data\profile.example.json') $profile
  Write-Host "已创建 data/profile.json — 请改身高体重目标" -ForegroundColor Yellow
}

if (-not (Test-Path $progress)) {
  Copy-Item (Join-Path $Root 'data\progress.example.json') $progress
  $p = Get-Content $profile -Raw -Encoding UTF8 | ConvertFrom-Json
  $prog = @{
    startDate = (Get-Date -Format 'yyyy-MM-dd')
    startWeightKg = $p.weightKg
    currentWeightKg = $p.weightKg
    streak = 0
    lastActiveDate = $null
    workoutsThisWeek = 0
    weekStart = $null
    checkins = @()
  }
  $prog | ConvertTo-Json -Depth 5 | Set-Content $progress -Encoding UTF8
  Write-Host "已创建 data/progress.json" -ForegroundColor Green
}

Write-Host ""
Write-Host "试跑：" -ForegroundColor Cyan
node scripts/fitness-inbox.mjs "健身 帮助"
Write-Host ""
Write-Host "下一步：编辑 data/profile.json，并按 docs/WECHAT-ASSISTANT.md 接微信助手" -ForegroundColor Green
