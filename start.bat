@echo off
cd /d "%~dp0"
if not exist public\hbui\index.html (
  echo Import your Minecraft APK or ZIP with import.bat first.
  pause
  exit /b 1
)
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 18 or newer is required.
  pause
  exit /b 1
)
start "Ore UI Browser server" cmd /k node server.mjs
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8765/
