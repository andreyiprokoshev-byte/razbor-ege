// Единый клиент ИИ: по умолчанию работает встроенный ЛОКАЛЬНЫЙ АГЕНТ (без API-ключей).
// Если в Настройках задан API-ключ (Gemini / OpenAI), используется облачный ИИ с автоматическим фолбэком на локального агента.
import { get } from './store.js';

export function hasApiKey() {
  const s = get('settings') || {};
  return Boolean(s.aiKey && s.aiProvider !== 'local');
}

async function postJson(url, body) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `Ошибка ${r.status}`);
  return data;
}

export async function callAI({ system, messages, search = false, json = false }) {
  return postJson('/api/ai', { system, messages, search, json });
}

const CURATOR_PROMPTS = {
  math: `Ты — опытный эксперт ЕГЭ и преподаватель профильной математики. Объясняй просто, живо, без канцелярита и воды. Сначала понимание (откуда формула), затем алгоритм. Формулы в LaTeX ($...$). Без эмодзи.`,
  info: `Ты — опытный эксперт КЕГЭ по информатике (Python, C++, Calc, КуМир). Объясняй идею алгоритма, чистый код и пограничные случаи. Без воды и эмодзи.`,
  rus: `Ты — старший эксперт ЕГЭ по русскому языку (ФИПИ). Объясняй через логику языка. По сочинению №27 опирайся строго на К1–К10 (22 балла, от 150 слов, без аниме/комиксов/игр в К3). Без эмодзи.`,
};

export async function askCurator(subj, messages) {
  if (!hasApiKey()) {
    return postJson('/api/local/curator', { subj, messages });
  }
  try {
    return await callAI({ system: CURATOR_PROMPTS[subj] || CURATOR_PROMPTS.math, messages });
  } catch {
    return postJson('/api/local/curator', { subj, messages });
  }
}

export async function analyzeCode({ lang, code, taskText = '', output = '' }) {
  if (!hasApiKey()) {
    return postJson('/api/local/analyze', { lang, code, taskText, output });
  }
  const system = `Ты — эксперт КЕГЭ по информатике и ревьюер кода. Найди ошибки, оцени сложность и предложи более рациональный вариант. Без воды и эмодзи.`;
  const prompt = [`Язык: ${lang}`, taskText ? `Задача:\n${taskText}` : '', `Код:\n\`\`\`${lang}\n${code}\n\`\`\``, output ? `Вывод:\n${output}` : ''].filter(Boolean).join('\n\n');
  try {
    return await callAI({ system, messages: [{ role: 'user', text: prompt }] });
  } catch {
    return postJson('/api/local/analyze', { lang, code, taskText, output });
  }
}

export async function gradeMathTask({ taskNum, item, images, textSolution }) {
  if (!hasApiKey()) {
    return postJson('/api/local/grade-math', { taskNum, item, textSolution, hasImages: Boolean(images?.length) });
  }
  const system = `Ты — старший эксперт ЕГЭ по профильной математике. Проверь №${taskNum} строго по критериям ФИПИ (макс ${item.max} б.). Верни JSON: {"score":0..${item.max},"max":${item.max},"verdict":"...","feedback":"Markdown"}`;
  const prompt = `Условие №${taskNum}:\n${item.q}\n\nКритерии:\n${item.criteria || ''}\n\nЭталон:\n${item.solution || ''}\n\n${textSolution ? `Запись ученика:\n${textSolution}` : 'Решение на фото бланка.'}`;
  try {
    const res = await callAI({ system, messages: [{ role: 'user', text: prompt, images }], json: true });
    return safeJson(res.text, item.max);
  } catch {
    return postJson('/api/local/grade-math', { taskNum, item, textSolution, hasImages: Boolean(images?.length) });
  }
}

export async function gradeEssay({ sourceText, author, task27, essayText, images, wordCount }) {
  if (!hasApiKey()) {
    return postJson('/api/local/grade-essay', { sourceText, task27, essayText, hasImages: Boolean(images?.length) });
  }
  const system = `Ты — старший эксперт ЕГЭ по русскому (ФИПИ). Проверь сочинение №27 по К1–К10 (макс 22 б., объём от 150 слов, при К1=0 обнуляются К2 и К3, без аниме/комиксов/игр в К3). Верни JSON: {"score":0..22,"max":22,"criteria":[{"id":"К1","name":"Позиция автора","score":1,"max":1,"note":"..."}],"feedback":"Markdown"}`;
  const prompt = [`Текст (${author || ''}):\n${sourceText}`, `Проблема: ${task27.problem}`, `Эталон позиции: ${task27.position}`, wordCount ? `Слов: ${wordCount}` : 'Сочинение на фото.', essayText ? `Сочинение:\n${essayText}` : ''].filter(Boolean).join('\n\n');
  try {
    const res = await callAI({ system, messages: [{ role: 'user', text: prompt, images }], json: true });
    return safeJson(res.text, 22);
  } catch {
    return postJson('/api/local/grade-essay', { sourceText, task27, essayText, hasImages: Boolean(images?.length) });
  }
}

export async function gradeInfoCode({ taskNum, item, code, lang, studentAnswer }) {
  if (!hasApiKey()) {
    return postJson('/api/local/analyze', { lang: lang || 'python', code, taskText: item?.q || '', output: `Ответ ученика: ${studentAnswer || '(пусто)'}` });
  }
  const system = `Ты — эксперт КЕГЭ по информатике. Разбери код для №${taskNum}: ошибки, сложность, лучший вариант. Markdown.`;
  const prompt = `№${taskNum}:\n${item.q}\nОтвет ученика: ${studentAnswer || '(пусто)'}\nВерный ответ: ${Array.isArray(item.answer) ? item.answer.join(' ') : item.answer}\n\`\`\`${lang}\n${code}\n\`\`\``;
  try {
    return await callAI({ system, messages: [{ role: 'user', text: prompt }] });
  } catch {
    return postJson('/api/local/analyze', { lang: lang || 'python', code, taskText: item?.q || '' });
  }
}

export async function checkFipiUpdates(currentVersions) {
  if (!hasApiKey()) {
    return postJson('/api/local/updates', { currentVersions });
  }
  const today = new Date().toISOString().slice(0, 10);
  const system = `Ты — методист ФИПИ. Сегодня ${today}. Проверь актуальные демоверсии ФИПИ ЕГЭ (математика, информатика, русский). Верни JSON: {"checkedAt":"${today}","summary":"...","changes":[{"id":"slug","subject":"math|info|rus","tasks":[7],"severity":"info|important","title":"...","details":"...","patchNote":"..."}]}`;
  try {
    const res = await callAI({ system, messages: [{ role: 'user', text: 'Проверь актуальные изменения ФИПИ ЕГЭ 2026/2027.' }], search: true });
    const m = res.text.match(/\{[\s\S]*\}/);
    const parsed = m ? JSON.parse(m[0]) : { checkedAt: today, summary: res.text.slice(0, 300), changes: [] };
    parsed.sources = res.sources || [];
    return parsed;
  } catch {
    return postJson('/api/local/updates', { currentVersions });
  }
}

function safeJson(text, max) {
  try {
    const m = text.match(/\{[\s\S]*\}/);
    const obj = JSON.parse(m ? m[0] : text);
    obj.score = Math.max(0, Math.min(max, Number(obj.score) || 0));
    obj.max = max;
    return obj;
  } catch {
    return { score: 0, max, verdict: 'Не удалось разобрать ответ', feedback: text };
  }
}
