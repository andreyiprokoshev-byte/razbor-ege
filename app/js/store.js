// Хранилище: всё состояние живёт на сервере (SQLite), здесь — кэш + автосохранение.
import { useEffect, useState } from './lib.js';

const state = {};
const listeners = new Set();
const timers = {};
export let saveStatus = 'saved';

export async function loadState() {
  const r = await fetch('/api/state');
  Object.assign(state, await r.json());
  for (const [k, v] of Object.entries(DEFAULTS)) if (state[k] === undefined) state[k] = structuredClone(v);
}

const DEFAULTS = {
  settings: { aiProvider: 'ollama', ollamaModel: 'gemma3:4b', ollamaUrl: 'http://127.0.0.1:11434', aiModel: 'gemini-flash-latest', aiKey: '', aiBaseUrl: '', runTimeout: 20, name: '', examDates: {} },
  progress: { math: {}, info: {}, rus: {} },
  chats: { math: [], info: [], rus: [] },
  mocks: [],
  homeworks: [],
  updates: { lastCheck: 0, items: [], seen: [] },
  ide: { files: null, active: null, lang: 'python' },
  sheets: { book: null },
};

export function get(key) { return state[key]; }

/** Изменить ключ: mutate(draft) — мутирует копию; сохраняется с задержкой. */
export function update(key, mutate) {
  const draft = state[key] === undefined ? {} : state[key];
  const res = mutate(draft);
  state[key] = res === undefined ? draft : res;
  scheduleSave(key);
  emit();
}

export function set(key, value) { state[key] = value; scheduleSave(key); emit(); }

function scheduleSave(key) {
  saveStatus = 'saving';
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => flush(key), 400);
}

export async function flush(key) {
  try {
    await fetch('/api/state/' + key, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state[key]) });
    saveStatus = Object.values(timers).length ? 'saved' : 'saved';
  } catch (e) {
    saveStatus = 'error';
  }
  emit();
}

export function flushAll() { for (const k of Object.keys(timers)) { clearTimeout(timers[k]); flush(k); } }
window.addEventListener('beforeunload', () => {
  for (const k of Object.keys(timers)) {
    navigator.sendBeacon?.('/api/state/' + k); // fallback; основное сохранение уже прошло по таймеру
  }
});

function emit() { for (const l of listeners) l(); }

export function useStore() {
  const [, setN] = useState(0);
  useEffect(() => {
    const l = () => setN((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return state;
}

// ---------- прогресс ----------
export function lessonProgress(subj, lessonId) {
  return state.progress?.[subj]?.lessons?.[lessonId] || null;
}

export function recordAttempt(subj, lessonId, itemId, tasks, answer, result) {
  update('progress', (p) => {
    p[subj] ||= {};
    const s = p[subj];
    s.lessons ||= {};
    const L = (s.lessons[lessonId] ||= { practice: {}, opened: Date.now() });
    const prev = L.practice[itemId];
    L.practice[itemId] = { answer, correct: result.correct, score: result.score, at: Date.now(), tries: (prev?.tries || 0) + 1 };
    s.tasks ||= {};
    for (const n of tasks || []) {
      const t = (s.tasks[n] ||= { tries: 0, correct: 0 });
      t.tries++; if (result.correct) t.correct++;
    }
    s.lastActivity = Date.now();
  });
}

export function markLesson(subj, lessonId, patch) {
  update('progress', (p) => {
    p[subj] ||= {};
    p[subj].lessons ||= {};
    p[subj].lessons[lessonId] = { practice: {}, ...(p[subj].lessons[lessonId] || {}), ...patch };
    p[subj].lastLesson = lessonId;
    p[subj].lastActivity = Date.now();
  });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
