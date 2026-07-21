#!/bin/bash
echo "==================================================="
echo "Starting DRISHTI v4.1 Demo Platform"
echo "==================================================="

echo "Installing backend dependencies..."
cd backend-node || exit
npm install
if [ $? -ne 0 ]; then
    echo "[ERROR] Failed to install npm dependencies."
    exit 1
fi

echo "Starting Backend Node Server (Port 3000)..."
node server.js &
NODE_PID=$!

echo "Starting Frontend Server (Port 8000)..."
cd ..
python3 -m http.server 8000 &
PY_PID=$!

echo "==================================================="
echo "[SUCCESS] Platform is running!"
echo "Backend: http://localhost:3000"
echo "Frontend: http://localhost:8000"
echo "==================================================="
echo "Press [CTRL+C] to stop both servers and exit..."

trap "kill $NODE_PID $PY_PID; echo 'Services stopped.'; exit" SIGINT SIGTERM
wait
