@echo off
rem Windows: double-click after adding / removing / replacing sketches.
chcp 65001 >nul
cd /d "%~dp0"
echo Updating sketch library...
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js not found. Install the LTS version from https://nodejs.org and double-click again.
) else (
  node "tools\build-library.js"
)
echo.
pause
