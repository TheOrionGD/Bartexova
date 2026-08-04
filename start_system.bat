@echo off
echo Starting Barterly System...

echo Starting Frontend...
start cmd /k "npm run dev"

echo Starting Backend...
start cmd /k "npm run server"

echo System started!
