@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag a Minecraft APK or ZIP onto this file, or run import.bat "path-to-apk"
  pause
  exit /b 1
)
py -c "import PIL" >nul 2>&1
if errorlevel 1 (
  echo Install Pillow once using: py -m pip install Pillow
  pause
  exit /b 1
)
py tools\import.py "%~1"
if errorlevel 1 pause
