@echo off
title PawBridge - Rebuild and Start All
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all.ps1" -Rebuild
echo.
pause
