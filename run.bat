@echo off
title InterviewAI Pro Launcher
echo ===================================================="
echo  Starting InterviewAI Pro Platform...
echo ===================================================="

set NODE_PATH="C:\Users\yashw\AppData\Local\ms-playwright-go\1.57.0\node.exe"

where node >nul 2>nul
if %errorlevel%==0 (
    set NODE_PATH=node
)

echo Launching InterviewAI Server on http://localhost:3000
start "" "http://localhost:3000"
%NODE_PATH% server.js
pause