// Точка входа «Разбор»: маршрутизация, обзор, настройки и резервные копии.
import { html, render, useState, useEffect, download } from './lib.js';
import { loadState, useStore, update, saveStatus, flushAll } from './store.js';
import { CourseView, ExpressView } from './course.js';
import { HomeworkView } from './homework.js';
import { CuratorView } from './curator.js';
import { MockView } from './mock.js';
import { InfoWorkbench } from './ide.js';
import { EssayStudioView } from './essay.js';
import { UpdatesView, unreadUpdatesCount } from './updates.js';

const SUBJECTS = [
  { id: 'math', short: 'Профмат', full: 'Профильная математика' },
  { id: 'info', short: 'Информатика', full: 'Информатика (КЕГЭ)' },
  { id: 'rus', short: 'Русский', full: 'Русский язык' },
];

async function loadContent(subj) {
  try {
    const m = await import(`/content/${subj}/index.js`);
    return m.default;
  } catch (e) {
    return {
      id: subj,
      title: SUBJECTS.find((s) => s.id === subj)?.full || subj,
      version: 'loading',
      exam: { durationMin: 235, maxPrimary: 30, rules: 'Контент предмета не загружен: ' + e.message, tasks: [], scale: [] },
      course: [], express: [], bank: {}, groups: [],
    };
  }
}

function App({ contents }) {
  const state = useStore();
  const [nav, setNav] = useState({ stack: [{ subj: 'math', tab: 'overview', lessonId: null }], idx: 0 });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [incomingIdeTask, setIncomingIdeTask] = useState(null);

  const cur = nav.stack[nav.idx] || { subj: 'math', tab: 'overview', lessonId: null };
  const { subj, tab, lessonId } = cur;
  const canBack = nav.idx > 0;
  const canFwd = nav.idx < nav.stack.length - 1;

  function go(patch) {
    setNav((n) => {
      const base = n.stack[n.idx];
      const next = { ...base, ...patch };
      if (next.subj === base.subj && next.tab === base.tab && next.lessonId === base.lessonId) return n;
      const sliced = n.stack.slice(0, n.idx + 1);
      return { stack: [...sliced, next].slice(-40), idx: Math.min(sliced.length, 39) };
    });
  }

  function goBack() { setNav((n) => (n.idx > 0 ? { ...n, idx: n.idx - 1 } : n)); }
  function goFwd() { setNav((n) => (n.idx < n.stack.length - 1 ? { ...n, idx: n.idx + 1 } : n)); }

  useEffect(() => { document.body.dataset.subj = subj; }, [subj]);

  const content = contents[subj];
  const unread = unreadUpdatesCount(state);

  function switchSubj(id) {
    let nextTab = tab;
    if ((tab === 'ide' && id !== 'info') || (tab === 'essay' && id !== 'rus')) nextTab = 'overview';
    go({ subj: id, tab: nextTab, lessonId: null });
  }

  function setTab(nextTab) {
    go({ tab: nextTab, ...(nextTab !== 'course' ? {} : {}) });
  }

  function askCurator(prompt) {
    setPendingPrompt(prompt);
    go({ tab: 'curator' });
  }

  function openInIde(item) {
    setIncomingIdeTask(item);
    go({ subj: 'info', tab: 'ide' });
  }

  const navItems = [
    { id: 'overview', label: 'Обзор' },
    { id: 'course', label: 'Основной курс' },
    { id: 'homework', label: 'Практика и ДЗ' },
    { id: 'express', label: 'Экспресс-повторение' },
    { id: 'mock', label: 'Пробник (ЕГЭ)' },
    ...(subj === 'info' ? [{ id: 'ide', label: 'Среда: IDE / Calc / КуМир', accent: true }] : []),
    ...(subj === 'rus' ? [{ id: 'essay', label: 'Сочинение №27', accent: true }] : []),
    { id: 'curator', label: 'ИИ-куратор' },
  ];

  const isWide = tab === 'ide' || tab === 'curator';

  return html`
    <div>
      <header class="topbar">
        <div class="row" style="gap:4px">
          <button class="btn btn-sm" disabled=${!canBack} onClick=${goBack} title="Назад">←</button>
          <button class="btn btn-sm" disabled=${!canFwd} onClick=${goFwd} title="Вперёд">→</button>
        </div>

        <div class="brand" onClick=${() => setTab('overview')}>
          <span class="brand-mark">Р</span>
          <span class="brand-name">Разбор</span>
          <span class="brand-tag">ЕГЭ 2026–2027</span>
        </div>

        <nav class="subj-tabs">
          ${SUBJECTS.map((s) => html`
            <button key=${s.id} class=${'subj-tab ' + (s.id === subj ? 'active' : '')} onClick=${() => switchSubj(s.id)}>
              ${s.short}
            </button>
          `)}
        </nav>

        ${subj === 'info' && tab !== 'ide' && html`
          <button class="btn btn-sm btn-primary" onClick=${() => setTab('ide')}>Открыть среду (IDE / Calc / КуМир)</button>
        `}
        ${subj === 'rus' && tab !== 'essay' && html`
          <button class="btn btn-sm btn-primary" onClick=${() => setTab('essay')}>Сочинение №27</button>
        `}

        <div class="topbar-right">
          <span class=${'save-dot ' + saveStatus}>
            ${saveStatus === 'saving' ? 'Сохраняю…' : saveStatus === 'error' ? 'Ошибка сохранения' : 'Сохранено'}
          </span>
          <button class="btn btn-sm" onClick=${() => setTab('updates')}>
            Изменения ФИПИ ${unread > 0 ? html`<span class="badge warn" style="margin-left:2px">${unread}</span>` : ''}
          </button>
          <button class="btn btn-sm" onClick=${() => setSettingsOpen(true)}>Настройки</button>
        </div>
      </header>

      <div class="shell">
        <aside class="sidebar">
          ${navItems.map((it) => html`
            <button key=${it.id} class=${'nav-btn ' + (tab === it.id ? 'active' : '')}
              style=${it.accent && tab !== it.id ? 'border:1px solid var(--accent);color:var(--accent);font-weight:600;margin:4px 0' : ''}
              onClick=${() => setTab(it.id)}>
              <span>${it.label}</span>
            </button>
          `)}
          <div class="nav-sep"></div>
          <button class=${'nav-btn ' + (tab === 'updates' ? 'active' : '')} onClick=${() => setTab('updates')}>
            <span>Изменения ФИПИ</span>
            ${unread > 0 && html`<span class="badge warn">${unread}</span>`}
          </button>

          <div class="nav-meta">
            <strong>${content.title}</strong>
            <div>${content.exam.tasks.length} заданий · ${content.exam.durationMin} мин</div>
            <div>Максимум: ${content.exam.maxPrimary} перв. б.</div>
            <div style="margin-top:4px;color:var(--ink-3)">База: ${content.version}</div>
          </div>
        </aside>

        <main class=${'main ' + (isWide ? 'wide' : '')}>
          ${tab === 'overview' && html`<${Overview} subj=${subj} content=${content} onGo=${setTab} />`}
          ${tab === 'course' && html`<${CourseView} subj=${subj} content=${content} lessonId=${lessonId} onLessonChange=${(id) => go({ tab: 'course', lessonId: id })} onAskCurator=${askCurator} onOpenInIde=${openInIde} />`}
          ${tab === 'homework' && html`<${HomeworkView} subj=${subj} content=${content} onOpenInIde=${openInIde} onAskCurator=${askCurator} />`}
          ${tab === 'express' && html`<${ExpressView} subj=${subj} content=${content} onAskCurator=${askCurator} />`}
          ${tab === 'mock' && html`<${MockView} subj=${subj} content=${content} onOpenInIde=${openInIde} onAskCurator=${askCurator} />`}
          ${tab === 'ide' && html`<${InfoWorkbench} incomingTask=${incomingIdeTask} onConsumedTask=${() => setIncomingIdeTask(null)} onAskCurator=${askCurator} canGoBack=${canBack} onBack=${goBack} />`}
          ${tab === 'essay' && html`<${EssayStudioView} content=${content} />`}
          ${tab === 'curator' && html`<${CuratorView} subj=${subj} content=${content} pendingPrompt=${pendingPrompt} clearPending=${() => setPendingPrompt('')} onOpenSettings=${() => setSettingsOpen(true)} />`}
          ${tab === 'updates' && html`<${UpdatesView} contents=${contents} />`}
        </main>
      </div>

      ${settingsOpen && html`<${SettingsModal} onClose=${() => setSettingsOpen(false)} />`}
    </div>
  `;
}

function Overview({ subj, content, onGo }) {
  const state = useStore();
  const [health, setHealth] = useState(null);
  const [setupSt, setSetupSt] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/health').then((r) => r.json()).then((d) => { if (alive) { setHealth(d); setSetupSt(d.setup); } }).catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (setupSt?.status !== 'running') return;
    const id = setInterval(async () => {
      try {
        const d = await (await fetch('/api/health')).json();
        setHealth(d); setSetupSt(d.setup);
      } catch {}
    }, 1500);
    return () => clearInterval(id);
  }, [setupSt?.status]);

  async function startOllamaSetup() {
    const r = await (await fetch('/api/ollama/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: state.settings?.ollamaModel || 'gemma3:4b' }) })).json();
    setSetupSt(r);
  }

  const p = state.progress?.[subj] || {};
  const allLessons = (content.course || []).flatMap((m) => m.lessons || []);
  const doneLessons = allLessons.filter((l) => p.lessons?.[l.id]?.completed).length;
  const knownExpress = Object.values(p.express || {}).filter(Boolean).length;
  const mocks = (state.mocks || []).filter((m) => m.subj === subj && m.status === 'finished');
  const lastMock = mocks[0];
  const bestMock = mocks.reduce((b, m) => ((m.testScore ?? -1) > (b?.testScore ?? -1) ? m : b), null);
  const chatCount = (state.chats?.[subj] || []).length;
  const unread = unreadUpdatesCount(state);
  const wantModel = state.settings?.ollamaModel || 'gemma3:4b';
  const needOllama = (state.settings?.aiProvider || 'ollama') === 'ollama' && health && (!health.ollama?.running || !(health.ollama?.models || []).some((m) => m.startsWith(wantModel)));

  return html`
    <div>
      <h1>${content.title}</h1>
      <p class="muted" style="margin-bottom:18px">Полный курс с пониманием, экспресс-повторение, пробники по регламенту ЕГЭ и личный ИИ-куратор.</p>

      ${needOllama && html`
        <div class="notice warn">
          <div class="between">
            <div>
              <strong>Локальный ИИ (${wantModel}) ещё не установлен на этом компьютере</strong>
              <div class="small">${setupSt?.status === 'running' ? `${setupSt.stage} (${setupSt.percent}%)` : setupSt?.error || 'Нажми кнопку — приложение само установит Ollama и скачает Gemma 3 (~3,3 ГБ) без терминала.'}</div>
            </div>
            <button class="btn btn-primary btn-sm" disabled=${setupSt?.status === 'running'} onClick=${startOllamaSetup}>
              ${setupSt?.status === 'running' ? `Установка ${setupSt.percent}%…` : 'Установить Gemma в 1 клик'}
            </button>
          </div>
          ${setupSt?.status === 'running' && html`<div class="progress-bar" style="margin-top:8px"><div class="progress-fill" style=${`width:${setupSt.percent}%`}></div></div>`}
        </div>
      `}

      ${unread > 0 && html`
        <div class="notice warn between">
          <span>Есть новые поправки ФИПИ (${unread}). Они уже добавлены в уроки.</span>
          <button class="btn btn-sm" onClick=${() => onGo('updates')}>Посмотреть</button>
        </div>
      `}

      <div class="grid-3" style="margin-bottom:16px">
        <div class="card">
          <div class="small muted">Основной курс</div>
          <div style="font-size:26px;font-weight:700;margin:4px 0">${doneLessons} / ${allLessons.length}</div>
          <div class="progress-bar"><div class="progress-fill" style=${`width:${allLessons.length ? Math.round((doneLessons / allLessons.length) * 100) : 0}%`}></div></div>
          <button class="btn btn-sm btn-primary" style="margin-top:12px" onClick=${() => onGo('course')}>
            ${doneLessons > 0 ? 'Продолжить курс' : 'Начать с нуля'}
          </button>
        </div>

        <div class="card">
          <div class="small muted">Практика и ДЗ</div>
          <div style="font-size:26px;font-weight:700;margin:4px 0">${(state.homeworks || []).filter((h) => h.subj === subj).length} ДЗ</div>
          <div class="small muted">тренажёр по всем номерам ЕГЭ</div>
          <button class="btn btn-sm btn-primary" style="margin-top:14px" onClick=${() => onGo('homework')}>Открыть ДЗ и практику</button>
        </div>

        <div class="card">
          <div class="small muted">Пробники ЕГЭ</div>
          <div style="font-size:26px;font-weight:700;margin:4px 0">${lastMock ? `${lastMock.testScore} б.` : '—'}</div>
          <div class="small muted">${bestMock ? `Лучший: ${bestMock.testScore} б. · Всего: ${mocks.length}` : 'Пока нет завершённых пробников'}</div>
          <button class="btn btn-sm" style="margin-top:14px" onClick=${() => onGo('mock')}>Написать пробник</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>ИИ-куратор</h3>
          <p class="small muted">Разбирает непонятную теорию, проверяет фото решений и код. Вся история (${chatCount} сообщ.) сохраняется на диске.</p>
          <button class="btn btn-sm" onClick=${() => onGo('curator')}>Открыть чат с куратором</button>
        </div>

        <div class="card">
          <h3>${subj === 'info' ? 'Среда выполнения КЕГЭ' : subj === 'rus' ? 'Тренажёр сочинения №27' : 'Структура экзамена'}</h3>
          <p class="small muted">
            ${subj === 'info'
              ? 'Встроенная IDE (Python 3 / C++) с анализом кода, электронные таблицы (Calc/Excel .ods) и КуМир (Черепаха).'
              : subj === 'rus'
                ? 'Удобный редактор сочинения без подсветки ошибок, счётчик слов (минимум 150) и проверка с листа по К1–К10.'
                : `${content.exam.tasks.length} заданий: 1–12 краткий ответ, 13–19 развёрнутый на печатных бланках №2 с проверкой по фото.`}
          </p>
          <button class="btn btn-sm" onClick=${() => onGo(subj === 'info' ? 'ide' : subj === 'rus' ? 'essay' : 'mock')}>
            ${subj === 'info' ? 'Открыть среду' : subj === 'rus' ? 'Писать сочинение' : 'К пробнику'}
          </button>
        </div>
      </div>
    </div>
  `;
}

function SettingsModal({ onClose }) {
  const state = useStore();
  const s = state.settings || {};
  const [msg, setMsg] = useState('');

  function patch(obj) { update('settings', (d) => Object.assign(d, obj)); }

  async function exportAll() {
    flushAll();
    const r = await fetch('/api/state');
    download(`razbor-backup-${new Date().toISOString().slice(0, 10)}.json`, await r.text(), 'application/json');
    setMsg('Резервная копия скачана.');
  }

  async function importAll(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      await fetch('/api/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      setMsg('Данные восстановлены. Перезагружаю…');
      setTimeout(() => location.reload(), 600);
    } catch (err) { setMsg('Ошибка импорта: ' + err.message); }
  }

  return html`
    <div class="modal-bg" onClick=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="modal">
        <div class="between" style="margin-bottom:14px">
          <h2 style="margin:0">Настройки</h2>
          <button class="btn btn-sm btn-ghost" onClick=${onClose}>Закрыть</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label class="label">Режим ИИ-агента и проверки</label>
            <select class="select" value=${s.aiProvider || 'ollama'} onChange=${(e) => patch({ aiProvider: e.target.value })}>
              <option value="ollama">Локальный ИИ (Ollama · gemma3:4b — текст и фото, без API-ключей)</option>
              <option value="local">Быстрый офлайн-анализатор без нейросети (мгновенно)</option>
              <option value="gemini">Google Gemini API (облачный ИИ + веб-поиск ФИПИ)</option>
              <option value="openai">OpenAI-совместимый API</option>
            </select>
          </div>

          ${(s.aiProvider || 'ollama') === 'ollama' && html`
            <div class="grid-2">
              <div>
                <label class="label">Модель Ollama</label>
                <input class="input mono" value=${s.ollamaModel || 'gemma3:4b'} onInput=${(e) => patch({ ollamaModel: e.target.value })} />
              </div>
              <div>
                <label class="label">Адрес Ollama</label>
                <input class="input mono" value=${s.ollamaUrl || 'http://127.0.0.1:11434'} onInput=${(e) => patch({ ollamaUrl: e.target.value })} />
              </div>
            </div>
          `}

          <div>
            <label class="label">API-ключ (хранится только локально в data/razbor.sqlite3)</label>
            <input class="input mono" type="password" placeholder="Вставь API-ключ…" value=${s.aiKey || ''} onInput=${(e) => patch({ aiKey: e.target.value })} />
          </div>

          <div class="grid-2">
            <div>
              <label class="label">Модель</label>
              <input class="input mono" value=${s.aiModel || 'gemini-flash-latest'} onInput=${(e) => patch({ aiModel: e.target.value })} />
            </div>
            <div>
              <label class="label">Лимит запуска кода (сек)</label>
              <input class="input mono" type="number" min="5" max="300" value=${s.runTimeout || 20} onInput=${(e) => patch({ runTimeout: Number(e.target.value) || 20 })} />
            </div>
          </div>

          ${s.aiProvider === 'openai' && html`
            <div>
              <label class="label">Base URL (для OpenAI-совместимого API)</label>
              <input class="input mono" placeholder="https://api.openai.com/v1" value=${s.aiBaseUrl || ''} onInput=${(e) => patch({ aiBaseUrl: e.target.value })} />
            </div>
          `}

          <div style="border-top:1px solid var(--border);padding-top:14px;margin-top:4px">
            <label class="label">Резервная копия всего прогресса и чатов</label>
            <div class="row">
              <button class="btn btn-sm" onClick=${exportAll}>Скачать JSON-бэкап</button>
              <label class="btn btn-sm" style="cursor:pointer">
                Восстановить из JSON
                <input type="file" accept=".json" style="display:none" onChange=${importAll} />
              </label>
            </div>
          </div>

          ${msg && html`<div class="notice ok" style="margin:0">${msg}</div>`}
        </div>
      </div>
    </div>
  `;
}

async function boot() {
  await loadState();
  const [math, info, rus] = await Promise.all(['math', 'info', 'rus'].map(loadContent));
  render(html`<${App} contents=${{ math, info, rus }} />`, document.getElementById('app'));
}

boot();
