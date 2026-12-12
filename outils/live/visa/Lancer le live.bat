@echo off
rem Le live "Visa for Japan" : double-clique ici, puis laisse cette fenetre ouverte pendant le live.
chcp 65001 >nul
title Live Visa for Japan
cd /d "%~dp0"
python -X utf8 serveur.py --ouvrir
echo.
pause
