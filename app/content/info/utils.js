// Вспомогательные функции для генераторов задач по информатике (КЕГЭ)

export function ri(rnd, a, b) {
  return a + Math.floor(rnd() * (b - a + 1));
}

export function pick(rnd, arr) {
  return arr[Math.floor(rnd() * arr.length)];
}

export function shuffle(rnd, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

export function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function toBase(n, base) {
  const digits = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (n === 0) return '0';
  let x = BigInt(n);
  const b = BigInt(base);
  let res = '';
  while (x > 0n) {
    res = digits[Number(x % b)] + res;
    x /= b;
  }
  return res;
}

export function countDigitInBase(bigVal, base, digit) {
  let x = BigInt(bigVal);
  const b = BigInt(base);
  const d = BigInt(digit);
  if (x === 0n) return d === 0n ? 1 : 0;
  let cnt = 0;
  while (x > 0n) {
    if (x % b === d) cnt++;
    x /= b;
  }
  return cnt;
}

export function ipToInt(octets) {
  return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0;
}

export function intToIp(n) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function popcount32(n) {
  let x = n >>> 0;
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}
