// Банк задач КЕГЭ по информатике: задания 10–18
import { ri, pick, shuffle, isPrime, countDigitInBase, ipToInt, intToIp, popcount32 } from './utils.js';

// =====================================================================
// ЗАДАНИЕ 10: Поиск в текстовом документе
// =====================================================================

function genTask10(rnd, mode) {
  const configs = [
    { target: 'дом', cap: 'Дом', inside: ['домой', 'домашний', 'домовой', 'придомовой', 'бездомный'], fillers: ['лес', 'река', 'дорога', 'окно', 'вечер', 'город', 'сад', 'утро', 'ветер', 'крыша', 'двор', 'свет'] },
    { target: 'мир', cap: 'Мир', inside: ['мирный', 'кумир', 'смирный', 'мировой', 'перемирие'], fillers: ['день', 'слово', 'книга', 'путь', 'небо', 'земля', 'время', 'голос', 'письмо', 'берег', 'море', 'тишина'] },
    { target: 'час', cap: 'Час', inside: ['часы', 'сейчас', 'участие', 'счастье', 'часовой'], fillers: ['минута', 'утро', 'поезд', 'вокзал', 'фонарь', 'тетрадь', 'билет', 'улица', 'осень', 'звонок', 'шаг', 'тень'] },
  ];
  const cfg = pick(rnd, configs);
  const sentences = [];
  let exactLower = 0, exactCap = 0, insideOnly = 0;

  const totalSent = ri(rnd, 24, 34);
  for (let i = 0; i < totalSent; i++) {
    const words = [];
    const len = ri(rnd, 6, 11);
    for (let j = 0; j < len; j++) {
      const r = rnd();
      let w;
      if (r < 0.14) {
        w = j === 0 ? cfg.cap : cfg.target;
        if (w === cfg.cap) exactCap++; else exactLower++;
      } else if (r < 0.28) {
        w = pick(rnd, cfg.inside);
        if (j === 0) w = w[0].toUpperCase() + w.slice(1);
        insideOnly++;
      } else {
        w = pick(rnd, cfg.fillers);
        if (j === 0) w = w[0].toUpperCase() + w.slice(1);
      }
      if (j === len - 1) w += pick(rnd, ['.', '.', '!', '?']);
      else if (rnd() < 0.18) w += ',';
      words.push(w);
    }
    sentences.push(words.join(' '));
  }
  const text = sentences.join('\n');

  if (mode === 0) {
    const ans = exactLower + exactCap;
    return {
      q: `В файле \`10.txt\` (на реальном экзамене используется документ формата \`.odt\`) приведён текстовый фрагмент.

С помощью поисковых средств текстового редактора (или программы) определите, сколько раз встречается в тексте слово **«${cfg.target}»** (в любом регистре, но **только как отдельное слово** — вхождения внутри других слов, например «${cfg.inside[0]}», учитывать не следует).`,
      files: [{ name: '10.txt', content: text }],
      answer: String(ans),
      solution: `В LibreOffice Writer: \`Ctrl+H\` (Найти и заменить) -> ввести \`${cfg.target}\` -> поставить галочку **«Только слова целиком»** (регистр НЕ учитывать) -> «Найти все».
На Python:
\`\`\`python
import re
s = open('10.txt', encoding='utf-8').read()
print(len(re.findall(r'\\b${cfg.target}\\b', s, flags=re.IGNORECASE)))
\`\`\`
Количество вхождений: **${ans}** (из них с заглавной буквы — ${exactCap}, со строчной — ${exactLower}).`,
    };
  }

  if (mode === 1) {
    const ans = exactLower;
    return {
      q: `В файле \`10.txt\` приведён текстовый фрагмент.

Определите, сколько раз в тексте встречается слово **«${cfg.target}»** — **только со строчной буквы** и **только как отдельное слово** (слова с заглавной буквы «${cfg.cap}» и вхождения внутри других слов не учитывать).`,
      files: [{ name: '10.txt', content: text }],
      answer: String(ans),
      solution: `В LibreOffice Writer: \`Ctrl+H\` -> ввести \`${cfg.target}\` -> поставить галочки **«С учётом регистра»** и **«Только слова целиком»** -> «Найти все».
На Python:
\`\`\`python
import re
s = open('10.txt', encoding='utf-8').read()
print(len(re.findall(r'\\b${cfg.target}\\b', s)))
\`\`\`
Ответ: **${ans}**.`,
    };
  }

  const ans = insideOnly;
  return {
    q: `В файле \`10.txt\` приведён текстовый фрагмент.

Определите, сколько раз в тексте встречается сочетание букв **«${cfg.target}»** (в любом регистре) **только в составе других слов**, но **не как отдельное слово**.`,
    files: [{ name: '10.txt', content: text }],
    answer: String(ans),
    solution: `Находим общее число вхождений сочетания «${cfg.target}» без учёта регистра (${exactLower + exactCap + insideOnly}) и вычитаем число вхождений как отдельного слова (${exactLower + exactCap}):
$$${exactLower + exactCap + insideOnly} - ${exactLower + exactCap} = ${ans}$$
Ответ: **${ans}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 11: Объём памяти для идентификаторов
// =====================================================================

function genTask11Serial(rnd) {
  const len = ri(rnd, 15, 45);
  const alphSize = pick(rnd, [36, 52, 62, 100, 150, 260, 520, 1050]);
  const bitsPerChar = Math.ceil(Math.log2(alphSize));
  const bytesPerId = Math.ceil((len * bitsPerChar) / 8);
  const count = pick(rnd, [1024, 2048, 4096, 8192, 16384]);
  const totalKB = (bytesPerId * count) / 1024;

  return {
    q: `При регистрации в компьютерной системе каждому объекту присваивается идентификатор, состоящий из **${len} символов** и содержащий только символы из **${alphSize}-символьного** специального алфавита.

В базе данных для хранения каждого идентификатора отведено одинаковое и минимально возможное целое число **байт**. При этом используется посимвольное кодирование идентификаторов, все символы кодируются одинаковым и минимально возможным количеством **бит**.

Определите объём памяти (в **Кбайт**), необходимый для хранения **${count}** идентификаторов. В ответе запишите только целое число.`,
    answer: String(totalKB),
    solution: `1. Для кодирования одного символа из ${alphSize} нужно $i = \\lceil \\log_2 ${alphSize} \\rceil = ${bitsPerChar}$ бит (так как $2^{${bitsPerChar - 1}} < ${alphSize} \\le 2^{${bitsPerChar}}$).
2. На один идентификатор из ${len} символов требуется $${len} \\cdot ${bitsPerChar} = ${len * bitsPerChar}$ бит.
3. Округляем вверх до целого числа байт: $\\lceil ${len * bitsPerChar} / 8 \\rceil = ${bytesPerId}$ байт.
4. Для ${count} идентификаторов потребуется $\\frac{${bytesPerId} \\cdot ${count}}{1024} = ${totalKB}$ Кбайт.`,
  };
}

function genTask11ExtraBytes(rnd) {
  const len = ri(rnd, 11, 24);
  const alphSize = pick(rnd, [26, 36, 52, 62]);
  const bitsPerChar = Math.ceil(Math.log2(alphSize));
  const idBytes = Math.ceil((len * bitsPerChar) / 8);
  const extraBytes = ri(rnd, 12, 40);
  const totalPerUser = idBytes + extraBytes;
  const users = pick(rnd, [50, 80, 100, 120, 200]);
  const totalBytes = totalPerUser * users;

  return {
    q: `При регистрации на сайте каждому пользователю выдаётся пароль длиной **${len} символов**, состоящий из символов **${alphSize}-символьного** алфавита. Каждый символ кодируется минимально возможным одинаковым числом бит, а сам пароль хранится в минимально возможном целом числе **байт**.

Кроме пароля, для каждого пользователя хранятся дополнительные сведения — целое число байт, одинаковое для всех пользователей.

Для хранения сведений о **${users} пользователях** потребовалось **${totalBytes} байт**. Сколько **байт** выделено для хранения дополнительных сведений об одном пользователе?`,
    answer: String(extraBytes),
    solution: `1. Один символ кодируется $i = \\lceil \\log_2 ${alphSize} \\rceil = ${bitsPerChar}$ битами.
2. Пароль занимает $\\lceil ${len} \\cdot ${bitsPerChar} / 8 \\rceil = ${idBytes}$ байт.
3. На одного пользователя всего отведено $${totalBytes} / ${users} = ${totalPerUser}$ байт.
4. На дополнительные сведения остаётся $${totalPerUser} - ${idBytes} = ${extraBytes}$ байт.`,
  };
}

function genTask11MinAlph(rnd) {
  const len = ri(rnd, 60, 140);
  const bits = ri(rnd, 6, 10);
  const bytesPerId = Math.ceil((len * bits) / 8);
  const count = 4096;
  const minKB = (bytesPerId * count) / 1024;
  // Наименьшая мощность алфавита, при которой требуется именно bits бит на символ — это 2^(bits-1) + 1!
  // Проверим, что при (bits - 1) бит на символ bytesPerId строго меньше!
  const prevBytes = Math.ceil((len * (bits - 1)) / 8);
  const ans = Math.pow(2, bits - 1) + 1;
  // Зададим ограничение: объём памяти > prevKB (точнее = minKB или > prevKB)
  const prevKB = (prevBytes * count) / 1024;

  return {
    q: `Каждому объекту присваивается серийный номер длиной **${len} символов**, состоящий из символов некоторого алфавита мощностью $M$. Каждый символ кодируется минимально возможным одинаковым числом бит, а серийный номер занимает минимально возможное целое число байт.

Известно, что для хранения **${count}** серийных номеров потребовалось **более ${prevKB} Кбайт** памяти.

Определите **минимально возможную мощность алфавита $M$**.`,
    answer: String(ans),
    solution: `Для ${count} номеров объём в Кбайт равен $4 \\cdot B$, где $B$ — число байт на один номер.
По условию $4 \\cdot B > ${prevKB}$, значит $B \\ge ${prevBytes + 1}$ байт.
Проверим число бит $i$ на символ:
* при $i = ${bits - 1}$: $\\lceil ${len} \\cdot ${bits - 1} / 8 \\rceil = ${prevBytes}$ байт (объём ${prevKB}$ Кбайт — не больше ${prevKB}$);
* при $i = ${bits}$: $\\lceil ${len} \\cdot ${bits} / 8 \\rceil = ${bytesPerId}$ байт (объём ${minKB}$ Кбайт $> ${prevKB}$).

Значит, $i \\ge ${bits}$. Минимальная мощность алфавита, для которой требуется ${bits}$ бит на символ:
$$M = 2^{${bits - 1}} + 1 = ${ans}$$`,
  };
}

// =====================================================================
// ЗАДАНИЕ 12: Исполнитель Редактор
// =====================================================================

function genTask12Digits(rnd) {
  const n = ri(rnd, 65, 130);
  const d1 = pick(rnd, ['5', '7', '8']);
  const d2 = pick(rnd, ['2', '3']);
  let s = d1.repeat(n);
  const pat1 = d1.repeat(3), pat2 = d2.repeat(3);
  while (s.includes(pat1) || s.includes(pat2)) {
    if (s.includes(pat1)) s = s.replace(pat1, d2);
    else s = s.replace(pat2, d1);
  }
  return {
    q: `Исполнитель Редактор получает на вход строку цифр и преобразовывает её. На вход подаётся строка, состоящая из **${n} цифр ${d1}**.

Выполняется программа:
\`\`\`
НАЧАЛО
ПОКА нашлось(${pat1}) ИЛИ нашлось(${pat2})
    ЕСЛИ нашлось(${pat1})
        ТО заменить(${pat1}, ${d2})
        ИНАЧЕ заменить(${pat2}, ${d1})
    КОНЕЦ ЕСЛИ
КОНЕЦ ПОКА
КОНЕЦ
\`\`\`

Какая строка получится в результате работы программы?`,
    answer: s,
    solution: `Симулируем работу Редактора на Python:
\`\`\`python
s = '${d1}' * ${n}
while '${pat1}' in s or '${pat2}' in s:
    if '${pat1}' in s:
        s = s.replace('${pat1}', '${d2}', 1)
    else:
        s = s.replace('${pat2}', '${d1}', 1)
print(s)
\`\`\`
Важно: третий аргумент \`1\` в \`s.replace(..., ..., 1)\` обязателен — Редактор заменяет только **первое слева** вхождение!
Результат: **\`${s}\`**.`,
  };
}

function genTask12PrimeSum(rnd) {
  // Классика ФИПИ: строка '>' + '0'*zeros + '1'*n + '2'*twos
  // zeros обязан быть нечётным, иначе сумма zeros + 2*twos + 4*n всегда чётна (>2) и никогда не бывает простой!
  const zeros = ri(rnd, 12, 21) * 2 + 1;
  const twos = ri(rnd, 25, 42);
  let ansN = 1;
  while (ansN < 200) {
    const sum = zeros + 2 * twos + 4 * ansN;
    if (isPrime(sum)) break;
    ansN++;
  }

  return {
    q: `На вход исполнителю Редактор подаётся строка, начинающаяся с символа \`>\`, за которым следуют **${zeros} нулей**, затем **$n$ единиц** и **${twos} двоек** (в произвольном порядке).

Выполняется программа:
\`\`\`
НАЧАЛО
ПОКА нашлось(>1) ИЛИ нашлось(>2) ИЛИ нашлось(>0)
    ЕСЛИ нашлось(>1) ТО заменить(>1, 22>) КОНЕЦ ЕСЛИ
    ЕСЛИ нашлось(>2) ТО заменить(>2, 2>) КОНЕЦ ЕСЛИ
    ЕСЛИ нашлось(>0) ТО заменить(>0, 1>) КОНЕЦ ЕСЛИ
КОНЕЦ ПОКА
КОНЕЦ
\`\`\`

Определите **наименьшее натуральное значение $n$**, при котором **сумма цифр** в получившейся строке является **простым числом**.`,
    answer: String(ansN),
    solution: `Заметим, что символ \`>\` проходит всю строку слева направо:
* каждый \`0\` превращается в \`1\` (вклад в сумму +1);
* каждая \`1\` превращается в \`22\` (вклад в сумму +4);
* каждая \`2\` остаётся \`2\` (вклад в сумму +2).

Итоговая сумма цифр: $${zeros} \\cdot 1 + 4n + ${twos} \\cdot 2 = ${zeros + 2 * twos} + 4n$.
Находим минимальное $n \\ge 1$, при котором $${zeros + 2 * twos} + 4n$ — простое число. Это **$n = ${ansN}$** (сумма цифр равна ${zeros + 2 * twos + 4 * ansN}).`,
  };
}

function genTask12Sum(rnd) {
  const n = ri(rnd, 50, 110);
  let s = '1' + '9'.repeat(n);
  while (s.includes('19') || s.includes('299') || s.includes('3999')) {
    if (s.includes('19')) s = s.replace('19', '2');
    else if (s.includes('299')) s = s.replace('299', '3');
    else s = s.replace('3999', '1');
  }
  let sum = 0;
  for (const ch of s) sum += Number(ch);

  return {
    q: `На вход Редактору подаётся строка из цифры \`1\`, за которой идут **${n} подряд идущих цифр \`9\`**.

Выполняется алгоритм:
\`\`\`
НАЧАЛО
ПОКА нашлось(19) ИЛИ нашлось(299) ИЛИ нашлось(3999)
    ЕСЛИ нашлось(19) ТО заменить(19, 2)
    ИНАЧЕ ЕСЛИ нашлось(299) ТО заменить(299, 3)
    ИНАЧЕ заменить(3999, 1)
    КОНЕЦ ЕСЛИ
КОНЕЦ ПОКА
КОНЕЦ
\`\`\`

Найдите **сумму цифр** получившейся строки.`,
    answer: String(sum),
    solution: `Симуляция на Python:
\`\`\`python
s = '1' + '9' * ${n}
while '19' in s or '299' in s or '3999' in s:
    if '19' in s: s = s.replace('19', '2', 1)
    elif '299' in s: s = s.replace('299', '3', 1)
    else: s = s.replace('3999', '1', 1)
print(sum(map(int, s)))
\`\`\`
Итоговая строка: \`${s}\`, сумма её цифр равна **${sum}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 13: IP-адреса и маски подсетей
// =====================================================================

function genTask13CountOnes(rnd) {
  const prefix = pick(rnd, [21, 22, 23, 24]);
  const maskInt = (0xffffffff << (32 - prefix)) >>> 0;
  const hostIp = [ri(rnd, 172, 220), ri(rnd, 10, 240), ri(rnd, 0, 255), ri(rnd, 1, 254)];
  const netInt = (ipToInt(hostIp) & maskInt) >>> 0;
  const hostBits = 32 - prefix;
  const totalHosts = 1 << hostBits;
  const modK = pick(rnd, [2, 3, 4]);

  let cnt = 0;
  for (let h = 0; h < totalHosts; h++) {
    const ip = (netInt | h) >>> 0;
    if (popcount32(ip) % modK === 0) cnt++;
  }

  return {
    q: `В терминологии сетей TCP/IP маской сети называют двоичное число, которое показывает, какая часть IP-адреса узла сети относится к адресу сети, а какая — к адресу узла в этой сети.

Сеть задана IP-адресом узла **${hostIp.join('.')}** и маской сети **${intToIp(maskInt)}**.

Сколько в этой сети **IP-адресов**, для которых количество единиц в двоичной записи IP-адреса **кратно ${modK}**? (Включая адрес сети и широковещательный адрес.)`,
    answer: String(cnt),
    solution: `Используем стандартный модуль \`ipaddress\` в Python:
\`\`\`python
from ipaddress import ip_network

net = ip_network('${hostIp.join('.')}/${intToIp(maskInt)}', strict=False)
cnt = sum(1 for ip in net if f'{ip:b}'.count('1') % ${modK} == 0)
print(cnt)
\`\`\`
Обратите внимание: флаг \`strict=False\` позволяет передать адрес любого узла, и Python сам обнулит хостовую часть.
Ответ: **${cnt}**.`,
  };
}

function genTask13MaskByte(rnd) {
  // Два узла в одной сети, найти наибольшее значение третьего байта маски
  const a = ri(rnd, 110, 192), b = ri(rnd, 20, 220);
  const prefixInByte3 = ri(rnd, 2, 6); // сколько старших бит 3-го байта совпадают
  const highMask = (0xff << (8 - prefixInByte3)) & 0xff;
  const common = ri(rnd, 0, (1 << prefixInByte3) - 1) << (8 - prefixInByte3);
  // Различаются именно в бите (7 - prefixInByte3)
  const diffBit = 1 << (7 - prefixInByte3);
  const low1 = ri(rnd, 0, diffBit - 1);
  const low2 = ri(rnd, 0, diffBit - 1);
  const c1 = common | low1;
  const c2 = common | diffBit | low2;
  const d1 = ri(rnd, 1, 250), d2 = ri(rnd, 1, 250);

  return {
    q: `Для узлов с IP-адресами **${a}.${b}.${c1}.${d1}** и **${a}.${b}.${c2}.${d2}** адрес сети одинаков.

Чему равно **наибольшее возможное** значение **третьего слева байта** маски сети? Ответ запишите в виде десятичного числа.`,
    answer: String(highMask),
    solution: `Переведём третьи байты обоих адресов в двоичную систему (8 бит):
* ${c1} = \`${c1.toString(2).padStart(8, '0')}\`
* ${c2} = \`${c2.toString(2).padStart(8, '0')}\`

У этих байтов совпадают ровно **${prefixInByte3}** старших бит, а следующий бит уже различается. Значит, в третьем байте маски может стоять не более ${prefixInByte3} единиц подряд слева:
\`${highMask.toString(2).padStart(8, '0')}\`$_2$ = **${highMask}**.`,
  };
}

function genTask13LeftRightOnes(rnd) {
  const prefix = pick(rnd, [21, 22, 23]);
  const maskInt = (0xffffffff << (32 - prefix)) >>> 0;
  const netOct = [ri(rnd, 128, 220), ri(rnd, 16, 200), ri(rnd, 0, 240), 0];
  const netInt = (ipToInt(netOct) & maskInt) >>> 0;
  const totalHosts = 1 << (32 - prefix);

  let cnt = 0;
  for (let h = 0; h < totalHosts; h++) {
    const ip = (netInt | h) >>> 0;
    const left = popcount32(ip >>> 16);
    const right = popcount32(ip & 0xffff);
    if (left < right) cnt++;
  }

  return {
    q: `Сеть задана IP-адресом сети **${intToIp(netInt)}** и маской **${intToIp(maskInt)}**.

Сколько в этой сети IP-адресов, для которых сумма единиц в двоичной записи **левых двух байт** строго **меньше** суммы единиц в двоичной записи **правых двух байт**?`,
    answer: String(cnt),
    solution: `Решаем в 4 строки на Python:
\`\`\`python
from ipaddress import ip_network

net = ip_network('${intToIp(netInt)}/${intToIp(maskInt)}', strict=False)
cnt = 0
for ip in net:
    b = f'{ip:032b}'
    if b[:16].count('1') < b[16:].count('1'):
        cnt += 1
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 14: Системы счисления
// =====================================================================

function genTask14BigPow(rnd) {
  const base = pick(rnd, [3, 4, 5, 7, 9]);
  const p1 = ri(rnd, 20, 45);
  const p2 = ri(rnd, 50, 90);
  const sub = ri(rnd, 10, 80);
  const val = (BigInt(base) ** BigInt(p2)) + (BigInt(base) ** BigInt(p1)) - BigInt(sub);
  const targetDigit = pick(rnd, [0, base - 1]);
  const ans = countDigitInBase(val, base, targetDigit);

  return {
    q: `Значение арифметического выражения
$$${base}^{${p2}} + ${base}^{${p1}} - ${sub}$$
записали в системе счисления с основанием **${base}**. Сколько цифр **«${targetDigit}»** содержится в этой записи?`,
    answer: String(ans),
    solution: `В Python длинная арифметика работает без переполнения, поэтому достаточно перевести число делением с остатком:
\`\`\`python
x = ${base}**${p2} + ${base}**${p1} - ${sub}
cnt = 0
while x > 0:
    if x % ${base} == ${targetDigit}:
        cnt += 1
    x //= ${base}
print(cnt)
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genTask14Equation(rnd) {
  // Классическое уравнение ФИПИ в системе счисления с основанием p (15..23)
  const p = pick(rnd, [15, 17, 19, 21]);
  const div = p - 1; // или p+1, или делитель
  const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const a1 = ri(rnd, 1, p - 2), a2 = ri(rnd, 0, p - 1), a3 = ri(rnd, 1, p - 1);
  const b1 = ri(rnd, 1, p - 2), b2 = ri(rnd, 0, p - 1);
  // Ищем такое смещение, чтобы хотя бы одно x дало кратность div
  let valid = [];
  let c0 = 1;
  for (let tries = 0; tries < p; tries++) {
    valid = [];
    for (let x = 0; x < p; x++) {
      const v1 = a1 * p ** 3 + x * p ** 2 + a2 * p + a3;
      const v2 = b1 * p ** 3 + b2 * p ** 2 + x * p + c0;
      if ((v1 + v2) % div === 0) valid.push({ x, q: (v1 + v2) / div });
    }
    if (valid.length > 0) break;
    c0 = (c0 + 1) % p;
  }
  const best = valid[0]; // наименьшее x
  const s1 = `${digits[a1]}x${digits[a2]}${digits[a3]}`;
  const s2 = `${digits[b1]}${digits[b2]}x${digits[c0]}`;

  return {
    q: `В системе счисления с основанием **${p}** записано арифметическое выражение:
$$\\text{${s1}}_{${p}} + \\text{${s2}}_{${p}}$$
В записи чисел переменной $x$ обозначена неизвестная цифра из алфавита ${p}-ричной системы счисления.

Определите **наименьшее** значение $x$, при котором значение данного выражения кратно **${div}**. Для найденного значения $x$ вычислите частное от деления значения выражения на ${div} и укажите его в ответе в десятичной системе счисления.`,
    answer: String(best.q),
    solution: `Перебираем все цифры $x$ от $0$ до ${p - 1} на Python:
\`\`\`python
alph = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[:${p}]
for x in alph:
    v = int(f'${digits[a1]}{x}${digits[a2]}${digits[a3]}', ${p}) + int(f'${digits[b1]}${digits[b2]}{x}${digits[c0]}', ${p})
    if v % ${div} == 0:
        print(x, v // ${div})
        break
\`\`\`
При наименьшем $x = \\text{${digits[best.x]}}$ (значение ${best.x}) частное равно **${best.q}**.`,
  };
}

function genTask14MaxZeros(rnd) {
  const base = pick(rnd, [4, 5, 6, 7]);
  const p = ri(rnd, 25, 45);
  const limit = 2000;
  const powVal = BigInt(base) ** BigInt(p);
  let bestX = 1, maxZeros = -1;
  for (let x = 1; x <= limit; x++) {
    const z = countDigitInBase(powVal - BigInt(x), base, 0);
    if (z >= maxZeros) {
      maxZeros = z;
      bestX = x;
    }
  }

  return {
    q: `Значение арифметического выражения
$$${base}^{${p}} - x$$
где $x$ — целое положительное число, не превышающее **${limit}**, записали в системе счисления с основанием **${base}**.

Определите **наибольшее** значение $x$, при котором в ${base}-ричной записи этого выражения содержится **максимально возможное** количество нулей.`,
    answer: String(bestX),
    solution: `Переберём все $x \\in [1; ${limit}]$ на Python:
\`\`\`python
def zeros(n, b):
    c = 0
    while n > 0:
        if n % b == 0: c += 1
        n //= b
    return c

best_x, best_z = 0, -1
for x in range(1, ${limit + 1}):
    z = zeros(${base}**${p} - x, ${base})
    if z >= best_z:
        best_z, best_x = z, x
print(best_x)
\`\`\`
Максимальное количество нулей равно ${maxZeros}, наибольшее такое $x = ${bestX}$.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 15: Преобразование логических выражений
// =====================================================================

function genTask15Div(rnd) {
  const d1 = pick(rnd, [12, 15, 18, 20, 24]);
  const d2 = pick(rnd, [14, 21, 25, 28, 30]);
  // (ДЕЛ(x, A) -> (¬ДЕЛ(x, d1) \/ ДЕЛ(x, d2)))? Нет, тогда A = любое кратное d1 или ...
  // Классическая формула ФИПИ: (¬ДЕЛ(x, A)) -> (ДЕЛ(x, d1) -> ¬ДЕЛ(x, d2))
  // Она истинна <=> если x делится на d1 И x делится на d2 (то есть x делится на НОК(d1, d2)), то x делится на A.
  // Значит, наибольшее A = НОК(d1, d2)!
  function lcm(a, b) {
    let x = a, y = b;
    while (y) { const t = x % y; x = y; y = t; }
    return (a / x) * b;
  }
  const ans = lcm(d1, d2);

  return {
    q: `Обозначим через $\\text{ДЕЛ}(n, m)$ утверждение «натуральное число $n$ делится без остатка на натуральное число $m$».

Для какого **наибольшего** натурального числа $A$ формула
$$\\neg\\text{ДЕЛ}(x, A) \\to (\\text{ДЕЛ}(x, ${d1}) \\to \\neg\\text{ДЕЛ}(x, ${d2}))$$
тождественно истинна (принимает значение 1 при любом натуральном значении переменной $x$)?`,
    answer: String(ans),
    solution: `Раскроем импликации:
$$\\text{ДЕЛ}(x, A) \\lor \\neg\\text{ДЕЛ}(x, ${d1}) \\lor \\neg\\text{ДЕЛ}(x, ${d2})$$
Чтобы выражение было истинным при всех $x$, для любого $x$, делящегося одновременно на ${d1} и на ${d2} (то есть кратного $\\text{НОК}(${d1}, ${d2}) = ${ans}$), должно выполняться $\\text{ДЕЛ}(x, A)$.
Значит, $A$ должно быть делителем числа ${ans}$. Наибольшее такое $A$ равно **${ans}**.

Проверка на Python:
\`\`\`python
for A in range(1000, 0, -1):
    if all((x % A == 0) or (x % ${d1} != 0) or (x % ${d2} != 0) for x in range(1, 2000)):
        print(A)
        break
\`\`\``,
  };
}

function genTask15Coord(rnd) {
  const k = ri(rnd, 15, 35);
  const c1 = pick(rnd, [2, 3]);
  // (x + c1*y < A) \/ (y > x) \/ (x > k)
  // Ложно (y > x) \/ (x > k) <=> y <= x и x <= k.
  // Максимум x + c1*y при 0 <= y <= x <= k достигается при x = k, y = k и равен (1 + c1) * k.
  // Нужно A > (1 + c1) * k => min A = (1 + c1) * k + 1.
  const ans = (1 + c1) * k + 1;

  return {
    q: `Для какого **наименьшего целого неотрицательного** числа $A$ логическое выражение
$$(x + ${c1}y < A) \\lor (y > x) \\lor (x > ${k})$$
тождественно истинно, то есть принимает значение 1 при любых целых неотрицательных значениях $x$ и $y$?`,
    answer: String(ans),
    solution: `Известная часть $(y > x) \\lor (x > ${k})$ ложна только при $0 \\le y \\le x \\le ${k}$.
На этой области обязано выполняться неравенство $x + ${c1}y < A$.
Максимум выражения $x + ${c1}y$ при $y \\le x \\le ${k}$ достигается в точке $x = ${k},\\ y = ${k}$ и равен $${k} + ${c1} \\cdot ${k} = ${(1 + c1) * k}$.
Значит, $A > ${(1 + c1) * k}$, наименьшее целое $A = ${ans}$.`,
  };
}

function genTask15Segments(rnd) {
  const p1 = ri(rnd, 10, 25);
  const p2 = p1 + ri(rnd, 18, 35);
  const q1 = p1 + ri(rnd, 5, 14);
  const q2 = p2 + ri(rnd, 10, 25);
  // Формула: ((x in P) -> (x in Q)) \/ (x in A)
  // Неизвестная часть (x in A) должна покрыть область, где (x in P) -> (x in Q) ЛОЖНО,
  // т.е. x in P и x not in Q => [p1, q1). Минимальная длина отрезка A равна q1 - p1!
  const ans = q1 - p1;

  return {
    q: `На числовой прямой даны два отрезка: $P = [${p1},\\ ${p2}]$ и $Q = [${q1},\\ ${q2}]$.

Укажите **наименьшую возможную длину** такого отрезка $A$, для которого логическое выражение
$$((x \\in P) \\to (x \\in Q)) \\lor (x \\in A)$$
истинно (принимает значение 1) при любом значении переменной $x$.`,
    answer: String(ans),
    solution: `Выражение $(x \\in P) \\to (x \\in Q)$ ложно только тогда, когда $x \\in P$ и $x \\notin Q$.
Это полуинтервал $[${p1},\\ ${q1})$. Чтобы вся дизъюнкция была истинна при всех действительных $x$, отрезок $A$ обязан целиком покрыть $[${p1},\\ ${q1})$.
Наименьший такой отрезок — $[${p1},\\ ${q1}]$, его длина равна $${q1} - ${p1} = ${ans}$.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 16: Рекурсивные алгоритмы
// =====================================================================

function genTask16BigLinear(rnd) {
  const n1 = ri(rnd, 2024, 2030);
  const diff = ri(rnd, 2, 4);
  const n2 = n1 - diff;
  const k = ri(rnd, 2, 5);
  const c = ri(rnd, 1, 9);
  // F(n) = k*n + c + F(n - 1) => F(n1) - F(n2) = sum_{i = n2+1}^{n1} (k*i + c)
  let ans = 0;
  for (let i = n2 + 1; i <= n1; i++) ans += k * i + c;

  return {
    q: `Алгоритм вычисления значения функции $F(n)$, где $n$ — натуральное число, задан следующими соотношениями:
* $F(1) = 1$;
* $F(n) = ${k}n + ${c} + F(n - 1)$, если $n > 1$.

Чему равно значение выражения $F(${n1}) - F(${n2})$?`,
    answer: String(ans),
    solution: `Развернём рекурсию от $F(${n1})$ до $F(${n2})$:
$$F(${n1}) - F(${n2}) = \\sum_{i=${n2 + 1}}^{${n1}} (${k}i + ${c}) = ${ans}$$
На Python можно посчитать и итеративно (без переполнения стека):
\`\`\`python
f = [0] * ${n1 + 1}
f[1] = 1
for n in range(2, ${n1 + 1}):
    f[n] = ${k} * n + ${c} + f[n - 1]
print(f[${n1}] - f[${n2}])
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genTask16Memo(rnd) {
  const target = ri(rnd, 22, 32);
  const a = ri(rnd, 1, 3);
  const memo = [0, 1, 2];
  for (let n = 3; n <= target; n++) {
    if (n % 2 === 0) memo[n] = memo[n - 1] + n + a;
    else memo[n] = memo[n - 1] + memo[n - 2] - 1;
  }
  const ans = memo[target];

  return {
    q: `Алгоритм вычисления значения функции $F(n)$ для натурального $n$ задан соотношениями:
* $F(1) = 1$, $F(2) = 2$;
* $F(n) = F(n - 1) + n + ${a}$, если $n > 2$ и $n$ чётно;
* $F(n) = F(n - 1) + F(n - 2) - 1$, если $n > 2$ и $n$ нечётно.

Чему равно значение $F(${target})$?`,
    answer: String(ans),
    solution: `Используем декоратор \`@lru_cache(None)\` из модуля \`functools\`:
\`\`\`python
from functools import lru_cache

@lru_cache(None)
def f(n):
    if n == 1: return 1
    if n == 2: return 2
    if n % 2 == 0: return f(n - 1) + n + ${a}
    return f(n - 1) + f(n - 2) - 1

print(f(${target}))
\`\`\`
Ответ: **${ans}**.`,
  };
}

function genTask16DivRatio(rnd) {
  // F(n) = n * F(n-1) -> F(2025) / F(2022) = 2025 * 2024 * 2023
  const base = ri(rnd, 2020, 2030);
  const n1 = base + 3;
  const n2 = base;
  const ans = BigInt(n1) * BigInt(n1 - 1) * BigInt(n1 - 2);

  return {
    q: `Алгоритм вычисления функции $F(n)$ задан соотношениями:
* $F(1) = 1$;
* $F(n) = n \\cdot F(n - 1)$, если $n > 1$.

Чему равно значение выражения $F(${n1}) / F(${n2})$?`,
    answer: String(ans),
    solution: `Раскроем $F(${n1})$ через $F(${n2})$:
$$F(${n1}) = ${n1} \\cdot ${n1 - 1} \\cdot ${n1 - 2} \\cdot F(${n2})$$
После сокращения на $F(${n2})$ остаётся:
$$${n1} \\cdot ${n1 - 1} \\cdot ${n1 - 2} = ${ans}$$`,
  };
}

// =====================================================================
// ЗАДАНИЕ 17: Обработка числовых последовательностей (17.txt)
// =====================================================================

function genTask17(rnd, mode) {
  const N = 1500;
  const arr = [];
  for (let i = 0; i < N; i++) arr.push(ri(rnd, -10000, 10000));
  const content = arr.join('\n');

  if (mode === 0) {
    const d = pick(rnd, [3, 5, 7, 9]);
    let maxD = -Infinity;
    for (const x of arr) if (Math.abs(x) % 10 === d && x > maxD) maxD = x;
    let cnt = 0;
    for (let i = 0; i < N - 1; i++) {
      const a = arr[i], b = arr[i + 1];
      const cond1 = (Math.abs(a) % 10 === d) !== (Math.abs(b) % 10 === d);
      if (cond1 && (a + b) <= maxD) cnt++;
    }
    return {
      q: `В файле \`17.txt\` содержится последовательность целых чисел (элементы принимают значения от $-10\\,000$ до $10\\,000$ включительно).

Определите **количество пар** элементов последовательности, в которых **ровно один** элемент оканчивается на цифру **${d}** (в десятичной записи, без учёта знака), а сумма элементов пары **не больше** максимального элемента последовательности, оканчивающегося на цифру **${d}**.

Под парой понимаются **два идущих подряд** элемента последовательности.`,
      files: [{ name: '17.txt', content }],
      answer: String(cnt),
      solution: `Внимание на отрицательные числа: в Python \`-13 % 10 == 7\`, поэтому последнюю цифру всегда берём через \`abs(x) % 10\`.
\`\`\`python
a = [int(x) for x in open('17.txt')]
mx = max(x for x in a if abs(x) % 10 == ${d})
cnt = 0
for x, y in zip(a, a[1:]):
    if (abs(x) % 10 == ${d}) != (abs(y) % 10 == ${d}):
        if x + y <= mx:
            cnt += 1
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
    };
  }

  if (mode === 1) {
    const m = pick(rnd, [17, 19, 23]);
    let maxM = -Infinity;
    for (const x of arr) if (x % m === 0 && x > maxM) maxM = x;
    let maxSum = -Infinity;
    for (let i = 0; i < N - 2; i++) {
      const t = [arr[i], arr[i + 1], arr[i + 2]];
      const fourDig = t.filter((x) => Math.abs(x) >= 1000 && Math.abs(x) <= 9999).length;
      const s = t[0] + t[1] + t[2];
      if (fourDig === 2 && s > maxM) {
        if (s > maxSum) maxSum = s;
      }
    }
    return {
      q: `В файле \`17.txt\` содержится последовательность целых чисел от $-10\\,000$ до $10\\,000$.

Рассматриваются **тройки** идущих подряд элементов, в которых **ровно два** элемента являются четырёхзначными числами (по модулю от 1000 до 9999), а сумма элементов тройки **строго больше** максимального элемента последовательности, кратного **${m}**.

Найдите **максимальную из сумм** элементов таких троек.`,
      files: [{ name: '17.txt', content }],
      answer: String(maxSum),
      solution: `\`\`\`python
a = [int(x) for x in open('17.txt')]
mx = max(x for x in a if x % ${m} == 0)
sums = []
for i in range(len(a) - 2):
    t = a[i:i+3]
    if sum(1000 <= abs(x) <= 9999 for x in t) == 2 and sum(t) > mx:
        sums.append(sum(t))
print(max(sums))
\`\`\`
Ответ: **${maxSum}**.`,
    };
  }

  // mode === 2: пары, где хотя бы один отрицательный и сумма больше минимального положительного, кратного k
  const k = pick(rnd, [11, 13, 15]);
  let minPos = Infinity;
  for (const x of arr) if (x > 0 && x % k === 0 && x < minPos) minPos = x;
  let cnt = 0;
  for (let i = 0; i < N - 1; i++) {
    const a = arr[i], b = arr[i + 1];
    if ((a < 0 || b < 0) && (a + b) > minPos) cnt++;
  }
  return {
    q: `В файле \`17.txt\` содержится последовательность целых чисел от $-10\\,000$ до $10\\,000$.

Определите **количество пар** идущих подряд элементов последовательности, в которых **хотя бы одно** число отрицательно, а сумма элементов пары **строго больше** минимального **положительного** элемента последовательности, кратного **${k}**.`,
    files: [{ name: '17.txt', content }],
    answer: String(cnt),
    solution: `\`\`\`python
a = [int(x) for x in open('17.txt')]
mn = min(x for x in a if x > 0 and x % ${k} == 0)
cnt = sum(1 for x, y in zip(a, a[1:]) if (x < 0 or y < 0) and x + y > mn)
print(cnt)
\`\`\`
Ответ: **${cnt}**.`,
  };
}

// =====================================================================
// ЗАДАНИЕ 18: Динамическое программирование в таблице (Робот, 18.ods)
// =====================================================================

function genTask18(rnd, mode) {
  const N = 10;
  const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => ri(rnd, 5, 95)));

  if (mode === 0 || mode === 1) {
    const isMax = mode === 0;
    const dp = Array.from({ length: N }, () => Array(N).fill(0));
    dp[0][0] = grid[0][0];
    for (let j = 1; j < N; j++) dp[0][j] = dp[0][j - 1] + grid[0][j];
    for (let i = 1; i < N; i++) dp[i][0] = dp[i - 1][0] + grid[i][0];
    for (let i = 1; i < N; i++) {
      for (let j = 1; j < N; j++) {
        dp[i][j] = grid[i][j] + (isMax ? Math.max(dp[i - 1][j], dp[i][j - 1]) : Math.min(dp[i - 1][j], dp[i][j - 1]));
      }
    }
    const ans = dp[N - 1][N - 1];
    return {
      q: `Квадрат разлинован на $10 \\times 10$ клеток (таблица в файле \`18.ods\`). В каждой клетке лежит указанное количество монет. Исполнитель Робот стартует в **левой верхней** клетке и перемещается в **правую нижнюю**, делая за один ход шаг либо **вправо**, либо **вниз**.

Определите **${isMax ? 'максимальную' : 'минимальную'}** денежную сумму, которую может собрать Робот, пройдя из левой верхней клетки в правую нижнюю.`,
      files: [{ name: '18.ods', sheets: { 'Лист1': grid } }],
      answer: String(ans),
      solution: `Строим рядом таблицу динамического программирования (в Calc или на Python):
* в стартовую ячейку копируем \`A1\`;
* по первой строке: \`=предыдущая_слева + текущая_клетка\`;
* по первому столбцу: \`=предыдущая_сверху + текущая_клетка\`;
* для остальных клеток: \`=${isMax ? 'МАКС' : 'МИН'}(сверху; слева) + текущая_клетка\`.

В правой нижней клетке получаем **${ans}**.`,
    };
  }

  // mode === 2: с запрещёнными клетками (0)
  // Поставим 5 запрещённых клеток не на старте/финише и не блокирующих путь
  const blocked = [[2, 3], [2, 4], [5, 5], [6, 2], [7, 7]];
  for (const [r, c] of blocked) grid[r][c] = 0;

  const NEG = -1e9;
  const dp = Array.from({ length: N }, () => Array(N).fill(NEG));
  dp[0][0] = grid[0][0];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (i === 0 && j === 0) continue;
      if (grid[i][j] === 0) { dp[i][j] = NEG; continue; }
      const fromTop = i > 0 ? dp[i - 1][j] : NEG;
      const fromLeft = j > 0 ? dp[i][j - 1] : NEG;
      const best = Math.max(fromTop, fromLeft);
      if (best > NEG / 2) dp[i][j] = best + grid[i][j];
    }
  }
  const ans = dp[N - 1][N - 1];

  return {
    q: `В файле \`18.ods\` дана таблица $10 \\times 10$. Робот движется из **левой верхней** клетки в **правую нижнюю**, шагая только **вправо** или **вниз**. Клетки, в которых записано число **0**, являются **стенами** — заходить в них нельзя.

Определите **максимальную** сумму монет, которую может собрать Робот на допустимом маршруте.`,
    files: [{ name: '18.ods', sheets: { 'Лист1': grid } }],
    answer: String(ans),
    solution: `В динамической таблице для клеток со значением \`0\` (стен) запрещаем переход (в Python задаём \`-10**9\`, в Calc очищаем ячейку или ставим \`-1000000\`).
Для всех остальных клеток берём максимум из достижимых соседей сверху и слева и прибавляем монеты текущей клетки.
Максимальная сумма в правой нижней клетке: **${ans}**.`,
  };
}

export const bank10_18 = {
  10: [
    { id: 'i-10-gen-a', gen: (rnd) => genTask10(rnd, 0) },
    { id: 'i-10-gen-b', gen: (rnd) => genTask10(rnd, 1) },
    { id: 'i-10-gen-c', gen: (rnd) => genTask10(rnd, 2) },
  ],
  11: [
    { id: 'i-11-gen-a', gen: genTask11Serial },
    { id: 'i-11-gen-b', gen: genTask11ExtraBytes },
    { id: 'i-11-gen-c', gen: genTask11MinAlph },
  ],
  12: [
    { id: 'i-12-gen-a', gen: genTask12Digits },
    { id: 'i-12-gen-b', gen: genTask12PrimeSum },
    { id: 'i-12-gen-c', gen: genTask12Sum },
  ],
  13: [
    { id: 'i-13-gen-a', gen: genTask13CountOnes },
    { id: 'i-13-gen-b', gen: genTask13MaskByte },
    { id: 'i-13-gen-c', gen: genTask13LeftRightOnes },
  ],
  14: [
    { id: 'i-14-gen-a', gen: genTask14BigPow },
    { id: 'i-14-gen-b', gen: genTask14Equation },
    { id: 'i-14-gen-c', gen: genTask14MaxZeros },
  ],
  15: [
    { id: 'i-15-gen-a', gen: genTask15Div },
    { id: 'i-15-gen-b', gen: genTask15Coord },
    { id: 'i-15-gen-c', gen: genTask15Segments },
  ],
  16: [
    { id: 'i-16-gen-a', gen: genTask16BigLinear },
    { id: 'i-16-gen-b', gen: genTask16Memo },
    { id: 'i-16-gen-c', gen: genTask16DivRatio },
  ],
  17: [
    { id: 'i-17-gen-a', gen: (rnd) => genTask17(rnd, 0) },
    { id: 'i-17-gen-b', gen: (rnd) => genTask17(rnd, 1) },
    { id: 'i-17-gen-c', gen: (rnd) => genTask17(rnd, 2) },
  ],
  18: [
    { id: 'i-18-gen-a', gen: (rnd) => genTask18(rnd, 0) },
    { id: 'i-18-gen-b', gen: (rnd) => genTask18(rnd, 1) },
    { id: 'i-18-gen-c', gen: (rnd) => genTask18(rnd, 2) },
  ],
};
