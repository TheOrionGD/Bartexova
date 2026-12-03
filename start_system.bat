@echo off
TITLE Bartexova Launcher

echo =========================================
echo Starting Bartexova System...
echo =========================================
echo.

echo Launching Backend Server in a new window...
start "Bartexova Backend API" cmd /k "npm run server"

echo Launching Frontend Dev Server in a new window...
start "Bartexova Frontend UI" cmd /k "npm run dev"

echo.
echo Both servers have been launched in separate terminal windows!
echo You can safely close this window now.
pause
