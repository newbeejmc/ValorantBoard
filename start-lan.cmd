@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\socket.io\package.json (
  call npm ci
  if errorlevel 1 goto error
)
node setup.cjs
if errorlevel 1 goto error
cd web
node server.ts --lan
if errorlevel 1 goto error
exit /b 0
:error
echo Unable to start. Check Node.js 24, npm and port availability.
pause
exit /b 1
