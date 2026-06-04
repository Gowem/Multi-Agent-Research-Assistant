@echo off
setlocal EnableDelayedExpansion

:: ============================================================
::  ResearchAI — One-Click Launcher
::  Starts the FastAPI backend + Vite frontend, then opens browser
:: ============================================================

title ResearchAI Launcher

:: Pretty header
echo.
echo  ============================================================
echo    ___                               _        _    ___
echo   ^|  _ \ ___  ___  ___  __ _ _ __ __^| ^|__    / \  ^|_ _^|
echo   ^| ^|_) / _ \/ __^|/ _ \/ _` ^| '__/ _` ^| '_ \  / _ \  ^| ^|
echo   ^|  _ ^<  __/\__ \  __/ (_^| ^| ^| ^| (_^| ^| ^| ^| ^|/ ___ \ ^| ^|
echo   ^|_^| \_\___^|^|___/\___^|\__,_^|_^|  \__,_^|_^| ^|_/_/   \_\___^|
echo.
echo  ============================================================
echo.

:: Get the directory where this .bat lives (project root)
set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

set "BACKEND_DIR=%ROOT%\backend"
set "FRONTEND_DIR=%ROOT%\frontend"
set "BACKEND_URL=http://localhost:8000/api/health"
set "FRONTEND_URL=http://localhost:3000"

:: ── Step 1: Check Python ───────────────────────────────────
echo [1/4] Checking Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERROR] Python not found! Please install Python 3.9+ and add it to PATH.
    echo  Download: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('python --version 2^>^&1') do echo        Found: %%v

:: ── Step 2: Check Node ────────────────────────────────────
echo [2/4] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERROR] Node.js not found! Please install Node.js 18+ and add it to PATH.
    echo  Download: https://nodejs.org/
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node --version 2^>^&1') do echo        Found: Node.js %%v

:: ── Step 3: Ensure backend .env exists ───────────────────
echo [3/4] Checking config...
if not exist "%BACKEND_DIR%\.env" (
    if exist "%BACKEND_DIR%\.env.example" (
        copy "%BACKEND_DIR%\.env.example" "%BACKEND_DIR%\.env" >nul
        echo        Created backend\.env from template.
        echo        [!] Add your GROQ_API_KEY to backend\.env before using the app!
    ) else (
        echo        [WARNING] No .env file found in backend\
    )
) else (
    echo        Config OK
)

:: ── Step 4: Install frontend deps if needed ──────────────
echo [4/4] Checking frontend dependencies...
if not exist "%FRONTEND_DIR%\node_modules" (
    echo        node_modules not found — installing packages...
    echo        This may take a minute on first run.
    echo.
    pushd "%FRONTEND_DIR%"
    call npm install --silent
    if errorlevel 1 (
        echo.
        echo  [ERROR] npm install failed. Check your internet connection and try again.
        echo.
        popd
        pause
        exit /b 1
    )
    popd
    echo        Packages installed successfully.
) else (
    echo        Dependencies OK
)

echo.
echo  ============================================================
echo   Starting servers...
echo  ============================================================
echo.

:: ── Launch Backend in new window ─────────────────────────
echo  ^> Launching FastAPI backend   (port 8000)
start "ResearchAI — Backend" cmd /k "title ResearchAI Backend && color 0A && echo. && echo  [Backend] FastAPI starting on http://localhost:8000 && echo  Press Ctrl+C to stop. && echo. && cd /d "%BACKEND_DIR%" && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

:: ── Launch Frontend in new window ────────────────────────
echo  ^> Launching Vite frontend     (port 5173)
start "ResearchAI — Frontend" cmd /k "title ResearchAI Frontend && color 0B && echo. && echo  [Frontend] Vite dev server starting on http://localhost:3000 && echo  Press Ctrl+C to stop. && echo. && cd /d "%FRONTEND_DIR%" && npm run dev"

echo.
echo  Both servers are starting up...
echo  Waiting for backend to be ready...
echo.

:: ── Wait for backend to respond ──────────────────────────
set /a TRIES=0
:WAIT_LOOP
    set /a TRIES+=1
    if %TRIES% GTR 30 (
        echo  [WARNING] Backend took too long to respond. Opening browser anyway...
        goto OPEN_BROWSER
    )
    :: Use curl (available on Windows 10+) to check health
    curl -s --max-time 2 "%BACKEND_URL%" >nul 2>&1
    if errorlevel 1 (
        <nul set /p "=."
        timeout /t 2 /nobreak >nul
        goto WAIT_LOOP
    )

echo.
echo.
echo  [OK] Backend is ready!

:OPEN_BROWSER
:: Wait a couple more seconds for frontend to spin up
timeout /t 3 /nobreak >nul

echo  Opening browser at %FRONTEND_URL%
start "" "%FRONTEND_URL%"

echo.
echo  ============================================================
echo   ResearchAI is running!
echo.
echo   Frontend  ^>  http://localhost:3000
echo   Backend   ^>  http://localhost:8000
echo   API Docs  ^>  http://localhost:8000/docs
echo.
echo   Close the two server windows to stop the application.
echo  ============================================================
echo.

pause
