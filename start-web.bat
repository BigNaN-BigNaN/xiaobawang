@echo off
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
where pnpm >nul 2>&1 || goto missing
echo Open http://127.0.0.1:5173
call pnpm dev --port 5173 --strictPort
exit /b %errorlevel%
:missing
echo Install Node.js and pnpm first.
pause
exit /b 1
