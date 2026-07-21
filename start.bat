@echo off
echo ===================================================
echo Starting DRISHTI v4.1 Demo Platform
echo ===================================================

echo Installing backend dependencies...
cd backend-node
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install npm dependencies. Make sure Node.js is installed.
    pause
    exit /b %errorlevel%
)

if not exist ".env" (
    echo Creating .env file from .env.example...
    copy ..\.env.example .env >nul
)

echo Starting Backend Node Server (Port 3000)...
start "DRISHTI API Backend" cmd /c "node server.js"

echo Starting Frontend Server (Port 8000)...
cd ..
start "DRISHTI Frontend" cmd /c "python -m http.server 8000"

echo ===================================================
echo [SUCCESS] Platform is running!
echo Backend: http://localhost:3000
echo Frontend: http://localhost:8000
echo ===================================================
echo Press any key to stop both servers and exit...
pause >nul

taskkill /F /IM node.exe >nul 2>&1
taskkill /FI "WINDOWTITLE eq DRISHTI Frontend*" >nul 2>&1
echo Services stopped.
exit
