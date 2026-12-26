@echo off
setlocal
cd /d "%~dp0" || goto error
set "Z=%USERPROFILE%\Documents\zeus-local\node_modules\.bin\zeus.cmd"
if not exist "%Z%" goto error
call npm.cmd ci --ignore-scripts --no-audit --no-fund || goto error
call "%Z%" preview -t "Amazfit Balance" || goto error
pause
exit /b
:error
echo No se pudo generar el QR. Revisa Zeus, npm y los mensajes anteriores.
pause
exit /b 1
