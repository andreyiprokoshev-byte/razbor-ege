// Валидатор контента: node tools/validate.mjs math|info|rus
import { checkAnswer, materialize } from '../app/js/check.js';

const subj = process.argv[2];
if (!subj) { console.error('usage: node tools/validate.mjs <math|info|rus>'); process.exit(2); }
const mod = await import(`../app/content/${subj}/index.js`);
const c = mod.default;
const errors = [];
const warn = [];
const err = (m) => errors.push(m);

if (c.id !== subj) err(`id должен быть "${subj}"`);
for (const k of ['title', 'version', 'exam', 'course', 'express', 'bank']) if (!c[k]) err(`нет поля ${k}`);
const ex = c.exam || {};
if (!ex.durationMin || !ex.maxPrimary || !Array.isArray(ex.tasks)) err('exam: нужны durationMin, maxPrimary, tasks');
const sumMax = (ex.tasks || []).reduce((s, t) => s + t.max, 0);
if (sumMax !== ex.maxPrimary) err(`сумма max заданий ${sumMax} != maxPrimary ${ex.maxPrimary}`);

const ids = new Set();
const uid = (id, where) => { if (!id) err(`нет id: ${where}`); else if (ids.has(id)) err(`дубль id ${id}`); else ids.add(id); };

function checkItem(it, where) {
  uid(it.id, where);
  const runs = typeof it.gen === 'function' ? 25 : 1;
  for (let s = 0; s < runs; s++) {
    let p;
    try { p = materialize(it, s); } catch (e) { err(`${where} ${it.id}: генератор упал: ${e.message}`); return; }
    if (!p.q && !p.problem) err(`${where} ${it.id}: нет q`);
    const isFull = p.criteria || p.problem;
    if (!isFull) {
      if (p.answer === undefined || p.answer === null || p.answer === '') { err(`${where} ${it.id}: нет answer`); continue; }
      const a0 = Array.isArray(p.answer) ? (p.scoring === 'pairs' ? p.answer.join(' ') : p.answer[0]) : p.answer;
      const r = checkAnswer(p, a0);
      if (!r.correct) err(`${where} ${it.id}: собственный ответ не проходит проверку (${a0})`);
      if (/NaN|undefined|Infinity/.test(String(a0))) err(`${where} ${it.id}: плохой ответ ${a0}`);
      if (typeof p.gen !== 'function' && String(a0).match(/\.\d{7,}/)) warn.push(`${where} ${it.id}: длинная дробь ${a0}`);
      if (!p.solution) warn.push(`${where} ${it.id}: нет solution`);
    }
  }
}

let lessons = 0, practice = 0;
for (const m of c.course || []) {
  uid(m.id, 'module');
  for (const l of m.lessons || []) {
    uid(l.id, 'lesson'); lessons++;
    if (!l.theory) err(`урок ${l.id}: нет theory`);
    for (const p of l.practice || []) { checkItem(p, `урок ${l.id}`); practice++; }
  }
}
for (const x of c.express || []) { uid(x.id, 'express'); if (!x.md) err(`express ${x.id}: нет md`); }
let bankCount = 0;
for (const [n, arr] of Object.entries(c.bank || {})) for (const it of arr) { checkItem(it, `bank[${n}]`); bankCount++; }
for (const g of c.groups || []) {
  uid(g.id, 'group');
  if (!g.context) err(`группа ${g.id}: нет context`);
  for (const [n, it] of Object.entries(g.items || {})) checkItem(it, `group ${g.id}[${n}]`);
}
// покрытие пробника
for (const t of ex.tasks || []) {
  const inBank = (c.bank?.[t.n] || []).length;
  const inGroups = (c.groups || []).filter((g) => g.items?.[t.n]).length;
  if (!inBank && !inGroups) err(`для задания №${t.n} нет ни одной задачи в банке/группах — пробник не собрать`);
}

console.log(`${subj}: модулей ${c.course?.length}, уроков ${lessons}, задач в уроках ${practice}, в банке ${bankCount}, групп ${(c.groups || []).length}, экспресс ${(c.express || []).length}`);
warn.slice(0, 30).forEach((w) => console.log('WARN', w));
if (errors.length) { errors.forEach((e) => console.log('ERROR', e)); process.exit(1); }
console.log('OK');
