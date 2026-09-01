@echo off
TITLE Barterly Launcher

echo =========================================
echo Starting Barterly System...
echo =========================================
echo.

echo Launching Backend Server in a new window...
start "Barterly Backend API" cmd /k "npm run server"

echo Launching Frontend Dev Server in a new window...
start "Barterly Frontend UI" cmd /k "npm run dev"

echo.
echo Both servers have been launched in separate terminal windows!
echo You can safely close this window now.
pause
