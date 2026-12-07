// ИИ-куратор: постоянный чат по каждому предмету, сохраняется в SQLite целиком.
import { html, useState, useEffect, useRef, Md, compressImage } from './lib.js';
import { useStore, update, uid } from './store.js';
import { askCurator, hasApiKey } from './ai.js';

const QUICK = {
  math: [
    'Объясни по-простому метод рационализации в неравенствах №15',
    'Как отбирать корни на тригонометрической окружности в №13?',
    'Чем дифференцированный платёж отличается от аннуитетного в №16?',
  ],
  info: [
    'Объясни логику решения задач 19–21 (теория игр) кодом на Python',
    'Как быстро решать задание №2 (таблицы истинности) на Python?',
    'В чём главная идея эффективного решения №27 за O(N)?',
  ],
  rus: [
    'Как без зубрёжки различать Н и НН в причастиях и прилагательных?',
    'Объясни структуру сочинения №27 и главные ловушки по К1–К10',
    'Какие самые частые ошибки попадаются в задании №8?',
  ],
};

export function CuratorView({ subj, content, pendingPrompt, clearPending, onOpenSettings }) {
  const state = useStore();
  const history = state.chats?.[subj] || [];
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    if (pendingPrompt) {
      setText(pendingPrompt);
      clearPending?.();
    }
  }, [pendingPrompt]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [history.length, busy]);

  async function onFiles(e) {
    const files = Array.from(e.target.files || []);
    const added = [];
    for (const f of files.slice(0, 4)) added.push(await compressImage(f));
    setImages((prev) => [...prev, ...added]);
    e.target.value = '';
  }

  async function send(overrideText) {
    const q = (overrideText ?? text).trim();
    if (!q && !images.length) return;
    setErr('');
    const userMsg = {
      id: uid(),
      role: 'user',
      text: q || 'Посмотри фото и разбери решение.',
      images: images.map(({ mime, data, preview }) => ({ mime, data, preview })),
      at: Date.now(),
    };
    const nextHistory = [...history, userMsg];
    update('chats', (c) => { c[subj] = nextHistory; });
    setText('');
    setImages([]);
    setBusy(true);
    try {
      // Отправляем последние 20 сообщений для контекста, фото только из последних 4 чтобы не раздувать запрос
      const slice = nextHistory.slice(-20).map((m, i, arr) => ({
        role: m.role,
        text: m.text,
        images: i >= arr.length - 4 ? (m.images || []).map(({ mime, data }) => ({ mime, data })) : [],
      }));
      const res = await askCurator(subj, slice);
      update('chats', (c) => {
        c[subj] = [...(c[subj] || []), { id: uid(), role: 'model', text: res.text, at: Date.now() }];
      });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  function clearChat() {
    if (!confirm('Очистить историю чата по этому предмету?')) return;
    update('chats', (c) => { c[subj] = []; });
  }

  return html`
    <div class="chat-wrap">
      <div class="chat-head">
        <div>
          <strong>Куратор · ${content.title}</strong>
          <div class="small muted">Вся переписка сохраняется автоматически. Можно прикреплять фото задач и бланков.</div>
        </div>
        <div class="row">
          <span class="badge ok">${hasApiKey() ? 'Облачный ИИ' : 'Локальный агент (без API)'}</span>
          ${history.length > 0 && html`<button class="btn btn-sm btn-ghost" onClick=${clearChat}>Очистить</button>`}
        </div>
      </div>

      <div class="chat-list" ref=${listRef}>
        ${history.length === 0 && html`
          <div style="margin:auto;max-width:560px;text-align:center;padding:24px 0">
            <h3 style="font-family:var(--font-serif);font-size:21px">Спроси куратора о чём угодно</h3>
            <p class="muted small">Разберёт задачу с нуля, объяснит, откуда берётся правило, проверит фото твоего решения или найдёт баг в коде.</p>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">
              ${(QUICK[subj] || []).map((q) => html`
                <button class="btn" style="justify-content:flex-start;text-align:left" onClick=${() => send(q)}>${q}</button>
              `)}
            </div>
          </div>
        `}

        ${history.map((m) => html`
          <div class=${'msg ' + m.role} key=${m.id}>
            <div class="msg-role">${m.role === 'user' ? 'Ты' : 'Куратор'}</div>
            <${Md} src=${m.text} />
            ${m.images?.length > 0 && html`
              <div class="msg-imgs">
                ${m.images.map((im, idx) => html`<img key=${idx} src=${im.preview || `data:${im.mime};base64,${im.data}`} alt="Фото" />`)}
              </div>
            `}
          </div>
        `)}

        ${busy && html`<div class="msg model"><div class="msg-role">Куратор</div><div class="muted">Думаю и пишу разбор…</div></div>`}
        ${err && html`<div class="notice err" style="margin:0">${err}</div>`}
      </div>

      <div class="chat-input">
        ${images.length > 0 && html`
          <div class="row">
            ${images.map((im, i) => html`
              <div style="position:relative" key=${i}>
                <img src=${im.preview} style="height:54px;border-radius:4px;border:1px solid var(--border)" />
                <button class="btn btn-sm" style="position:absolute;top:-6px;right:-6px;padding:0 5px;line-height:18px"
                  onClick=${() => setImages((arr) => arr.filter((_, j) => j !== i))}>×</button>
              </div>
            `)}
          </div>
        `}
        <div class="chat-input-row">
          <label class="btn btn-sm" title="Прикрепить фото задачи или решения" style="cursor:pointer">
            Фото
            <input type="file" accept="image/*" multiple style="display:none" onChange=${onFiles} />
          </label>
          <textarea class="textarea" rows="2" placeholder="Задай вопрос или вставь условие задачи… (Enter — отправить, Shift+Enter — перенос)"
            value=${text} onInput=${(e) => setText(e.target.value)}
            onKeyDown=${(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <button class="btn btn-primary" disabled=${busy || (!text.trim() && !images.length)} onClick=${() => send()}>Отправить</button>
        </div>
      </div>
    </div>
  `;
}
