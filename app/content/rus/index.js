// Русский язык (ЕГЭ-2027, сверено по спецификации и демоверсии ФИПИ 2026/2027)
import { exam } from './exam.js';
import { groups } from './groups.js';
import { bankLang } from './bank_lang.js';
import { bankOrtho } from './bank_ortho.js';
import { bankPunct } from './bank_punct.js';
import { modulesM1M2 } from './course_m1_m2.js';
import { moduleM3 } from './course_m3.js';
import { moduleM4 } from './course_m4.js';
import { moduleM5 } from './course_m5.js';
import { express } from './express.js';

export default {
  id: 'rus',
  title: 'Русский язык',
  version: '2026-12',
  exam,
  course: [
    ...modulesM1M2,
    moduleM3,
    moduleM4,
    moduleM5,
  ],
  express,
  bank: {
    ...bankLang,
    ...bankOrtho,
    ...bankPunct,
  },
  groups,
};
