# Quick local dev startup — no Docker required
# Usage: powershell -ExecutionPolicy Bypass -File .\start-dev.ps1

$ErrorActionPreference = "Stop"

Write-Host "=== Multi-Agent Research Assistant ===" -ForegroundColor Cyan
Write-Host ""

# Check for .env
if (-not (Test-Path "backend\.env")) {
    if (Test-Path "backend\.env.example") {
        Copy-Item "backend\.env.example" "backend\.env"
        Write-Host "Created backend/.env from template. Edit it to add your API keys." -ForegroundColor Yellow
    }
}

# Backend
Write-Host "[1/2] Starting FastAPI backend on http://localhost:8000 ..." -ForegroundColor Green
$backend = Start-Process -PassThru -NoNewWindow powershell -ArgumentList @(
    "-ExecutionPolicy", "Bypass",
    "-Command",
    "Set-Location '$PSScriptRoot\backend'; python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
)

Start-Sleep -Seconds 2

# Frontend
$frontendCommand = if (Test-Path "$PSScriptRoot\frontend\node_modules") {
    "Set-Location '$PSScriptRoot\frontend'; npm.cmd run dev"
} else {
    "Set-Location '$PSScriptRoot\frontend'; npm.cmd install; npm.cmd run dev"
}

Write-Host "[2/2] Starting React frontend on http://localhost:3000 ..." -ForegroundColor Green
$frontend = Start-Process -PassThru -NoNewWindow powershell -ArgumentList @(
    "-ExecutionPolicy", "Bypass",
    "-Command",
    $frontendCommand
)

Write-Host ""
Write-Host "Both servers starting. Open http://localhost:3000 in your browser." -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop." -ForegroundColor Gray

try {
    Wait-Process -Id $backend.Id
} finally {
    Stop-Process -Id $backend.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $frontend.Id -ErrorAction SilentlyContinue
}
