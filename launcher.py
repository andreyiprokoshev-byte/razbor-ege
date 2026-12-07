#!/usr/bin/env python3
"""Точка входа для standalone-сборок (Windows .exe и Linux binary через PyInstaller).

Запускает локальный сервер «Разбор» и автоматически открывает окно приложения.
Данные (прогресс, чаты, пробники) хранятся в папке пользователя (~/.razbor-ege/data).
"""
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

# При сборке PyInstaller файлы app/ лежат в sys._MEIPASS
if getattr(sys, "frozen", False):
    BUNDLE_DIR = Path(sys._MEIPASS)
    USER_DATA = Path.home() / ".razbor-ege" / "data"
    USER_DATA.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("RAZBOR_APP_DIR", str(BUNDLE_DIR / "app"))
    os.environ.setdefault("RAZBOR_DATA_DIR", str(USER_DATA))

import server  # noqa: E402

URL = f"http://{server.HOST}:{server.PORT}"


def server_up():
    try:
        with urllib.request.urlopen(URL + "/api/health", timeout=1) as r:
            return r.status == 200
    except Exception:
        return False


def open_app():
    for _ in range(30):
        if server_up():
            break
        time.sleep(0.15)
    # Пробуем открыть в режиме отдельного окна приложения (Chromium / Edge / Chrome)
    for exe in ("chromium", "google-chrome", "msedge", "chrome"):
        p = shutil.which(exe)
        if p:
            try:
                subprocess.Popen([p, f"--app={URL}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return
            except Exception:
                pass
    webbrowser.open(URL)


def main():
    if server_up():
        open_app()
        return
    threading.Thread(target=open_app, daemon=True).start()
    server.main()


if __name__ == "__main__":
    main()
