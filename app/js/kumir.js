// Встроенный КуМир (исполнитель Черепаха) для задания №6 КЕГЭ.
// Понимает и синтаксис КуМира (использовать Черепаха / нц k раз ... кц / вперед(n)), и синтаксис КЕГЭ (Повтори k [ Вперёд n Направо a ]).
import { html, useState, useEffect, useRef } from './lib.js';

const DEFAULT_CODE = `использовать Черепаха
алг
нач
  опустить хвост
  нц 4 раз
    вперед(8)
    направо(90)
  кц
кон`;

function runKumirTurtle(source) {
  let x = 0, y = 0, angle = 90; // 90° = вверх (по оси OY, как в КЕГЭ/КуМире)
  let pen = true;
  const segments = [];
  const errors = [];
  let steps = 0;

  // нормализуем синтаксис КЕГЭ ("Повтори 4 [ Вперёд 8 Направо 90 ]") в строки КуМира
  let text = source
    .replace(/ё/gi, 'е')
    .replace(/\[/g, '\n[\n')
    .replace(/\]/g, '\n]\n');

  const lines = text.split('\n').map((l) => l.replace(/\|.*$/, '').trim()).filter(Boolean);

  function exec(start, end) {
    let i = start;
    while (i < end) {
      if (++steps > 50000) { errors.push('Превышен лимит 50 000 шагов (бесконечный цикл?)'); return end; }
      const raw = lines[i];
      const low = raw.toLowerCase();
      if (/^(использовать|алг|нач|кон)(?:\s|$)/.test(low) || low === '[') { i++; continue; }
      if (low === 'кц' || low === ']') return i + 1;

      const loopM = low.match(/^(?:нц\s+(\d+)\s+раз|повтори\s+(\d+))/);
      if (loopM) {
        const count = Number(loopM[1] || loopM[2]);
        // найдём соответствующий кц / ]
        let depth = 0, j = i + 1;
        while (j < end) {
          const lj = lines[j].toLowerCase();
          if (/^(нц\s+\d+\s+раз|повтори\s+\d+)/.test(lj)) depth++;
          else if (lj === 'кц' || lj === ']') { if (depth === 0) break; depth--; }
          j++;
        }
        for (let k = 0; k < count; k++) exec(i + 1, j);
        i = j + 1;
        continue;
      }

      // команды
      const move = (d) => {
        const rad = (angle * Math.PI) / 180;
        const nx = x + d * Math.cos(rad), ny = y + d * Math.sin(rad);
        if (pen) segments.push([x, y, nx, ny]);
        x = nx; y = ny;
      };

      const mFwd = low.match(/^вперед\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
      const mBack = low.match(/^назад\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
      const mRight = low.match(/^направо\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
      const mLeft = low.match(/^налево\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);

      if (mFwd) move(Number(mFwd[1]));
      else if (mBack) move(-Number(mBack[1]));
      else if (mRight) angle -= Number(mRight[1]);
      else if (mLeft) angle += Number(mLeft[1]);
      else if (low.includes('поднять')) pen = false;
      else if (low.includes('опустить')) pen = true;
      else errors.push(`Строка «${raw}» не распознана`);
      i++;
    }
    return end;
  }

  exec(0, lines.length);

  // подсчёт целочисленных точек внутри замкнутого контура (ray casting)
  const poly = segments.length ? [[segments[0][0], segments[0][1]], ...segments.map((s) => [s[2], s[3]])] : [];
  let inside = 0, onEdge = 0;
  if (poly.length >= 3) {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const minX = Math.floor(Math.min(...xs)) - 1, maxX = Math.ceil(Math.max(...xs)) + 1;
    const minY = Math.floor(Math.min(...ys)) - 1, maxY = Math.ceil(Math.max(...ys)) + 1;
    if ((maxX - minX) * (maxY - minY) <= 40000) {
      for (let ix = minX; ix <= maxX; ix++) {
        for (let iy = minY; iy <= maxY; iy++) {
          if (pointOnSegments(ix, iy, segments)) { onEdge++; continue; }
          if (pointInPoly(ix, iy, segments)) inside++;
        }
      }
    }
  }

  return { segments, end: [x, y, angle], errors, inside, onEdge };
}

function pointOnSegments(px, py, segs) {
  for (const [x1, y1, x2, y2] of segs) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) continue;
    const cross = Math.abs((px - x1) * dy - (py - y1) * dx) / len;
    if (cross < 1e-5) {
      const dot = (px - x1) * dx + (py - y1) * dy;
      if (dot >= -1e-5 && dot <= len * len + 1e-5) return true;
    }
  }
  return false;
}

function pointInPoly(px, py, segs) {
  let odd = false;
  for (const [x1, y1, x2, y2] of segs) {
    if (((y1 > py) !== (y2 > py)) && (px < ((x2 - x1) * (py - y1)) / (y2 - y1) + x1)) odd = !odd;
  }
  return odd;
}

export function KumirView() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [scale, setScale] = useState(28);
  const [pan, setPan] = useState([0, 0]);
  const [res, setRes] = useState(() => runKumirTurtle(DEFAULT_CODE));
  const canvasRef = useRef(null);

  function execute() { setRes(runKumirTurtle(code)); }

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const W = (c.width = c.clientWidth * devicePixelRatio);
    const H = (c.height = c.clientHeight * devicePixelRatio);
    ctx.scale(devicePixelRatio, devicePixelRatio);
    const w = c.clientWidth, h = c.clientHeight;
    const cx = w / 2 + pan[0], cy = h / 2 + pan[1];
    const toX = (x) => cx + x * scale;
    const toY = (y) => cy - y * scale;

    ctx.clearRect(0, 0, w, h);
    // сетка
    ctx.strokeStyle = '#ece7dc'; ctx.lineWidth = 1;
    const minGX = Math.floor(-cx / scale) - 1, maxGX = Math.ceil((w - cx) / scale) + 1;
    const minGY = Math.floor((cy - h) / scale) - 1, maxGY = Math.ceil(cy / scale) + 1;
    for (let gx = minGX; gx <= maxGX; gx++) { ctx.beginPath(); ctx.moveTo(toX(gx), 0); ctx.lineTo(toX(gx), h); ctx.stroke(); }
    for (let gy = minGY; gy <= maxGY; gy++) { ctx.beginPath(); ctx.moveTo(0, toY(gy)); ctx.lineTo(w, toY(gy)); ctx.stroke(); }

    // оси
    ctx.strokeStyle = '#bdb6a8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

    // целочисленные точки (если масштаб позволяет)
    if (scale >= 12) {
      ctx.fillStyle = '#c4bdb0';
      for (let gx = minGX; gx <= maxGX; gx++) {
        for (let gy = minGY; gy <= maxGY; gy++) {
          ctx.beginPath(); ctx.arc(toX(gx), toY(gy), 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // траектория Черепахи
    ctx.strokeStyle = '#1d5c46'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of res.segments) { ctx.moveTo(toX(x1), toY(y1)); ctx.lineTo(toX(x2), toY(y2)); }
    ctx.stroke();

    // позиция Черепахи
    const [ex, ey] = res.end;
    ctx.fillStyle = '#a42b2b';
    ctx.beginPath(); ctx.arc(toX(ex), toY(ey), 4.5, 0, Math.PI * 2); ctx.fill();
  }, [res, scale, pan]);

  return html`
    <div class="kumir-grid">
      <div class="card">
        <div class="between" style="margin-bottom:8px">
          <h3 style="margin:0">КуМир · Черепаха</h3>
          <button class="btn btn-primary btn-sm" onClick=${execute}>Запустить</button>
        </div>
        <div class="small muted" style="margin-bottom:8px">
          Понимает синтаксис КуМира (<code>нц k раз ... кц</code>, <code>вперед(n)</code>, <code>направо(a)</code>) и формулировку КЕГЭ (<code>Повтори k [ ... ]</code>).
        </div>
        <textarea class="textarea mono" rows="15" spellcheck="false" value=${code} onInput=${(e) => setCode(e.target.value)} />
        ${res.errors.length > 0 && html`<div class="notice err" style="margin-top:10px;margin-bottom:0">${res.errors.join('\n')}</div>`}
        <div class="row" style="margin-top:12px">
          <span class="badge ok">Внутри контура: ${res.inside}</span>
          <span class="badge">На границе: ${res.onEdge}</span>
          <span class="badge accent">Всего (внутри + граница): ${res.inside + res.onEdge}</span>
        </div>
      </div>

      <div class="card">
        <div class="between" style="margin-bottom:8px">
          <div class="row">
            <button class="btn btn-sm" onClick=${() => setScale((s) => Math.min(80, s + 6))}>Масштаб +</button>
            <button class="btn btn-sm" onClick=${() => setScale((s) => Math.max(8, s - 6))}>Масштаб −</button>
            <button class="btn btn-sm btn-ghost" onClick=${() => { setScale(28); setPan([0, 0]); }}>Центр</button>
          </div>
          <span class="small muted">Сетка: 1 клетка = 1 единица</span>
        </div>
        <canvas class="kumir-canvas" ref=${canvasRef}
          onMouseDown=${(e) => {
            const sx = e.clientX, sy = e.clientY, [px, py] = pan;
            const move = (ev) => setPan([px + ev.clientX - sx, py + ev.clientY - sy]);
            const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
            window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
          }} />
      </div>
    </div>
  `;
}
