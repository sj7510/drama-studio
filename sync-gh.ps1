<#
.SYNOPSIS
    一键同步本地改动到 GitHub（Windows PowerShell 版本）
.DESCRIPTION
    因为沙箱网络挡了 git:// 和 https://git 协议，只能走 GitHub REST API。
    本脚本封装了：git add → commit → 通过 API 推送。
.NOTES
    用法: .\sync-gh.ps1 "commit message"
    依赖: git, gh CLI（需已登录）
#>

param(
    [Parameter(Position = 0)]
    [string]$Message = "sync"
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# Stage all changes
Write-Host "[1/4] git add -A ..." -ForegroundColor Cyan
git add -A

# Check if there are changes
$status = git status --porcelain
if ([string]::IsNullOrWhiteSpace($status)) {
    Write-Host "Nothing to commit, working tree clean." -ForegroundColor DarkGray
    exit 0
}

# Show what will be committed
Write-Host "[2/4] Changes to commit:" -ForegroundColor Cyan
$status -split "`n" | ForEach-Object { Write-Host "  $_" }

# Commit
Write-Host "[3/4] git commit ..." -ForegroundColor Cyan
git commit -m $Message

# Push via API (沙箱 git 直连被挡)
Write-Host "[4/4] Pushing to GitHub via API ..." -ForegroundColor Cyan
$env:GH_TOKEN = (gh auth token 2>&1).Trim()
if (-not $env:GH_TOKEN) {
    Write-Host "ERROR: gh auth token not found. Run 'gh auth login' first." -ForegroundColor Red
    exit 1
}
node (Join-Path $PSScriptRoot 'tmp\push-api.cjs')

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✓ 同步完成" -ForegroundColor Green
} else {
    Write-Host "`n✗ 推送失败，请查看上方错误信息" -ForegroundColor Red
    exit 1
}
