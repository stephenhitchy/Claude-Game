import { BALLROOM, MANOR, MANOR_GIGS, TOP, UP } from '../../src/shared/sim/chaos/manor.ts';
import { bell, candles, chandelier, flytrap, flytrapShut, ghost } from './beasts.ts';
import { armor, armorBlade, candlestick, cooker } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import './floors3.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { outline } from './shape.ts';
import { abs, ball, blend, cos, egg, floor, limb, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** Quiet Hours, with the front and the roof taken off so that you can see who is in. */
const W = 34, D = 28, HIGH = 5.4;

/** A tall window with the moon in it. */
function moonlit(k: Kit, u: number, y: number, w: number, h: number): void {
  k.box(u, y, 0.02, w + 0.22, h, 0.1, { col: '#8f6044', r: 0.03 });
  k.box(u, y + 0.08, 0.05, w, h - 0.08, 0.06, { col: (_x, py) => tint('#2f4a8a', '#b8dcff', smooth(y, y + h, py) * 0.8), r: 0, div: 0.3, surf: lit(0.42) });
  k.turned(u, y + h - 0.02, 0.0, [[w / 2 + 0.11, 0], [w / 2 + 0.11, 0.02]], { col: '#8f6044', seg: 4 });
  for (let i = 1; i < 3; i++) k.box(u - w / 2 + (w * i) / 3, y + 0.08, 0.09, 0.035, h - 0.1, 0.03, { col: '#6a4430', r: 0 });
  for (let i = 1; i < 4; i++) k.box(u, y + (h * i) / 4, 0.09, w, 0.035, 0.03, { col: '#6a4430', r: 0 });
  k.box(u, y - 0.08, 0.1, w + 0.4, 0.1, 0.24, { col: '#8f6044', r: 0.02 });
  // Curtains, held back by somebody.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(u + s * (w / 2 + 0.02 + i * 0.1), y - 0.2 + 0.05 * i, 0.12 + 0.03 * (i % 2), 0.12, h + 0.36 - 0.05 * i, 0.09, { col: worn(i % 2 ? '#7a1f44' : '#8f2a50', 0), r: 0.035, div: 0.6, surf: [0.92, 0, 0, 0] });
  k.tube([[u - w / 2 - 0.5, y + h + 0.2, 0.17], [u + w / 2 + 0.5, y + h + 0.2, 0.17]], 0.035, { col: '#d8a63f', surf: GOLD });
}
/** Somebody in oils. The eyes were painted later, and by something else. */
function portrait(k: Kit, u: number, y: number, w: number, h: number): void {
  k.box(u, y, 0.03, w, h, 0.1, { col: '#d8a63f', r: 0.03, surf: GOLD });
  k.box(u, y + 0.08, 0.08, w - 0.16, h - 0.16, 0.02, { col: (_x, py) => tint('#3a2c34', '#5a4a40', smooth(y, y + h, py)), r: 0 });
  const [cy, s] = [y + h * 0.56, min(w, h) * 0.9];
  const coat = pick(['#7a2f3a', '#2f4a5a', '#4a5a34', '#5a3f6a']);
  k.clay(blend(0.03, egg([u, y + h * 0.26, 0.1], [0.3 * s, 0.26 * s, 0.03]), egg([u, cy, 0.1], [0.19 * s, 0.22 * s, 0.035])), [[u - 0.36 * s, y + 0.08, 0.04], [u + 0.36 * s, cy + 0.26 * s, 0.16]], 0.05, { col: (_x, py) => (py < y + h * 0.4 ? coat : '#b8947a') });
  for (const q of [-1, 1]) k.box(u + q * 0.075 * s, cy + 0.03 * s, 0.135, 0.055 * s, 0.05 * s, 0.012, { col: '#ffe9a0', r: 0, surf: lit(0.95) });
  k.turned(u, cy - 0.05 * s, 0.13, [[0, 0], [0.03 * s, 0.01], [0, 0.05 * s]], { col: '#c98a3f', seg: 5 });
}
const sconce = (k: Kit, u: number, y: number): void => {
  k.turned(u, y, 0.05, [[0, 0], [0.09, 0.04], [0.05, 0.14], [0, 0.16]], { col: '#d8a63f', seg: 10, surf: GOLD });
  for (const s of [-0.16, 0.16]) {
    k.tube([[u, y + 0.08, 0.1], [u + s, y + 0.04, 0.2], [u + s, y + 0.16, 0.22]], 0.02, { col: '#d8a63f', surf: GOLD });
    k.turned(u + s, y + 0.16, 0.22, [[0.04, 0], [0.04, 0.16], [0, 0.17]], { col: '#fff3de', seg: 7 });
    k.turned(u + s, y + 0.33, 0.22, [[0, 0], [0.04, 0.05], [0, 0.16]], { col: '#ffd98a', seg: 6, surf: lit(1) });
  }
};
/** A room's worth of wall: paper, a rail, panelling, a cornice, and the cut where the roof was. */
function walls(k: Kit, len: number, papers: ReadonlyArray<readonly [to: number, a: string, b: string]>): void {
  let u0 = 0;
  for (const [to, a, b] of papers) {
    const n = Math.round((to - u0) / 0.42);
    for (let i = 0; i < n; i++) k.box(u0 + ((i + 0.5) * (to - u0)) / n, 1.3, -0.14, (to - u0) / n + 0.002, HIGH - 1.3, 0.3, { col: worn(i % 2 ? a : b, 0), r: 0, div: 1.1 });
    u0 = to;
  }
  const m = Math.round(len / 0.95);
  for (let i = 0; i < m; i++) {
    const u = ((i + 0.5) * len) / m;
    k.box(u, 0, -0.12, len / m + 0.002, 1.3, 0.3, { col: worn('#6a4230', 0.4), r: 0, div: 0.7 });
    k.box(u, 0.22, 0.025, len / m - 0.16, 0.84, 0.04, { col: worn('#7a4e36', 0.3), r: 0.015 });
    k.box(u, 0.32, 0.04, len / m - 0.36, 0.64, 0.04, { col: worn('#8f6044', 0.3), r: 0.015 });
  }
  k.box(len / 2, 0, 0.02, len, 0.16, 0.14, { col: '#4a2c28', r: 0.02, div: 1.2 });
  k.box(len / 2, 1.24, 0.03, len, 0.09, 0.16, { col: '#a8764a', r: 0.02, div: 1.2 });
  k.box(len / 2, HIGH - 0.3, 0.02, len, 0.2, 0.22, { col: '#8f6044', r: 0.04, div: 1.2 });
  k.box(len / 2, HIGH - 0.1, -0.12, len + 0.3, 0.14, 0.44, { col: '#efe2d0', r: 0.02, div: 1.4 });
}

/** Over the stairs, where nobody can say that they did not see it. The hands are the game's (`Fittings.tell`). */
function dial(k: Kit): void {
  const { x, z, r } = MANOR_GIGS.dial!;
  k.at([x, z, 0], () => {
    const round = (pts: Array<[number, number]>, f: Parameters<Kit['turned']>[4]) => k.at([0, 0, 0.12], () => k.turned(0, 0, 0, pts, f), { rx: PI / 2 });
    round([[r * 1.22, -0.1], [r * 1.24, 0.06], [r * 1.14, 0.16], [r * 1.05, 0.12], [r * 1.05, 0.02]], { col: '#d8a63f', seg: 40, surf: GOLD });
    round([[r * 1.06, 0.06], [0, 0.07]], { col: '#fff1d4', seg: 40, surf: lit(0.62) });
    for (let i = 0; i < 12; i++) k.at([0, 0, 0.2], () => k.box(0, r * (i % 3 ? 0.86 : 0.78), 0, i % 3 ? 0.05 : 0.09, r * (i % 3 ? 0.12 : 0.2), 0.02, { col: i ? '#3a2c34' : '#b3264f', r: 0 }), { rz: (-i / 12) * 2 * PI });
    k.turned(0, -0.06, 0.24, [[0, 0], [0.09, 0.03], [0.09, 0.09], [0, 0.12]], { col: '#d8a63f', seg: 12, surf: GOLD });
    // Whoever made it added two of the family, asleep on it.
    for (const s of [-1, 1]) k.clay(blend(0.05, egg([s * r * 1.02, r * 1.02, 0.14], [0.2, 0.29, 0.14]), ball([s * r * 1.02, r * 1.3, 0.17], 0.16)), [[s * r * 1.02 - 0.28, r * 0.7, -0.04], [s * r * 1.02 + 0.28, r * 1.5, 0.38]], 0.06, { col: '#c98f3a' });
  });
}
/** Books, from the floor to further than anybody can reach, and two ladders for trying. */
function stacks(k: Kit, u0: number, u1: number): void {
  const [n, tall, rows] = [6, 4.86, 9];
  const w = (u1 - u0) / n;
  k.box((u0 + u1) / 2, 0, 0.06, u1 - u0, tall + 0.1, 0.12, { col: '#2f1f22', r: 0 });
  for (let i = 0; i <= n; i++) k.box(u0 + i * w, 0, 0.19, 0.12, tall + 0.2, 0.32, { col: worn('#6a4230', 0.3), r: 0.015 });
  for (let q = 0; q <= rows; q++) k.box((u0 + u1) / 2, (q * tall) / rows, 0.18, u1 - u0, 0.06, 0.3, { col: '#7a4e36', r: 0 });
  k.box((u0 + u1) / 2, tall + 0.16, 0.2, u1 - u0 + 0.3, 0.16, 0.44, { col: '#a8764a', r: 0.03 });
  const spines = ['#8f2a3a', '#2f5a4a', '#33507a', '#c98a3f', '#5a3f6a', '#d8c8a8', '#7a4a30', '#3f7f8a'];
  for (let i = 0; i < n; i++) for (let q = 0; q < rows; q++) {
    let u = u0 + i * w + 0.09;
    while (u < u0 + (i + 1) * w - 0.14) {
      const [thick, high] = [0.09 + rnd() * 0.12, (tall / rows - 0.09) * (0.66 + rnd() * 0.32)];
      if (rnd() < 0.93) k.box(u + thick / 2, (q * tall) / rows + 0.06, 0.2, thick - 0.012, high, 0.2, { col: pick(spines), r: 0 });
      u += thick;
    }
  }
  k.tube([[u0, 3.4, 0.42], [u1, 3.4, 0.42]], 0.03, { col: '#d8a63f', surf: GOLD });
  for (const [u, lean] of [[u0 + 2.1, 0.1], [u1 - 1.7, -0.08]] as const) k.at([u, 0, 0.42], () => {
    for (const s of [-0.26, 0.26]) k.box(s, 0, 0, 0.06, 3.7, 0.06, { col: '#a8764a', r: 0 });
    for (let r = 0; r < 9; r++) k.box(0, 0.3 + r * 0.4, 0, 0.5, 0.05, 0.05, { col: '#c98f5c', r: 0 });
  }, { rz: lean, rx: -0.04 });
  // Green glass, for reading by, and for being seen reading by.
  for (const u of [u0 + 0.8, u0 + 4.6, u1 - 0.7]) k.at([u, 3.0, 0.5], () => {
    k.turned(0, 0, 0, [[0.24, 0], [0.2, 0.1], [0.05, 0.16], [0, 0.17]], { col: '#4fd08a', seg: 12, surf: lit(0.85) });
    k.tube([[0, 0.16, 0], [0, 0.3, -0.12], [0, 0.26, -0.26]], 0.02, { col: '#d8a63f', surf: GOLD });
  });
}
/** Hot water, eventually. Along here u runs from the front of the house to the back. */
function plumbing(k: Kit): void {
  k.at([3.2, 2.7, 0.52], () => {
    k.turned(0, 0, 0, [[0, -0.12], [0.4, 0], [0.47, 0.1], [0.47, 1.5], [0.4, 1.66], [0, 1.82]], { col: worn('#d8784a', 0.3), seg: 18, surf: METAL });
    for (const y of [0.16, 0.78, 1.42]) k.turned(0, y, 0, [[0.49, 0], [0.5, 0.05], [0.49, 0.1]], { col: '#8a4a30', seg: 18, surf: METAL });
    k.at([0, 0.96, 0.48], () => k.turned(0, 0, 0, [[0.15, 0], [0.15, 0.03], [0, 0.04]], { col: '#fff1d4', seg: 12, surf: lit(0.5) }), { rx: PI / 2 });
  });
  for (const pts of [[[3.2, 2.62, 0.5], [3.2, 0.9, 0.5], [2.6, 0.7, 0.5]], [[3.2, 4.5, 0.4], [3.2, 5.1, 0.3], [0.7, 5.1, 0.3], [0.7, 0.1, 0.3]], [[3.6, 3.6, 0.4], [4.4, 3.6, 0.3], [4.4, 0.1, 0.3]]] as V3[][]) k.tube(pts, 0.06, { col: '#d8784a', seg: 7, surf: METAL });
}
/** One thing in every room that no other room has, tall enough to be seen over the walls. */
function rooms(f: Kit, t: Kit): void {
  /* The stairs: a runner, brass rods, and somebody at the bottom on each side who has seen people arrive before. */
  const [n, run] = [Math.round(UP / 0.2), 4.6 / Math.round(UP / 0.2)];
  const pile: Col = (x, y, z) => (abs(abs(x - 16.5) - 0.96) < 0.06 ? '#d8a63f' : tint('#b3264f', '#8a1c44', speck(x, y, z, 9)));
  for (let i = 0; i < n; i++) {
    const [y, z] = [(UP * (i + 1)) / n, 7.4 - (i + 0.5) * run];
    f.box(16.5, y - 0.002, z + 0.01, 2.1, 0.024, run + 0.03, { col: pile, r: 0, div: 0.12, surf: [0.96, 0, 0, 0] });
    f.box(16.5, y - UP / n, z + run / 2 + 0.032, 2.1, UP / n + 0.02, 0.02, { col: pile, r: 0, div: 0.12, surf: [0.96, 0, 0, 0] });
    f.tube([[15.4, y - UP / n + 0.04, z + run / 2 + 0.055], [17.6, y - UP / n + 0.04, z + run / 2 + 0.055]], 0.016, { col: '#ffcf4a', seg: 5, surf: GOLD });
  }
  for (const x of [14.34, 18.66]) {
    f.box(x, 1.35, 7.64, 0.56, 0.1, 0.56, { col: '#a8764a', r: 0.02 });
    f.clay(blend(0.06, egg([x, 1.86, 7.64], [0.23, 0.36, 0.21]), ball([x, 2.28, 7.67], 0.21), limb([x - 0.13, 2.4, 7.67], [x - 0.19, 2.6, 7.67], 0.06, 0.02), limb([x + 0.13, 2.4, 7.67], [x + 0.19, 2.6, 7.67], 0.06, 0.02)), [[x - 0.36, 1.44, 7.34], [x + 0.36, 2.68, 7.98]], 0.055, { col: '#d8a63f' });
    for (const s of [-1, 1]) f.turned(x + s * 0.085, 2.27, 7.85, [[0, 0], [0.05, 0.03], [0, 0.07]], { col: '#8fe8ff', seg: 7, surf: lit(1) });
  }
  /* Dinner: laid for eight, under a wheel off a cart, with candles on it. */
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const [x, z] = [26.7 + i * 1.2, 5.05 + s * 0.62];
    f.turned(x, 0.9, z, [[0.2, 0], [0.24, 0.025], [0.13, 0.018], [0, 0.018]], { col: '#f4ead8', seg: 14, surf: GLOSS });
    f.box(x + 0.3, 0.9, z, 0.03, 0.014, 0.26, { col: '#c7cff2', r: 0, surf: METAL });
    f.turned(x - 0.3, 0.9, z + s * 0.08, [[0.06, 0], [0.015, 0.02], [0.015, 0.1], [0.07, 0.17], [0.075, 0.24], [0, 0.24]], { col: '#b98aff', seg: 9, surf: GLOSS });
  }
  f.turned(30.4, 0.9, 5.05, [[0.3, 0], [0.31, 0.03], [0.27, 0.2], [0.12, 0.3], [0.03, 0.31], [0.05, 0.37], [0, 0.4]], { col: '#dfe6ff', seg: 16, surf: METAL });
  const wheel = (x: number, y: number, z: number, r: number, n: number) => {
    const at = (i: number, q = r): V3 => [x + sin((i / 24) * 2 * PI) * q, y, z + cos((i / 24) * 2 * PI) * q];
    t.tube(Array.from({ length: 25 }, (_, i) => at(i)), 0.055, { col: '#3a3048', seg: 6, surf: METAL });
    for (let i = 0; i < 6; i++) t.tube([at(i * 4, 0.1), at(i * 4)], 0.035, { col: '#3a3048', seg: 5, surf: METAL });
    for (let i = 0; i < 3; i++) t.tube([at(i * 8), [x, y + 1.3, z]], 0.018, { col: '#8d97c8', seg: 4, surf: METAL });
    t.tube([[x, y + 1.3, z], [x, 9.3, z]], 0.025, { col: '#8d97c8', seg: 4, surf: METAL });
    for (let i = 0; i < n; i++) {
      const [px, , pz] = at((i / n) * 24);
      t.turned(px, y + 0.04, pz, [[0.055, 0], [0.055, 0.22], [0, 0.23]], { col: '#fff3de', seg: 7 });
      t.turned(px, y + 0.27, pz, [[0, 0], [0.05, 0.06], [0, 0.2]], { col: '#ffd98a', seg: 6, surf: lit(1) });
    }
  };
  wheel(28.5, 3.5, 5.05, 1.35, 9);
  wheel(16.8, 4.1, 17.9, 1.5, 10);
  /* The kitchen: a hood the size of a room, copper, with something under it that has been on since lunch. */
  t.at([28.2, 0, 11.75], () => {
    t.at([0, 2.25, 0], () => t.turned(0, 0, 0, [[2.1, 0], [2.1, 0.22], [0.5, 1.5], [0.42, 7]], { col: worn('#d8784a', 0.35), seg: 4, surf: METAL }), { ry: PI / 4 });
    t.box(0, 2.24, 0, 2.7, 0.04, 2.7, { col: '#ff9d4a', r: 0, surf: lit(0.8) });
  }, {});
  t.tube([[27, 2.75, 8.68], [31.2, 2.75, 8.68]], 0.03, { col: '#d8a63f', surf: GOLD });
  for (let i = 0; i < 7; i++) {
    const [x, r] = [27.2 + i * 0.62, 0.13 + 0.05 * (i % 3)];
    t.tube([[x, 2.74, 8.68], [x, 2.5, 8.68]], 0.014, { col: '#c7cff2', seg: 4 });
    t.turned(x, 2.28 - r * 0.5, 8.68, [[0, 0], [r, 0.02], [r * 1.08, r * 1.3], [r * 0.98, r * 1.3], [r * 0.9, 0.05], [0, 0.04]], { col: i % 2 ? '#e08a5a' : '#c7cff2', seg: 12, surf: METAL });
  }
  for (const s of [27.4, 31]) t.tube([[s, 2.75, 8.68], [s, 5, 8.68]], 0.02, { col: '#8d97c8', seg: 4 });
  /* The bedrooms: posts at every corner, and nothing over the top, because of the springs. */
  for (const [x, z, col] of [[1.5, 15.2, '#c9345a'], [4.4, 18.3, '#4a9aa8'], [1.5, 22, '#a070c8']] as const) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      f.turned(x + sx * 1.04, 0, z + sz * 1.44, [[0.075, 0], [0.075, 0.7], [0.045, 0.8], [0.06, 1.5], [0.04, 2.1], [0.075, 2.2], [0.05, 2.3], [0, 2.44]], { col: '#8f5c3c', seg: 9 });
    }
    for (const sz of [-1, 1]) f.box(x, 2.12, z + sz * 1.44, 2.08, 0.06, 0.06, { col: '#8f5c3c', r: 0 });
    for (const sx of [-1, 1]) f.box(x + sx * 1.04, 2.12, z, 0.06, 0.06, 2.88, { col: '#8f5c3c', r: 0 });
    // Curtains, tied back at the head end.
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) f.box(x + sx * (0.98 - i * 0.12), 0.7 + i * 0.16, z - 1.44 + 0.02 * (i % 2), 0.13, 1.42 - i * 0.16, 0.08, { col: worn(col, 0), r: 0.03, surf: [0.94, 0, 0, 0] });
  }
  /* The greenhouse: one palm, which has got as far as the roof and is thinking about it. */
  const [px, pz] = [26.3, 22.2];
  for (let i = 0; i < 9; i++) f.turned(px + 0.05 * sin(i * 1.7), 1.2 + i * 0.47, pz + 0.05 * cos(i * 2.1), [[0.27 - i * 0.006, 0], [0.33 - i * 0.008, 0.4], [0.24, 0.5]], { col: i % 2 ? '#8a6a44' : '#7a5a3a', seg: 10 });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI + 0.2;
    const [reach, sag] = [1.9 + 0.5 * (i % 3), 0.5 + 0.5 * (i % 2)];
    const at = (u: number): V3 => [px + sin(a) * reach * u, 5.45 + 0.62 * sin(u * 2.2) - sag * u * u * 1.5, pz + cos(a) * reach * u];
    for (let q = 0; q < 5; q++) {
      const [p, r] = [at(q / 5), at((q + 1) / 5)];
      const w = 0.34 * (1 - abs(q - 1.4) / 4.6);
      const [nx, nz] = [cos(a) * w, -sin(a) * w];
      for (const s of [-1, 1]) {
        const leaf: V3[] = [[p[0], p[1], p[2]], [p[0] + nx * s, p[1] - 0.09, p[2] + nz * s], [r[0] + nx * s * 0.86, r[1] - 0.1, r[2] + nz * s * 0.86], [r[0], r[1], r[2]]];
        // Both sides of it: most people see it from underneath.
        for (const [pts, up, col] of [[leaf, 1, '#a8e88a'], [leaf.toReversed(), -1, '#7fd08a']] as const) for (const order of [pts, pts.toReversed()]) f.poly([...order], [0, up, 0], { col: tint('#5fc07a', col, q / 5), surf: lit(0.16) });
      }
    }
  }
}

/** What each room is floored with: corners, and what. */
const ROOMS: ReadonlyArray<readonly [x0: number, y0: number, x1: number, y1: number, what: 'oak' | 'dark' | 'marble' | 'wool' | 'tile' | 'slate' | 'red']> = [
  [0, 0, 24, 2.95, 'dark'], [0, 2.95, 9, 13, 'oak'], [9, 2.95, 12, 8, 'red'], [9, 8, 12, 13, 'dark'], [12, 2.95, 24, BALLROOM.y0, 'oak'], [12, BALLROOM.y0, 24, 14, 'marble'],
  [24, 0, 34, 8, 'oak'], [24, 8, 31, 15, 'tile'], [22, 14, 24, 15, 'marble'], [0, 13, 8.15, 24, 'wool'], [0, 24, 8.5, 28, 'tile'], [8.15, 13, 11.3, 24, 'dark'], [11.3, 14, 22, 21.5, 'slate'], [22, 15, 29.5, 28, 'slate'],
];

export function manor(): Part[] {
  reseed(1313);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(MANOR, W, D);
  const { skip } = shape;

  /* ---------- floors, one a room ---------- */
  const g = kit('ground');
  const oak = (a: string, b: string) => () => {
    const c = tint(tint(a, b, rnd()), '#c98f5c', rnd() * 0.3);
    return ((x, _y, z) => tint(c, '#4a2c28', 0.28 * speck(x * 2, 1, z * 2, 4))) as Col;
  };
  const wood = { flat: true, gap: 0.014, sink: 0.004, div: 0.85, surf: [0.4, 0, 0, 0] as [number, number, number, number], bond: true, skip };
  for (const [x0, y0, x1, y1, what] of ROOMS) {
    const [w, d] = [x1 - x0, y1 - y0];
    if (what === 'oak') lay(g, x0, y0, w, d, 0, 1.7, 0.27, oak('#a06a44', '#7f4f36'), wood);
    else if (what === 'dark') lay(g, x0, y0, w, d, 0, 1.5, 0.27, oak('#74503f', '#5f3f38'), wood);
    else if (what === 'red') lay(g, x0, y0, w, d, 0, 1.2, 0.3, oak('#8a3f34', '#6a2f34'), wood);
    else if (what === 'marble') lay(g, x0, y0, w, d, 0, 1, 1, (i, n) => {
      const c = (i + n) % 2 ? '#e9dfd2' : '#3a2c4a';
      return (x, _y, z) => tint(c, (i + n) % 2 ? '#a898a8' : '#5f4a70', 0.4 * smooth(0.5, 0.7, abs(sin(x * 1.7 + 2.4 * speck(x, 0, z, 1.5) + z * 2.1))));
    }, { flat: true, gap: 0.014, sink: 0, div: 0.36, surf: [0.16, 0.05, 0, 0], skip });
    else if (what === 'wool') lay(g, x0, y0, w, d, 0, 1, 1, () => (x, _y, z) => tint(tint('#4a6a80', '#3a5268', speck(x, 0, z, 12)), '#7a94a4', (floor(x * 2.2) + floor(z * 2.2)) & 1 ? 0.12 : 0), { flat: true, gap: 0, sink: 0, div: 0.34, surf: [0.97, 0, 0, 0], skip });
    else if (what === 'tile') lay(g, x0, y0, w, d, 0, 0.55, 0.55, (i, n) => mottle((i + n) % 2 ? '#dfe6e0' : '#8fb0a4', 0.2, '#4a6a60'), { flat: true, gap: 0.018, sink: 0.004, surf: [0.35, 0, 0, 0], skip });
    else lay(g, x0, y0, w, d, 0, 0.9, 0.9, (i, n) => mottle(tint((i * 3 + n) % 4 ? '#7f9f90' : '#6a8a80', '#a8c0b0', rnd() * 0.4), 0.3, '#3a5a54'), { flat: true, gap: 0.024, sink: 0.004, surf: [0.55, 0, 0, 0], skip });
  }
  const [cx, cz] = [18, 10.7];
  for (let i = 0; i < 40; i++) {
    const [a, b] = [(i / 40) * 2 * PI, ((i + 1) / 40) * 2 * PI];
    for (const [r0, r1, c] of [[1.86, 2.0, '#d8a63f'], [2.12, 2.18, '#d8a63f']] as const) g.poly([[cx + sin(a) * r1, 0.004, cz + cos(a) * r1], [cx + sin(b) * r1, 0.004, cz + cos(b) * r1], [cx + sin(b) * r0, 0.004, cz + cos(b) * r0], [cx + sin(a) * r0, 0.004, cz + cos(a) * r0]], [0, 1, 0], { col: c, surf: [0.3, 0.8, 0, 0] });
  }
  for (let i = 0; i < 16; i++) {
    const [a, r] = [(i / 16) * 2 * PI, i % 2 ? 1.05 : 1.82];
    const p = (q: number, s: number): V3 => [cx + sin(q) * s, 0.005, cz + cos(q) * s];
    g.poly([[cx, 0.005, cz], p(a - 0.17, r * 0.34), p(a, r)], [0, 1, 0], { col: '#b3264f', surf: [0.2, 0, 0, 0] });
    g.poly([[cx, 0.005, cz], p(a, r), p(a + 0.17, r * 0.34)], [0, 1, 0], { col: '#d8a63f', surf: [0.24, 0.6, 0, 0] });
  }
  const carpet = (x: number, z: number, w: number, d: number, a: string, b: string, trim = '#d8a63f') => g.box(x, -0.01, z, w, 0.026, d, { col: (px, _y, pz) => {
    const e = min(w / 2 - abs(px - x), d / 2 - abs(pz - z));
    if (e < 0.09 || (e > 0.22 && e < 0.29)) return trim;
    const q = abs(((px - x) / 0.55 + 100) % 1 - 0.5) + abs(((pz - z) / 0.55 + 100) % 1 - 0.5);
    return tint(q < 0.3 ? b : a, '#1a1030', 0.16 * speck(px, 0, pz, 9));
  }, r: 0.008, div: 0.15, surf: [0.96, 0, 0, 0] });
  carpet(6.9, 4.6, 3.4, 2.4, '#2f5a4a', '#4f7a5a');
  carpet(10.5, 5.4, 2, 3.6, '#5a2f7a', '#7a4a9a');
  carpet(28.5, 5.1, 7, 3.4, '#8f2a50', '#a83a5c');
  carpet(9.72, 18.6, 1.5, 8.6, '#a3264f', '#7a1c44');
  carpet(16.7, 15.6, 3.6, 1.8, '#a3264f', '#7a1c44');
  carpet(5.4, 16.2, 2.4, 1.8, '#c98a3f', '#a8682f', '#fff1d8');
  carpet(5.2, 22, 2.6, 2.2, '#6a4a8a', '#8a6aa8', '#fff1d8');
  // Scratches, from the inside.
  for (const [x, z] of [[2.2, 12.6], [20.6, 16.4], [10.2, 20.4], [11, 7.2]] as const) for (let i = 0; i < 4; i++) g.at([x + i * 0.09, 0.012, z], () => g.box(0, -0.008, 0, 0.02, 0.01, 0.5, { col: '#2a1828', r: 0 }), { ry: 0.3 });

  /* ---------- the two walls that are left ---------- */
  const t = kit('town');
  const flue = (k: Kit) => {
    k.box(0, 0, 0.12, 2.5, 1.7, 0.36, { col: worn('#cfc0c4', 0.3), r: 0.04, div: 0.4 });
    k.box(0, 0, 0.29, 1.5, 1.12, 0.06, { col: '#1a0f18', r: 0.03 });
    k.box(0, 1.66, 0.22, 2.9, 0.14, 0.6, { col: '#e8dce0', r: 0.04 });
    for (let i = 0; i < 9; i++) k.turned(-0.44 + i * 0.11, 0.1, 0.34, [[0.03, 0], [0.09, 0.12], [0.05, 0.3 + 0.24 * abs(sin(i * 1.9))], [0, 0.46 + 0.3 * abs(sin(i * 1.9))]], { col: i % 2 ? '#8fe05a' : '#6ff2cf', seg: 7, surf: lit(1) });
    for (const s of [-1, 1]) k.at([0, 0.08, 0.36], () => k.turned(0, -0.5, 0, [[0.08, 0], [0.09, 0.05], [0.08, 1]], { col: worn('#5a3a30', 0), seg: 8 }), { rz: PI / 2 + s * 0.12 });
    // Straight up, and wide enough for one.
    k.box(0, 1.8, 0.05, 1.7, HIGH - 1.7, 0.3, { col: worn('#8f6a70', 0), r: 0.03, div: 0.7 });
  };
  t.at([0, 0, 0], () => {
    walls(t, W, [[5.4, '#3f6a5c', '#38604f'], [24, '#6b3f6f', '#5f3763'], [W, '#8f3f4a', '#833843']]);
    for (const u of [7.4, 13.2, 19.9, 22.3]) moonlit(t, u, 3.1, 1.1, 1.6);
    dial(t);
    for (const [u, y, w, h] of [[10.6, 3.2, 1, 1.2], [25.4, 3.2, 1, 1.3], [31.4, 3.2, 1.1, 1.3]] as const) portrait(t, u, y, w, h);
    for (const u of [9, 11.9, 14.6, 18.4, 21.1, 23.6, 27, 30.2]) sconce(t, u, 3.7);
    moonlit(t, 33.1, 3.1, 0.8, 1.6);
    moonlit(t, 32.4, 0.8, 0.9, 1.5);
    t.at([28.4, 0, 0], () => flue(t));
  });
  t.at([0, 0, D], () => {
    walls(t, D, [[15, '#46647a', '#3f5a6e'], [22, '#3f6a5c', '#38604f'], [D, '#3f6a5c', '#38604f']]);
    // Along here u runs from the front of the house to the back.
    moonlit(t, 2, 1.6, 1.3, 2.4);
    moonlit(t, 7.6, 1.6, 1.3, 2.4);
    moonlit(t, 11.6, 1.6, 1.3, 2.4);
    stacks(t, 15.5, 24.8);
    plumbing(t);
    for (const [u, y, w, h] of [[4.8, 2.4, 1.1, 1.4], [9.7, 2.6, 0.9, 1.1],] as const) portrait(t, u, y, w, h);
    for (const u of [6, 10.4, 12.9]) sconce(t, u, 2.5);
    // A clock, which stopped, short, never to go again. It still strikes.
    t.at([14.3, 0, 0.2], () => {
      t.box(0, 0, 0, 0.7, 0.4, 0.4, { col: worn('#7a4a30', 0.3), r: 0.03 });
      t.box(0, 0.4, 0, 0.5, 1.1, 0.34, { col: worn('#8f5c3c', 0.2), r: 0.03 });
      t.box(0, 0.52, 0.17, 0.32, 0.86, 0.02, { col: '#2a1828', r: 0 });
      t.turned(0.03, 0.62, 0.2, [[0, 0], [0.09, 0.02], [0.09, 0.16], [0, 0.18]], { col: '#ffcf4a', seg: 12, surf: GOLD });
      t.box(0.015, 0.76, 0.19, 0.02, 0.6, 0.02, { col: '#ffcf4a', r: 0, surf: GOLD });
      t.box(0, 1.5, 0, 0.72, 0.68, 0.42, { col: worn('#7a4a30', 0), r: 0.03 });
      t.at([0, 1.84, 0.21], () => t.turned(0, 0, 0, [[0.25, 0], [0.25, 0.02], [0, 0.03]], { col: '#fff3de', seg: 20, surf: lit(0.35) }), { rx: PI / 2 });
      for (const [l, a] of [[0.13, 0.1], [0.19, 0.02]] as const) t.at([0, 1.84, 0.25], () => t.box(0, 0, 0, 0.025, l, 0.012, { col: '#1c1426', r: 0 }), { rz: a });
      t.turned(0, 2.18, 0, [[0.4, 0], [0.3, 0.1], [0.08, 0.3], [0, 0.36]], { col: '#7a4a30', seg: 4 });
    });
  }, { ry: PI / 2 });

  /* ---------- pictures you can use as doors ---------- */
  const f = kit('floors');
  const frame = (k: Kit) => {
    k.box(0, 0.05, 0, 1.02, 1.95, 0.09, { col: '#d8a63f', r: 0.04, surf: GOLD });
    k.box(0, 0.16, 0.04, 0.8, 1.73, 0.03, { col: (_x, y) => tint('#1c1438', '#7a5fd0', smooth(0.2, 1.9, y) * 0.8), r: 0, div: 0.2, surf: lit(0.32) });
    // Whoever is in there is waving you in.
    k.clay(blend(0.04, egg([0, 0.62, 0.07], [0.27, 0.42, 0.04]), egg([0, 1.3, 0.08], [0.17, 0.21, 0.045]), limb([0.2, 0.9, 0.09], [0.32, 1.32, 0.1], 0.05, 0.05)), [[-0.42, 0.14, 0.02], [0.42, 1.6, 0.17]], 0.045, { col: (_x, y) => (y > 1.08 ? '#cfe0f0' : '#7a3f5a') });
    for (const s of [-1, 1]) k.box(s * 0.065, 1.32, 0.125, 0.05, 0.05, 0.012, { col: '#ffe9a0', r: 0, surf: lit(1) });
    for (const x of [-1, 1]) for (const y of [0.05, 2]) k.turned(x * 0.5, y - 0.04, 0.05, [[0, 0], [0.08, 0.03], [0, 0.1]], { col: '#ffe08a', seg: 6, surf: GOLD });
  };
  // Hung on whichever wall is behind them: the corridor's, the hidden room's, and the one at the end of the landing.
  f.at([8.36, 0, 19.2], () => frame(f), { ry: PI / 2 });
  f.at([23.78, UP, 1.9], () => frame(f), { ry: -PI / 2 });
  f.at([11.8, 0, 6.9], () => frame(f), { ry: -PI / 2 });

  /* ---------- what you stand on ---------- */
  floors(f, MANOR);
  rooms(f, t);
  // Something has to hold the landing up.
  for (const [x, z] of [[12.4, 2.5], [21.6, 2.5], [6.2, 2.5], [28.6, 2.2], [31.6, 2.2]] as const) f.turned(x, 0, z, [[0.2, 0], [0.2, 0.12], [0.12, 0.2], [0.13, UP - 0.55], [0.22, UP - 0.32], [0.22, UP - 0.26]], { col: worn('#cfc0c4', 0.3), seg: 14 });
  // Battlements, for a man with no enemies until he built them.
  for (let i = 0; i < 6; i++) f.box(0.6 + i * 0.94, TOP, 5.86, 0.5, 0.34, 0.24, { col: worn('#a898b0', 0), r: 0.03 });
  for (let i = 0; i < 4; i++) f.box(5.28, TOP, 2 + i * 0.94, 0.24, 0.34, 0.5, { col: worn('#a898b0', 0), r: 0.03 });
  // A telescope, pointed at the neighbours.
  f.at([1.6, TOP, 4.4], () => {
    for (let i = 0; i < 3; i++) f.tube([[0, 0.95, 0], [0.36 * sin(i * 2.1), 0, 0.36 * cos(i * 2.1)]], 0.03, { col: '#8a5638', seg: 5 });
    f.at([0, 1, 0], () => f.turned(0, -0.35, 0, [[0.08, 0], [0.09, 0.04], [0.09, 0.5], [0.13, 0.52], [0.14, 1.05], [0.16, 1.1], [0, 1.1]], { col: '#d8a63f', seg: 14, surf: GOLD }), { rx: 0.9, ry: 0.7 });
  });
  Object.assign(parts, movers(MANOR));
  Object.assign(parts, { prop_bell: bell(), prop_chandelier: chandelier(), prop_lamp: candles(), prop_ghost: ghost(), prop_flytrap: flytrap(), prop_flytrap_shut: flytrapShut(), prop_armor: armor(), prop_armor_arm: armorBlade(), prop_lever: candlestick(), prop_barrel: cooker() });
  // The wire, from the tower to the greenhouse.
  const [ra, rb] = [MANOR_GIGS.rides![0]!.a, MANOR_GIGS.rides![0]!.b];
  f.box(ra[0], TOP, ra[2] < 9 ? ra[1] : 0, 0.16, 2.2, 0.16, { col: worn('#6a4230', 0), r: 0.02 });
  t.tube(Array.from({ length: 12 }, (_, i) => [ra[0] + ((rb[0] - ra[0]) * i) / 11, ra[2] + 1.55 + ((rb[2] - ra[2]) * i) / 11 - 0.5 * sin((i / 11) * PI), ra[1] + ((rb[1] - ra[1]) * i) / 11] as V3), 0.022, { col: '#d8dff5', seg: 4, surf: METAL });
  f.box(rb[0], 1.2, rb[1], 0.16, 2.5, 0.16, { col: worn('#6a4230', 0), r: 0.02 });

  /* ---------- outside, which is not better ---------- */
  const e = kit('edge');
  const far = kit('far');
  const deep = 3.6;
  const brickish: Col = (x, y, z) => {
    const row = floor(y / 0.17);
    return tint(tint('#5a4a6a', '#6f5a7a', speck(floor((x + z) / 0.42 + (row & 1) * 0.5), row, 2, 1)), '#1a1832', 0.7 * smooth(-0.6, -deep, y));
  };
  for (const s of shape.sides) {
    const [mid, len] = [(s.from + s.to) / 2, s.to - s.from];
    // A hole in the middle of a floor is a shaft. Anything open to the street is the outside of a house.
    const drop = s.outer ? deep : 2.6;
    e.at(s.face ? [s.at, 0, mid] : [mid, 0, s.at], () => {
      e.box(0, -drop, -0.06, len, drop, 0.12, { col: s.outer ? brickish : ((x, y, z) => tint((brickish as (...a: number[]) => V3)(x, y, z, 0, 0, 0), '#08070f', smooth(-0.2, -drop, y))) as Col, r: 0, div: 0.36 });
      if (!s.outer) return;
      e.box(0, -0.1, 0.03, len + 0.08, 0.12, 0.26, { col: '#cbbccf', r: 0.03, div: 1 });
      for (let i = 0; i < floor(len / 2.6); i++) {
        const u = -len / 2 + (i + 0.5) * (len / floor(len / 2.6));
        e.box(u, -2.3, 0.05, 1.1, 1.3, 0.05, { col: '#2a2440', r: 0 });
        if (rnd() < 0.6) e.box(u, -2.22, 0.08, 0.94, 1.14, 0.02, { col: pick(['#ffc46b', '#ffc46b', '#8fe05a', '#b98aff']), r: 0, div: 0.4, surf: lit(0.5) });
        for (const q of [-0.28, 0, 0.28]) e.box(u + q, -2.3, 0.11, 0.05, 1.3, 0.04, { col: '#8d97c8', r: 0 });
        e.box(u, -2.42, 0.08, 1.3, 0.1, 0.2, { col: '#a898b0', r: 0.02 });
      }
    }, { ry: s.face ? PI / 2 : 0 });
  }
  // Down the shafts, something green.
  for (const p of MANOR) if (p.pit && p.size && p.size.w < 5 && p.y < 28 - p.size.d / 2 - 0.05 && p.x < 20) e.box(p.x, -2.7, p.y, p.size.w, 0.1, p.size.d, { col: '#1f4a2c', r: 0, surf: lit(0.25) });
  // The front door, and the steps up to it. It is not locked. It has never been locked.
  e.at([17, -deep, 21.52], () => {
    e.box(0, 0, 0.1, 2.4, 2.7, 0.2, { col: worn('#a898b0', 0.2), r: 0.04 });
    e.box(0, 0.05, 0.18, 1.5, 2.2, 0.1, { col: worn('#8f2a3a', 0.2), r: 0.03 });
    for (const s of [-1, 1]) e.box(s * 0.36, 0.9, 0.24, 0.5, 1.1, 0.03, { col: '#ffc46b', r: 0.02, surf: lit(0.7) });
    e.turned(0.1, 1, 0.3, [[0, 0], [0.05, 0.03], [0, 0.08]], { col: '#ffcf4a', seg: 8, surf: GOLD });
    for (let i = 0; i < 4; i++) e.box(0, 0, 0.5 + i * 0.4, 3 + i * 0.4, 0.5 - i * 0.125, 0.42, { col: worn('#8a8098', 0.1), r: 0.02 });
    for (const s of [-1, 1]) {
      e.box(s * 2, 0, 1.4, 0.6, 1.1, 0.6, { col: worn('#8a8098', 0.2), r: 0.04 });
      // Two owls, in stone. They were guests.
      e.clay(blend(0.05, egg([s * 2, 1.45, 1.4], [0.24, 0.36, 0.22]), ball([s * 2, 1.86, 1.42], 0.22)), [[s * 2 - 0.34, 1.05, 1.1], [s * 2 + 0.34, 2.16, 1.72]], 0.07, { col: '#a8a0b8' });
    }
  });
  far.box(W / 2, -deep - 0.3, D / 2, 160, 0.3, 160, { col: (x, _y, z) => tint(tint('#1c2c3a', '#2a4448', speck(x, 0, z, 0.7)), '#0f1828', 0.6 * smooth(6, 26, max(x - W, z - D))), r: 0, div: 2.4 });
  // The path, the gate, and people who were asked to leave quietly and did.
  for (let i = 0; i < 32; i++) for (const s of [-0.5, 0.5]) far.box(17 + s + 0.12 * (rnd() - 0.5), -deep - 0.02, 23.6 + i * 0.86, 0.86, 0.06, 0.74, { col: tint('#6a7088', '#4a5068', rnd()), r: 0.02 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) far.turned(17 + s * 1.7, -deep, 24.4 + i * 1.5, [[0.34, 0], [0.44, 0.24], [0.34, 0.62], [0, 0.8]], { col: (x, y, z) => tint('#2f5a48', '#5f9a5a', speck(x, y, z, 6)), seg: 10 });
  const grave = (x: number, z: number, i: number) => far.at([x, -deep, z], () => {
    if (i % 4 === 3) {
      far.box(0, 0, 0, 0.18, 1.1, 0.16, { col: '#8a90a8', r: 0.03 });
      far.box(0, 0.66, 0, 0.66, 0.18, 0.16, { col: '#8a90a8', r: 0.03 });
    } else {
      far.box(0, 0, 0, 0.74, 0.62, 0.17, { col: tint('#9298b0', '#6a7088', rnd()), r: 0.03 });
      far.at([0, 0.6, -0.085], () => far.turned(0, 0, 0, [[0.37, 0], [0.37, 0.17], [0, 0.17]], { col: '#8a90a8', seg: 18 }), { rx: PI / 2 });
      for (const y of [0.3, 0.44]) far.box(0, y, 0.09, 0.42, 0.04, 0.02, { col: '#4a5068', r: 0 });
    }
    far.box(0, -0.06, 0.7, 0.8, 0.13, 1.3, { col: '#2f3a34', r: 0.06 });
  }, { ry: (rnd() - 0.5) * 0.3, rz: (rnd() - 0.5) * 0.16 });
  let n = 0;
  for (let x = -2; x < 40; x += 2.5) for (const z of [D + 3, D + 6.4, D + 9.8]) if (abs(x - 17) > 1.9 && rnd() < 0.7) grave(x + rnd() * 0.7, z + rnd() * 0.5, n++);
  for (let z = 10; z < 26; z += 3.1) for (const x of [W + 1.4, W + 5]) if (rnd() < 0.6) grave(x + rnd() * 0.5, z, n++);
  for (const [x, z] of [[32.4, 18], [31.6, 23], [33, 26.4], [32.6, 11]] as const) grave(x, z, n++);
  const tree = (x: number, z: number, s: number) => {
    const c: Col = (px, y, pz) => tint('#3a3048', '#1f1a30', speck(px, y, pz, 3));
    far.clay(blend(0.08, limb([x, -deep, z], [x + 0.2 * s, -deep + 1.7 * s, z], 0.24 * s, 0.13 * s), limb([x + 0.2 * s, -deep + 1.6 * s, z], [x - 0.7 * s, -deep + 2.9 * s, z + 0.2], 0.12 * s, 0.03), limb([x + 0.2 * s, -deep + 1.7 * s, z], [x + 1.0 * s, -deep + 2.7 * s, z - 0.2], 0.11 * s, 0.03), limb([x + 0.6 * s, -deep + 2.2 * s, z], [x + 0.6 * s, -deep + 3.2 * s, z + 0.1], 0.07 * s, 0.02), limb([x - 0.2 * s, -deep + 2.2 * s, z], [x - 0.1 * s, -deep + 3.1 * s, z - 0.2], 0.07 * s, 0.02)), [[x - 1.1 * s, -deep - 0.1, z - 0.6], [x + 1.3 * s, -deep + 3.4 * s, z + 0.7]], 0.17, { col: c });
  };
  for (const [x, z, s] of [[4, D + 5, 1.1], [24.4, D + 4.6, 1.2], [33, D + 8, 1.3], [W + 5, 18, 1.1], [W + 4.4, 6, 1.2], [-3, D + 8, 1.1], [32, 14, 0.9]] as const) tree(x, z, s);
  for (let i = 0; i < 100; i++) {
    // Railings, all the way round, to keep somebody in.
    const x = -8 + i * 0.5;
    if (abs(x - 17) < 1.2) continue;
    far.box(x, -deep, D + 13, 0.05, 1.25 + 0.1 * (i % 2), 0.05, { col: '#20243f', r: 0 });
  }
  for (const y of [0.3, 1.0]) for (const [a, b] of [[-8, 15.7], [18.3, 42]] as const) far.box((a + b) / 2, -deep + y, D + 13, b - a, 0.06, 0.06, { col: '#20243f', r: 0 });
  for (const s of [-1, 1]) {
    far.box(17 + s * 1.45, -deep, D + 13, 0.5, 1.9, 0.5, { col: '#7a7f98', r: 0.04 });
    far.turned(17 + s * 1.45, -deep + 1.9, D + 13, [[0.3, 0], [0.3, 0.06], [0.1, 0.12], [0.2, 0.3], [0, 0.52]], { col: '#8a90a8', seg: 10 });
  }
  for (let i = 0; i < 34; i++) {
    const a = rnd();
    const [x, z, r] = [a < 0.6 ? -8 + rnd() * 52 : W + 1.5 + rnd() * 14, a < 0.6 ? D + 2.4 + rnd() * 14 : rnd() * D, 0.9 + rnd() * 1.4];
    far.turned(x, -deep + 0.02, z, [[0, 0], [r, r * 0.04], [r * 0.9, r * 0.12], [0, r * 0.17]], { col: tint('#3f5a6a', '#5a7888', rnd() * 0.5), seg: 14, surf: [0.95, 0, 0.06, 0] });
  }
  return finish('manor', parts, ['prop_ghost', 'prop_barrel', 'prop_armor', 'prop_armor_arm', ...MANOR.flatMap((p, i) => (p.kind === 'gate' && (p.look === 'door' || p.look === 'shelf') ? [`slab_${i}`] : []))]);
}
