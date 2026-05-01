@echo off
echo ==========================================
echo 🛡️ BOOTING CROWDVERSE MASTER ARCHITECTURE
echo ==========================================
echo.

echo [1/3] Starting Python YOLO AI Vision Engine...
start cmd /k "cd ai && python yolo_connector.py"

echo [2/3] Starting Node.js WebSocket Dispatch Broker...
start cmd /k "cd server && npm start"

echo [3/3] Starting React Authority Dashboard...
start cmd /k "cd client && npm run dev"

echo.
echo ALL SYSTEMS ONLINE!
echo Waiting 5 seconds for React to compile...
timeout /t 5 >nul

echo Launching Master Terminal in Chrome...
start http://localhost:3000

echo Launching Mobile Guard Sandbox in Chrome...
start http://localhost:3000/guard

exit
