@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" (
  "runtime\node.exe" "server.js" --open
) else (
  where node.exe >nul 2>nul
  if errorlevel 1 (
    echo Install Node.js 22 or 24, or extract the complete portable ZIP and open Start.cmd.
    pause
    exit /b 1
  )
  node.exe "server.js" --open
)
if errorlevel 1 pause
