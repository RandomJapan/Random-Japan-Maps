@echo off
rem Le live "Climb Mount Fuji" : double-clique ici, puis laisse cette fenetre ouverte pendant le live.
chcp 65001 >nul
title Live Climb Mount Fuji
cd /d "%~dp0"
python -X utf8 serveur.py --ouvrir
echo.
pause
