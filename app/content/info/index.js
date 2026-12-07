// Контент КЕГЭ по информатике («Разбор»)
import { exam } from './exam.js';
import { bank01_09 } from './bank_01_09.js';
import { bank10_18 } from './bank_10_18.js';
import { bank19_27 } from './bank_19_27.js';
import { modules1to3 } from './course_m1_m3.js';
import { modules4to5 } from './course_m4_m5.js';
import { express } from './express.js';

const bank = {
  ...bank01_09,
  ...bank10_18,
  ...bank19_27,
};

// Подмешиваем в практику каждого урока генераторы реальных задач КЕГЭ по его номерам
const course = [...modules1to3, ...modules4to5].map((mod) => ({
  ...mod,
  lessons: mod.lessons.map((l) => {
    const extra = [];
    for (const n of l.tasks || []) {
      const pool = bank[n] || [];
      for (const it of pool.slice(0, 2)) {
        extra.push({ ...it, id: `${l.id}-b-${it.id}` });
      }
    }
    return { ...l, practice: [...(l.practice || []), ...extra] };
  }),
}));

export default {
  id: 'info',
  title: 'Информатика (КЕГЭ)',
  version: '2026-12',
  exam,
  course,
  express,
  bank,
};
