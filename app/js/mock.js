// Пробник в регламенте ЕГЭ: точный таймер, часть 1 (автопроверка + шкала), часть 2 (фото бланков / код / сочинение).
import { html, useState, useEffect, Md, fmtTime, compressImage } from './lib.js';
import { useStore, update, uid } from './store.js';
import { checkAnswer, materialize, makeRng, toTestScore } from './check.js';
import { gradeMathTask, gradeEssay, gradeInfoCode } from './ai.js';
import { openPrintableBlank } from './blanks.js';
import { EssayEditor, EssayGradeCard, countWords } from './essay.js';

function assembleVariant(content, seed) {
  const rnd = makeRng(seed);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const items = {};
  const contexts = {};

  // Сначала подбираем группы (для русского: тексты 1–3 и 22–27)
  const g13 = (content.groups || []).filter((g) => g.tasks?.includes(1));
  const g22 = (content.groups || []).filter((g) => g.tasks?.includes(27) || g.tasks?.includes(22));
  for (const pool of [g13, g22]) {
    if (!pool.length) continue;
    const g = pick(pool);
    for (const [n, it] of Object.entries(g.items || {})) {
      items[n] = materialize(it, seed);
      contexts[n] = { context: g.context, author: g.author };
    }
  }
  for (const t of content.exam.tasks) {
    if (items[t.n]) continue;
    const pool = content.bank?.[t.n] || [];
    if (pool.length) items[t.n] = materialize(pick(pool), seed);
  }
  return { items, contexts };
}

export function MockView({ subj, content, onOpenInIde, onAskCurator }) {
  const state = useStore();
  const mocks = (state.mocks || []).filter((m) => m.subj === subj);
  const activeMock = mocks.find((m) => m.status === 'active');
  const [viewingId, setViewingId] = useState(null);

  if (activeMock) {
    return html`<${ActiveMock} mock=${activeMock} content=${content} onOpenInIde=${onOpenInIde} onAskCurator=${onAskCurator} />`;
  }
  if (viewingId) {
    const m = mocks.find((x) => x.id === viewingId);
    if (m) return html`<${MockReport} mock=${m} content=${content} onBack=${() => setViewingId(null)} onAskCurator=${onAskCurator} />`;
  }

  function startMock() {
    const seed = Date.now().toString(36);
    const mock = {
      id: uid(),
      subj,
      seed,
      startedAt: Date.now(),
      remainingSec: content.exam.durationMin * 60,
      status: 'active',
      answers: {},       // { [n]: string }
      part2Images: {},   // { [n]: [{mime, data, preview}] }
      part2Code: {},     // { [n]: { lang, code } }
      part2Grades: {},   // { [n]: { score, max, feedback, criteria? } }
      essayMode: 'type',
    };
    update('mocks', (arr) => [mock, ...(arr || [])]);
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:16px">
        <div>
          <h1>Пробник · ${content.title}</h1>
          <div class="muted">Полный вариант по регламенту ФИПИ: ${content.exam.durationMin} минут, ${content.exam.tasks.length} заданий, до ${content.exam.maxPrimary} первичных баллов.</div>
        </div>
        <div class="row">
          ${(subj === 'math' || subj === 'rus') && html`
            <button class="btn" onClick=${() => openPrintableBlank(subj)}>Распечатать бланк №2</button>
          `}
          <button class="btn btn-primary" onClick=${startMock}>Начать новый пробник</button>
        </div>
      </div>

      <div class="card">
        <h3>Регламент экзамена</h3>
        <${Md} src=${content.exam.rules} />
      </div>

      <div class="card">
        <h3>История пробников (${mocks.length})</h3>
        ${mocks.length === 0 ? html`<div class="muted small">Ты ещё не проходил пробники по этому предмету.</div>` : html`
          <table class="md">
            <thead><tr><th>Дата</th><th>Первичный</th><th>Тестовый</th><th>Статус</th><th></th></tr></thead>
            <tbody>
              ${mocks.map((m) => html`
                <tr key=${m.id}>
                  <td>${new Date(m.startedAt).toLocaleString('ru-RU')}</td>
                  <td class="mono">${m.primary ?? '—'} / ${content.exam.maxPrimary}</td>
                  <td class="mono"><strong>${m.testScore ?? '—'}</strong></td>
                  <td>${m.status === 'finished' ? 'Завершён' : 'В процессе'}</td>
                  <td><button class="btn btn-sm" onClick=${() => setViewingId(m.id)}>Открыть разбор</button></td>
                </tr>
              `)}
            </tbody>
          </table>
        `}
      </div>
    </div>
  `;
}

function ActiveMock({ mock, content, onOpenInIde }) {
  const variant = assembleVariant(content, mock.seed);
  const [curN, setCurN] = useState(content.exam.tasks[0]?.n || 1);
  const [paused, setPaused] = useState(false);
  const [sec, setSec] = useState(mock.remainingSec ?? content.exam.durationMin * 60);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setSec((s) => {
        const next = Math.max(0, s - 1);
        if (next % 15 === 0) patchMock({ remainingSec: next });
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [paused, mock.id]);

  function patchMock(patch) {
    update('mocks', (arr) => arr.map((m) => (m.id === mock.id ? { ...m, ...patch } : m)));
  }

  function setAns(n, val) {
    patchMock({ answers: { ...(mock.answers || {}), [n]: val } });
  }

  function setImages(n, imgs) {
    patchMock({ part2Images: { ...(mock.part2Images || {}), [n]: imgs } });
  }

  function finish() {
    if (!confirm('Завершить пробник и перейти к проверке? Первую часть проверим сразу, вторую можно будет проверить ИИ-экспертом.')) return;
    let p1 = 0;
    const part1Results = {};
    for (const t of content.exam.tasks) {
      if (t.type !== 'short') continue;
      const it = variant.items[t.n];
      if (!it) continue;
      const r = checkAnswer({ ...it, max: t.max }, mock.answers?.[t.n] ?? '');
      part1Results[t.n] = r;
      p1 += r.score;
    }
    const testScore = toTestScore(content.exam.scale, p1);
    patchMock({ status: 'finished', finishedAt: Date.now(), remainingSec: sec, part1Results, primary: p1, testScore });
  }

  const taskMeta = content.exam.tasks.find((t) => t.n === curN) || content.exam.tasks[0];
  const item = variant.items[curN];
  const ctx = variant.contexts[curN];

  return html`
    <div>
      <div class="mock-bar">
        <div class="row">
          <strong>Пробник · ${content.title}</strong>
          <span class=${'timer ' + (sec < 600 ? 'low' : '')}>${fmtTime(sec)}</span>
          <button class="btn btn-sm" onClick=${() => setPaused((p) => !p)}>${paused ? 'Продолжить' : 'Пауза'}</button>
        </div>
        <div class="row">
          ${(mock.subj === 'math' || mock.subj === 'rus') && html`
            <button class="btn btn-sm" onClick=${() => openPrintableBlank(mock.subj, `Вариант ${mock.seed}`)}>Бланк №2</button>
          `}
          <button class="btn btn-primary btn-sm" onClick=${finish}>Завершить и проверить</button>
        </div>
      </div>

      <div class="q-strip">
        ${content.exam.tasks.map((t) => {
          const filled = Boolean((mock.answers?.[t.n] || '').trim() || mock.part2Images?.[t.n]?.length);
          const cls = ['q-pill', t.n === curN ? 'active' : filled ? 'filled' : '', t.part === 2 ? 'part2' : ''].join(' ');
          return html`<button key=${t.n} class=${cls} onClick=${() => setCurN(t.n)}>${t.n}</button>`;
        })}
      </div>

      ${ctx?.context && html`
        <div class="reading-text">
          <div class="small muted" style="margin-bottom:6px;font-family:var(--font-ui)">Текст к заданиям (${ctx.author || 'вариант ЕГЭ'})</div>
          <${Md} src=${ctx.context} />
        </div>
      `}

      <div class="card">
        <div class="between" style="margin-bottom:10px">
          <div>
            <span class="badge accent">Задание №${taskMeta.n}</span>
            <span class="small muted" style="margin-left:8px">${taskMeta.title} · до ${taskMeta.max} б.</span>
          </div>
          ${mock.subj === 'info' && item && html`
            <button class="btn btn-sm btn-primary" onClick=${() => onOpenInIde({
              ...item,
              isMock: true,
              taskLabel: `Пробник · №${curN}`,
              currentAnswer: mock.answers?.[curN] || '',
              onSaveMock: (val) => setAns(curN, val),
            })}>Открыть в среде (IDE / Таблицы)</button>
          `}
        </div>

        ${!item ? html`<div class="muted">Задание не найдено в банке.</div>` : html`
          ${taskMeta.type === 'essay' ? html`
            <div class="notice warn"><strong>Проблема:</strong> ${item.problem}</div>
            <${EssayEditor}
              value=${mock.answers?.[curN] || ''}
              onChange=${(v) => setAns(curN, v)}
              images=${mock.part2Images?.[curN] || []}
              onImages=${(imgs) => setImages(curN, imgs)}
              mode=${mock.essayMode || 'type'}
              onMode=${(m) => patchMock({ essayMode: m })}
            />
          ` : html`
            <${Md} src=${item.q} />
            ${taskMeta.type === 'short' ? html`
              <div class="answer-bar">
                <input class="input" placeholder=${item.scoring === 'pairs' ? 'Два числа через пробел' : 'Введи ответ'}
                  value=${mock.answers?.[curN] || ''} onInput=${(e) => setAns(curN, e.target.value)} />
              </div>
              ${mock.subj === 'info' && html`
                <details style="margin-top:12px">
                  <summary class="small muted" style="cursor:pointer">Прикрепить код решения (необязательно — для разбора после пробника)</summary>
                  <textarea class="textarea mono" rows="6" style="margin-top:8px" spellcheck="false"
                    placeholder="Вставь сюда код Python/C++, если хочешь получить анализ после завершения пробника…"
                    value=${mock.part2Code?.[curN]?.code || ''}
                    onInput=${(e) => patchMock({ part2Code: { ...(mock.part2Code || {}), [curN]: { lang: 'python', code: e.target.value } } })} />
                </details>
              `}
            ` : html`
              <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
                <p class="small muted">Запиши развёрнутое решение на распечатанном бланке №2, сфотографируй и загрузи сюда (либо запиши кратко текстом).</p>
                <div class="row" style="margin-bottom:10px">
                  <label class="btn btn-primary btn-sm" style="cursor:pointer">
                    Загрузить фото бланка
                    <input type="file" accept="image/*" multiple style="display:none" onChange=${async (e) => {
                      const added = [];
                      for (const f of Array.from(e.target.files || []).slice(0, 4)) added.push(await compressImage(f));
                      setImages(curN, [...(mock.part2Images?.[curN] || []), ...added]);
                      e.target.value = '';
                    }} />
                  </label>
                  <button class="btn btn-sm" onClick=${() => openPrintableBlank('math')}>Распечатать бланк</button>
                </div>
                ${(mock.part2Images?.[curN] || []).length > 0 && html`
                  <div class="msg-imgs" style="margin-bottom:10px">
                    ${mock.part2Images[curN].map((im, i) => html`
                      <div style="position:relative" key=${i}>
                        <img src=${im.preview} />
                        <button class="btn btn-sm" style="position:absolute;top:4px;right:4px;padding:1px 6px"
                          onClick=${() => setImages(curN, mock.part2Images[curN].filter((_, j) => j !== i))}>×</button>
                      </div>
                    `)}
                  </div>
                `}
                <textarea class="textarea" rows="3" placeholder="Или запиши ход решения текстом / ответ для себя…"
                  value=${mock.answers?.[curN] || ''} onInput=${(e) => setAns(curN, e.target.value)} />
              </div>
            `}
          `}
        `}

        <div class="between" style="margin-top:18px;padding-top:12px;border-top:1px solid var(--border)">
          <button class="btn btn-sm" disabled=${curN <= content.exam.tasks[0].n} onClick=${() => setCurN(curN - 1)}>← Предыдущее</button>
          <button class="btn btn-sm btn-primary" disabled=${curN >= content.exam.tasks[content.exam.tasks.length - 1].n} onClick=${() => setCurN(curN + 1)}>Следующее →</button>
        </div>
      </div>
    </div>
  `;
}

function MockReport({ mock, content, onBack, onAskCurator }) {
  const variant = assembleVariant(content, mock.seed);
  const [busyN, setBusyN] = useState(null);
  const [err, setErr] = useState('');

  function saveGrade(n, grade) {
    update('mocks', (arr) => arr.map((m) => {
      if (m.id !== mock.id) return m;
      const grades = { ...(m.part2Grades || {}), [n]: grade };
      let total = 0;
      for (const t of content.exam.tasks) {
        if (t.type === 'short') total += m.part1Results?.[t.n]?.score || 0;
        else total += grades[t.n]?.score || 0;
      }
      return { ...m, part2Grades: grades, primary: total, testScore: toTestScore(content.exam.scale, total) };
    }));
  }

  async function gradePart2(t) {
    const it = variant.items[t.n];
    setBusyN(t.n); setErr('');
    try {
      let res;
      if (t.type === 'essay') {
        const text = mock.answers?.[t.n] || '';
        const imgs = (mock.part2Images?.[t.n] || []).map(({ mime, data }) => ({ mime, data }));
        res = await gradeEssay({
          sourceText: variant.contexts[t.n]?.context || '',
          author: variant.contexts[t.n]?.author || '',
          task27: it,
          essayText: text,
          images: imgs,
          wordCount: text ? countWords(text) : 0,
        });
      } else {
        const imgs = (mock.part2Images?.[t.n] || []).map(({ mime, data }) => ({ mime, data }));
        res = await gradeMathTask({ taskNum: t.n, item: { ...it, max: t.max }, images: imgs, textSolution: mock.answers?.[t.n] || '' });
      }
      saveGrade(t.n, res);
    } catch (e) { setErr(e.message); }
    finally { setBusyN(null); }
  }

  async function reviewInfoCode(t) {
    const it = variant.items[t.n];
    const c = mock.part2Code?.[t.n];
    if (!c?.code) return;
    setBusyN(t.n); setErr('');
    try {
      const res = await gradeInfoCode({ taskNum: t.n, item: it, code: c.code, lang: c.lang || 'python', studentAnswer: mock.answers?.[t.n] });
      saveGrade(t.n, { score: mock.part1Results?.[t.n]?.score || 0, max: t.max, feedback: res.text });
    } catch (e) { setErr(e.message); }
    finally { setBusyN(null); }
  }

  const part2Tasks = content.exam.tasks.filter((t) => t.type !== 'short');

  return html`
    <div>
      <div class="between" style="margin-bottom:14px">
        <button class="btn btn-sm" onClick=${onBack}>← К списку пробников</button>
        <div class="row">
          <span class="badge accent" style="font-size:15px;padding:5px 12px">Тестовый балл: ${mock.testScore ?? 0}</span>
          <span class="badge">Первичный: ${mock.primary ?? 0} / ${content.exam.maxPrimary}</span>
        </div>
      </div>

      ${err && html`<div class="notice err">${err}</div>`}

      <div class="card">
        <h3>Первая часть (автопроверка)</h3>
        <table class="md">
          <thead><tr><th>№</th><th>Тема</th><th>Твой ответ</th><th>Верный</th><th>Балл</th><th></th></tr></thead>
          <tbody>
            ${content.exam.tasks.filter((t) => t.type === 'short').map((t) => {
              const it = variant.items[t.n];
              const r = mock.part1Results?.[t.n] || { score: 0, max: t.max, correct: false };
              const want = it ? (Array.isArray(it.answer) ? it.answer.join(' ') : it.answer) : '—';
              return html`
                <tr key=${t.n}>
                  <td class="mono"><strong>${t.n}</strong></td>
                  <td>${t.title}</td>
                  <td class="mono">${mock.answers?.[t.n] || '—'}</td>
                  <td class="mono">${want}</td>
                  <td><span class=${'badge ' + (r.correct ? 'ok' : r.score > 0 ? 'warn' : 'err')}>${r.score}/${r.max}</span></td>
                  <td>
                    ${it?.solution && html`
                      <details><summary class="small" style="cursor:pointer;color:var(--accent)">Разбор</summary>
                        <div style="margin-top:6px"><${Md} src=${it.solution} /></div>
                      </details>
                    `}
                    ${mock.subj === 'info' && mock.part2Code?.[t.n]?.code && html`
                      <button class="btn btn-sm btn-ghost" disabled=${busyN === t.n} onClick=${() => reviewInfoCode(t)}>
                        ${busyN === t.n ? 'Разбираю код…' : 'Анализ кода'}
                      </button>
                    `}
                  </td>
                </tr>
              `;
            })}
          </tbody>
        </table>
      </div>

      ${part2Tasks.length > 0 && html`
        <div class="card">
          <h3>Вторая часть (проверка по критериям ФИПИ)</h3>
          ${part2Tasks.map((t) => {
            const it = variant.items[t.n];
            const g = mock.part2Grades?.[t.n];
            const hasSubmission = Boolean((mock.answers?.[t.n] || '').trim() || mock.part2Images?.[t.n]?.length);
            return html`
              <div class="task-box" key=${t.n}>
                <div class="between" style="margin-bottom:8px">
                  <strong>№${t.n} · ${t.title} (до ${t.max} б.)</strong>
                  <div class="row">
                    ${g && html`<span class="badge accent">${g.score} / ${t.max} б.</span>`}
                    <button class="btn btn-primary btn-sm" disabled=${busyN === t.n || !hasSubmission} onClick=${() => gradePart2(t)}>
                      ${busyN === t.n ? 'Проверяю…' : g ? 'Перепроверить ИИ' : 'Проверить ИИ-экспертом'}
                    </button>
                    <select class="select" style="width:auto;padding:4px 8px;font-size:13px"
                      value=${g?.score ?? ''}
                      onChange=${(e) => saveGrade(t.n, { ...(g || {}), score: Number(e.target.value), max: t.max, feedback: g?.feedback || 'Самооценка по эталонному решению.' })}>
                      <option value="">Самооценка…</option>
                      ${Array.from({ length: t.max + 1 }, (_, k) => html`<option value=${k}>${k} из ${t.max}</option>`)}
                    </select>
                  </div>
                </div>

                ${!hasSubmission && html`<div class="small muted">Решение не прикреплено.</div>`}
                ${g && (t.type === 'essay' ? html`<${EssayGradeCard} grade=${g} />` : html`<div style="margin-top:8px"><${Md} src=${g.feedback} /></div>`)}

                ${it && html`
                  <details style="margin-top:10px">
                    <summary class="small" style="cursor:pointer;color:var(--accent)">Эталонное решение и критерии ФИПИ</summary>
                    <div style="margin-top:8px">
                      ${it.solution && html`<${Md} src=${it.solution} />`}
                      ${it.position && html`<p><strong>Позиция автора:</strong> ${it.position}</p>`}
                      ${it.criteria && html`<div style="margin-top:8px"><${Md} src=${it.criteria} /></div>`}
                    </div>
                  </details>
                `}
              </div>
            `;
          })}
        </div>
      `}
    </div>
  `;
}
