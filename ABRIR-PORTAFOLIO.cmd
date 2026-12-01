@echo off
setlocal
where pwsh.exe >nul 2>nul
if not errorlevel 1 goto run

echo PowerShell 7 is required. No software was installed.
pause
exit /b 1

:run
pwsh.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\portfolio.ps1"
if errorlevel 1 pause
