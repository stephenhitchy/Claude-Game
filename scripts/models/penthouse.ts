import { BAR, PAD, PENTHOUSE, PENTHOUSE_GIGS, POOL, SUITE, TUB } from '../../src/shared/sim/chaos/penthouse.ts';
import { PLANS } from '../../src/client/plan.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, type Job, lay, lip, LOOKS, mottle, movers, worn } from './floors.ts';
import { ringLip } from './floors2.ts';
import { type Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { rideAt } from '../../src/shared/sim/movement.ts';
import { outline } from './shape.ts';
import { lever } from './beasts2.ts';
import { bulbs, facade, house, rail, skyline } from './town.ts';
import './floors2.ts';
import './floors3.ts';

/**
 * The roof of the Hootel, forty floors up. Everything you can stand on comes
 * from the map; this is the rest of the hotel, and the rest of the city.
 */
const W = 36, D = 28, DECK = 0.9;
const STONE: [number, number, number, number] = [0.8, 0, 0, 0];

/** Somebody has left a helicopter. It has a parking ticket. */
function helicopter(j: Job): void {
  const { k, w, d, h } = j;
  const red = '#e8453c';
  for (const s of [-1, 1]) {
    k.tube([[-w / 2 - 0.2, 0.05, s * 0.56], [w / 2 - 0.1, 0.05, s * 0.56], [w / 2 + 0.16, 0.16, s * 0.56]], 0.045, { col: '#c7cff2', surf: METAL });
    for (const x of [-0.7, 0.6]) k.tube([[x, 0.06, s * 0.56], [x * 0.9, 0.3, s * 0.42]], 0.035, { col: '#8d97c8', surf: METAL });
  }
  k.box(-0.16, 0.24, 0, w - 0.32, h - 0.27, d, { col: (x, y, z) => tint(tint(red, '#8f1f2c', smooth(0.7, 0.24, y) * 0.7), '#ffffff', abs(y - 0.62) < 0.07 ? 0.9 : 0.04 * speck(x, y, z, 5)), r: 0.22, div: 0.12, surf: GLOSS });
  // The bubble at the front, and somebody's hat on the dashboard.
  k.box(w / 2 - 0.42, 0.34, 0, 0.88, h - 0.5, d - 0.16, { col: (_x, y) => tint('#17265c', '#9fdcff', smooth(0.45, 1.15, y) * 0.75), r: 0.26, div: 0.14, surf: [0.06, 0.2, 0.06, 0] });
  k.box(w / 2 - 0.44, 0.34, 0, 0.06, h - 0.48, d - 0.13, { col: red, r: 0.02, surf: GLOSS });
  k.box(w / 2 - 0.02, 0.5, 0, 0.08, h - 0.8, 0.05, { col: red, r: 0.02, surf: GLOSS });
  k.at([0, 0, d / 2], () => {
    k.box(-0.28, 0.32, 0.0, 0.78, 0.76, 0.03, { col: '#b8323c', r: 0.02, surf: GLOSS });
    k.box(-0.28, 0.72, 0.012, 0.6, 0.32, 0.03, { col: (_x, y) => tint('#1c2f6c', '#9fdcff', smooth(0.7, 1.05, y) * 0.6), r: 0.02, surf: [0.08, 0.2, 0.04, 0] });
    k.box(-0.52, 0.6, 0.03, 0.12, 0.03, 0.03, { col: '#eef2ff', r: 0.008, surf: METAL });
    k.neon('HOO', -1.12, 0.42, 0.012, 0.2, '#ffffff', 0.018, 0.1);
  });
  k.box(-0.1, h - 0.06, 0, w - 0.1, 0.05, d - 0.02, { col: mottle('#c93a3a', 0.15), r: 0.02, div: 0.4 });
  lip(j, 0.06);
  // And its tail.
  k.at([-w / 2 - 1.42, h - 0.55, 0], () => {
    k.box(0, 0.1, 0, 0.42, 0.78, 0.07, { col: red, r: 0.03, surf: GLOSS });
    k.box(-0.02, 0.7, 0, 0.36, 0.1, 0.075, { col: '#ffffff', r: 0.02 });
    k.at([0, 0.42, 0.08], () => {
      for (const a of [0.4, 0.4 + PI / 2]) k.at([0, 0, 0], () => k.box(0, -0.028, 0, 0.92, 0.056, 0.02, { col: (x) => (abs(x) > 0.36 ? '#ffd45c' : '#3a4276'), r: 0.004 }), { rz: a });
      k.at([0, 0, 0], () => k.post(0, 0, 0, 0.06, 0.05, 0.07, { col: '#c7cff2', seg: 10, surf: METAL }), { rx: PI / 2 });
    });
  });
}
/** Where the lift comes up. The dial says G. It has always said G. */
function liftHouse(j: Job): void {
  const { k, w } = j;
  LOOKS.office!({ ...j, gap: (face, i) => face === 1 && i === 2 });
  k.at([w / 2, 0, 0], () => {
    k.box(0, 0, 0.03, 1.5, 1.86, 0.08, { col: '#e8b84a', r: 0.03, surf: GOLD });
    for (const s of [-1, 1]) {
      k.box(s * 0.33, 0.03, 0.06, 0.64, 1.6, 0.06, { col: (x, y) => tint('#c7cff2', '#7d88be', 0.5 * speck(x * 0.4, y * 6, 0, 3)), r: 0.012, div: 0.3, surf: METAL });
      k.box(s * 0.33, 0.2, 0.092, 0.4, 1.2, 0.012, { col: '#a9b4e6', r: 0, surf: METAL });
    }
    k.turned(0, 1.62, 0.07, [[0.2, 0], [0.2, 0.02]], { col: '#ffe9ae', seg: 16, surf: lit(0.6) });
    k.box(0, 1.68, 0.07, 0.5, 0.12, 0.03, { col: '#ffe9ae', r: 0.01, surf: lit(0.55) });
    k.box(0.92, 0.8, 0.02, 0.12, 0.22, 0.04, { col: '#e8b84a', r: 0.01, surf: GOLD });
    k.turned(0.92, 0.88, 0.05, [[0, 0], [0.035, 0.01], [0, 0.03]], { col: '#ff5d8f', seg: 8, surf: lit(0.9) });
  }, { ry: PI / 2 });
}
/** On a stalk, a long way up. Whatever is on top of it comes from somewhere else. */
const stalk = (k: Kit, r: number, h: number, col: string) => {
  const c: Col = (_x, y) => tint(col, '#0f1232', 0.86 * smooth(0, -15, y));
  k.turned(0, -15, 0, [[r * 0.42, 0], [r * 0.36, 9], [r * 0.5, 12.6], [r * 0.92, 14.5], [r, 14.8], [r, 15 + h - 0.1]], { col: c, seg: 40, surf: STONE });
  for (const [y, q] of [[-0.06, 1.02], [-0.5, 1.0]] as const) for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * PI;
    k.turned(sin(a) * r * q, y - 0.05, cos(a) * r * q, [[0, 0], [0.06, 0.03], [0, 0.08]], { col: i % 2 ? '#7ff0ff' : '#ff5d98', seg: 6, surf: lit(0.9) });
  }
};
const disc = (k: Kit, r0: number, r1: number, y: number, col: (i: number) => Col, n = 48, surf: [number, number, number, number] = [0.6, 0, 0.04, 0]) => {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI];
    k.poly([[sin(a) * r1, y, cos(a) * r1], [sin(b) * r1, y, cos(b) * r1], [sin(b) * r0, y, cos(b) * r0], [sin(a) * r0, y, cos(a) * r0]], [0, 1, 0], { col: col(i), surf });
  }
};
/** A circle, an H, and lamps round the outside that say land here to anybody at all. */
function pad(j: Job): void {
  const { k, w, h } = j;
  const r = w / 2;
  stalk(k, r, h, '#5a6296');
  for (let q = 0; q < 5; q++) disc(k, (r * q) / 5, (r * (q + 1)) / 5, h, (i) => tint(tint('#6d75aa', '#525a8e', ((i >> 1) + q) % 2 ? 0.55 : 0), '#33305c', 0.2 * rnd()), 40);
  disc(k, 3.24, 3.42, h + 0.006, () => '#ffd45c');
  k.at([0, h + 0.004, 2.1], () => {
    for (const [x, a, b] of [[-0.52, 0.22, 1.1], [0.52, 0.22, 1.1], [0, 0.9, 0.2]] as const) k.box(x, -0.01, 0, a, 0.016, b, { col: mottle('#ffd45c', 0.2), r: 0, div: 0.25 });
  });
  ringLip(k, r, h, 44);
}
/** Forty floors up, outdoors, with a view, and somebody else already in it. */
function hot(j: Job): void {
  stalk(j.k, j.w / 2, j.h, '#6f5a9c');
  for (let q = 0; q < 5; q++) disc(j.k, (j.w * q) / 10, (j.w * (q + 1)) / 10, j.h, (i) => tint(i % 2 === q % 2 ? '#d3c8ec' : '#b8a8dc', '#7a6fae', 0.2 * rnd()), 36);
  ringLip(j.k, j.w / 2, j.h, 40);
}
/** With sides, taps, and a duck. */
function tub(j: Job): void {
  const { k, w, d } = j;
  LOOKS.bath!({ ...j, w: min(w, 2.9) });
  if (w > 2.9) lay(k, -w / 2, -d / 2, w, d, j.h, 0.42, 0.42, (i, n) => tint((i + n) % 2 ? '#d8ecf0' : '#9fc6d0', '#5f8f9f', rnd() * 0.25), { flat: true, gap: 0.014, sink: 0.004, surf: [0.2, 0, 0, 0] });
  const wood = w > 2.9;
  for (const s of [-1, 1]) {
    k.box(0, 0, s * (d / 2 + 0.06), w + 0.3, 0.42, 0.16, { col: wood ? worn('#a86a42', 0.3) : '#f6f2ee', r: 0.05, div: 0.4, surf: wood ? [0.8, 0, 0, 0] : GLOSS });
    k.box(s * (w / 2 + 0.06), 0, 0, 0.16, 0.42, d + 0.3, { col: wood ? worn('#94593a', 0.3) : '#f6f2ee', r: 0.05, div: 0.4, surf: wood ? [0.8, 0, 0, 0] : GLOSS });
  }
  for (const z of [-0.14, 0.14]) k.tube([[-w / 2 - 0.05, 0.4, z], [-w / 2 - 0.05, 0.74, z], [-w / 2 + 0.2, 0.74, z]], 0.035, { col: '#d8a63f', seg: 7, surf: GOLD });
  k.turned(w * 0.2, 0.34, d * 0.14, [[0, 0], [0.12, 0.04], [0.11, 0.12], [0.05, 0.16], [0.07, 0.24], [0, 0.28]], { col: '#ffd23f', seg: 10, surf: GLOSS });
  for (let i = 0; i < 16; i++) k.turned(w * 0.36 * sin(i * 2.4) * Math.sqrt(i / 16), 0.33, d * 0.36 * cos(i * 2.4) * Math.sqrt(i / 16), [[0, 0], [0.09, 0.03], [0, 0.09]], { col: '#ffffff', seg: 7, surf: [0.4, 0, 0.14, 0] });
}
/** It goes round, it lights up, and it was already here when they moved in. */
function floorShow(j: Job): void {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r, 0], [r, h - 0.02], [r - 0.03, h - 0.004]], { col: '#2a1c4a', seg: 40 });
  const cols = ['#ff5d98', '#5fd0ff', '#ffd45c', '#b06bff', '#6ff2cf', '#ff8a3c'];
  for (let q = 0; q < 4; q++) disc(k, (r * q) / 4 + 0.02, (r * (q + 1)) / 4 - 0.02, h, (i) => tint(cols[((i >> 1) + q * 2) % 6]!, '#1a1030', (i >> 1) % 2 === q % 2 ? 0.05 : 0.62), 24, [0.2, 0, 0.3, 0]);
  ringLip(k, r, h, 40);
}
/** Round, pink, and it goes the other way. */
function roundBed(j: Job): void {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r - 0.1, 0], [r - 0.06, 0.16], [r, 0.2], [r, h - 0.16], [r - 0.05, h - 0.05], [r - 0.18, h], [0, h]], { col: (x, _y, z) => tint('#ff5d98', '#ffffff', (floor((Math.atan2(z, x) / PI) * 8) + floor(hypot(x, z) / 0.36)) & 1 ? 0.22 : 0), seg: 44, surf: [0.9, 0, 0.03, 0] });
  k.at([0, h - 0.02, -r * 0.55], () => {
    for (const s of [-1, 1]) k.box(s * 0.36, 0, 0, 0.62, 0.17, 0.4, { col: '#ffffff', r: 0.08, div: 0.2, surf: [0.92, 0, 0.03, 0] });
    k.box(0, 0.1, 0.24, 0.4, 0.16, 0.22, { col: '#ffcf4a', r: 0.07, div: 0.2, surf: [0.9, 0, 0.04, 0] });
  });
  ringLip(k, r - 0.02, h, 40);
}
/** Two of these, and a sticker about standing clear. */
const rotor = (): Kit => {
  const k = new Kit();
  k.turned(0, -0.02, 0, [[0.2, 0], [0.2, 0.2], [0.12, 0.34], [0, 0.36]], { col: '#c7cff2', seg: 16, surf: METAL });
  for (const s of [-1, 1]) {
    k.box(s * 1.62, 0.12, 0, 2.8, 0.07, 0.36, { col: (x) => (abs(x) > 2.6 ? '#ffcf4a' : abs(x) > 2.3 ? '#e8453c' : tint('#4a5290', '#7f8ac8', 0.3)), r: 0.03, div: 0.2, surf: METAL });
    k.box(s * 0.32, 0.1, 0, 0.36, 0.1, 0.16, { col: '#8d97c8', r: 0.02, surf: METAL });
  }
  return k;
};

export function penthouse(): Part[] {
  reseed(9091);
  const plan = PLANS.penthouse!;
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- underfoot ---------- */
  const g = kit('ground');
  const shape = outline(PENTHOUSE, W, D);
  for (const [a, b, c, e] of [[-4, -4, 19.5, 17.6], [-4, 17.6, 16.5, 20], [24, 10, 33.4, 12.4], [24, 12.4, 36, 28]] as const) g.box((a + c) / 2, -0.3, (b + e) / 2, c - a, 0.22, e - b, { col: '#37346a', r: 0, div: 4 });
  const shade = (c: string) => () => mottle(tint(tint(c, '#7d76b4', rnd() * 0.45), pick(['#7a6a9c', '#5c6ba0', '#6f6890']), rnd() * 0.4), 0.3, '#34315f');
  lay(g, 0, 0, 19.5, 3, 0, 1, 1, shade('#7a6ea8'), { flat: true, bond: true, sink: 0.012, div: 0.7 });
  lay(g, 0, 3, 19.5, 17, 0, 1.25, 1.25, shade('#6663a0'), { flat: true, sink: 0.012, div: 0.7, skip: (x, z, a, b) => (x - a > 4.7 && z - b > 4.7 && z + b < 15.9) || shape.skip(x, z, a, b) });
  // The owner's floor. It is all one tree.
  const parquet = (i: number, n: number) => mottle(tint(pick(['#b5794e', '#a56a44', '#c48a5c']), '#5a3048', (i + n) % 2 ? 0.12 : 0), 0.3, '#5a3048');
  lay(g, 24, 14.4, 12, 6.2, 0, 0.75, 0.38, parquet, { flat: true, bond: true, gap: 0.012, sink: 0.004, div: 0.8, surf: [0.35, 0, 0, 0] });
  lay(g, 24, 12.4, 12, 2, 0, 1, 1, () => mottle('#8a6a5a', 0.3), { flat: true, sink: 0.004, div: 1 });
  // Carpet, white, ambitious.
  g.box(27, -0.03, 24.2, 5.8, 0.045, 7, { col: (x, _y, z) => tint('#e8c9dc', '#a86a9a', 0.5 * speck(x, 0, z, 9)), r: 0, div: 0.24, surf: [0.97, 0, 0, 0] });
  lay(g, 29.9, 20.7, 6, 3.7, 0, 0.8, 0.8, () => mottle('#a8d8e8', 0.2), { sink: 0.004, div: 0.8 });
  lay(g, 29.9, 24.4, 6, 3.5, 0, 0.5, 0.5, (i, n) => tint((i + n) % 2 ? '#e8f4f8' : '#7fb4c8', '#4a7a98', 0.2 * rnd()), { flat: true, gap: 0.014, sink: 0.004, div: 0.5, surf: [0.2, 0, 0, 0] });
  const flat = (x: number, z: number, w: number, d: number, col: string, y = 0.004) => g.box(x, y - 0.014, z, w, 0.016, d, { col: mottle(col, 0.4), r: 0, div: 0.4 });
  // Do not cross. It is a suggestion.
  for (const e of shape.sides) if (e.at < 20.5 && (e.face ? e.to <= 20.1 : true)) for (let u = e.from + 0.4; u < e.to - 0.6; u += 1) {
    if (e.face && u > 4 && u < 16.2) continue;
    e.face ? flat(e.at - 0.42, u + 0.3, 0.12, 0.62, '#ffcb45') : flat(u + 0.3, e.at - 0.42, 0.62, 0.12, '#ffcb45');
  }
  // Mind the hot air.
  for (const p of PENTHOUSE) if (p.look === 'fan') for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * PI;
    g.at([p.x + sin(a) * 1.28, 0.004, p.y + cos(a) * 1.28], () => g.box(0, -0.012, 0, 0.3, 0.014, 0.11, { col: i % 2 ? '#ffcb45' : '#232a55', r: 0 }), { ry: a });
  }
  // A carpet, because it is that sort of place, from the lift to the pool.
  for (const [x, z, w, d] of [[13.6, 1.5, 1.7, 3], [4.6, 17.6, 2, 1.5]] as const) {
    g.box(x, -0.012, z, w, 0.026, d, { col: (px, _y, pz) => (abs(px - x) > w / 2 - 0.1 || abs(pz - z) > d / 2 - 0.1 ? '#e0a93f' : tint('#b3264f', '#7a1840', 0.55 * speck(px, 0, pz, 22))), r: 0.008, div: 0.12, surf: [0.95, 0, 0, 0] });
  }
  for (const [x, z] of [[2.2, 8.4], [12.4, 18.8], [17.4, 2.3]] as const) {
    // Drains.
    g.box(x, -0.012, z, 0.62, 0.016, 0.62, { col: '#20264f', r: 0 });
    for (let i = -2; i <= 2; i++) g.box(x + i * 0.12, 0, z, 0.05, 0.01, 0.56, { col: '#7f88b8', r: 0, surf: METAL });
  }
  for (const p of PENTHOUSE) if (p.kind === 'tree' && !p.z) g.turned(p.x, 0, p.y, [[0.62, 0], [0.62, 0.02], [0.5, 0.022], [0, 0.022]], { col: (x, _y, z) => (hypot(x - p.x, z - p.y) > 0.52 ? '#d9c4ee' : '#4a3040'), seg: 22 });

  /* ---------- the hotel ---------- */
  const t = kit('town');
  const trims = ['#e8c9f2', '#d9d2ff', '#cfe0ff', '#cfe0ff', '#ffd0dc', '#d9d2ff'];
  plan.backdrops.forEach((b, i) => {
    const left = b.x < 0 && b.y >= 0;
    const front = !left && b.x >= 0;
    house(t, {
      x: b.x, z: b.y, w: b.w, d: b.d, h: b.h, col: b.color, trim: trims[i]!, storeys: b.rows, left, balconies: true, shutters: i === 4 ? '#4f63b8' : undefined,
      gaps: front && i < 2 ? [[0, -1]] : [],
      on: ([['tank', 'dish'], ['vents', 'skylight'], ['tank'], ['shed', 'dish'], ['washing', 'chimney'], ['vents', 'aerial']] as const)[i]!.slice() as never,
    }, () => {
      if (!front || i > 1) return;
      const glass = PENTHOUSE.filter((p) => p.kind === 'window' && p.x > b.x && p.x < b.x + b.w);
      for (const p of glass) {
        // The panes themselves break, so the game draws them. This is what is behind.
        const u = p.x - b.x;
        t.box(u, 0.46, 0.0, 1.78, 1.08, 0.08, { col: '#efe6f6', r: 0.03 });
        t.box(u, 0.55, 0.02, 1.54, 0.9, 0.05, { col: (_x, y) => tint('#ff9a5c', '#ffe6b0', smooth(0.55, 1.4, y)), r: 0, div: 0.3, surf: lit(0.36) });
        for (const s of [-0.5, 0.42]) {
          t.box(u + s, 0.55, 0.045, 0.34, 0.3, 0.02, { col: '#8a3a5c', r: 0.01 });
          t.turned(u + s, 0.85, 0.045, [[0, 0], [0.12, 0.04], [0.06, 0.2], [0, 0.22]], { col: '#ffe3ae', seg: 8, surf: lit(0.8) });
        }
        t.box(u, 1.56, 0.12, 1.9, 0.07, 0.3, { col: trims[i]!, r: 0.02 });
      }
      if (i === 0) {
        t.at([4.55, 0, 0], () => {
          t.box(0, 0, 0.03, 1.3, 1.72, 0.08, { col: '#efe6f6', r: 0.03 });
          for (const s of [-1, 1]) t.box(s * 0.28, 0.02, 0.06, 0.54, 1.56, 0.05, { col: (_x, y) => tint('#ff9a5c', '#ffe9b8', smooth(0.1, 1.4, y)), r: 0.02, surf: lit(0.34) });
          t.box(0, 1.9, 0.09, 1.6, 0.34, 0.06, { col: '#2a0d28', r: 0.03 });
          t.neon('SPA', -t.width('SPA', 0.2) / 2, 1.97, 0.14, 0.2, '#6ff2cf', 0.018);
        });
        return;
      }
      // The way in, if you are staying here.
      t.at([5.0, 0, 0], () => {
        t.box(0, 0, 0.05, 2.5, 2.0, 0.12, { col: '#e8b84a', r: 0.04, surf: GOLD });
        for (const s of [-1, 1]) {
          t.box(s * 0.55, 0.03, 0.1, 1.04, 1.72, 0.06, { col: (_x, y) => tint('#ffb35c', '#fff0c8', smooth(0.1, 1.5, y)), r: 0.02, surf: lit(0.42), div: 0.4 });
          t.tube([[s * 0.16, 0.5, 0.17], [s * 0.16, 1.15, 0.17]], 0.026, { col: '#ffe9ae', surf: GOLD });
          t.turned(s * 1.5, 0, 0.12, [[0.2, 0], [0.24, 0.06], [0.2, 0.42], [0.24, 0.46], [0, 0.46]], { col: '#efe6f6', seg: 14 });
          t.turned(s * 1.5, 0.44, 0.12, [[0, 0], [0.24, 0.1], [0.28, 0.3], [0.18, 0.52], [0, 0.6]], { col: (x, y, z) => tint('#2f8f6a', '#6fc98a', speck(x, y, z, 8)), seg: 10 });
        }
        t.box(0, 2.02, 0.4, 3.0, 0.16, 0.8, { col: '#7a1c4a', r: 0.05 });
        t.box(0, 2.0, 0.4, 2.86, 0.02, 0.7, { col: '#ffe2a0', r: 0, surf: lit(0.5) });
        for (let n = 0; n <= 14; n++) t.turned(-1.42 + n * 0.203, 2.05, 0.81, [[0, 0], [0.032, 0.014], [0.032, 0.04], [0, 0.054]], { col: n % 2 ? '#ffd58a' : '#ff9ec2', surf: lit(0.85), seg: 6 });
      });
    });
  });
  // The name, on a frame somebody has to climb to change the bulbs.
  const { sign } = plan;
  if (sign) {
    const [x, y, z] = [sign.x, sign.z, sign.y];
    for (let i = 0; i <= 6; i++) {
      t.box(x + (i * sign.w) / 6, y - 0.34, z - 0.12, 0.07, sign.h + 0.5, 0.07, { col: '#3a3f78', r: 0.01, surf: METAL });
      t.tube([[x + (i * sign.w) / 6, y + sign.h * 0.8, z - 0.15], [x + (i * sign.w) / 6, y - 0.3, z - 1.1]], 0.03, { col: '#3a3f78', surf: METAL, seg: 5 });
    }
    for (const q of [0.05, sign.h * 0.5, sign.h - 0.02]) t.box(x + sign.w / 2, y + q, z - 0.12, sign.w + 0.4, 0.06, 0.05, { col: '#4a5090', r: 0, surf: METAL });
    const sq = sign.w / t.width(sign.text, sign.h);
    t.neon(sign.text, x, y, z - 0.03, sign.h, '#7a1448', 0.15, 0.12, sq);
    t.neon(sign.text, x, y, z + 0.07, sign.h, sign.color, 0.085, 0.95, sq);
    // Two eyes and a beak, and one of the eyes winks when the wiring lets it.
    for (const [q, r] of [[-0.86, 0.36], [-0.86, 0.2]] as const) t.tube(Array.from({ length: 21 }, (_, i) => [x + q + sin((i / 20) * 2 * PI) * r, y + sign.h * 0.62 + cos((i / 20) * 2 * PI) * r, z] as V3), 0.045, { col: r > 0.3 ? '#ffd45c' : '#fff6de', surf: lit(0.95) });
  }
  // Strings of lamps along the front of it.
  for (const [a, b] of [[0.3, 4.3], [4.3, 8.4], [8.8, 12], [15.4, 16.9]] as const) bulbs(t, [a, 2.62, 0.22], [b, 2.62, 0.22], Math.round((b - a) * 3), 0.34);
  for (const [a, b] of [[0.3, 3.4], [3.4, 6.5], [6.8, 10], [10, 13]] as const) bulbs(t, [0.22, 2.52, a], [0.22, 2.52, b], Math.round((b - a) * 3), 0.34);
  for (const e of shape.sides) {
    // Nothing along the end of the pool, or where things land.
    const cuts: Array<readonly [number, number]> = e.face ? (e.at < 20 ? [[3.5, 5.3], [POOL.y0 - 0.2, POOL.y1 + 0.2], [16.3, 18.3]] : []) : e.at === 20 ? [[4, 6], [8, 10.6]] : [];
    if (e.at > 30) continue;
    let u = e.from + 0.05;
    for (const [a, b] of [...cuts, [e.to - 0.05, 0] as const]) {
      if (a < e.from || a > e.to) continue;
      if (a - u > 0.6) e.face ? rail(t, e.at - 0.05, u, e.at - 0.05, a) : rail(t, u, e.at - 0.05, a, e.at - 0.05);
      u = b;
    }
  }

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  const own = (p: (typeof PENTHOUSE)[number]) => (p.look === 'bath' ? tub : p.paint === '#4f63b8' ? liftHouse : p.look === 'stone' && p.round ? pad : p.look === 'tile' && p.turns ? floorShow : p.look === 'tile' && p.round ? hot : p.look === 'bed' ? roundBed : undefined);
  floors(f, PENTHOUSE, own);
  // Somebody has left a helicopter. It is a very small helicopter, and it takes coins.
  f.at([PAD.x, PAD.top, PAD.y], () => {
    f.box(0, 0, 0, 1.1, 0.12, 0.9, { col: '#4a5290', r: 0.03, surf: METAL });
    f.at([0, 0.08, 0], () => helicopter({ k: f, w: 2.4, d: 1.4, h: 1.3, p: { x: 0, y: 0 } as never, shut: () => false }), { s: 0.36 });
  });
  // The bar. All the juice there is.
  f.at([0, BAR, 10.06], () => {
    f.box(28.6, 0, 0.16, 6.6, 1.5, 0.24, { col: worn('#7a3a56', 0.3), r: 0.03, div: 0.8 });
    f.box(28.6, 0.24, 0.27, 6.3, 1.1, 0.05, { col: (_x, y) => tint('#ff9a5c', '#ffe9b8', smooth(0.2, 1.3, y)), r: 0, surf: lit(0.42), div: 0.5 });
    for (const y of [0.3, 0.66, 1.02]) {
      f.box(28.6, y - 0.02, 0.33, 6.3, 0.03, 0.12, { col: '#7a4a38', r: 0 });
      for (let i = 0; i < 40; i++) if (rnd() > 0.14) f.turned(25.6 + i * 0.154, y, 0.34, [[0.045, 0], [0.05, 0.02], [0.048, 0.15], [0.018, 0.19], [0.018, 0.24], [0, 0.245]], { col: pick(['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#b06bff', '#ff8a3c']), seg: 7, surf: [0.15, 0, 0.18, 0] });
    }
    for (const s of [26.2, 31]) f.box(s, 1.4, 0.1, 0.09, 1.2, 0.09, { col: '#3a3f78', r: 0.01, surf: METAL });
    f.box(28.6, 1.62, 0.12, 4.6, 1, 0.1, { col: '#2a0d28', r: 0.05 });
    f.neon('JUICE', 28.6 - f.width('JUICE', 0.62) / 2, 1.8, 0.22, 0.62, '#6ff2cf', 0.045);
  });
  // The picture that is not a picture.
  f.at([31.4, 0, 14.42], () => {
    f.box(0, 0.9, 0.02, 1.2, 0.96, 0.08, { col: '#ffcf4a', r: 0.03, surf: GOLD });
    f.box(0, 0.98, 0.06, 1.02, 0.8, 0.05, { col: (x, y) => tint(tint('#5fb8ff', '#ff9ec2', smooth(1, 1.7, y)), '#3f8a5a', smooth(1.3, 1.2, y + 0.1 * sin(x * 6))), r: 0, div: 0.1 });
  });
  // A wardrobe. The coats go back a very long way.
  f.at([24.36, 0, 24.5], () => {
    f.box(0, 0, 0, 0.36, 2.05, 1.5, { col: worn('#7a4a30', 0.3), r: 0.03, div: 0.6 });
    f.box(0.16, 0.12, 0, 0.08, 1.8, 1.1, { col: (_x, y) => tint('#0c0a1c', '#6a3f9a', 0.5 * smooth(1.8, 0.3, y)), r: 0, surf: lit(0.16) });
    for (const s of [-1, 1]) f.at([0.18, 0.1, s * 0.6], () => f.box(0.3, 0, 0, 0.6, 1.84, 0.06, { col: worn('#94593a', 0.2), r: 0.02 }), { ry: s * -0.35 });
    for (let i = 0; i < 6; i++) f.box(0.2, 0.7, -0.44 + i * 0.176, 0.05, 0.9, 0.13, { col: pick(['#e8453c', '#5a68c4', '#d8a63f', '#3d8a8a', '#8b5fc0']), r: 0.03, surf: [0.95, 0, 0, 0] });
  });
  // The laundry. Down is the quick way. It is not the way down.
  f.at([0.02, 0, 11], () => {
    f.box(0.05, 0.1, 0, 0.14, 1.3, 1.5, { col: '#c7cff2', r: 0.04, surf: METAL });
    f.box(0.1, 0.24, 0, 0.08, 1.0, 1.16, { col: '#0f1230', r: 0.02 });
    f.at([0.16, 1.22, 0], () => f.box(0, -0.04, 0, 0.9, 0.05, 1.2, { col: '#a9b4e6', r: 0.02, surf: METAL }), { rz: 0.5 });
    for (let i = 0; i < 7; i++) f.turned(0.3 + rnd() * 0.5, 0, -0.6 + i * 0.2, [[0.16, 0], [0.18, 0.07], [0, 0.13]], { col: pick(['#ffffff', '#ff9ec2', '#cfe0ff', '#ffd45c']), seg: 8, surf: [0.95, 0, 0, 0] });
  });
  // Baskets, at the other end of the wardrobe.
  f.turned(12.6, 0, 2.4, [[0.5, 0], [0.62, 0.3], [0.56, 0.3], [0.44, 0.1], [0, 0.1]], { col: worn('#c9a06a', 0.3), seg: 18 });
  // Wires, from one bad idea to another.
  for (const r of PENTHOUSE_GIGS.rides!) {
    t.tube(Array.from({ length: 12 }, (_, i) => {
      const p = rideAt(r, false, i / 11);
      return [p.x, p.z + 1.55, p.y] as V3;
    }), 0.022, { col: '#dfe6ff', seg: 4, surf: METAL });
    for (const [x, z, y] of [r.a, r.b]) t.box(x, max(0, y - 0.6), z, 0.1, min(2.3, y + 1.6), 0.1, { col: '#3a4276', r: 0.015, surf: METAL });
  }
  // Round the pool: a gutter, lamps under the water, ladders, and what people left.
  const { x0, y0, x1, y1 } = POOL;
  for (let i = 0; i < 5; i++) f.at([x0 + 1.4 + i * 2.2, 0.3, y0], () => f.at([0, 0, 0.02], () => f.post(0, 0, 0, 0.13, 0.13, 0.03, { col: '#f4ffff', seg: 14, surf: lit(1) }), { rx: PI / 2 }));
  for (const z of [y0 + 1.2, y0 + 3]) f.at([x0 + 0.02, 0.3, z], () => f.post(0, 0, 0, 0.13, 0.13, 0.03, { col: '#f4ffff', seg: 14, surf: lit(1) }), { rz: -PI / 2 });
  // The end that is not an end: a lip, and then forty floors.
  f.box(x1 - 0.06, -0.1, (y0 + y1) / 2, 0.12, 0.62, y1 - y0, { col: (_x, y) => tint('#5fc6d6', '#e8fbff', smooth(0.2, 0.52, y)), r: 0.03, div: 0.3, surf: [0.08, 0.1, 0.12, 0] });
  for (let i = 0; i < 22; i++) {
    const z = y0 + 0.2 + rnd() * (y1 - y0 - 0.4);
    f.box(x1 + 0.05, -1.2 - rnd() * 3, z, 0.05, 1.7 + rnd() * 3, 0.1 + rnd() * 0.2, { col: (_x, y) => tint('#e8fbff', '#3f5fa8', smooth(0.4, -4, y)), r: 0.02, div: 0.8, surf: [0.1, 0, 0.14, 0] });
  }
  for (const x of [11.4, 15.6]) for (const s of [-0.2, 0.2]) f.tube([[x + s, 0.3, y0 + 0.05], [x + s, DECK + 0.34, y0 + 0.05], [x + s, DECK + 0.4, y0 - 0.1], [x + s, DECK + 0.02, y0 - 0.2]], 0.026, { col: '#eef2ff', surf: METAL });
  const on = (x: number, z: number, w: number, d: number, a: string, b: string, ry: number) => f.at([x, DECK + 0.003, z], () => {
    for (let i = 0; i < 6; i++) f.box(-w / 2 + ((i + 0.5) * w) / 6, 0, 0, w / 6 + 0.002, 0.016, d, { col: i % 2 ? b : a, r: 0, surf: [0.96, 0, 0, 0] });
  }, { ry });
  on(5.5, 9.3, 1.3, 0.62, '#ff5d98', '#fff6ea', 0.3);
  on(11.2, 6.3, 1.3, 0.62, '#5fb8ff', '#fff6ea', -0.2);
  on(15.6, 5.2, 1.3, 0.62, '#ffd45c', '#ff8a3c', 0.15);
  on(13.2, 13.8, 1.3, 0.62, '#6ff2cf', '#fff6ea', 0.08);
  on(5.6, 10.6, 1.3, 0.62, '#b06bff', '#ffd45c', -0.25);
  for (const [x, z, r] of [[8.9, 13.5, 0.5], [16, 13.3, 0.4], [7.5, 8.2, 0.45], [12.2, 7.2, 0.42], [17.4, 11.8, 0.4]] as const) {
    // Wet feet have been here.
    f.poly(Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * 2 * PI;
      const q = r * (0.74 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
      return [x + sin(a) * q, DECK + 0.006, z + cos(a) * q * 0.7] as V3;
    }), [0, 1, 0], { col: '#8d9bd8', surf: [0.04, 0.2, 0, 0] });
  }
  Object.assign(parts, movers(PENTHOUSE, own));
  Object.assign(parts, { prop_lever: lever(), prop_spin_rotor: rotor() });

  /* ---------- the way down ---------- */
  const far = kit('far');
  facade(far, shape.sides, 15, '#5a60ae');
  skyline(far, W, D, 15);
  return finish('penthouse', parts, ['prop_spin_rotor', ...PENTHOUSE.flatMap((p, i) => (p.look === 'door' || p.turns ? [`slab_${i}`] : []))]);
}
