// Среда информатики: PyCharm-подобная IDE (Python / C++) + кнопка «Анализ кода» + Таблицы (Calc) + КуМир.
import { html, useState, useRef, Md } from './lib.js';
import { useStore, update } from './store.js';
import { analyzeCode } from './ai.js';
import { checkAnswer } from './check.js';
import { SheetsView } from './sheets.js';
import { KumirView } from './kumir.js';

const DEFAULT_FILES = {
  'main.py': `# Среда КЕГЭ · Python 3
# Нажми «Запустить» (или Ctrl+Enter), чтобы выполнить код.
# Файлы из панели слева доступны прямо по имени, например: open('data.txt')

print("Готово к решению КЕГЭ")
`,
  'main.cpp': `#include <iostream>
using namespace std;

int main() {
    cout << "Готово к решению КЕГЭ" << endl;
    return 0;
}
`,
  'data.txt': `10 20 30\n40 50 60\n`,
};

export function InfoWorkbench({ incomingTask, onConsumedTask, onAskCurator, canGoBack, onBack }) {
  const state = useStore();
  const [tool, setTool] = useState('ide');
  const [incomingBook, setIncomingBook] = useState(null);
  const [activeTask, setActiveTask] = useState(null);
  const [ansVal, setAnsVal] = useState('');
  const [ansRes, setAnsRes] = useState(null);
  const [ansSaved, setAnsSaved] = useState(false);

  const ide = state.ide?.files ? state.ide : { files: { ...DEFAULT_FILES }, active: 'main.py', lang: 'python' };
  const [stdin, setStdin] = useState('');
  const [out, setOut] = useState(null);
  const [running, setRunning] = useState(false);
  const [aiReview, setAiReview] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const codeRef = useRef(null);
  const gutterRef = useRef(null);

  if (incomingTask) {
    setActiveTask(incomingTask);
    setAnsVal(incomingTask.currentAnswer ?? '');
    setAnsRes(null);
    setAnsSaved(false);
    const files = incomingTask.files || [];
    const sheetFile = files.find((f) => f.sheets);
    if (sheetFile) {
      setIncomingBook(sheetFile.sheets);
      setTool('sheets');
    } else if (files.length) {
      update('ide', (d) => {
        d.files = { ...(d.files || DEFAULT_FILES) };
        for (const f of files) if (f.name && f.content !== undefined) d.files[f.name] = f.content;
        d.active ||= 'main.py';
      });
      setTool('ide');
    }
    onConsumedTask?.();
  }

  const taskContext = activeTask?.q || '';

  function submitIdeAnswer() {
    if (!activeTask) return;
    if (activeTask.isMock && activeTask.onSaveMock) {
      activeTask.onSaveMock(ansVal);
      setAnsSaved(true);
      return;
    }
    if (activeTask.onCheck) {
      const r = activeTask.onCheck(ansVal);
      setAnsRes(r || checkAnswer(activeTask, ansVal));
    } else if (activeTask.answer !== undefined) {
      setAnsRes(checkAnswer(activeTask, ansVal));
    }
  }

  const files = ide.files || DEFAULT_FILES;
  const active = files[ide.active] !== undefined ? ide.active : Object.keys(files)[0];
  const code = files[active] ?? '';
  const lang = active.endsWith('.cpp') ? 'cpp' : 'python';
  const linesCount = code.split('\n').length;

  function setFileContent(name, content) {
    update('ide', (d) => {
      d.files = { ...(d.files || DEFAULT_FILES), [name]: content };
      d.active = name;
    });
  }

  function newFile() {
    const name = prompt('Имя файла (например, task17.py или input.txt):', 'task.py');
    if (!name || !name.trim()) return;
    setFileContent(name.trim(), '');
  }

  function delFile(name, e) {
    e.stopPropagation();
    if (Object.keys(files).length <= 1) return;
    if (!confirm(`Удалить файл ${name}?`)) return;
    update('ide', (d) => {
      const next = { ...(d.files || DEFAULT_FILES) };
      delete next[name];
      d.files = next;
      if (d.active === name) d.active = Object.keys(next)[0];
    });
  }

  async function run() {
    setRunning(true);
    setOut(null);
    try {
      const attach = Object.entries(files)
        .filter(([n]) => n !== active)
        .map(([name, content]) => ({ name, content }));
      const r = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          code,
          stdin,
          files: attach,
          timeout: state.settings?.runTimeout || 20,
        }),
      });
      setOut(await r.json());
    } catch (e) {
      setOut({ stdout: '', stderr: e.message, exit: -1, ms: 0 });
    } finally {
      setRunning(false);
    }
  }

  async function doAnalyze() {
    setAiBusy(true);
    setAiReview('');
    try {
      const outText = out ? `${out.stdout || ''}\n${out.stderr || ''}`.trim() : '';
      const res = await analyzeCode({ lang, code, taskText: taskContext, output: outText });
      setAiReview(res.text);
    } catch (e) {
      setAiReview('Ошибка анализа: ' + e.message);
    } finally {
      setAiBusy(false);
    }
  }

  function onKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target, s = el.selectionStart, end = el.selectionEnd;
      const next = code.slice(0, s) + '    ' + code.slice(end);
      setFileContent(active, next);
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4; });
    }
  }

  return html`
    <div>
      <div class="between" style="margin-bottom:12px">
        <div class="row">
          ${canGoBack && html`<button class="btn btn-sm" onClick=${onBack}>← Вернуться назад</button>`}
          <div class="subj-tabs">
            <button class=${'subj-tab ' + (tool === 'ide' ? 'active' : '')} onClick=${() => setTool('ide')}>IDE (Python / C++)</button>
            <button class=${'subj-tab ' + (tool === 'sheets' ? 'active' : '')} onClick=${() => setTool('sheets')}>Таблицы (Calc / Excel)</button>
            <button class=${'subj-tab ' + (tool === 'kumir' ? 'active' : '')} onClick=${() => setTool('kumir')}>КуМир (Черепаха)</button>
          </div>
        </div>
        ${activeTask && html`
          <button class="btn btn-sm btn-ghost" onClick=${() => { setActiveTask(null); setAnsRes(null); }}>Скрыть задачу</button>
        `}
      </div>

      ${activeTask && html`
        <div class="card" style="margin-bottom:12px;padding:12px 16px">
          <div class="between" style="margin-bottom:6px">
            <div class="row">
              <span class="badge accent">${activeTask.taskLabel || 'Открытая задача'}</span>
              ${ansRes && html`<span class=${'badge ' + (ansRes.correct ? 'ok' : 'err')}>${ansRes.correct ? 'Верно!' : 'Ошибка — проверь решение'}</span>`}
              ${ansSaved && html`<span class="badge ok">Ответ сохранён в пробник ✓</span>`}
            </div>
            <div class="row">
              <input class="input mono" style="width:210px;padding:5px 9px;font-size:13.5px"
                placeholder=${activeTask.scoring === 'pairs' ? 'Два числа через пробел' : 'Введи ответ здесь…'}
                value=${ansVal} onInput=${(e) => { setAnsVal(e.target.value); setAnsSaved(false); }}
                onKeyDown=${(e) => { if (e.key === 'Enter') submitIdeAnswer(); }} />
              <button class="btn btn-primary btn-sm" onClick=${submitIdeAnswer}>
                ${activeTask.isMock ? 'Сохранить в пробник' : 'Проверить ответ'}
              </button>
            </div>
          </div>
          <details open>
            <summary class="small muted" style="cursor:pointer">Условие задачи (нажми, чтобы свернуть/развернуть)</summary>
            <div style="margin-top:8px"><${Md} src=${activeTask.q} /></div>
          </details>
        </div>
      `}

      ${tool === 'ide' && html`
        <div class="ide-shell">
          <div class="ide-toolbar">
            <strong style="color:#dfe1e5;margin-right:6px">${active}</strong>
            <span class="small" style="color:#8c9099">${lang === 'cpp' ? 'C++17 (g++)' : 'Python 3'}</span>
            <button class="btn btn-run" disabled=${running} onClick=${run} style="margin-left:12px">
              ${running ? 'Выполняю…' : '▶ Запустить (Ctrl+Enter)'}
            </button>
            <button class="btn btn-ai" disabled=${aiBusy} onClick=${doAnalyze}>
              ${aiBusy ? 'Анализирую…' : 'Анализ кода (ИИ)'}
            </button>
            <button class="btn" onClick=${newFile} style="margin-left:auto">+ Файл</button>
            <label class="btn" style="cursor:pointer">
              Загрузить .txt
              <input type="file" accept=".txt,.csv,.py,.cpp" style="display:none" onChange=${async (e) => {
                const f = e.target.files?.[0];
                if (f) setFileContent(f.name, await f.text());
                e.target.value = '';
              }} />
            </label>
          </div>

          <div class="ide-tree">
            <div style="font-size:11px;text-transform:uppercase;color:#7a7e85;padding:4px 8px;letter-spacing:.05em">Проект</div>
            ${Object.keys(files).map((name) => html`
              <div key=${name} class=${'ide-file ' + (name === active ? 'active' : '')}
                onClick=${() => update('ide', (d) => { d.files ||= { ...DEFAULT_FILES }; d.active = name; })}>
                <span style="overflow:hidden;text-overflow:ellipsis">${name}</span>
                ${Object.keys(files).length > 1 && html`<span onClick=${(e) => delFile(name, e)} style="opacity:.6;padding:0 3px">×</span>`}
              </div>
            `)}
          </div>

          <div class="ide-editor-wrap">
            <div class="ide-gutter" ref=${gutterRef}>
              ${Array.from({ length: linesCount }, (_, i) => html`<div key=${i}>${i + 1}</div>`)}
            </div>
            <textarea class="ide-code" ref=${codeRef} spellcheck="false" autocomplete="off"
              value=${code}
              onInput=${(e) => setFileContent(active, e.target.value)}
              onScroll=${(e) => { if (gutterRef.current) gutterRef.current.scrollTop = e.target.scrollTop; }}
              onKeyDown=${onKeyDown} />
          </div>

          <div class="ide-bottom">
            <div class="ide-out">
              ${!out && html`<span style="color:#6c7078">Консоль вывода. Нажми «Запустить» (Ctrl+Enter).</span>`}
              ${out && html`
                <div style="color:#8c9099;margin-bottom:6px;font-size:12px">
                  Код выхода: ${out.exit} · Время: ${out.ms} мс
                </div>
                ${out.stdout && html`<div>${out.stdout}</div>`}
                ${out.stderr && html`<div class="err">${out.stderr}</div>`}
                ${!out.stdout && !out.stderr && html`<div style="color:#6c7078">(пустой вывод)</div>`}
              `}
            </div>
            <div class="ide-stdin">
              <label>Ввод (stdin)</label>
              <textarea value=${stdin} onInput=${(e) => setStdin(e.target.value)} placeholder="Если программа читает input()…" />
            </div>
          </div>
        </div>

        ${aiReview && html`
          <div class="card" style="margin-top:14px">
            <div class="between" style="margin-bottom:8px">
              <h3 style="margin:0">Анализ кода</h3>
              <div class="row">
                <button class="btn btn-sm" onClick=${() => onAskCurator(`Вот мой код (${lang}):\n\`\`\`${lang}\n${code}\n\`\`\`\nОбъясни подробнее замечания.`)}>Обсудить с куратором</button>
                <button class="btn btn-sm btn-ghost" onClick=${() => setAiReview('')}>Скрыть</button>
              </div>
            </div>
            <${Md} src=${aiReview} />
          </div>
        `}
      `}

      ${tool === 'sheets' && html`<${SheetsView} incomingBook=${incomingBook} onConsumedBook=${() => setIncomingBook(null)} />`}
      ${tool === 'kumir' && html`<${KumirView} />`}
    </div>
  `;
}
