// Генератор печатных бланков ответов №2 (А4 в клетку, как на ЕГЭ) для пробников по математике и русскому.

export function openPrintableBlank(subj, mockTitle = '') {
  const isMath = subj === 'math';
  const subjName = isMath ? 'ПРОФИЛЬНАЯ МАТЕМАТИКА (задания №13–19)' : 'РУССКИЙ ЯЗЫК (сочинение, задание №27)';
  const w = window.open('', '_blank');
  if (!w) { alert('Разреши всплывающие окна для печати бланка.'); return; }

  const pageHtml = (n) => `
    <div class="sheet">
      <div class="hdr">
        <div>
          <div class="title">БЛАНК ОТВЕТОВ №2 · ЛИСТ ${n}</div>
          <div class="sub">${subjName}${mockTitle ? ' · ' + mockTitle : ''}</div>
        </div>
        <div class="meta">
          <span>Дата: ____.____.202__</span>
          <span>Вариант: _________</span>
        </div>
      </div>
      <div class="hint">
        ${isMath
          ? 'Пиши разборчиво тёмной ручкой. Перед каждым решением указывай номер задания (№13, №15…). После завершения сфотографируй листы и загрузи в пробник для проверки по критериям ФИПИ.'
          : 'Пиши разборчиво тёмной ручкой, выделяй абзацы красной строкой. Рекомендуемый объём — от 150 слов. После завершения сфотографируй листы и загрузи в пробник для проверки по К1–К10.'}
      </div>
      <div class="grid"></div>
      <div class="ftr">Тренажёр «Разбор» · тренировочный бланк ЕГЭ · Лист ${n}</div>
    </div>`;

  w.document.write(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Бланк ответов №2</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, sans-serif; color: #111; background: #eee; }
    .bar { padding: 10px 16px; background: #1d2428; color: #fff; display: flex; gap: 12px; align-items: center; }
    .bar button { padding: 7px 14px; border: 0; border-radius: 5px; background: #fff; color: #111; font-weight: 600; cursor: pointer; }
    .sheet { width: 186mm; height: 271mm; margin: 12px auto; background: #fff; padding: 8mm; display: flex; flex-direction: column; page-break-after: always; box-shadow: 0 2px 10px rgba(0,0,0,.15); }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 6px; margin-bottom: 6px; }
    .title { font-size: 15px; font-weight: 700; letter-spacing: .04em; }
    .sub { font-size: 11px; color: #444; margin-top: 2px; }
    .meta { display: flex; flex-direction: column; gap: 3px; font-size: 11px; text-align: right; }
    .hint { font-size: 10px; color: #555; margin-bottom: 8px; }
    .grid {
      flex: 1; border: 1.5px solid #222;
      background-image:
        linear-gradient(to right, rgba(0,0,0,.14) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(0,0,0,.14) 1px, transparent 1px);
      background-size: 5mm 5mm;
    }
    .ftr { margin-top: 6px; font-size: 9.5px; color: #666; text-align: right; }
    @media print { body { background: #fff; } .bar { display: none; } .sheet { margin: 0; box-shadow: none; width: auto; height: 270mm; } }
  </style></head><body>
    <div class="bar">
      <button onclick="window.print()">Распечатать (2 листа А4)</button>
      <span style="font-size:13px;opacity:.85">В настройках печати включи «Фоновая графика», чтобы пропечаталась клетка.</span>
    </div>
    ${pageHtml(1)}${pageHtml(2)}
  </body></html>`);
  w.document.close();
}
