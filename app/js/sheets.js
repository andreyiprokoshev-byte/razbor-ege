// Встроенные электронные таблицы (Calc / Excel) для КЕГЭ: импорт/экспорт .ods/.xlsx/.csv, формулы на русском и английском.
import { html, useState, useMemo } from './lib.js';
import { useStore, update } from './store.js';

let xlsxPromise = null;
function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!xlsxPromise) {
    xlsxPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = () => res(window.XLSX);
      s.onerror = () => rej(new Error('Не удалось загрузить библиотеку таблиц SheetJS'));
      document.head.appendChild(s);
    });
  }
  return xlsxPromise;
}

const colName = (i) => {
  let s = '', n = i + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
};
const colIndex = (s) => s.toUpperCase().split('').reduce((a, c) => a * 26 + (c.charCodeAt(0) - 64), 0) - 1;

function makeEmpty(rows = 25, cols = 10) {
  return Array.from({ length: rows }, () => Array(cols).fill(''));
}

function evalSheet(grid) {
  const rows = grid.length, cols = grid[0]?.length || 0;
  const cache = new Map();
  const visiting = new Set();

  function getVal(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols) return 0;
    const key = `${r}:${c}`;
    if (cache.has(key)) return cache.get(key);
    if (visiting.has(key)) return '#ЦИКЛ!';
    visiting.add(key);
    const raw = grid[r][c];
    let val = raw;
    if (typeof raw === 'string' && raw.startsWith('=')) {
      val = evalFormula(raw.slice(1));
    } else if (raw !== '' && !Number.isNaN(Number(String(raw).replace(',', '.')))) {
      val = Number(String(raw).replace(',', '.'));
    }
    visiting.delete(key);
    cache.set(key, val);
    return val;
  }

  function rangeVals(ref) {
    const [a, b] = ref.split(':');
    const p = (x) => { const m = x.match(/^([A-Z]+)(\d+)$/i); return m ? [Number(m[2]) - 1, colIndex(m[1])] : null; };
    const p1 = p(a), p2 = p(b || a);
    if (!p1 || !p2) return [];
    const out = [];
    for (let r = Math.min(p1[0], p2[0]); r <= Math.max(p1[0], p2[0]); r++)
      for (let c = Math.min(p1[1], p2[1]); c <= Math.max(p1[1], p2[1]); c++) out.push(getVal(r, c));
    return out;
  }

  function nums(arr) { return arr.flat().filter((x) => typeof x === 'number' && Number.isFinite(x)); }

  const FNS = {
    SUM: (...a) => nums(a).reduce((s, x) => s + x, 0),
    СУММ: (...a) => FNS.SUM(...a),
    AVERAGE: (...a) => { const n = nums(a); return n.length ? n.reduce((s, x) => s + x, 0) / n.length : 0; },
    СРЗНАЧ: (...a) => FNS.AVERAGE(...a),
    MIN: (...a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
    МИН: (...a) => FNS.MIN(...a),
    MAX: (...a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
    МАКС: (...a) => FNS.MAX(...a),
    COUNT: (...a) => nums(a).length,
    СЧЁТ: (...a) => FNS.COUNT(...a),
    СЧЕТ: (...a) => FNS.COUNT(...a),
    ABS: (x) => Math.abs(Number(x) || 0),
    ROUND: (x, d = 0) => Math.round((Number(x) || 0) * 10 ** d) / 10 ** d,
    ОКРУГЛ: (x, d = 0) => FNS.ROUND(x, d),
    MOD: (a, b) => (Number(a) || 0) % (Number(b) || 1),
    ОСТАТ: (a, b) => FNS.MOD(a, b),
    IF: (c, t, f = 0) => (c ? t : f),
    ЕСЛИ: (c, t, f = 0) => (c ? t : f),
    AND: (...a) => a.flat().every(Boolean),
    И: (...a) => FNS.AND(...a),
    OR: (...a) => a.flat().some(Boolean),
    ИЛИ: (...a) => FNS.OR(...a),
    NOT: (x) => !x,
    НЕ: (x) => !x,
    COUNTIF: (range, crit) => {
      const arr = Array.isArray(range) ? range : [range];
      const cs = String(crit);
      const m = cs.match(/^(>=|<=|<>|!=|>|<|=)?(.*)$/);
      const op = m[1] || '=', rhs = Number.isNaN(Number(m[2])) ? m[2] : Number(m[2]);
      return arr.filter((v) => {
        if (op === '>') return v > rhs; if (op === '<') return v < rhs;
        if (op === '>=') return v >= rhs; if (op === '<=') return v <= rhs;
        if (op === '<>' || op === '!=') return v != rhs;
        return v == rhs;
      }).length;
    },
    СЧЁТЕСЛИ: (r, c) => FNS.COUNTIF(r, c),
    СЧЕТЕСЛИ: (r, c) => FNS.COUNTIF(r, c),
  };

  function evalFormula(expr) {
    try {
      // заменяем ; на , в аргументах функций, <> на !=, = на == (кроме <= >= !=)
      let s = expr.replace(/;/g, ',');
      // диапазоны A1:B5 → __R("A1:B5")
      s = s.replace(/\b([A-Z]+\d+:[A-Z]+\d+)\b/gi, (_, r) => `__R("${r}")`);
      // одиночные ячейки A1 → __C(r,c)
      s = s.replace(/\b([A-Z]+)(\d+)\b/gi, (m, col, row, off, full) => {
        if (full[off + m.length] === '(') return m;
        return `__C(${Number(row) - 1},${colIndex(col)})`;
      });
      // имена функций (включая кириллицу)
      s = s.replace(/([A-ZА-ЯЁ_][A-ZА-ЯЁ0-9_]*)\s*\(/gi, (m, name) => {
        const up = name.toUpperCase();
        return FNS[up] ? `__F["${up}"](` : m;
      });
      s = s.replace(/<>/g, '!=').replace(/(?<![<>!=])=(?!=)/g, '==');
      const fn = new Function('__C', '__R', '__F', `return (${s});`);
      const res = fn((r, c) => getVal(r, c), rangeVals, FNS);
      return typeof res === 'boolean' ? (res ? 'ИСТИНА' : 'ЛОЖЬ') : res;
    } catch {
      return '#ОШИБКА!';
    }
  }

  return grid.map((row, r) => row.map((_, c) => getVal(r, c)));
}

export function SheetsView({ incomingBook, onConsumedBook }) {
  const state = useStore();
  const book = state.sheets?.book || { active: 'Лист1', sheets: { 'Лист1': makeEmpty() } };
  const [sel, setSel] = useState([0, 0]);
  const [status, setStatus] = useState('');

  if (incomingBook) {
    const names = Object.keys(incomingBook);
    update('sheets', (s) => { s.book = { active: names[0] || 'Лист1', sheets: incomingBook }; });
    onConsumedBook?.();
  }

  const grid = book.sheets[book.active] || makeEmpty();
  const computed = useMemo(() => evalSheet(grid), [grid]);
  const [sr, sc] = sel;
  const rawVal = grid[sr]?.[sc] ?? '';

  function setCell(r, c, val) {
    update('sheets', (s) => {
      const b = (s.book ||= { active: 'Лист1', sheets: { 'Лист1': makeEmpty() } });
      const g = b.sheets[b.active].map((row) => [...row]);
      while (g.length <= r) g.push(Array(g[0]?.length || 10).fill(''));
      while (g[0].length <= c) for (const row of g) row.push('');
      g[r][c] = val;
      b.sheets[b.active] = g;
    });
  }

  function fillDown() {
    if (typeof rawVal !== 'string' || !rawVal.startsWith('=')) { setStatus('Выбери ячейку с формулой (начинается с =), чтобы протянуть вниз.'); return; }
    update('sheets', (s) => {
      const g = s.book.sheets[s.book.active].map((row) => [...row]);
      for (let r = sr + 1; r < g.length; r++) {
        const diff = r - sr;
        g[r][sc] = rawVal.replace(/\b([A-Z]+)(\d+)\b/gi, (_, col, row) => `${col}${Number(row) + diff}`);
      }
      s.book.sheets[s.book.active] = g;
    });
    setStatus(`Формула протянута вниз по столбцу ${colName(sc)}.`);
  }

  async function importFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const XLSX = await loadXlsx();
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheets = {};
      for (const name of wb.SheetNames) {
        const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
        const cols = Math.max(8, ...aoa.map((r) => r.length));
        const rows = Math.max(20, aoa.length);
        sheets[name] = Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => aoa[r]?.[c] ?? '')
        );
      }
      update('sheets', (s) => { s.book = { active: wb.SheetNames[0], sheets }; });
      setSel([0, 0]);
      setStatus(`Открыт файл ${f.name} (${wb.SheetNames.length} лист.)`);
    } catch (err) { setStatus('Ошибка открытия: ' + err.message); }
    e.target.value = '';
  }

  async function exportFile(ext) {
    try {
      const XLSX = await loadXlsx();
      const wb = XLSX.utils.book_new();
      for (const [name, g] of Object.entries(book.sheets)) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(g), name);
      }
      XLSX.writeFile(wb, `razbor-table.${ext}`);
    } catch (err) { setStatus('Ошибка экспорта: ' + err.message); }
  }

  const maxRows = Math.min(grid.length, 300);
  const maxCols = grid[0]?.length || 10;

  return html`
    <div class="card">
      <div class="sheet-bar">
        <span class="badge accent mono">${colName(sc)}${sr + 1}</span>
        <input class="input sheet-formula" value=${rawVal} placeholder="Значение или формула: =СУММ(A1:A10), =ЕСЛИ(A1>B1;1;0), =СЧЁТЕСЛИ(A1:D1;\">5\")"
          onInput=${(e) => setCell(sr, sc, e.target.value)} />
        <button class="btn btn-sm" onClick=${fillDown} title="Протянуть формулу вниз до конца таблицы">Протянуть ↓</button>
        <label class="btn btn-sm" style="cursor:pointer">
          Открыть .ods / .xlsx / .csv
          <input type="file" accept=".ods,.xlsx,.xls,.csv" style="display:none" onChange=${importFile} />
        </label>
        <button class="btn btn-sm" onClick=${() => exportFile('ods')}>Скачать .ods</button>
        <button class="btn btn-sm btn-ghost" onClick=${() => { update('sheets', (s) => { s.book = { active: 'Лист1', sheets: { 'Лист1': makeEmpty() } }; }); setSel([0, 0]); }}>Очистить</button>
      </div>

      <div class="row" style="margin-bottom:8px">
        ${Object.keys(book.sheets).map((name) => html`
          <button key=${name} class=${'btn btn-sm ' + (name === book.active ? 'btn-primary' : '')}
            onClick=${() => { update('sheets', (s) => { s.book.active = name; }); setSel([0, 0]); }}>${name}</button>
        `)}
        <span class="small muted" style="margin-left:auto">${status || `Строк: ${grid.length}${grid.length > 300 ? ' (показаны первые 300)' : ''}`}</span>
      </div>

      <div class="sheet-wrap">
        <table class="sheet-tbl">
          <thead>
            <tr>
              <th></th>
              ${Array.from({ length: maxCols }, (_, c) => html`<th key=${c}>${colName(c)}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${Array.from({ length: maxRows }, (_, r) => html`
              <tr key=${r}>
                <td class="rn">${r + 1}</td>
                ${Array.from({ length: maxCols }, (_, c) => {
                  const v = computed[r]?.[c] ?? '';
                  const isNum = typeof v === 'number';
                  return html`
                    <td key=${c} class=${(r === sr && c === sc ? 'sel ' : '') + (isNum ? 'num' : '')}
                      onClick=${() => setSel([r, c])}>
                      ${isNum ? (Number.isInteger(v) ? v : Number(v.toFixed(4))) : v}
                    </td>
                  `;
                })}
              </tr>
            `)}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
