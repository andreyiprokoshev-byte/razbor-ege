// Единый клиент ИИ: по умолчанию работает локальная нейросеть Ollama (gemma3:4b — текст + фото, без API-ключей).
// Также поддерживаются облачные Gemini / OpenAI API и быстрый фолбэк на локальный анализатор, если Ollama остановлена.
import { get } from './store.js';

export function aiMode() {
  const s = get('settings') || {};
  const p = s.aiProvider || 'ollama';
  if (p === 'local') return 'local';
  if ((p === 'gemini' || p === 'openai') && s.aiKey) return p;
  return 'ollama';
}

export function hasApiKey() {
  return aiMode() !== 'local';
}

export function aiLabel() {
  const s = get('settings') || {};
  const m = aiMode();
  if (m === 'ollama') return `Локальный ИИ · ${s.ollamaModel || 'gemma3:4b'}`;
  if (m === 'gemini') return `Gemini · ${s.aiModel || 'flash'}`;
  if (m === 'openai') return `API · ${s.aiModel || 'model'}`;
  return 'Быстрый поиск по базе';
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

export async function callAI({ system, messages, search = false, json = false, subj = null }) {
  return postJson('/api/ai', { system, messages, search, json, subj });
}

const CURATOR_PROMPTS = {
  math: `Ты — опытный эксперт ЕГЭ и преподаватель профильной математики.
Отвечай на русском языке: живо, понятно, без школьного занудства и воды.
Главный принцип: объясняй ПОНИМАНИЕ (почему это работает и откуда берётся формула), затем давай короткий рабочий алгоритм и типовые ловушки.
Если ученик прислал фото бланка или условие задачи — проверь каждый шаг и найди точное место ошибки.
Формулы пиши в LaTeX ($...$ и $$...$$).`,

  info: `Ты — опытный эксперт КЕГЭ по информатике (Python 3, C++, электронные таблицы LibreOffice Calc, КуМир).
Отвечай на русском языке понятно и по делу: сначала суть идеи, затем короткий чистый код на Python с пояснением каждой строчки и главные ловушки КЕГЭ (например, range, replace(..., 1), abs(x)%10, lru_cache).`,

  rus: `Ты — старший эксперт предметной комиссии ЕГЭ по русскому языку (ФИПИ).
Объясняй правила понятно, через логику языка, с короткими запоминающимися примерами.
По сочинению №27 опирайся строго на актуальные критерии ФИПИ (К1–К10, 22 балла; проблема дана в задании; при К1=0 обнуляются К2 и К3; связь между примерами выносим в отдельный абзац; в К3 запрещены аниме/манга/комиксы/игры; объём от 150 слов).`,
};

export async function askCurator(subj, messages) {
  if (aiMode() === 'local') {
    return postJson('/api/local/curator', { subj, messages });
  }
  try {
    return await callAI({ system: CURATOR_PROMPTS[subj] || CURATOR_PROMPTS.math, messages, subj });
  } catch (e) {
    const fb = await postJson('/api/local/curator', { subj, messages });
    fb.text = `> *Локальный ИИ (Ollama) сейчас недоступен (${e.message}), отвечаю из базы знаний:*\n\n` + fb.text;
    return fb;
  }
}

export async function analyzeCode({ lang, code, taskText = '', output = '' }) {
  if (aiMode() === 'local') {
    return postJson('/api/local/analyze', { lang, code, taskText, output });
  }
  const system = `Ты — эксперт КЕГЭ по информатике и код-ревьюер. Отвечай на русском, коротко и конкретно:
1. Есть ли ошибки или скрытые баги на граничных случаях?
2. Оценка сложности по времени: уложится ли на большом файле КЕГЭ?
3. Более простой или более быстрый вариант кода с объяснением почему он лучше.`;
  const prompt = [`Язык: ${lang}`, taskText ? `Условие задачи:\n${taskText}` : '', `Код ученика:\n\`\`\`${lang}\n${code}\n\`\`\``, output ? `Вывод:\n${output}` : ''].filter(Boolean).join('\n\n');
  try {
    return await callAI({ system, messages: [{ role: 'user', text: prompt }] });
  } catch {
    return postJson('/api/local/analyze', { lang, code, taskText, output });
  }
}

export async function gradeMathTask({ taskNum, item, images, textSolution }) {
  if (aiMode() === 'local') {
    return postJson('/api/local/grade-math', { taskNum, item, textSolution, hasImages: Boolean(images?.length) });
  }
  const system = `Ты — старший эксперт ЕГЭ по профильной математике (ФИПИ). Проверь решение задания №${taskNum} (макс ${item.max} б.) строго по критериям. Если приложено фото бланка — внимательно прочитай рукописное решение.
Верни ТОЛЬКО JSON вида: {"score": число 0..${item.max}, "max": ${item.max}, "verdict": "итог в 1 строку", "feedback": "подробный разбор в Markdown на русском"}`;
  const prompt = `Условие №${taskNum}:\n${item.q}\n\nКритерии:\n${item.criteria || ''}\n\nЭталон:\n${item.solution || ''}\n\n${textSolution ? `Решение ученика:\n${textSolution}` : 'Решение ученика на прикреплённом фото бланка.'}`;
  try {
    const res = await callAI({ system, messages: [{ role: 'user', text: prompt, images }], json: true });
    return safeJson(res.text, item.max);
  } catch {
    return postJson('/api/local/grade-math', { taskNum, item, textSolution, hasImages: Boolean(images?.length) });
  }
}

export async function gradeEssay({ sourceText, author, task27, essayText, images, wordCount }) {
  if (aiMode() === 'local') {
    return postJson('/api/local/grade-essay', { sourceText, task27, essayText, hasImages: Boolean(images?.length) });
  }
  const system = `Ты — старший эксперт ЕГЭ по русскому языку (ФИПИ). Проверь сочинение №27 строго по критериям К1–К10 (максимум 22 балла; объём от 150 слов, <70 слов = 0 баллов; при К1=0 обнуляются К2 и К3; в К3 запрещены аниме, манга, комиксы, компьютерные игры).
Верни ТОЛЬКО JSON вида:
{"score": число 0..22, "max": 22, "criteria": [{"id":"К1","name":"Позиция автора","score":1,"max":1,"note":"коротко"}, ... до К10], "feedback": "подробный разбор ошибок и советы в Markdown на русском"}`;
  const prompt = [`Исходный текст (${author || ''}):\n${sourceText}`, `Проблема: ${task27.problem}`, `Эталонная позиция автора: ${task27.position}`, wordCount ? `Объём: ${wordCount} слов.` : 'Сочинение на фото рукописного листа — прочитай его и оцени.', essayText ? `Сочинение ученика:\n${essayText}` : ''].filter(Boolean).join('\n\n');
  try {
    const res = await callAI({ system, messages: [{ role: 'user', text: prompt, images }], json: true });
    return safeJson(res.text, 22);
  } catch {
    return postJson('/api/local/grade-essay', { sourceText, task27, essayText, hasImages: Boolean(images?.length) });
  }
}

export async function gradeInfoCode({ taskNum, item, code, lang, studentAnswer }) {
  if (aiMode() === 'local') {
    return postJson('/api/local/analyze', { lang: lang || 'python', code, taskText: item?.q || '', output: `Ответ ученика: ${studentAnswer || '(пусто)'}` });
  }
  const system = `Ты — эксперт КЕГЭ по информатике. Разбери код ученика для №${taskNum}: найди ошибки, оцени сложность и предложи лучший вариант. Отвечай на русском в Markdown.`;
  const prompt = `№${taskNum}:\n${item.q}\nОтвет ученика: ${studentAnswer || '(пусто)'}\nВерный ответ: ${Array.isArray(item.answer) ? item.answer.join(' ') : item.answer}\n\`\`\`${lang}\n${code}\n\`\`\``;
  try {
    return await callAI({ system, messages: [{ role: 'user', text: prompt }] });
  } catch {
    return postJson('/api/local/analyze', { lang: lang || 'python', code, taskText: item?.q || '' });
  }
}

export async function checkFipiUpdates(currentVersions) {
  if (aiMode() === 'gemini') {
    const today = new Date().toISOString().slice(0, 10);
    const system = `Ты — методист ФИПИ. Сегодня ${today}. Проверь актуальные демоверсии ФИПИ ЕГЭ. Верни JSON: {"checkedAt":"${today}","summary":"...","changes":[{"id":"slug","subject":"math|info|rus","tasks":[7],"severity":"info|important","title":"...","details":"...","patchNote":"..."}]}`;
    try {
      const res = await callAI({ system, messages: [{ role: 'user', text: 'Проверь актуальные изменения ФИПИ ЕГЭ 2026/2027.' }], search: true });
      const m = res.text.match(/\{[\s\S]*\}/);
      const parsed = m ? JSON.parse(m[0]) : { checkedAt: today, summary: res.text.slice(0, 300), changes: [] };
      parsed.sources = res.sources || [];
      return parsed;
    } catch { /* fallback below */ }
  }
  return postJson('/api/local/updates', { currentVersions });
}

function safeJson(text, max) {
  try {
    const m = text.match(/\{[\s\S]*\}/);
    const obj = JSON.parse(m ? m[0] : text);
    obj.score = Math.max(0, Math.min(max, Number(obj.score) || 0));
    obj.max = max;
    return obj;
  } catch {
    return { score: 0, max, verdict: 'Ответ получен в свободной форме', feedback: text };
  }
}
