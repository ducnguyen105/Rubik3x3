@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node server.js
) else (
  echo Khong tim thay Node.js - thu dung Python...
  start "" http://localhost:5173
  python -m http.server 5173
)
pause
