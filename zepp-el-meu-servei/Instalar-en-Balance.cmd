@echo off
cd /d "%~dp0"
call npm ci
if errorlevel 1 goto fin
call "%USERPROFILE%\Documents\zeus-local\node_modules\.bin\zeus.cmd" preview -t "Amazfit Balance"
:fin
pause
