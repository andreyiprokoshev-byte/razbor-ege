// Вспомогательные функции для детерминированных генераторов (без внешних зависимостей)

export function randInt(rnd, min, max) {
  return min + Math.floor(rnd() * (max - min + 1));
}

export function pick(rnd, arr) {
  return arr[Math.floor(rnd() * arr.length)];
}

export function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

/** Форматирует конечную десятичную дробь или целое без лишних нулей и артефактов float */
export function fmt(x, maxDec = 6) {
  const n = Number(x.toFixed(maxDec));
  return Object.is(n, -0) ? '0' : String(n);
}

/** Форматирует слагаемое со знаком для формул: + 3x или - 3x */
export function signed(n, varStr = '') {
  if (n === 0) return '';
  const sign = n > 0 ? '+' : '-';
  const abs = Math.abs(n);
  if (varStr && abs === 1) return `${sign} ${varStr}`;
  return `${sign} ${abs}${varStr}`;
}
