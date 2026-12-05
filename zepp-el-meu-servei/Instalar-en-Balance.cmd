@echo off
cd /d "%~dp0"
powershell -NoProfile -Command "New-Item -ItemType Directory -Path 'assets\balance.r' -Force | Out-Null; [IO.File]::WriteAllBytes((Join-Path (Get-Location) 'assets\balance.r\icon.png'),[Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAB5ElEQVR4nO3dwU0DMRBAUQfRAzUg7jSQG3VAB5RBB9AKZaCUA6e9rBLWVmbma53/zkjG/nHiFezm8PD88tuEuaN/gVtnAJgBYAaAGQBmAJgBYAaAGQBmAJgBYAaAGQBmANh99YBPbx/VQw77+XwvG+tQ9feAPSz8WkWI9AB7XPi1zBCpnwEzLH5rufNICzDL4i+y5pMSYLbFX2TMy2MoLDzArK/+RfT83AGw0GNoz6vj+/Uxarg0x6/T5s9EHU3dATADwAwAMwDMADADwAwAMwDMADADwAwAMwDMADADwAwAMwDMADADwAwAMwDMADADwAwAMwDMADADwMrvEev5t79b4g6AGQBmAJgBYAaAGQBmAJgBYOUXYmvn7hnLvFirHm8LugMu3bCXdSNf9Xg9sABbk45elOrxeiEBeicbtSjV440oDzA6yWsXpXq8UZ6CYAaAGQBmAFh5gNGLnmsvkqrHG4XsgN5JRi1G9XgjsLegrclGL0b1eL3Qz4BLk85ajOrxeoQ/N3T2R5a1FvscUU9BsPAAlc9dJkTPzx0ASwkw6y7ImFfaDpgtQtZ8Ut+CZomQOQ+/P+AfU3x/wNoeQkz5DRo6z2MozAAwA8AMADMAzAAwA8AMADMAzAAwA8AMADMA7A/C9nUlt1FGUwAAAABJRU5ErkJggg=='))"
if errorlevel 1 goto fin
powershell -NoProfile -Command "$g=Get-Content graphics.json -Raw | ConvertFrom-Json; foreach($p in $g.PSObject.Properties){[IO.File]::WriteAllBytes((Join-Path (Get-Location) ('assets\balance.r\'+$p.Name)),[Convert]::FromBase64String($p.Value))}"
if errorlevel 1 goto fin
call npm ci
if errorlevel 1 goto fin
call "%USERPROFILE%\Documents\zeus-local\node_modules\.bin\zeus.cmd" preview -t "Amazfit Balance"
:fin
pause
