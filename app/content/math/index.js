// Контент «Разбор»: Профильная математика (ЕГЭ-2027, модель ФИПИ 2026–2027)
import { exam } from './exam.js';
import { bankPart1 } from './bank_part1.js';
import { bankPart2 } from './bank_part2.js';
import { moduleFoundation } from './course_foundation.js';
import { moduleGeomPart1, moduleProbPart1 } from './course_part1_geom_prob.js';
import { moduleAlgPart1, moduleFuncPart1 } from './course_part1_alg_func.js';
import { modulePart2Base } from './course_part2_a.js';
import { modulePart2Hard } from './course_part2_b.js';
import { expressCards } from './express.js';

export default {
  id: 'math',
  title: 'Профильная математика',
  version: '2026-12',
  exam,
  course: [
    moduleFoundation,
    moduleGeomPart1,
    moduleProbPart1,
    moduleAlgPart1,
    moduleFuncPart1,
    modulePart2Base,
    modulePart2Hard,
  ],
  express: expressCards,
  bank: {
    ...bankPart1,
    ...bankPart2,
  },
};
