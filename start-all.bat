@echo off
setlocal

echo ========================================
echo Kebena Church - Start All Servers
echo ========================================
echo.

set ROOT=%~dp0

REM Main front page server (port 4000)
start "Main Server" cmd /k "cd /d %ROOT%\churchproject && npm start"

REM Lyric backend API (port 5000)
start "Lyric Backend" cmd /k "cd /d %ROOT%\public\plugin\lyric\src\kebena_backend && npm start"

REM Lyric frontend (Vite, port 3000)
start "Lyric Frontend" cmd /k "cd /d %ROOT%\public\plugin\lyric && npm run dev"

echo.
echo ========================================
echo Servers starting in new windows...
echo Main:    http://localhost:4000
echo Lyric UI: http://localhost:3000
echo Backend: http://localhost:5000
echo ========================================
echo.

REM Open main page after a brief delay
timeout /t 2 /nobreak >nul
start http://localhost:4000

endlocal
