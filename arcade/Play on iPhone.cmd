@echo off
setlocal
title Buddy Lab 2026 - iPhone preview
where node.exe >nul 2>&1
if errorlevel 1 (
  echo This preview requires Node.js 22 or newer on your PC.
  pause
  exit /b 1
)
node.exe "%~dp0checks\preview.mjs" %*
if errorlevel 1 pause
