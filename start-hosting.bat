@echo off
title NMStore - Single Server Hosting
echo ======================================
echo   NMStore - Single Server Hosting
echo ======================================
echo.

echo [1/3] Building Grocery frontend...
cd /d %~dp0react_grocery\client
call npm install --silent
if errorlevel 1 goto :error
call npm run build
if errorlevel 1 goto :error

echo [2/3] Building Admin frontend...
cd /d %~dp0react_admin\client
call npm install --silent
if errorlevel 1 goto :error
call npm run build
if errorlevel 1 goto :error

echo [3/3] Starting Combined Store Host (public port 5000)...
start "Combined Host" cmd /k "cd /d %~dp0react_grocery\server && npm install --silent && npm start"

echo.
echo ======================================
echo   Hosting URLs
echo   Store: http://localhost:5000/
echo   Admin: http://localhost:5000/admin
echo ======================================
pause
exit /b 0

:error
echo.
echo Build failed. Please review the output above.
pause
exit /b 1
