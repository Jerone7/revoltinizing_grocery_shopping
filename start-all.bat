@echo off
title NMStore - Starting All Apps
echo ======================================
echo   NMStore - Launching Local Dev Apps
echo ======================================
echo.

echo [1/3] Starting Combined Backend (port 5000)...
start "Combined Server" cmd /k "cd /d %~dp0react_grocery\server && npm install --silent && npm start"

echo Waiting 3 seconds for servers to initialise...
timeout /t 3 /nobreak >nul

echo [2/3] Starting Grocery Client  (Vite dev on 5173)...
start "Grocery Client" cmd /k "cd /d %~dp0react_grocery\client && npm install --silent && npm run dev"

echo [3/3] Starting Admin Client    (Vite dev on 5174)...
start "Admin Client"   cmd /k "cd /d %~dp0react_admin\client  && npm install --silent && npm run dev"

echo.
echo ======================================
echo   Local apps are launching!
echo   Combined backend: http://localhost:5000
echo   Grocery client:   http://localhost:5173
echo   Admin client:     http://localhost:5174
echo   Hosted admin:     http://localhost:5000/admin
echo ======================================
pause
