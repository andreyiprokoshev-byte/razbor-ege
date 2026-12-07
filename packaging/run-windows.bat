@echo off
chcp 65001 >nul
title Разбор — подготовка к ЕГЭ
cd /d "%~dp0"
where python >nul 2>&1
if errorlevel 1 (
    echo Python 3 не найден! Установите Python 3 с https://www.python.org/downloads/ (поставьте галочку Add Python to PATH).
    pause
    exit /b 1
)
start "" http://127.0.0.1:8765
python server.py
