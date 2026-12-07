// Банк заданий части 1 (№1–12): генераторы с вычисляемыми точными ответами
import { randInt, pick, gcd, fmt, signed } from './helpers.js';

export const bankPart1 = {
  // №1. Планиметрия
  1: [
    {
      id: 'm-1-gen-inscribed',
      gen: (rnd) => {
        const diff = randInt(rnd, 18, 72);
        const ans = diff;
        return {
          q: `Центральный угол на $${diff}^\\circ$ больше острого вписанного угла, опирающегося на ту же дугу окружности. Найдите вписанный угол. Ответ дайте в градусах.`,
          answer: String(ans),
          solution: `Пусть вписанный угол равен $x$. Центральный угол, опирающийся на ту же дугу, в $2$ раза больше вписанного, то есть равен $2x$. По условию $2x - x = ${diff}^\\circ$, откуда $x = ${ans}^\\circ$.`,
        };
      },
    },
    {
      id: 'm-1-gen-right-tri',
      gen: (rnd) => {
        const triples = [
          [3, 4, 5],
          [5, 12, 13],
          [8, 15, 17],
          [7, 24, 25],
        ];
        const [a0, b0, c0] = pick(rnd, triples);
        const k = randInt(rnd, 1, 4);
        const c = c0 * k;
        const bc = a0 * k;
        const ac = b0 * k;
        return {
          q: `В треугольнике $ABC$ угол $C$ равен $90^\\circ$, гипотенуза $AB = ${c}$, а $\\sin A = \\frac{${a0}}{${c0}}$. Найдите катет $AC$.`,
          answer: String(ac),
          solution: `По определению синуса $\\sin A = \\frac{BC}{AB}$, откуда $BC = ${c} \\cdot \\frac{${a0}}{${c0}} = ${bc}$. По теореме Пифагора $AC = \\sqrt{AB^2 - BC^2} = \\sqrt{${c}^2 - ${bc}^2} = ${ac}$.`,
        };
      },
    },
    {
      id: 'm-1-gen-circum-quad',
      gen: (rnd) => {
        const ab = randInt(rnd, 6, 22);
        const cd = randInt(rnd, 8, 24);
        const sum = ab + cd;
        const bc = randInt(rnd, 4, sum - 4);
        const ad = sum - bc;
        return {
          q: `Четырёхугольник $ABCD$ описан около окружности. Известно, что $AB = ${ab}$, $BC = ${bc}$, $CD = ${cd}$. Найдите сторону $AD$.`,
          answer: String(ad),
          solution: `В описанном около окружности четырёхугольнике суммы длин противоположных сторон равны: $AB + CD = BC + AD$. Значит, $AD = ${ab} + ${cd} - ${bc} = ${ad}$.`,
        };
      },
    },
  ],

  // №2. Векторы
  2: [
    {
      id: 'm-2-gen-dot',
      gen: (rnd) => {
        const x1 = randInt(rnd, -8, 9);
        const y1 = randInt(rnd, -8, 9);
        const x2 = randInt(rnd, -8, 9);
        const y2 = randInt(rnd, -8, 9);
        const x3 = randInt(rnd, -6, 6);
        const y3 = randInt(rnd, -6, 6);
        const ans = x1 * (x2 + x3) + y1 * (y2 + y3);
        return {
          q: `Даны векторы $\\vec{a}(${x1};\\, ${y1})$, $\\vec{b}(${x2};\\, ${y2})$ и $\\vec{c}(${x3};\\, ${y3})$. Найдите скалярное произведение $\\vec{a} \\cdot (\\vec{b} + \\vec{c})$.`,
          answer: String(ans),
          solution: `Сначала найдём координаты суммы: $\\vec{b} + \\vec{c} = (${x2 + x3};\\, ${y2 + y3})$. Тогда скалярное произведение равно $${x1} \\cdot (${x2 + x3}) + (${y1}) \\cdot (${y2 + y3}) = ${ans}$.`,
        };
      },
    },
    {
      id: 'm-2-gen-len',
      gen: (rnd) => {
        const triples = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [8, 15, 17],
          [9, 12, 15],
        ];
        const [dx, dy, len] = pick(rnd, triples);
        const sx = pick(rnd, [-1, 1]) * dx;
        const sy = pick(rnd, [-1, 1]) * dy;
        const x1 = randInt(rnd, -7, 7);
        const y1 = randInt(rnd, -7, 7);
        const x2 = sx - x1;
        const y2 = sy - y1;
        return {
          q: `Даны векторы $\\vec{a}(${x1};\\, ${y1})$ и $\\vec{b}(${x2};\\, ${y2})$. Найдите длину вектора $\\vec{a} + \\vec{b}$.`,
          answer: String(len),
          solution: `Координаты суммы векторов: $\\vec{a} + \\vec{b} = (${sx};\\, ${sy})$. Длина вектора равна $\\sqrt{(${sx})^2 + (${sy})^2} = \\sqrt{${sx * sx + sy * sy}} = ${len}$.`,
        };
      },
    },
    {
      id: 'm-2-gen-perp',
      gen: (rnd) => {
        const y1 = pick(rnd, [2, 3, 4, 5, -2, -3, -4, -5]);
        const y0 = randInt(rnd, -9, 9);
        const x2 = pick(rnd, [1, 2, 3, -1, -2, -3]);
        const x1 = -Math.round((y1 * y0) / x2);
        // гарантируем целочисленность и ненулевые векторы
        const realX1 = y1 * randInt(rnd, 1, 4) * pick(rnd, [-1, 1]);
        const realX2 = randInt(rnd, 1, 5) * pick(rnd, [-1, 1]);
        const realY0 = -(realX1 * realX2) / y1;
        return {
          q: `Векторы $\\vec{a}(${realX1};\\, ${y1})$ и $\\vec{b}(${realX2};\\, y_0)$ перпендикулярны. Найдите $y_0$.`,
          answer: fmt(realY0),
          solution: `Векторы перпендикулярны тогда и только тогда, когда их скалярное произведение равно нулю: $${realX1} \\cdot (${realX2}) + (${y1}) \\cdot y_0 = 0$, откуда $y_0 = \\frac{${-realX1 * realX2}}{${y1}} = ${fmt(realY0)}$.`,
        };
      },
    },
  ],

  // №3. Стереометрия
  3: [
    {
      id: 'm-3-gen-cyl-pour',
      gen: (rnd) => {
        const k = pick(rnd, [2, 3, 4, 5]);
        const h2 = randInt(rnd, 2, 12);
        const h1 = h2 * k * k;
        return {
          q: `В цилиндрический сосуд налили жидкость до уровня $${h1}$ см. На какой высоте окажется уровень жидкости, если её перелить в другой цилиндрический сосуд, у которого радиус основания в $${k}$ раза больше, чем у первого? Ответ дайте в сантиметрах.`,
          answer: String(h2),
          solution: `Объём жидкости сохраняется: $V = \\pi R^2 h_1 = \\pi (kR)^2 h_2$. Отсюда $h_2 = \\frac{h_1}{k^2} = \\frac{${h1}}{${k * k}} = ${h2}$ см.`,
        };
      },
    },
    {
      id: 'm-3-gen-prism-cut',
      gen: (rnd) => {
        const vSmall = randInt(rnd, 4, 25);
        const vBig = vSmall * 4;
        return {
          q: `Через среднюю линию основания треугольной призмы, объём которой равен $${vBig}$, проведена плоскость, параллельная боковому ребру. Найдите объём отсечённой треугольной призмы.`,
          answer: String(vSmall),
          solution: `Средняя линия отсекает от треугольника основания подобный треугольник с коэффициентом подобия $\\frac{1}{2}$, значит его площадь в $2^2 = 4$ раза меньше. Высота призмы не меняется, поэтому объём отсечённой призмы равен $\\frac{${vBig}}{4} = ${vSmall}$.`,
        };
      },
    },
    {
      id: 'm-3-gen-cone-cyl',
      gen: (rnd) => {
        const vCone = randInt(rnd, 7, 45);
        const vCyl = 3 * vCone;
        return {
          q: `Цилиндр и конус имеют общие основание и высоту. Объём цилиндра равен $${vCyl}$. Найдите объём конуса.`,
          answer: String(vCone),
          solution: `Объём цилиндра $V_{\\text{цил}} = S_{\\text{осн}} h$, а объём конуса с теми же основанием и высотой $V_{\\text{кон}} = \\frac{1}{3} S_{\\text{осн}} h = \\frac{1}{3} V_{\\text{цил}} = \\frac{${vCyl}}{3} = ${vCone}$.`,
        };
      },
    },
  ],

  // №4. Начала теории вероятностей
  4: [
    {
      id: 'm-4-gen-classic',
      gen: (rnd) => {
        const total = pick(rnd, [20, 25, 40, 50, 80, 100]);
        const bad = randInt(rnd, 2, Math.floor(total / 4));
        const good = total - bad;
        const p = good / total;
        return {
          q: `В сборнике билетов по биологии всего $${total}$ билетов, в $${bad}$ из них встречается вопрос о грибах. Найдите вероятность того, что в случайно выбранном на экзамене билете школьнику НЕ достанется вопроса о грибах.`,
          answer: fmt(p),
          solution: `Билетов без вопроса о грибах: $${total} - ${bad} = ${good}$. Вероятность равна $\\frac{${good}}{${total}} = ${fmt(p)}$.`,
        };
      },
    },
    {
      id: 'm-4-gen-coins',
      gen: (rnd) => {
        const k = pick(rnd, [1, 2, 3]);
        const combs = [1, 4, 6, 4, 1];
        const fav = combs[k];
        const p = fav / 16;
        return {
          q: `Симметричную монету бросают $4$ раза. Найдите вероятность того, что орёл выпадет ровно $${k}$ раз(а).`,
          answer: fmt(p),
          solution: `Всего равновозможных исходов $2^4 = 16$. Число способов выбрать $${k}$ бросков из $4$ для орла равно $C_4^{${k}} = ${fav}$. Искомая вероятность: $\\frac{${fav}}{16} = ${fmt(p)}$.`,
        };
      },
    },
    {
      id: 'm-4-gen-taxi',
      gen: (rnd) => {
        const total = pick(rnd, [20, 25, 40, 50]);
        const yellow = randInt(rnd, 3, Math.floor(total / 2));
        const black = randInt(rnd, 2, total - yellow - 2);
        const green = total - yellow - black;
        const p = yellow / total;
        return {
          q: `В фирме такси в данный момент свободно $${total}$ машин: $${black}$ чёрных, $${yellow}$ жёлтых и $${green}$ зелёных. По вызову выехала одна из машин, случайно оказавшаяся ближе всего к заказчику. Найдите вероятность того, что к нему приедет жёлтое такси.`,
          answer: fmt(p),
          solution: `Благоприятных исходов $${yellow}$, всего исходов $${total}$. Вероятность равна $\\frac{${yellow}}{${total}} = ${fmt(p)}$.`,
        };
      },
    },
  ],

  // №5. Вероятности сложных событий
  5: [
    {
      id: 'm-5-gen-at-least-one',
      gen: (rnd) => {
        const p1 = randInt(rnd, 2, 8) / 10;
        const p2 = randInt(rnd, 2, 8) / 10;
        const ans = 1 - (1 - p1) * (1 - p2);
        return {
          q: `В торговом центре два одинаковых автомата продают кофе. Вероятность того, что к концу дня в первом автомате закончится кофе, равна $${fmt(p1)}$, во втором — $${fmt(p2)}$. Автоматы работают независимо друг от друга. Найдите вероятность того, что к концу дня кофе закончится хотя бы в одном из автоматов.`,
          answer: fmt(ans),
          solution: `Удобнее перейти к противоположному событию — кофе останется в обоих автоматах. Его вероятность: $(1 - ${fmt(p1)})(1 - ${fmt(p2)}) = ${fmt(1 - p1)} \\cdot ${fmt(1 - p2)} = ${fmt((1 - p1) * (1 - p2))}$. Тогда искомая вероятность равна $1 - ${fmt((1 - p1) * (1 - p2))} = ${fmt(ans)}$.`,
        };
      },
    },
    {
      id: 'm-5-gen-total-prob',
      gen: (rnd) => {
        const w1 = pick(rnd, [20, 30, 40, 60, 70, 80]);
        const w2 = 100 - w1;
        const b1 = pick(rnd, [1, 2, 3, 4, 5]);
        const b2 = pick(rnd, [1, 2, 3, 4, 5]);
        const ans = (w1 * b1 + w2 * b2) / 10000;
        return {
          q: `Две фабрики выпускают одинаковые стёкла для автомобильных фар. Первая фабрика выпускает $${w1}\\%$ этих стёкол, вторая — $${w2}\\%$. Первая фабрика выпускает $${b1}\\%$ бракованных стёкол, а вторая — $${b2}\\%$. Найдите вероятность того, что случайно купленное в магазине стекло окажется бракованным.`,
          answer: fmt(ans),
          solution: `По формуле полной вероятности: $P = ${fmt(w1 / 100)} \\cdot ${fmt(b1 / 100)} + ${fmt(w2 / 100)} \\cdot ${fmt(b2 / 100)} = ${fmt((w1 * b1) / 10000)} + ${fmt((w2 * b2) / 10000)} = ${fmt(ans)}$.`,
        };
      },
    },
    {
      id: 'm-5-gen-biathlon',
      gen: (rnd) => {
        const p = pick(rnd, [0.5, 0.6, 0.7, 0.8]);
        const q = Number((1 - p).toFixed(2));
        const ans = p * p * q;
        return {
          q: `Биатлонист три раза стреляет по мишеням. Вероятность попадания в мишень при одном выстреле равна $${fmt(p)}$. Найдите вероятность того, что биатлонист первые два раза попал в мишень, а третий раз промахнулся.`,
          answer: fmt(ans),
          solution: `Выстрелы независимы. Вероятность промаха равна $1 - ${fmt(p)} = ${fmt(q)}$. Нужная последовательность «попал, попал, промахнулся» имеет вероятность $${fmt(p)} \\cdot ${fmt(p)} \\cdot ${fmt(q)} = ${fmt(ans)}$.`,
        };
      },
    },
  ],

  // №6. Простейшие уравнения
  6: [
    {
      id: 'm-6-gen-exp',
      gen: (rnd) => {
        const base = pick(rnd, [2, 3, 5]);
        const pow = base === 2 ? randInt(rnd, 3, 6) : randInt(rnd, 2, 4);
        const rhs = Math.pow(base, pow);
        const k = pick(rnd, [1, 2]);
        const x = randInt(rnd, -5, 8);
        const b = pow - k * x;
        const expr = k === 1 ? `x ${signed(b)}` : `${k}x ${signed(b)}`;
        return {
          q: `Решите уравнение $${base}^{${expr.trim()}} = ${rhs}$.`,
          answer: String(x),
          solution: `Представим правую часть как степень числа $${base}$: $${rhs} = ${base}^{${pow}}$. Приравниваем показатели: $${expr.trim()} = ${pow}$, откуда $x = ${x}$.`,
        };
      },
    },
    {
      id: 'm-6-gen-log',
      gen: (rnd) => {
        const base = pick(rnd, [2, 3, 4, 5]);
        const c = base <= 3 ? randInt(rnd, 2, 4) : randInt(rnd, 1, 3);
        const val = Math.pow(base, c);
        const k = pick(rnd, [1, 2, -1]);
        const x = randInt(rnd, -6, 10);
        const b = val - k * x;
        const inner = k === 1 ? `x ${signed(b)}` : k === -1 ? `-x ${signed(b)}` : `${k}x ${signed(b)}`;
        return {
          q: `Решите уравнение $\\log_{${base}}(${inner.trim()}) = ${c}$.`,
          answer: String(x),
          solution: `По определению логарифма $${inner.trim()} = ${base}^{${c}} = ${val}$ (правая часть положительна, значит ОДЗ выполняется автоматически). Решая линейное уравнение, получаем $x = ${x}$.`,
        };
      },
    },
    {
      id: 'm-6-gen-sqrt',
      gen: (rnd) => {
        const c = randInt(rnd, 3, 9);
        const sq = c * c;
        const k = pick(rnd, [2, 3, 4, 5]);
        const x = randInt(rnd, -4, 9);
        const b = sq - k * x;
        return {
          q: `Решите уравнение $\\sqrt{${k}x ${signed(b)}} = ${c}$.`,
          answer: String(x),
          solution: `Правая часть положительна, возводим обе части в квадрат: $${k}x ${signed(b)} = ${sq}$, откуда $${k}x = ${sq - b}$ и $x = ${x}$.`,
        };
      },
    },
  ],

  // №7. Вычисления и преобразования
  7: [
    {
      id: 'm-7-gen-trig',
      gen: (rnd) => {
        const sinVal = pick(rnd, [0.6, 0.8]);
        const cosAbs = sinVal === 0.6 ? 0.8 : 0.6;
        const mult = pick(rnd, [5, 10, 15, 20]);
        const quad = pick(rnd, [2, 3]);
        const cosVal = -cosAbs; // и во II, и в III четверти cos < 0
        const sinSigned = quad === 2 ? sinVal : -sinVal;
        const interval = quad === 2 ? `\\left(\\frac{\\pi}{2};\\, \\pi\\right)` : `\\left(\\pi;\\, \\frac{3\\pi}{2}\\right)`;
        const ans = mult * cosVal;
        return {
          q: `Найдите $${mult}\\cos\\alpha$, если $\\sin\\alpha = ${fmt(sinSigned)}$ и $\\alpha \\in ${interval}$.`,
          answer: fmt(ans),
          solution: `Из основного тригонометрического тождества $|\\cos\\alpha| = \\sqrt{1 - \\sin^2\\alpha} = \\sqrt{1 - ${fmt(sinVal * sinVal)}} = ${fmt(cosAbs)}$. В заданной четверти косинус отрицателен, значит $\\cos\\alpha = ${fmt(cosVal)}$, а $${mult}\\cos\\alpha = ${fmt(ans)}$.`,
        };
      },
    },
    {
      id: 'm-7-gen-log-expr',
      gen: (rnd) => {
        const a = pick(rnd, [2, 3, 5, 6, 7]);
        const m = randInt(rnd, 2, 4);
        const b = randInt(rnd, 2, 6);
        const ans = Math.pow(b, m);
        return {
          q: `Найдите значение выражения $${a}^{${m}\\log_{${a}} ${b}}$.`,
          answer: String(ans),
          solution: `По свойству степеней и основному логарифмическому тождеству: $${a}^{${m}\\log_{${a}} ${b}} = \\left(${a}^{\\log_{${a}} ${b}}\\right)^{${m}} = ${b}^{${m}} = ${ans}$.`,
        };
      },
    },
    {
      id: 'm-7-gen-pow-expr',
      gen: (rnd) => {
        const base = pick(rnd, [2, 3, 5]);
        const p1 = randInt(rnd, 4, 9);
        const p2 = randInt(rnd, 2, 5);
        const diff = randInt(rnd, 1, 3);
        const p3 = p1 + p2 - diff;
        const ans = Math.pow(base, diff);
        return {
          q: `Найдите значение выражения $\\frac{${base}^{${p1}} \\cdot ${base}^{${p2}}}{${base}^{${p3}}}$.`,
          answer: String(ans),
          solution: `При умножении степеней с одинаковым основанием показатели складываются, при делении — вычитаются: $${base}^{${p1} + ${p2} - ${p3}} = ${base}^{${diff}} = ${ans}$.`,
        };
      },
    },
  ],

  // №8. Производная и первообразная
  8: [
    {
      id: 'm-8-gen-phys',
      gen: (rnd) => {
        const a = randInt(rnd, 1, 3);
        const b = randInt(rnd, -5, 6);
        const c = randInt(rnd, -4, 8);
        const d = randInt(rnd, 1, 10);
        const t0 = randInt(rnd, 2, 5);
        const v = 3 * a * t0 * t0 + 2 * b * t0 + c;
        return {
          q: `Материальная точка движется прямолинейно по закону $x(t) = ${a}t^3 ${signed(b, 't^2')} ${signed(c, 't')} ${signed(d)}$, где $x$ — расстояние от точки отсчёта в метрах, $t$ — время в секундах. Найдите её скорость (в м/с) в момент времени $t = ${t0}$ с.`,
          answer: String(v),
          solution: `Скорость — это производная координаты по времени: $v(t) = x'(t) = ${3 * a}t^2 ${signed(2 * b, 't')} ${signed(c)}$. Подставляем $t = ${t0}$: $v(${t0}) = ${3 * a} \\cdot ${t0 * t0} ${signed(2 * b * t0)} ${signed(c)} = ${v}$ м/с.`,
        };
      },
    },
    {
      id: 'm-8-gen-tangent-par',
      gen: (rnd) => {
        const a = pick(rnd, [1, 2, 3]);
        const x0 = randInt(rnd, -5, 6);
        const p = randInt(rnd, -7, 7);
        const k = 2 * a * x0 + p;
        const q = randInt(rnd, -9, 9);
        const b = randInt(rnd, -10, 10);
        return {
          q: `Прямая $y = ${k}x ${signed(b)}$ параллельна касательной к графику функции $y = ${a}x^2 ${signed(p, 'x')} ${signed(q)}$. Найдите абсциссу точки касания.`,
          answer: String(x0),
          solution: `Угловой коэффициент касательной равен значению производной в точке касания, а у параллельных прямых угловые коэффициенты равны: $y'(x_0) = ${k}$. Находим производную: $${2 * a}x_0 ${signed(p)} = ${k}$, откуда $x_0 = ${x0}$.`,
        };
      },
    },
    {
      id: 'm-8-gen-tangent-c',
      gen: (rnd) => {
        const a = pick(rnd, [1, 2]);
        const x0 = randInt(rnd, -4, 5);
        const p = randInt(rnd, -6, 6);
        const k = 2 * a * x0 + p;
        const b = randInt(rnd, -8, 8);
        const c = k * x0 + b - a * x0 * x0 - p * x0;
        return {
          q: `Прямая $y = ${k}x ${signed(b)}$ является касательной к графику функции $y = ${a}x^2 ${signed(p, 'x')} + c$. Найдите $c$.`,
          answer: String(c),
          solution: `В точке касания $x_0$ совпадают и производные, и значения функций. Из равенства производных $${2 * a}x_0 ${signed(p)} = ${k}$ находим $x_0 = ${x0}$. Подставляя $x_0 = ${x0}$ в равенство значений: $${a} \\cdot (${x0})^2 ${signed(p)} \\cdot (${x0}) + c = ${k} \\cdot (${x0}) ${signed(b)}$, получаем $c = ${c}$.`,
        };
      },
    },
  ],

  // №9. Задачи с прикладным содержанием
  9: [
    {
      id: 'm-9-gen-horizon',
      gen: (rnd) => {
        const k = randInt(rnd, 1, 6);
        const l = 8 * k;
        const h = 5 * k * k;
        return {
          q: `Наблюдатель находится на высоте $h$, выраженной в метрах. Расстояние от наблюдателя до наблюдаемой им линии горизонта (в километрах) вычисляется по формуле $l = \\sqrt{\\frac{Rh}{500}}$, где $R = 6400$ км — радиус Земли. С какой высоты горизонт виден на расстоянии $${l}$ километров? Ответ дайте в метрах.`,
          answer: String(h),
          solution: `Подставляем $l = ${l}$ и $R = 6400$: $${l} = \\sqrt{\\frac{6400h}{500}} = \\sqrt{\\frac{64h}{5}}$. Возводим в квадрат: $${l * l} = \\frac{64h}{5}$, откуда $h = \\frac{${l * l} \\cdot 5}{64} = ${h}$ м.`,
        };
      },
    },
    {
      id: 'm-9-gen-ball',
      gen: (rnd) => {
        const t1 = randInt(rnd, 1, 3);
        const dt = randInt(rnd, 1, 4);
        const t2 = t1 + dt;
        const v0 = 5 * (t1 + t2);
        const H = 5 * t1 * t2;
        return {
          q: `Мяч подбросили вертикально вверх, и его высота над землёй меняется по закону $h(t) = ${v0}t - 5t^2$, где $h$ — высота в метрах, $t$ — время в секундах. Сколько секунд мяч будет находиться на высоте не менее $${H}$ метров?`,
          answer: String(dt),
          solution: `Решаем неравенство $${v0}t - 5t^2 \\ge ${H}$, то есть $5t^2 - ${v0}t + ${H} \\le 0$, или $t^2 - ${t1 + t2}t + ${t1 * t2} \\le 0$. Корни квадратного трёхчлена: $t_1 = ${t1}$ и $t_2 = ${t2}$. Неравенство выполняется при $t \\in [${t1};\\, ${t2}]$, значит мяч пробудет на нужной высоте $${t2} - ${t1} = ${dt}$ с.`,
        };
      },
    },
    {
      id: 'm-9-gen-lens',
      gen: (rnd) => {
        const f = pick(rnd, [12, 15, 20, 24, 30]);
        const pairs = {
          12: [[16, 48], [18, 36], [20, 30], [24, 24]],
          15: [[20, 60], [24, 40], [30, 30]],
          20: [[25, 100], [30, 60], [40, 40]],
          24: [[30, 120], [36, 72], [40, 60], [48, 48]],
          30: [[40, 120], [45, 90], [60, 60]],
        };
        const [d2, d1] = pick(rnd, pairs[f]);
        return {
          q: `Для получения на экране увеличенного изображения лампочки используется собирающая линза с фокусным расстоянием $f = ${f}$ см. Расстояние от линзы до лампочки $d_1$ и от линзы до экрана $d_2$ связаны формулой $\\frac{1}{d_1} + \\frac{1}{d_2} = \\frac{1}{f}$. Найдите $d_1$ (в см), если $d_2 = ${d2}$ см.`,
          answer: String(d1),
          solution: `Выражаем $\\frac{1}{d_1} = \\frac{1}{${f}} - \\frac{1}{${d2}} = \\frac{${d2 - f}}{${f * d2}}$. Переворачивая дробь, получаем $d_1 = \\frac{${f * d2}}{${d2 - f}} = ${d1}$ см.`,
        };
      },
    },
  ],

  // №10. Текстовые задачи
  10: [
    {
      id: 'm-10-gen-river',
      gen: (rnd) => {
        const u = pick(rnd, [2, 3, 4]);
        const v = u + pick(rnd, [4, 6, 8, 10]);
        const lcm = ((v - u) * (v + u)) / gcd(v - u, v + u);
        const S = lcm;
        const T = S / (v + u) + S / (v - u);
        return {
          q: `Моторная лодка прошла против течения реки $${S}$ км и вернулась в пункт отправления, затратив на весь путь $${T}$ часов. Найдите собственную скорость лодки (в км/ч), если скорость течения реки равна $${u}$ км/ч.`,
          answer: String(v),
          solution: `Пусть $v > ${u}$ — собственная скорость лодки. Составим уравнение по времени: $\\frac{${S}}{v - ${u}} + \\frac{${S}}{v + ${u}} = ${T}$. Приводя к общему знаменателю, получаем $2 \\cdot ${S} v = ${T}(v^2 - ${u * u})$. Положительный корень этого квадратного уравнения: $v = ${v}$ км/ч (проверка: $\\frac{${S}}{${v - u}} + \\frac{${S}}{${v + u}} = ${S / (v - u)} + ${S / (v + u)} = ${T}$).`,
        };
      },
    },
    {
      id: 'm-10-gen-mix',
      gen: (rnd) => {
        const total = pick(rnd, [10, 20, 25, 50]);
        const m1 = randInt(rnd, 2, total - 2);
        const m2 = total - m1;
        const c1 = randInt(rnd, 5, 40);
        const c2 = randInt(rnd, 10, 60);
        const ans = (m1 * c1 + m2 * c2) / total;
        return {
          q: `Смешали $${m1}$ кг $${c1}$-процентного раствора кислоты и $${m2}$ кг $${c2}$-процентного раствора той же кислоты. Сколько процентов составляет концентрация получившегося раствора?`,
          answer: fmt(ans),
          solution: `Масса чистой кислоты в смеси равна $${m1} \\cdot ${fmt(c1 / 100)} + ${m2} \\cdot ${fmt(c2 / 100)} = ${fmt((m1 * c1 + m2 * c2) / 100)}$ кг, а общая масса раствора — $${m1} + ${m2} = ${total}$ кг. Концентрация равна $\\frac{${m1} \\cdot ${c1} + ${m2} \\cdot ${c2}}{${total}} = ${fmt(ans)}\\%$.`,
        };
      },
    },
    {
      id: 'm-10-gen-work',
      gen: (rnd) => {
        const p2 = randInt(rnd, 4, 12);
        const d = pick(rnd, [2, 3, 4, 5]);
        const p1 = p2 + d;
        const N = p1 * p2;
        const dt = N / p2 - N / p1;
        return {
          q: `На изготовление $${N}$ деталей первый рабочий тратит на $${dt}$ часа меньше, чем второй рабочий на изготовление такого же количества деталей. Известно, что первый рабочий за час делает на $${d}$ детали больше, чем второй. Сколько деталей за час делает второй рабочий?`,
          answer: String(p2),
          solution: `Пусть второй рабочий делает $x > 0$ деталей в час, тогда первый — $(x + ${d})$ деталей в час. Составим уравнение: $\\frac{${N}}{x} - \\frac{${N}}{x + ${d}} = ${dt}$. Отсюда $\\frac{${N * d}}{x(x + ${d})} = ${dt}$, то есть $x(x + ${d}) = ${N}$. Положительный корень $x = ${p2}$.`,
        };
      },
    },
  ],

  // №11. Графики функций
  11: [
    {
      id: 'm-11-gen-parabola',
      gen: (rnd) => {
        const a = pick(rnd, [1, -1, 2]);
        const x0 = randInt(rnd, -3, 3);
        const y0 = randInt(rnd, -4, 4);
        const b = -2 * a * x0;
        const c = a * x0 * x0 + y0;
        const xAsk = x0 + pick(rnd, [3, -3, 4]);
        const yAsk = a * xAsk * xAsk + b * xAsk + c;
        const y1 = a * (x0 + 1) * (x0 + 1) + b * (x0 + 1) + c;
        return {
          q: `График квадратичной функции $f(x) = ax^2 + bx + c$ имеет вершину в точке $(${x0};\\, ${y0})$ и проходит через точку $(${x0 + 1};\\, ${y1})$. Найдите $f(${xAsk})$.`,
          answer: String(yAsk),
          solution: `Запишем параболу через вершину: $f(x) = a(x - (${x0}))^2 + (${y0})$. Подставим точку $(${x0 + 1};\\, ${y1})$: $a \\cdot 1^2 + (${y0}) = ${y1}$, откуда $a = ${a}$. Тогда $f(${xAsk}) = ${a} \\cdot (${xAsk - x0})^2 + (${y0}) = ${yAsk}$.`,
        };
      },
    },
    {
      id: 'm-11-gen-hyperbola',
      gen: (rnd) => {
        const a = randInt(rnd, -4, 4);
        const k = pick(rnd, [4, 6, 8, -4, -6, -8]);
        const x1 = pick(rnd, [1, 2, -1, -2]);
        const y1 = k / x1 + a;
        const xAsk = pick(rnd, [4, -4, 8, -8]);
        const yAsk = k / xAsk + a;
        return {
          q: `График функции $f(x) = \\frac{k}{x} + a$ имеет горизонтальную асимптоту $y = ${a}$ и проходит через точку $(${x1};\\, ${fmt(y1)})$. Найдите $f(${xAsk})$.`,
          answer: fmt(yAsk),
          solution: `Горизонтальная асимптота сразу даёт сдвиг по оси $Oy$: $a = ${a}$. Подставляя точку $(${x1};\\, ${fmt(y1)})$, находим $\\frac{k}{${x1}} + (${a}) = ${fmt(y1)}$, откуда $k = ${k}$. Значит, $f(${xAsk}) = \\frac{${k}}{${xAsk}} + (${a}) = ${fmt(yAsk)}$.`,
        };
      },
    },
    {
      id: 'm-11-gen-exp',
      gen: (rnd) => {
        const a = pick(rnd, [2, 3]);
        const b = randInt(rnd, -5, 5);
        const y0 = 1 + b;
        const y1 = a + b;
        const xAsk = a === 2 ? randInt(rnd, 3, 5) : randInt(rnd, 2, 3);
        const yAsk = Math.pow(a, xAsk) + b;
        return {
          q: `График показательной функции $f(x) = a^x + b$ имеет горизонтальную асимптоту $y = ${b}$ и проходит через точку $(1;\\, ${y1})$. Найдите $f(${xAsk})$.`,
          answer: String(yAsk),
          solution: `Горизонтальная асимптота задаёт $b = ${b}$ (так как $a^x \\to 0$). Подставляя точку $(1;\\, ${y1})$: $a^1 + (${b}) = ${y1}$, откуда $a = ${a}$. Тогда $f(${xAsk}) = ${a}^{${xAsk}} + (${b}) = ${yAsk}$.`,
        };
      },
    },
  ],

  // №12. Исследование функций (наибольшее / наименьшее значение)
  12: [
    {
      id: 'm-12-gen-cubic',
      gen: (rnd) => {
        const a = randInt(rnd, -5, 3);
        const b = a + randInt(rnd, 2, 6);
        const c = randInt(rnd, -15, 15);
        const askMin = pick(rnd, [true, false]);
        const ans = askMin ? b : a;
        const kind = askMin ? 'минимума' : 'максимума';
        return {
          q: `Найдите точку ${kind} функции $y = 2x^3 ${signed(-3 * (a + b), 'x^2')} ${signed(6 * a * b, 'x')} ${signed(c)}$.`,
          answer: String(ans),
          solution: `Найдём производную: $y' = 6x^2 ${signed(-6 * (a + b), 'x')} ${signed(6 * a * b)} = 6(x - (${a}))(x - (${b}))$. Нули производной: $x = ${a}$ и $x = ${b}$. Знаки производной на интервалах: $+,\\; -,\\; +$. Значит, $x = ${a}$ — точка максимума, а $x = ${b}$ — точка минимума. Ответ: $${ans}$.`,
        };
      },
    },
    {
      id: 'm-12-gen-exp-min',
      gen: (rnd) => {
        const b = randInt(rnd, -6, 6);
        const a = b + 1;
        const left = b - 3;
        const right = b + 3;
        // y = (x - a) * e^{x - b}; y' = (x - a + 1) e^{x - b} = (x - b) e^{x - b}
        // минимум при x = b, y(b) = (b - a) * e^0 = -1
        const shift = randInt(rnd, -8, 12);
        const ans = -1 + shift;
        return {
          q: `Найдите наименьшее значение функции $y = (x ${signed(-a)})e^{x ${signed(-b)}} ${signed(shift)}$ на отрезке $[${left};\\, ${right}]$.`,
          answer: String(ans),
          solution: `Найдём производную произведения: $y' = 1 \\cdot e^{x ${signed(-b)}} + (x ${signed(-a)})e^{x ${signed(-b)}} = (x ${signed(-b)})e^{x ${signed(-b)}}$. Так как $e^{x ${signed(-b)}} > 0$, нуль производной единственный: $x = ${b} \\in [${left};\\, ${right}]$. Слева от него $y' < 0$, справа $y' > 0$, значит это точка минимума. Наименьшее значение: $y(${b}) = (${b} - (${a})) \\cdot e^0 ${signed(shift)} = -1 ${signed(shift)} = ${ans}$.`,
        };
      },
    },
    {
      id: 'm-12-gen-ln-max',
      gen: (rnd) => {
        const k = randInt(rnd, 2, 7);
        const a = randInt(rnd, 2, 9);
        const c = randInt(rnd, -10, 15);
        // y = k*ln(x + a) - k*x + c, y' = k/(x+a) - k = 0 => x = 1 - a
        const xMax = 1 - a;
        const yMax = -k * xMax + c;
        const left = xMax - 0.5;
        const right = xMax + 3;
        return {
          q: `Найдите наибольшее значение функции $y = ${k}\\ln(x + ${a}) - ${k}x ${signed(c)}$ на отрезке $[${fmt(left)};\\, ${right}]$.`,
          answer: String(yMax),
          solution: `ОДЗ: $x > ${-a}$ (весь отрезок входит в ОДЗ). Производная: $y' = \\frac{${k}}{x + ${a}} - ${k} = ${k} \\cdot \\frac{${1 - a} - x}{x + ${a}}$. При $x = ${xMax}$ производная меняет знак с $+$ на $-$, это точка максимума. Наибольшее значение: $y(${xMax}) = ${k}\\ln 1 - ${k} \\cdot (${xMax}) ${signed(c)} = ${yMax}$.`,
        };
      },
    },
  ],
};
