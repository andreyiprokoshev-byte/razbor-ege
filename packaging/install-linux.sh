#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="$HOME/.local/share/razbor-ege"
BIN_DIR="$HOME/.local/bin"
ICON_DIR="$HOME/.local/share/icons/hicolor/scalable/apps"
DESKTOP_DIR="$HOME/.local/share/applications"

mkdir -p "$APP_DIR" "$BIN_DIR" "$ICON_DIR" "$DESKTOP_DIR"

# Копируем файлы приложения (не затираем пользовательскую базу data/)
cp "$SRC_DIR/server.py" "$SRC_DIR/local_agent.py" "$SRC_DIR/launcher.py" "$APP_DIR/"
rm -rf "$APP_DIR/app"
cp -r "$SRC_DIR/app" "$APP_DIR/app"

# Переносим существующую базу прогресса, если её ещё нет в установленной папке
if [ -d "$SRC_DIR/data" ] && [ ! -f "$APP_DIR/data/razbor.sqlite3" ]; then
  mkdir -p "$APP_DIR/data"
  cp -r "$SRC_DIR/data/"* "$APP_DIR/data/" 2>/dev/null || true
fi

# Иконка
cp "$SRC_DIR/packaging/razbor-ege.svg" "$ICON_DIR/razbor-ege.svg"

# Скрипт запуска ~/.local/bin/razbor-ege
cat > "$BIN_DIR/razbor-ege" <<'LAUNCH'
#!/usr/bin/env bash
set -euo pipefail
APP_DIR="$HOME/.local/share/razbor-ege"
URL="http://127.0.0.1:8765"

# Поднимаем локальный Ollama, если установлен
OLLAMA_BIN="$(command -v ollama 2>/dev/null || echo "$HOME/.local/bin/ollama")"
if [ -x "$OLLAMA_BIN" ] && ! curl -sf http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  nohup "$OLLAMA_BIN" serve >"$HOME/.local/share/ollama/ollama.log" 2>&1 &
fi

if ! curl -sf "$URL/api/health" >/dev/null 2>&1; then
  nohup python3 "$APP_DIR/server.py" >"$APP_DIR/server.log" 2>&1 &
  for _ in $(seq 1 30); do
    curl -sf "$URL/api/health" >/dev/null 2>&1 && break
    sleep 0.15
  done
fi

if command -v chromium >/dev/null 2>&1; then
  exec chromium --app="$URL" --class=razbor-ege >/dev/null 2>&1 &
elif command -v google-chrome >/dev/null 2>&1; then
  exec google-chrome --app="$URL" --class=razbor-ege >/dev/null 2>&1 &
else
  exec xdg-open "$URL" >/dev/null 2>&1 &
fi
LAUNCH
chmod +x "$BIN_DIR/razbor-ege"

# Ярлык в меню приложений
cat > "$DESKTOP_DIR/razbor-ege.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Разбор — ЕГЭ
GenericName=Подготовка к ЕГЭ
Comment=Профильная математика, информатика (КЕГЭ) и русский язык
Exec=$BIN_DIR/razbor-ege
Icon=razbor-ege
Terminal=false
Categories=Education;Science;
StartupWMClass=razbor-ege
Keywords=ЕГЭ;математика;информатика;русский;
DESKTOP

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$DESKTOP_DIR" 2>/dev/null || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "$HOME/.local/share/icons/hicolor" 2>/dev/null || true

echo "Установлено! Запускай «Разбор — ЕГЭ» из меню приложений или командой: razbor-ege"
