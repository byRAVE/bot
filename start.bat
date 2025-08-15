@echo off
title Caucasus Roleplay Bot
echo Bot baslatiliyor...
cd /d "%~dp0"
:start
node index.js
echo Bot kapandi, 5 saniye sonra yeniden baslatiliyor...
timeout /t 5 /nobreak >nul
goto start
