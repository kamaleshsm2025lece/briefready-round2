@echo off
cd /d "%~dp0frontend"
if not exist node_modules npm install
echo Starting BriefReady frontend at http://localhost:5173
npm run dev
pause
