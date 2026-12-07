// Тренажёр сочинения (ЕГЭ по русскому, №27): печать без подсветки ошибок ИЛИ фото с листа + проверка по К1–К10.
import { html, useState, Md, compressImage } from './lib.js';
import { useStore, update } from './store.js';
import { gradeEssay } from './ai.js';
import { openPrintableBlank } from './blanks.js';

export function countWords(text) {
  const m = String(text || '').trim().match(/[А-Яа-яЁёA-Za-z0-9]+(?:-[А-Яа-яЁёA-Za-z0-9]+)*/g);
  return m ? m.length : 0;
}

export function EssayEditor({ value, onChange, images = [], onImages, mode, onMode, label = 'Сочинение (задание №27)' }) {
  const words = countWords(value);
  const wBadge = words === 0 ? '' : words < 70 ? 'err' : words < 150 ? 'warn' : 'ok';

  async function onFiles(e) {
    const arr = [];
    for (const f of Array.from(e.target.files || []).slice(0, 6)) arr.push(await compressImage(f));
    onImages([...images, ...arr]);
    e.target.value = '';
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:10px">
        <strong>${label}</strong>
        <div class="row">
          <div class="subj-tabs">
            <button class=${'subj-tab ' + (mode === 'type' ? 'active' : '')} onClick=${() => onMode('type')}>Печатать здесь</button>
            <button class=${'subj-tab ' + (mode === 'photo' ? 'active' : '')} onClick=${() => onMode('photo')}>Фото с листа</button>
          </div>
          <button class="btn btn-sm" onClick=${() => openPrintableBlank('rus')}>Распечатать бланк №2</button>
        </div>
      </div>

      ${mode === 'type' ? html`
        <div>
          <div class="between small" style="margin-bottom:6px">
            <span class="muted">Подсветка орфографии и автоисправление отключены — условия как на экзамене.</span>
            <span class=${'badge ' + wBadge}>
              Слов: ${words} ${words > 0 && words < 150 ? '(нужно от 150!)' : words >= 150 ? '(норма)' : ''}
            </span>
          </div>
          <textarea class="essay-area"
            spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"
            placeholder="Начни писать сочинение здесь. Выделяй абзацы пустой строкой (Enter дважды)..."
            value=${value} onInput=${(e) => onChange(e.target.value)} />
        </div>
      ` : html`
        <div class="card" style="background:var(--bg)">
          <p class="small muted">Напиши сочинение от руки на распечатанном бланке (или в тетради), сфотографируй все страницы при хорошем освещении и прикрепи сюда.</p>
          <label class="btn btn-primary btn-sm" style="cursor:pointer">
            Загрузить фото страниц
            <input type="file" accept="image/*" multiple style="display:none" onChange=${onFiles} />
          </label>
          ${images.length > 0 && html`
            <div class="msg-imgs" style="margin-top:12px">
              ${images.map((im, i) => html`
                <div style="position:relative" key=${i}>
                  <img src=${im.preview || `data:${im.mime};base64,${im.data}`} />
                  <button class="btn btn-sm" style="position:absolute;top:4px;right:4px;padding:1px 6px"
                    onClick=${() => onImages(images.filter((_, j) => j !== i))}>×</button>
                </div>
              `)}
            </div>
          `}
        </div>
      `}
    </div>
  `;
}

export function EssayGradeCard({ grade }) {
  if (!grade) return null;
  return html`
    <div class="card" style="margin-top:14px">
      <div class="between" style="margin-bottom:10px">
        <h3 style="margin:0">Проверка сочинения по критериям ФИПИ</h3>
        <span class="badge accent" style="font-size:14px;padding:4px 12px">${grade.score} / ${grade.max || 22} б.</span>
      </div>
      ${grade.criteria?.length > 0 && html`
        <table class="md" style="margin-bottom:12px">
          <thead><tr><th>Критерий</th><th>Баллы</th><th>Комментарий</th></tr></thead>
          <tbody>
            ${grade.criteria.map((c) => html`
              <tr key=${c.id}>
                <td><strong>${c.id}</strong> ${c.name || ''}</td>
                <td class="mono">${c.score}/${c.max}</td>
                <td>${c.note || ''}</td>
              </tr>
            `)}
          </tbody>
        </table>
      `}
      <${Md} src=${grade.feedback} />
    </div>
  `;
}

export function EssayStudioView({ content }) {
  const state = useStore();
  const essayGroups = (content.groups || []).filter((g) => g.items?.[27]);
  const saved = state.progress?.rus?.essayStudio || {};
  const [groupIdx, setGroupIdx] = useState(0);
  const [mode, setMode] = useState('type');
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const group = essayGroups[groupIdx];
  const draftKey = group?.id || 'custom';
  const draft = saved[draftKey]?.text || '';
  const lastGrade = saved[draftKey]?.grade || null;

  function setDraft(val) {
    update('progress', (p) => {
      p.rus ||= {}; p.rus.essayStudio ||= {};
      p.rus.essayStudio[draftKey] = { ...(p.rus.essayStudio[draftKey] || {}), text: val, updated: Date.now() };
    });
  }

  async function check() {
    if (!group) return;
    if (mode === 'type' && !draft.trim()) { setErr('Сначала напиши текст сочинения.'); return; }
    if (mode === 'photo' && !images.length) { setErr('Прикрепи хотя бы одно фото листа с сочинением.'); return; }
    setErr(''); setBusy(true);
    try {
      const res = await gradeEssay({
        sourceText: group.context,
        author: group.author,
        task27: group.items[27],
        essayText: mode === 'type' ? draft : '',
        images: mode === 'photo' ? images.map(({ mime, data }) => ({ mime, data })) : [],
        wordCount: mode === 'type' ? countWords(draft) : 0,
      });
      update('progress', (p) => {
        p.rus ||= {}; p.rus.essayStudio ||= {};
        p.rus.essayStudio[draftKey] = { ...(p.rus.essayStudio[draftKey] || {}), grade: res, checkedAt: Date.now() };
      });
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  if (!group) return html`<div class="card">Тексты для сочинения ещё загружаются.</div>`;

  return html`
    <div>
      <div class="between" style="margin-bottom:14px">
        <div>
          <h1>Практика сочинения · №27</h1>
          <div class="muted">Пиши без подсветки ошибок или загружай фото с листа. Черновик сохраняется сам.</div>
        </div>
        <div class="row">
          ${essayGroups.map((g, i) => html`
            <button key=${g.id} class=${'btn btn-sm ' + (i === groupIdx ? 'btn-primary' : '')}
              onClick=${() => { setGroupIdx(i); setErr(''); }}>Текст ${i + 1}</button>
          `)}
        </div>
      </div>

      <div class="reading-text">
        <div class="small muted" style="margin-bottom:8px;font-family:var(--font-ui)">Исходный текст (${group.author || 'вариант ЕГЭ'})</div>
        <${Md} src=${group.context} />
      </div>

      <div class="notice warn">
        <strong>Проблема из задания №27:</strong> ${group.items[27].problem}
      </div>

      <div class="card">
        <${EssayEditor} value=${draft} onChange=${setDraft} images=${images} onImages=${setImages} mode=${mode} onMode=${setMode} />
        ${err && html`<div class="notice err" style="margin-top:12px;margin-bottom:0">${err}</div>`}
        <div class="row" style="margin-top:14px">
          <button class="btn btn-primary" disabled=${busy} onClick=${check}>
            ${busy ? 'Проверяю по К1–К10…' : 'Проверить сочинение (ИИ-эксперт)'}
          </button>
        </div>
      </div>

      <${EssayGradeCard} grade=${lastGrade} />
    </div>
  `;
}
