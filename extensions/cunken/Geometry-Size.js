// Name: Geometry Size
// ID: geometrySizeWeird
// Description: Calculate sizes of various geometric shapes
// By: cunken < https://scratch.mit.edu/users/cunken/ >
// License: MIT
(function(Scratch) {
  'use strict';
  if (!Scratch.extensions.unsandboxed) throw new Error('Cần bật Unsandboxed!');

  const rad = d => d * Math.PI / 180;
  const { PI, sin, cos, tan, sqrt, cbrt, abs, floor } = Math;

  const isPrime = n => {
    n = floor(Number(n));
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6)
      if (n % i === 0 || n % (i + 2) === 0) return false;
    return true;
  };

  const regPolyS = (n, a) => (n * a ** 2) / (4 * tan(PI / n));

  class GeometrySizeExtension {
    getInfo() {
      return {
        id: 'geometrySizeWeird',
        name: 'geometry size',
        color1: '#4B0082',
        color2: '#2E0854',
        color3: '#9D4EDD',
        blocks: [
          { blockType: Scratch.BlockType.LABEL, text: '--- S PHẲNG ---' },
          { opcode: 'sTamGiac', blockType: Scratch.BlockType.REPORTER, text: 'S △: đáy [B] cao [H]', arguments: { B: { type: 'number', defaultValue: 6 }, H: { type: 'number', defaultValue: 4 } } },
          { opcode: 'sHeron', blockType: Scratch.BlockType.REPORTER, text: 'S △ 3 cạnh [A] [B] [C]', arguments: { A: { type: 'number', defaultValue: 3 }, B: { type: 'number', defaultValue: 4 }, C: { type: 'number', defaultValue: 5 } } },
          { opcode: 'sVuong', blockType: Scratch.BlockType.REPORTER, text: 'S □: cạnh [A]', arguments: { A: { type: 'number', defaultValue: 5 } } },
          { opcode: 'sChuNhat', blockType: Scratch.BlockType.REPORTER, text: 'S ▭: dài [L] rộng [W]', arguments: { L: { type: 'number', defaultValue: 8 }, W: { type: 'number', defaultValue: 4 } } },
          { opcode: 'sThoi', blockType: Scratch.BlockType.REPORTER, text: 'S ◇: chéo [D1] [D2]', arguments: { D1: { type: 'number', defaultValue: 6 }, D2: { type: 'number', defaultValue: 8 } } },
          { opcode: 'sBinhHanh', blockType: Scratch.BlockType.REPORTER, text: 'S ▱: đáy [B] cao [H]', arguments: { B: { type: 'number', defaultValue: 7 }, H: { type: 'number', defaultValue: 4 } } },
          { opcode: 'sThang', blockType: Scratch.BlockType.REPORTER, text: 'S ⏢: đáy [A] [B] cao [H]', arguments: { A: { type: 'number', defaultValue: 6 }, B: { type: 'number', defaultValue: 10 }, H: { type: 'number', defaultValue: 4 } } },
          { opcode: 'sTron', blockType: Scratch.BlockType.REPORTER, text: 'S ○: r [R]', arguments: { R: { type: 'number', defaultValue: 5 } } },
          { opcode: 'sQuat', blockType: Scratch.BlockType.REPORTER, text: 'S quạt: r [R] góc [DEG]°', arguments: { R: { type: 'number', defaultValue: 5 }, DEG: { type: 'number', defaultValue: 60 } } },
          { opcode: 'sElip', blockType: Scratch.BlockType.REPORTER, text: 'S elip: trục [A] [B]', arguments: { A: { type: 'number', defaultValue: 6 }, B: { type: 'number', defaultValue: 4 } } },

          { blockType: Scratch.BlockType.LABEL, text: '--- CHU VI (P) ---' },
          { opcode: 'pTamGiac', blockType: Scratch.BlockType.REPORTER, text: 'P △ [A] [B] [C]', arguments: { A: { type: 'number', defaultValue: 3 }, B: { type: 'number', defaultValue: 4 }, C: { type: 'number', defaultValue: 5 } } },
          { opcode: 'pChuNhat', blockType: Scratch.BlockType.REPORTER, text: 'P ▭: dài [L] rộng [W]', arguments: { L: { type: 'number', defaultValue: 8 }, W: { type: 'number', defaultValue: 4 } } },
          { opcode: 'pTron', blockType: Scratch.BlockType.REPORTER, text: 'P ○: r [R]', arguments: { R: { type: 'number', defaultValue: 5 } } },
          { opcode: 'pElip', blockType: Scratch.BlockType.REPORTER, text: 'P elip: trục [A] [B]', arguments: { A: { type: 'number', defaultValue: 6 }, B: { type: 'number', defaultValue: 4 } } },

          { blockType: Scratch.BlockType.LABEL, text: '--- ĐA GIÁC NGUYÊN TỐ ---' },
          { opcode: 'sPrimeAny', blockType: Scratch.BlockType.REPORTER, text: 'S đa giác ng.tố [P] cạnh [A]', arguments: { P: { type: 'number', defaultValue: 7 }, A: { type: 'number', defaultValue: 5 } } },
          { opcode: 'pPrimeAny', blockType: Scratch.BlockType.REPORTER, text: 'P đa giác ng.tố [P] cạnh [A]', arguments: { P: { type: 'number', defaultValue: 7 }, A: { type: 'number', defaultValue: 5 } } },
          { opcode: 'sPrimeFixed', blockType: Scratch.BlockType.REPORTER, text: 'S đều [P] cạnh [A]', arguments: { P: { type: 'string', menu: 'primeMenu', defaultValue: '7' }, A: { type: 'number', defaultValue: 5 } } },

          { blockType: Scratch.BlockType.LABEL, text: '--- TÍNH NGƯỢC ---' },
          { opcode: 'revSqP', blockType: Scratch.BlockType.REPORTER, text: 'S □ [S] → P', arguments: { S: { type: 'number', defaultValue: 25 } } },
          { opcode: 'revCirR', blockType: Scratch.BlockType.REPORTER, text: 'S ○ [S] → r', arguments: { S: { type: 'number', defaultValue: 78.54 } } },
          { opcode: 'revCirP', blockType: Scratch.BlockType.REPORTER, text: 'S ○ [S] → P', arguments: { S: { type: 'number', defaultValue: 78.54 } } },
          { opcode: 'revTriH', blockType: Scratch.BlockType.REPORTER, text: 'S △ [S] đáy [B] → h', arguments: { S: { type: 'number', defaultValue: 12 }, B: { type: 'number', defaultValue: 6 } } },
          { opcode: 'revPrimeA', blockType: Scratch.BlockType.REPORTER, text: 'S ng.tố [P] = [S] → cạnh', arguments: { P: { type: 'number', defaultValue: 7 }, S: { type: 'number', defaultValue: 90.85 } } },
          { opcode: 'revSphereR', blockType: Scratch.BlockType.REPORTER, text: 'V cầu [V] → r', arguments: { V: { type: 'number', defaultValue: 113.1 } } },

          { blockType: Scratch.BlockType.LABEL, text: '--- TỨ GIÁC ABCD ---' },
          { opcode: 'tg1', blockType: Scratch.BlockType.REPORTER, text: 'TG L1: AC [D1] BD [D2] góc [DEG]°', arguments: { D1: { type: 'number', defaultValue: 10 }, D2: { type: 'number', defaultValue: 8 }, DEG: { type: 'number', defaultValue: 90 } } },
          { opcode: 'tg2', blockType: Scratch.BlockType.REPORTER, text: 'TG L2: AB [A] BC [B] CD [C] DA [D] ∠A [ANG1]° ∠C [ANG2]°', arguments: { A: { type: 'number', defaultValue: 4 }, B: { type: 'number', defaultValue: 5 }, C: { type: 'number', defaultValue: 4 }, D: { type: 'number', defaultValue: 5 }, ANG1: { type: 'number', defaultValue: 90 }, ANG2: { type: 'number', defaultValue: 90 } } },
          { opcode: 'tg3', blockType: Scratch.BlockType.REPORTER, text: 'TG L3: A([X1],[Y1]) B([X2],[Y2]) C([X3],[Y3]) D([X4],[Y4])', arguments: { X1: { type: 'number', defaultValue: 0 }, Y1: { type: 'number', defaultValue: 0 }, X2: { type: 'number', defaultValue: 4 }, Y2: { type: 'number', defaultValue: 0 }, X3: { type: 'number', defaultValue: 4 }, Y3: { type: 'number', defaultValue: 3 }, X4: { type: 'number', defaultValue: 0 }, Y4: { type: 'number', defaultValue: 3 } } },

          { blockType: Scratch.BlockType.LABEL, text: '--- KHỐI 3D ---' },
          { opcode: 'vCau', blockType: Scratch.BlockType.REPORTER, text: 'V cầu: r [R]', arguments: { R: { type: 'number', defaultValue: 3 } } },
          { opcode: 'sCau', blockType: Scratch.BlockType.REPORTER, text: 'S mặt cầu: r [R]', arguments: { R: { type: 'number', defaultValue: 3 } } },
          { opcode: 'vVuong', blockType: Scratch.BlockType.REPORTER, text: 'V vuông: cạnh [A]', arguments: { A: { type: 'number', defaultValue: 4 } } },
          { opcode: 'vHop', blockType: Scratch.BlockType.REPORTER, text: 'V hộp: dài [L] rộng [W] cao [H]', arguments: { L: { type: 'number', defaultValue: 5 }, W: { type: 'number', defaultValue: 3 }, H: { type: 'number', defaultValue: 2 } } },
          { opcode: 'vTru', blockType: Scratch.BlockType.REPORTER, text: 'V trụ: r [R] cao [H]', arguments: { R: { type: 'number', defaultValue: 3 }, H: { type: 'number', defaultValue: 5 } } },
          { opcode: 'vNon', blockType: Scratch.BlockType.REPORTER, text: 'V nón: r [R] cao [H]', arguments: { R: { type: 'number', defaultValue: 3 }, H: { type: 'number', defaultValue: 5 } } },
          { opcode: 'vChopTG', blockType: Scratch.BlockType.REPORTER, text: 'V chóp △: đáy [B] cao đáy [HB] cao [H]', arguments: { B: { type: 'number', defaultValue: 4 }, HB: { type: 'number', defaultValue: 3 }, H: { type: 'number', defaultValue: 6 } } },
          { opcode: 'vChopThang', blockType: Scratch.BlockType.REPORTER, text: 'V chóp ⏢: đáy [A] [B] cao đáy [HD] cao [H]', arguments: { A: { type: 'number', defaultValue: 6 }, B: { type: 'number', defaultValue: 4 }, HD: { type: 'number', defaultValue: 3 }, H: { type: 'number', defaultValue: 5 } } },
          { opcode: 'vNonCut', blockType: Scratch.BlockType.REPORTER, text: 'V nón cụt: R [R1] r [R2] cao [H]', arguments: { R1: { type: 'number', defaultValue: 5 }, R2: { type: 'number', defaultValue: 2 }, H: { type: 'number', defaultValue: 4 } } },
          { opcode: 'vXuyen', blockType: Scratch.BlockType.REPORTER, text: 'V xuyến: R [R1] r [R2]', arguments: { R1: { type: 'number', defaultValue: 5 }, R2: { type: 'number', defaultValue: 2 } } },
          { opcode: 'vPlatonic', blockType: Scratch.BlockType.REPORTER, text: 'V đều [TYPE] cạnh [A]', arguments: { TYPE: { type: 'string', menu: 'platonicMenu', defaultValue: '4' }, A: { type: 'number', defaultValue: 3 } } }
        ],
        menus: {
          primeMenu: {
            acceptReporters: true,
            items: [
              { text: '5 (Ngũ giác)', value: '5' },
              { text: '7 (Thất giác)', value: '7' },
              { text: '11 (Thập nhất giác)', value: '11' },
              { text: '13 (Thập tam giác)', value: '13' },
              { text: '17 (Thập thất giác)', value: '17' },
              { text: '19 (Thập cửu giác)', value: '19' },
              { text: '23 (Nhị thập tam giác)', value: '23' },
              { text: '29 (Nhị thập cửu giác)', value: '29' },
              { text: '31 (Tam thập nhất giác)', value: '31' }
            ]
          },
          platonicMenu: {
            acceptReporters: true,
            items: [
              { text: 'Tứ diện (4 mặt)', value: '4' },
              { text: 'Lập phương (6 mặt)', value: '6' },
              { text: 'Bát diện (8 mặt)', value: '8' },
              { text: 'Thập nhị diện (12 mặt)', value: '12' },
              { text: 'Nhị thập diện (20 mặt)', value: '20' }
            ]
          }
        }
      };
    }

    sTamGiac = ({ B, H }) => 0.5 * B * H;
    sVuong = ({ A }) => A ** 2;
    sChuNhat = ({ L, W }) => L * W;
    sThoi = ({ D1, D2 }) => 0.5 * D1 * D2;
    sBinhHanh = ({ B, H }) => B * H;
    sThang = ({ A, B, H }) => 0.5 * (+A + +B) * H;
    sTron = ({ R }) => PI * R ** 2;
    sQuat = ({ R, DEG }) => PI * R ** 2 * (DEG / 360);
    sElip = ({ A, B }) => PI * A * B;

    sHeron = ({ A, B, C }) => {
      const [a, b, c] = [+A, +B, +C], p = (a + b + c) / 2, v = p * (p - a) * (p - b) * (p - c);
      return v > 0 ? sqrt(v) : 'Sai cạnh!';
    };

    pTamGiac = ({ A, B, C }) => +A + +B + +C;
    pChuNhat = ({ L, W }) => 2 * (+L + +W);
    pTron = ({ R }) => 2 * PI * R;
    pElip = ({ A, B }) => {
      const [a, b] = [+A, +B];
      return PI * (3 * (a + b) - sqrt((3 * a + b) * (a + 3 * b)));
    };

    sPrimeAny = ({ P, A }) => {
      const p = floor(Number(P));
      return p >= 3 && isPrime(p) ? regPolyS(p, Number(A)) : 'Không phải số nguyên tố!';
    };
    pPrimeAny = ({ P, A }) => {
      const p = floor(Number(P));
      return p >= 3 && isPrime(p) ? p * Number(A) : 'Không phải số nguyên tố!';
    };
    sPrimeFixed = ({ P, A }) => regPolyS(Number(P), Number(A));

    revSqP = ({ S }) => S >= 0 ? 4 * sqrt(S) : 'S âm!';
    revCirR = ({ S }) => S >= 0 ? sqrt(S / PI) : 'S âm!';
    revCirP = ({ S }) => S >= 0 ? 2 * sqrt(PI * S) : 'S âm!';
    revTriH = ({ S, B }) => B != 0 ? (2 * S) / B : 'Đáy = 0!';
    revPrimeA = ({ P, S }) => {
      const p = floor(Number(P));
      if (p < 3 || !isPrime(p)) return 'Không phải số nguyên tố!';
      return S >= 0 ? sqrt((4 * S * tan(PI / p)) / p) : 'S âm!';
    };
    revSphereR = ({ V }) => cbrt((3 * V) / (4 * PI));

    tg1 = ({ D1, D2, DEG }) => 0.5 * D1 * D2 * sin(rad(DEG));
    tg2 = ({ A, B, C, D, ANG1, ANG2 }) => {
      const [a, b, c, d] = [+A, +B, +C, +D], s = (a + b + c + d) / 2;
      const v = (s - a) * (s - b) * (s - c) * (s - d) - a * b * c * d * cos(rad((+ANG1 + +ANG2) / 2)) ** 2;
      return v >= 0 ? sqrt(v) : 'Sai hình!';
    };
    tg3 = ({ X1, Y1, X2, Y2, X3, Y3, X4, Y4 }) =>
      0.5 * abs(X1 * Y2 - Y1 * X2 + X2 * Y3 - Y2 * X3 + X3 * Y4 - Y3 * X4 + X4 * Y1 - Y4 * X1);

    vCau = ({ R }) => (4 / 3) * PI * R ** 3;
    sCau = ({ R }) => 4 * PI * R ** 2;
    vVuong = ({ A }) => A ** 3;
    vHop = ({ L, W, H }) => L * W * H;
    vTru = ({ R, H }) => PI * R ** 2 * H;
    vNon = ({ R, H }) => (1 / 3) * PI * R ** 2 * H;
    vChopTG = ({ B, HB, H }) => (1 / 6) * B * HB * H;
    vChopThang = ({ A, B, HD, H }) => (1 / 6) * (+A + +B) * HD * H;
    vNonCut = ({ R1, R2, H }) => (1 / 3) * PI * H * (R1 ** 2 + R1 * R2 + R2 ** 2);
    vXuyen = ({ R1, R2 }) => 2 * PI ** 2 * R1 * R2 ** 2;
    vPlatonic = ({ TYPE, A }) => {
      const a3 = A ** 3;
      const k = { '4': sqrt(2) / 12, '6': 1, '8': sqrt(2) / 3, '12': (15 + 7 * sqrt(5)) / 4, '20': (5 * (3 + sqrt(5))) / 12 };
      return (k[TYPE] || 0) * a3;
    };
  }

  Scratch.extensions.register(new GeometrySizeExtension());
})(Scratch);