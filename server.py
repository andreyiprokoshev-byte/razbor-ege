#!/usr/bin/env python3
"""«Разбор» — локальный сервер тренажёра ЕГЭ.

Только стандартная библиотека Python 3.8+.
  * раздаёт приложение из ./app
  * хранит ВЕСЬ прогресс (уроки, пробники, сочинения, чаты с куратором, настройки) в data/razbor.sqlite3
  * проксирует запросы к ИИ (Gemini API или любой OpenAI-совместимый API)
  * запускает код учеников (Python, C++) в изолированной временной папке с таймаутом

Запуск:  python3 server.py   →  http://127.0.0.1:8765
"""
import base64
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import local_agent

ROOT = Path(__file__).resolve().parent
APP = Path(os.environ.get("RAZBOR_APP_DIR") or (ROOT / "app"))
DATA = Path(os.environ.get("RAZBOR_DATA_DIR") or (ROOT / "data"))
DATA.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA / "razbor.sqlite3"
HOST = os.environ.get("RAZBOR_HOST", "127.0.0.1")
PORT = int(os.environ.get("RAZBOR_PORT", "8765"))

MIME = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
    ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
}

_db_lock = threading.Lock()


def db():
    con = sqlite3.connect(DB_PATH)
    con.execute("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated REAL NOT NULL)")
    return con


def kv_get_all():
    with _db_lock, db() as con:
        return {k: json.loads(v) for k, v in con.execute("SELECT k, v FROM kv")}


def kv_get(key, default=None):
    with _db_lock, db() as con:
        row = con.execute("SELECT v FROM kv WHERE k=?", (key,)).fetchone()
        return json.loads(row[0]) if row else default


def kv_put(key, value):
    with _db_lock, db() as con:
        con.execute("INSERT INTO kv(k, v, updated) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated",
                    (key, json.dumps(value, ensure_ascii=False), time.time()))


def backup_db():
    """Ежедневная резервная копия базы (храним 14 последних)."""
    if not DB_PATH.exists():
        return
    bdir = DATA / "backups"
    bdir.mkdir(exist_ok=True)
    name = bdir / time.strftime("razbor-%Y-%m-%d.sqlite3")
    if not name.exists():
        shutil.copy2(DB_PATH, name)
    for old in sorted(bdir.glob("razbor-*.sqlite3"))[:-14]:
        old.unlink()


# ---------------------------------------------------------------- ИИ

class AIError(Exception):
    pass


def ai_settings():
    s = kv_get("settings", {}) or {}
    return {
        "provider": s.get("aiProvider") or "ollama",
        "key": s.get("aiKey") or os.environ.get("GEMINI_API_KEY") or os.environ.get("OPENAI_API_KEY") or "",
        "model": s.get("aiModel") or "gemini-flash-latest",
        "ollamaUrl": (s.get("ollamaUrl") or os.environ.get("OLLAMA_HOST") or "http://127.0.0.1:11434").rstrip("/"),
        "ollamaModel": s.get("ollamaModel") or "gemma3:4b",
        "base": (s.get("aiBaseUrl") or "https://api.openai.com/v1").rstrip("/"),
    }


_setup_state = {"status": "idle", "stage": "", "percent": 0, "error": ""}


def _find_ollama_bin():
    cands = [
        shutil.which("ollama"),
        str(Path.home() / ".local" / "bin" / "ollama"),
        str(Path.home() / ".local" / "share" / "ollama" / "bin" / "ollama"),
        str(Path.home() / "AppData" / "Local" / "Programs" / "Ollama" / "ollama.exe"),
    ]
    for c in cands:
        if c and Path(c).is_file():
            return c
    return None


def _run_ollama_setup(model_name="gemma3:4b"):
    global _setup_state
    try:
        _setup_state = {"status": "running", "stage": "Проверяю Ollama…", "percent": 5, "error": ""}
        obin = _find_ollama_bin()
        if not obin:
            if os.name == "nt":
                _setup_state = {"status": "running", "stage": "Скачиваю Ollama для Windows…", "percent": 15, "error": ""}
                inst = Path(tempfile.gettempdir()) / "OllamaSetup.exe"
                urllib.request.urlretrieve("https://ollama.com/download/OllamaSetup.exe", inst)
                _setup_state = {"status": "running", "stage": "Устанавливаю Ollama…", "percent": 35, "error": ""}
                subprocess.run([str(inst), "/VERYSILENT", "/NORESTART"], timeout=300)
                obin = _find_ollama_bin()
            else:
                _setup_state = {"status": "running", "stage": "Скачиваю Ollama для Linux…", "percent": 15, "error": ""}
                odir = Path.home() / ".local" / "share" / "ollama"
                bdir = Path.home() / ".local" / "bin"
                odir.mkdir(parents=True, exist_ok=True)
                bdir.mkdir(parents=True, exist_ok=True)
                arc = Path(tempfile.gettempdir()) / "ollama-linux-amd64.tar.zst"
                urllib.request.urlretrieve("https://github.com/ollama/ollama/releases/latest/download/ollama-linux-amd64.tar.zst", arc)
                _setup_state = {"status": "running", "stage": "Распаковываю Ollama…", "percent": 35, "error": ""}
                subprocess.run(["tar", "--zstd", "-xf", str(arc), "-C", str(odir)], check=True, timeout=180)
                arc.unlink(missing_ok=True)
                link = bdir / "ollama"
                if link.exists() or link.is_symlink():
                    link.unlink()
                link.symlink_to(odir / "bin" / "ollama")
                obin = str(link)
        if not obin:
            raise RuntimeError("Не удалось установить Ollama автоматически. Установи вручную с https://ollama.com")
        # Запускаем ollama serve
        if not ollama_status()["running"]:
            _setup_state = {"status": "running", "stage": "Запускаю сервер Ollama…", "percent": 42, "error": ""}
            subprocess.Popen([obin, "serve"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            for _ in range(40):
                if ollama_status()["running"]:
                    break
                time.sleep(0.25)
        # Скачиваем модель через streaming API /api/pull
        st = ollama_status()
        if not any(m.startswith(model_name) for m in st["models"]):
            _setup_state = {"status": "running", "stage": f"Скачиваю модель {model_name} (~3,3 ГБ)…", "percent": 45, "error": ""}
            cfg = ai_settings()
            req = urllib.request.Request(
                cfg["ollamaUrl"] + "/api/pull",
                data=json.dumps({"name": model_name, "stream": True}).encode(),
                headers={"Content-Type": "application/json"},
            )
            with urllib.request.urlopen(req, timeout=1800) as resp:
                for line in resp:
                    if not line.strip():
                        continue
                    try:
                        ev = json.loads(line.decode())
                    except Exception:
                        continue
                    tot, comp = ev.get("total") or 0, ev.get("completed") or 0
                    pct = 45 + int(53 * (comp / tot)) if tot > 0 else _setup_state["percent"]
                    _setup_state = {"status": "running", "stage": f"{model_name}: {ev.get('status', 'загрузка…')}", "percent": min(98, pct), "error": ""}
        _setup_state = {"status": "done", "stage": f"Готово! {model_name} установлена и запущена.", "percent": 100, "error": ""}
    except Exception as e:
        _setup_state = {"status": "error", "stage": "Ошибка установки", "percent": 0, "error": str(e)}


def ollama_status():
    cfg = ai_settings()
    try:
        with urllib.request.urlopen(cfg["ollamaUrl"] + "/api/tags", timeout=1.5) as r:
            data = json.loads(r.read().decode())
            models = [m.get("name") for m in (data.get("models") or [])]
            return {"running": True, "models": models, "activeModel": cfg["ollamaModel"]}
    except Exception:
        return {"running": False, "models": [], "activeModel": cfg["ollamaModel"]}


def ollama_call(system, messages, want_json=False, subj=None):
    cfg = ai_settings()
    url = cfg["ollamaUrl"] + "/api/chat"
    # RAG: если передан предмет, подкладываем в system проверенную справку ФИПИ из нашей базы знаний,
    # чтобы локальная модель 4B никогда не путала номера заданий ЕГЭ и критерии.
    rag_note = ""
    if subj and not want_json:
        rag = local_agent.retrieve_context(subj, messages, limit_chars=900)
        if rag:
            rag_note = (
                "\n\n=== СПРАВКА ЕГЭ 2026–2027 (опирайся строго на неё) ===\n"
                + rag
            )
    msgs = []
    if system or rag_note:
        msgs.append({"role": "system", "content": (system or "") + rag_note})
    for m in messages:
        role = "assistant" if m.get("role") == "model" else "user"
        msg = {"role": role, "content": m.get("text") or ""}
        imgs = [im["data"] for im in (m.get("images") or []) if im.get("data")]
        if imgs:
            msg["images"] = imgs
        msgs.append(msg)
    body = {
        "model": cfg["ollamaModel"],
        "messages": msgs,
        "stream": False,
        "keep_alive": "30m",
        "options": {"temperature": 0.3, "num_ctx": 4096, "num_predict": -1},
    }
    if want_json:
        body["format"] = "json"
    res = http_json(url, body, {}, timeout=300)
    text = (res.get("message") or {}).get("content") or ""
    return {"text": text, "sources": [], "engine": f"ollama:{cfg['ollamaModel']}", "done_reason": res.get("done_reason")}


def http_json(url, body, headers, timeout=180):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", **headers})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:800]
        raise AIError(f"ИИ-сервис ответил ошибкой {e.code}: {detail}")
    except urllib.error.URLError as e:
        raise AIError(f"Нет связи с ИИ-сервисом: {e.reason}")


def ai_call(system, messages, search=False, want_json=False, subj=None):
    """messages: [{role: 'user'|'model', text: str, images: [{mime, data(base64)}]}]"""
    cfg = ai_settings()
    if cfg["provider"] == "ollama" or (not cfg["key"] and cfg["provider"] != "local"):
        return ollama_call(system, messages, want_json=want_json, subj=subj)
    if not cfg["key"]:
        raise AIError("Не задан ключ ИИ. Открой «Настройки» и выбери Ollama или вставь API-ключ.")
    if cfg["provider"] == "gemini":
        contents = []
        for m in messages:
            parts = [{"text": m.get("text") or ""}]
            for img in m.get("images") or []:
                parts.append({"inline_data": {"mime_type": img["mime"], "data": img["data"]}})
            contents.append({"role": "model" if m.get("role") == "model" else "user", "parts": parts})
        body = {"contents": contents, "generationConfig": {"temperature": 0.4}}
        if system:
            body["systemInstruction"] = {"parts": [{"text": system}]}
        if search:
            body["tools"] = [{"google_search": {}}]
        elif want_json:
            body["generationConfig"]["responseMimeType"] = "application/json"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{cfg['model']}:generateContent"
        res = http_json(url, body, {"x-goog-api-key": cfg["key"]})
        cands = res.get("candidates") or []
        if not cands:
            raise AIError("ИИ не вернул ответ: " + json.dumps(res.get("promptFeedback", res), ensure_ascii=False)[:400])
        text = "".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []))
        sources = []
        gm = cands[0].get("groundingMetadata") or {}
        for ch in gm.get("groundingChunks") or []:
            w = ch.get("web") or {}
            if w.get("uri"):
                sources.append({"title": w.get("title") or w["uri"], "url": w["uri"]})
        return {"text": text, "sources": sources}
    # OpenAI-совместимый
    msgs = [{"role": "system", "content": system}] if system else []
    for m in messages:
        role = "assistant" if m.get("role") == "model" else "user"
        if m.get("images"):
            content = [{"type": "text", "text": m.get("text") or ""}] + [
                {"type": "image_url", "image_url": {"url": f"data:{i['mime']};base64,{i['data']}"}} for i in m["images"]]
        else:
            content = m.get("text") or ""
        msgs.append({"role": role, "content": content})
    body = {"model": cfg["model"], "messages": msgs, "temperature": 0.4}
    if want_json:
        body["response_format"] = {"type": "json_object"}
    res = http_json(cfg["base"] + "/chat/completions", body, {"Authorization": "Bearer " + cfg["key"]})
    return {"text": res["choices"][0]["message"]["content"], "sources": []}


# ---------------------------------------------------------------- запуск кода

RUN_LIMIT_OUT = 512 * 1024


def run_code(lang, code, stdin="", files=None, timeout=20):
    timeout = max(1, min(int(timeout or 20), 300))
    work = Path(tempfile.mkdtemp(prefix="razbor-run-"))
    try:
        for f in files or []:
            name = os.path.basename(f.get("name") or "")
            if not name:
                continue
            p = work / name
            if f.get("base64"):
                p.write_bytes(base64.b64decode(f["base64"]))
            else:
                p.write_text(f.get("content") or "", encoding="utf-8")
        if lang == "python":
            (work / "main.py").write_text(code, encoding="utf-8")
            cmd = [sys.executable, "-u", "main.py"]
        elif lang == "cpp":
            if not shutil.which("g++"):
                return {"stdout": "", "stderr": "Компилятор g++ не установлен в системе.", "exit": -1, "ms": 0}
            (work / "main.cpp").write_text(code, encoding="utf-8")
            comp = subprocess.run(["g++", "-O2", "-std=c++17", "-o", "main", "main.cpp"], cwd=work,
                                  capture_output=True, text=True, timeout=60)
            if comp.returncode != 0:
                return {"stdout": "", "stderr": "Ошибка компиляции:\n" + comp.stderr[-RUN_LIMIT_OUT:], "exit": comp.returncode, "ms": 0, "compile": True}
            cmd = ["./main"]
        else:
            return {"stdout": "", "stderr": f"Язык {lang} не поддерживается сервером", "exit": -1, "ms": 0}
        t0 = time.time()
        env = {"PATH": os.environ.get("PATH", ""), "PYTHONIOENCODING": "utf-8", "HOME": str(work), "LANG": "C.UTF-8"}
        try:
            p = subprocess.run(cmd, cwd=work, input=stdin, capture_output=True, text=True, timeout=timeout, env=env)
            out, err, rc, to = p.stdout, p.stderr, p.returncode, False
        except subprocess.TimeoutExpired as e:
            out = (e.stdout or b"").decode(errors="replace") if isinstance(e.stdout, bytes) else (e.stdout or "")
            err = f"Превышено время выполнения ({timeout} с). Программа остановлена. Подумай о более быстром алгоритме или увеличь лимит в настройках."
            rc, to = -9, True
        ms = int((time.time() - t0) * 1000)
        if len(out) > RUN_LIMIT_OUT:
            out = out[:RUN_LIMIT_OUT] + "\n… вывод обрезан …"
        err = err.replace(str(work) + "/", "")
        return {"stdout": out, "stderr": err[-RUN_LIMIT_OUT:], "exit": rc, "ms": ms, "timeout": to}
    finally:
        shutil.rmtree(work, ignore_errors=True)


# ---------------------------------------------------------------- HTTP

class Handler(BaseHTTPRequestHandler):
    server_version = "Razbor/1.0"

    def log_message(self, fmt, *args):
        if "/api/" in (args[0] if args else ""):
            sys.stderr.write("%s - %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def _send(self, code, payload, ctype="application/json; charset=utf-8"):
        data = payload if isinstance(payload, bytes) else json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n).decode() or "{}") if n else {}

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/state":
            return self._send(200, kv_get_all())
        if path == "/api/health":
            return self._send(200, {"ok": True, "gpp": bool(shutil.which("g++")), "python": sys.version.split()[0], "ollama": ollama_status(), "setup": _setup_state})
        if path == "/api/ollama/setup-status":
            return self._send(200, _setup_state)
        if path == "/" or not Path(path).suffix:
            path = "/index.html"
        f = (APP / path.lstrip("/")).resolve()
        if APP not in f.parents and f != APP or not f.is_file():
            return self._send(404, {"error": "not found"})
        self._send(200, f.read_bytes(), MIME.get(f.suffix, "application/octet-stream"))

    def do_PUT(self):
        path = self.path.split("?")[0]
        if path.startswith("/api/state/"):
            key = path[len("/api/state/"):]
            if not key.replace("-", "").replace("_", "").isalnum():
                return self._send(400, {"error": "bad key"})
            kv_put(key, self._body())
            return self._send(200, {"ok": True})
        self._send(404, {"error": "not found"})

    def do_POST(self):
        path = self.path.split("?")[0]
        try:
            body = self._body()
            if path == "/api/ollama/setup":
                if _setup_state.get("status") != "running":
                    model = body.get("model") or ai_settings()["ollamaModel"]
                    threading.Thread(target=_run_ollama_setup, args=(model,), daemon=True).start()
                return self._send(200, _setup_state)
            if path == "/api/ai":
                res = ai_call(body.get("system") or "", body.get("messages") or [], bool(body.get("search")), bool(body.get("json")), body.get("subj"))
                return self._send(200, res)
            if path == "/api/local/analyze":
                return self._send(200, local_agent.analyze_code_local(
                    body.get("lang") or "python", body.get("code") or "", body.get("taskText") or "", body.get("output") or ""))
            if path == "/api/local/grade-essay":
                return self._send(200, local_agent.grade_essay_local(
                    body.get("sourceText") or "", body.get("task27") or {}, body.get("essayText") or "", bool(body.get("hasImages"))))
            if path == "/api/local/grade-math":
                return self._send(200, local_agent.grade_math_local(
                    int(body.get("taskNum") or 13), body.get("item") or {}, body.get("textSolution") or "", bool(body.get("hasImages"))))
            if path == "/api/local/curator":
                return self._send(200, local_agent.curator_local(body.get("subj") or "math", body.get("messages") or []))
            if path == "/api/local/updates":
                return self._send(200, local_agent.fipi_updates_local())
            if path == "/api/run":
                return self._send(200, run_code(body.get("lang"), body.get("code") or "", body.get("stdin") or "",
                                                body.get("files"), body.get("timeout") or 20))
            if path == "/api/import":
                for k, v in (body or {}).items():
                    kv_put(k, v)
                return self._send(200, {"ok": True})
        except AIError as e:
            return self._send(502, {"error": str(e)})
        except Exception as e:  # noqa
            return self._send(500, {"error": f"{type(e).__name__}: {e}"})
        self._send(404, {"error": "not found"})


def main():
    backup_db()
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"«Разбор» запущен: http://{HOST}:{PORT}  (данные: {DB_PATH})")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
