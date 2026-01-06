@echo off
setlocal enabledelayedexpansion
title StudioBeacon - Quick Run
color 0A

echo.
echo  ============================================
echo   StudioBeacon - Quick Run
echo  ============================================
echo.

:: Set project directory to script location
cd /d "%~dp0"

:: Try to find Node.js in common locations
set "NPM_CMD="

:: Check if node/npm are in PATH
where npm >nul 2>&1
if %ERRORLEVEL%==0 (
    set "NPM_CMD=npm"
    goto :found_node
)

:: Check common installation paths
set "PATHS_TO_CHECK=C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%LOCALAPPDATA%\Programs\nodejs;%APPDATA%\npm;%ProgramFiles%\nodejs"

for %%P in (%PATHS_TO_CHECK%) do (
    if exist "%%P\npm.cmd" (
        set "NPM_CMD=%%P\npm.cmd"
        set "PATH=%%P;!PATH!"
        goto :found_node
    )
)

:: Check nvm installations
if exist "%APPDATA%\nvm" (
    for /d %%V in ("%APPDATA%\nvm\v*") do (
        if exist "%%V\npm.cmd" (
            set "NPM_CMD=%%V\npm.cmd"
            set "PATH=%%V;!PATH!"
            goto :found_node
        )
    )
)

echo [ERROR] Node.js/npm not found!
pause
exit /b 1

:found_node
echo [OK] Found npm

:: Check if node_modules exists
if not exist "node_modules" (
    echo.
    echo Installing dependencies first...
    echo This may take a minute...
    echo.
    call "!NPM_CMD!" install --legacy-peer-deps
    if !ERRORLEVEL! neq 0 (
        echo.
        echo [ERROR] npm install failed. Trying with different options...
        call "!NPM_CMD!" install --force
    )
)

echo.
echo Starting StudioBeacon...
echo.
echo Press Ctrl+C in this window to stop.
echo.
call "!NPM_CMD!" start
