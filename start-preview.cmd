@echo off
cd /d "%~dp0"
npm run preview -- --host 0.0.0.0 --port 5173
