// Отслеживание изменений ФИПИ и автоматическое добавление поправок в курсы + уведомления ученику.
import { html, useState, Md } from './lib.js';
import { useStore, update } from './store.js';
import { checkFipiUpdates } from './ai.js';

const SUBJ_NAMES = { math: 'Профильная математика', info: 'Информатика', rus: 'Русский язык' };

export function unreadUpdatesCount(state) {
  const seen = new Set(state.updates?.seen || []);
  return (state.updates?.items || []).filter((i) => !seen.has(i.id)).length;
}

export function UpdatesView({ contents }) {
  const state = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const upd = state.updates || { lastCheck: 0, items: [], seen: [] };
  const seen = new Set(upd.seen || []);

  async function runCheck() {
    setBusy(true); setErr('');
    try {
      const versions = Object.fromEntries(Object.entries(contents).map(([k, v]) => [k, v.version]));
      const res = await checkFipiUpdates(versions);
      update('updates', (u) => {
        u.lastCheck = Date.now();
        u.summary = res.summary || '';
        u.sources = res.sources || [];
        const byId = new Map((u.items || []).map((x) => [x.id, x]));
        for (const ch of res.changes || []) {
          const id = ch.id || `${ch.subject}-${ch.title}`;
          byId.set(id, { ...ch, id, foundAt: Date.now() });
        }
        u.items = Array.from(byId.values());
      });
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  function markAllSeen() {
    update('updates', (u) => { u.seen = (u.items || []).map((x) => x.id); });
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:16px">
        <div>
          <h1>Изменения ЕГЭ и поправки ФИПИ</h1>
          <div class="muted">Приложение проверяет актуальные демоверсии и спецификации ФИПИ, уведомляет тебя и автоматически встраивает поправки в нужные уроки.</div>
        </div>
        <div class="row">
          ${upd.items?.length > 0 && html`<button class="btn btn-sm" onClick=${markAllSeen}>Отметить прочитанным</button>`}
          <button class="btn btn-primary" disabled=${busy} onClick=${runCheck}>
            ${busy ? 'Проверяю ФИПИ…' : 'Проверить изменения сейчас'}
          </button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        ${Object.entries(contents).map(([k, c]) => html`
          <div class="card" key=${k} style="padding:14px 16px">
            <div class="small muted">${c.title}</div>
            <div style="font-weight:600;margin-top:2px">Версия базы: ${c.version}</div>
            <div class="small muted">${c.exam.tasks.length} заданий · ${c.exam.maxPrimary} б. · ${c.exam.durationMin} мин</div>
          </div>
        `)}
      </div>

      ${err && html`<div class="notice err">${err}</div>`}
      ${upd.summary && html`
        <div class="notice ok">
          <strong>Последняя проверка (${new Date(upd.lastCheck).toLocaleString('ru-RU')}):</strong> ${upd.summary}
        </div>
      `}

      ${(upd.items || []).length === 0 ? html`
        <div class="card muted">Нажми «Проверить изменения сейчас», чтобы свериться с последними публикациями ФИПИ (требуется ключ Gemini в Настройках).</div>
      ` : upd.items.map((item) => html`
        <div class="card" key=${item.id}>
          <div class="between" style="margin-bottom:6px">
            <div class="row">
              <span class="badge accent">${SUBJ_NAMES[item.subject] || item.subject}</span>
              ${item.tasks?.length > 0 && html`<span class="badge">№${item.tasks.join(', ')}</span>`}
              ${!seen.has(item.id) && html`<span class="badge warn">Новое</span>`}
            </div>
          </div>
          <h3>${item.title}</h3>
          <${Md} src=${item.details} />
          ${item.patchNote && html`
            <div class="notice warn" style="margin-top:10px;margin-bottom:0">
              <strong>Автоматически добавлено в уроки:</strong>
              <div style="margin-top:4px"><${Md} src=${item.patchNote} /></div>
            </div>
          `}
        </div>
      `)}
    </div>
  `;
}
