// Name: check prime number
// ID: primeArcanaRange
// Description: Check if a number is prime and perform various prime-related operations
// By: cunken < https://scratch.mit.edu/users/cunken/ >
// License: MIT
(function(Scratch) {
  'use strict';
  if (!Scratch.extensions.unsandboxed) throw new Error('Cần bật Unsandboxed!');

  const { floor, sqrt, max, min } = Math;

  const isPrime = n => {
    n = floor(+n);
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6)
      if (n % i === 0 || n % (i + 2) === 0) return false;
    return true;
  };

  // Sàng nguyên tố trên đoạn [lo, hi] (trả mảng số nguyên tố)
  const primesInRange = (lo, hi) => {
    const a = max(2, floor(+lo)), b = floor(+hi);
    if (a > b) return [];
    // Nếu đoạn quá lớn (> 2e7 phần tử), đếm/lọc trực tiếp để tránh tràn RAM
    if (b - a > 20000000) {
      const out = [];
      for (let x = a; x <= b; x++) if (isPrime(x)) out.push(x);
      return out;
    }
    const sieve = new Uint8Array(b + 1);
    const lim = floor(sqrt(b));
    for (let i = 2; i <= lim; i++) {
      if (!sieve[i]) for (let j = i * i; j <= b; j += i) sieve[j] = 1;
    }
    const res = [];
    for (let x = a; x <= b; x++) if (!sieve[x]) res.push(x);
    return res;
  };

  class PrimeArcanaExtension {
    getInfo() {
      return {
        id: 'primeArcanaRange',
        name: 'prime arcana',
        color1: '#1E4D4B',
        color2: '#12302F',
        color3: '#38B2AC',
        blocks: [
          { blockType: Scratch.BlockType.LABEL, text: '--- ĐẾM & TRUY VẤN [A..B] ---' },
          {
            opcode: 'countPrimes',
            blockType: Scratch.BlockType.REPORTER,
            text: 'số ng.tố từ [A] đến [B]',
            arguments: {
              A: { type: 'number', defaultValue: 1 },
              B: { type: 'number', defaultValue: 100 }
            }
          },
          {
            opcode: 'sumPrimes',
            blockType: Scratch.BlockType.REPORTER,
            text: 'tổng ng.tố từ [A] đến [B]',
            arguments: {
              A: { type: 'number', defaultValue: 1 },
              B: { type: 'number', defaultValue: 50 }
            }
          },
          {
            opcode: 'listPrimes',
            blockType: Scratch.BlockType.REPORTER,
            text: 'dãy ng.tố [A]..[B] nối [SEP]',
            arguments: {
              A: { type: 'number', defaultValue: 1 },
              B: { type: 'number', defaultValue: 30 },
              SEP: { type: 'string', defaultValue: ', ' }
            }
          },
          {
            opcode: 'countTwins',
            blockType: Scratch.BlockType.REPORTER,
            text: 'cặp sinh đôi (p,p+2) [A]..[B]',
            arguments: {
              A: { type: 'number', defaultValue: 1 },
              B: { type: 'number', defaultValue: 100 }
            }
          },

          { blockType: Scratch.BlockType.LABEL, text: '--- KỲ THÚ & KIỂM TRA ---' },
          {
            opcode: 'isPrimeBlock',
            blockType: Scratch.BlockType.BOOLEAN,
            text: '[N] là số ng.tố?',
            arguments: { N: { type: 'number', defaultValue: 97 } }
          },
          {
            opcode: 'nthPrime',
            blockType: Scratch.BlockType.REPORTER,
            text: 'số ng.tố thứ [K]',
            arguments: { K: { type: 'number', defaultValue: 10 } }
          },
          {
            opcode: 'nearPrime',
            blockType: Scratch.BlockType.REPORTER,
            text: 'ng.tố [DIR] [N]',
            arguments: {
              DIR: { type: 'string', menu: 'dirMenu', defaultValue: 'gần nhất' },
              N: { type: 'number', defaultValue: 100 }
            }
          }
        ],
        menus: {
          dirMenu: {
            acceptReporters: true,
            items: [
              { text: 'gần nhất', value: 'gần nhất' },
              { text: 'kế tiếp (>=)', value: 'sau' },
              { text: 'trước đó (<=)', value: 'trước' }
            ]
          }
        }
      };
    }

    countPrimes = ({ A, B }) => primesInRange(A, B).length;
    sumPrimes = ({ A, B }) => primesInRange(A, B).reduce((s, x) => s + x, 0);
    listPrimes = ({ A, B, SEP }) => primesInRange(A, B).join(String(SEP));

    countTwins = ({ A, B }) => {
      const ps = primesInRange(A, B);
      let cnt = 0;
      for (let i = 0; i + 1 < ps.length; i++) if (ps[i + 1] - ps[i] === 2) cnt++;
      return cnt;
    };

    isPrimeBlock = ({ N }) => isPrime(N);

    nthPrime = ({ K }) => {
      const k = floor(+K);
      if (k < 1) return 'K >= 1!';
      let cnt = 0, x = 1;
      while (cnt < k) { x++; if (isPrime(x)) cnt++; }
      return x;
    };

    nearPrime = ({ DIR, N }) => {
      let x = floor(+N);
      if (DIR === 'sau') {
        if (x < 2) return 2;
        while (!isPrime(x)) x++;
        return x;
      }
      if (DIR === 'trước') {
        if (x < 2) return 'Không có!';
        while (x >= 2 && !isPrime(x)) x--;
        return x >= 2 ? x : 'Không có!';
      }
      // gần nhất
      if (x <= 2) return 2;
      let d = 0;
      while (true) {
        if (isPrime(x - d)) return x - d;
        if (isPrime(x + d)) return x + d;
        d++;
      }
    };
  }

  Scratch.extensions.register(new PrimeArcanaExtension());
})(Scratch);