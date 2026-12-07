@echo off
echo Quit Spotify completely first (tray icon, Quit).
pause
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tuneforge.ps1" -Mode Restore
echo.
pause
