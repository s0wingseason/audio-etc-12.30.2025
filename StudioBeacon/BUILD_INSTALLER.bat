@echo off
setlocal enabledelayedexpansion
title StudioBeacon - Build Installer
color 0A

echo.
echo  ============================================
echo   StudioBeacon - One-Click Installer Builder
echo  ============================================
echo.

:: Set project directory to script location
cd /d "%~dp0"
set "PROJECT_DIR=%~dp0"

:: Try to find Node.js in common locations
set "NPM_CMD="
set "NODE_CMD="

:: Check if node/npm are in PATH
where npm >nul 2>&1
if %ERRORLEVEL%==0 (
    set "NPM_CMD=npm"
    set "NODE_CMD=node"
    echo [OK] Found npm in PATH
    goto :found_node
)

:: Check common installation paths
set "PATHS_TO_CHECK=C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%LOCALAPPDATA%\Programs\nodejs;%APPDATA%\npm;%ProgramFiles%\nodejs"

for %%P in (%PATHS_TO_CHECK%) do (
    if exist "%%P\npm.cmd" (
        set "NPM_CMD=%%P\npm.cmd"
        set "NODE_CMD=%%P\node.exe"
        set "PATH=%%P;!PATH!"
        echo [OK] Found Node.js at: %%P
        goto :found_node
    )
)

:: Check nvm installations
if exist "%APPDATA%\nvm" (
    for /d %%V in ("%APPDATA%\nvm\v*") do (
        if exist "%%V\npm.cmd" (
            set "NPM_CMD=%%V\npm.cmd"
            set "NODE_CMD=%%V\node.exe"
            set "PATH=%%V;!PATH!"
            echo [OK] Found Node.js via nvm at: %%V
            goto :found_node
        )
    )
)

echo [ERROR] Node.js/npm not found!
echo.
echo Please install Node.js from: https://nodejs.org/
echo Or specify the path manually by editing this script.
echo.
pause
exit /b 1

:found_node
echo.
echo [1/4] Installing dependencies...
echo.
call "%NPM_CMD%" install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed

echo.
echo [2/4] Building Electron application...
echo.
call "%NPM_CMD%" run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to build Electron app
    pause
    exit /b 1
)
echo [OK] Electron app built

:: Check if Inno Setup is installed
set "INNO_CMD="
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
    set "INNO_CMD=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
) else if exist "C:\Program Files\Inno Setup 6\ISCC.exe" (
    set "INNO_CMD=C:\Program Files\Inno Setup 6\ISCC.exe"
)

if defined INNO_CMD (
    echo.
    echo [3/4] Creating installer with Inno Setup...
    echo.
    
    :: Create output directory
    if not exist "installer\output" mkdir "installer\output"
    
    "%INNO_CMD%" "installer\setup.iss"
    if %ERRORLEVEL% neq 0 (
        echo [WARNING] Inno Setup failed. You can run it manually.
    ) else (
        echo [OK] Installer created!
    )
) else (
    echo.
    echo [SKIP] Inno Setup not found - skipping installer creation
    echo        You can run the app directly from dist\win-unpacked\
)

echo.
echo [4/4] Complete!
echo.
echo  ============================================
echo   Build Complete!
echo  ============================================
echo.

if exist "installer\output\StudioBeacon_Setup_*.exe" (
    echo Installer location:
    dir /b "installer\output\StudioBeacon_Setup_*.exe"
    echo.
    echo Opening installer folder...
    start "" "installer\output"
) else if exist "dist\win-unpacked\StudioBeacon.exe" (
    echo Portable app location: dist\win-unpacked\StudioBeacon.exe
    echo.
    set /p RUNAPP="Run StudioBeacon now? (Y/N): "
    if /i "!RUNAPP!"=="Y" (
        start "" "dist\win-unpacked\StudioBeacon.exe"
    )
)

echo.
pause
