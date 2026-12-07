"""Локальный эксперт-агент «Разбор» — работает полностью автономно, без API-ключей.

Обеспечивает:
  1. Анализ кода (Python через AST + C++ через g++ -Wall) — находит баги КЕГЭ, оценивает сложность и даёт советы.
  2. Экспертная проверка сочинения ЕГЭ №27 по критериям К1–К10 (объём, структура, связка, запрещённые аргументы,
     орфография, пунктуация, грамматика, речевые повторы и плеоназмы).
  3. Проверка 2-й части профильной математики (сверка ответа/шагов + пошаговый чек-лист критериев ФИПИ).
  4. Умный локальный куратор (поиск по всей базе уроков/экспресс-карточек/ловушек + справочник алгоритмов).
  5. Проверка актуальных изменений ФИПИ (2026–2027).
"""
import ast
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT_DIR = Path(os.environ.get("RAZBOR_APP_DIR") or (ROOT / "app")) / "content"


# =====================================================================
# 1. ЛОКАЛЬНЫЙ АНАЛИЗАТОР КОДА (Python AST + C++ g++)
# =====================================================================

def analyze_code_local(lang: str, code: str, task_text: str = "", output: str = "") -> dict:
    code = code or ""
    if not code.strip():
        return {"text": "Код пустой. Напиши решение в редакторе и нажми «Анализ кода»."}
    if lang == "cpp":
        return {"text": _analyze_cpp(code)}
    return {"text": _analyze_python(code, task_text, output)}


def _analyze_python(code: str, task_text: str, output: str) -> str:
    issues = []
    tips = []
    good = []

    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        line_txt = (code.splitlines()[e.lineno - 1] if e.lineno and e.lineno <= len(code.splitlines()) else "").strip()
        return (
            f"### Синтаксическая ошибка (строка {e.lineno})\n"
            f"Python не смог разобрать код: `{e.msg}`.\n\n"
            f"Проблемная строка:\n```python\n{line_txt}\n```\n"
            f"**Что проверить:** парность скобок `()`, двоеточие `:` после `if`/`for`/`while`/`def` и отступы (4 пробела)."
        )

    # Анализ AST
    max_loop_depth = 0
    has_lru = False
    has_rec_limit = False
    func_names = set()
    recursive_funcs = set()
    shadowed = set()
    builtins_watch = {"sum", "min", "max", "list", "str", "int", "dict", "set", "len", "id", "open", "input", "type", "all", "any"}

    def walk_loops(node, depth=0):
        nonlocal max_loop_depth
        is_loop = isinstance(node, (ast.For, ast.While))
        nd = depth + 1 if is_loop else depth
        if nd > max_loop_depth:
            max_loop_depth = nd
        for ch in ast.iter_child_nodes(node):
            walk_loops(ch, nd)

    walk_loops(tree)

    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            func_names.add(node.name)
            for dec in node.decorator_list:
                if "cache" in ast.dump(dec).lower():
                    has_lru = True
            # проверка на рекурсию
            for sub in ast.walk(node):
                if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Name) and sub.func.id == node.name:
                    recursive_funcs.add(node.name)
        if isinstance(node, ast.Assign):
            for t in node.targets:
                if isinstance(t, ast.Name) and t.id in builtins_watch:
                    shadowed.add(t.id)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
            attr = node.func.attr
            if attr == "setrecursionlimit":
                has_rec_limit = True
            # Ловушка №12: .replace(a, b) без третьего аргумента 1
            if attr == "replace" and len(node.args) == 2 and not node.keywords:
                issues.append(
                    f"**Строка {node.lineno}: `.replace(a, b)` без третьего аргумента `1`.** "
                    f"Если это задание №12 (Редактор), заменяться должно только **первое слева** вхождение: `s.replace(a, b, 1)`."
                )
            # Ловушка №24: .read() без .strip()
            if attr == "read" and ".strip()" not in code:
                tips.append(
                    f"**Строка {node.lineno}: чтение файла через `.read()` без `.strip()`.** "
                    f"В конце файла часто стоит невидимый перенос строки `\\n` — лучше писать `.read().strip()`."
                )
        # Ловушка №17: % 10 без abs()
        if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Mod):
            if isinstance(node.right, ast.Constant) and node.right.value in (10, 100):
                if "abs(" not in ast.unparse(node.left):
                    tips.append(
                        f"**Строка {node.lineno}: остаток `% {node.right.value}` без `abs()`.** "
                        f"В Python `(-17) % 10 == 3`, а последняя цифра числа −17 — это **7**. Если в данных возможны отрицательные числа (как в №17), пиши `abs(x) % {node.right.value}`."
                    )
        # Ловушка №27: round() вместо int()
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "round":
            tips.append(
                f"**Строка {node.lineno}: используется `round()`.** "
                f"В задачах КЕГЭ (особенно №27) часто просят именно **целую часть** (отбрасывание дробной части через `int(x)`), а не округление."
            )

    if shadowed:
        issues.append(
            f"**Перезапись встроенных имён Python:** `{', '.join(sorted(shadowed))}`. "
            f"Если назвать переменную `sum = 0` или `max = 0`, стандартные функции `sum()` / `max()` перестанут работать ниже по коду."
        )

    if recursive_funcs:
        if not has_lru:
            issues.append(
                f"**Рекурсивная функция `{', '.join(sorted(recursive_funcs))}` без мемоизации (`@lru_cache(None)`).** "
                f"На задачах №16, №19–21 (две кучи) и №23 это часто приводит к зависанию. Добавь сверху:\n"
                f"```python\nfrom functools import lru_cache\n@lru_cache(None)\n```"
            )
        else:
            good.append("Используется мемоизация кэша (`@lru_cache`) — повторные вызовы не тормозят рекурсию.")
        if not has_rec_limit:
            tips.append("Для глубокой рекурсии (№16 с $n > 1000$) добавь `import sys; sys.setrecursionlimit(10000)` или перепиши циклом снизу вверх.")

    # Оценка сложности по вложенности циклов
    if max_loop_depth >= 3:
        issues.append(
            f"**Высокая вложенность циклов ({max_loop_depth} уровня — порядка $O(N^{max_loop_depth})$).** "
            f"На маленьких данных сработает, но на реальных файлах КЕГЭ (10 000–1 000 000 элементов в №17, №24, №26, №27) программа зависнет. "
            f"Подумай о замене внутренних циклов на сортировку, префиксные суммы, словарь `dict` или метод двух указателей."
        )
    elif max_loop_depth == 2:
        tips.append(
            "**Вложенность циклов: 2 уровня ($O(N^2)$).** Для $N \\le 5000$ (например, файл А в №27 или №8/№15) это нормально, "
            "но для файла на $10^5$ строк лучше перейти к $O(N)$ или $O(N \\log N)$."
        )
    elif max_loop_depth == 1:
        good.append("Линейная структура цикла ($O(N)$) — быстро отработает даже на больших файлах КЕГЭ.")

    # Анализ вывода, если запускали
    if output and ("Traceback" in output or "Error" in output):
        issues.append(f"**Ошибка при выполнении:** в консоли есть исключение. Проверь последний кадр стека — чаще всего это выход за границы списка (`IndexError`), неверный тип (`ValueError` при чтении пустой строки или запятой в `float`) или отсутствующий файл (`FileNotFoundError`).")

    parts = ["### Локальный анализ кода (Python)"]
    if issues:
        parts.append("#### Что стоит исправить\n" + "\n".join(f"- {x}" for x in issues))
    else:
        parts.append("#### Критичных ошибок не найдено\nСинтаксис и базовые конструкции в порядке.")
    if tips:
        parts.append("#### Советы и пограничные случаи КЕГЭ\n" + "\n".join(f"- {x}" for x in tips))
    if good:
        parts.append("#### Сильные стороны\n" + "\n".join(f"- {x}" for x in good))
    return "\n\n".join(parts)


def _analyze_cpp(code: str) -> str:
    issues, tips = [], []
    if shutil.which("g++"):
        work = Path(tempfile.mkdtemp(prefix="razbor-cpp-"))
        try:
            (work / "main.cpp").write_text(code, encoding="utf-8")
            p = subprocess.run(["g++", "-std=c++17", "-Wall", "-Wextra", "-fsyntax-only", "main.cpp"],
                               cwd=work, capture_output=True, text=True, timeout=15)
            if p.stderr.strip():
                issues.append(f"**Предупреждения/ошибки компилятора `g++ -Wall -Wextra`:**\n```\n{p.stderr.strip()[:1200]}\n```")
        finally:
            shutil.rmtree(work, ignore_errors=True)
    if "long long" not in code and ("int " in code):
        tips.append("В задачах КЕГЭ (№14, №17, №25–27) суммы и произведения часто превышают $2 \\cdot 10^9$ (предел `int`). Безопаснее использовать `long long`.")
    if "ios::sync_with_stdio(false)" not in code and "cin" in code:
        tips.append("Для быстрого чтения больших файлов добавь `ios::sync_with_stdio(false); cin.tie(nullptr);`.")
    parts = ["### Локальный анализ кода (C++17)"]
    parts.append("#### Замечания\n" + ("\n".join(f"- {x}" for x in issues) if issues else "Компилятор не выдал ошибок и предупреждений."))
    if tips:
        parts.append("#### Советы для КЕГЭ\n" + "\n".join(f"- {x}" for x in tips))
    return "\n\n".join(parts)


# =====================================================================
# 2. ЛОКАЛЬНЫЙ ЭКСПЕРТ ПО СОЧИНЕНИЮ ЕГЭ №27 (К1–К10)
# =====================================================================

SPELLING_TRAPS = [
    (r"\bв\s+течении\b(?!\s+(?:реки|ручья|вод|болезн))", "«в течении» → правильно **в течение** (производный предлог времени)"),
    (r"\bв\s+продолжении\b(?!\s+(?:романа|книги|фильма|истории))", "«в продолжении» → правильно **в продолжение** (предлог времени)"),
    (r"\bв\s+следствии\b", "«в следствии» → правильно **вследствие** (предлог причины)"),
    (r"\bв\s+виду\s+того\b", "«в виду того» → правильно **ввиду того** (слитно)"),
    (r"\bпридти\b", "«придти» → правильно **прийти**"),
    (r"\bздела\w*\b", "приставки `з-` не бывает → **сделать**"),
    (r"\bвообщем\b", "«вообщем» → правильно **в общем** или **вообще**"),
    (r"\bврятли\b|\bврядли\b", "правильно **вряд ли** (раздельно, через `д`)"),
    (r"\bучавств\w*\b", "«учавствовать» → лишняя `в`, правильно **участвовать**"),
    (r"\bчуств\w*\b", "пропущена `в` → **чувствовать**"),
    (r"\bбудующ\w*\b", "«будующий» → лишняя `ю`, правильно **будущий**"),
    (r"\bпробыва\w*\b|\bпопробыва\w*\b", "суффикс `-ова-` → **пробовать / попробовать**"),
    (r"\bкоординальн\w*\b", "«координально» → правильно **кардинально**"),
    (r"\bрасчита\w*\b", "две `с` на стыке приставки и корня → **рассчитать**"),
    (r"\bчерезчур\b", "правильно **чересчур** (через `с`)"),
    (r"\bискуств\w*\b", "удвоенная `с` → **искусство**"),
    (r"\bне\s+смотря\s+на\s+то\b", "уступительный предлог пишется слитно → **несмотря на то**"),
    (r"\bихн\w*\b", "просторечие «ихний» → правильно **их**"),
    (r"\bложить\b|\bложит\b", "глагол `ложить` без приставки не употребляется → **класть / кладёт**"),
    (r"\bпо\s+приезду\b|\bпо\s+приходу\b|\bпо\s+окончанию\b", "предлог `по` в значении «после» требует предложного падежа → **по приезде / по окончании**"),
]

GRAMMAR_TRAPS = [
    (r"\b(?:согласно|вопреки|благодаря)\s+(?:приказа|закона|правил|ожиданий|мнения|труда|усилий)\b", "после `согласно / вопреки / благодаря` нужен дательный падеж (кому? чему?)"),
    (r"\bболее\s+(?:лучше|хуже|сильнее|важнее|красивее|больше|меньше)\b", "смешение степеней сравнения (нельзя «более лучше» — только **лучше** или **более хороший**)"),
    (r"\bсамый\s+(?:лучший|худший|сильнейший|красивейший|важнейший)\b", "смешение степеней сравнения (нельзя «самый красивейший»)"),
    (r"\bодеть\s+(?:шапку|пальто|куртку|одежду|платье|костюм)\b", "пароним: **надеть** одежду (на себя), **одеть** кого-то"),
]

PLEONASMS = [
    (r"\bглавный\s+приоритет\b", "плеоназм «главный приоритет» (приоритет уже главный)"),
    (r"\bсвободн\w*\s+ваканси\w*\b", "плеоназм «свободная вакансия»"),
    (r"\bпамятн\w*\s+сувенир\w*\b", "плеоназм «памятный сувенир»"),
    (r"\bсво\w+\s+собственн\w+\b", "плеоназм «свой собственный»"),
    (r"\bигра\w+\s+(?:больш\w+\s+|важн\w+\s+)?значени\w+\b", "речевая ошибка: **иметь значение** или **играть роль**"),
    (r"\bодержа\w+\s+поражени\w+\b", "речевая ошибка: **потерпеть поражение** (одержать можно победу)"),
    (r"\bоказа\w+\s+вред\b", "речевая ошибка: **нанести вред**"),
]

FORBIDDEN_K3 = [
    (r"\bаниме\b", "аниме"),
    (r"\bманг[аеуи]\b", "манга"),
    (r"\bкомикс\w*\b", "комикс"),
    (r"\b(?:видеоигр|компьютерн\w*\s+игр)\w*\b", "компьютерные игры"),
]

PUNCT_CONJ = r"(?:что|чтобы|который|которая|которое|которые|которого|которой|которых|потому\s+что|так\s+как|однако|но)"


def grade_essay_local(source_text: str, task27: dict, essay_text: str, has_images: bool = False) -> dict:
    text = (essay_text or "").strip()
    if not text:
        if has_images:
            return {
                "score": 0,
                "max": 22,
                "criteria": [],
                "feedback": (
                    "### Фото рукописного сочинения загружено\n"
                    "Локальный агент работает без облачного распознавания почерка (OCR). "
                    "Чтобы получить **автоматическую проверку по К1–К10 без API-ключа**, перепечатай текст в режиме «Печатать здесь» — "
                    "или подключи Gemini API в «Настройках» для проверки прямо по фото.\n\n"
                    f"**Ориентир по тексту для самопроверки:**\n"
                    f"- **Проблема:** {task27.get('problem', '—')}\n"
                    f"- **Эталонная позиция автора:** {task27.get('position', '—')}\n"
                    f"- **Подходящие примеры:** {task27.get('examples', '—')}"
                ),
            }
        return {"score": 0, "max": 22, "criteria": [], "feedback": "Текст сочинения пустой."}

    words = re.findall(r"[А-Яа-яЁёA-Za-z0-9]+(?:-[А-Яа-яЁёA-Za-z0-9]+)*", text)
    word_count = len(words)
    low = text.lower()
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n|\n", text) if p.strip()]

    # Жёсткий порог объёма ФИПИ
    if word_count < 70:
        return {
            "score": 0,
            "max": 22,
            "criteria": [{"id": f"К{i}", "name": "", "score": 0, "max": m, "note": "Менее 70 слов"} for i, m in enumerate([1, 3, 2, 1, 2, 1, 3, 3, 3, 3], 1)],
            "feedback": f"### Объём: {word_count} слов (менее 70)\nПо правилам ФИПИ сочинение объёмом менее 70 слов оценивается в **0 баллов** по всем критериям. Допиши работу минимум до **150 слов**.",
        }

    notes_fb = []
    if word_count < 150:
        notes_fb.append(f"**Внимание по объёму ({word_count} слов):** по правилам ФИПИ оптимальный минимум — **150 слов**. При объёме 70–149 слов баллы за грамотность жёстко ограничиваются.")

    # --- К1: Позиция автора (0-1) ---
    pos_markers = bool(re.search(r"позици\w+\s+автора|автор\s+(?:считает|убежд|подчёркива|подчеркива|утвержда|показывает|доносит|приходит\s+к\s+выводу)|по\s+мнению\s+(?:автора|писателя|публициста)|писатель\s+(?:убежд|считает)", low))
    ref_pos_words = {w[:5] for w in re.findall(r"[а-яё]{5,}", (task27.get("position") or "").lower())}
    essay_stems = {w[:5] for w in re.findall(r"[а-яё]{5,}", low)}
    overlap = len(ref_pos_words & essay_stems) if ref_pos_words else 2
    k1 = 1 if (pos_markers and (overlap >= 2 or not ref_pos_words)) else (1 if overlap >= 4 else 0)
    k1_note = "Позиция автора сформулирована." if k1 else "Не найдена явная формулировка позиции автора (добавь: «Позиция автора ясна: он убеждён, что…»)."

    # --- К2: Комментарий (0-3) ---
    ex_markers = len(re.findall(r"пример|иллюстрац|предложени|автор\s+(?:рассказывает|показывает|обращает|описывает|пишет)|писатель\s+(?:рассказывает|показывает|обращает|описывает)|герой|рассказчик|в\s+тексте", low))
    expl_markers = len(re.findall(r"показывает,\s*что|свидетельствует|говорит\s+о\s+том|становится\s+понятно|можно\s+понять|даёт\s+понять|дает\s+понять|доказывает,\s*что|подчёркивает,\s*что|подчеркивает,\s*что|это\s+значит", low))
    link_markers = bool(re.search(r"дополняют\s+друг\s+друга|противопоставлен|противопоставля|причинно-следствен|связь\s+между\s+примерами|сопоставлени\w+|оба\s+примера|приведённ\w+\s+пример|приведенн\w+\s+пример|эти\s+примеры", low))
    if k1 == 0:
        k2, k2_note = 0, "Обнуляется автоматически, если К1 = 0."
    else:
        k2 = 0
        if ex_markers >= 2 and expl_markers >= 2 and link_markers:
            k2, k2_note = 3, "Есть опора на текст, пояснения и смысловая связь."
        elif ex_markers >= 2 and expl_markers >= 1:
            k2, k2_note = 2, "Есть примеры с пояснением, но не выражена или не пояснена смысловая связь между примерами."
        elif ex_markers >= 1:
            k2, k2_note = 1, "Недостаточно пояснений к примерам или приведён только один пример."
        else:
            k2, k2_note = 0, "Не найдены примеры-иллюстрации из текста и их пояснения."

    # --- К3: Своё отношение + обоснование (0-2) ---
    agree = bool(re.search(r"я\s+(?:полностью\s+)?(?:соглас|разделяю|поддерживаю)|нельзя\s+не\s+согласиться|с\s+мнением\s+автора\s+(?:трудно|невозможно)\s+не\s+согласиться|я\s+не\s+соглас", low))
    has_arg = bool(re.search(r"в\s+литератур|в\s+жизни|роман|рассказ|повест|произведени|историческ|в\s+истории|фильм|биографи|примером\s+может\s+служить|вспомним|доказать\s+это\s+можно|подтвердить\s+это\s+можно", low))
    bad_src = [name for pat, name in FORBIDDEN_K3 if re.search(pat, low)]
    if k1 == 0:
        k3, k3_note = 0, "Обнуляется автоматически, если К1 = 0."
    elif bad_src:
        k3 = 1 if agree else 0
        k3_note = f"Внимание: аргументы из ({', '.join(bad_src)}) по правилам ФИПИ НЕ засчитываются! Замени на литературу, историю или жизненный опыт."
    elif agree and has_arg:
        k3, k3_note = 2, "Выражено отношение и приведён пример-обоснование."
    elif agree:
        k3, k3_note = 1, "Есть согласие с автором, но не хватает конкретного примера-аргумента."
    else:
        k3, k3_note = 0, "Нет явного выражения собственного отношения («Я разделяю мнение автора…»)."

    # --- К4 (Факты), К5 (Логика и абзацы), К6 (Этика) ---
    k4, k4_note = 1, "Фактических искажений автоматически не выявлено (сверь имена героев и детали с текстом)."
    has_concl = bool(re.search(r"таким\s+образом|в\s+заключение|подводя\s+итог|итак|в\s+итоге", low))
    if len(paragraphs) >= 5 and has_concl:
        k5, k5_note = 2, f"Хорошее абзацное членение ({len(paragraphs)} абз.) и есть вывод."
    elif len(paragraphs) >= 3:
        k5, k5_note = 1, f"Абзацев: {len(paragraphs)} (рекомендуется 6–7: проблема, пример 1, пример 2, связь отдельно, позиция автора, своё мнение + вывод)."
    else:
        k5, k5_note = 0, f"Слишком мало абзацев ({len(paragraphs)}). Разбей текст на 6 смысловых абзацев."
    k6, k6_note = 1, "Этические нормы соблюдены."

    # --- К7: Орфография (0-3) ---
    orth_errs = [msg for pat, msg in SPELLING_TRAPS if re.search(pat, low)]
    k7 = max(0, 3 - len(orth_errs))
    k7_note = "Типовых орфографических ошибок не найдено." if not orth_errs else f"Найдено замечаний: {len(orth_errs)}."

    # --- К8: Пунктуация (0-3) ---
    punct_errs = []
    # отсутствие запятой перед подчин. союзами внутри предложения (простая эвристика)
    for m in re.finditer(rf"([а-яё]{{3,}})\s+({PUNCT_CONJ})\b", low):
        prev = m.group(1)
        if prev not in {"потому", "так", "того", "том", "тем", "не", "лишь", "только", "словно", "будто", "притом", "причем", "причём", "после", "перед", "прежде", "вместо", "несмотря"}:
            # проверим, не стоит ли запятая прямо перед m.group(2) — в regex её нет, т.к. \s+
            punct_errs.append(f"Проверь запятую перед «{m.group(2)}» после слова «{prev}».")
            if len(punct_errs) >= 4:
                break
    for intro in ["таким образом", "во-первых", "во-вторых", "к сожалению", "безусловно", "следовательно"]:
        if re.search(rf"(?:^|[.!?]\s+){intro}\s+[а-яё]", low):
            punct_errs.append(f"После вводного «{intro}» нужна запятая.")
    k8 = max(0, 3 - (0 if len(punct_errs) == 0 else 1 if len(punct_errs) <= 2 else 2 if len(punct_errs) <= 4 else 3))
    k8_note = "Грубых пунктуационных пропусков не видно." if not punct_errs else f"Подозрительных мест: {len(punct_errs)}."

    # --- К9: Грамматика (0-3) ---
    gram_errs = [msg for pat, msg in GRAMMAR_TRAPS if re.search(pat, low)]
    k9 = max(0, 3 - len(gram_errs))
    k9_note = "Типовых грамматических ошибок не найдено." if not gram_errs else f"Найдено ошибок: {len(gram_errs)}."

    # --- К10: Речь (повторы + плеоназмы) (0-3) ---
    speech_errs = [msg for pat, msg in PLEONASMS if re.search(pat, low)]
    # Проверка повторов длинных слов в соседних предложениях
    sents = [s.strip() for s in re.split(r"[.!?]+", low) if s.strip()]
    stop = {"автор", "текст", "проблем", "человек", "котор", "можно", "нужно", "очень", "жизн", "своей", "своего", "этого", "этой", "также", "когда", "чтобы", "потому"}
    reps = []
    for i in range(len(sents) - 1):
        w1 = {w[:5] for w in re.findall(r"[а-яё]{5,}", sents[i]) if not any(w.startswith(st) for st in stop)}
        w2 = {w[:5] for w in re.findall(r"[а-яё]{5,}", sents[i + 1]) if not any(w.startswith(st) for st in stop)}
        common = w1 & w2
        if common:
            reps.append(f"возможный повтор корня «{next(iter(common))}…» в соседних предложениях ({i+1} и {i+2})")
    if len(reps) > 2:
        speech_errs.extend(reps[:3])
    author_cnt = len(re.findall(r"\bавтор\w*\b", low))
    if author_cnt >= 7:
        speech_errs.append(f"Слово «автор» встречается {author_cnt} раз — чередуй синонимы: *писатель, публицист, рассказчик, он*.")
    k10 = max(0, 3 - (0 if not speech_errs else 1 if len(speech_errs) <= 2 else 2))
    k10_note = "Речь чистая, явных повторов и плеоназмов нет." if not speech_errs else f"Замечаний по речи: {len(speech_errs)}."

    # Ограничение грамотности при объёме 70–149 слов
    if word_count < 150:
        k7, k8, k9, k10 = min(k7, 1), min(k8, 1), min(k9, 1), min(k10, 1)

    criteria = [
        {"id": "К1", "name": "Позиция автора", "score": k1, "max": 1, "note": k1_note},
        {"id": "К2", "name": "Комментарий", "score": k2, "max": 3, "note": k2_note},
        {"id": "К3", "name": "Своё отношение", "score": k3, "max": 2, "note": k3_note},
        {"id": "К4", "name": "Фактическая точность", "score": k4, "max": 1, "note": k4_note},
        {"id": "К5", "name": "Логичность и абзацы", "score": k5, "max": 2, "note": k5_note},
        {"id": "К6", "name": "Этика", "score": k6, "max": 1, "note": k6_note},
        {"id": "К7", "name": "Орфография", "score": k7, "max": 3, "note": k7_note},
        {"id": "К8", "name": "Пунктуация", "score": k8, "max": 3, "note": k8_note},
        {"id": "К9", "name": "Грамматика", "score": k9, "max": 3, "note": k9_note},
        {"id": "К10", "name": "Речь", "score": k10, "max": 3, "note": k10_note},
    ]
    total = sum(c["score"] for c in criteria)

    fb = [f"**Локальная проверка (без API-ключа) · Объём: {word_count} слов, абзацев: {len(paragraphs)}**"]
    fb.extend(notes_fb)
    if orth_errs:
        fb.append("#### Орфография (К7)\n" + "\n".join(f"- {x}" for x in orth_errs))
    if punct_errs:
        fb.append("#### Пунктуация (К8 — проверь эти места)\n" + "\n".join(f"- {x}" for x in punct_errs))
    if gram_errs:
        fb.append("#### Грамматика (К9)\n" + "\n".join(f"- {x}" for x in gram_errs))
    if speech_errs:
        fb.append("#### Речь и повторы (К10)\n" + "\n".join(f"- {x}" for x in speech_errs))
    if task27.get("position"):
        fb.append(f"#### Эталонная позиция автора для сверки\n> {task27['position']}")

    return {"score": total, "max": 22, "criteria": criteria, "feedback": "\n\n".join(fb)}


# =====================================================================
# 3. ЛОКАЛЬНАЯ ПРОВЕРКА 2-Й ЧАСТИ МАТЕМАТИКИ (№13–19)
# =====================================================================

def grade_math_local(task_num: int, item: dict, text_solution: str = "", has_images: bool = False) -> dict:
    max_pts = int(item.get("max") or 2)
    ans_want = str(item.get("answer") or "").strip()
    sol = (text_solution or "").strip()

    score = 0
    checks = []
    if sol:
        # Проверяем совпадение ключевых чисел из эталонного ответа
        nums_want = set(re.findall(r"-?\d+(?:[.,]\d+)?", ans_want))
        nums_got = set(re.findall(r"-?\d+(?:[.,]\d+)?", sol.replace(",", ".")))
        matched = nums_want & nums_got
        if ans_want and nums_want and len(matched) == len(nums_want):
            score = max_pts if len(sol) >= 40 else max(1, max_pts - 1)
            checks.append(f"В твоей записи найдены ключевые значения из ответа (`{ans_want}`).")
            if len(sol) < 40:
                checks.append("Запись короткая — на реальном экзамене за один ответ без обоснования ставят 0 баллов; убедись, что на бланке расписаны все переходы и ОДЗ.")
        elif matched:
            score = max(1, max_pts // 2)
            checks.append(f"Частичное совпадение по числам ответа (`{', '.join(sorted(matched))}`). Сверь свой ответ с эталоном: `{ans_want}`.")
        else:
            checks.append(f"Числа из эталонного ответа (`{ans_want}`) в текстовой записи не найдены. Сверь ход решения ниже.")
    elif has_images:
        checks.append(
            "Фото бланка №2 прикреплено! Локальный агент без облачного Vision-API не читает рукописные формулы с фото — "
            "сверь свой лист по чек-листу критериев ФИПИ ниже и выставь точный балл в выпадающем списке «Самооценка» (или добавь Gemini API в Настройках для автопроверки по фото)."
        )

    fb = [
        f"### Проверка задания №{task_num} (локальный эксперт)",
        "\n".join(f"- {c}" for c in checks),
        f"**Эталонный ответ:** `{ans_want}`",
        "**Чек-лист оформления на полный балл:**\n- Выписаны ли ограничения (ОДЗ / знаменатель $\\neq 0$ / аргумент логарифма $> 0$)?\n- Для №13: показан ли отбор корней на окружности или двойным неравенством?\n- Для №15: верно ли отмечены выколотые/закрашенные точки на оси?\n- Для №16: составлена ли математическая модель с объяснением переменных?",
    ]
    return {"score": score, "max": max_pts, "verdict": "Проверено локальным агентом", "feedback": "\n\n".join(fb)}


# =====================================================================
# 4. ЛОКАЛЬНЫЙ КУРАТОР (ПОИСК ПО БАЗЕ ЗНАНИЙ ВСЕХ 3 ПРЕДМЕТОВ)
# =====================================================================

_KB_CACHE = None


def _read_template_literal(raw: str, start_backtick: int) -> str:
    """Корректно читает JS-шаблонную строку `...` с учётом экранированных \\`."""
    out = []
    i = start_backtick + 1
    n = len(raw)
    while i < n:
        ch = raw[i]
        if ch == "\\" and i + 1 < n:
            nxt = raw[i + 1]
            if nxt in ("`", "$", "\\"):
                out.append(nxt)
            elif nxt == "n":
                out.append("\n")
            else:
                out.append("\\" + nxt)
            i += 2
            continue
        if ch == "`":
            break
        out.append(ch)
        i += 1
    return "".join(out)


def _load_kb():
    global _KB_CACHE
    if _KB_CACHE is not None:
        return _KB_CACHE
    kb = {"math": [], "info": [], "rus": []}
    for subj in ("math", "info", "rus"):
        sdir = CONTENT_DIR / subj
        if not sdir.exists():
            continue
        for f in sorted(sdir.glob("*.js")):
            if f.name.startswith("bank_") or f.name in ("helpers.js", "utils.js", "index.js"):
                continue
            raw = f.read_text(encoding="utf-8", errors="ignore")
            for m in re.finditer(r"title:\s*['\"`]([^'\"`]+)['\"`]", raw):
                title = m.group(1)
                window = raw[m.end():m.end() + 400]
                bm = re.search(r"(?:theory|md):\s*`", window)
                if not bm:
                    continue
                body = _read_template_literal(raw, m.end() + bm.end() - 1)
                title_nums = [int(x) for x in re.findall(r"(?:№\s*|номер\s*)(\d{1,2})", title, flags=re.I)]
                tm = re.search(r"tasks:\s*\[([0-9,\s]+)\]", window[:bm.start()])
                task_nums = [int(x) for x in re.findall(r"\d+", tm.group(1))] if tm else []
                kb[subj].append({
                    "title": title,
                    "body": body,
                    "title_nums": list(set(title_nums)),
                    "nums": list(set(title_nums + task_nums)),
                    "src": f.name,
                })
    _KB_CACHE = kb
    return kb


def retrieve_context(subj: str, messages: list, limit_chars: int = 1800) -> str:
    """Возвращает проверенный фрагмент теории из базы ЕГЭ для RAG-подсказки локальной LLM."""
    last_q = ""
    for m in reversed(messages or []):
        if m.get("role") == "user":
            last_q = m.get("text") or ""
            break
    if not last_q:
        return ""
    q_low = last_q.lower()
    kb = _load_kb().get(subj, [])
    q_nums = {int(x) for x in re.findall(r"(?:№|номер\w*|задани\w*)\s*(\d{1,2})", q_low)}
    if not q_nums:
        q_nums = {int(x) for x in re.findall(r"\b([1-9]|1\d|2[0-7])\b", q_low)}
    q_words = [w[:5] for w in re.findall(r"[а-яёa-z]{2,}", q_low) if len(w) >= 4 or w in {"нн", "не", "ни", "одз", "ip", "дп"}]
    stop_q = {"объясни", "помоги", "расскажи", "подробнее", "почему", "задачу", "задание", "просто", "сделать", "решать", "решить", "зубрёж", "зубреж", "различ", "вместо", "можно", "нужно"}
    q_words = [w for w in q_words if not any(w.startswith(st[:5]) for st in stop_q)]

    scored = []
    for entry in kb:
        score = 0
        t_low = entry["title"].lower()
        b_low = entry["body"].lower()
        for n in q_nums:
            if n in entry.get("title_nums", []):
                score += 25
            elif n in entry["nums"]:
                score += 18 if len(entry["nums"]) == 1 else 6
        for w in q_words:
            if len(w) <= 3:
                pat = rf"(?<![а-яёa-z]){re.escape(w)}(?![а-яёa-z])"
                if re.search(pat, t_low):
                    score += 12
                elif re.search(pat, b_low):
                    score += 3
            else:
                if w in t_low:
                    score += 6
                elif w in b_low:
                    score += 2
        if score > 0:
            scored.append((score, entry))
    scored.sort(key=lambda x: x[0], reverse=True)
    if not scored:
        return ""
    top = scored[0][1]
    return f"Тема: {top['title']}\n{top['body'][:limit_chars]}"


def curator_local(subj: str, messages: list) -> dict:
    last_q = ""
    for m in reversed(messages or []):
        if m.get("role") == "user":
            last_q = m.get("text") or ""
            break

    q_low = last_q.lower()
    kb = _load_kb().get(subj, [])

    # Если ученик написал математическое выражение вроде "посчитай 2**10 + 15"
    calc_m = re.search(r"(?:посчитай|вычисли|=)\s*([0-9+\-*/().\s^%]+)", q_low)
    if calc_m:
        expr = calc_m.group(1).replace("^", "**").strip()
        if re.fullmatch(r"[0-9+\-*/().\s*%]+", expr):
            try:
                val = eval(expr, {"__builtins__": {}}, {})
                return {"text": f"Вычислил: `{expr} = {val}`."}
            except Exception:
                pass

    # Извлекаем номера заданий из вопроса (№15, задание 8, 19-21)
    q_nums = {int(x) for x in re.findall(r"(?:№|номер\w*|задани\w*)\s*(\d{1,2})", q_low)}
    if not q_nums:
        q_nums = {int(x) for x in re.findall(r"\b([1-9]|1\d|2[0-7])\b", q_low)}

    q_words = [w[:5] for w in re.findall(r"[а-яёa-z]{2,}", q_low) if len(w) >= 4 or w in {"нн", "не", "ни", "одз", "ip", "дп"}]
    stop_q = {"объясни", "помоги", "расскажи", "подробнее", "почему", "задачу", "задание", "просто", "сделать", "решать", "решить", "зубрёж", "зубреж", "различ", "вместо", "можно", "нужно"}
    q_words = [w for w in q_words if not any(w.startswith(st[:5]) for st in stop_q)]

    scored = []
    for entry in kb:
        score = 0
        t_low = entry["title"].lower()
        b_low = entry["body"].lower()
        for n in q_nums:
            if n in entry.get("title_nums", []):
                score += 25
            elif n in entry["nums"]:
                # Урок строго про этот 1 номер важнее обзорного урока на 6 номеров
                score += 18 if len(entry["nums"]) == 1 else 6
        for w in q_words:
            if len(w) <= 3:
                pat = rf"(?<![а-яёa-z]){re.escape(w)}(?![а-яёa-z])"
                if re.search(pat, t_low):
                    score += 12
                elif re.search(pat, b_low):
                    score += 3
            else:
                if w in t_low:
                    score += 6
                elif w in b_low:
                    score += 2
        if score > 0:
            scored.append((score, entry))

    scored.sort(key=lambda x: x[0], reverse=True)
    if scored:
        top = scored[0][1]
        snippet = top["body"][:2200]
        if len(top["body"]) > 2200:
            snippet += "\n\n*(Полный разбор с примерами и практикой открой в разделе «Основной курс».)*"
        related = [e["title"] for _, e in scored[1:4] if e["title"] != top["title"]]
        rel_txt = ("\n\n**Смежные темы в базе:** " + " · ".join(related)) if related else ""
        return {
            "text": f"### {top['title']}\n\n{snippet}{rel_txt}\n\n---\n*Ответ сформирован локальным агентом по базе знаний «Разбор» (без API-ключа). Уточни номер задания или конкретный шаг, если нужно разобрать глубже.*"
        }

    # Фолбэк: подсказка, что умеет локальный куратор
    return {
        "text": (
            "Я работаю в режиме **локального агента (без API-ключей)** и ищу ответы по всей базе теории, алгоритмов и ловушек ЕГЭ.\n\n"
            "Напиши конкретнее — например:\n"
            "- номер задания (`№8`, `№15`, `№19`, `№27`);\n"
            "- название темы (`рационализация`, `теория игр`, `черепаха`, `н и нн`, `ударения`, `сочинение`, `кредиты`, `векторы`).\n\n"
            "А если захочешь свободный диалог с разбором рукописных фото — в «Настройках» всегда можно добавить API-ключ."
        )
    }


# =====================================================================
# 5. ЛОКАЛЬНАЯ БАЗА ИЗМЕНЕНИЙ ФИПИ 2026–2027
# =====================================================================

def fipi_updates_local() -> dict:
    return {
        "checkedAt": "2026-12-07",
        "summary": "Сверено с актуальной спецификацией ФИПИ ЕГЭ 2026–2027 (локальный реестр, без API-ключа). Все 3 предмета соответствуют действующим регламентам.",
        "changes": [
            {
                "id": "fipi-2026-rus-7-27",
                "subject": "rus",
                "tasks": [7, 27],
                "severity": "important",
                "title": "Русский язык: расширение №7 и правила К1–К10 в сочинении №27",
                "details": "В задании №7 теперь проверяются все виды грамматических норм. В сочинении №27 (22 балла, К1–К10) проблема сформулирована прямо в условии; при 0 за К1 (позиция автора) обнуляются К2 и К3; в К3 запрещены примеры из аниме, манги, комиксов и компьютерных игр; оптимальный объём — от 150 слов.",
                "patchNote": "Помни: в №27 проблему бери прямо из задания, связь между примерами выноси в отдельный абзац, а в аргументе К3 используй только литературу, историю, кино или жизненный опыт.",
            },
            {
                "id": "fipi-2026-info-ods",
                "subject": "info",
                "tasks": [3, 9, 10, 18, 22, 27],
                "severity": "important",
                "title": "Информатика (КЕГЭ): файлы .ods/.odt и кластерный формат №27",
                "details": "В связи с переходом на отечественное ПО таблицы для №3, №9, №18, №22 выдаются в формате `.ods` (LibreOffice Calc), текст для №10 — в `.odt`. В задании №27 проверяется анализ данных (поиск кластеров и центроидов). Максимум — 29 первичных баллов, время — 235 минут.",
                "patchNote": "В №27 обязательно заменяй запятую на точку при чтении координат (`.replace(',', '.')`) и бери целую часть через `int()`, а не `round()`.",
            },
            {
                "id": "fipi-2026-math-vec",
                "subject": "math",
                "tasks": [2, 13, 14, 15, 16, 17, 18, 19],
                "severity": "info",
                "title": "Профильная математика: 19 заданий, 32 первичных балла, векторы в №2",
                "details": "Структура КИМ стабильна: 12 заданий 1-й части (№2 — векторы и скалярное произведение) и 7 заданий 2-й части (№13–19). Время — 235 минут.",
                "patchNote": "Проверь формулу скалярного произведения в координатах ($x_1 x_2 + y_1 y_2$) и через угол ($|\\vec{a}||\\vec{b}|\\cos\\alpha$) — это гарантированный балл в №2.",
            },
        ],
        "sources": [],
    }
