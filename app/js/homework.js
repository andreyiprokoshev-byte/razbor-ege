// Раздел «Практика и ДЗ»: тренажёр по каждому номеру ЕГЭ + генератор домашних заданий с сохранением в SQLite.
import { html, useState, Md, plural } from './lib.js';
import { useStore, update, uid } from './store.js';
import { checkAnswer, materialize, makeRng } from './check.js';

function getTaskPool(content, n) {
  const fromBank = content.bank?.[n] || [];
  if (fromBank.length) return fromBank.map((it) => ({ item: it, ctx: null }));
  const out = [];
  for (const g of content.groups || []) {
    if (g.items?.[n]) out.push({ item: g.items[n], ctx: { context: g.context, author: g.author } });
  }
  return out;
}

export function HomeworkView({ subj, content, onOpenInIde, onAskCurator }) {
  const state = useStore();
  const [mode, setMode] = useState('hw'); // 'hw' | 'trainer'
  const [activeHwId, setActiveHwId] = useState(null);
  const [trainerNum, setTrainerNum] = useState(null);

  const allHws = (state.homeworks || []).filter((h) => h.subj === subj);
  const activeHw = allHws.find((h) => h.id === activeHwId);

  if (activeHw) {
    return html`<${ActiveHomework}
      hw=${activeHw} content=${content}
      onBack=${() => setActiveHwId(null)}
      onOpenInIde=${onOpenInIde}
      onAskCurator=${onAskCurator}
    />`;
  }

  if (trainerNum !== null) {
    return html`<${NumberTrainer}
      subj=${subj} content=${content} taskNum=${trainerNum}
      onBack=${() => setTrainerNum(null)}
      onSelectNum=${(n) => setTrainerNum(n)}
      onOpenInIde=${onOpenInIde}
      onAskCurator=${onAskCurator}
    />`;
  }

  const shortTasks = content.exam.tasks.filter((t) => t.type === 'short');
  const stats = state.progress?.[subj]?.tasks || {};

  function createHw(count, weakOnly) {
    const seed = uid();
    const rnd = makeRng(seed);
    let candidates = shortTasks.map((t) => {
      const st = stats[t.n];
      const acc = st && st.tries ? st.correct / st.tries : -1;
      return { n: t.n, acc };
    });
    if (weakOnly) {
      candidates.sort((a, b) => a.acc - b.acc);
      candidates = candidates.slice(0, Math.max(count, Math.ceil(candidates.length / 2)));
    }
    const picked = [];
    for (let i = 0; i < count; i++) {
      const c = candidates[Math.floor(rnd() * candidates.length)];
      const pool = getTaskPool(content, c.n);
      if (!pool.length) continue;
      const entry = pool[Math.floor(rnd() * pool.length)];
      const mat = materialize(entry.item, `${seed}-${i}`);
      picked.push({
        uid: `${seed}-${i}`,
        n: c.n,
        item: mat,
        ctx: entry.ctx,
        answer: '',
        checked: null,
      });
    }
    const hw = {
      id: uid(),
      subj,
      title: weakOnly ? `ДЗ по слабым темам (${picked.length} задач)` : `Смешанное ДЗ (${picked.length} задач)`,
      createdAt: Date.now(),
      tasks: picked,
    };
    update('homeworks', (arr) => [hw, ...(arr || [])]);
    setActiveHwId(hw.id);
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:16px">
        <div>
          <h1>Практика и ДЗ · ${content.title}</h1>
          <div class="muted">Домашние задания с проверкой и бесконечный тренажёр по любому номеру ЕГЭ.</div>
        </div>
        <div class="subj-tabs">
          <button class=${'subj-tab ' + (mode === 'hw' ? 'active' : '')} onClick=${() => setMode('hw')}>Домашние задания</button>
          <button class=${'subj-tab ' + (mode === 'trainer' ? 'active' : '')} onClick=${() => setMode('trainer')}>Тренажёр по номерам</button>
        </div>
      </div>

      ${mode === 'hw' && html`
        <div class="card">
          <h3>Собрать новое домашнее задание</h3>
          <p class="small muted">Задачи подбираются из актуального банка с генерацией новых чисел. Прогресс по каждому ДЗ сохраняется.</p>
          <div class="row" style="margin-top:10px">
            <button class="btn btn-primary" onClick=${() => createHw(5, true)}>ДЗ по слабым темам (5 задач)</button>
            <button class="btn btn-primary" onClick=${() => createHw(10, true)}>Большое ДЗ по слабым (10 задач)</button>
            <button class="btn" onClick=${() => createHw(5, false)}>Случайное ДЗ (5 задач)</button>
            <button class="btn" onClick=${() => createHw(10, false)}>Случайное ДЗ (10 задач)</button>
          </div>
        </div>

        <div class="card">
          <h3>Твои домашние задания (${allHws.length})</h3>
          ${allHws.length === 0 ? html`
            <div class="muted small">Пока нет созданных ДЗ — нажми кнопку выше, чтобы собрать первое задание.</div>
          ` : html`
            <table class="md">
              <thead><tr><th>Дата</th><th>Название</th><th>Решено верно</th><th></th></tr></thead>
              <tbody>
                ${allHws.map((h) => {
                  const ok = (h.tasks || []).filter((t) => t.checked?.correct).length;
                  const tot = (h.tasks || []).length;
                  return html`
                    <tr key=${h.id}>
                      <td>${new Date(h.createdAt).toLocaleString('ru-RU')}</td>
                      <td><strong>${h.title}</strong></td>
                      <td><span class=${'badge ' + (ok === tot && tot > 0 ? 'ok' : ok > 0 ? 'warn' : '')}>${ok} / ${tot}</span></td>
                      <td><button class="btn btn-sm btn-primary" onClick=${() => setActiveHwId(h.id)}>Открыть</button></td>
                    </tr>
                  `;
                })}
              </tbody>
            </table>
          `}
        </div>
      `}

      ${mode === 'trainer' && html`
        <div class="card">
          <h3>Выбери номер задания ЕГЭ для отработки</h3>
          <p class="small muted">Кликни любой номер — откроется тренажёр с мгновенной проверкой, разбором и кнопкой «Новые числа».</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:12px">
            ${shortTasks.map((t) => {
              const st = stats[t.n];
              const pct = st && st.tries ? Math.round((st.correct / st.tries) * 100) : null;
              const badgeCls = pct === null ? '' : pct >= 80 ? 'ok' : pct >= 50 ? 'warn' : 'err';
              return html`
                <button key=${t.n} class="card" style="text-align:left;padding:12px 14px;cursor:pointer;margin:0"
                  onClick=${() => setTrainerNum(t.n)}>
                  <div class="between" style="margin-bottom:4px">
                    <span class="badge accent mono">№${t.n}</span>
                    <span class=${'badge ' + badgeCls}>${pct === null ? 'Не решал' : `${pct}% (${st.correct}/${st.tries})`}</span>
                  </div>
                  <div style="font-weight:500;font-size:14px">${t.title}</div>
                </button>
              `;
            })}
          </div>
        </div>
      `}
    </div>
  `;
}

function ActiveHomework({ hw, content, onBack, onOpenInIde, onAskCurator }) {
  const [shown, setShown] = useState({});

  function updateTask(idx, patch) {
    update('homeworks', (arr) => arr.map((h) => {
      if (h.id !== hw.id) return h;
      const tasks = h.tasks.map((t, i) => (i === idx ? { ...t, ...patch } : t));
      return { ...h, tasks };
    }));
  }

  function submit(idx, overrideVal) {
    const t = hw.tasks[idx];
    const val = overrideVal !== undefined ? overrideVal : (t.answer ?? '');
    const res = checkAnswer(t.item, val);
    updateTask(idx, { answer: val, checked: res });
    update('progress', (p) => {
      p[hw.subj] ||= {}; p[hw.subj].tasks ||= {};
      const st = (p[hw.subj].tasks[t.n] ||= { tries: 0, correct: 0 });
      st.tries++; if (res.correct) st.correct++;
    });
    if (!res.correct) setShown((s) => ({ ...s, [t.uid]: true }));
    return res;
  }

  const ok = hw.tasks.filter((t) => t.checked?.correct).length;

  return html`
    <div>
      <div class="between" style="margin-bottom:14px">
        <button class="btn btn-sm" onClick=${onBack}>← Все ДЗ</button>
        <div class="row">
          <strong>${hw.title}</strong>
          <span class=${'badge ' + (ok === hw.tasks.length ? 'ok' : 'accent')}>Выполнено: ${ok} / ${hw.tasks.length}</span>
        </div>
      </div>

      ${hw.tasks.map((t, idx) => {
        const cls = t.checked ? (t.checked.correct ? 'correct' : 'wrong') : '';
        return html`
          <div class=${'task-box ' + cls} key=${t.uid}>
            <div class="between" style="margin-bottom:8px">
              <div class="row">
                <span class="badge accent mono">№${t.n}</span>
                <strong>Задача ${idx + 1} из ${hw.tasks.length}</strong>
                ${t.checked && html`<span class=${'badge ' + (t.checked.correct ? 'ok' : 'err')}>${t.checked.correct ? 'Верно' : 'Ошибка'}</span>`}
              </div>
              <div class="row">
                ${hw.subj === 'info' && onOpenInIde && html`
                  <button class="btn btn-sm btn-primary" onClick=${() => onOpenInIde({
                    ...t.item,
                    taskLabel: `ДЗ · №${t.n}`,
                    onCheck: (val) => submit(idx, val),
                    currentAnswer: t.answer,
                  })}>Открыть в среде (IDE / Таблицы)</button>
                `}
                <button class="btn btn-sm btn-ghost" onClick=${() => onAskCurator(`Помоги разобраться с задачей №${t.n} из ДЗ:\n\n${t.item.q}`)}>
                  Спросить куратора
                </button>
              </div>
            </div>

            ${t.ctx?.context && html`<details style="margin-bottom:10px"><summary class="small" style="cursor:pointer;color:var(--accent)">Показать текст к заданию</summary><div class="reading-text" style="margin-top:8px"><${Md} src=${t.ctx.context} /></div></details>`}
            <${Md} src=${t.item.q} />

            <div class="answer-bar">
              <input class="input" placeholder=${t.item.scoring === 'pairs' ? 'Два числа через пробел' : 'Твой ответ'}
                value=${t.answer || ''}
                onInput=${(e) => updateTask(idx, { answer: e.target.value })}
                onKeyDown=${(e) => { if (e.key === 'Enter') submit(idx); }} />
              <button class="btn btn-primary btn-sm" onClick=${() => submit(idx)}>Проверить</button>
              <button class="btn btn-sm btn-ghost" onClick=${() => setShown((s) => ({ ...s, [t.uid]: !s[t.uid] }))}>
                ${shown[t.uid] ? 'Скрыть разбор' : 'Показать разбор'}
              </button>
            </div>

            ${shown[t.uid] && html`
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
                <div class="small" style="margin-bottom:6px"><strong>Верный ответ:</strong> <code class="mono">${Array.isArray(t.item.answer) ? t.item.answer.join(' ') : t.item.answer}</code></div>
                ${t.item.solution && html`<${Md} src=${t.item.solution} />`}
              </div>
            `}
          </div>
        `;
      })}
    </div>
  `;
}

function NumberTrainer({ subj, content, taskNum, onBack, onSelectNum, onOpenInIde, onAskCurator }) {
  const pool = getTaskPool(content, taskNum);
  const [step, setStep] = useState(0);
  const [val, setVal] = useState('');
  const [res, setRes] = useState(null);
  const [showSol, setShowSol] = useState(false);

  const entry = pool.length ? pool[step % pool.length] : null;
  const item = entry ? materialize(entry.item, `tr-${taskNum}-${step}`) : null;
  const meta = content.exam.tasks.find((t) => t.n === taskNum);

  function submit(overrideVal) {
    if (!item) return null;
    const v = overrideVal !== undefined ? overrideVal : val;
    if (overrideVal !== undefined) setVal(overrideVal);
    const r = checkAnswer(item, v);
    setRes(r);
    if (!r.correct) setShowSol(true);
    update('progress', (p) => {
      p[subj] ||= {}; p[subj].tasks ||= {};
      const st = (p[subj].tasks[taskNum] ||= { tries: 0, correct: 0 });
      st.tries++; if (r.correct) st.correct++;
    });
    return r;
  }

  function nextTask() {
    setStep((s) => s + 1); setVal(''); setRes(null); setShowSol(false);
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:14px">
        <button class="btn btn-sm" onClick=${onBack}>← Все номера</button>
        <div class="row">
          <span class="badge accent">Тренажёр · №${taskNum} (${meta?.title || ''})</span>
          <button class="btn btn-sm btn-primary" onClick=${nextTask}>Следующая задача →</button>
        </div>
      </div>

      ${entry?.ctx?.context && html`<div class="reading-text"><${Md} src=${entry.ctx.context} /></div>`}

      ${!item ? html`<div class="card muted">Нет задач для этого номера.</div>` : html`
        <div class=${'card task-box ' + (res ? (res.correct ? 'correct' : 'wrong') : '')}>
          <div class="between" style="margin-bottom:10px">
            <strong>Задача #${step + 1}</strong>
            <div class="row">
              ${res && html`<span class=${'badge ' + (res.correct ? 'ok' : 'err')}>${res.correct ? 'Верно!' : 'Есть ошибка'}</span>`}
              ${subj === 'info' && onOpenInIde && html`
                <button class="btn btn-sm btn-primary" onClick=${() => onOpenInIde({
                  ...item,
                  taskLabel: `Тренажёр · №${taskNum}`,
                  onCheck: (v) => submit(v),
                  currentAnswer: val,
                })}>Открыть в среде (IDE / Таблицы)</button>
              `}
              <button class="btn btn-sm btn-ghost" onClick=${() => onAskCurator(`Помоги решить задание №${taskNum}:\n\n${item.q}`)}>Спросить куратора</button>
            </div>
          </div>

          <${Md} src=${item.q} />

          <div class="answer-bar">
            <input class="input" placeholder=${item.scoring === 'pairs' ? 'Два числа через пробел' : 'Твой ответ'}
              value=${val} onInput=${(e) => setVal(e.target.value)}
              onKeyDown=${(e) => { if (e.key === 'Enter') submit(); }} />
            <button class="btn btn-primary btn-sm" onClick=${() => submit()}>Проверить</button>
            <button class="btn btn-sm btn-ghost" onClick=${() => setShowSol((s) => !s)}>
              ${showSol ? 'Скрыть разбор' : 'Показать разбор'}
            </button>
          </div>

          ${showSol && html`
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
              <div class="small" style="margin-bottom:6px"><strong>Верный ответ:</strong> <code class="mono">${Array.isArray(item.answer) ? item.answer.join(' ') : item.answer}</code></div>
              ${item.solution && html`<${Md} src=${item.solution} />`}
            </div>
          `}
        </div>
      `}
    </div>
  `;
}
