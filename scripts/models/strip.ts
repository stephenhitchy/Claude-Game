import { Caster, occlude } from './bake.ts';
import { awning, block, board, brick, pick, pipe, reseed, rnd, vent, wall, win } from './city.ts';
import type { Part } from './glb.ts';
import { type Col, GOLD, GLOSS, Kit, lit, METAL } from './kit.ts';
import { abs, ball, blend, cos, egg, floor, limb, min, mix, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/**
 * The rest of The Strip: everything round the corner by The Roost, built to
 * the same coordinates so the two simply sit next to each other. `edge` and
 * `far` belong to it as well; the corner's own railings go when this arrives.
 * It has to match `STRIP` in `sim/chaos/maps.ts`.
 */
const W = 30, D = 20.4, R0 = 5.2, R1 = 8.8, END = 32.4;
/** Where the park stops and the car park starts. */
const GATE = 15.2;
const road = -0.085;

export function strip(): Part[] {
  reseed(4711);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const g = kit('ground');

  /* ---------- underfoot ---------- */
  const slab = (x: number, z: number, w: number, d: number, col: string | V3, top = -0.012 + rnd() * 0.012) =>
    g.box(x, top - 0.12, z, w - 0.045, 0.12, d - 0.045, { r: 0.022, div: 0.34, surf: [0.74, 0, 0, 0], col: (px, _y, pz) => tint(col, '#4a4668', 0.3 * speck(px, 0, pz, 9) * speck(pz, 2, px, 3)) });
  const stone = () => tint(tint('#7d7b9c', '#9a96b4', rnd()), pick(['#a08aa8', '#7f8bb0', '#9c9690']), 0.3);
  const lay = (x0: number, x1: number, z0: number, z1: number, cols: number, rows: number, tone: () => string | V3 = stone) => {
    const [dx, dz] = [(x1 - x0) / cols, (z1 - z0) / rows];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) slab(x0 + (i + 0.5) * dx, z0 + (j + 0.5) * dz, dx, dz, tone());
  };
  lay(18, W, 0, R0 - 0.2, 8, 3);
  lay(18, W, R1 + 0.2, 10.4, 8, 1);
  g.box((18 + W) / 2, -0.4, R0 / 2, W - 18, 0.3, R0, { col: '#3a4274', r: 0, div: 1 });
  g.box((18 + W) / 2, -0.4, (R1 + D) / 2, W - 18, 0.3, D - R1, { col: '#3a4274', r: 0, div: 1 });
  g.box(9, -0.4, (13 + D) / 2, 18, 0.3, D - 13, { col: '#3a4274', r: 0, div: 1 });
  for (const z of [R0 - 0.1, R1 + 0.1]) for (let i = 0; i < 10; i++) {
    const painted = z < 6 && i > 1 && i < 6;
    g.box(18 + (i + 0.5) * 1.2, -0.14, z, 1.17, 0.145, 0.19, { col: painted ? '#d6a53a' : tint('#b9b4cc', '#a29dbb', rnd()), r: 0.045, div: 0.4, surf: [0.7, 0, 0, 0] });
  }
  const tar: Col = (x, _y, z) => tint(tint('#3d3b58', '#504d6e', 0.5 * speck(x, 1, z, 22) + 0.3 * speck(x, 1, z, 5)), '#2c2a46', 0.45 * smooth(0.55, 0.25, abs((((z - R0) % 1.8) + 1.8) % 1.8 - 0.9)));
  g.box((20.4 + END) / 2, -0.3, (R0 + R1) / 2, END - 20.4, 0.215, R1 - R0, { col: tar, r: 0, div: 0.24, surf: [0.62, 0, 0, 0] });
  const paint = (x: number, z: number, w: number, d: number, col: string, y = road) => g.box(x, y - 0.02, z, w, 0.028, d, { col: (px, _y, pz) => tint(col, '#5a5f8c', smooth(0.62, 0.95, speck(px, 3, pz, 16))), r: 0.008, div: 0.09, surf: [0.55, 0, 0, 0] });
  for (let x = 20.0; x < END - 0.6; x += 1.6) if (x < 23.6 || x > 26.2) paint(x, (R0 + R1) / 2, 0.82, 0.11, '#f3d583');
  for (let i = 0; i < 6; i++) paint(24.9, R0 + 0.43 + i * 0.56, 1.7, 0.3, '#dfe5ff');
  g.post(28.4, road - 0.02, 6.2, 0.44, 0.44, 0.032, { col: '#59618f', seg: 22, surf: METAL });
  // The casino's carpet, which has heard some promises.
  g.box(21.8, -0.01, 1.3, 1.9, 0.035, 2.6, { col: (x, _y, z) => (abs(x - 21.8) > 0.82 ? '#e0a93f' : tint('#a3203f', '#6c1636', speck(x, 0, z, 22) * 0.5)), r: 0.012, div: 0.12, surf: [0.95, 0, 0, 0] });

  /* ---------- the park ---------- */
  const lawn: Col = (x, _y, z) => {
    const mow = floor((x + z) / 0.9) % 2 ? 0.16 : 0;
    return tint(tint('#2d6b58', '#4b9a63', 0.55 * speck(x, 0, z, 6) + 0.45 * speck(x, 1, z, 20)), '#1f4a52', mow);
  };
  g.box(GATE / 2, -0.2, (13.12 + D) / 2, GATE - 0.05, 0.185, D - 13.12, { col: lawn, r: 0.03, div: 0.2, surf: [0.92, 0, 0, 0] });
  for (let i = 0; i < 13; i++) g.box((i + 0.5) * (GATE / 13), -0.12, 13.07, GATE / 13 - 0.03, 0.135, 0.14, { col: tint('#b9b4cc', '#a29dbb', rnd()), r: 0.04, div: 0.4, surf: [0.7, 0, 0, 0] });
  // Paths: a ring round the fountain and four ways to it.
  const flag = (x: number, z: number, r: number) => {
    const n = 7;
    const pts: V3[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * PI + x;
      const q = r * (0.82 + 0.24 * speck(x, i, z, 3));
      return [x + sin(a) * q, 0.004, z + cos(a) * q];
    });
    g.poly(pts, [0, 1, 0], { col: tint(stone(), '#cfc4d8', 0.25), surf: [0.8, 0, 0, 0] });
  };
  for (const [r, n] of [[1.86, 15], [2.32, 19]] as const) for (let i = 0; i < n; i++) flag(7.2 + sin((i / n) * 2 * PI + r) * r, 16.7 + cos((i / n) * 2 * PI + r) * r, 0.3);
  for (let i = 0; i < 9; i++) for (const s of [-0.24, 0.24]) {
    if (i < 4) flag(7.2 + s, 13.42 + i * 0.4 + 0.3 * s, 0.24);
    if (i < 8) flag(9.85 + i * 0.68, 16.7 + s, 0.3);
    if (i < 6) flag(0.5 + i * 0.68, 16.7 + s, 0.3);
  }
  for (const [x, z, c] of [[4.6, 15.2, '#ff9ec2'], [9.8, 15.1, '#ffc857'], [4.4, 18.4, '#b99bff'], [10.1, 18.5, '#ff7a6a'], [13.9, 18.0, '#ffc857'], [0.8, 17.6, '#ff9ec2']] as const) {
    // Flower beds. Nobody has ever seen a gardener.
    g.turned(x, -0.02, z, [[0, 0.07], [0.42, 0.06], [0.5, 0.0]], { col: '#4a2f3c', seg: 16 });
    for (let i = 0; i < 11; i++) {
      const [a, r] = [i * 2.4, 0.09 * Math.sqrt(i) + 0.04];
      const [px, pz] = [x + sin(a) * r * 1.2, z + cos(a) * r * 1.2];
      g.tube([[px, 0.03, pz], [px + 0.01, 0.15, pz]], 0.012, { col: '#3f9a6a', seg: 4 });
      g.turned(px, 0.13, pz, [[0, 0], [0.06, 0.02], [0.045, 0.06], [0, 0.07]], { col: tint(c, '#ffffff', 0.25 * rnd()), seg: 6, surf: [0.7, 0, 0.12, 0] });
    }
  }

  /* ---------- the car park ---------- */
  g.box((GATE + W) / 2, -0.2, (10.4 + D) / 2, W - GATE, 0.185, D - 10.4, { col: (x, _y, z) => tint(tint('#46445f', '#57546f', 0.55 * speck(x, 1, z, 20) + 0.3 * speck(x, 1, z, 4)), '#312f49', 0.5 * smooth(0.72, 0.9, speck(x, 5, z, 1.3))), r: 0.01, div: 0.24, surf: [0.7, 0, 0, 0] });
  // Three slabs of the old pavement carry on to the new kerb.
  lay(GATE, 18, 13, 14.1, 2, 1);
  const bay = -0.004;
  for (const z of [12.9, 17.3]) for (let i = 0; i < 4; i++) {
    const x = 18.3 + i * 3.8;
    if (x < W - 0.2) paint(x, z, 0.09, 1.9, '#dfe5ff', bay);
    if (i < 3) paint(x + 1.9, z - 0.95 * (z < 15 ? 1 : -1), 3.8, 0.09, '#dfe5ff', bay);
  }
  // Two arrows. They disagree.
  for (const [x, z, s] of [[21.6, 15.1, 1], [26.6, 15.1, -1]] as const) {
    paint(x, z, 1.1, 0.12, '#f3d583', bay);
    for (const q of [-1, 1]) g.at([x + s * 0.5, bay, z], () => g.box(-s * 0.18, -0.02, 0, 0.46, 0.028, 0.12, { col: '#f3d583', r: 0.008 }), { ry: q * s * 0.75 });
  }
  for (const [x, z, r] of [[23.2, 14.2, 0.6], [28.8, 16.2, 0.45], [17.0, 16.8, 0.7]] as const) {
    const pts: V3[] = Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * 2 * PI;
      const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
      return [x + sin(a) * q, 0.003, z + cos(a) * q * 0.7];
    });
    g.poly(pts, [0, 1, 0], { col: '#232a55', surf: [0.04, 0.3, 0, 0] });
  }

  /* ---------- where it stops ---------- */
  const e = kit('edge');
  const brickish = (x: number, y: number, z: number) => {
    const row = floor(y / 0.16);
    return tint('#56508e', '#6e5f9c', speck(floor((x + z) / 0.36 + (row & 1) * 0.5), row, 2, 1));
  };
  const dirt: Col = (x, y, z) => (y > -0.42 ? '#7c88be' : y > -0.62 ? '#4b5590' : tint(brickish(x, y, z), '#171c3c', 0.35 * smooth(-0.6, -2.2, y)));
  e.box(W / 2 - 1.95, -2.5, D - 0.06, W + 3.9, 2.38, 0.18, { col: dirt, r: 0, div: 0.3 });
  e.box(W - 0.06, -2.5, R0 / 2, 0.18, 2.38, R0, { col: dirt, r: 0, div: 0.3 });
  e.box(W - 0.06, -2.5, (R1 + D) / 2, 0.18, 2.38, D - R1, { col: dirt, r: 0, div: 0.3 });
  e.box((W + END) / 2, -0.72, (R0 + R1) / 2, END - W, 0.42, R1 - R0 + 0.1, { col: '#4b5590', r: 0.03, div: 0.5 });
  for (const z of [R0 + 0.25, R1 - 0.25]) e.box(END - 0.5, -2.6, z, 0.36, 2, 0.36, { col: '#40487e', r: 0.04, div: 0.4 });
  e.at([W + 0.03, -1.75, 15], () => {
    win(e, 0, 0, 1.5, 0.75, { on: true, life: 0, col: '#7fe0ff', cols: 3, rows: 1 });
    win(e, 3.6, 0, 1.0, 0.7, { on: true, life: 0, cols: 2, rows: 1 });
  }, { ry: PI / 2 });
  e.at([4, -1.8, D + 0.03], () => {
    win(e, 0, 0, 1.4, 0.7, { on: true, life: 1, cols: 3, rows: 1 });
    win(e, 9.5, 0, 1.2, 0.7, { on: true, life: 0, col: '#ff9d5c', cols: 2, rows: 1 });
    win(e, 18, 0, 1.2, 0.7, { on: true, life: 0, cols: 2, rows: 1 });
  });
  pipe(e, [[1, -0.95, D + 0.09], [7, -0.95, D + 0.09], [7.2, -1.15, D + 0.09], [7.2, -2.5, D + 0.09]], 0.075, '#a86f55');
  pipe(e, [[15, -2.3, D + 0.1], [15, -1.1, D + 0.1], [15.2, -0.9, D + 0.1], [29.8, -0.9, D + 0.1]], 0.06, '#7c86b8');
  const rail = (ax: number, az: number, bx: number, bz: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const [x, z] = [mix(ax, bx, i / n), mix(az, bz, i / n)];
      e.post(x, -0.02, z, 0.055, 0.045, 0.44, { col: '#c0cbf5', seg: 8, surf: [0.45, 0.3, 0, 0] });
      e.turned(x, 0.42, z, [[0, 0], [0.06, 0.02], [0.065, 0.055], [0.04, 0.095], [0, 0.105]], { col: '#e8eeff', seg: 8, surf: [0.4, 0.3, 0, 0] });
    }
    e.tube([[ax, 0.3, az], [bx, 0.3, bz]], 0.024, { col: '#8e9ad4', surf: [0.45, 0.4, 0, 0] });
  };
  rail(0.05, D - 0.05, W - 0.05, D - 0.05, 20);
  rail(W - 0.05, 0.1, W - 0.05, R0 - 0.15, 4);
  rail(W - 0.05, R1 + 0.15, W - 0.05, D - 0.05, 8);

  /* ---------- the Lucky Duck ---------- */
  const c = kit('casino');
  block(c, 18.15, -3.9, 7.3, 3.9, 3.9, wall('#8c1d3f', 0.3), '#e8b84a', '#3a1430');
  c.at([18.15, 0, 0], () => {
    // Fluted columns, holding up nothing but the tone.
    for (const x of [0.32, 1.86, 5.44, 6.98]) {
      c.box(x, 0, 0.12, 0.5, 0.22, 0.34, { col: '#e8b84a', r: 0.04, surf: GOLD });
      for (let i = -1; i <= 1; i++) c.post(x + i * 0.12, 0.2, 0.13, 0.066, 0.06, 2.0, { col: '#f3dcae', seg: 10, surf: GLOSS });
      c.box(x, 2.18, 0.12, 0.54, 0.16, 0.36, { col: '#e8b84a', r: 0.04, surf: GOLD });
    }
    // The way in. It is always the way in.
    c.box(3.65, 0, 0.08, 2.5, 2.02, 0.2, { col: '#3a1430', r: 0.06, surf: GLOSS });
    for (const s of [-1, 1]) {
      c.box(3.65 + s * 0.53, 0.04, 0.16, 1.0, 1.72, 0.1, { col: (_x, y) => tint('#ffb52e', '#fff0b8', smooth(0.1, 1.6, y)), r: 0.03, surf: lit(0.46), div: 0.3 });
      for (let i = 0; i < 3; i++) c.box(3.65 + s * 0.53, 0.42 + i * 0.5, 0.215, 1.0, 0.035, 0.02, { col: '#8c5a1c', r: 0 });
      c.tube([[3.65 + s * 0.14, 0.55, 0.25], [3.65 + s * 0.14, 1.15, 0.25]], 0.028, { col: '#ffe9ae', surf: GOLD });
    }
    // Reels in the windows either side. Nearly.
    for (const [x0, faces] of [[1.09, ['7', '7', 'D']], [6.21, ['7', 'O', '7']]] as const) {
      c.box(x0, 0.55, 0.05, 1.02, 1.06, 0.12, { col: '#e8b84a', r: 0.05, surf: GOLD });
      faces.forEach((f, i) => {
        const x = x0 - 0.31 + i * 0.31;
        c.box(x, 0.68, 0.115, 0.27, 0.8, 0.03, { col: (_x, y) => tint('#fff8e6', '#c9b6a0', smooth(0.24, 0.42, abs(y - 1.08))), r: 0.01, surf: lit(0.42) });
        const w = c.width(f, 0.3);
        c.neon(f, x - w / 2, 0.93, 0.145, 0.3, f === '7' ? '#e2264d' : '#e08a1c', 0.026, 0.3);
      });
    }
    // Marquee: a gold shelf with a hundred bulbs under it.
    c.box(3.65, 2.08, 0.62, 4.0, 0.2, 1.24, { col: '#e8b84a', r: 0.07, surf: GOLD });
    c.box(3.65, 2.06, 0.62, 3.84, 0.03, 1.1, { col: '#ffe2a0', r: 0, surf: lit(0.5) });
    for (let i = 0; i <= 18; i++) for (const y of [2.12, 2.24]) c.turned(1.74 + i * 0.212, y - 0.02, 1.25, [[0, 0], [0.034, 0.015], [0.034, 0.045], [0, 0.06]], { col: i % 2 ? '#ffd58a' : '#ff9ec2', surf: lit(0.8), seg: 6 });
    // The name, in letters you can see from the airport.
    board(c, 3.65, 2.5, 5.9, 1.12, '#2a0d28', '#ffd27a');
    const w = c.width('LUCKY DUCK', 0.7);
    c.neon('LUCKY DUCK', 3.65 - w / 2, 2.72, 0.2, 0.7, '#ffd23f', 0.042);
    for (const [x, y] of [[0.42, 2.6], [6.88, 2.6]] as const) for (let i = 0; i < 4; i++) c.turned(x, y + i * 0.3, 0.05, [[0, 0], [0.12, 0.05], [0.02, 0.1], [0.12, 0.15], [0, 0.2]], { col: ['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff'][i]!, surf: lit(0.55), seg: 6 });
  });
  // The duck. Four metres tall, solid gold paint, and it knows the odds.
  // On its own, because it does not always stay up there.
  const d = kit('duck');
  const duck = blend(0.12, egg([21.8, 5.0, -1.9], [1.25, 0.86, 1.05]), ball([21.8, 6.12, -1.42], 0.68));
  const tail = blend(0.1, limb([21.8, 5.2, -2.8], [21.8, 5.85, -3.15], 0.3, 0.06));
  d.clay(blend(0.12, duck, tail), [[20.3, 4.05, -3.4], [23.3, 6.95, -0.5]], 0.085, { col: (_x, y) => tint('#f0ac2a', '#ffda4e', smooth(4.2, 6.0, y)), surf: [0.2, 0.55, 0.1, 0] });
  for (const s of [-1, 1]) d.clay(egg([21.8 + s * 1.12, 5.12, -1.95], [0.24, 0.5, 0.72]), [[21.8 + s * 1.12 - 0.32, 4.5, -2.8], [21.8 + s * 1.12 + 0.32, 5.75, -1.1]], 0.085, { col: '#f2b32e', surf: [0.24, 0.5, 0.05, 0] });
  d.clay(blend(0.04, egg([21.8, 6.02, -0.72], [0.34, 0.1, 0.34]), egg([21.8, 5.92, -0.74], [0.26, 0.07, 0.24])), [[21.4, 5.8, -1.15], [22.2, 6.18, -0.3]], 0.05, { col: '#ff6a2e', surf: [0.3, 0, 0.12, 0] });
  // Shades. It is the only way to be taken seriously at that size.
  for (const s of [-1, 1]) d.clay(egg([21.8 + s * 0.27, 6.3, -0.86], [0.25, 0.17, 0.1]), [[21.8 + s * 0.27 - 0.3, 6.08, -1.02], [21.8 + s * 0.27 + 0.3, 6.52, -0.7]], 0.035, { col: '#0a0c1c', surf: [0.08, 0.2, 0, 0] });
  d.box(21.8, 6.3, -0.8, 0.2, 0.05, 0.06, { col: '#0a0c1c', r: 0.02, surf: GLOSS });
  c.turned(21.8, 4.1, -1.9, [[1.5, 0], [1.55, 0.08], [1.4, 0.16], [0, 0.16]], { col: '#e8b84a', seg: 26, surf: GOLD });
  for (let i = 0; i < 18; i++) c.turned(21.8 + 1.46 * sin((i / 18) * 2 * PI), 4.22, -1.9 + 1.46 * cos((i / 18) * 2 * PI), [[0, 0], [0.06, 0.03], [0.05, 0.09], [0, 0.11]], { col: '#ffe2a0', surf: lit(0.85), seg: 6 });
  vent(c, 24.2, 3.9, -2.4);

  /* ---------- the diner ---------- */
  const n = kit('diner');
  block(n, 25.6, -3.6, 4.4, 3.6, 2.6, wall('#2f8f8a', 0.2), '#ff7aa8', '#173a48');
  n.at([25.6, 0, 0], () => {
    for (const y of [0.1, 0.24, 0.38]) n.box(2.2, y, 0.03, 4.36, 0.05, 0.05, { col: '#dfe8ff', r: 0.02, surf: METAL });
    // The big window is a pane the simulation breaks, centred at x 27.35.
    n.box(1.75, 0.6, 0.03, 2.28, 0.62, 0.1, { col: '#dfe8ff', r: 0.04, surf: METAL });
    n.box(1.75, 0.66, 0.07, 2.1, 0.5, 0.04, { col: (_x, y) => tint('#ffb066', '#fff0c2', smooth(0.6, 1.2, y)), r: 0, surf: lit(0.4), div: 0.4 });
    n.box(3.72, 0, 0.05, 0.92, 1.36, 0.12, { col: '#dfe8ff', r: 0.03, surf: METAL });
    n.box(3.72, 0.05, 0.1, 0.74, 1.22, 0.06, { col: (_x, y) => tint('#ff9a5c', '#ffe9b8', smooth(0.1, 1.2, y)), r: 0.02, surf: lit(0.36) });
    awning(n, 1.75, 1.66, 2.6, 0.42, '#ff5d8f', '#fff1f6');
    board(n, 2.2, 1.78, 3.4, 0.72, '#123048', '#ff9ec2');
    const w = n.width('DINER', 0.48);
    n.neon('DINER', 2.2 - w / 2, 1.9, 0.19, 0.48, '#ff7aa8', 0.034);
  });
  // A cup of coffee the size of a car, still hot.
  n.turned(27.8, 2.72, -1.7, [[0, 0], [0.9, 0], [0.98, 0.06], [0.5, 0.12], [0.56, 0.2], [0.78, 0.5], [0.86, 1.05], [0.88, 1.1], [0.8, 1.1], [0.76, 0.98], [0, 0.98]], { col: (_x, y) => (y > 3.68 && y < 3.72 ? '#4a2413' : tint('#fff6ea', '#e6c9d6', smooth(3.4, 2.8, y))), seg: 26, surf: [0.3, 0, 0.06, 0] });
  n.turned(27.8, 3.67, -1.7, [[0.76, 0], [0, 0.015]], { col: '#5a2c14', seg: 22, surf: [0.15, 0, 0, 0] });
  n.tube(Array.from({ length: 9 }, (_, i) => [27.8 + 0.8 + 0.34 * sin((i / 8) * PI), 3.02 + 0.6 * (i / 8), -1.7] as V3), 0.085, { col: '#fff6ea', surf: [0.3, 0, 0, 0], seg: 8 });

  /* ---------- the Bijou ---------- */
  const b = kit('cinema');
  block(b, -3.9, 13.2, 3.9, 7.1, 3.5, brick('#6b3f8f'), '#ffc857', '#2c1c48');
  b.at([0, 0, 20.3], () => {
    // Local x runs back up the street; the doors are under the sign.
    for (const x of [2.1, 3.5, 4.9]) {
      b.box(x, 0, 0.05, 1.16, 1.5, 0.12, { col: '#c98a2c', r: 0.03, surf: GOLD });
      b.box(x, 0.05, 0.1, 0.98, 1.34, 0.06, { col: (_x, y) => tint('#ff8a5c', '#ffe0b0', smooth(0.1, 1.3, y)), r: 0.02, surf: lit(0.34) });
      b.box(x, 0.05, 0.135, 0.03, 1.34, 0.02, { col: '#5a2a4a', r: 0 });
    }
    // Posters. Coming soon since before anyone moved here.
    for (const [x, col, dot] of [[0.8, '#2b9a9a', '#ffc857'], [6.3, '#d8456f', '#fff1dc']] as const) {
      b.box(x, 0.42, 0.05, 0.92, 1.22, 0.07, { col: '#ffc857', r: 0.02, surf: GOLD });
      b.box(x, 0.49, 0.08, 0.78, 1.08, 0.04, { col: (_x, y) => tint(col, '#1a1438', smooth(0.9, 0.5, y) * 0.7), r: 0, surf: lit(0.2) });
      b.clay(blend(0.04, egg([x, 0.9, 0.1], [0.2, 0.25, 0.02]), egg([x, 1.2, 0.1], [0.17, 0.14, 0.02])), [[x - 0.26, 0.6, 0.06], [x + 0.26, 1.4, 0.16]], 0.04, { col: dot });
    }
    // The canopy, lit from underneath, with a title nobody will sit through.
    b.box(3.5, 1.72, 0.66, 5.0, 0.62, 1.32, { col: '#3a1f5c', r: 0.08 });
    b.box(3.5, 1.7, 0.66, 4.84, 0.03, 1.18, { col: '#ffe9bd', r: 0, surf: lit(0.52) });
    b.box(3.5, 1.8, 1.33, 4.7, 0.46, 0.03, { col: '#fff6de', r: 0.01, surf: lit(0.4) });
    const t = 'HOOT NOIR';
    const w = b.width(t, 0.27);
    b.neon(t, 3.5 - w / 2, 1.89, 1.36, 0.27, '#1a1030', 0.02, 0);
    for (let i = 0; i <= 22; i++) for (const y of [1.76, 2.3]) b.turned(1.1 + (i * 4.8) / 22, y - 0.02, 1.33, [[0, 0], [0.03, 0.012], [0.03, 0.04], [0, 0.052]], { col: i % 2 ? '#ffd58a' : '#fff1dc', surf: lit(0.8), seg: 6 });
    // The blade sign, tall enough to be a landmark for lost pigeons.
    b.box(3.5, 2.4, 0.5, 0.86, 3.3, 0.34, { col: '#241241', r: 0.1 });
    // Its side is too thin for letters, so it gets a running line of lamps instead.
    b.at([3.05, 0, 0.5], () => {
      for (let i = 0; i < 8; i++) b.turned(0, 2.66 + i * 0.4, 0.03, [[0, 0], [0.075, 0.03], [0.075, 0.1], [0, 0.13]], { col: i % 2 ? '#ff5d98' : '#ffc857', surf: lit(0.8), seg: 8 });
    }, { ry: -PI / 2 });
    [...'BIJOU'].forEach((ch, i) => {
      const cw = b.width(ch, 0.42);
      b.neon(ch, 3.5 - cw / 2, 5.08 - i * 0.6, 0.7, 0.42, '#ff5d98', 0.034);
    });
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) b.turned(3.5 + s * 0.38, 2.5 + i * 0.3, 0.69, [[0, 0], [0.035, 0.015], [0.035, 0.045], [0, 0.06]], { col: '#ffc857', surf: lit(0.8), seg: 6 });
    for (const x of [0.9, 2.2, 4.8, 6.1]) win(b, x, 2.55, 0.6, 0.62, { frame: '#c9a8f0' });
  }, { ry: PI / 2 });
  vent(b, -2.2, 3.5, 18.6);

  /* ---------- further off ---------- */
  const far = kit('far');
  const tower = (x: number, z: number, w: number, d: number, h: number) => {
    const base = pick(['#2c3470', '#332d6a', '#28386f', '#3b2f68']);
    far.box(x, 0, z, w, h, d, { col: (_x, py) => tint(base, '#141735', 0.55 * (1 - smooth(h - 5, h, py))), r: 0.04, div: 2 });
    for (const [ax, len] of [[0, w], [1, d]] as const) for (let i = 0; i < floor(len / 0.62); i++) for (let j = 0; j < min(6, floor(h / 0.8)); j++) {
      if (rnd() < 0.55) continue;
      const u = -len / 2 + ((i + 0.5) * len) / floor(len / 0.62);
      const col = pick(['#c98a4a', '#a8703f', '#5c7fc0', '#b0688f']);
      far.at([x, h - 0.75 - j * 0.8, z], () => far.box(u, 0, (ax ? w : d) / 2, 0.26, 0.36, 0.02, { col, r: 0, surf: lit(0.12) }), { ry: ax ? PI / 2 : 0 });
    }
  };
  for (const [x, z, w, d, h] of [[24.6, -7, 3.6, 3.4, 5.6], [28.6, -6.6, 3.4, 3.4, 4.6], [32.6, -7.4, 3.4, 3.6, 6.4], [32.8, -2, 3.2, 4.4, 3.8], [-6.8, 21.4, 3.4, 4, 4.8], [-7, 26, 4, 4, 6], [-2.4, 23.4, 3.6, 3.6, 2.6]] as const) tower(x, z, w, d, h);

  // The duck gets its own shading: people will see it from underneath.
  occlude([parts.duck!.geo], new Caster([parts.duck!.geo]), 0.8, 0.55);
  const near = Object.entries(parts).filter(([k]) => k !== 'far' && k !== 'duck');
  occlude(near.map(([, k]) => k.geo), new Caster(near.map(([, k]) => k.geo)), 1.3, 1);
  return Object.entries(parts).map(([name, k]) => ({ name: `strip_${name}`, geo: k.geo }));
}
