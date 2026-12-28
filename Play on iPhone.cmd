@echo off
setlocal
title Interactive Buddy - iPhone preview
where node.exe >nul 2>&1
if errorlevel 1 (
  echo This preview requires Node.js 22 or newer on your PC.
  pause
  exit /b 1
)
cd /d "%~dp0"
node.exe "%~dp0ios\preview.mjs" %*
if errorlevel 1 pause
