// Проверка ответов и ГПСЧ. Чистый модуль без DOM — используется и в приложении, и в валидаторе.

export function normalize(s, keepSpaces = false) {
  let t = String(s ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/,/g, '.');
  t = keepSpaces ? t.replace(/\s+/g, ' ') : t.replace(/\s+/g, '');
  return t;
}

function sameNumberOrString(a, b) {
  if (a === b) return true;
  const na = Number(a), nb = Number(b);
  if (a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) < 1e-9;
  return false;
}

function sortChars(s) { return s.split('').sort().join(''); }

/** Возвращает { score, max, correct } */
export function checkAnswer(item, userInput) {
  const max = item.max ?? 1;
  const answers = Array.isArray(item.answer) && item.scoring !== 'pairs' ? item.answer : [item.answer];

  if (item.scoring === 'pairs') {
    const parts = normalize(userInput, true).split(' ').filter(Boolean);
    const want = item.answer.map((a) => normalize(a));
    let wrong = 0;
    want.forEach((w, i) => { if (!sameNumberOrString(parts[i] ?? '', w)) wrong++; });
    if (parts.length > want.length) wrong++;
    const score = wrong === 0 ? max : Math.max(0, max - wrong);
    return { score, max, correct: wrong === 0 };
  }

  const u = normalize(userInput);
  if (!u) return { score: 0, max, correct: false };

  if (item.scoring === 'match') {
    const w = normalize(answers[0]);
    let wrong = Math.abs(w.length - u.length);
    for (let i = 0; i < Math.min(w.length, u.length); i++) if (w[i] !== u[i]) wrong++;
    const score = wrong === 0 ? max : Math.max(0, max - wrong);
    return { score, max, correct: wrong === 0 };
  }

  for (const a of answers) {
    const w = normalize(a);
    if (item.anyOrder ? sortChars(w) === sortChars(u) : sameNumberOrString(u, w)) {
      return { score: max, max, correct: true };
    }
  }
  return { score: 0, max, correct: false };
}

// Детерминированный ГПСЧ (mulberry32)
export function makeRng(seed) {
  let a = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Материализует задачу: если это генератор — запускает его с seed. */
export function materialize(item, seed) {
  if (typeof item.gen !== 'function') return item;
  const rnd = makeRng(`${item.id}:${seed}`);
  const p = item.gen(rnd);
  return { ...p, id: `${item.id}#${seed}`, baseId: item.id, max: p.max ?? item.max };
}

export function toTestScore(scale, primary) {
  if (!scale || !scale.length) return null;
  let res = 0;
  for (const [p, t] of scale) if (primary >= p) res = t;
  return res;
}
