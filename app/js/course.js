// Обычный курс (от лёгкого к сложному) + Экспресс-курс повторения.
import { html, useState, Md, plural } from './lib.js';
import { useStore, recordAttempt, markLesson, update } from './store.js';
import { checkAnswer, materialize } from './check.js';

const LEVEL_NAMES = { 1: 'База', 2: 'Уверенный старт', 3: 'Основной уровень', 4: 'Повышенный', 5: 'Высокий (2 часть)' };

export function CourseView({ subj, content, lessonId, onLessonChange, onAskCurator, onOpenInIde }) {
  const state = useStore();
  const [localLessonId, setLocalLessonId] = useState(null);
  const curLessonId = onLessonChange ? lessonId : localLessonId;
  const setLessonId = onLessonChange || setLocalLessonId;
  const lessonsMap = new Map();
  const flatLessons = [];
  for (const m of content.course || []) {
    for (const l of m.lessons || []) {
      lessonsMap.set(l.id, { lesson: l, module: m });
      flatLessons.push(l);
    }
  }
  const prog = state.progress?.[subj]?.lessons || {};
  const patches = (state.updates?.items || []).filter((u) => u.subject === subj && u.patchNote);

  if (curLessonId && lessonsMap.has(curLessonId)) {
    const { lesson, module: mod } = lessonsMap.get(curLessonId);
    const idx = flatLessons.findIndex((x) => x.id === curLessonId);
    return html`<${LessonView}
      subj=${subj} lesson=${lesson} mod=${mod}
      prev=${flatLessons[idx - 1]} next=${flatLessons[idx + 1]}
      patches=${patches.filter((p) => (p.tasks || []).some((t) => (lesson.tasks || []).includes(t)))}
      onBack=${() => setLessonId(null)}
      onSelect=${(id) => setLessonId(id)}
      onAskCurator=${onAskCurator}
      onOpenInIde=${onOpenInIde}
    />`;
  }

  const total = flatLessons.length;
  const done = flatLessons.filter((l) => prog[l.id]?.completed).length;

  return html`
    <div>
      <div class="between" style="margin-bottom:16px">
        <div>
          <h1>Курс: ${content.title}</h1>
          <div class="muted">От самого лёгкого к самому сложному. Сначала понимание, потом рабочий алгоритм и практика.</div>
        </div>
        <div style="min-width:200px">
          <div class="between small" style="margin-bottom:4px">
            <span>Пройдено уроков</span><strong>${done} / ${total}</strong>
          </div>
          <div class="progress-bar"><div class="progress-fill" style=${`width:${total ? Math.round((done / total) * 100) : 0}%`}></div></div>
        </div>
      </div>

      ${(content.course || []).map((mod, mi) => {
        const mDone = (mod.lessons || []).filter((l) => prog[l.id]?.completed).length;
        return html`
          <div class="module-card" key=${mod.id}>
            <div class="module-head">
              <div>
                <div class="row" style="gap:8px;margin-bottom:2px">
                  <span class="badge accent">Модуль ${mi + 1} · ${LEVEL_NAMES[mod.level] || `Уровень ${mod.level}`}</span>
                  <span class="small muted">${mDone} из ${(mod.lessons || []).length}</span>
                </div>
                <h3 style="margin:4px 0 2px">${mod.title}</h3>
                ${mod.description && html`<div class="small muted">${mod.description}</div>`}
              </div>
            </div>
            <div>
              ${(mod.lessons || []).map((l) => {
                const lp = prog[l.id];
                const solved = Object.values(lp?.practice || {}).filter((x) => x.correct).length;
                const pCount = (l.practice || []).length;
                const dotCls = lp?.completed ? 'done' : lp ? 'started' : '';
                return html`
                  <div class="lesson-row" key=${l.id} onClick=${() => { markLesson(subj, l.id, { opened: Date.now() }); setLessonId(l.id); }}>
                    <div class="row" style="gap:12px">
                      <span class=${'lesson-dot ' + dotCls}></span>
                      <div>
                        <div style="font-weight:500">${l.title}</div>
                        <div class="small muted">
                          ${l.tasks?.length ? `Задания №${l.tasks.join(', ')} · ` : ''}
                          ~${l.minutes || 15} мин${pCount ? ` · практика ${solved}/${pCount}` : ''}
                        </div>
                      </div>
                    </div>
                    <span class="small muted">${lp?.completed ? 'Пройдено' : 'Открыть →'}</span>
                  </div>
                `;
              })}
            </div>
          </div>
        `;
      })}
    </div>
  `;
}

function LessonView({ subj, lesson, mod, prev, next, patches, onBack, onSelect, onAskCurator, onOpenInIde }) {
  const state = useStore();
  const lp = state.progress?.[subj]?.lessons?.[lesson.id] || { practice: {} };
  const [seed, setSeed] = useState(0);
  const [inputs, setInputs] = useState({});
  const [shownSol, setShownSol] = useState({});

  const items = (lesson.practice || []).map((it) => materialize(it, seed));

  function submit(item, overrideVal) {
    const val = overrideVal !== undefined ? overrideVal : (inputs[item.id] ?? '');
    if (overrideVal !== undefined) setInputs((s) => ({ ...s, [item.id]: overrideVal }));
    const res = checkAnswer(item, val);
    recordAttempt(subj, lesson.id, item.baseId || item.id, lesson.tasks, val, res);
    if (!res.correct) setShownSol((s) => ({ ...s, [item.id]: true }));
    return res;
  }

  function toggleDone() {
    markLesson(subj, lesson.id, { completed: !lp.completed, completedAt: Date.now() });
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:14px">
        <button class="btn btn-sm" onClick=${onBack}>← Все модули</button>
        <div class="row">
          ${items.length > 0 && html`
            <button class="btn btn-sm" onClick=${() => document.getElementById('lesson-practice')?.scrollIntoView({ behavior: 'smooth' })}>
              К практике (${items.length}) ↓
            </button>
          `}
          <button class="btn btn-sm" onClick=${() => onAskCurator(`Я сейчас прохожу урок «${lesson.title}» (${mod.title}). Объясни подробнее:`)}>
            Спросить куратора
          </button>
          <button class=${'btn btn-sm ' + (lp.completed ? '' : 'btn-primary')} onClick=${toggleDone}>
            ${lp.completed ? 'Пройдено ✓' : 'Отметить пройденным'}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="row" style="margin-bottom:6px">
          <span class="badge accent">${mod.title}</span>
          ${lesson.tasks?.length > 0 && html`<span class="badge">ЕГЭ №${lesson.tasks.join(', ')}</span>`}
          <span class="small muted">~${lesson.minutes || 15} мин</span>
        </div>
        <h1>${lesson.title}</h1>

        ${patches.length > 0 && html`
          <div class="notice warn" style="margin-top:12px">
            <strong>Актуальная поправка ФИПИ по этой теме:</strong>
            ${patches.map((p) => html`<div style="margin-top:6px"><${Md} src=${p.patchNote} /></div>`)}
          </div>
        `}

        <div style="margin-top:16px"><${Md} src=${lesson.theory} /></div>
      </div>

      ${lesson.pitfalls?.length > 0 && html`
        <div class="card">
          <h3>Типичные ловушки</h3>
          ${lesson.pitfalls.map((p, i) => html`<div class="pitfall" key=${i}><${Md} src=${p} /></div>`)}
        </div>
      `}

      ${lesson.examples?.length > 0 && html`
        <div class="card">
          <h3>Разобранные примеры</h3>
          ${lesson.examples.map((ex, i) => html`
            <div class="example-box" key=${i}>
              <div style="font-weight:600;margin-bottom:6px">${ex.title || `Пример ${i + 1}`}</div>
              <${Md} src=${ex.problem} />
              <details style="margin-top:10px" open=${i === 0}>
                <summary style="cursor:pointer;font-weight:500;color:var(--accent)">Разбор и решение</summary>
                <div style="margin-top:10px"><${Md} src=${ex.solution} /></div>
              </details>
            </div>
          `)}
        </div>
      `}

      ${items.length > 0 && html`
        <div class="card" id="lesson-practice">
          <div class="between" style="margin-bottom:12px">
            <h3 style="margin:0">Практика (${items.length} ${plural(items.length, 'задача', 'задачи', 'задач')})</h3>
            ${(lesson.practice || []).some((x) => typeof x.gen === 'function') && html`
              <button class="btn btn-sm" onClick=${() => { setSeed((s) => s + 1); setInputs({}); setShownSol({}); }}>
                Новые числа
              </button>
            `}
          </div>

          ${items.map((item, idx) => {
            const key = item.baseId || item.id;
            const prevRec = lp.practice?.[key];
            const isFull = Boolean(item.criteria || item.problem);
            const cls = prevRec ? (prevRec.correct ? 'correct' : 'wrong') : '';
            return html`
              <div class=${'task-box ' + cls} key=${item.id}>
                <div class="between" style="margin-bottom:8px">
                  <strong>Задача ${idx + 1}${item.max > 1 ? ` (до ${item.max} б.)` : ''}</strong>
                  <div class="row">
                    ${prevRec && html`<span class=${'badge ' + (prevRec.correct ? 'ok' : 'err')}>${prevRec.correct ? 'Верно' : 'Есть ошибка'}</span>`}
                    ${subj === 'info' && onOpenInIde && html`
                      <button class="btn btn-sm btn-primary" onClick=${() => onOpenInIde({
                        ...item,
                        taskLabel: `${lesson.title} · Задача ${idx + 1}`,
                        currentAnswer: inputs[item.id] ?? prevRec?.answer ?? '',
                        onCheck: (val) => submit(item, val),
                      })}>Открыть в среде (IDE / Таблицы)</button>
                    `}
                    <button class="btn btn-sm btn-ghost" onClick=${() => onAskCurator(`Помоги разобраться с задачей из урока «${lesson.title}»:\n\n${item.q}`)}>
                      Непонятно?
                    </button>
                  </div>
                </div>
                <${Md} src=${item.q} />
                ${!isFull && html`
                  <div class="answer-bar">
                    <input class="input" placeholder=${item.scoring === 'pairs' ? 'Два числа через пробел' : 'Твой ответ'}
                      value=${inputs[item.id] ?? prevRec?.answer ?? ''}
                      onInput=${(e) => setInputs((s) => ({ ...s, [item.id]: e.target.value }))}
                      onKeyDown=${(e) => { if (e.key === 'Enter') submit(item); }} />
                    <button class="btn btn-primary btn-sm" onClick=${() => submit(item)}>Проверить</button>
                    <button class="btn btn-sm btn-ghost" onClick=${() => setShownSol((s) => ({ ...s, [item.id]: !s[item.id] }))}>
                      ${shownSol[item.id] ? 'Скрыть разбор' : 'Показать разбор'}
                    </button>
                  </div>
                `}
                ${(isFull || shownSol[item.id]) && html`
                  <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
                    ${item.answer && html`<div class="small" style="margin-bottom:6px"><strong>Ответ:</strong> <code class="mono">${Array.isArray(item.answer) ? item.answer.join(' ') : item.answer}</code></div>`}
                    ${item.solution && html`<${Md} src=${item.solution} />`}
                    ${item.criteria && html`<div style="margin-top:8px"><strong class="small">Критерии ФИПИ:</strong><${Md} src=${item.criteria} /></div>`}
                  </div>
                `}
              </div>
            `;
          })}
        </div>
      `}

      <div class="between" style="margin-top:18px">
        <div>${prev && html`<button class="btn" onClick=${() => { onSelect(prev.id); window.scrollTo(0, 0); }}>← ${prev.title}</button>`}</div>
        <div>${next && html`<button class="btn btn-primary" onClick=${() => { onSelect(next.id); window.scrollTo(0, 0); }}>${next.title} →</button>`}</div>
      </div>
    </div>
  `;
}

export function ExpressView({ subj, content, onAskCurator }) {
  const state = useStore();
  const known = state.progress?.[subj]?.express || {};
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const cards = (content.express || []).filter((c) => {
    if (filter === 'todo' && known[c.id]) return false;
    if (filter === 'known' && !known[c.id]) return false;
    if (q && !(c.title + ' ' + c.md).toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const total = (content.express || []).length;
  const knownCount = Object.values(known).filter(Boolean).length;

  function toggle(id) {
    update('progress', (p) => {
      p[subj] ||= {}; p[subj].express ||= {};
      p[subj].express[id] = !p[subj].express[id];
    });
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:16px">
        <div>
          <h1>Экспресс-повторение · ${content.title}</h1>
          <div class="muted">Сжатая выжимка всех заданий — чтобы быстро освежить всё перед пробником или экзаменом.</div>
        </div>
        <div class="badge ok">Уверенно знаю: ${knownCount} / ${total}</div>
      </div>

      <div class="row" style="margin-bottom:16px">
        <input class="input" style="max-width:280px" placeholder="Поиск по теме или номеру…" value=${q} onInput=${(e) => setQ(e.target.value)} />
        <button class=${'btn btn-sm ' + (filter === 'all' ? 'btn-primary' : '')} onClick=${() => setFilter('all')}>Все (${total})</button>
        <button class=${'btn btn-sm ' + (filter === 'todo' ? 'btn-primary' : '')} onClick=${() => setFilter('todo')}>Повторить (${total - knownCount})</button>
        <button class=${'btn btn-sm ' + (filter === 'known' ? 'btn-primary' : '')} onClick=${() => setFilter('known')}>Знаю (${knownCount})</button>
      </div>

      <div class="express-grid">
        ${cards.map((c) => html`
          <div class=${'express-card ' + (known[c.id] ? 'known' : '')} key=${c.id}>
            <div class="between" style="margin-bottom:8px">
              <h3 style="margin:0;font-size:16px">${c.title}</h3>
              <button class=${'btn btn-sm ' + (known[c.id] ? '' : 'btn-ghost')} onClick=${() => toggle(c.id)}>
                ${known[c.id] ? 'Знаю ✓' : 'Отметить'}
              </button>
            </div>
            <div style="flex:1"><${Md} src=${c.md} /></div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
              <button class="btn btn-sm btn-ghost" onClick=${() => onAskCurator(`Объясни подробнее тему из экспресс-курса «${c.title}» и дай 2 тренировочных примера.`)}>
                Разобрать с куратором →
              </button>
            </div>
          </div>
        `)}
      </div>
    </div>
  `;
}
