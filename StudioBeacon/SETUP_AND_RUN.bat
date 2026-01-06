@echo off
setlocal enabledelayedexpansion
title StudioBeacon - Setup and Run
color 0A

echo.
echo  ============================================
echo   StudioBeacon - Setup and Run
echo  ============================================
echo.
echo  This will copy the project to C:\StudioBeacon
echo  to avoid path issues with npm.
echo.

:: Target directory
set "TARGET=C:\StudioBeacon"
set "SOURCE=%~dp0"
set "CONFIG_BACKUP=%TEMP%\studiobeacon_config_backup"

:: Create backup directory
if not exist "%CONFIG_BACKUP%" mkdir "%CONFIG_BACKUP%"

:: ---------------------------------------------------------
:: CLEANUP: Kill running instances to free file locks
:: ---------------------------------------------------------
echo [0/3] Stopping running instances...
taskkill /F /IM electron.exe 2>nul
taskkill /F /IM StudioBeacon.exe 2>nul
:: Wait a moment for locks to release
timeout /t 2 /nobreak >nul

echo [1/3] Preparing target directory...

:: 1. Check for existing settings and back them up
if exist "%TARGET%\config\settings.json" (
    echo Backing up existing configuration...
    copy "%TARGET%\config\settings.json" "%CONFIG_BACKUP%\settings_backup.json" >nul
)

:: 2. Check for node_modules to preserve bandwidth
if exist "%TARGET%\node_modules" (
    echo Preserving node_modules...
    if exist "C:\sb_node_modules_temp" rmdir /s /q "C:\sb_node_modules_temp"
    move "%TARGET%\node_modules" "C:\sb_node_modules_temp" >nul
)

:: 3. Wipe target directory (Clean Slate)
if exist "%TARGET%" (
    echo Cleaning old files...
    rmdir /s /q "%TARGET%"
)

:: 4. Recreate target
mkdir "%TARGET%"

:: 5. Restore node_modules
if exist "C:\sb_node_modules_temp" (
    echo Restoring node_modules...
    move "C:\sb_node_modules_temp" "%TARGET%\node_modules" >nul
)

echo [2/3] Copying project files...

:: Copy files using xcopy
xcopy "%SOURCE%*.*" "%TARGET%\" /E /Y /I /Q /EXCLUDE:%SOURCE%xcopy_exclude.txt 2>nul
if %ERRORLEVEL% neq 0 (
    xcopy "%SOURCE%*.*" "%TARGET%\" /E /Y /I /Q
)

:: Restore config backup as _OLD
if exist "%CONFIG_BACKUP%\settings_backup.json" (
    echo Restoring old configuration as backup...
    if not exist "%TARGET%\config" mkdir "%TARGET%\config"
    copy "%CONFIG_BACKUP%\settings_backup.json" "%TARGET%\config\settings_OLD.json" >nul
    del "%CONFIG_BACKUP%\settings_backup.json"
)

echo [OK] Files copied

:: ---------------------------------------------------------
:: REAPER DEPENDENCY INSTALLATION (WORKAROUND EXTENSION)
:: ---------------------------------------------------------
if exist "%TARGET%\dependencies\reaper_socket\socket\core.dll" (
    echo.
    echo [2.5/3] Installing REAPER Lua Dependencies...
    
    set "REAPER_PLUGINS=%APPDATA%\REAPER\UserPlugins"
    if not exist "!REAPER_PLUGINS!" (
        echo    Notice: REAPER UserPlugins folder not found. Skipping Lua install.
    ) else (
        echo    Found REAPER UserPlugins at: !REAPER_PLUGINS!
        
        :: 1. Copy Lua Scripts
        echo    Copying Lua scripts...
        copy /Y "%TARGET%\dependencies\reaper_socket\*.lua" "!REAPER_PLUGINS!\" >nul
        
        :: 2. Copy Core DLL
        if not exist "!REAPER_PLUGINS!\socket" mkdir "!REAPER_PLUGINS!\socket"
        echo    Copying core.dll...
        copy /Y "%TARGET%\dependencies\reaper_socket\socket\core.dll" "!REAPER_PLUGINS!\socket\" >nul
        
        echo    [OK] REAPER Lua Sockets Installed!
    )
)
:: ---------------------------------------------------------

:: Change to target directory
cd /d "%TARGET%"

echo.
echo [3/3] Installing dependencies...
echo      This may take 1-2 minutes, please wait...
echo.

:: Use npm directly
call npm install
if %ERRORLEVEL% neq 0 (
    echo.
    echo Retrying with --force...
    call npm install --force
)

:run_app
echo.
echo [COMPLETE] Starting StudioBeacon...
echo.
echo  ============================================
echo   The app should open shortly!
echo   Press Ctrl+C here to stop.
echo  ============================================
echo.

call npm start
pause
