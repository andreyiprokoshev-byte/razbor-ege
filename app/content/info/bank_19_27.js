// Банк задач КЕГЭ по информатике: задания 19–27
import { ri, pick, shuffle } from './utils.js';

// =====================================================================
// ВСПОМОГАТЕЛЬНЫЕ РЕШАТЕЛИ ДЛЯ ТЕОРИИ ИГР (№ 19–21)
// =====================================================================

function solve1HeapUp(W, add, mult) {
  // Возвращает массивы позиций S in [1 .. W-1]:
  // p1 (Петя за 1 ход), v1 (Ваня за 1 ход при любом ходе Пети),
  // p2 (Петя за 2 ход, но не за 1), v12 (Ваня за 1 или 2 ход, но не гарантированно за 1)
  const moves = (s) => [s + add, s * mult];
  const isWin = (s) => s >= W;
  const p1 = new Set(), v1 = new Set(), p2 = new Set(), v12 = new Set();

  for (let s = 1; s < W; s++) {
    if (moves(s).some(isWin)) p1.add(s);
  }
  for (let s = 1; s < W; s++) {
    if (!p1.has(s) && moves(s).every((nx) => p1.has(nx))) v1.add(s);
  }
  for (let s = 1; s < W; s++) {
    if (!p1.has(s) && moves(s).some((nx) => v1.has(nx))) p2.add(s);
  }
  for (let s = 1; s < W; s++) {
    if (!p1.has(s) && !v1.has(s) && !p2.has(s)) {
      const m = moves(s);
      if (m.every((nx) => p1.has(nx) || p2.has(nx)) && m.some((nx) => p2.has(nx))) v12.add(s);
    }
  }
  return { p1: [...p1], v1: [...v1], p2: [...p2], v12: [...v12] };
}

function solve2HeapsUp(W, A, add, mult) {
  const moves = (a, b) => [[a + add, b], [a, b + add], [a * mult, b], [a, b * mult]];
  const isWin = (a, b) => a + b >= W;
  const memo = new Map();
  // Статусы: 1 = P1, -1 = V1, 2 = P2, -2 = V12 (гарантированно за 1 или 2), 0 = другое
  function p1(a, b) { return !isWin(a, b) && moves(a, b).some(([x, y]) => isWin(x, y)); }
  function v1(a, b) { return !isWin(a, b) && !p1(a, b) && moves(a, b).every(([x, y]) => p1(x, y)); }
  function p2(a, b) {
    const k = `p2:${a},${b}`;
    if (memo.has(k)) return memo.get(k);
    const res = !isWin(a, b) && !p1(a, b) && moves(a, b).some(([x, y]) => v1(x, y));
    memo.set(k, res);
    return res;
  }
  function v12(a, b) {
    if (isWin(a, b) || p1(a, b) || v1(a, b) || p2(a, b)) return false;
    const ms = moves(a, b);
    return ms.every(([x, y]) => p1(x, y) || p2(x, y)) && ms.some(([x, y]) => p2(x, y));
  }
  function v1Fail(a, b) {
    return !isWin(a, b) && !p1(a, b) && moves(a, b).some(([x, y]) => p1(x, y));
  }

  const res = { v1Fail: [], p2: [], v12: [] };
  for (let s = 1; s < W - A; s++) {
    if (v1Fail(A, s)) res.v1Fail.push(s);
    if (p2(A, s)) res.p2.push(s);
    if (v12(A, s)) res.v12.push(s);
  }
  return res;
}

function solve1HeapDown(W, sub1, sub2) {
  // Ходы: s - sub1, s - sub2, floor(s / 2). Победа при s <= W.
  const moves = (s) => [s - sub1, s - sub2, Math.floor(s / 2)];
  const isWin = (s) => s <= W;
  const maxS = W * 5 + 30;
  const p1 = new Set(), v1 = new Set(), p2 = new Set(), v12 = new Set();

  for (let s = W + 1; s <= maxS; s++) {
    if (moves(s).some(isWin)) p1.add(s);
  }
  for (let s = W + 1; s <= maxS; s++) {
    if (!p1.has(s) && moves(s).every((nx) => p1.has(nx))) v1.add(s);
  }
  for (let s = W + 1; s <= maxS; s++) {
    if (!p1.has(s) && moves(s).some((nx) => v1.has(nx))) p2.add(s);
  }
  for (let s = W + 1; s <= maxS; s++) {
    if (!p1.has(s) && !v1.has(s) && !p2.has(s)) {
      const m = moves(s);
      if (m.every((nx) => p1.has(nx) || p2.has(nx)) && m.some((nx) => p2.has(nx))) v12.add(s);
    }
  }
  return { v1: [...v1], p2: [...p2], v12: [...v12] };
}

// =====================================================================
// ЗАДАНИЯ 19, 20, 21: Теория игр
// =====================================================================

function genGame19_1Heap(rnd) {
  const add = pick(rnd, [1, 2]);
  const mult = pick(rnd, [2, 3]);
  const W = mult === 2 ? ri(rnd, 45, 85) : ri(rnd, 60, 120);
  const g = solve1HeapUp(W, add, mult);
  const ans = Math.min(...g.v1);

  return {
    q: `Два игрока, Петя и Ваня, играют в следующую игру. Перед игроками лежит куча камней. Игроки ходят по очереди, первый ход делает Петя. За один ход игрок может добавить в кучу **${add}** ${add === 1 ? 'камень' : 'камня'} или увеличить количество камней в куче в **${mult} раза**.

Игра завершается в тот момент, когда количество камней в куче становится **не менее ${W}**. Победителем считается игрок, сделавший последний ход.

Укажите **минимальное** значение $S$ ($1 \\le S \\le ${W - 1}$), при котором Петя не может выиграть за один ход, но при **любом** ходе Пети Ваня может выиграть своим первым ходом.`,
    answer: String(ans),
    solution: `Используем рекурсивную функцию на Python:
\`\`\`python
def f(s, m):
    if s >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s + ${add}, m - 1), f(s * ${mult}, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print([s for s in range(1, ${W}) if not f(s, 1) and f(s, 2)])
\`\`\`
Минимальное такое $S$ равно **${ans}**.`,
  };
}

function genGame19_2Heaps(rnd) {
  const A = ri(rnd, 6, 11);
  const W = ri(rnd, 65, 95);
  const g = solve2HeapsUp(W, A, 1, 2);
  const ans = Math.min(...g.v1Fail);

  return {
    q: `Два игрока, Петя и Ваня, играют в игру с двумя кучами камней. За один ход игрок может добавить в одну из куч **1 камень** или увеличить количество камней в одной из куч в **2 раза**.

Игра завершается, когда суммарное количество камней в кучах становится **не менее ${W}**. В начальный момент в первой куче было **${A} камней**, во второй — $S$ камней ($1 \\le S \\le ${W - A - 1}$).

Известно, что Ваня выиграл своим первым ходом после **неудачного** первого хода Пети. Укажите **минимальное** значение $S$, когда такая ситуация возможна.`,
    answer: String(ans),
    solution: `При неудачном ходе Пети ищем $S$, для которого существует ход Пети, позволяющий Ване выиграть сразу (заменяем \`all\` на \`any\` для хода Пети):
\`\`\`python
def f(a, b, m):
    if a + b >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(a+1, b, m-1), f(a, b+1, m-1), f(a*2, b, m-1), f(a, b*2, m-1)]
    return any(h)

print(min(s for s in range(1, ${W - A}) if f(${A}, s, 2)))
\`\`\`
Обычно самый быстрый способ проиграть для Пети — удвоить большую кучу, а Ваня удваивает её ещё раз: $${A} + 4S \\ge ${W} \\Rightarrow S \\ge ${ans}$. Ответ: **${ans}**.`,
  };
}

function genGame19_Down(rnd) {
  const W = ri(rnd, 14, 22);
  const sub1 = 1, sub2 = 3;
  const g = solve1HeapDown(W, sub1, sub2);
  const ans = Math.min(...g.v1);

  return {
    q: `Петя и Ваня играют в игру с одной кучей камней. За один ход игрок может убрать из кучи **${sub1} камень**, убрать **${sub2} камня** или уменьшить количество камней в куче в **2 раза** (округляя вниз, если число нечётное).

Игра завершается, когда в куче остаётся **не более ${W} камней**. В начальный момент в куче было $S$ камней ($S > ${W}$).

Укажите **минимальное** значение $S$, при котором Петя не может выиграть за один ход, но при **любом** ходе Пети Ваня гарантированно выигрывает своим первым ходом.`,
    answer: String(ans),
    solution: `\`\`\`python
def f(s, m):
    if s <= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s - ${sub1}, m - 1), f(s - ${sub2}, m - 1), f(s // 2, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(min(s for s in range(${W + 1}, 200) if not f(s, 1) and f(s, 2)))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genGame20_1Heap(rnd) {
  const add = pick(rnd, [1, 2]);
  const mult = pick(rnd, [2, 3]);
  const W = mult === 2 ? ri(rnd, 45, 85) : ri(rnd, 60, 120);
  const g = solve1HeapUp(W, add, mult);
  const ans = Math.min(...g.p2);

  return {
    q: `В игре с одной кучей камней за один ход можно добавить **${add}** ${add === 1 ? 'камень' : 'камня'} или увеличить количество камней в **${mult} раза**. Игра завершается, когда камней становится **не менее ${W}**. Первый ход делает Петя.

Найдите **наименьшее** значение $S$ ($1 \\le S \\le ${W - 1}$), при котором у Пети есть выигрышная стратегия, причём Петя **не может** выиграть за один ход, но может выиграть своим **вторым ходом** независимо от того, как будет ходить Ваня.`,
    answer: String(ans),
    solution: `\`\`\`python
def f(s, m):
    if s >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s + ${add}, m - 1), f(s * ${mult}, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(min(s for s in range(1, ${W}) if not f(s, 1) and f(s, 3)))
\`\`\`
Подходящие значения: ${g.p2.slice(0, 6).join(', ')}${g.p2.length > 6 ? '...' : ''}. Наименьшее — **${ans}**.`,
  };
}

function genGame20_2Heaps(rnd) {
  const A = ri(rnd, 6, 10);
  const W = ri(rnd, 65, 90);
  const g = solve2HeapsUp(W, A, 1, 2);
  const ans = Math.min(...g.p2);

  return {
    q: `В игре с двумя кучами камней за один ход можно добавить **1 камень** в любую кучу или увеличить количество камней в любой куче в **2 раза**. Игра завершается, когда сумма камней в кучах становится **не менее ${W}**. В первой куче **${A} камней**, во второй — $S$ камней ($1 \\le S \\le ${W - A - 1}$).

Найдите **наименьшее** значение $S$, при котором у Пети есть выигрышная стратегия: он не может выиграть за один ход, но гарантированно выигрывает своим **вторым ходом** при любой игре Вани.`,
    answer: String(ans),
    solution: `\`\`\`python
from functools import lru_cache

@lru_cache(None)
def f(a, b, m):
    if a + b >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(a+1, b, m-1), f(a, b+1, m-1), f(a*2, b, m-1), f(a, b*2, m-1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print([s for s in range(1, ${W - A}) if not f(${A}, s, 1) and f(${A}, s, 3)])
\`\`\`
Наименьшее значение $S$ равно **${ans}**.`,
  };
}

function genGame20_Down(rnd) {
  const W = ri(rnd, 14, 22);
  const g = solve1HeapDown(W, 1, 3);
  const ans = Math.max(...g.p2);

  return {
    q: `В игре с одной кучей камней за один ход можно убрать **1 камень**, убрать **3 камня** или уменьшить кучу в **2 раза** (округляя вниз). Игра завершается, когда в куче остаётся **не более ${W} камней**.

Найдите **наибольшее** значение $S > ${W}$, при котором Петя не может выиграть первым ходом, но гарантированно выигрывает своим **вторым ходом** при любой игре Вани.`,
    answer: String(ans),
    solution: `\`\`\`python
def f(s, m):
    if s <= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s - 1, m - 1), f(s - 3, m - 1), f(s // 2, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(max(s for s in range(${W + 1}, 200) if not f(s, 1) and f(s, 3)))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genGame21_1Heap(rnd) {
  const add = pick(rnd, [1, 2]);
  const mult = pick(rnd, [2, 3]);
  const W = mult === 2 ? ri(rnd, 45, 85) : ri(rnd, 60, 120);
  const g = solve1HeapUp(W, add, mult);
  const ans = Math.min(...g.v12);

  return {
    q: `В игре с одной кучей камней за один ход можно добавить **${add}** ${add === 1 ? 'камень' : 'камня'} или увеличить количество камней в **${mult} раза**. Игра завершается, когда в куче **не менее ${W} камней**. Первый ход делает Петя.

Найдите **минимальное** значение $S$ ($1 \\le S \\le ${W - 1}$), при котором у Вани есть выигрышная стратегия, позволяющая ему выиграть **первым или вторым ходом** при любой игре Пети, но у Вани **нет** стратегии, позволяющей гарантированно выиграть первым ходом.`,
    answer: String(ans),
    solution: `\`\`\`python
def f(s, m):
    if s >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s + ${add}, m - 1), f(s * ${mult}, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(min(s for s in range(1, ${W}) if not f(s, 2) and f(s, 4)))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genGame21_2Heaps(rnd) {
  let A, W, g;
  for (let tries = 0; tries < 40; tries++) {
    A = ri(rnd, 6, 10);
    W = ri(rnd, 65, 90);
    g = solve2HeapsUp(W, A, 1, 2);
    if (g.v12.length > 0) break;
  }
  const ans = Math.min(...g.v12);

  return {
    q: `В игре с двумя кучами камней за один ход можно добавить **1 камень** в любую кучу или увеличить количество камней в любой куче в **2 раза**. Игра завершается, когда сумма камней становится **не менее ${W}**. В первой куче **${A} камней**, во второй — $S$ камней ($1 \\le S \\le ${W - A - 1}$).

Найдите **минимальное** значение $S$, при котором у Вани есть стратегия, позволяющая гарантированно выиграть **первым или вторым ходом** при любой игре Пети, но нет стратегии гарантированного выигрыша первым ходом.`,
    answer: String(ans),
    solution: `\`\`\`python
from functools import lru_cache

@lru_cache(None)
def f(a, b, m):
    if a + b >= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(a+1, b, m-1), f(a, b+1, m-1), f(a*2, b, m-1), f(a, b*2, m-1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(min(s for s in range(1, ${W - A}) if not f(${A}, s, 2) and f(${A}, s, 4)))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genGame21_Down(rnd) {
  const W = ri(rnd, 14, 22);
  const g = solve1HeapDown(W, 1, 3);
  const ans = Math.min(...g.v12);

  return {
    q: `В игре с одной кучей камней за один ход можно убрать **1 камень**, убрать **3 камня** или уменьшить кучу в **2 раза** (округляя вниз). Игра завершается, когда в куче остаётся **не более ${W} камней**.

Найдите **минимальное** значение $S > ${W}$, при котором у Вани есть стратегия гарантированного выигрыша **первым или вторым ходом**, но нет стратегии гарантированного выигрыша первым ходом.`,
    answer: String(ans),
    solution: `\`\`\`python
def f(s, m):
    if s <= ${W}: return m % 2 == 0
    if m == 0: return False
    h = [f(s - 1, m - 1), f(s - 3, m - 1), f(s // 2, m - 1)]
    return any(h) if (m - 1) % 2 == 0 else all(h)

print(min(s for s in range(${W + 1}, 200) if not f(s, 2) and f(s, 4)))
\`\`\`
Ответ: **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 22: Многопоточные процессы (22.ods)
// =====================================================================

function genTask22(rnd, mode) {
  const N = 12;
  const procs = [];
  const finish = {};
  for (let id = 1; id <= N; id++) {
    const dur = ri(rnd, 2, 12);
    let deps = [];
    if (id > 3 && rnd() < 0.8) {
      const k = rnd() < 0.55 ? 1 : 2;
      const pool = Array.from({ length: id - 1 }, (_, i) => i + 1);
      deps = shuffle(rnd, pool).slice(0, k).sort((a, b) => a - b);
    }
    const start = deps.length === 0 ? 0 : Math.max(...deps.map((d) => finish[d]));
    finish[id] = start + dur;
    procs.push([id, dur, deps.length ? deps.join('; ') : '0']);
  }

  const sheet = [['ID процесса B', 'Время выполнения (мс)', 'ID процесса(ов) A'], ...procs];
  const finArr = Object.values(finish).sort((a, b) => a - b);

  if (mode === 0) {
    const ans = Math.max(...finArr);
    return {
      q: `В файле \`22.ods\` содержится информация о совокупности вычислительных процессов, которые могут выполняться параллельно или последовательно. Если в третьем столбце указан \`0\`, процесс независим; иначе он может начаться только после завершения всех указанных в нём процессов.

Определите **минимальное время** (в миллисекундах), через которое завершится выполнение **всей совокупности процессов** (при условии, что все независимые процессы стартуют одновременно в момент 0).`,
      files: [{ name: '22.ods', sheets: { 'Лист1': sheet } }],
      answer: String(ans),
      solution: `Для каждого процесса время завершения равно:
$$t_{\\text{кон}}(i) = \\max_{p \\in \\text{deps}(i)} t_{\\text{кон}}(p) + \\text{время}(i)$$
В LibreOffice Calc это считается столбцом формул с \`МАКС\`, а итог — максимум по всему столбцу.
Ответ: **${ans}** мс.`,
    };
  }

  if (mode === 1) {
    const T = finArr[Math.floor(N / 2)];
    const ans = finArr.filter((t) => t <= T).length;
    return {
      q: `В файле \`22.ods\` дана таблица зависимостей вычислительных процессов. Все независимые процессы запускаются одновременно в момент $t = 0$, а каждый зависимый — сразу после завершения всех процессов, от которых он зависит.

Сколько процессов **успеют полностью завершиться** к моменту времени **$T = ${T}$ мс** (включительно)?`,
      files: [{ name: '22.ods', sheets: { 'Лист1': sheet } }],
      answer: String(ans),
      solution: `Вычислим время окончания каждого процесса: ${Object.entries(finish).map(([id, t]) => `P${id}: ${t}`).join(', ')}.
Из них не позднее ${T} мс завершаются **${ans}** процессов.`,
    };
  }

  // mode === 2: максимальное число одновременно выполняющихся процессов
  const maxT = Math.max(...finArr);
  let maxPar = 0;
  for (let t = 0; t < maxT; t++) {
    let cur = 0;
    for (const [id, dur] of procs) {
      const st = finish[id] - dur;
      if (st <= t && t < finish[id]) cur++;
    }
    if (cur > maxPar) maxPar = cur;
  }
  return {
    q: `В файле \`22.ods\` дана таблица зависимостей вычислительных процессов. Все независимые процессы стартуют в момент $t = 0$, каждый зависимый — сразу после завершения всех процессов, от которых он зависит.

Определите **максимальное количество процессов**, которые выполняются **одновременно** в течение некоторого ненулевого интервала времени.`,
    files: [{ name: '22.ods', sheets: { 'Лист1': sheet } }],
    answer: String(maxPar),
    solution: `Для каждого процесса находим интервал выполнения $[t_{\\text{нач}},\\ t_{\\text{кон}})$ и на каждом единичном интервале $[t,\\ t+1)$ считаем, сколько процессов активно.
Максимум одновременно работающих процессов равен **${maxPar}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 23: Динамика (количество программ)
// =====================================================================

function genTask23Up(rnd) {
  const start = ri(rnd, 2, 5);
  const must = ri(rnd, 10, 14);
  const end = ri(rnd, 26, 36);
  const forbid = ri(rnd, must + 3, end - 3);

  function countWays(a, b, bad) {
    if (a > b || a === bad) return 0;
    const dp = Array(b + 1).fill(0);
    dp[a] = 1;
    for (let x = a; x < b; x++) {
      if (dp[x] === 0) continue;
      for (const nx of [x + 1, x + 2, x * 2]) {
        if (nx <= b && nx !== bad) dp[nx] += dp[x];
      }
    }
    return dp[b];
  }
  const ans = countWays(start, must, forbid) * countWays(must, end, forbid);

  return {
    q: `Исполнитель преобразует число на экране. У исполнителя есть три команды:
1. **Прибавить 1**
2. **Прибавить 2**
3. **Умножить на 2**

Сколько существует программ, для которых при исходном числе **${start}** результатом является число **${end}**, при этом траектория вычислений **содержит** число **${must}** и **не содержит** число **${forbid}**?`,
    answer: String(ans),
    solution: `Разобьём задачу на два независимых участка: от ${start} до ${must} и от ${must} до ${end}, затем перемножим результаты:
\`\`\`python
def f(a, b):
    if a > b or a == ${forbid}: return 0
    if a == b: return 1
    return f(a + 1, b) + f(a + 2, b) + f(a * 2, b)

print(f(${start}, ${must}) * f(${must}, ${end}))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genTask23Down(rnd) {
  const end = ri(rnd, 2, 4);
  const must = ri(rnd, 9, 13);
  const start = ri(rnd, 28, 40);
  const forbid = ri(rnd, must + 3, start - 3);

  function f(a, b) {
    if (a < b || a === forbid) return 0;
    if (a === b) return 1;
    return f(a - 1, b) + f(a - 2, b) + f(Math.floor(a / 2), b);
  }
  const ans = f(start, must) * f(must, end);

  return {
    q: `У исполнителя есть три команды:
1. **Вычесть 1**
2. **Вычесть 2**
3. **Разделить нацело на 2** (команда \`// 2\`)

Сколько существует программ, которые преобразуют число **${start}** в число **${end}**, при этом траектория вычислений **содержит** число **${must}** и **не содержит** число **${forbid}**?`,
    answer: String(ans),
    solution: `\`\`\`python
from functools import lru_cache

@lru_cache(None)
def f(a, b):
    if a < b or a == ${forbid}: return 0
    if a == b: return 1
    return f(a - 1, b) + f(a - 2, b) + f(a // 2, b)

print(f(${start}, ${must}) * f(${must}, ${end}))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genTask23TwoMust(rnd) {
  const a = ri(rnd, 1, 3);
  const m1 = ri(rnd, 7, 10);
  const m2 = ri(rnd, 15, 19);
  const b = ri(rnd, 28, 35);
  const bad = ri(rnd, m2 + 2, b - 2);

  function f(x, y) {
    if (x > y || x === bad) return 0;
    if (x === y) return 1;
    return f(x + 1, y) + f(x + 3, y) + f(x * 2, y);
  }
  const ans = f(a, m1) * f(m1, m2) * f(m2, b);

  return {
    q: `У исполнителя есть три команды:
1. **Прибавить 1**
2. **Прибавить 3**
3. **Умножить на 2**

Сколько существует программ, преобразующих число **${a}** в число **${b}**, траектория которых **содержит** оба числа **${m1}** и **${m2}** и **не содержит** число **${bad}**?`,
    answer: String(ans),
    solution: `Умножаем количество программ на трёх последовательных участках: $${a} \\to ${m1} \\to ${m2} \\to ${b}$:
\`\`\`python
def f(x, y):
    if x > y or x == ${bad}: return 0
    if x == y: return 1
    return f(x + 1, y) + f(x + 3, y) + f(x * 2, y)

print(f(${a}, ${m1}) * f(${m1}, ${m2}) * f(${m2}, ${b}))
\`\`\`
Ответ: **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 24: Обработка символьных строк (24.txt)
// =====================================================================

function genTask24NoAdj(rnd) {
  const N = 3500;
  const alph = ['A', 'B', 'C', 'D', 'E'];
  let s = '';
  for (let i = 0; i < N; i++) s += pick(rnd, alph);
  const forbid = pick(rnd, ['AB', 'CD', 'DE']);
  const parts = s.split(forbid);
  let best = 0;
  for (let i = 0; i < parts.length; i++) {
    let len = parts[i].length;
    if (i > 0) len += 1; // второй символ предыдущего forbid (например 'B')
    if (i < parts.length - 1) len += 1; // первый символ следующего forbid (например 'A')
    if (len > best) best = len;
  }

  return {
    q: `Текстовый файл \`24.txt\` состоит не более чем из $10^6$ заглавных латинских букв \`A, B, C, D, E\`.

Определите **максимальное количество идущих подряд символов**, среди которых **нет** сочетания символов **\`${forbid}\`** (идущих подряд).`,
    files: [{ name: '24.txt', content: s }],
    answer: String(best),
    solution: `Заменим каждое вхождение \`${forbid}\` на \`${forbid[0]} ${forbid[1]}\` (вставим пробел между символами пары, чтобы не потерять крайние буквы!) и возьмём максимальную длину фрагмента после \`split()\`:
\`\`\`python
s = open('24.txt').read().strip()
s = s.replace('${forbid}', '${forbid[0]} ${forbid[1]}')
print(max(len(x) for x in s.split()))
\`\`\`
Ответ: **${best}**.`,
  };
}

function genTask24TwoPointers(rnd) {
  const N = 3500;
  const alph = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  let s = '';
  for (let i = 0; i < N; i++) s += pick(rnd, alph);
  const target = pick(rnd, ['A', 'B', 'C']);
  const K = ri(rnd, 15, 30);

  let l = 0, cnt = 0, best = 0;
  for (let r = 0; r < N; r++) {
    if (s[r] === target) cnt++;
    while (cnt > K) {
      if (s[l] === target) cnt--;
      l++;
    }
    if (r - l + 1 > best) best = r - l + 1;
  }

  return {
    q: `Текстовый файл \`24.txt\` содержит строку из заглавных латинских букв.

Определите **максимальную длину** непрерывной подстроки, в которой буква **\`${target}\`** встречается **не более ${K} раз**.`,
    files: [{ name: '24.txt', content: s }],
    answer: String(best),
    solution: `Классический метод двух указателей (скользящее окно) за линейное время $O(N)$:
\`\`\`python
s = open('24.txt').read().strip()
l = cnt = best = 0
for r, ch in enumerate(s):
    if ch == '${target}':
        cnt += 1
    while cnt > ${K}:
        if s[l] == '${target}':
            cnt -= 1
        l += 1
    best = max(best, r - l + 1)
print(best)
\`\`\`
Ответ: **${best}**.`,
  };
}

function genTask24Pairs(rnd) {
  const N = 3500;
  const vowels = 'AO';
  const cons = 'CDF';
  const all = vowels + cons;
  let s = '';
  for (let i = 0; i < N; i++) s += all[Math.floor(rnd() * all.length)];

  // Максимальное количество подряд идущих пар «согласная + гласная»
  let best = 0;
  for (const offset of [0, 1]) {
    let cur = 0;
    for (let i = offset; i + 1 < N; i += 2) {
      if (cons.includes(s[i]) && vowels.includes(s[i + 1])) {
        cur++;
        if (cur > best) best = cur;
      } else {
        cur = 0;
      }
    }
  }

  return {
    q: `Текстовый файл \`24.txt\` состоит из символов \`A, O, C, D, F\`.

Определите **максимальное количество идущих подряд пар** вида **«согласная + гласная»** (согласные: \`C, D, F\`; гласные: \`A, O\`). Например, в строке \`CAFO\` две такие пары (\`CA\` и \`FO\`).`,
    files: [{ name: '24.txt', content: s }],
    answer: String(best),
    solution: `Заменим все согласные на \`C\`, все гласные на \`V\`, затем переберём два возможных сдвига (чётные и нечётные индексы начала пар) или используем динамику:
\`\`\`python
s = open('24.txt').read().strip()
s = s.replace('D', 'C').replace('F', 'C').replace('O', 'A')
dp = [0] * len(s)
for i in range(1, len(s)):
    if s[i-1:i+1] == 'CA':
        dp[i] = (dp[i-2] if i >= 2 else 0) + 1
print(max(dp))
\`\`\`
Ответ: **${best}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 25: Маски чисел и делители
// =====================================================================

function genTask25MaskMax(rnd) {
  const d1 = ri(rnd, 1, 8);
  const d2 = ri(rnd, 0, 9);
  const d3 = ri(rnd, 1, 9);
  const div = pick(rnd, [191, 203, 217, 239, 251, 271]);
  const limit = 1000000;
  // Маска: `${d1}*${d2}?${d3}` -> regex ^d1\d*d2\dd3$
  const re = new RegExp(`^${d1}\\d*${d2}\\d${d3}$`);
  let best = 0;
  for (let x = div; x <= limit; x += div) {
    if (re.test(String(x))) best = x;
  }
  const maskStr = `${d1}*${d2}?${d3}`;

  return {
    q: `Назовём маской числа последовательность цифр, в которой также могут встречаться символы:
* \`?\` — ровно одна произвольная цифра;
* \`*\` — любая (в том числе пустая) последовательность произвольных цифр.

Среди натуральных чисел, не превышающих $10^6$, найдите **наибольшее** число, соответствующее маске **\`${maskStr}\`** и делящееся на **${div}** без остатка.`,
    answer: String(best),
    solution: `Перебираем кратные ${div} до $10^6$ с помощью \`fnmatch\` из стандартной библиотеки Python:
\`\`\`python
from fnmatch import fnmatch

ans = 0
for x in range(${div}, 10**6 + 1, ${div}):
    if fnmatch(str(x), '${maskStr}'):
        ans = x
print(ans)
\`\`\`
Ответ: **${best}**.`,
  };
}

function genTask25Divisors(rnd) {
  const start = ri(rnd, 450000, 520000);
  const lastDig = pick(rnd, [4, 6, 8]);

  function getM(n) {
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) return d + Math.floor(n / d);
    }
    return 0;
  }

  let ans = start + 1;
  while (true) {
    const m = getM(ans);
    if (m > 0 && m % 10 === lastDig) break;
    ans++;
  }
  const mVal = getM(ans);

  return {
    q: `Пусть $M$ — сумма минимального и максимального натуральных делителей целого числа, не считая единицы и самого числа. Если таких делителей у числа нет, то значение $M$ считается равным нулю.

Найдите **наименьшее** число, большее **${start}**, для которого значение $M$ оканчивается на цифру **${lastDig}**. В ответе запишите само найденное число.`,
    answer: String(ans),
    solution: `Ищем первый (наименьший) делитель $d$ от $2$ до $\\sqrt{n}$: тогда максимальный нетривиальный делитель равен $n / d$, а $M = d + n / d$.
\`\`\`python
for n in range(${start + 1}, ${start + 5000}):
    m = 0
    for d in range(2, int(n**0.5) + 1):
        if n % d == 0:
            m = d + n // d
            break
    if m > 0 and m % 10 == ${lastDig}:
        print(n, m)
        break
\`\`\`
Наименьшее число — **${ans}** ($M = ${mVal}$).`,
  };
}

function genTask25MaskCount(rnd) {
  const d1 = ri(rnd, 2, 7);
  const d2 = ri(rnd, 0, 9);
  const div = pick(rnd, [137, 149, 163, 179]);
  const limit = 1000000;
  const maskStr = `${d1}?*${d2}`;
  const re = new RegExp(`^${d1}\\d\\d*${d2}$`);
  let cnt = 0;
  for (let x = div; x <= limit; x += div) {
    if (re.test(String(x))) cnt++;
  }

  return {
    q: `Сколько существует натуральных чисел, не превышающих $10^6$, которые соответствуют маске **\`${maskStr}\`** (где \`?\` — ровно одна цифра, \`*\` — любая последовательность цифр) и делятся на **${div}** без остатка?`,
    answer: String(cnt),
    solution: `\`\`\`python
from fnmatch import fnmatch

cnt = sum(1 for x in range(${div}, 10**6 + 1, ${div}) if fnmatch(str(x), '${maskStr}'))
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 26: Сортировка и жадные алгоритмы (26.txt, scoring: 'pairs', max: 2)
// =====================================================================

function genTask26Disk(rnd) {
  const N = 600;
  const sizes = Array.from({ length: N }, () => ri(rnd, 10, 120));
  const sorted = sizes.slice().sort((a, b) => a - b);
  const S = ri(rnd, 2500, 4500);

  let sum = 0, k = 0;
  while (k < N && sum + sorted[k] <= S) {
    sum += sorted[k];
    k++;
  }
  const rem = S - (sum - sorted[k - 1]);
  let maxFile = sorted[k - 1];
  for (let i = k; i < N; i++) {
    if (sorted[i] <= rem) maxFile = sorted[i];
  }

  const content = `${S} ${N}\n` + sizes.join('\n');
  return {
    q: `Системный администратор раз в неделю создаёт архив пользовательских файлов. Объём диска ограничен — $S$ Мбайт. В первой строке файла \`26.txt\` записаны два числа: $S$ (свободное место на диске) и $N$ (количество пользователей). В следующих $N$ строках указаны размеры файлов каждого пользователя.

Определите:
1. **Максимальное количество** файлов, которые можно сохранить в архиве.
2. **Максимальный размер** файла, который может быть сохранён в архиве при условии, что сохранено максимально возможное число файлов.

В ответе запишите два числа через пробел.`,
    files: [{ name: '26.txt', content }],
    scoring: 'pairs',
    max: 2,
    answer: [String(k), String(maxFile)],
    solution: `Жадный алгоритм:
1. Сортируем размеры по возрастанию и набираем самые маленькие файлы, пока сумма $\\le S$. Получаем максимум файлов $K = ${k}$.
2. Убираем последний (самый большой из взятых) файл и смотрим, какой максимально большой файл из оставшихся поместится в освободившийся остаток места. Получаем **${maxFile}**.
\`\`\`python
f = open('26.txt')
S, N = map(int, f.readline().split())
a = sorted(int(x) for x in f)
cur = 0
k = 0
while k < N and cur + a[k] <= S:
    cur += a[k]
    k += 1
rem = S - (cur - a[k - 1])
mx = max(x for x in a if x <= rem)
print(k, mx)
\`\`\`
Ответ: **${k} ${maxFile}**.`,
  };
}

function genTask26Boxes(rnd) {
  const N = 700;
  const diff = pick(rnd, [4, 5, 7]);
  const sides = Array.from({ length: N }, () => ri(rnd, 20, 4000));
  const desc = sides.slice().sort((a, b) => b - a);
  const picked = [desc[0]];
  for (let i = 1; i < N; i++) {
    if (picked[picked.length - 1] - desc[i] >= diff) {
      picked.push(desc[i]);
    }
  }
  const ans1 = picked.length;
  const ans2 = picked[picked.length - 1];
  const content = `${N}\n` + sides.join('\n');

  return {
    q: `В магазине для упаковки подарков есть $N$ кубических коробок (в первой строке файла \`26.txt\` записано $N$, далее $N$ чисел — длины сторон коробок). Одну коробку можно положить в другую, если длина её стороны хотя бы на **${diff} единиц меньше** длины стороны другой коробки.

Определите:
1. **Наибольшее количество** коробок, которое можно использовать для упаковки одного подарка (вкладывая одну в другую).
2. **Максимально возможную длину стороны** самой маленькой коробки в таком наборе.

В ответе запишите два числа через пробел.`,
    files: [{ name: '26.txt', content }],
    scoring: 'pairs',
    max: 2,
    answer: [String(ans1), String(ans2)],
    solution: `Сортируем стороны по **убыванию** и жадно берём следующую коробку, как только разница с последней взятой $\\ge ${diff}$. Такой жадный выбор максимизирует и количество коробок, и размер самой маленькой коробки (так как мы оставляем максимально возможный запас на каждом шаге).
\`\`\`python
f = open('26.txt')
n = int(f.readline())
a = sorted((int(x) for x in f), reverse=True)
chain = [a[0]]
for x in a[1:]:
    if chain[-1] - x >= ${diff}:
        chain.append(x)
print(len(chain), chain[-1])
\`\`\`
Ответ: **${ans1} ${ans2}**.`,
  };
}

function genTask26Events(rnd) {
  const N = 500;
  const events = [];
  for (let i = 0; i < N; i++) {
    const st = ri(rnd, 0, 1200);
    const dur = ri(rnd, 15, 90);
    events.push([st, st + dur]);
  }
  const sorted = events.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const chosen = [];
  let lastEnd = -1;
  for (const ev of sorted) {
    if (ev[0] >= lastEnd) {
      chosen.push(ev);
      lastEnd = ev[1];
    }
  }
  const ans1 = chosen.length;
  const prevEnd = chosen.length >= 2 ? chosen[chosen.length - 2][1] : 0;
  let maxLastStart = chosen[chosen.length - 1][0];
  for (const ev of sorted) {
    if (ev[0] >= prevEnd && ev[0] > maxLastStart) maxLastStart = ev[0];
  }

  const content = `${N}\n` + events.map(([s, e]) => `${s} ${e}`).join('\n');
  return {
    q: `В конференц-зале планируется провести несколько мероприятий. В первой строке файла \`26.txt\` указано число $N$ — количество заявок, в следующих $N$ строках — время начала и время окончания каждого мероприятия (в минутах от начала суток). Одно мероприятие может начинаться в ту же минуту, в которую закончилось предыдущее.

Определите:
1. **Максимальное количество** мероприятий, которые можно провести в зале.
2. **Максимально возможное время начала** последнего мероприятия при условии проведения максимального числа мероприятий.

В ответе запишите два числа через пробел.`,
    files: [{ name: '26.txt', content }],
    scoring: 'pairs',
    max: 2,
    answer: [String(ans1), String(maxLastStart)],
    solution: `Классическая задача о выборе заявок: сортируем заявки по **времени окончания** и жадно берём первую, которая начинается не раньше окончания предыдущей.
Чтобы максимизировать время начала последнего мероприятия, смотрим время окончания предпоследнего выбранного мероприятия (\`prev_end\`) и выбираем среди всех заявок с \`start >= prev_end\` ту, у которой \`start\` максимален.
Ответ: **${ans1} ${maxLastStart}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 27: Анализ данных и кластеризация (27.txt, scoring: 'pairs', max: 2)
// =====================================================================

function findCentroid(pts) {
  let bestP = pts[0], bestSum = Infinity;
  for (let i = 0; i < pts.length; i++) {
    let s = 0;
    const [x1, y1] = pts[i];
    for (let j = 0; j < pts.length; j++) {
      const dx = x1 - pts[j][0], dy = y1 - pts[j][1];
      s += Math.hypot(dx, dy);
    }
    if (s < bestSum) { bestSum = s; bestP = pts[i]; }
  }
  return bestP;
}

function genTask27Clusters(rnd, numClusters, withAnomalies) {
  // Хорошо разделённые кластеры с центрами на расстоянии >= 6 друг от друга, радиусом ~1.2
  const centers = numClusters === 2
    ? [[ri(rnd, 1, 3), ri(rnd, 1, 3)], [ri(rnd, 8, 11), ri(rnd, 7, 10)]]
    : [[ri(rnd, 1, 2), ri(rnd, 1, 2)], [ri(rnd, 8, 10), ri(rnd, 1, 3)], [ri(rnd, 4, 6), ri(rnd, 9, 11)]];

  const clusters = [];
  const allPts = [];
  for (const [cx, cy] of centers) {
    const cl = [];
    const cnt = numClusters === 2 ? 90 : 70;
    for (let i = 0; i < cnt; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd()) * 1.1;
      const x = Number((cx + Math.cos(ang) * rad).toFixed(4));
      const y = Number((cy + Math.sin(ang) * rad).toFixed(4));
      cl.push([x, y]);
      allPts.push([x, y]);
    }
    clusters.push(cl);
  }

  if (withAnomalies) {
    // Добавим 4 одиночных выброса далеко от всех кластеров
    const anoms = [[15.5, 15.2], [-4.3, 12.1], [14.8, -3.5], [-5.1, -4.2]];
    for (const p of anoms) allPts.push(p);
  }

  const centroids = clusters.map(findCentroid);
  const px = centroids.reduce((s, p) => s + p[0], 0) / centroids.length;
  const py = centroids.reduce((s, p) => s + p[1], 0) / centroids.length;
  const ansX = Math.trunc(px * 10000);
  const ansY = Math.trunc(py * 10000);

  const shuffled = shuffle(rnd, allPts);
  const content = shuffled.map(([x, y]) => `${x.toFixed(4)} ${y.toFixed(4)}`).join('\n');

  const anomText = withAnomalies
    ? ' Кроме того, в файле есть несколько одиночных точек-аномалий, находящихся далеко от кластеров — их учитывать **не нужно** (в каждом кластере не менее 30 точек, расстояние между соседними точками одного кластера не превышает $1.0$).'
    : '';

  return {
    q: `В файле \`27.txt\` записаны координаты $(x, y)$ звёзд на плоскости (по два вещественных числа в строке). Точки образуют **${numClusters}** чётко разделённых кластера.${anomText}

**Центром (центроидом)** кластера называется одна из звёзд этого кластера, сумма евклидовых расстояний от которой до всех остальных звёзд того же кластера минимальна.

Найдите среднее арифметическое абсцисс ($P_x$) и ординат ($P_y$) центров всех ${numClusters} кластеров. В ответе запишите два числа через пробел: сначала целую часть произведения $P_x \\cdot 10\\,000$, затем целую часть произведения $P_y \\cdot 10\\,000$.`,
    files: [{ name: '27.txt', content }],
    scoring: 'pairs',
    max: 2,
    answer: [String(ansX), String(ansY)],
    solution: `Разделяем точки на кластеры алгоритмом обхода в ширину/глубину (DBSCAN с порогом $R = 1.0$), отбрасываем кластеры размером $< 30$ (аномалии), затем для каждого кластера перебором за $O(k^2)$ находим центроид:
\`\`\`python
import math

pts = [tuple(map(float, line.replace(',', '.').split())) for line in open('27.txt')]
clusters = []
while pts:
    cl = [pts.pop()]
    for p in cl:
        near = [q for q in pts if math.dist(p, q) < 1.0]
        for q in near:
            pts.remove(q)
            cl.append(q)
    if len(cl) >= 30:
        clusters.append(cl)

def centroid(cl):
    return min(cl, key=lambda p: sum(math.dist(p, q) for q in cl))

cs = [centroid(cl) for cl in clusters]
px = sum(p[0] for p in cs) / len(cs)
py = sum(p[1] for p in cs) / len(cs)
print(int(px * 10000), int(py * 10000))
\`\`\`
Ответ: **${ansX} ${ansY}**.`,
  };
}

export const bank19_27 = {
  19: [
    { id: 'i-19-gen-a', gen: genGame19_1Heap },
    { id: 'i-19-gen-b', gen: genGame19_2Heaps },
    { id: 'i-19-gen-c', gen: genGame19_Down },
  ],
  20: [
    { id: 'i-20-gen-a', gen: genGame20_1Heap },
    { id: 'i-20-gen-b', gen: genGame20_2Heaps },
    { id: 'i-20-gen-c', gen: genGame20_Down },
  ],
  21: [
    { id: 'i-21-gen-a', gen: genGame21_1Heap },
    { id: 'i-21-gen-b', gen: genGame21_2Heaps },
    { id: 'i-21-gen-c', gen: genGame21_Down },
  ],
  22: [
    { id: 'i-22-gen-a', gen: (rnd) => genTask22(rnd, 0) },
    { id: 'i-22-gen-b', gen: (rnd) => genTask22(rnd, 1) },
    { id: 'i-22-gen-c', gen: (rnd) => genTask22(rnd, 2) },
  ],
  23: [
    { id: 'i-23-gen-a', gen: genTask23Up },
    { id: 'i-23-gen-b', gen: genTask23Down },
    { id: 'i-23-gen-c', gen: genTask23TwoMust },
  ],
  24: [
    { id: 'i-24-gen-a', gen: genTask24NoAdj },
    { id: 'i-24-gen-b', gen: genTask24TwoPointers },
    { id: 'i-24-gen-c', gen: genTask24Pairs },
  ],
  25: [
    { id: 'i-25-gen-a', gen: genTask25MaskMax },
    { id: 'i-25-gen-b', gen: genTask25Divisors },
    { id: 'i-25-gen-c', gen: genTask25MaskCount },
  ],
  26: [
    { id: 'i-26-gen-a', gen: genTask26Disk },
    { id: 'i-26-gen-b', gen: genTask26Boxes },
    { id: 'i-26-gen-c', gen: genTask26Events },
  ],
  27: [
    { id: 'i-27-gen-a', gen: (rnd) => genTask27Clusters(rnd, 2, false) },
    { id: 'i-27-gen-b', gen: (rnd) => genTask27Clusters(rnd, 3, false) },
    { id: 'i-27-gen-c', gen: (rnd) => genTask27Clusters(rnd, 2, true) },
  ],
};
