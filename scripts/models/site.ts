import { HOME, MIXER, SITE, SITE_GIGS, TOP } from '../../src/shared/sim/chaos/site.ts';
import { rideAt } from '../../src/shared/sim/movement.ts';
import { lever } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { truss } from './district.ts';
import { floors, type Job, lay, lip, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import './floors3.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { outline } from './shape.ts';
import { tower } from './town.ts';

/** The Building Site: the ground they were told to dig up, less the ground they have dug up. */
const W = 34, D = 28, DOWN = 6;
const EARTH = ['#6a4c3a', '#8a6248', '#a87a54', '#c09a6c', '#8f8478'];

/** It has a tip, a wheel at each corner, and right of way. */
function dumper(j: Job): void {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#ffcb45';
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.at([x * (w / 2 - 0.08), 0.24, z * (d * 0.3)], () => k.turned(0, -0.09, 0, [[0.1, 0], [0.28, 0.02], [0.3, 0.09], [0.28, 0.17], [0.1, 0.19]], { col: (_x, y) => (abs(y) < 0.2 ? '#2a2a3c' : '#4a4a5c'), seg: 14 }), { rz: PI / 2 });
  k.box(0, 0.22, 0, w * 0.7, 0.16, d * 0.94, { col: '#3a3f5c', r: 0.03, surf: METAL });
  // The tub, and in the tub, the ground.
  for (let i = 0; i < 3; i++) k.box(0, 0.36 + i * 0.15, 0.12, w * (0.8 + i * 0.09), 0.16, d * (0.62 + i * 0.07), { col: worn(tint(col, '#5a3a20', 0.12 * (2 - i)), 0.2), r: 0.04, div: 0.4, surf: GLOSS });
  k.box(0, h - 0.1, 0, w, 0.09, d, { col: (x, _y, z) => tint('#8f6f54', '#5f4636', speck(x, 0, z, 6)), r: 0.03, div: 0.16 });
  for (let i = 0; i < 14; i++) k.turned((rnd() - 0.5) * (w - 0.4), h - 0.03, (rnd() - 0.5) * (d - 0.4), [[0.1 + rnd() * 0.07, 0], [0.08, 0.04], [0, 0.06]], { col: tint('#a88868', '#6a5a50', rnd()), seg: 6 });
  for (const x of [-0.32, 0.32]) k.turned(x * w, 0.42, d * 0.48, [[0, 0], [0.09, 0.02], [0.08, 0.09], [0, 0.1]], { col: '#ffe9ae', seg: 9, surf: lit(0.95) });
  k.turned(w * 0.36, h, -d * 0.36, [[0.07, 0], [0.07, 0.08], [0, 0.13]], { col: '#ff8a3c', seg: 9, surf: lit(0.9) });
  lip(j, 0.06);
}
function tracks(j: Job): void {
  const { k, w, d, h } = j;
  for (const s of [-1, 1]) {
    k.box(0, 0, s * (d / 2 - 0.22), w, 0.4, 0.42, { col: (x, y) => (floor((x + 9) / 0.14) & 1 || y > 0.36 ? '#3a3a4a' : '#22222e'), r: 0.14, div: 0.1 });
    for (let i = 0; i < 4; i++) k.at([-w / 2 + 0.3 + i * 0.43, 0.2, s * (d / 2)], () => k.turned(0, 0, 0, [[0.12, 0], [0.1, 0.02], [0, 0.03]], { col: '#8f8ca0', seg: 10, surf: METAL }), { rx: s * PI / 2 });
  }
  k.box(0, 0.12, 0, w * 0.7, h - 0.13, d * 0.6, { col: '#e0a52c', r: 0.03, surf: GLOSS });
  lip(j, 0.05);
}
/** It faces the front. It is always engaged. */
function toilet(j: Job): void {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.04, h - 0.14, d - 0.04, { col: worn('#3f7fc4', 0.3), r: 0.04, div: 0.6 });
  k.box(0, h - 0.16, 0, w + 0.04, 0.16, d + 0.04, { col: '#e8eeff', r: 0.06, div: 0.4 });
  k.at([0, 0, d / 2], () => {
    k.box(0, 0.08, 0, w - 0.22, h - 0.34, 0.04, { col: '#2f6ab0', r: 0.02 });
    k.box(0, 0.14, 0.02, w - 0.36, h - 0.48, 0.03, { col: (_x, y) => tint('#1a1034', '#8f6aff', 0.55 * smooth(1.6, 0.2, y)), r: 0.02, surf: lit(0.14) });
    k.box(0.3, 0.9, 0.05, 0.12, 0.05, 0.03, { col: '#ff4a5e', r: 0.01, surf: lit(0.6) });
    k.at([0, 1.42, 0.045], () => {
      // The gentleman, and the owl.
      k.turned(-0.13, 0.1, 0, [[0, 0], [0.05, 0.02], [0, 0.1]], { col: '#ffffff', seg: 8 });
      k.box(-0.13, -0.1, 0, 0.1, 0.2, 0.012, { col: '#ffffff', r: 0.004 });
      k.box(0.13, -0.1, 0, 0.16, 0.26, 0.012, { col: '#ffffff', r: 0.05 });
      for (const s of [-1, 1]) k.at([0.13 + s * 0.06, 0.15, 0], () => k.box(0, 0, 0, 0.04, 0.07, 0.012, { col: '#ffffff', r: 0 }), { rz: -s * 0.4 });
    });
  });
  for (let i = 0; i < 4; i++) k.box(-0.3 + i * 0.2, h - 0.3, d / 2 + 0.01, 0.12, 0.06, 0.02, { col: '#1a2a4a', r: 0 });
  lip(j, 0.05);
}
/** Drains, for later. */
function drain(j: Job): void {
  const { k, w, d, h } = j;
  if (w < 1) return;
  const r = w / 2;
  k.at([0, h - r, d / 2], () => {
    k.turned(0, 0, 0, [[r - 0.16, 0.02], [r - 0.02, 0], [r, 0.03], [r, 0.4], [r - 0.05, 0.44], [r - 0.05, d], [0, d]], { col: (x, y, z) => tint(tint('#b8b2c4', '#6a6580', 0.4 * speck(x, y, z, 2.4)), '#8f8478', 0.4 * smooth(0, -r, -z)), seg: 26, surf: [0.95, 0, 0, 0] });
    k.turned(0, 0.03, 0, [[r - 0.16, 0], [0, 0.002]], { col: '#1a1630', seg: 22 });
  }, { rx: -PI / 2 });
  k.box(0, h - 0.005, 0, 0.1, 0.012, d - 0.1, { col: '#f4ead0', r: 0 });
}
/** The part of the digger that goes round. Along x, ending in a bucket. */
const digger = (): Kit => {
  const k = new Kit();
  const y = '#ffcb45';
  k.turned(0, -0.04, 0, [[0.62, 0], [0.62, 0.1], [0, 0.1]], { col: '#3a3f5c', seg: 20, surf: METAL });
  k.box(-0.42, 0.06, 0, 1.2, 0.62, 1.2, { col: worn(y, 0.2), r: 0.1, div: 0.3, surf: GLOSS });
  k.box(0.1, 0.06, 0.36, 0.8, 1.2, 0.6, { col: worn(y, 0.1), r: 0.06, div: 0.3, surf: GLOSS });
  k.box(0.12, 0.6, 0.36, 0.83, 0.52, 0.5, { col: '#7fc4e8', r: 0.03, surf: [0.08, 0.2, 0.08, 0] });
  k.box(0.1, 0.62, 0.36, 0.7, 0.48, 0.63, { col: '#7fc4e8', r: 0.03, surf: [0.08, 0.2, 0.08, 0] });
  k.post(-0.7, 0.66, -0.3, 0.07, 0.06, 0.42, { col: '#3a3f5c', seg: 9, surf: METAL });
  const limb = (a: V3, b: V3, t: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    k.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], () => k.box(0, -t / 2, 0, hypot(dx, dy) + t * 0.6, t, 0.26, { col: worn(y, 0), r: 0.04, div: 0.3, surf: GLOSS }), { rz: Math.atan2(dy, dx) });
  };
  limb([0.3, 0.4, -0.2], [1.6, 1.15, -0.2], 0.3);
  limb([1.6, 1.15, -0.2], [2.9, 0.42, -0.2], 0.24);
  k.tube([[0.5, 0.3, -0.2], [1.3, 0.72, -0.2]], 0.05, { col: '#dfe6ff', seg: 7, surf: METAL });
  k.tube([[1.5, 1.4, -0.2], [2.4, 0.86, -0.2]], 0.045, { col: '#dfe6ff', seg: 7, surf: METAL });
  // The bucket, and somebody's hat in it.
  k.box(3.1, -0.02, -0.2, 0.72, 0.52, 0.86, { col: worn('#c98a2c', 0.4), r: 0.08, div: 0.2, surf: METAL });
  k.box(3.12, 0.44, -0.2, 0.6, 0.08, 0.72, { col: '#6a4c3a', r: 0.03 });
  for (let i = -2; i <= 2; i++) k.box(3.5, 0, -0.2 + i * 0.17, 0.2, 0.09, 0.08, { col: '#dfe6ff', r: 0.02, surf: METAL });
  k.turned(3.05, 0.5, -0.05, [[0.2, 0], [0.2, 0.03], [0.14, 0.05], [0.13, 0.12], [0, 0.18]], { col: '#ffd45c', seg: 14, surf: GLOSS });
  return k;
};
/** Two lamps on three legs, for working at night, which somebody once meant to. */
const flood = (): Kit => {
  const k = new Kit();
  for (let i = 0; i < 3; i++) k.tube([[0, 0.7, 0], [0.34 * sin(i * 2.09 + 0.5), 0, 0.34 * cos(i * 2.09 + 0.5)]], 0.03, { col: '#ffcb45', seg: 6 });
  k.post(0, 0.6, 0, 0.04, 0.035, 1.35, { col: '#3a3f5c', seg: 8, surf: METAL });
  k.box(0, 1.9, 0, 0.74, 0.06, 0.07, { col: '#3a3f5c', r: 0.01, surf: METAL });
  for (const s of [-1, 1]) k.at([s * 0.24, 1.98, 0], () => {
    k.box(0, 0, 0, 0.36, 0.3, 0.16, { col: '#ffcb45', r: 0.04, surf: GLOSS });
    k.box(0, 0.03, 0.09, 0.3, 0.24, 0.02, { col: '#fff6d8', r: 0.01, surf: lit(1) });
    k.box(0.0, 0.24, 0.0, 0.32, 0.05, 0.3, { col: '#3a3f5c', r: 0.01 });
  }, { ry: 0.78, rx: 0.2 });
  return k;
};

export function site(): Part[] {
  reseed(1111);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(SITE, W, D);

  /* ---------- mud ---------- */
  const g = kit('ground');
  const [cx, cz, hx, hz] = [24, 8.6, 4.4, 3.2];
  const mud: Col = (x, _y, z) => {
    const c = tint(tint('#8f7458', '#a88c6c', 0.7 * speck(x, 0, z, 2.4)), '#6a5240', 0.5 * smooth(0.55, 0.8, speck(x, 3, z, 1.3)));
    // Round and round, for eleven years.
    const off = abs(max(abs(x - cx) - hx, abs(z - cz) - hz));
    const rut = max(smooth(0.2, 0.08, abs(off - 0.5)), smooth(0.2, 0.08, abs(off + 0.1 - 0.0)) * 0);
    return tint(tint(c, '#5f4836', 0.5 * smooth(1.1, 0.3, off)), '#3f2f28', 0.6 * rut);
  };
  lay(g, 0, 0, W, D, 0, 0.5, 0.5, () => mud, { flat: true, gap: 0, sink: 0, div: 0.6, surf: [0.97, 0, 0, 0], skip: shape.skip });
  const clear = (x: number, z: number, m = 0.3) => shape.solid(x - m, z - m) && shape.solid(x + m, z + m) && !SITE.some((p) => p.size && !p.pit && (p.z ?? 0) < 0.3 && abs(x - p.x) < p.size.w / 2 + 0.15 && abs(z - p.y) < p.size.d / 2 + 0.15) && !(x > HOME.x0 - 0.3 && x < HOME.x1 + 0.3 && z > HOME.y0 - 0.3 && z < HOME.y1 + 0.3) && !(x < 14.8 && z < 12.6);
  // A slab for the office, with the pipes sticking out of it where the bathrooms will be.
  lay(g, 0.2, 0.2, 14.5, 12.2, 0.012, 2.4, 2.4, () => mottle(tint('#a9a6b8', '#8f8ca4', rnd() * 0.5), 0.35, '#5f5a78'), { flat: true, gap: 0.03, sink: 0, div: 0.8 });
  for (const [x, z] of [[7, 3.4], [7.5, 3.4], [12, 9.8], [12.5, 9.8], [12.3, 10.3]] as const) g.post(x, 0, z, 0.09, 0.09, 0.4 + rnd() * 0.3, { col: '#e8703c', seg: 9 });
  // Laminate. It clicks together, and it clicks apart.
  lay(g, HOME.x0, HOME.y0, HOME.x1 - HOME.x0, HOME.y1 - HOME.y0, 0.014, 1.5, 0.3, () => mottle(tint(pick(['#d8b98a', '#c9a878', '#e0c49a']), '#8f6a4a', 0.15 * rnd()), 0.25, '#8f6a4a'), { flat: true, bond: true, gap: 0.012, sink: 0.002, div: 0.8, surf: [0.3, 0, 0, 0] });
  lay(g, 24.7, 19.5, 5, 3.4, 0.02, 0.5, 0.5, (i, n) => tint((i + n) % 2 ? '#ffffff' : '#a8d8e8', '#6a8aa0', 0.15 * rnd()), { flat: true, gap: 0.012, sink: 0, div: 0.5, surf: [0.2, 0, 0, 0] });
  lay(g, 24.7, 14.5, 5, 2.4, 0.02, 0.5, 0.5, (i, n) => tint((i + n) % 2 ? '#f4eee2' : '#6fc4b8', '#6a8aa0', 0.15 * rnd()), { flat: true, gap: 0.012, sink: 0, div: 0.5, surf: [0.2, 0, 0, 0] });
  // Turf, unrolled as far as the photograph.
  for (let i = 0; i < 9; i++) g.box(18.9 + i * 0.62, -0.01, 23.72, 0.6, 0.05, 1.1, { col: mottle(i % 2 ? '#6fc45a' : '#5fb04e', 0.35, '#2f6a3a'), r: 0.015, div: 0.24, surf: [0.98, 0, 0, 0] });
  g.at([24.8, 0.09, 23.72], () => g.turned(0, -0.55, 0, [[0, 0], [0.16, 0], [0.16, 1.1], [0, 1.1]], { col: (_x, y) => (y > 1 ? '#6a4c3a' : '#5fb04e'), seg: 12 }), { rx: PI / 2 });
  for (let i = 0; i < 230; i++) {
    const [x, z] = [rnd() * W, rnd() * D];
    if (!clear(x, z)) continue;
    const r = 0.03 + rnd() * 0.07;
    if (i % 9) g.turned(x, 0, z, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.7]], { col: tint('#b9a48c', '#6d5a50', rnd()), seg: 5 });
    else g.poly(Array.from({ length: 16 }, (_, q) => {
      const a = (q / 16) * 2 * PI;
      const e = 0.42 * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
      return [x + sin(a) * e, 0.012, z + cos(a) * e * 0.7] as V3;
    }), [0, 1, 0], { col: '#4a4664', surf: [0.04, 0.3, 0, 0] });
  }
  for (const [x, z, ry, n, l] of [[16.6, 3, 0.1, 5, 2.6], [17.4, 13.5, 1.45, 4, 2.4], [9, 14.9, 0.1, 5, 2.2], [13, 17.2, 0.5, 4, 2], [21.4, 13.6, 0, 4, 2.2]] as const) g.at([x, 0.012, z], () => {
    for (let i = 0; i < n; i++) g.box(0.06 * sin(i * 3), 0, (i - n / 2) * 0.26, l - 0.2 * rnd(), 0.026, 0.23, { col: worn(tint('#c98a50', '#8f5c3c', rnd()), 0), r: 0.008, div: 0.6 });
  }, { ry });

  /* ---------- where they stopped ---------- */
  const e = kit('edge');
  const layers: Col = (x, y, z) => {
    const v = -y + 0.28 * sin(x * 0.7 + z * 0.9) + 0.18 * speck(x, y, z, 1.2);
    const i = min(4, max(0, v / 1.15));
    const n = floor(i);
    return tint(tint(tint(EARTH[n]!, EARTH[min(4, n + 1)]!, smooth(0.75, 1, i - n)), '#ffffff', 0.08 * speck(x, y, z, 8)), '#1a1430', 0.72 * smooth(-1, -DOWN, y));
  };
  for (const s of shape.sides) {
    const len = s.to - s.from;
    e.at(s.face ? [s.at, 0, s.to] : [s.from, 0, s.at], () => {
      const n = max(1, Math.round(len / 0.8));
      const piled = floor(rnd() * 3) === 0 && len > 2;
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) * len) / n;
        const j = 0.1 * rnd();
        const { at } = e.where([u, 0, 0]);
        e.box(u, -DOWN, -0.4 + j, len / n + 0.01, DOWN - 0.02, 0.8, { col: (x, y, z) => (layers as (...a: number[]) => V3)(x + at[0], y, z + at[2], 0, 0, 0), r: 0.05, div: 0.42, surf: [0.96, 0, 0, 0] });
        if (piled) for (const q of [0.25, 0.75]) e.box((i + q) * (len / n), -DOWN, 0.42 + (q > 0.5 ? 0.09 : 0), len / n / 2 - 0.02, DOWN - 0.5 + 0.2 * rnd(), 0.09, { col: (_x, y) => tint(tint('#a8603a', '#6a4a5a', 0.4), '#1a1430', 0.72 * smooth(-1, -DOWN, y)), r: 0.01, div: 1.4, surf: METAL });
        if (!piled && rnd() < 0.5) e.tube([[u, -0.2, 0.4], [u + 0.1, -0.5 - rnd() * 0.4, 0.5], [u - 0.1, -1.1 - rnd(), 0.46]], 0.025, { col: '#5a4030', seg: 4 });
        if (!piled && rnd() < 0.28) e.turned(u, -1 - rnd() * 3, 0.36, [[0, 0], [0.2, 0.08], [0.24, 0.24], [0, 0.4]], { col: tint('#a8a0a4', '#6a5a5a', rnd()), seg: 7 });
      }
      // Netting, orange, on canes. It would not stop a pigeon.
      if (len > 1.4) for (let u = 0.3; u < len - 0.2; u += 1.5) {
        e.post(u, 0, -0.14, 0.025, 0.02, 0.72, { col: '#eef2ff', seg: 5 });
        if (u + 1.5 < len - 0.2 && rnd() < 0.8) for (const y of [0.2, 0.36, 0.52]) e.tube([[u, y + 0.1, -0.14], [u + 0.75, y + 0.02, -0.14], [u + 1.5, y + 0.1, -0.14]], 0.022, { col: '#ff7a3c', seg: 4 });
      }
    }, { ry: s.face ? PI / 2 : 0 });
  }
  // Shoring, across the slot.
  for (const [y, z] of [[-1.2, 19.4], [-1.2, 23.6], [-2.9, 21.4], [-2.9, 25.6], [-1.2, 27.4]] as const) e.tube([[15, y, z], [17.5, y, z]], 0.13, { col: '#ffcb45', seg: 9, surf: METAL });

  /* ---------- the hoarding ---------- */
  const t = kit('town');
  const boards = (len: number, words: ReadonlyArray<readonly [string, number, string]>) => {
    const n = Math.round(len / 1.2);
    for (let i = 0; i < n; i++) t.box(((i + 0.5) * len) / n, 0, -0.1, len / n - 0.03, 2.3 + 0.03 * rnd(), 0.09, { col: worn(tint('#3f7fc4', i % 3 ? '#3a74b8' : '#4a8ad0', 0.5), 0.35), r: 0.01, div: 0.8 });
    t.box(len / 2, 2.28, -0.1, len, 0.1, 0.2, { col: '#e8eeff', r: 0.02, div: 1.6 });
    for (const [text, u, col] of words) {
      t.box(u + t.width(text, 0.5) / 2, 0.86, -0.03, t.width(text, 0.5) + 0.5, 0.92, 0.03, { col: '#fff6ea', r: 0.01 });
      t.neon(text, u, 1.08, 0.0, 0.5, col, 0.035, 0.05);
    }
    for (let u = 0.8; u < len; u += 2.3) if (rnd() < 0.5) t.at([u, 0.5 + rnd() * 0.7, -0.045], () => {
      const c = pick(['#ff7fb4', '#ffd45c', '#6fe0a8', '#ff8a6b']);
      t.box(0, 0, 0, 0.6, 0.84, 0.012, { col: c, r: 0 });
      t.turned(0, 0.5, 0.0, [[0, 0], [0.16, 0.004], [0, 0.012]], { col: '#2a1c4a', seg: 10 });
      t.box(0, 0.12, 0.01, 0.4, 0.08, 0.006, { col: '#2a1c4a', r: 0 });
    }, { rz: (rnd() - 0.5) * 0.14 });
  };
  t.at([0, 0, 0], () => boards(27, [['COMING SOON', 16.6, '#e8485e']]));
  t.at([0, 0, 19.6], () => boards(19.6, [['MIND THE GAP', 7.8 - 6, '#4f63b8']]), { ry: PI / 2 });

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  const own = (p: (typeof SITE)[number]) => (p.look === 'cart' ? dumper : p.look === 'digger' ? tracks : p.look === 'loo' ? toilet : p.paint === '#b8b2c4' ? drain : undefined);
  floors(f, SITE, own);
  // Steel, where the fourth floor was going to be.
  for (const [x, z, y] of [[0.6, 0.6, TOP], [3, 0.6, TOP], [0.6, 3.2, TOP], [3, 3.2, TOP]] as const) f.box(x, 4.8, z, 0.16, y - 4.8 - 0.24, 0.16, { col: '#e8703c', r: 0.01, surf: METAL, div: 1 });
  for (const [x, z] of [[5, 0.6], [9.4, 0.6], [0.6, 6.6], [14.2, 6.4]] as const) for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]] as const) f.tube([[x + a, 4.7, z + b], [x + a * 1.2, 5.4 + rnd() * 0.3, z + b * 1.3]], 0.02, { col: '#a8603a', seg: 4, surf: METAL });
  // A flag, on the top, for having got this far.
  f.post(0.7, TOP, 0.7, 0.04, 0.03, 2, { col: '#eef2ff', seg: 7 });
  for (let i = 0; i < 6; i++) f.box(0.82 + i * 0.17, TOP + 1.3 + 0.06 * sin(i * 1.3), 0.7, 0.18, 0.6, 0.03, { col: i % 2 ? '#ff5d98' : '#ff7fb4', r: 0 });
  // The chute: buckets with no bottoms, chained together.
  const slide: V3[] = [[9.5, 4.95, 1.75], [11.4, 4.3, 2.4], [13.2, 3.0, 3.4], [14.6, 1.7, 4.2], [15.3, 0.95, 4.6]];
  for (let i = 0; i < 16; i++) {
    const q = (i / 15) * 3.999;
    const n = floor(q);
    const [a, b, u] = [slide[n]!, slide[n + 1]!, q - n];
    const p = [0, 1, 2].map((d) => a[d]! + (b[d]! - a[d]!) * u) as V3;
    const pitch = Math.atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2]));
    f.at(p, () => f.at([0, 0, 0], () => f.turned(0, -0.2, 0, [[0.4, 0], [0.46, 0.38], [0.4, 0.38], [0.34, 0]], { col: i % 2 ? '#ff8a3c' : '#ffb13b', seg: 14, surf: GLOSS }), { rz: PI / 2 + pitch }), { ry: -Math.atan2(b[2] - a[2], b[0] - a[0]) });
  }
  // A dream, to scale.
  f.at([20.6, 0, 24.5], () => {
    for (const x of [-1.5, 1.5]) f.box(x, 0, 0, 0.12, 2.1, 0.12, { col: '#eef2ff', r: 0.02 });
    f.box(0, 1.2, 0.02, 3.5, 0.95, 0.1, { col: '#fff6ea', r: 0.03 });
    f.box(0, 1.24, 0.04, 3.38, 0.86, 0.1, { col: '#e8485e', r: 0.02 });
    f.neon('SHOW HOME', -f.width('SHOW HOME', 0.44) / 2, 1.46, 0.11, 0.44, '#fff6ea', 0.034, 0.7);
  });
  for (const x of [18.4, 26.4]) {
    f.post(x, 0, 24.5, 0.035, 0.03, 2.7, { col: '#eef2ff', seg: 7 });
    for (let i = 0; i < 5; i++) f.box(x + 0.1 + i * 0.16, 1.96 + 0.05 * sin(i * 1.5 + x), 24.5, 0.17, 0.6, 0.02, { col: ['#ffd45c', '#ff8a3c'][i % 2]!, r: 0 });
  }
  // Rubber gloves, a radio, and tea, round the mixer.
  f.at([MIXER.x + 3.1, 0, MIXER.y + 1.4], () => {
    f.box(0, 0, 0, 0.5, 0.4, 0.3, { col: '#c98a50', r: 0.02 });
    f.box(0, 0.4, 0, 0.34, 0.2, 0.14, { col: '#e8485e', r: 0.03 });
    f.tube([[0.12, 0.58, 0], [0.3, 0.98, 0]], 0.01, { col: '#dfe6ff', seg: 4, surf: METAL });
  });
  for (const r of SITE_GIGS.rides!) {
    t.tube(Array.from({ length: 14 }, (_, i) => {
      const p = rideAt(r, false, i / 13);
      return [p.x, p.z + 1.55, p.y] as V3;
    }), 0.022, { col: '#dfe6ff', seg: 4, surf: METAL });
    for (const [x, z, y] of [r.a, r.b]) t.box(x, max(0, y - 0.6), z, 0.1, min(2.4, y + 1.6), 0.1, { col: '#3a4276', r: 0.015, surf: METAL });
  }
  Object.assign(parts, movers(SITE, own), { prop_lamp: flood(), prop_spin_arm: digger(), prop_lever: lever() });

  /* ---------- the crane ---------- */
  const ball = SITE_GIGS.ball!;
  const c = kit('crane');
  const y = ball.rope + 0.5;
  const [mx, mz] = [-2.6, ball.y];
  truss(c, [mx, -DOWN, mz], [mx, y + 2.2, mz], 0.34, '#ffcb45');
  truss(c, [mx - 3, y + 0.2, mz], [26, y + 0.2, mz], 0.26, '#ffcb45');
  for (const x of [-3, 9, 20]) c.tube([[mx, y + 2.2, mz], [x < 0 ? mx + x : x, y + 0.45, mz]], 0.02, { col: '#c7cff2', surf: METAL, seg: 4 });
  c.box(mx - 2.6, y - 0.8, mz, 1, 0.9, 0.8, { col: '#5d6796', r: 0.04 });
  c.box(mx + 0.55, y - 0.8, mz + 0.3, 0.9, 0.92, 0.9, { col: '#e8453c', r: 0.08 });
  c.box(mx + 0.55, y - 0.45, mz + 0.76, 0.7, 0.44, 0.02, { col: '#ffd58a', r: 0, surf: lit(0.7) });
  c.box(ball.x, y - 0.1, mz, 0.6, 0.18, 0.62, { col: '#4a5288', r: 0.03, surf: METAL });
  for (const x of [mx, 26]) c.turned(x, x < 0 ? y + 2.5 : y + 0.5, mz, [[0, 0], [0.12, 0.06], [0, 0.2]], { col: '#ff4a5e', seg: 8, surf: lit(1) });

  /* ---------- the hole, and everybody who has complained about it ---------- */
  const far = kit('far');
  far.box(W / 2, -DOWN - 0.3, D / 2, 150, 0.3, 150, { col: (x, _y, z) => tint('#33283a', '#4a3a40', speck(x, 0, z, 0.4)), r: 0, div: 3.4 });
  for (let i = 0; i < 90; i++) {
    const [x, z] = [-8 + rnd() * (W + 22), -8 + rnd() * (D + 22)];
    if (x > -1 && z > -1 && x < W && z < D) continue;
    const r = 0.3 + rnd() * 0.9;
    far.turned(x, -DOWN, z, [[r, 0], [r * 0.8, r * 0.3], [0, r * 0.5]], { col: tint('#5a4640', '#2f2636', rnd()), seg: 8 });
  }
  for (const [x, z, a] of [[W + 5, 9, 0.4], [9, D + 5.5, 2], [W + 3, D + 2, 1.2]] as const) far.at([x, -DOWN, z], () => {
    // More diggers, further down, still going.
    far.box(0, 0, 0, 1.6, 0.4, 1.3, { col: '#22222e', r: 0.1 });
    far.box(-0.1, 0.4, 0, 1.2, 0.8, 1, { col: '#e0a52c', r: 0.08 });
    far.box(0.2, 0.9, 0.3, 0.6, 0.6, 0.5, { col: '#ffd58a', r: 0.04, surf: lit(0.4) });
    far.at([1.2, 1.3, -0.2], () => far.box(0, -0.1, 0, 1.8, 0.22, 0.2, { col: '#e0a52c', r: 0.03 }), { rz: 0.4 });
    far.at([2.3, 1.1, -0.2], () => far.box(0, -0.1, 0, 1.5, 0.2, 0.18, { col: '#e0a52c', r: 0.03 }), { rz: -1 });
  }, { ry: a });
  for (let i = -9; i < 14; i++) for (let j = -9; j < 13; j++) {
    const [x, z] = [W / 2 + (i - 2) * 6 + 0.6, D / 2 + (j - 2) * 6 + 0.6];
    const out = max(-x, -z, x - W, z - D);
    if (out < 8 || out > 34 || rnd() < 0.08) continue;
    tower(far, x, z, 3.8 + rnd() * 1.4, 3.8 + rnd() * 1.4, -DOWN, 6 + rnd() * 6, min(0.55, 0.12 + out / 60));
  }
  return finish('site', parts, ['prop_spin_arm', ...SITE.flatMap((p, i) => (p.look === 'door' || p.turns || p.path?.loop ? [`slab_${i}`] : []))]);
}
