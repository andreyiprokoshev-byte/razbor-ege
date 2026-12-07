// Банк задач КЕГЭ по информатике: задания 1–9
import { ri, pick, shuffle } from './utils.js';

function mdTable(headers, rows) {
  const sep = headers.map(() => '---');
  return [
    `| ${headers.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');
}

// =====================================================================
// ЗАДАНИЕ 1: Графы и таблицы
// =====================================================================

function genTask1Asym6(rnd) {
  // Асимметричный граф на 6 вершинах А, Б, В, Г, Д, Е:
  // Е(1) — В(4); В(4) — А(2), Б(3), Д(2), Е(1); Б(3) — А(2), В(4), Г(2); Г(2) — Б(3), Д(2)
  // Все вершины однозначно определяются по степеням и степеням соседей.
  const names = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
  const edges = [
    [0, 1], [0, 2], // А-Б, А-В
    [1, 2], [1, 3], // Б-В, Б-Г
    [2, 4], [2, 5], // В-Д, В-Е
    [3, 4],         // Г-Д
  ];
  const weights = edges.map(() => ri(rnd, 6, 35));
  const perm = shuffle(rnd, [0, 1, 2, 3, 4, 5]); // perm[pIdx] = letterIdx
  const inv = [];
  perm.forEach((lIdx, pIdx) => { inv[lIdx] = pIdx; });

  const mat = Array.from({ length: 6 }, () => Array(6).fill(''));
  edges.forEach(([u, v], idx) => {
    const pu = inv[u], pv = inv[v];
    mat[pu][pv] = String(weights[idx]);
    mat[pv][pu] = String(weights[idx]);
  });

  const headers = [' ', 'П1', 'П2', 'П3', 'П4', 'П5', 'П6'];
  const rows = mat.map((r, i) => [`**П${i + 1}**`, ...r]);
  const askIdx = ri(rnd, 0, edges.length - 1);
  const [u, v] = edges[askIdx];
  const ans = weights[askIdx];
  const edgeList = edges.map(([a, b]) => `${names[a]}–${names[b]}`).join(', ');
  const mapping = names.map((nm, i) => `${nm} = П${inv[i] + 1}`).join(', ');

  return {
    q: `На схеме дорог изображён граф из 6 населённых пунктов (А, Б, В, Г, Д, Е) со следующими дорогами: **${edgeList}**.

В таблице указаны протяжённости дорог между пунктами П1–П6 (нумерация пунктов в таблице не связана с буквенными обозначениями на графе).

${mdTable(headers, rows)}

Определите протяжённость дороги из пункта **${names[u]}** в пункт **${names[v]}**. В ответе запишите целое число.`,
    answer: String(ans),
    solution: `Найдём степени вершин на схеме:
* Е — степень 1 (единственная вершина степени 1);
* В — степень 4 (единственная вершина степени 4);
* Б — степень 3 (единственная вершина степени 3);
* А — степень 2, соединена с Б(3) и В(4);
* Д — степень 2, соединена с В(4) и Г(2);
* Г — степень 2, соединена с Б(3) и Д(2).

Сопоставляя степени строк таблицы со схемой, получаем однозначное соответствие: **${mapping}**.
Дорога **${names[u]}–${names[v]}** соответствует ячейке **(П${inv[u] + 1}, П${inv[v] + 1})** = **${ans}**.`,
  };
}

function genTask1Asym7(rnd) {
  // Асимметричный граф на 7 вершинах А..Ж:
  // А(1)-Б(3), Б(3)-В(4), Б(3)-Г(3), В(4)-Г(3), В(4)-Д(4), В(4)-Е(2), Г(3)-Д(4), Д(4)-Е(2), Д(4)-Ж(1)
  const names = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж'];
  const edges = [
    [0, 1], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 4], [4, 5], [4, 6],
  ];
  const weights = edges.map(() => ri(rnd, 5, 29));
  const perm = shuffle(rnd, [0, 1, 2, 3, 4, 5, 6]);
  const inv = [];
  perm.forEach((lIdx, pIdx) => { inv[lIdx] = pIdx; });

  const mat = Array.from({ length: 7 }, () => Array(7).fill(''));
  edges.forEach(([u, v], idx) => {
    const pu = inv[u], pv = inv[v];
    mat[pu][pv] = String(weights[idx]);
    mat[pv][pu] = String(weights[idx]);
  });

  const headers = [' ', 'П1', 'П2', 'П3', 'П4', 'П5', 'П6', 'П7'];
  const rows = mat.map((r, i) => [`**П${i + 1}**`, ...r]);
  const pair = pick(rnd, [[1, 3, 4, 5], [2, 3, 2, 5], [1, 2, 3, 4]]);
  const w1 = weights[edges.findIndex(([a, b]) => a === pair[0] && b === pair[1])];
  const w2 = weights[edges.findIndex(([a, b]) => a === pair[2] && b === pair[3])];
  const ans = w1 + w2;
  const edgeList = edges.map(([a, b]) => `${names[a]}–${names[b]}`).join(', ');
  const mapping = names.map((nm, i) => `${nm} = П${inv[i] + 1}`).join(', ');

  return {
    q: `Схема дорог состоит из 7 пунктов (А, Б, В, Г, Д, Е, Ж) и дорог: **${edgeList}**.

В таблице приведены длины дорог между пунктами П1–П7 (нумерация независима от букв).

${mdTable(headers, rows)}

Определите **сумму протяжённостей** дорог **${names[pair[0]]}–${names[pair[1]]}** и **${names[pair[2]]}–${names[pair[3]]}**.`,
    answer: String(ans),
    solution: `Определим степени вершин на графе:
* Е — единственная вершина степени 2.
* Вершины степени 1 — это А и Ж. А соединена с Б (степень 3), а Ж — с Д (степень 4). Так однозначно определяются А, Ж, Б и Д.
* Оставшаяся вершина степени 4 — это В, а оставшаяся вершина степени 3 — это Г.

Соответствие: **${mapping}**.
Искомая сумма: ${names[pair[0]]}–${names[pair[1]]} (${w1}) + ${names[pair[2]]}–${names[pair[3]]} (${w2}) = **${ans}**.`,
  };
}

function genTask1SymSum(rnd) {
  // Симметричный граф на 6 вершинах: А(2)-Б(3), А(2)-В(3), Б(3)-В(3), Б(3)-Г(2), В(3)-Д(2), Г(2)-Е(2), Д(2)-Е(2)
  // Симметрия (Б<->В, Г<->Д), поэтому сумма БГ + ВД однозначна!
  const names = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];
  const edges = [
    [0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 5], [4, 5],
  ];
  const weights = edges.map(() => ri(rnd, 7, 32));
  const perm = shuffle(rnd, [0, 1, 2, 3, 4, 5]);
  const inv = [];
  perm.forEach((lIdx, pIdx) => { inv[lIdx] = pIdx; });

  const mat = Array.from({ length: 6 }, () => Array(6).fill(''));
  edges.forEach(([u, v], idx) => {
    const pu = inv[u], pv = inv[v];
    mat[pu][pv] = String(weights[idx]);
    mat[pv][pu] = String(weights[idx]);
  });

  const headers = [' ', 'П1', 'П2', 'П3', 'П4', 'П5', 'П6'];
  const rows = mat.map((r, i) => [`**П${i + 1}**`, ...r]);
  const wBG = weights[3], wVD = weights[4];
  const ans = wBG + wVD;
  const edgeList = edges.map(([a, b]) => `${names[a]}–${names[b]}`).join(', ');

  return {
    q: `Схема дорог (6 пунктов: А, Б, В, Г, Д, Е) задана списком рёбер: **${edgeList}**.

В таблице приведены длины дорог между пунктами П1–П6 (нумерация независима от букв).

${mdTable(headers, rows)}

Определите **сумму протяжённостей** дорог **Б–Г** и **В–Д**.`,
    answer: String(ans),
    solution: `Граф симметричен относительно замены Б $\\leftrightarrow$ В и Г $\\leftrightarrow$ Д, однако сумма дорог Б–Г и В–Д от этой симметрии не зависит.
* Б и В — единственные две вершины степени 3 (П${inv[1] + 1} и П${inv[2] + 1}).
* А — вершина степени 2, соединённая с обеими вершинами степени 3 (П${inv[0] + 1}).
* Г и Д — оставшиеся соседи вершин Б и В (П${inv[3] + 1} и П${inv[4] + 1}).

Длины дорог из вершин степени 3 в Г и Д равны ${wBG} и ${wVD}. Их сумма: ${wBG} + ${wVD} = **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 2: Таблицы истинности
// =====================================================================

function genTask2(rnd, variant) {
  const formulas = [
    {
      expr: '((x \\to y) \\land (y \\to w)) \\lor (z \\equiv (x \\lor y))',
      py: '((x <= y) and (y <= w)) or (z == (x or y))',
      fn: (x, y, z, w) => (((x <= y) && (y <= w)) || (z === (x || y))) ? 1 : 0,
      target: 0,
    },
    {
      expr: '(x \\land \\neg y) \\lor (y \\equiv z) \\lor \\neg w',
      py: '(x and not y) or (y == z) or (not w)',
      fn: (x, y, z, w) => ((x && !y) || (y === z) || !w) ? 1 : 0,
      target: 0,
    },
    {
      expr: '((w \\to y) \\to x) \\lor \\neg z',
      py: '((w <= y) <= x) or (not z)',
      fn: (x, y, z, w) => ((((w <= y) ? 1 : 0) <= x) || !z) ? 1 : 0,
      target: 0,
    },
    {
      expr: '((x \\to y) \\equiv (z \\to w)) \\lor (x \\land w)',
      py: '((x <= y) == (z <= w)) or (x and w)',
      fn: (x, y, z, w) => (((x <= y) === (z <= w)) || (x && w)) ? 1 : 0,
      target: 0,
    },
    {
      expr: '(x \\lor \\neg y) \\land \\neg(y \\equiv z) \\land \\neg w',
      py: '(x or not y) and not(y == z) and (not w)',
      fn: (x, y, z, w) => ((x || !y) && (y !== z) && !w) ? 1 : 0,
      target: 1,
    },
    {
      expr: '((x \\land \\neg y) \\equiv (z \\lor \\neg w)) \\to (x \\land z)',
      py: '((x and not y) == (z or not w)) <= (x and z)',
      fn: (x, y, z, w) => (((Boolean(x && !y) === Boolean(z || !w)) ? 1 : 0) <= (x && z)) ? 1 : 0,
      target: 0,
    },
  ];

  const pool = variant === 0 ? [formulas[0], formulas[1]] : variant === 1 ? [formulas[2], formulas[3]] : [formulas[4], formulas[5]];
  const spec = pick(rnd, pool);

  const validRows = [];
  for (let x = 0; x <= 1; x++)
    for (let y = 0; y <= 1; y++)
      for (let z = 0; z <= 1; z++)
        for (let w = 0; w <= 1; w++)
          if (spec.fn(x, y, z, w) === spec.target) validRows.push([x, y, z, w]);

  // Перестановки переменных
  const vars = ['x', 'y', 'z', 'w'];
  const allPerms = [];
  (function permute(a, l) {
    if (l === a.length) { allPerms.push(a.slice()); return; }
    for (let i = l; i < a.length; i++) {
      [a[l], a[i]] = [a[i], a[l]];
      permute(a, l + 1);
      [a[l], a[i]] = [a[i], a[l]];
    }
  })([0, 1, 2, 3], 0);

  // Выбираем 3 строки (или все, если их 3) и случайную перестановку столбцов,
  // затем маскируем часть ячеек так, чтобы ровно 1 перестановка подходила.
  const perm = pick(rnd, allPerms);
  const chosenRows = shuffle(rnd, validRows).slice(0, Math.min(3, validRows.length));
  const table = chosenRows.map((r) => perm.map((idx) => r[idx]));

  function countMatchingPerms(tbl) {
    let matches = 0;
    for (const p of allPerms) {
      // Проверяем, можно ли сопоставить строки tbl различным строкам из validRows при перестановке p
      const used = new Set();
      function dfs(rowIdx) {
        if (rowIdx === tbl.length) return true;
        for (let vi = 0; vi < validRows.length; vi++) {
          if (used.has(vi)) continue;
          let ok = true;
          for (let c = 0; c < 4; c++) {
            if (tbl[rowIdx][c] !== null && tbl[rowIdx][c] !== validRows[vi][p[c]]) { ok = false; break; }
          }
          if (ok) {
            used.add(vi);
            if (dfs(rowIdx + 1)) return true;
            used.delete(vi);
          }
        }
        return false;
      }
      if (dfs(0)) {
        matches++;
        if (matches > 1) return matches;
      }
    }
    return matches;
  }

  // Пытаемся скрыть до 4 ячеек, сохраняя единственность ответа
  const masked = table.map((r) => r.slice());
  const cells = shuffle(rnd, Array.from({ length: masked.length * 4 }, (_, i) => [Math.floor(i / 4), i % 4]));
  let hidden = 0;
  for (const [r, c] of cells) {
    if (hidden >= 4) break;
    const saved = masked[r][c];
    masked[r][c] = null;
    if (countMatchingPerms(masked) === 1) hidden++;
    else masked[r][c] = saved;
  }

  // Если при данной выборке из 3 строк даже без масок >1 перестановки — берём 4 строки
  if (countMatchingPerms(masked) !== 1 && validRows.length > 3) {
    const r4 = validRows.find((r) => !chosenRows.includes(r));
    masked.push(perm.map((idx) => r4[idx]));
  }

  const ans = perm.map((i) => vars[i]).join('');
  const headers = ['?', '?', '?', '?', 'F'];
  const rows = masked.map((r) => [...r.map((v) => (v === null ? '' : String(v))), String(spec.target)]);

  return {
    q: `Логическая функция $F$ задаётся выражением:
$$F = ${spec.expr}$$

Дан частично заполненный фрагмент таблицы истинности функции $F$, содержащий неповторяющиеся строки:

${mdTable(headers, rows)}

Определите, какому столбцу таблицы соответствует каждая из переменных $x, y, z, w$. В ответе запишите буквы $x, y, z, w$ в том порядке, в котором идут соответствующие им столбцы (без пробелов и разделителей).`,
    answer: ans,
    solution: `Построим на Python все наборы $(x, y, z, w)$, на которых $F = ${spec.target}$:
\`\`\`python
print('x y z w')
for x in (0, 1):
    for y in (0, 1):
        for z in (0, 1):
            for w in (0, 1):
                if (${spec.py}) == ${spec.target}:
                    print(x, y, z, w)
\`\`\`
Сопоставив полученные строки с фрагментом таблицы истинности (по числу нулей и единиц в столбцах и строках), получаем единственный порядок переменных: **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 3: Реляционные базы данных (.ods)
// =====================================================================

function genTask3(rnd, mode) {
  const districts = ['Центральный', 'Заречный', 'Октябрьский'];
  const stores = [
    ['М1', 'Центральный', 'ул. Ленина, 12'],
    ['М2', 'Центральный', 'пр. Мира, 5'],
    ['М3', 'Заречный', 'ул. Речная, 8'],
    ['М4', 'Заречный', 'ул. Луговая, 3'],
    ['М5', 'Октябрьский', 'ул. Садовая, 19'],
    ['М6', 'Октябрьский', 'ул. Новая, 41'],
  ];
  const products = [
    [1, 'Бакалея', 'Крупа гречневая', 'АгроСнаб', 800, 95],
    [2, 'Бакалея', 'Рис длиннозёрный', 'АгроСнаб', 900, 110],
    [3, 'Молочное', 'Молоко 3.2%', 'Ферма+', 1000, 85],
    [4, 'Молочное', 'Кефир 2.5%', 'Ферма+', 1000, 90],
    [5, 'Кондитерское', 'Печенье овсяное', 'Сладости', 400, 75],
    [6, 'Кондитерское', 'Пряники тульские', 'Сладости', 500, 120],
  ];

  const moves = [];
  let opId = 1;
  for (let day = 1; day <= 10; day++) {
    const dateStr = `${String(day).padStart(2, '0')}.06.2026`;
    for (let k = 0; k < 8; k++) {
      const st = pick(rnd, stores)[0];
      const art = pick(rnd, products)[0];
      const op = rnd() < 0.45 ? 'Поступление' : 'Продажа';
      const qty = op === 'Поступление' ? ri(rnd, 20, 60) : ri(rnd, 5, 35);
      moves.push([opId++, dateStr, st, art, qty, op]);
    }
  }

  const sheets = {
    'Магазины': [['ID магазина', 'Район', 'Адрес'], ...stores],
    'Товары': [['Артикул', 'Отдел', 'Наименование', 'Поставщик', 'Вес (г)', 'Цена (руб.)'], ...products],
    'Движение': [['ID операции', 'Дата', 'ID магазина', 'Артикул', 'Количество упаковок', 'Тип операции'], ...moves],
  };

  const targetDist = pick(rnd, districts);
  const distStoreIds = new Set(stores.filter((s) => s[1] === targetDist).map((s) => s[0]));
  const d1 = ri(rnd, 2, 4), d2 = ri(rnd, 7, 9);
  const inRange = (dateStr) => {
    const d = Number(dateStr.slice(0, 2));
    return d >= d1 && d <= d2;
  };

  if (mode === 0) {
    const prod = pick(rnd, products);
    let delta = 0;
    for (const m of moves) {
      if (distStoreIds.has(m[2]) && m[3] === prod[0] && inRange(m[1])) {
        delta += m[5] === 'Поступление' ? m[4] : -m[4];
      }
    }
    // Если delta <= 0, добавим поступление, чтобы формулировка «увеличилось» была естественной
    if (delta <= 0) {
      const add = -delta + ri(rnd, 15, 40);
      const stId = [...distStoreIds][0];
      moves.push([opId++, `${String(d1).padStart(2, '0')}.06.2026`, stId, prod[0], add, 'Поступление']);
      sheets['Движение'].push(moves[moves.length - 1]);
      delta += add;
    }
    return {
      q: `В файле \`3.ods\` приведена база данных продуктовой сети (листы «Магазины», «Товары», «Движение»).

Используя информацию из базы данных, определите, **на сколько увеличилось** количество упаковок товара **«${prod[2]}»** в магазинах **${targetDist}** района за период с **${String(d1).padStart(2, '0')}.06.2026** по **${String(d2).padStart(2, '0')}.06.2026** включительно.`,
      files: [{ name: '3.ods', sheets }],
      answer: String(delta),
      solution: `1. На листе «Товары» находим артикул товара «${prod[2]}» — это **${prod[0]}**.
2. На листе «Магазины» находим магазины района «${targetDist}»: **${[...distStoreIds].join(', ')}**.
3. На листе «Движение» фильтруем по артикулу ${prod[0]}, выбранным магазинам и датам с ${String(d1).padStart(2, '0')}.06 по ${String(d2).padStart(2, '0')}.06.
4. Из суммы по столбцу «Количество упаковок» для операций «Поступление» вычитаем сумму для операций «Продажа». Получаем **${delta}**.`,
    };
  }

  if (mode === 1) {
    const dept = pick(rnd, ['Бакалея', 'Молочное', 'Кондитерское']);
    const deptMap = new Map(products.filter((p) => p[1] === dept).map((p) => [p[0], p[5]]));
    let rev = 0;
    for (const m of moves) {
      if (distStoreIds.has(m[2]) && deptMap.has(m[3]) && m[5] === 'Продажа' && inRange(m[1])) {
        rev += m[4] * deptMap.get(m[3]);
      }
    }
    return {
      q: `В файле \`3.ods\` приведена база данных продуктовой сети (листы «Магазины», «Товары», «Движение»).

Определите **общую стоимость (в рублях)** всех товаров отдела **«${dept}»**, **проданных** в магазинах **${targetDist}** района с **${String(d1).padStart(2, '0')}.06.2026** по **${String(d2).padStart(2, '0')}.06.2026** включительно.`,
      files: [{ name: '3.ods', sheets }],
      answer: String(rev),
      solution: `1. На листе «Магазины» определяем ID магазинов района «${targetDist}»: **${[...distStoreIds].join(', ')}**.
2. На листе «Товары» находим артикулы и цены товаров отдела «${dept}».
3. На листе «Движение» функцией \`ВПР\` (или фильтром) подтягиваем цену каждого товара, отбираем операции «Продажа» за указанные даты по нужным магазинам и суммируем \`Количество * Цена\`.
Итоговая выручка: **${rev}** руб.`,
    };
  }

  // mode === 2: общий вес (в килограммах или граммах) проданных товаров поставщика
  const supplier = pick(rnd, ['АгроСнаб', 'Ферма+', 'Сладости']);
  const supMap = new Map(products.filter((p) => p[3] === supplier).map((p) => [p[0], p[4]]));
  let totalPacks = 0;
  for (const m of moves) {
    if (distStoreIds.has(m[2]) && supMap.has(m[3]) && m[5] === 'Продажа' && inRange(m[1])) {
      totalPacks += m[4];
    }
  }
  return {
    q: `В файле \`3.ods\` приведена база данных продуктовой сети (листы «Магазины», «Товары», «Движение»).

Определите, сколько всего **упаковок** товаров поставщика **«${supplier}»** было **продано** в магазинах **${targetDist}** района за период с **${String(d1).padStart(2, '0')}.06.2026** по **${String(d2).padStart(2, '0')}.06.2026** включительно.`,
    files: [{ name: '3.ods', sheets }],
    answer: String(totalPacks),
    solution: `1. На листе «Товары» находим артикулы поставщика «${supplier}»: **${[...supMap.keys()].join(', ')}**.
2. На листе «Магазины» находим магазины района «${targetDist}»: **${[...distStoreIds].join(', ')}**.
3. На листе «Движение» фильтруем по артикулам, магазинам, типу операции «Продажа» и диапазону дат. Сумма по столбцу «Количество упаковок» равна **${totalPacks}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 4: Кодирование и условие Фано
// =====================================================================

function genTask4FanoOne(rnd) {
  // Набор 4 префиксно-свободных кодов, ищем кратчайший код для 5-й буквы,
  // при условии что в алфавите 6 букв (надо оставить хотя бы 1 свободную ветку!)
  const configs = [
    { codes: { А: '00', Б: '010', В: '10', Г: '110' }, total: 6, ans: '0110', explain: 'Свободны ветви 011 и 111. Так как букв 6 (нужно ещё две: Д и Е), занять всю ветвь 011 нельзя — делим её на 0110 и 0111 (или занимаем 011 для Д и оставляем 111 для Е! Стой: свободны ДВЕ ветви: 011 и 111, значит для Д можно взять 011, а 111 останется для Е!).' },
  ];
  // Сделаем универсальный точный решатель дерева Фано!
  const presets = [
    // Свободны ровно 2 узла разной длины или 1 узел, который нужно разбить
    { given: [['А', '0'], ['Б', '100'], ['В', '101'], ['Г', '110']], totalLetters: 6 },
    { given: [['А', '00'], ['Б', '010'], ['В', '10'], ['Г', '110']], totalLetters: 6 },
    { given: [['А', '000'], ['Б', '01'], ['В', '10'], ['Г', '11']], totalLetters: 6 },
    { given: [['А', '01'], ['Б', '10'], ['В', '110'], ['Г', '111']], totalLetters: 6 },
    { given: [['А', '00'], ['Б', '01'], ['В', '100'], ['Г', '11']], totalLetters: 5 },
  ];
  const cfg = pick(rnd, presets);
  const used = cfg.given.map((x) => x[1]);
  const needExtra = cfg.totalLetters - cfg.given.length; // сколько букв ещё нужно закодировать

  // Находим свободные максимальные узлы в двоичном дереве (глубина до 6)
  function isPrefixFree(code, list) {
    return list.every((c) => !c.startsWith(code) && !code.startsWith(c));
  }
  function countFreeLeaves(list) {
    // Считаем сколько листьев на глубине 8 остаётся свободными (если >0, ветвь есть)
    let free = 0;
    for (let i = 0; i < 256; i++) {
      const s = i.toString(2).padStart(8, '0');
      if (list.every((c) => !s.startsWith(c))) free++;
    }
    return free;
  }

  let best = null;
  for (let len = 1; len <= 6 && !best; len++) {
    for (let v = 0; v < (1 << len); v++) {
      const cand = v.toString(2).padStart(len, '0');
      if (!isPrefixFree(cand, used)) continue;
      // Если нужно ещё needExtra - 1 букв, должно остаться >= needExtra - 1 свободных листьев
      if (countFreeLeaves([...used, cand]) >= needExtra - 1) {
        best = cand;
        break;
      }
    }
  }

  const listStr = cfg.given.map(([ch, cd]) => `${ch} — \`${cd}\``).join(', ');
  return {
    q: `По каналу связи передаются сообщения, содержащие только **${cfg.totalLetters}** букв (А, Б, В, Г, Д${cfg.totalLetters === 6 ? ', Е' : ''}). Для передачи используется двоичный код, удовлетворяющий прямому условию Фано.

Для четырёх букв известны кодовые слова: ${listStr}.

Укажите **кратчайшее** кодовое слово для буквы **Д**, при котором код будет допускать однозначное декодирование всех ${cfg.totalLetters} букв. Если таких кодов несколько, укажите код с **наименьшим числовым значением**.`,
    answer: best,
    solution: `Построим двоичное дерево кодов. Занятые вершины: ${used.map((c) => `\`${c}\``).join(', ')}.
Важно помнить, что в алфавите всего **${cfg.totalLetters}** букв, поэтому после назначения кода букве Д должно остаться место ещё для **${needExtra - 1}** букв(ы).
Кратчайший свободный код с наименьшим числовым значением, не нарушающий условие Фано и оставляющий свободные ветви для оставшихся букв — **\`${best}\`**.`,
  };
}

function genTask4WordLen(rnd) {
  // Классическая задача ФИПИ: дано слово и коды части букв, найти минимальную длину закодированного слова
  const tasks = [
    {
      word: 'КАРАКАТИЦА',
      given: [['К', '00'], ['А', '01'], ['Р', '100']],
      // Оставшиеся буквы: Т (1 раз), И (1 раз), Ц (1 раз) — 3 буквы, а свободных веток от 101 и 11:
      // 101 (len 3), 110 (len 3), 111 (len 3) -> сумма длин = 3+3+3 = 9!
      // К(2)*2 + А(4)*2 + Р(1)*3 + Т(1)*3 + И(1)*3 + Ц(1)*3 = 4 + 8 + 3 + 9 = 24.
    },
    {
      word: 'БАРАБАН',
      given: [['Б', '00'], ['А', '10'], ['Р', '010']],
      // Слово: Б(2), А(3), Р(1), Н(1). Всего 4 разные буквы! Коды заданы для 3.
      // Свободные узлы: 011 (len 3), 11 (len 2). Если алфавит состоит ТОЛЬКО из букв слова, Н = 11 (len 2).
    },
    {
      word: 'МАТЕМАТИКА',
      given: [['М', '00'], ['А', '01'], ['Т', '100']],
      // Буквы слова: М(2), А(3), Т(2), Е(1), И(1), К(1).
    },
    {
      word: 'КОЛОКОЛ',
      given: [['К', '00'], ['О', '10']],
      // Буквы слова: К(2), О(3), Л(2). Свободны 01 (len 2) и 11 (len 2). Л = 01 (len 2).
    },
  ];
  const t = pick(rnd, tasks);
  const freq = {};
  for (const ch of t.word) freq[ch] = (freq[ch] || 0) + 1;
  const givenMap = Object.fromEntries(t.given);
  const remChars = Object.keys(freq).filter((ch) => !givenMap[ch]);
  const used = t.given.map((x) => x[1]);

  // Находим минимальную сумму длин кодов для remChars (прямое условие Фано)
  // Получаем свободные узлы дерева как массив глубин (узел глубины d можно разбить на два узла глубины d+1)
  function getFreeDepths(codes) {
    const res = [];
    function dfs(prefix) {
      if (codes.includes(prefix)) return;
      if (codes.every((c) => !c.startsWith(prefix))) {
        res.push(prefix.length);
        return;
      }
      dfs(prefix + '0');
      dfs(prefix + '1');
    }
    dfs('');
    return res;
  }

  // Частоты оставшихся букв по убыванию
  const remFreqs = remChars.map((ch) => freq[ch]).sort((a, b) => b - a);
  const initDepths = getFreeDepths(used);

  // Точный перебор разбиений (remChars <= 3, очень быстро)
  let bestExtra = Infinity;
  function search(depths) {
    if (depths.length >= remFreqs.length) {
      const sorted = depths.slice().sort((a, b) => a - b);
      let cost = 0;
      for (let i = 0; i < remFreqs.length; i++) cost += remFreqs[i] * sorted[i];
      if (cost < bestExtra) bestExtra = cost;
      if (depths.length >= remFreqs.length + 2) return;
    }
    if (depths.length > 6) return;
    // Пробуем разбить каждый уникальный уровень
    const seen = new Set();
    for (let i = 0; i < depths.length; i++) {
      if (seen.has(depths[i])) continue;
      seen.add(depths[i]);
      const next = depths.slice();
      const d = next.splice(i, 1)[0];
      next.push(d + 1, d + 1);
      search(next);
    }
  }
  search(initDepths);

  let fixedLen = 0;
  for (const [ch, cd] of t.given) fixedLen += (freq[ch] || 0) * cd.length;
  const totalLen = fixedLen + bestExtra;

  return {
    q: `Для кодирования слова **${t.word}** используется неравномерный двоичный код, удовлетворяющий прямому условию Фано (алфавит состоит только из букв этого слова).

Известны кодовые слова для части букв: ${t.given.map(([c, d]) => `${c} — \`${d}\``).join(', ')}.

Какое **наименьшее** количество двоичных знаков потребуется для кодирования всего слова **${t.word}**?`,
    answer: String(totalLen),
    solution: `Посчитаем частоты букв в слове «${t.word}»: ${Object.entries(freq).map(([c, f]) => `${c}: ${f}`).join(', ')}.
Уже заданные буквы занимают ${fixedLen} бит.
Оставшиеся буквы (${remChars.join(', ')}) распределяем по свободным ветвям двоичного дерева так, чтобы более частые буквы получили более короткие коды. Минимальная длина для оставшихся букв равна ${bestExtra} бит.
Итого: ${fixedLen} + ${bestExtra} = **${totalLen}** бит.`,
  };
}

function genTask4SumLen(rnd) {
  // Наименьшая суммарная длина кодовых слов для всех букв алфавита
  const presets = [
    { given: [['А', '00'], ['Б', '011'], ['В', '10']], total: 6 },
    { given: [['А', '0'], ['Б', '101'], ['В', '110']], total: 6 },
    { given: [['А', '000'], ['Б', '01'], ['В', '10']], total: 5 },
  ];
  const cfg = pick(rnd, presets);
  const used = cfg.given.map((x) => x[1]);
  const need = cfg.total - cfg.given.length;

  function getFreeDepths(codes) {
    const res = [];
    function dfs(prefix) {
      if (codes.includes(prefix)) return;
      if (codes.every((c) => !c.startsWith(prefix))) { res.push(prefix.length); return; }
      dfs(prefix + '0'); dfs(prefix + '1');
    }
    dfs('');
    return res;
  }

  const depths = getFreeDepths(used);
  // Для минимизации суммы длин (все веса = 1) на каждом шаге, пока листьев < need,
  // разбиваем самый короткий свободный узел (увеличение суммы на d+2 vs было d -> +d+2; чем меньше d, тем выгоднее)
  while (depths.length < need) {
    depths.sort((a, b) => a - b);
    const d = depths.shift();
    depths.push(d + 1, d + 1);
  }
  depths.sort((a, b) => a - b);
  const remSum = depths.slice(0, need).reduce((s, x) => s + x, 0);
  const givenSum = used.reduce((s, c) => s + c.length, 0);
  const totalSum = givenSum + remSum;

  return {
    q: `Все заглавные буквы алфавита из **${cfg.total}** букв закодированы неравномерным двоичным кодом, удовлетворяющим прямому условию Фано.

Для трёх букв кодовые слова уже известны: ${cfg.given.map(([c, d]) => `${c} — \`${d}\``).join(', ')}.

Найдите **наименьшую возможную суммарную длину** кодовых слов для **всех ${cfg.total} букв** алфавита.`,
    answer: String(totalSum),
    solution: `Суммарная длина известных кодов: ${used.map((c) => c.length).join(' + ')} = ${givenSum}.
Остаётся закодировать ${need} букв(ы). Выписываем глубины свободных ветвей двоичного дерева и при необходимости делим самые короткие свободные ветви, пока не получим ${need} свободных узлов.
Минимальная сумма длин для оставшихся ${need} букв: ${depths.slice(0, need).join(' + ')} = ${remSum}.
Общая минимальная сумма: ${givenSum} + ${remSum} = **${totalSum}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 5: Автоматы и алгоритмы
// =====================================================================

function genTask5Bin(rnd) {
  const threshold = ri(rnd, 90, 260);
  function algo(n) {
    let b = n.toString(2);
    if (n % 2 === 0) b = '10' + b;
    else b = '1' + b + '01';
    return parseInt(b, 2);
  }
  let bestN = 1;
  while (algo(bestN) <= threshold) bestN++;

  return {
    q: `На вход алгоритма подаётся натуральное число $N$. Алгоритм строит по нему новое число $R$ следующим образом:
1. Строится двоичная запись числа $N$.
2. Если $N$ **чётно**, к этой записи **слева** дописывается \`10\`.
3. Если $N$ **нечётно**, к этой записи **слева** дописывается \`1\`, а **справа** — \`01\`.
4. Полученная запись переводится в десятичную систему — это результат $R$.

Укажите **минимальное** число $N$, после обработки которого с помощью этого алгоритма получается число $R$, **большее ${threshold}**.`,
    answer: String(bestN),
    solution: `Решаем перебором на Python:
\`\`\`python
for n in range(1, 1000):
    b = bin(n)[2:]
    if n % 2 == 0:
        b = '10' + b
    else:
        b = '1' + b + '01'
    if int(b, 2) > ${threshold}:
        print(n)
        break
\`\`\`
При $N = ${bestN}$ получаем $R = ${algo(bestN)} > ${threshold}$. Ответ: **${bestN}**.`,
  };
}

function genTask5Ternary(rnd) {
  // Актуальный формат ФИПИ: троичная система счисления
  const threshold = ri(rnd, 120, 320);
  function toBase3(n) {
    return n.toString(3);
  }
  function algo(n) {
    let s = toBase3(n);
    if (n % 3 === 0) s = s + s.slice(-2);
    else s = s + toBase3((n % 3) * 5);
    return parseInt(s, 3);
  }
  let bestR = Infinity;
  let bestN = -1;
  for (let n = 1; n <= 500; n++) {
    const r = algo(n);
    if (r > threshold && r < bestR) {
      bestR = r;
      bestN = n;
    }
  }

  return {
    q: `На вход алгоритма подаётся натуральное число $N$. Алгоритм строит по нему новое число $R$ следующим образом:
1. Строится **троичная** запись числа $N$.
2. Если $N$ делится на 3, то к этой записи справа дописываются две последние троичные цифры (если в записи меньше двух цифр, дописывается вся запись).
3. Если $N$ не делится на 3, то остаток от деления $N$ на 3 умножается на 5, переводится в троичную запись и дописывается в конец числа.
4. Полученная запись переводится в десятичную систему — это результат $R$.

Укажите **минимальное число $R$**, большее **${threshold}**, которое может быть получено с помощью описанного алгоритма.`,
    answer: String(bestR),
    solution: `Внимание: в вопросе просят именно **минимальное $R$**, а не $N$ (зависимость $R(N)$ не монотонна, поэтому нельзя останавливаться на первом подходящем $N$!).
\`\`\`python
def to3(n):
    s = ''
    while n:
        s = str(n % 3) + s
        n //= 3
    return s

ans = 10**9
for n in range(1, 500):
    s = to3(n)
    if n % 3 == 0:
        s += s[-2:]
    else:
        s += to3((n % 3) * 5)
    r = int(s, 3)
    if r > ${threshold}:
        ans = min(ans, r)
print(ans)
\`\`\`
Минимальное подходящее значение $R = ${bestR}$ (достигается при $N = ${bestN}$).`,
  };
}

function genTask5ParityBits(rnd) {
  const limit = ri(rnd, 150, 400);
  function algo(n) {
    let b = n.toString(2);
    for (let step = 0; step < 2; step++) {
      const ones = b.split('').filter((c) => c === '1').length;
      b += String(ones % 2);
    }
    return parseInt(b, 2);
  }
  let maxN = 1;
  for (let n = 1; n <= 500; n++) {
    if (algo(n) < limit) maxN = n;
  }

  return {
    q: `Автомат получает на вход натуральное число $N$ и строит по нему число $R$:
1. Строится двоичная запись числа $N$.
2. К этой записи дописывается справа остаток от деления суммы её цифр на 2.
3. Пункт 2 повторяется ещё один раз для полученной записи.
4. Результат переводится в десятичную систему.

Укажите **максимальное** число $N$, для которого результат работы автомата $R$ **строго меньше ${limit}**.`,
    answer: String(maxN),
    solution: `\`\`\`python
ans = 0
for n in range(1, 500):
    b = bin(n)[2:]
    for _ in range(2):
        b += str(b.count('1') % 2)
    if int(b, 2) < ${limit}:
        ans = n
print(ans)
\`\`\`
При $N = ${maxN}$ получаем $R = ${algo(maxN)} < ${limit}$, а при больших $N$ результат не меньше ${limit}. Ответ: **${maxN}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 6: Исполнитель Черепаха
// =====================================================================

function genTask6Rect(rnd) {
  const a = ri(rnd, 7, 16);
  const b = ri(rnd, 8, 18);
  const ans = (a - 1) * (b - 1);
  return {
    q: `Исполнитель Черепаха действует на плоскости с декартовой системой координат. В начальный момент Черепаха находится в начале координат, её голова направлена вдоль положительного направления оси ординат, хвост опущен.

Черепахе был дан для исполнения следующий алгоритм:
\`\`\`
Повтори 2 [Вперёд ${a} Направо 90 Вперёд ${b} Направо 90]
\`\`\`

Определите, сколько точек с целочисленными координатами будут находиться **внутри** области, ограниченной линией, заданной данным алгоритмом. Точки на линии учитывать **не следует**.`,
    answer: String(ans),
    solution: `Алгоритм рисует прямоугольник со сторонами ${a} и ${b} с вершинами в целочисленных точках $(0, 0), (0, ${a}), (${b}, ${a}), (${b}, 0)$.
Строго внутри прямоугольника по оси $x$ лежат целые значения от $1$ до ${b - 1} (всего ${b - 1}), а по оси $y$ — от $1$ до ${a - 1} (всего ${a - 1}).
Количество внутренних целочисленных точек: $(${a} - 1) \\cdot (${b} - 1) = ${a - 1} \\cdot ${b - 1} = ${ans}$.`,
  };
}

function genTask6TwoRects(rnd) {
  // Два пересекающихся прямоугольника: объединение или пересечение
  const a1 = ri(rnd, 8, 14), b1 = ri(rnd, 9, 15);
  const dx = ri(rnd, 3, Math.min(a1, b1) - 3);
  const dy = ri(rnd, 3, Math.min(a1, b1) - 3);
  const a2 = ri(rnd, 8, 14), b2 = ri(rnd, 9, 15);
  const isUnion = rnd() < 0.5;

  // Первый прямоугольник: x in [0, b1], y in [0, a1]
  // После Поднять хвост; Вперёд dy; Направо 90; Вперёд dx; Налево 90; Опустить хвост:
  // Черепаха в (dx, dy), смотрит вверх (вдоль +Y).
  // Второй прямоугольник: x in [dx, dx + b2], y in [dy, dy + a2]
  let cnt = 0;
  for (let x = 0; x <= Math.max(b1, dx + b2); x++) {
    for (let y = 0; y <= Math.max(a1, dy + a2); y++) {
      const in1 = x >= 0 && x <= b1 && y >= 0 && y <= a1;
      const in2 = x >= dx && x <= dx + b2 && y >= dy && y <= dy + a2;
      if (isUnion ? (in1 || in2) : (in1 && in2)) cnt++;
    }
  }

  return {
    q: `Исполнитель Черепаха находится в начале координат, голова направлена вдоль положительного направления оси ординат, хвост опущен.

Выполнен следующий алгоритм:
\`\`\`
Повтори 2 [Вперёд ${a1} Направо 90 Вперёд ${b1} Направо 90]
Поднять хвост
Вперёд ${dy} Направо 90 Вперёд ${dx} Налево 90
Опустить хвост
Повтори 2 [Вперёд ${a2} Направо 90 Вперёд ${b2} Направо 90]
\`\`\`

Определите, сколько точек с целочисленными координатами находятся в **${isUnion ? 'объединении' : 'пересечении'}** областей, ограниченных двумя прямоугольниками (**включая точки на границах**).`,
    answer: String(cnt),
    solution: `Первый прямоугольник занимает область $0 \\le x \\le ${b1},\\ 0 \\le y \\le ${a1}$.
После перемещения с поднятым хвостом Черепаха оказывается в точке $(${dx}, ${dy})$ и снова смотрит вверх.
Второй прямоугольник занимает область $${dx} \\le x \\le ${dx + b2},\\ ${dy} \\le y \\le ${dy + a2}$.

Проверим перебором целочисленных координат на Python:
\`\`\`python
cnt = 0
for x in range(0, 40):
    for y in range(0, 40):
        in1 = 0 <= x <= ${b1} and 0 <= y <= ${a1}
        in2 = ${dx} <= x <= ${dx + b2} and ${dy} <= y <= ${dy + a2}
        if ${isUnion ? 'in1 or in2' : 'in1 and in2'}:
            cnt += 1
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
  };
}

function genTask6Triangle(rnd) {
  // Правильный треугольник со стороной a (вершины (0,0), (0,a), (a*sqrt(3)/2, a/2))
  const a = ri(rnd, 6, 14);
  const s3 = Math.sqrt(3);
  // Строго внутри: x > 0, y > x / sqrt(3), y < a - x / sqrt(3)
  let cnt = 0;
  for (let x = 1; x <= a; x++) {
    for (let y = 1; y < a; y++) {
      const low = x / s3;
      const high = a - x / s3;
      if (y > low + 1e-9 && y < high - 1e-9) cnt++;
    }
  }
  return {
    q: `Исполнитель Черепаха находится в начале координат, голова направлена вдоль положительного направления оси ординат, хвост опущен.

Черепахе дан алгоритм:
\`\`\`
Повтори 3 [Вперёд ${a} Направо 120]
\`\`\`

Определите, сколько точек с целочисленными координатами будут находиться **внутри** области, ограниченной линией, заданной алгоритмом. Точки на границе учитывать **не следует**.`,
    answer: String(cnt),
    solution: `Черепаха рисует правильный треугольник со стороной ${a} и вершинами $(0, 0)$, $(0, ${a})$ и $\\left(\\frac{${a}\\sqrt{3}}{2},\\ \\frac{${a}}{2}\\right)$.
Уравнения сторон: $x = 0$, $y = \\frac{x}{\\sqrt{3}}$ и $y = ${a} - \\frac{x}{\\sqrt{3}}$.
Считаем целочисленные точки $(x, y)$, для которых $x > 0$ и $\\frac{x}{\\sqrt{3}} < y < ${a} - \\frac{x}{\\sqrt{3}}$ (также можно визуально проверить в среде КуМир или через модуль \`turtle\` в Python).
Всего внутри треугольника **${cnt}** целочисленных точек.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 7: Кодирование графики и звука
// =====================================================================

function genTask7Image(rnd) {
  const w = pick(rnd, [640, 800, 1024, 1280]);
  const h = pick(rnd, [480, 600, 768, 1024]);
  const bits = ri(rnd, 5, 11);
  // Объём ровно w*h*bits / (8*1024) Кбайт; дадим ограничение чуть больше, чтобы bits было максимальным целым
  const exactKB = (w * h * bits) / (8 * 1024);
  const nextKB = (w * h * (bits + 1)) / (8 * 1024);
  const maxKB = Math.floor((exactKB + nextKB) / 2);
  // Перепроверим реальное i = floor(maxKB * 1024 * 8 / (w * h))
  const realBits = Math.floor((maxKB * 1024 * 8) / (w * h));
  const ans = Math.pow(2, realBits);

  return {
    q: `Для хранения произвольного растрового изображения размером **${w} × ${h}** пикселей отведено **${maxKB} Кбайт** памяти без учёта размера заголовка файла. Для кодирования цвета каждого пикселя используется одинаковое количество бит, коды пикселей записываются в файл один за другим без промежутков.

Какое **максимальное количество цветов** можно использовать в изображении?`,
    answer: String(ans),
    solution: `Общий объём памяти в битах: $${maxKB} \\cdot 1024 \\cdot 8 = ${maxKB * 1024 * 8}$ бит.
На один пиксель приходится не более:
$$i = \\left\\lfloor \\frac{${maxKB * 1024 * 8}}{${w} \\cdot ${h}} \\right\\rfloor = ${realBits}\\text{ бит}$$
Максимальное количество цветов в палитре: $N = 2^i = 2^{${realBits}} = ${ans}$.`,
  };
}

function genTask7Audio(rnd) {
  const channels = pick(rnd, [
    { name: 'двухканальная (стерео)', k: 2 },
    { name: 'четырёхканальная (квадро)', k: 4 },
  ]);
  const freqKHz = pick(rnd, [16, 32, 48, 64]);
  const res = pick(rnd, [16, 24, 32]);
  const sec = pick(rnd, [32, 64, 128]);
  // Объём в Мбайт? Проверим, чтобы получились целые Мбайт или Кбайт:
  // bytes = k * freqKHz * 1000 * (res/8) * sec -> часто на ЕГЭ просят округлить до ближайшего целого Мбайт
  // Или используем 1024-кратную частоту? Нет, в аудио 1 кГц = 1000 Гц!
  // Поэтому лучше просить «ближайшее к размеру файла целое число, кратное 1» (целое число Мбайт) или время записи!
  // Ещё чище: дано время и размер, найти или наоборот — точно целое число секунд при заданной скорости в бит/с!
  const speedKBps = pick(rnd, [64, 128, 256, 512]); // Кбит/с = speedKBps * 1000 бит/с или 1024? В ЕГЭ обычно бит/с или Кбайт!
  // Посчитаем объём в байтах и попросим размер в целых Мбайтах (ближайшее целое) — как в демо ФИПИ!
  const totalBytes = channels.k * (freqKHz * 1000) * (res / 8) * sec;
  const mb = totalBytes / (1024 * 1024);
  const ans = Math.round(mb);

  return {
    q: `Производится **${channels.name}** звукозапись с частотой дискретизации **${freqKHz} кГц** и разрешением **${res} бит**. Запись длится **${sec} секунд** без сжатия данных.

Определите размер полученного файла в **Мбайт**. В ответе запишите ближайшее к размеру файла **целое число**.`,
    answer: String(ans),
    solution: `Формула объёма звукового файла: $I = k \\cdot f \\cdot i \\cdot t$, где $k = ${channels.k}$, $f = ${freqKHz}\\,000$ Гц, $i = ${res}$ бит, $t = ${sec}$ с.
$$I = \\frac{${channels.k} \\cdot ${freqKHz * 1000} \\cdot ${res} \\cdot ${sec}}{8 \\cdot 1024 \\cdot 1024} \\approx ${mb.toFixed(2)}\\text{ Мбайт}$$
Ближайшее целое число — **${ans}**.`,
  };
}

function genTask7AudioCompare(rnd) {
  // Классическая задача ФИПИ на изменение параметров звукозаписи
  const v1 = ri(rnd, 12, 45);
  const k1 = 1, k2 = 2; // моно -> стерео (*2)
  const fMult = pick(rnd, [2, 3, 4]); // частота увеличилась в fMult раз
  const iDiv = pick(rnd, [2, 4]); // разрешение уменьшилось в iDiv раз
  // Проверим, чтобы v2 было целым
  const v1Adj = v1 * iDiv;
  const v2 = (v1Adj * (k2 / k1) * fMult) / iDiv;

  return {
    q: `Музыкальный фрагмент был записан в формате **моно**, оцифрован и сохранён в виде файла без использования сжатия данных. Размер полученного файла — **${v1Adj} Мбайт**.

Затем тот же музыкальный фрагмент был записан повторно в формате **стерео** (двухканальная запись) и оцифрован с разрешением в **${iDiv} раза меньше** и частотой дискретизации в **${fMult} раза больше**, чем в первый раз. Сжатие данных не производилось.

Укажите размер файла в **Мбайт**, полученного при повторной записи.`,
    answer: String(v2),
    solution: `Объём аудиофайла прямо пропорционален числу каналов, частоте дискретизации и разрешению:
$$V_2 = V_1 \\cdot 2 \\cdot \\frac{${fMult}}{${iDiv}} = ${v1Adj} \\cdot \\frac{${2 * fMult}}{${iDiv}} = ${v2}\\text{ Мбайт}$$
Ответ: **${v2}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 8: Комбинаторика и перебор слов
// =====================================================================

function genTask8WordList(rnd) {
  const alph = pick(rnd, ['АВЛОР', 'ЕГЭИН', 'КОРМА', 'АКРУС']).split('').sort();
  const forbidFirst = alph[0];
  const reqChar = alph[2];
  const len = 4;

  let idx = 0;
  let ans = 0;
  function dfs(prefix) {
    if (prefix.length === len) {
      idx++;
      if (
        prefix[0] !== forbidFirst &&
        prefix.split('').filter((c) => c === reqChar).length === 1 &&
        !prefix.includes(alph[1] + alph[1])
      ) {
        if (ans === 0) ans = idx;
      }
      return;
    }
    for (const ch of alph) dfs(prefix + ch);
  }
  dfs('');

  return {
    q: `Все ${len}-буквенные слова, в составе которых могут быть только русские буквы **${alph.join(', ')}**, записаны в алфавитном порядке и пронумерованы начиная с 1.

Ниже приведено начало списка:
1. ${alph[0].repeat(len)}
2. ${alph[0].repeat(len - 1) + alph[1]}
3. ${alph[0].repeat(len - 1) + alph[2]}
...

Под каким **номером** в списке идёт **первое** слово, которое **не начинается** с буквы **${forbidFirst}**, содержит ровно **одну** букву **${reqChar}** и не содержит двух стоящих рядом букв **${alph[1]}**?`,
    answer: String(ans),
    solution: `Переберём слова в алфавитном порядке с помощью \`itertools.product\`:
\`\`\`python
from itertools import product

for i, p in enumerate(product('${alph.join('')}', repeat=${len}), 1):
    s = ''.join(p)
    if s[0] != '${forbidFirst}' and s.count('${reqChar}') == 1 and '${alph[1]}${alph[1]}' not in s:
        print(i, s)
        break
\`\`\`
Номер первого подходящего слова — **${ans}**.`,
  };
}

function genTask8Numbers(rnd) {
  const base = pick(rnd, [6, 7, 8]);
  const digitsLen = 5;
  const targetDigit = ri(rnd, 1, base - 2);

  let cnt = 0;
  function dfs(pos, prevParity, hasTarget) {
    if (pos === digitsLen) {
      if (hasTarget === 1) cnt++;
      return;
    }
    const start = pos === 0 ? 1 : 0;
    for (let d = start; d < base; d++) {
      const p = d % 2;
      if (pos > 0 && p === prevParity) continue; // чередование чётных и нечётных
      const nt = hasTarget + (d === targetDigit ? 1 : 0);
      if (nt > 1) continue;
      dfs(pos + 1, p, nt);
    }
  }
  dfs(0, -1, 0);

  return {
    q: `Определите количество **${digitsLen}-значных** чисел, записанных в системе счисления с основанием **${base}**, в записи которых цифра **${targetDigit}** встречается **ровно один раз**, и при этом никакие две чётные или две нечётные цифры не стоят рядом.`,
    answer: String(cnt),
    solution: `Решаем перебором на Python (важно: число не может начинаться с нуля):
\`\`\`python
from itertools import product

cnt = 0
for p in product(range(${base}), repeat=${digitsLen}):
    if p[0] == 0:
        continue
    if p.count(${targetDigit}) != 1:
        continue
    if all((p[i] % 2) != (p[i+1] % 2) for i in range(${digitsLen - 1})):
        cnt += 1
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
  };
}

function genTask8Perms(rnd) {
  const words = [
    { w: 'КАПКАН', vowels: 'А', cons: 'КПН' },
    { w: 'СОРОКА', vowels: 'ОА', cons: 'СРК' },
    { w: 'РАКЕТА', vowels: 'АЕ', cons: 'РКТ' },
  ];
  const item = pick(rnd, words);
  const chars = item.w.split('');
  const seen = new Set();

  function permute(arr, used, cur) {
    if (cur.length === arr.length) {
      const s = cur.join('');
      if (seen.has(s)) return;
      // Никакие две одинаковые буквы не стоят рядом
      for (let i = 0; i < s.length - 1; i++) {
        if (s[i] === s[i + 1]) return;
      }
      seen.add(s);
      return;
    }
    const local = new Set();
    for (let i = 0; i < arr.length; i++) {
      if (used[i] || local.has(arr[i])) continue;
      local.add(arr[i]);
      used[i] = true;
      cur.push(arr[i]);
      permute(arr, used, cur);
      cur.pop();
      used[i] = false;
    }
  }
  permute(chars, Array(chars.length).fill(false), []);
  const ans = seen.size;

  return {
    q: `Сколько различных кодов (перестановок букв) можно составить, переставляя все буквы слова **${item.w}** так, чтобы никакие две **одинаковые** буквы не стояли рядом?`,
    answer: String(ans),
    solution: `Так как в слове «${item.w}» есть повторяющиеся буквы, используем \`set\` для исключения дубликатов перестановок:
\`\`\`python
from itertools import permutations

words = set()
for p in permutations('${item.w}'):
    s = ''.join(p)
    if all(s[i] != s[i+1] for i in range(len(s) - 1)):
        words.add(s)
print(len(words))
\`\`\`
Ответ: **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 9: Электронные таблицы (.ods)
// =====================================================================

function genTask9(rnd, mode) {
  const rows = [];
  const N = 1200;
  for (let i = 0; i < N; i++) {
    const r = [];
    if (mode === 0) {
      // Все числа различны с вероятностью ~75%
      for (let j = 0; j < 6; j++) r.push(ri(rnd, 1, 80));
    } else if (mode === 1) {
      // Часть строк с ровно одной парой
      if (rnd() < 0.35) {
        const dup = ri(rnd, 1, 60);
        const s = new Set([dup]);
        while (s.size < 5) s.add(ri(rnd, 1, 60));
        const arr = [...s, dup];
        r.push(...shuffle(rnd, arr));
      } else {
        for (let j = 0; j < 6; j++) r.push(ri(rnd, 1, 60));
      }
    } else {
      // Часть строк с ровно двумя парами
      if (rnd() < 0.3) {
        const s = new Set();
        while (s.size < 4) s.add(ri(rnd, 1, 50));
        const arr = [...s];
        r.push(...shuffle(rnd, [arr[0], arr[0], arr[1], arr[1], arr[2], arr[3]]));
      } else {
        for (let j = 0; j < 6; j++) r.push(ri(rnd, 1, 50));
      }
    }
    rows.push(r);
  }

  let ans = 0;
  if (mode === 0) {
    for (const r of rows) {
      if (new Set(r).size !== 6) continue;
      const s = r.slice().sort((a, b) => a - b);
      const minMaxSum = s[0] + s[5];
      const restSum = s[1] + s[2] + s[3] + s[4];
      if (3 * minMaxSum <= 2 * restSum) ans++;
    }
    return {
      q: `В файле \`9.ods\` в каждой строке записаны 6 натуральных чисел. Определите количество строк таблицы, содержащих числа, для которых выполнены **оба** условия:
1. Все числа в строке **различны**.
2. Утроенная сумма минимального и максимального чисел строки **не превосходит** удвоенной суммы остальных четырёх чисел.`,
      files: [{ name: '9.ods', sheets: { 'Лист1': rows } }],
      answer: String(ans),
      solution: `Можно решить в LibreOffice Calc (сортировка/формулы \`СЧЁТЕСЛИ\`, \`МИН\`, \`МАКС\`, \`СУММ\`) или сохранить лист как CSV и решить на Python:
\`\`\`python
cnt = 0
for line in open('9.csv'):
    a = sorted(map(int, line.replace(';', ' ').split()))
    if len(set(a)) == 6 and 3 * (a[0] + a[-1]) <= 2 * sum(a[1:-1]):
        cnt += 1
print(cnt)
\`\`\`
Ответ: **${ans}**.`,
    };
  }

  if (mode === 1) {
    for (const r of rows) {
      const freq = {};
      for (const x of r) freq[x] = (freq[x] || 0) + 1;
      const counts = Object.values(freq).sort((a, b) => a - b);
      if (counts.join(',') !== '1,1,1,1,2') continue;
      const dup = Number(Object.keys(freq).find((k) => freq[k] === 2));
      const uniq = Object.keys(freq).filter((k) => freq[k] === 1).map(Number);
      const avgUniq = uniq.reduce((s, x) => s + x, 0) / 4;
      if (avgUniq <= 2 * dup) ans++;
    }
    return {
      q: `В файле \`9.ods\` в каждой строке записаны 6 натуральных чисел. Определите количество строк таблицы, для которых выполнены **оба** условия:
1. В строке есть **ровно одно** число, которое повторяется **дважды**, а остальные четыре числа различны.
2. Среднее арифметическое неповторяющихся чисел строки **не превышает** суммы повторяющихся чисел.`,
      files: [{ name: '9.ods', sheets: { 'Лист1': rows } }],
      answer: String(ans),
      solution: `На Python (после экспорта в текстовый/CSV-файл):
\`\`\`python
cnt = 0
for line in open('9.csv'):
    a = list(map(int, line.replace(';', ' ').split()))
    rep = [x for x in a if a.count(x) == 2]
    uniq = [x for x in a if a.count(x) == 1]
    if len(rep) == 2 and len(uniq) == 4:
        if sum(uniq) / 4 <= sum(rep):
            cnt += 1
print(cnt)
\`\`\`
Ответ: **${ans}**.`,
    };
  }

  // mode === 2
  for (const r of rows) {
    const freq = {};
    for (const x of r) freq[x] = (freq[x] || 0) + 1;
    const counts = Object.values(freq).sort((a, b) => a - b);
    if (counts.join(',') !== '1,1,2,2') continue;
    const repSum = r.filter((x) => freq[x] === 2).reduce((s, x) => s + x, 0);
    const uniqSum = r.filter((x) => freq[x] === 1).reduce((s, x) => s + x, 0);
    if (repSum > 2 * uniqSum) ans++;
  }
  return {
    q: `В файле \`9.ods\` в каждой строке записаны 6 натуральных чисел. Определите количество строк таблицы, для которых выполнены **оба** условия:
1. В строке есть **ровно два** числа, каждое из которых повторяется **дважды**, и ещё два различных числа.
2. Сумма всех повторяющихся чисел (с учётом повторений) **строго больше** удвоенной суммы неповторяющихся чисел.`,
    files: [{ name: '9.ods', sheets: { 'Лист1': rows } }],
    answer: String(ans),
    solution: `На Python:
\`\`\`python
cnt = 0
for line in open('9.csv'):
    a = list(map(int, line.replace(';', ' ').split()))
    rep = [x for x in a if a.count(x) == 2]
    uniq = [x for x in a if a.count(x) == 1]
    if len(rep) == 4 and len(uniq) == 2 and sum(rep) > 2 * sum(uniq):
        cnt += 1
print(cnt)
\`\`\`
Ответ: **${ans}**.`,
  };
}

export const bank01_09 = {
  1: [
    { id: 'i-1-gen-a', gen: genTask1Asym6 },
    { id: 'i-1-gen-b', gen: genTask1Asym7 },
    { id: 'i-1-gen-c', gen: genTask1SymSum },
  ],
  2: [
    { id: 'i-2-gen-a', gen: (rnd) => genTask2(rnd, 0) },
    { id: 'i-2-gen-b', gen: (rnd) => genTask2(rnd, 1) },
    { id: 'i-2-gen-c', gen: (rnd) => genTask2(rnd, 2) },
  ],
  3: [
    { id: 'i-3-gen-a', gen: (rnd) => genTask3(rnd, 0) },
    { id: 'i-3-gen-b', gen: (rnd) => genTask3(rnd, 1) },
    { id: 'i-3-gen-c', gen: (rnd) => genTask3(rnd, 2) },
  ],
  4: [
    { id: 'i-4-gen-a', gen: genTask4FanoOne },
    { id: 'i-4-gen-b', gen: genTask4WordLen },
    { id: 'i-4-gen-c', gen: genTask4SumLen },
  ],
  5: [
    { id: 'i-5-gen-a', gen: genTask5Bin },
    { id: 'i-5-gen-b', gen: genTask5Ternary },
    { id: 'i-5-gen-c', gen: genTask5ParityBits },
  ],
  6: [
    { id: 'i-6-gen-a', gen: genTask6Rect },
    { id: 'i-6-gen-b', gen: genTask6TwoRects },
    { id: 'i-6-gen-c', gen: genTask6Triangle },
  ],
  7: [
    { id: 'i-7-gen-a', gen: genTask7Image },
    { id: 'i-7-gen-b', gen: genTask7Audio },
    { id: 'i-7-gen-c', gen: genTask7AudioCompare },
  ],
  8: [
    { id: 'i-8-gen-a', gen: genTask8WordList },
    { id: 'i-8-gen-b', gen: genTask8Numbers },
    { id: 'i-8-gen-c', gen: genTask8Perms },
  ],
  9: [
    { id: 'i-9-gen-a', gen: (rnd) => genTask9(rnd, 0) },
    { id: 'i-9-gen-b', gen: (rnd) => genTask9(rnd, 1) },
    { id: 'i-9-gen-c', gen: (rnd) => genTask9(rnd, 2) },
  ],
};
