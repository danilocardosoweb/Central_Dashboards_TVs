@echo off
cd /d "%~dp0"
node "%~dp0scripts\start-service.mjs" --open
if errorlevel 1 pause
