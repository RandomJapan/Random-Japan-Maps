@echo off
rem Le live "Your Japanese Village" : double-clique ici, puis laisse cette fenetre ouverte pendant le live.
chcp 65001 >nul
title Live Your Japanese Village
cd /d "%~dp0"
python -X utf8 serveur.py --ouvrir
echo.
pause
