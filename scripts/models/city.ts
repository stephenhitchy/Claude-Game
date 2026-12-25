import { Caster, occlude } from './bake.ts';
import type { Part } from './glb.ts';
import { type Col, type Finish, GLOSS, Kit, lit, METAL } from './kit.ts';
import { abs, blend, cos, egg, floor, hypot, limb, max, min, mix, PI, relief, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/**
 * The corner outside The Roost, as a model somebody spent a winter on. It has
 * to match `sim/arena.ts` and the shop fronts in `chaos/things.ts`: x runs
 * along the shops, z comes toward you, and nothing here is solid that the
 * simulation does not already know about.
 */
let seed = 20;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const pick = <T>(xs: readonly T[]): T => xs[floor(rnd() * xs.length)]!;
const INK = '#141a33';
const WARM = ['#ffd58a', '#ffc46b', '#ffe3ae', '#ffb35c'];

/** Paint with a hand-mixed look: slightly lighter at the top, slightly mottled. */
const wall = (c: string, lo = 0.24): Col => (x, y, z) => tint(tint(c, '#1b1a3a', lo * (1 - smooth(0, 1.1, y))), '#ffffff', 0.05 * speck(x, y, z, 7));

/** Brick courses, modelled as paint so they cost nothing. */
const brick = (c: string): Col => (x, y, z) => {
  const row = floor(y / 0.13);
  const u = (abs(x) > 1e-6 ? x + z : z) / 0.3 + (row & 1) * 0.5;
  const q = tint(c, speck(floor(u), row, 1, 1) > 0.5 ? '#2a1838' : '#ffd9c0', 0.13 * speck(floor(u), row, 3, 1));
  return tint(q, '#1b1a3a', 0.2 * (1 - smooth(0, 1.2, y)));
};

interface Win {
  on?: boolean;
  frame?: string;
  col?: string;
  /** 0 empty, 1 curtains, 2 blinds, 3 somebody lives there. */
  life?: number;
  cols?: number;
  rows?: number;
}
/** Lit windows with somebody behind them: x, middle height, z, width, height, wall. */
export const PANES: Array<[number, number, number, number, number, 0 | 1]> = [];
/** A window you could reach into. Local axes: x along the wall, z out of it. */
function win(k: Kit, x: number, y: number, w: number, h: number, o: Win = {}): void {
  const frame = o.frame ?? '#e9e2f2';
  const on = o.on ?? rnd() < 0.62;
  const life = o.life ?? floor(rnd() * 4);
  const c = o.col ?? pick(WARM);
  k.box(x, y, 0.012, w, h, 0.03, { r: 0, col: on ? (_x, py) => tint(c, '#fff4d8', smooth(y, y + h, py) * 0.5) : (_x, py) => tint('#1d2450', '#3c4a8c', smooth(y, y + h, py)), surf: on ? lit(0.34) : [0.12, 0, 0, 0] });
  const t = 0.045;
  for (const s of [-1, 1]) k.box(x + (s * (w + t)) / 2, y - t, 0.035, t, h + t * 2, 0.09, { col: frame, r: 0.012 });
  for (const yy of [y - t, y + h]) k.box(x, yy, 0.035, w + t * 2, t, 0.09, { col: frame, r: 0.012 });
  for (let i = 1; i < (o.cols ?? 2); i++) k.box(x - w / 2 + (w * i) / (o.cols ?? 2), y, 0.03, 0.022, h, 0.04, { col: frame, r: 0 });
  for (let i = 1; i < (o.rows ?? 2); i++) k.box(x, y + (h * i) / (o.rows ?? 2), 0.03, w, 0.022, 0.04, { col: frame, r: 0 });
  k.box(x, y - t - 0.035, 0.06, w + 0.18, 0.04, 0.14, { col: tint(frame, '#7a6fa8', 0.35), r: 0.012 });
  if (!on) return;
  // Empty ones, and ones somebody lives behind. Who lives there is drawn by the game (neighbours.ts), so they can move.
  if (life !== 2) {
    const { at, out } = k.where([x, y + h / 2, 0.029]);
    const n = (v: number) => Number(v.toFixed(3));
    PANES.push([n(at[0]), n(at[1]), n(at[2]), w, h, Math.abs(out[0]) > 0.5 ? 1 : 0]);
  }
  if (life === 1) for (const s of [-1, 1]) k.box(x + s * w * 0.36, y + 0.01, 0.03, w * 0.24, h - 0.02, 0.012, { col: pick(['#c2476a', '#8b5fc0', '#3d8a8a']), r: 0, surf: [0.9, 0, 0.06, 0] });
  if (life === 2) for (let i = 0; i < 5; i++) k.box(x, y + h * (0.52 + i * 0.095), 0.032, w - 0.03, 0.016, 0.012, { col: '#8a6f5a', r: 0 });
}
function awning(k: Kit, x: number, y: number, w: number, reach: number, a: string, b: string): void {
  const n = Math.round(w / 0.26);
  const drop = reach * 0.62;
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + ((i + 0.5) * w) / n;
    const col = i % 2 ? b : a;
    k.at([px, y, 0.02], () => k.box(0, 0, reach / 2 + 0.02, w / n - 0.004, 0.03, hypot(reach, drop) - 0.02, { col, r: 0.008, div: 0.3 }), { rx: Math.atan2(drop, reach) });
    k.turned(px, y - drop - 0.1, reach + 0.005, [[0, 0], [w / n / 2 - 0.004, 0.03], [w / n / 2 - 0.004, 0.115]], { col, seg: 8 });
  }
  k.box(x, y - 0.015, 0.03, w + 0.06, 0.06, 0.07, { col: '#f1e8ff', r: 0.02 });
  for (const s of [-1, 1]) k.tube([[x + s * (w / 2 - 0.05), y - drop - 0.55, 0.02], [x + s * (w / 2 - 0.05), y - drop + 0.02, reach - 0.02]], 0.014, { col: '#3a3f6e', surf: METAL });
}
function board(k: Kit, x: number, y: number, w: number, h: number, col: string, bulbs = '#ffd27a'): void {
  k.box(x, y, 0.07, w, h, 0.12, { col, r: 0.04, div: 0.35, surf: [0.5, 0, 0, 0] });
  k.box(x, y - 0.02, 0.045, w + 0.1, h + 0.04, 0.08, { col: tint(col, '#ffffff', 0.22), r: 0.03 });
  const n = Math.round(w / 0.24);
  for (let i = 0; i <= n; i++) for (const yy of [y + 0.03, y + h - 0.03]) k.turned(x - w / 2 + 0.05 + ((w - 0.1) * i) / n, yy - 0.018, 0.125, [[0, 0], [0.02, 0.008], [0.02, 0.028], [0, 0.036]], { col: bulbs, surf: lit(0.7), seg: 6 });
}
/** Walls, a proper cornice and a roof with things on it. */
function block(k: Kit, x0: number, z0: number, w: number, d: number, h: number, col: Col, trim: string, roof: string, o: { cornice?: boolean } = {}): void {
  k.box(x0 + w / 2, 0, z0 + d / 2, w, h, d, { col, r: 0.05, div: 0.42 });
  k.box(x0 + w / 2, h - 0.03, z0 + d / 2, w - 0.24, 0.05, d - 0.24, { col: roof, r: 0, div: 0.5 });
  const lip = 0.26, t = 0.15;
  for (const [x, z, a, b] of [[x0 + w / 2, z0 + t / 2, w, t], [x0 + w / 2, z0 + d - t / 2, w, t], [x0 + t / 2, z0 + d / 2, t, d], [x0 + w - t / 2, z0 + d / 2, t, d]] as const) k.box(x, h - 0.02, z, a, lip, b, { col, r: 0.03, div: 0.4 });
  if (o.cornice !== false) {
    k.box(x0 + w / 2, h + 0.17, z0 + d / 2 , w + 0.14, 0.09, d + 0.14, { col: trim, r: 0.035, div: 0.5 });
    // Hollow the cap out so the roof still shows.
    k.box(x0 + w / 2, h + 0.255, z0 + d / 2, w - 0.3, 0.012, d - 0.3, { col: roof, r: 0, div: 0.5 });
    k.box(x0 + w / 2, h - 0.12, z0 + d / 2, w + 0.08, 0.07, d + 0.08, { col: trim, r: 0.025 });
  }
}
const vent = (k: Kit, x: number, y: number, z: number) => {
  k.box(x, y, z, 0.62, 0.34, 0.5, { col: '#8f97c4', r: 0.05, surf: [0.55, 0.3, 0, 0] });
  k.post(x, y + 0.34, z, 0.19, 0.19, 0.03, { col: '#4a5288', seg: 14 });
  for (let i = 0; i < 4; i++) k.box(x, y + 0.07 + i * 0.06, z + 0.25, 0.46, 0.02, 0.02, { col: '#4a5288', r: 0 });
};
const pipe = (k: Kit, pts: V3[], r = 0.05, col = '#7c86b8') => k.tube(pts, r, { col, surf: [0.5, 0.35, 0, 0], seg: 8 });
const lamplit: Finish = { surf: lit(0.8) };

export function city(): Part[] {
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- the ground ---------- */
  const g = kit('ground');
  const R0 = 5.2, R1 = 8.8, W = 18, D = 13, END = 20.4;
  // Every slab is its own piece, set by somebody who mostly cared.
  const lay = (z0: number, z1: number, rows: number) => {
    const dz = (z1 - z0) / rows;
    for (let r = 0; r < rows; r++) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const dx = W / n;
        const tone = rnd();
        const col = tint(tint('#7d7b9c', '#9a96b4', tone), pick(['#a08aa8', '#7f8bb0', '#9c9690']), 0.3);
        k3(g, (i + 0.5) * dx, z0 + (r + 0.5) * dz, dx - 0.045, dz - 0.045, -0.012 + rnd() * 0.012, col);
      }
    }
  };
  function k3(k: Kit, x: number, z: number, w: number, d: number, top: number, col: V3): void {
    k.box(x, top - 0.12, z, w, 0.12, d, { r: 0.022, div: 0.34, surf: [0.74, 0, 0, 0], col: (px, _y, pz) => tint(col, '#4a4668', 0.3 * speck(px, 0, pz, 9) * speck(pz, 2, px, 3)) });
  }
  lay(0, R0 - 0.2, 3);
  lay(R1 + 0.2, D, 3);
  g.box(W / 2, -0.4, D / 2, W, 0.3, D, { col: '#3a4274', r: 0, div: 1 });
  for (const [z, s] of [[R0 - 0.1, 1], [R1 + 0.1, -1]] as const) for (let i = 0; i < 15; i++) {
    const painted = i > 9 && i < 13 && s > 0;
    g.box((i + 0.5) * 1.2, -0.14, z, 1.17, 0.145, 0.19, { col: painted ? '#d6a53a' : tint('#b9b4cc', '#a29dbb', rnd()), r: 0.045, div: 0.4, surf: [0.7, 0, 0, 0] });
  }
  // Road: dark, matte, slightly sunk, with paint that has seen some taxis.
  const tar: Col = (x, _y, z) => {
    const lane = abs((((z - R0) % 1.8) + 1.8) % 1.8 - 0.9);
    return tint(tint('#3d3b58', '#504d6e', 0.5 * speck(x, 1, z, 22) + 0.3 * speck(x, 1, z, 5)), '#2c2a46', 0.45 * smooth(0.55, 0.25, lane));
  };
  g.box((END - 3.9) / 2 , -0.3, (R0 + R1) / 2, END + 3.9, 0.215, R1 - R0, { col: tar, r: 0, div: 0.24, surf: [0.62, 0, 0, 0] });
  const road = -0.085;
  const stripe = (x: number, z: number, w: number, d: number, col = '#f3d583') => g.box(x, road - 0.02, z, w, 0.028, d, { col: (px, _y, pz) => tint(col, '#5a5f8c', smooth(0.62, 0.95, speck(px, 3, pz, 16))), r: 0.008, div: 0.09, surf: [0.55, 0, 0, 0] });
  for (let x = 0.8; x < END - 0.6; x += 1.6) if (x < 2.6 || x > 4.9) stripe(x, (R0 + R1) / 2, 0.82, 0.11);
  for (let i = 0; i < 6; i++) stripe(3.8, R0 + 0.43 + i * 0.56, 1.7, 0.3, '#dfe5ff');
  // Manhole, drains, and a patch where they never finished the job.
  g.post(12.6, road - 0.02, 7.9, 0.44, 0.44, 0.032, { col: '#59618f', seg: 22, surf: METAL });
  g.post(12.6, road + 0.002, 7.9, 0.36, 0.36, 0.016, { col: '#454c78', seg: 20, surf: METAL });
  for (let i = -2; i <= 2; i++) g.box(12.6 + i * 0.12, road + 0.014, 7.9, 0.05, 0.01, 0.46 - abs(i) * 0.07, { col: '#6b74a6', r: 0, surf: METAL });
  g.box(9.4, road - 0.02, 8.1, 1.7, 0.026, 0.9, { col: '#2f355e', r: 0.01, div: 0.3 });
  for (const x of [5.6, 13]) for (let i = 0; i < 5; i++) g.box(x + i * 0.09, road, R0 + 0.09, 0.045, 0.012, 0.14, { col: '#20264a', r: 0 });
  // Puddles keep a little of whatever sign is nearest.
  for (const [x, z, r] of [[7.3, 8.1, 0.8], [15.2, 5.9, 0.62], [1.4, 7.9, 0.5]] as const) {
    const pts: V3[] = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * 2 * PI;
      const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
      return [x + sin(a) * q, road + 0.012, z + cos(a) * q * 0.62];
    });
    g.poly(pts, [0, 1, 0], { col: '#232a55', surf: [0.04, 0.3, 0, 0] });
  }
  // The carpet, and the rope that decides who matters.
  g.box(2.9, -0.01, 0.86, 1.3, 0.035, 1.72, { col: (x, _y, z) => (abs(x - 2.9) > 0.54 ? '#e0a93f' : tint('#b2264c', '#7e1a3c', speck(x, 0, z, 26) * 0.5)), r: 0.012, div: 0.1, surf: [0.95, 0, 0, 0] });

  /* ---------- the edge of the model ---------- */
  const e = kit('edge');
  const dirt: Col = (x, y, z) => (y > -0.42 ? '#7c88be' : y > -0.62 ? '#4b5590' : tint(brickish(x, y, z), '#171c3c', 0.35 * smooth(-0.6, -2.2, y)));
  const brickish = (x: number, y: number, z: number) => {
    const row = floor(y / 0.16);
    return tint('#56508e', '#6e5f9c', speck(floor((x + z) / 0.36 + (row & 1) * 0.5), row, 2, 1));
  };
  e.box(W / 2 - 1.95, -2.5, D - 0.09, W + 3.9, 2.38, 0.18, { col: dirt, r: 0, div: 0.3 });
  e.box(W - 0.09, -2.5, R0 / 2, 0.18, 2.38, R0, { col: dirt, r: 0, div: 0.3 });
  e.box(W - 0.09, -2.5, (R1 + D) / 2, 0.18, 2.38, D - R1, { col: dirt, r: 0, div: 0.3 });
  e.box((W + END) / 2, -0.72, (R0 + R1) / 2, END - W, 0.42, R1 - R0 + 0.1, { col: '#4b5590', r: 0.03, div: 0.5 });
  for (const z of [R0 + 0.25, R1 - 0.25]) e.box(END - 0.5, -2.6, z, 0.36, 2, 0.36, { col: '#40487e', r: 0.04, div: 0.4 });
  // A basement flat with the light left on, and the plumbing that explains the smell.
  e.at([W, -1.75, 11.1], () => win(e, 0, 0, 1.5, 0.75, { on: true, life: 3, col: '#ff9d5c', cols: 3, rows: 1 }), { ry: PI / 2 });
  e.at([5.4, -1.8, D], () => {
    win(e, 0, 0, 1.2, 0.7, { on: true, life: 1, cols: 2, rows: 1 });
    win(e, 7.2, 0, 1.2, 0.7, { on: true, life: 0, col: '#7fe0ff', cols: 2, rows: 1 });
  });
  pipe(e, [[0.6, -0.95, D + 0.09], [3.6, -0.95, D + 0.09], [3.8, -1.15, D + 0.09], [3.8, -2.5, D + 0.09]], 0.075, '#a86f55');
  pipe(e, [[8, -2.3, D + 0.1], [8, -1.1, D + 0.1], [8.2, -0.9, D + 0.1], [17.8, -0.9, D + 0.1]], 0.06, '#7c86b8');
  pipe(e, [[W + 0.09, -1.0, 0.4], [W + 0.09, -1.0, 4.6]], 0.07, '#a86f55');
  // Railing: the posts mark the line; past it there is only downwards.
  const rail = (ax: number, az: number, bx: number, bz: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const [x, z] = [mix(ax, bx, i / n), mix(az, bz, i / n)];
      e.post(x, -0.02, z, 0.055, 0.045, 0.44, { col: '#c0cbf5', seg: 8, surf: [0.45, 0.3, 0, 0] });
      e.turned(x, 0.42, z, [[0, 0], [0.06, 0.02], [0.065, 0.055], [0.04, 0.095], [0, 0.105]], { col: '#e8eeff', seg: 8, surf: [0.4, 0.3, 0, 0] });
    }
    e.tube([[ax, 0.3, az], [bx, 0.3, bz]], 0.024, { col: '#8e9ad4', surf: [0.45, 0.4, 0, 0] });
  };
  rail(0.05, D - 0.05, W - 0.05, D - 0.05, 12);
  rail(W - 0.05, 0.1, W - 0.05, R0 - 0.15, 4);
  rail(W - 0.05, R1 + 0.15, W - 0.05, D - 0.05, 3);

  /* ---------- The Roost ---------- */
  const c = kit('roost');
  block(c, 0.35, -3.9, 4.9, 3.9, 3.35, wall('#5b3f9e'), '#8d6fd6', '#2b2350');
  c.at([0.35, 0, 0], () => {
    // Quilted front, like the inside of an expensive box.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
      const [x, y] = [0.32 + i * 0.53, 0.32 + j * 0.44];
      if (x > 1.72 && x < 3.38 && y < 1.75) continue;
      c.clay(egg([x, y, 0], [0.255, 0.21, 0.055]), [[x - 0.28, y - 0.24, 0.001], [x + 0.28, y + 0.24, 0.08]], 0.075, { col: tint('#6a49b4', '#7d5cc8', rnd()), surf: [0.42, 0, 0, 0] });
    }
    // Door: light, bass and bad decisions leaking out.
    c.box(2.55, 0, 0.1, 1.62, 1.78, 0.2, { col: '#231a45', r: 0.05, surf: GLOSS });
    c.box(2.55, 0.03, 0.17, 1.18, 1.56, 0.1, { col: (_x, y) => tint('#ff3f86', '#ffa3c4', smooth(0.1, 1.5, y)), r: 0.02, surf: lit(0.42), div: 0.3 });
    c.box(2.55, 0.03, 0.225, 0.035, 1.56, 0.03, { col: '#231a45', r: 0 });
    for (const s of [-1, 1]) c.tube([[2.55 + s * 0.09, 0.55, 0.25], [2.55 + s * 0.09, 1.0, 0.25]], 0.022, { col: '#ffd27a', surf: [0.2, 1, 0, 0] });
    // Short, because of who has to stand under it.
    c.turned(2.55, 1.8, 0.02, [[0.52, 0], [0.57, 0.04], [0.52, 0.09], [0.14, 0.13], [0, 0.13]], { col: '#8d6fd6', seg: 24 });
    // The sign.
    board(c, 2.45, 2.12, 4.3, 0.98, '#241b47', '#ff9ec2');
    const w = c.width('THE ROOST', 0.6);
    c.neon('THE ROOST', 2.45 - w / 2, 2.31, 0.19, 0.6, '#ff5d98', 0.036);
    // Posters for nights that are over.
    for (const [x, a, b] of [[0.97, '#6ff2cf', '#ffc857'], [4.02, '#ffc857', '#ff7aa8']] as const) {
      c.box(x, 0.45, 0.06, 0.98, 0.84, 0.07, { col: '#1c1638', r: 0.02 });
      c.box(x, 0.5, 0.085, 0.88, 0.74, 0.04, { col: '#3b2a7c', r: 0, surf: lit(0.1) });
      c.at([x - 0.12, 0.88, 0.108], () => c.poly(Array.from({ length: 16 }, (_, i) => [0.17 * sin((i / 16) * 2 * PI), 0.17 * cos((i / 16) * 2 * PI), 0] as V3).toReversed(), [0, 0, 1], { col: a, surf: lit(0.28) }));
      c.at([x + 0.2, 0.78, 0.11], () => c.poly(Array.from({ length: 16 }, (_, i) => [0.12 * sin((i / 16) * 2 * PI), 0.12 * cos((i / 16) * 2 * PI), 0] as V3).toReversed(), [0, 0, 1], { col: b, surf: lit(0.28) }));
    }
    // Rope and posts.
    for (const x of [1.72, 3.38]) {
      for (const z of [0.45, 1.5]) {
        c.post(x, 0, z, 0.13, 0.11, 0.04, { col: '#c79438', surf: [0.25, 1, 0, 0], seg: 14 });
        c.post(x, 0.03, z, 0.026, 0.026, 0.66, { col: '#e8b84a', surf: [0.2, 1, 0, 0], seg: 8 });
        c.turned(x, 0.67, z, [[0, 0], [0.05, 0.02], [0.055, 0.055], [0.03, 0.09], [0, 0.1]], { col: '#ffd977', surf: [0.2, 1, 0, 0], seg: 10 });
      }
      c.tube(Array.from({ length: 11 }, (_, i) => [x, 0.62 - 0.22 * sin((i / 10) * PI), 0.45 + 1.05 * (i / 10)] as V3), 0.036, { col: '#c22a54', surf: [0.75, 0, 0, 0], seg: 8 });
    }
  });
  vent(c, 1.5, 3.6, -2.6);
  // A disco ball on the roof, because of course there is.
  c.post(4.2, 3.55, -1.4, 0.05, 0.05, 0.5, { col: '#3a3f6e', surf: METAL });
  c.turned(4.2, 4.0, -1.4, Array.from({ length: 11 }, (_, i) => [0.42 * sin((i / 10) * PI), 0.42 - 0.42 * cos((i / 10) * PI)] as [number, number]), { col: (x, y, z) => (speck(x, y, z, 11) > 0.55 ? '#ffd9f0' : '#9fb4ff'), surf: [0.12, 0.9, 0.05, 0], seg: 20 });

  /* ---------- Pizza By The Slice ---------- */
  const p = kit('pizza');
  block(p, 5.6, -3.6, 3.6, 3.6, 2.95, brick('#b3642f'), '#f0c078', '#4a2a3c');
  p.at([5.6, 0, 0], () => {
    // Shop window: this is the pane the simulation breaks, centred at x 6.85.
    p.box(1.25, 0.12, 0.03, 2.06, 0.98, 0.1, { col: '#6d2f28', r: 0.03 });
    p.box(1.25, 0.23, 0.07, 1.9, 0.8, 0.04, { col: (_x, y) => tint('#ff9a45', '#ffe2a0', smooth(0.25, 1, y)), r: 0, surf: lit(0.36), div: 0.4 });
    for (let i = 0; i < 4; i++) p.turned(0.6 + i * 0.42, 0.26, 0.12, [[0, 0], [0.15, 0], [0.16, 0.03], [0.13, 0.035], [0, 0.04]], { col: i % 2 ? '#e2632d' : '#f0b64a', seg: 12 });
    p.box(2.88, 0, 0.03, 0.94, 1.18, 0.1, { col: '#6d2f28', r: 0.03 });
    p.box(2.88, 0.05, 0.07, 0.76, 1.06, 0.05, { col: '#ffdf9c', r: 0.01, surf: lit(0.32) });
    p.box(2.88, 0.05, 0.1, 0.76, 0.34, 0.03, { col: '#8c3a2a', r: 0.01 });
    awning(p, 1.8, 1.6, 3.4, 0.5, '#c93a2c', '#fff1dc');
    board(p, 1.8, 2.05, 3.1, 0.66, '#7c2a22');
    const w = p.width('PIZZA', 0.4);
    p.neon('PIZZA', 1.8 - w / 2, 2.18, 0.18, 0.4, '#ffb14a', 0.03);
  });
  // The oven flue, working late.
  p.box(8.4, 2.95, -2.4, 0.62, 1.05, 0.62, { col: brick('#8c4a34'), r: 0.03, div: 0.3 });
  p.box(8.4, 3.98, -2.4, 0.74, 0.1, 0.74, { col: '#5b3a4c', r: 0.03 });
  vent(p, 6.6, 3.2, -2.2);

  /* ---------- the walk-up ---------- */
  const a = kit('walkup');
  block(a, 9.55, -3.9, 4, 3.9, 4.35, brick('#8f3d48'), '#d58a7c', '#3c2240');
  a.at([9.55, 0, 0], () => {
    for (const y of [1.55, 2.55, 3.45]) for (let i = 0; i < 4; i++) win(a, 0.55 + i * 0.97, y, 0.5, 0.66, { frame: '#f0d9d0' });
    a.box(2.02, 0, 0.05, 1.0, 1.24, 0.12, { col: '#43253c', r: 0.03 });
    a.box(2.02, 0.03, 0.09, 0.78, 1.1, 0.08, { col: '#3f63b8', r: 0.03, surf: [0.4, 0, 0, 0] });
    a.turned(2.28, 0.52, 0.14, [[0, 0], [0.035, 0.01], [0.035, 0.05], [0, 0.06]], { col: '#ffd27a', surf: [0.2, 1, 0, 0], seg: 8 });
    for (const x of [0.6, 3.4]) win(a, x, 0.35, 0.62, 0.7, { frame: '#f0d9d0' });
    a.box(2.02, 0, 0.3, 1.2, 0.1, 0.5, { col: '#8d88b8', r: 0.03 });
    // Fire escape.
    for (const y of [2.38, 3.3]) {
      a.box(3.15, y, 0.28, 1.5, 0.03, 0.5, { col: '#262b52', r: 0 });
      for (let i = 0; i <= 8; i++) a.box(2.4 + i * 0.187, y, 0.52, 0.022, 0.34, 0.022, { col: '#343b6b', r: 0 });
      a.box(3.15, y + 0.33, 0.52, 1.52, 0.03, 0.03, { col: '#343b6b', r: 0 });
    }
    for (const s of [0, 0.16]) a.tube([[2.55, 2.4, 0.36 + s], [3.5, 3.3, 0.36 + s]], 0.016, { col: '#343b6b' });
    for (let i = 1; i < 8; i++) a.box(2.55 + i * 0.119, 2.4 + i * 0.1125, 0.44, 0.03, 0.02, 0.17, { col: '#343b6b', r: 0 });
    // Somebody's herbs.
    a.box(0.55, 2.46, 0.16, 0.56, 0.1, 0.16, { col: '#b8653b', r: 0.02 });
    a.clay(relief(blend(0.05, ...[-0.18, 0, 0.17].map((q) => egg([0.55 + q, 2.62, 0.17], [0.11, 0.09, 0.09]))), (x, y, z) => 0.02 * speck(x, y, z, 18)), [[0.2, 2.5, 0.02], [0.92, 2.76, 0.32]], 0.036, { col: '#3f9a6a' });
  });
  // Water tank.
  a.at([11.2, 4.45, -2.3], () => {
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) a.box(x, 0, z, 0.09, 0.62, 0.09, { col: '#3a3f6e', r: 0.01 });
    a.turned(0, 0.6, 0, [[0, 0], [0.74, 0], [0.76, 0.06], [0.72, 1.0], [0.74, 1.04]], { col: (x, y, z) => tint('#8a5a4a', '#6d4342', speck(floor(Math.atan2(x, z) * 5), 0, 0, 1) * 0.8 + 0.1 * speck(x, y, z, 6)), seg: 22 });
    a.turned(0, 1.62, 0, [[0.82, 0], [0.84, 0.03], [0, 0.55]], { col: '#5a3444', seg: 22 });
    for (const y of [0.78, 1.42]) a.turned(0, y, 0, [[0.755, 0], [0.77, 0.02], [0.755, 0.04]], { col: '#2d3158', seg: 22, surf: METAL });
  });

  /* ---------- Karaoke ---------- */
  const q = kit('karaoke');
  block(q, 13.95, -3.9, 4.05, 3.9, 3.2, wall('#1b7a7c'), '#6fd8cf', '#123848');
  q.at([13.95, 0, 0], () => {
    board(q, 2.02, 2.28, 3.5, 0.82, '#142a4a', '#9fe8ff');
    const w = q.width('KARAOKE', 0.5);
    q.neon('KARAOKE', 2.02 - w / 2, 2.44, 0.19, 0.5, '#6fc6ff', 0.033);
    q.box(1.35, 0.32, 0.03, 2.06, 0.98, 0.1, { col: '#0f3c46', r: 0.03 });
    q.box(1.35, 0.43, 0.07, 1.9, 0.8, 0.04, { col: (_x, y) => tint('#ff6fa8', '#ffc4dc', smooth(0.45, 1.2, y)), r: 0, surf: lit(0.34), div: 0.4 });
    // Two regulars, mid-ballad.
    for (const [x, s] of [[1.0, 1], [1.72, 0.86]] as const) q.clay(blend(0.05, egg([x, 0.55, 0.1], [0.17 * s, 0.2 * s, 0.03]), egg([x, 0.84 * s + 0.08, 0.1], [0.14 * s, 0.12 * s, 0.03]), limb([x - 0.1, 0.94, 0.1], [x - 0.14, 1.04, 0.1], 0.03, 0.01), limb([x + 0.1, 0.94, 0.1], [x + 0.14, 1.04, 0.1], 0.03, 0.01)), [[x - 0.25, 0.43, 0.06], [x + 0.25, 1.1, 0.16]], 0.035, { col: '#2b1a3c' });
    q.box(3.12, 0, 0.05, 1.0, 1.44, 0.12, { col: '#0f3c46', r: 0.03 });
    q.box(3.12, 0.04, 0.09, 0.8, 1.3, 0.08, { col: '#e2703a', r: 0.03, surf: [0.4, 0, 0, 0] });
    q.box(3.12, 0.85, 0.135, 0.5, 0.36, 0.02, { col: '#ffe2a0', r: 0, surf: lit(0.3) });
  });
  q.at([18, 0, 0], () => {
    for (const y of [0.5, 1.7]) for (let i = 0; i < 4; i++) win(q, 0.5 + i * 0.95, y, 0.52, 0.66, { frame: '#bfeae6' });
  }, { ry: PI / 2 });
  vent(q, 15, 3.45, -2.5);
  // A satellite dish listening for better songs.
  q.post(17, 3.45, -1.6, 0.04, 0.04, 0.5, { col: '#6d78ad', surf: METAL });
  q.at([17, 4.05, -1.55], () => q.turned(0, 0, 0, [[0, 0], [0.2, 0.03], [0.36, 0.13], [0.38, 0.13], [0.22, 0.0], [0, -0.03]], { col: '#dfe6ff', seg: 18 }), { rx: 1, ry: 0.6 });

  /* ---------- the hotel ---------- */
  const h = kit('hotel');
  block(h, -3.9, 0.35, 3.9, 4.5, 3.75, wall('#a83f5e'), '#f0a0a8', '#3f1f3c');
  h.at([0, 0, 4.85], () => {
    for (const y of [1.35, 2.5]) for (let i = 0; i < 4; i++) win(h, 1.45 + i * 0.86, y, 0.46, 0.7, { frame: '#ffe0dc' });
    h.box(2.75, 0, 0.05, 1.3, 1.08, 0.12, { col: '#4a1c34', r: 0.03 });
    for (const s of [-1, 1]) h.box(2.75 + s * 0.28, 0.03, 0.1, 0.5, 0.96, 0.06, { col: (_x, y) => tint('#ffc46b', '#fff0c0', smooth(0, 1, y)), r: 0.01, surf: lit(0.38) });
    h.box(2.75, 1.1, 0.32, 1.7, 0.11, 0.66, { col: '#7e2744', r: 0.04 });
    for (let i = 0; i < 6; i++) h.turned(2.05 + i * 0.28, 1.06, 0.58, [[0, 0], [0.025, 0.012], [0.025, 0.04]], { col: '#ffe2a0', ...lamplit, seg: 6 });
    // Vertical sign, one letter to a floor.
    h.box(0.5, 0.95, 0.12, 0.62, 2.6, 0.2, { col: '#2a1638', r: 0.05, div: 0.4 });
    [...'HOTEL'].forEach((ch, i) => h.neon(ch, 0.36, 3.08 - i * 0.48, 0.25, 0.36, '#ffc857', 0.027));
  }, { ry: PI / 2 });
  h.at([0, 0, 4.85], () => {
    for (let i = 0; i < 3; i++) win(h, -3.2 + i * 1.2, 2.95, 0.5, 0.5, { frame: '#ffe0dc' });
  });
  vent(h, -2.4, 4.0, 1.6);
  h.at([-1.2, 4.0, 3.6], () => {
    // Deckchair and a drink. Someone has the right idea.
    h.box(0, 0.16, 0, 0.34, 0.04, 0.5, { col: '#ffc857', r: 0.01 });
    h.at([0, 0.18, -0.25], () => h.box(0, 0, 0, 0.34, 0.5, 0.04, { col: '#ff7aa8', r: 0.01 }), { rx: -0.5 });
    h.post(0.36, 0, 0.05, 0.05, 0.06, 0.16, { col: '#8fd3ff', surf: GLOSS, seg: 8 });
  }, { ry: 0.6 });

  /* ---------- the tunnel ---------- */
  const t = kit('tunnel');
  const stone: Col = (x, y, z) => {
    const row = floor(y / 0.34);
    return tint(tint('#565f9c', '#6b75b4', speck(floor((x + z) / 0.62 + (row & 1) * 0.5), row, 5, 1)), '#232850', 0.25 * (1 - smooth(0, 1.4, y)));
  };
  t.box(-1.95, 0, 5.07, 3.9, 3.0, 0.24, { col: stone, r: 0.03, div: 0.4 });
  t.box(-1.95, 0, 8.93, 3.9, 3.0, 0.24, { col: stone, r: 0.03, div: 0.4 });
  t.box(-1.95, 2.05, 7, 3.9, 0.95, 3.7, { col: stone, r: 0.03, div: 0.4 });
  t.box(-3.86, -0.1, 7, 0.1, 2.2, 3.7, { col: '#0a0d20', r: 0 });
  // Voussoirs: the wedge stones that hold an arch up.
  for (let i = 0; i <= 12; i++) {
    const an = (i / 12) * PI;
    t.at([0.03, 1.02 + 0.98 * sin(an), 7 - 1.72 * cos(an)], () => t.box(0, -0.16, 0, 0.2, 0.33, 0.4, { col: i === 6 ? '#a9b4ec' : tint('#7d88c8', '#8f9ad8', rnd()), r: 0.03 }), { rx: Math.atan2(cos(an) * 0.98, sin(an) * 1.72) * -1 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.box(0.03, -0.08 + i * 0.36, 7 + s * 1.76, 0.2, 0.34, 0.3, { col: tint('#7d88c8', '#8f9ad8', rnd()), r: 0.03 });
  for (const s of [-1, 1]) t.clay((x, y, z) => max(max(abs(x + 0.12) - 0.1, abs(y - 1.62) - 0.46), 1 - hypot((y - 1.02) / 0.98, (z - 7) / 1.72)) * 0.6, [[-0.24, 1.1, s < 0 ? 5.18 : 7.4], [0.02, 2.1, s < 0 ? 6.6 : 8.82]], 0.075, { col: stone });
  t.at([0, 0, 9.05], () => {
    t.box(2.05, 2.3, 0.05, 2.5, 0.46, 0.1, { col: '#e9bd4e', r: 0.03, div: 0.3 });
    t.box(2.05, 2.35, 0.085, 2.38, 0.36, 0.04, { col: '#f6d476', r: 0.01, surf: lit(0.1) });
    for (let i = 0; i < 11; i++) t.box(0.98 + i * 0.215, 2.47, 0.108, i % 4 === 3 ? 0.03 : 0.13, 0.12, 0.012, { col: INK, r: 0 });
  }, { ry: PI / 2 });
  for (const z of [5.6, 8.4]) {
    t.box(0.08, 2.32, z, 0.12, 0.16, 0.16, { col: '#3a3f6e', r: 0.02 });
    t.turned(0.16, 2.2, z, [[0, 0], [0.07, 0.03], [0.08, 0.12]], { col: '#ff6b5c', ...lamplit, seg: 10 });
  }
  t.box(-1.95, 3.0, 7, 3.9, 0.14, 4.1, { col: '#7a7fae', r: 0.04, div: 0.6 });
  t.box(-1.95, 3.13, 7, 3.6, 0.02, 3.8, { col: '#39345c', r: 0, div: 0.6 });

  /* ---------- the arcade ---------- */
  const r = kit('arcade');
  block(r, -3.9, 9.35, 3.9, 3.65, 2.8, wall('#2c56b0'), '#7fb0ff', '#1a2858');
  r.at([0, 0, 13], () => {
    board(r, 1.83, 1.95, 3.3, 0.76, '#131c44', '#8ff5da');
    const w = r.width('ARCADE', 0.46);
    r.neon('ARCADE', 1.83 - w / 2, 2.1, 0.19, 0.46, '#6ff2cf', 0.032);
    r.box(1.15, 0.2, 0.03, 1.78, 1.08, 0.1, { col: '#16275c', r: 0.03 });
    r.box(1.15, 0.29, 0.06, 1.6, 0.9, 0.04, { col: '#1c2a72', r: 0, surf: lit(0.12) });
    ['#ff5d8f', '#6ff2cf', '#ffc857'].forEach((col, i) => {
      r.box(0.66 + i * 0.5, 0.29, 0.1, 0.38, 0.74, 0.07, { col: tint(col, '#1a1438', 0.55), r: 0.02 });
      r.box(0.66 + i * 0.5, 0.68, 0.135, 0.28, 0.24, 0.02, { col, r: 0, surf: lit(0.55) });
    });
    r.box(2.76, 0, 0.04, 1.0, 1.3, 0.1, { col: '#16275c', r: 0.03 });
    r.box(2.76, 0.04, 0.08, 0.8, 1.16, 0.05, { col: (_x, y) => tint('#5fb8ff', '#c9f0ff', smooth(0, 1.2, y)), r: 0.01, surf: lit(0.34) });
  }, { ry: PI / 2 });
  r.at([-3.9, 0, 13], () => {
    for (let i = 0; i < 3; i++) win(r, 0.7 + i * 1.2, 0.8, 0.62, 0.8, { frame: '#c4d8ff' });
  });
  // A giant joystick on the roof. It does nothing. Everybody has tried.
  r.at([-1.9, 3.05, 11.2], () => {
    r.box(0, 0, 0, 1.0, 0.34, 1.0, { col: '#26305f', r: 0.08 });
    r.post(0, 0.32, 0, 0.3, 0.24, 0.1, { col: '#141a3a', seg: 16 });
    r.tube([[0, 0.38, 0], [0.12, 0.92, 0.04]], 0.06, { col: '#c5cdf2', surf: METAL, seg: 8 });
    r.at([0.14, 0.86, 0.05], () => r.turned(0, 0, 0, Array.from({ length: 9 }, (_, i) => [0.25 * sin((i / 8) * PI), 0.25 - 0.25 * cos((i / 8) * PI)] as [number, number]), { col: '#ff4a6a', surf: [0.18, 0, 0, 0], seg: 18 }));
    r.post(0.32, 0.33, 0.34, 0.1, 0.1, 0.06, { col: '#ffc857', surf: lit(0.25), seg: 12 });
  }, { ry: 0.5 });

  /* ---------- the landmark ---------- */
  const l = kit('landmark');
  l.box(-2.2, 0, -2.2, 4.4, 5.2, 4.4, { col: brick('#3d4a94'), r: 0.05, div: 0.55 });
  for (const y of [3.75]) for (let i = 0; i < 4; i++) {
    l.at([-4.4, 0, 0], () => win(l, 0.65 + i * 1.03, y, 0.54, 0.8, { frame: '#b8c4f4' }));
    l.at([0, 0, 0], () => win(l, 0.65 + i * 1.03, y, 0.54, 0.8, { frame: '#b8c4f4' }), { ry: PI / 2 });
  }
  l.box(-2.2, 5.18, -2.2, 4.6, 0.14, 4.6, { col: '#7f8edb', r: 0.04 });
  for (const [x, z] of [[-4.1, -0.3], [-0.3, -0.3], [-0.3, -4.1], [-2.2, -0.3], [-0.3, -2.2]] as const) l.box(x, 5.3, z, 0.18, 0.7, 0.18, { col: '#2a3060', r: 0.02 });
  l.box(-2.15, 5.95, -2.15, 4.9, 2.5, 4.9, { col: '#171d40', r: 0.1, div: 0.8, surf: [0.55, 0, 0, 0] });
  const face = (word: string, col: string, ry: number, o: V3) => l.at(o, () => {
    const hgt = 1.62;
    // Condensed until it fits the board, like any landlord would.
    const fit = 4.2 / l.width(word, hgt);
    l.neon(word, 0.35, 0.44, 0.13, hgt, col, 0.07, 1, fit);
    for (let i = 0; i <= 14; i++) for (const y of [0.13, 2.37]) l.turned(0.16 + (4.58 * i) / 14, y - 0.03, 0.03, [[0, 0], [0.045, 0.02], [0.045, 0.055], [0, 0.075]], { col: '#ffd58a', surf: lit(0.75), seg: 8 });
    for (let i = 1; i < 7; i++) for (const x of [0.16, 4.74]) l.turned(x, 0.13 + (2.24 * i) / 7 - 0.03, 0.03, [[0, 0], [0.045, 0.02], [0.045, 0.055], [0, 0.075]], { col: '#ffd58a', surf: lit(0.75), seg: 8 });
  }, { ry });
  face('AFTER', '#ff5d98', 0, [-4.6, 5.95, 0.3]);
  face('HOURS', '#ffc857', PI / 2, [0.3, 5.95, 0.3]);

  /* ---------- everything else, politely out of focus ---------- */
  const far = kit('skyline');
  const tower = (x: number, z: number, w: number, d: number, h: number, y = 0) => {
    const base = pick(['#2c3470', '#332d6a', '#28386f', '#3b2f68']);
    far.box(x, y, z, w, h, d, { col: (_x, py) => tint(base, '#141735', 0.55 * (1 - smooth(y + h - 5, y + h, py))), r: 0.04, div: 2 });
    for (const [ax, len] of [[0, w], [1, d]] as const) {
      const n = floor(len / 0.62);
      for (let i = 0; i < n; i++) for (let j = 0; j < min(7, floor(h / 0.8)); j++) {
        if (rnd() < 0.55) continue;
        const u = -len / 2 + ((i + 0.5) * len) / n;
        const col = pick(['#c98a4a', '#a8703f', '#5c7fc0', '#b0688f']);
        far.at([x, y + h - 0.75 - j * 0.8, z], () => far.box(u, 0, (ax ? w : d) / 2, 0.26, 0.36, 0.02, { col, r: 0, surf: lit(0.12) }), { ry: ax ? PI / 2 : 0 });
      }
    }
  };
  for (const [x, z, w, d, hh] of [[2.6, -7, 4.6, 3.4, 5.4], [7.4, -6.6, 3.6, 3.4, 4.2], [11.4, -7.2, 3.4, 3.6, 6.6], [15.6, -6.8, 4, 3.4, 5], [20.6, -3, 3.4, 4, 3.4], [20.4, -8, 4, 4, 6.2], [-7, 2.4, 3.4, 4.6, 5.2], [-6.8, 7.4, 3.2, 4, 4.4], [-7.2, 12, 3.6, 4, 5.6], [-7.6, -5, 4.4, 5, 7.4], [-2, -8, 4, 4, 6.4], [-6.6, 17, 4, 4, 4]] as const) tower(x, z, w, d, hh);
  // The city carries on below the edge of the table.
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    const [x, z] = [i * 4.6 - 5 + rnd() * 1.4, j * 4.6 - 5 + rnd() * 1.4];
    if (x < 21 && z < 15.5) continue;
    const hh = 3 + rnd() * 4;
    tower(x, z, 2.4 + rnd() * 1.2, 2.4 + rnd() * 1.2, hh, -12 - rnd() * 3);
  }

  const near = Object.entries(parts).filter(([n]) => n !== 'skyline');
  occlude(near.map(([, k]) => k.geo), new Caster(near.map(([, k]) => k.geo)), 1.3, 1);
  return Object.entries(parts).map(([name, k]) => ({ name, geo: k.geo }));
}
