/**
 * QR encoder for short links: byte mode, error correction level M, versions
 * 1-6 (up to 106 bytes). Written from the ISO 18004 algorithm so the game
 * needs no QR service and no extra package. Checked against OpenCV's decoder.
 */
type Grid = boolean[][];
/** [data codewords per block...], ec codewords per block, alignment centre. */
const VERSIONS: Array<{ blocks: number[]; ec: number; align: number }> = [
  { blocks: [16], ec: 10, align: 0 },
  { blocks: [28], ec: 16, align: 18 },
  { blocks: [44], ec: 26, align: 22 },
  { blocks: [32, 32], ec: 18, align: 26 },
  { blocks: [43, 43], ec: 24, align: 30 },
  { blocks: [27, 27, 27, 27], ec: 16, align: 34 },
];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 0x80 ? 0x11d : 0);
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0);

function ecBytes(data: number[], n: number): number[] {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((c, j) => {
      next[j]! ^= c;
      next[j + 1]! ^= mul(c, EXP[i]!);
    });
    gen = next;
  }
  const rem = [...data, ...new Array<number>(n).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const f = rem[i]!;
    if (f) gen.forEach((c, j) => (rem[i + j]! ^= mul(c, f)));
  }
  return rem.slice(data.length);
}

export function encodeQr(text: string): Grid {
  const bytes = [...new TextEncoder().encode(text)];
  const vi = VERSIONS.findIndex((v) => bytes.length + 2 <= v.blocks.reduce((a, b) => a + b, 0));
  if (vi < 0) throw new Error('Link is too long for a QR code');
  const { blocks, ec, align } = VERSIONS[vi]!;
  const total = blocks.reduce((a, b) => a + b, 0);

  const bits: number[] = [];
  const put = (v: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  put(4, 4);
  put(bytes.length, 8);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, total * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < total; i++) data.push(i % 2 ? 0x11 : 0xec);

  let at = 0;
  const dataBlocks = blocks.map((n) => data.slice(at, (at += n)));
  const ecBlocks = dataBlocks.map((b) => ecBytes(b, ec));
  const stream: number[] = [];
  for (let i = 0; i < Math.max(...blocks); i++) for (const b of dataBlocks) if (i < b.length) stream.push(b[i]!);
  for (let i = 0; i < ec; i++) for (const b of ecBlocks) stream.push(b[i]!);

  const size = 21 + vi * 4;
  const grid: Grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed: Grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, on: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r]![c] = on;
    fixed[r]![c] = true;
  };
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]] as const) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        set(r0 + r, c0 + c, ring <= 3 && ring !== 2);
      }
    }
  }
  if (align) {
    for (let r = -2; r <= 2; r++)
      for (let c = -2; c <= 2; c++) set(align + r, align + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  }
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const format = (mask: number) => {
    // Level M is 00, so the format data is just the mask number.
    let rem = mask;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const f = ((mask << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((f >> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
    set(7, 8, bit(6));
    set(8, 8, bit(7));
    set(8, 7, bit(8));
    for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
    for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i));
    for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i));
    set(size - 8, 8, true);
  };
  format(0);

  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++) {
      const up = ((right + 1) & 2) === 0;
      const r = up ? size - 1 - k : k;
      for (const c of [right, right - 1]) {
        if (fixed[r]![c]) continue;
        grid[r]![c] = n < stream.length * 8 && ((stream[n >> 3]! >> (7 - (n & 7))) & 1) === 1;
        n++;
      }
    }
  }

  const MASKS: Array<(r: number, c: number) => boolean> = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];
  const flip = (m: number) => {
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++) if (!fixed[r]![c] && MASKS[m]!(r, c)) grid[r]![c] = !grid[r]![c];
  };
  let best = 0;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    flip(m);
    format(m);
    const s = penalty(grid);
    if (s < bestScore) [best, bestScore] = [m, s];
    flip(m);
  }
  flip(best);
  format(best);
  return grid;
}

function penalty(g: Grid): number {
  const n = g.length;
  let score = 0;
  let dark = 0;
  for (const get of [(a: number, b: number) => g[a]![b]!, (a: number, b: number) => g[b]![a]!]) {
    for (let a = 0; a < n; a++) {
      let run = 1;
      let line = get(a, 0) ? '1' : '0';
      for (let b = 1; b < n; b++) {
        line += get(a, b) ? '1' : '0';
        if (get(a, b) === get(a, b - 1)) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score++;
        } else run = 1;
      }
      for (let i = line.indexOf('1011101'); i >= 0; i = line.indexOf('1011101', i + 1)) {
        const before = line.slice(Math.max(0, i - 4), i);
        const after = line.slice(i + 7, i + 11);
        if (!before.includes('1') || !after.includes('1')) score += 40;
      }
    }
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (g[r]![c]) dark++;
      if (r && c && g[r]![c] === g[r - 1]![c] && g[r]![c] === g[r]![c - 1] && g[r]![c] === g[r - 1]![c - 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}
