import { BUMPS, CASINO, CASINO_GIGS, HOUSE, LANE, MAGIC, PIN, WHEEL } from '../../src/shared/sim/chaos/casino.ts';
import { rideAt } from '../../src/shared/sim/movement.ts';
import { desk } from './airport.ts';
import { candles, chandelier, jungleTree } from './beasts.ts';
import { lever } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { truss } from './district.ts';
import { floors, type Job, lay, lip, LOOKS, mottle, movers, sides, worn } from './floors.ts';
import { ringLip } from './floors2.ts';
import './floors3.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { outline } from './shape.ts';
import { facade, skyline } from './town.ts';

/** All In: the inside of the Lucky Duck. There are no clocks, and no windows, and no way of telling what time it is. */
const W = 36, D = 30, VIP = 2.4;

const discs = (k: Kit, r: number, y: number, rings: number, n: number, col: (q: number, i: number) => Col, surf: [number, number, number, number] = [0.6, 0, 0.02, 0]) => {
  for (let q = 0; q < rings; q++) for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI];
    const [r0, r1] = [(r * q) / rings, (r * (q + 1)) / rings];
    k.poly([[sin(a) * r1, y, cos(a) * r1], [sin(b) * r1, y, cos(b) * r1], [sin(b) * r0, y, cos(b) * r0], [sin(a) * r0, y, cos(a) * r0]], [0, 1, 0], { col: col(q, i), surf });
  }
};
/** A great many of them, exactly on top of each other, because somebody likes things to be neat. */
LOOKS.chip = (j: Job) => {
  const { k, p, w, h } = j;
  const r = w / 2;
  const col = p.paint ?? '#e8485e';
  const n = max(1, Math.round(h / 0.26));
  for (let i = 0; i < n; i++) {
    const c = i === n - 1 ? col : tint(col, i % 2 ? '#ffffff' : '#1a1030', 0.08);
    const turn = i * 0.37;
    k.turned(0.02 * sin(i * 2), (i * h) / n, 0.02 * cos(i * 3), [[r - 0.03, 0], [r, 0.03], [r, h / n - 0.04], [r - 0.03, h / n - 0.012]], { col: (x, _y, z) => (((Math.atan2(z, x) + turn) / (2 * PI)) * 8 + 16) % 1 < 0.34 ? '#fff6ea' : c, seg: 40, surf: GLOSS });
  }
  discs(k, r - 0.03, h - 0.004, 5, 32, (q, i) => (q === 4 ? (i % 4 < 1.4 ? '#fff6ea' : col) : q === 3 ? '#fff6ea' : q === 0 ? '#ffcf4a' : tint(col, '#1a1030', 0.12)), [0.3, 0, 0.02, 0]);
  ringLip(k, r - 0.02, h - 0.002, 40);
};
LOOKS.felt = (j: Job) => {
  const { k, p, w, d, h } = j;
  const green = p.paint ?? '#1f7a55';
  const cloth: Col = (x, y, z) => tint(green, '#0f4a34', 0.4 * speck(x, y, z, 6));
  if (p.round) {
    const r = w / 2;
    k.turned(0, 0, 0, [[r * 0.5, 0], [r * 0.42, 0.1], [r * 0.3, h * 0.5], [r * 0.5, h - 0.24], [r * 0.98, h - 0.18], [r, h - 0.1], [r - 0.04, h - 0.01]], { col: worn('#6a3426', 0.3), seg: 38, surf: GLOSS });
    discs(k, r - 0.04, h - 0.004, 4, 36, (q, i) => (q === 3 ? '#8a4630' : q === 2 && i % 6 === 0 ? '#f4ead0' : cloth), [0.95, 0, 0, 0]);
    // A hand each. Nobody is winning.
    for (let i = 0; i < 6; i++) k.at([0, h, 0], () => k.at([0, 0.002, r * 0.66], () => { for (const s of [-1, 1]) k.at([s * 0.11, 0, 0], () => k.box(0, 0, 0, 0.18, 0.012, 0.26, { col: s > 0 ? '#ffffff' : '#fff6ea', r: 0 }), { ry: s * -0.2 }); }), { ry: (i / 6) * 2 * PI });
    ringLip(k, r, h, 40);
    return;
  }
  k.box(0, 0, 0, w - 0.3, h - 0.2, d - 0.3, { col: worn('#6a3426', 0.4), r: 0.04, div: 0.9, surf: GLOSS });
  sides(j, 1.2, (u, len) => { k.box(u, 0.1, 0, len - 0.14, h - 0.4, 0.06, { col: worn('#8a4630', 0.2), r: 0.03, surf: GLOSS }); k.turned(u, h * 0.42, 0.05, [[0, 0], [0.05, 0.02], [0, 0.05]], { col: '#ffcf4a', seg: 7, surf: GOLD }); });
  k.box(0, h - 0.2, 0, w, 0.18, d, { col: worn('#8a4630', 0), r: 0.05, div: 0.8, surf: GLOSS });
  k.box(0, h - 0.03, 0, w - 0.36, 0.034, d - 0.36, { col: cloth, r: 0, div: 0.4, surf: [0.97, 0, 0, 0] });
  // Lines. There are rules, and these are what they are written on.
  const line = (x: number, z: number, a: number, b: number, c = '#f4ead0') => k.box(x, h - 0.004, z, a, 0.012, b, { col: mottle(c, 0.2), r: 0 });
  for (const z of [-0.9, 0, 0.9]) line(0, z, w - 1.4, 0.05);
  for (let i = 0; i <= 8; i++) line(-w / 2 + 0.7 + (i * (w - 1.4)) / 8, 0, 0.05, 1.8);
  for (let i = 0; i < 8; i++) for (const z of [-0.45, 0.45]) k.at([-w / 2 + 0.7 + ((i + 0.5) * (w - 1.4)) / 8, h - 0.002, z], () => k.box(0, 0, 0, 0.3, 0.012, 0.3, { col: (i + (z > 0 ? 1 : 0)) % 2 ? '#e8485e' : '#1a1a2a', r: 0 }), { ry: PI / 4 });
  lip(j, 0.07);
};
LOOKS.rail = (j: Job) => {
  const { k, p, w, d, h } = j;
  k.box(0, 0, 0, w, h - 0.1, d, { col: worn(tint(p.paint ?? '#ffb13b', '#7a3a2a', 0.45), 0.3), r: 0.02, div: 0.9 });
  k.box(0, h - 0.14, 0, w + 0.04, 0.13, d + 0.04, { col: p.paint ?? '#ffb13b', r: 0.04, div: 1, surf: GOLD });
  sides(j, 0.8, (u) => k.turned(u, h * 0.4, 0.0, [[0, 0], [0.05, 0.02], [0, 0.06]], { col: '#ff5d98', seg: 6, surf: lit(0.9) }));
  lip(j, 0.04);
};
LOOKS.marble = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#6a4f9a';
  const vein: Col = (x, y, z) => tint(tint(col, '#ffffff', 0.16 * speck(x, y, z, 2)), '#ffffff', 0.4 * smooth(0.05, 0, abs(speck(x * 0.6, y, z * 0.6, 1.6) - 0.5)));
  if (p.round) {
    k.turned(0, 0, 0, [[w / 2, 0], [w / 2 - 0.08, 0.2], [w / 2 - 0.14, h - 0.3], [w / 2, h - 0.16], [w / 2, h - 0.02], [0, h]], { col: vein, seg: 30, surf: GLOSS });
    // A duck. Of course it is a duck. Stand on it.
    return ringLip(k, w / 2 - 0.02, h, 30);
  }
  k.box(0, 0, 0, w - 0.04, h - 0.05, d - 0.04, { col: vein, r: 0.02, div: 0.7, surf: GLOSS });
  if (h > 1.6) sides(j, 1.7, (u, len) => {
    k.box(u, 0.2, 0, len - 0.36, h - 0.6, 0.07, { col: worn('#a8324f', 0.2), r: 0.02, div: 0.8 });
    k.box(u, h * 0.5, 0.05, 0.26, 0.3, 0.06, { col: '#ffcf4a', r: 0.08, surf: GOLD });
    k.box(u + len / 2, 0, 0.02, 0.18, h - 0.1, 0.12, { col: '#ffcf4a', r: 0.03, div: 1, surf: GOLD });
  });
  if (h > 0.4) k.box(0, h - 0.16, 0, w + 0.03, 0.1, d + 0.03, { col: '#ffcf4a', r: 0.02, div: 1.2, surf: GOLD });
  if (min(w, d) > 1) lay(k, -w / 2, -d / 2, w, d, h, 1, 1, (i, n) => tint((i + n) % 2 ? '#f0e4f4' : tint(col, '#ffffff', 0.25), '#3a2a5a', 0.14 * rnd()), { flat: true, gap: 0.012, sink: 0, div: 1, surf: [0.14, 0.05, 0, 0] });
  lip(j, 0.06);
};
/** Round, steel, and as thick as it looks. */
LOOKS.vault = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w, h, d - 0.1, { col: '#6a6880', r: 0.02, surf: METAL });
  k.at([0, h * 0.5, d / 2 - 0.04], () => {
    k.at([0, 0, 0], () => k.turned(0, 0, 0, [[0.96, 0], [0.96, 0.1], [0.84, 0.16], [0.8, 0.12], [0, 0.12]], { col: (x, _y, z) => tint('#c7cff2', '#8f9ad8', 0.5 * speck(x, 0, z, 3)), seg: 40, surf: METAL }), { rx: PI / 2 });
    for (let i = 0; i < 12; i++) k.at([sin((i / 12) * 2 * PI) * 0.88, cos((i / 12) * 2 * PI) * 0.88, 0.1], () => k.at([0, 0, 0], () => k.turned(0, 0, 0, [[0.06, 0], [0.05, 0.05], [0, 0.06]], { col: '#ffcf4a', seg: 9, surf: GOLD }), { rx: PI / 2 }));
    for (let i = 0; i < 3; i++) k.at([0, 0, 0.2], () => k.box(0, -0.035, 0, 1.1, 0.07, 0.07, { col: '#ffcf4a', r: 0.03, surf: GOLD }), { rz: (i / 3) * PI });
  });
  lip(j, 0.05);
};
LOOKS.gold = (j: Job) => {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r, 0], [r * 0.94, h * 0.6], [r * 0.86, h - 0.05], [0, h - 0.02]], { col: mottle('#e0a93f', 0.3, '#8a5a1c'), seg: 34, surf: GOLD });
  for (let i = 0; i < 150; i++) {
    const [a, q] = [i * 2.4, r * Math.sqrt(rnd())];
    k.at([sin(a) * q, h * (q > r * 0.85 ? 0.7 : 1) - 0.04, cos(a) * q], () => k.turned(0, 0, 0, [[0.13, 0], [0.13, 0.03], [0, 0.03]], { col: tint('#ffcf4a', '#ffe9a0', rnd()), seg: 10, surf: GOLD }), { rx: (rnd() - 0.5) * 0.9, rz: (rnd() - 0.5) * 0.9 });
  }
  for (let i = 0; i < 7; i++) k.turned((rnd() - 0.5) * r * 1.3, h, (rnd() - 0.5) * r * 1.3, [[0, 0], [0.09, 0.04], [0, 0.14]], { col: pick(['#ff5d98', '#5fd0ff', '#6ff2cf']), seg: 6, surf: [0.05, 0.2, 0.2, 0] });
  ringLip(k, r * 0.86, h - 0.01, 34);
};
/** It is a very heavy bearing and it has never once been oiled. */
LOOKS.roulette = (j: Job) => {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r, 0], [r + 0.02, h * 0.5], [r, h - 0.02], [r - 0.05, h - 0.004]], { col: '#6a3020', seg: 60, surf: GLOSS });
  const n = 37;
  const ring = (r0: number, r1: number, y: number, seg: number, col: (i: number) => Col, surf: [number, number, number, number]) => {
    for (let i = 0; i < seg; i++) {
      const [a, b] = [(i / seg) * 2 * PI, ((i + 1) / seg) * 2 * PI];
      k.poly([[sin(a) * r1, y, cos(a) * r1], [sin(b) * r1, y, cos(b) * r1], [sin(b) * r0, y, cos(b) * r0], [sin(a) * r0, y, cos(a) * r0]], [0, 1, 0], { col: col(i), surf });
    }
  };
  const pocket = (i: number) => (i === 0 ? '#2f9a5a' : i % 2 ? '#c9304a' : '#1a1a2c');
  ring(r * 0.86, r, h, 74, () => '#7a3a26', [0.22, 0.05, 0, 0]);
  ring(r * 0.62, r * 0.86, h, n * 2, (i) => pocket(floor(i / 2)), [0.4, 0, 0.03, 0]);
  ring(r * 0.4, r * 0.62, h, n, (i) => tint(pocket(i), '#1a1030', 0.25), [0.4, 0, 0, 0]);
  ring(0, r * 0.4, h, 32, (i) => (floor(i / 4) % 2 ? '#8a4630' : '#a85a3a'), [0.2, 0.05, 0, 0]);
  for (let i = 0; i < n; i++) k.at([0, h, 0], () => { k.box(0, -0.004, r * 0.63, 0.03, 0.03, r * 0.46, { col: '#ffcf4a', r: 0, surf: GOLD }); k.at([0.0, 0.002, r * 0.76], () => k.box(((r * PI) / n) * 0.74, 0, 0, 0.12, 0.008, 0.2, { col: '#fff6ea', r: 0 })); }, { ry: (i / n) * 2 * PI });
  for (const q of [0.4, 0.62, 0.86]) ringLip(k, r * q, h - 0.004, 48);
  ringLip(k, r - 0.02, h, 60);
};
LOOKS.playfield = ({ k, p, w, d, h }: Job) => {
  const lane = w < 3;
  const base = p.paint ?? '#2a2f7a';
  k.box(0, -0.02, 0, w, h + 0.014, d, { col: (x, _y, z) => (lane ? tint(base, '#ff5d98', 0.3 * smooth(-d / 2, d / 2, z)) : tint(tint(base, '#5a2a8a', smooth(-d / 2, d / 2, z)), '#0f1034', 0.4 * smooth(0.6, 0.8, speck(x, 0, z, 1.4)))), r: 0, div: 0.4, surf: [0.08, 0.05, 0.06, 0] });
  const glow = (x: number, z: number, r: number, c: string, n = 10) => k.turned(x, h - 0.012, z, [[r, 0], [r, 0.01], [0, 0.014]], { col: c, seg: n, surf: lit(0.75) });
  if (lane) return void Array.from({ length: Math.round(d / 0.9) }, (_, i) => { for (const s of [-1, 1]) k.at([s * 0.16, h - 0.01, d / 2 - 0.6 - i * 0.9], () => k.box(0, 0, 0, 0.44, 0.014, 0.1, { col: '#ffd45c', r: 0, surf: lit(0.7) }), { ry: s * -0.8 }); });
  for (let i = 0; i < 22; i++) glow((rnd() - 0.5) * (w - 0.8), (rnd() - 0.5) * (d - 1.4), 0.09, pick(['#ff5d98', '#5fd0ff', '#ffd45c', '#6ff2cf']), 5);
  // It says LUCKY in lights, and an arrow points at the hole.
  for (let q = 0; q < 5; q++) for (const s of [-1, 1]) k.at([s * (0.3 + q * 0.34), h - 0.01, 3.2 - q * 0.5], () => k.box(0, 0, 0, 0.5, 0.014, 0.14, { col: ['#ff5d98', '#ff8a3c', '#ffd45c', '#6ff2cf', '#5fd0ff'][q]!, r: 0, surf: lit(0.7) }), { ry: s * 0.8 });
  for (let i = 0; i < 28; i++) glow(sin((i / 28) * 2 * PI) * 2.9, -1.6 + cos((i / 28) * 2 * PI) * 2.3, 0.07, i % 2 ? '#ffd45c' : '#ffffff', 6);
};
LOOKS.bumper = (j: Job) => {
  const { k, p, w, h } = j;
  const r = w / 2;
  const c = p.paint ?? '#ff5d98';
  k.turned(0, 0, 0, [[r * 1.08, 0], [r * 1.08, 0.07], [r * 0.7, 0.1], [r * 0.66, h * 0.6], [r * 0.95, h * 0.66], [r, h * 0.78], [r * 0.94, h - 0.03], [r * 0.8, h]], { col: (_x, y) => (y < 0.1 ? '#ffffff' : y < h * 0.6 ? c : '#ffffff'), seg: 30, surf: GLOSS });
  k.turned(0, h * 0.14, 0, [[r * 0.72, 0], [r * 0.72, h * 0.4]], { col: c, seg: 26, surf: lit(0.8) });
  discs(k, r * 0.8, h, 3, 20, (q, i) => (q === 2 ? '#ffffff' : q === 1 ? c : i % 4 < 2 ? '#ffd45c' : '#ffffff'), [0.3, 0, 0.3, 0]);
  ringLip(k, r * 0.94, h - 0.002, 28);
};
LOOKS.target = (j: Job) => {
  const { k, w, h } = j;
  k.box(0, 0, 0, w, h, 0.18, { col: '#ffffff', r: 0.05, surf: GLOSS });
  k.at([0, h * 0.5, 0.09], () => { for (const [r, c] of [[0.3, '#ff5d6e'], [0.2, '#ffffff'], [0.1, '#ff5d6e']] as const) k.at([0, 0, (0.3 - r) * 0.1], () => k.turned(0, 0, 0, [[r, 0], [r, 0.02], [0, 0.02]], { col: c, seg: 20, surf: lit(0.3) }), { rx: PI / 2 }); });
};

/** Six. */
const die = (): Kit => {
  const k = new Kit();
  const s = 1.5;
  k.box(0, 0.2, 0, s, s, s, { col: '#e8344e', r: 0.18, div: 0.3, surf: [0.12, 0.05, 0.06, 0] });
  const dots: Record<number, Array<[number, number]>> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const face = (n: number, o: { rx?: number; rz?: number }) => k.at([0, 0.2 + s / 2, 0], () => { for (const [x, z] of dots[n]!) k.turned(x * 0.4, s / 2 - 0.012, z * 0.4, [[0.15, 0], [0.13, 0.02], [0, 0.024]], { col: '#ffffff', seg: 14, surf: GLOSS }); }, o);
  face(6, {}); face(1, { rx: PI }); face(2, { rx: PI / 2 }); face(5, { rx: -PI / 2 }); face(3, { rz: PI / 2 }); face(4, { rz: -PI / 2 });
  return k;
};
const flipper = (): Kit => {
  const k = new Kit();
  k.box(0.7, 0, 0, 1.5, 0.36, 0.32, { col: '#ffffff', r: 0.12, div: 0.2, surf: GLOSS });
  k.box(0.7, 0.1, 0, 1.56, 0.14, 0.38, { col: '#ff5d6e', r: 0.06, div: 0.3, surf: GLOSS });
  k.turned(0, -0.28, 0, [[0.3, 0], [0.3, 0.7], [0.2, 0.76], [0, 0.78]], { col: '#ffd45c', seg: 20, surf: GLOSS });
  return k;
};
/** Stars on the outside, nothing on the inside, a bang in between. */
function cabinet(k: Kit, x: number, z: number, y: number, col: string): void {
  k.at([x, y, z - 0.34], () => {
    k.box(0, 0, -0.1, 1.3, 2.2, 0.5, { col: worn(col, 0.2), r: 0.04, div: 0.5, surf: GLOSS });
    k.box(0, 0.12, 0.14, 0.94, 1.8, 0.06, { col: (_x, yy) => tint('#0c0a1c', '#b06bff', 0.6 * smooth(y + 1.8, y, yy)), r: 0, surf: lit(0.3) });
    for (const s of [-1, 1]) k.at([s * 0.56, 0.06, 0.16], () => {
      k.box(s * 0.26, 0, 0.1, 0.56, 1.96, 0.06, { col: worn(col, 0.1), r: 0.02, surf: GLOSS });
      for (let i = 0; i < 3; i++) k.at([s * (0.16 + 0.2 * (i % 2)), 0.4 + i * 0.5, 0.14], () => k.at([0, 0, 0], () => { for (const a of [0, 1]) k.at([0, 0, 0], () => k.box(0, -0.09, 0, 0.05, 0.18, 0.012, { col: '#ffd45c', r: 0, surf: lit(0.4) }), { rz: a * PI / 2 }); }, { rz: 0.4 * i }));
    }, { ry: s * -0.5 });
    k.box(0, 2.16, -0.06, 1.5, 0.12, 0.66, { col: '#ffd45c', r: 0.03, surf: GOLD });
    for (let i = 0; i < 5; i++) k.turned(-0.56 + i * 0.28, 2.27, 0.16, [[0, 0], [0.05, 0.02], [0, 0.08]], { col: i % 2 ? '#ff5d98' : '#7ff0ff', seg: 7, surf: lit(1) });
  });
}

export function casino(): Part[] {
  reseed(7777);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(CASINO, W, D);

  /* ---------- the carpet, which is there to keep you awake ---------- */
  const g = kit('ground');
  const carpet: Col = (x, _y, z) => {
    const [u, v] = [((x + z) / 1.9 + 60) % 1, ((x - z) / 1.9 + 60) % 1];
    const m = hypot(u - 0.5, v - 0.5);
    const c = m < 0.16 ? '#ffcf4a' : m < 0.24 ? '#7a1f4a' : m < 0.34 ? '#e0703c' : (floor((x + z) / 1.9) + floor((x - z) / 1.9)) % 2 ? '#a82a4e' : '#8a2246';
    return tint(c, '#4a1030', 0.3 * speck(x, 0, z, 9));
  };
  const lounge: Col = (x, _y, z) => tint(sin(x * 1.7) + sin(z * 1.7 + x * 0.4) > 0.5 ? '#6a4fc0' : '#3f3a8a', '#ff7fb4', speck(x, 2, z, 5) > 0.8 ? 0.5 : 0);
  lay(g, 0, 0, W, D, 0, 1, 1, () => carpet, { flat: true, gap: 0, sink: 0, div: 0.17, surf: [0.98, 0, 0, 0], skip: (x, z, a, b) => shape.skip(x, z, a, b) || (x > 24 && z > 17) || (x > 24 && x < 32.4 && z < 7) || (x < 23.8 && z < 4.2) || (x > PIN.x0 && x < PIN.x1 && z > PIN.y0 && z < PIN.y1) || (x > 24.6 && x < 34.4 && z > 10 && z < 13) || hypot(x - WHEEL.x, z - WHEEL.y) < WHEEL.r - 0.8 });
  lay(g, 24, 17, 12, 13, 0, 1, 1, () => lounge, { flat: true, gap: 0, sink: 0, div: 0.34, surf: [0.98, 0, 0, 0], skip: shape.skip });
  lay(g, 24, 0, 8.4, 7, 0, 0.8, 0.8, () => mottle('#a8a6bc', 0.3, '#4a4864'), { flat: true, gap: 0.03, sink: 0, div: 0.8, surf: [0.4, 0.5, 0, 0], skip: shape.skip });

  /* ---------- outside, which the management denies ---------- */
  const e = kit('edge');
  facade(e, shape.sides, 9, '#7a2a5a');
  for (const s of shape.sides) for (let u = s.from + 0.2; u < s.to; u += 0.4) {
    // Bulbs, all the way round, all night.
    const at: V3 = s.face ? [s.at + 0.2, -0.24, u] : [u, -0.24, s.at + 0.2];
    e.turned(at[0], at[1], at[2], [[0, 0], [0.06, 0.03], [0, 0.1]], { col: floor(u / 0.4) % 2 ? '#ffd58a' : '#ff5fa8', seg: 5, surf: lit(1) });
  }

  /* ---------- the walls ---------- */
  const t = kit('town');
  const wall = (len: number, h: number, col: string, from = 0) => {
    t.box(len / 2 + from, 0, -0.14, len, h, 0.26, { col: worn(col, 0.2), r: 0, div: 1.6 });
    t.box(len / 2 + from, h, -0.1, len + 0.1, 0.16, 0.4, { col: '#ffcf4a', r: 0.04, div: 2, surf: GOLD });
    const n = Math.round(len / 2.2);
    for (let i = 0; i <= n; i++) {
      const x = from + (i * len) / n;
      t.box(x, 0, 0, 0.3, h, 0.16, { col: '#e0a93f', r: 0.05, div: 1.6, surf: GOLD });
      if (i < n) {
        t.box(x + len / n / 2, h * 0.5, 0, len / n - 0.7, h * 0.4, 0.05, { col: (_x, y) => tint('#a8324f', '#5a1a3a', smooth(h * 0.5, h * 0.9, y)), r: 0.03, div: 0.6 });
        t.turned(x + len / n / 2, h * 0.42, 0.1, [[0, 0], [0.14, 0.05], [0.1, 0.24], [0, 0.26]], { col: '#ffe3ae', seg: 10, surf: lit(0.85) });
      }
    }
  };
  wall(32.4, 5, '#6a2450');
  t.at([0, 0, 21.2], () => wall(21.2, 5, '#5a1f48'), { ry: PI / 2 });
  // The stage.
  t.at([5, 1.2, 0.2], () => {
    for (let i = 0; i < 30; i++) t.box(-4.5 + i * 0.31, 0, 0.04 + 0.05 * abs(sin(i * 1.7)), 0.32, 3, 0.1, { col: (_x, y) => tint(i % 2 ? '#8f1f5a' : '#b32a6c', '#2a0d28', smooth(3, 1.2, y) * 0.6), r: 0.045, div: 0.6 });
    truss(t, [-4.7, 0, 0.3], [-4.7, 3.2, 0.3]);
    truss(t, [4.6, 0, 0.3], [4.6, 3.2, 0.3]);
    truss(t, [-4.7, 3.2, 0.3], [4.6, 3.2, 0.3]);
    t.neon('TONIGHT', -t.width('TONIGHT', 0.6) / 2, 2.1, 0.24, 0.6, '#ffd45c', 0.05);
    for (let i = 0; i < 9; i++) t.turned(-4 + i, 2.98, 0.4, [[0, 0], [0.14, 0.02], [0.1, 0.14], [0, 0.16]], { col: ['#ff5fa8', '#4fc3ff', '#ffd45c', '#5ff2c0'][i % 4]!, seg: 10, surf: lit(1) });
  });
  t.neon('ALL IN', 27.6 - t.width('ALL IN', 1) / 2, 3.6, 0.12, 1, '#ff5fa8', 0.08);
  t.neon('THE HOUSE', 16.8 - t.width('THE HOUSE', 0.42) / 2, HOUSE + 0.12, 0.1, 0.42, '#6ff2cf', 0.04);
  t.at([0, 0, 12.6], () => { t.box(0, 1.5, 0.05, 6, 1.2, 0.1, { col: '#1f0c28', r: 0.05 }); t.neon('NO EXIT', -t.width('NO EXIT', 0.7) / 2, 1.75, 0.13, 0.7, '#ff5d6e', 0.055); }, { ry: PI / 2 });

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  const own = (p: (typeof CASINO)[number]) => (p.look === 'panel' ? velvet : p.look === 'pillar' && p.round ? spindle : undefined);
  floors(f, CASINO, own);
  MAGIC.forEach(([x, z, y], i) => cabinet(f, x, z, y, ['#5a3fc0', '#c93a6a', '#2f8a9a'][i]!));
  // The machine's own head. The score is somebody else's.
  f.at([(PIN.x0 + PIN.x1) / 2, 0.8, PIN.y0 - 0.16], () => {
    f.box(0, 0, 0, 7.4, 1.5, 0.36, { col: '#2a1450', r: 0.08, div: 0.8, surf: GLOSS });
    f.box(0, 0.1, 0.1, 7, 1.3, 0.2, { col: (x, y) => tint('#5a2aa0', '#ff5d98', smooth(0.9, 2, y) + 0.1 * sin(x * 3)), r: 0.04, div: 0.4, surf: lit(0.22) });
    f.neon('LUCKY DUCK', -f.width('LUCKY DUCK', 0.62) / 2, 0.42, 0.24, 0.62, '#ffd45c', 0.05);
    for (let i = 0; i < 20; i++) for (const y of [0.05, 1.42]) f.turned(-3.6 + i * 0.38, y, 0.2, [[0, 0], [0.05, 0.02], [0, 0.07]], { col: i % 2 ? '#ff5fa8' : '#7ff0ff', seg: 6, surf: lit(1) });
  });
  // What puts you back in play.
  f.at([LANE + 0.25, 0, PIN.y1 - 0.3], () => { f.box(0, 0.05, 0, 0.9, 0.5, 0.2, { col: '#c7cff2', r: 0.05, surf: METAL }); for (let i = 0; i < 5; i++) f.at([0, 0.3, -0.16 - i * 0.12], () => f.turned(0, 0, 0, [[0.22, 0], [0.22, 0.05], [0.16, 0.05]], { col: '#ffcf4a', seg: 14, surf: GOLD }), { rx: PI / 2 }); });
  // The hole at the bottom. There is always a hole at the bottom.
  f.turned(17, 0.05, 28.95, [[1.1, 0], [1.05, 0.03], [0.96, 0.012], [0, 0.006]], { col: (x, _y, z) => (hypot(x - 17, z - 28.95) > 0.95 ? '#ffcf4a' : '#0a0618'), seg: 30 });
  void BUMPS;
  // A duck, on the fountain, spitting.
  f.at([28.2, 1.14, 21.6], () => {
    f.turned(0, -0.02, 0, [[0.62, 0], [0.62, 0.03], [0, 0.04]], { col: '#ffd45c', seg: 22, surf: GOLD });
  });
  for (let i = 0; i < 12; i++) f.turned(26.4 + i * 0.44, 0.99, 15.9 + 0.3 * (i % 2), [[0.06, 0], [0.07, 0.02], [0.065, 0.18], [0.02, 0.24], [0.02, 0.32], [0, 0.325]], { col: pick(['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#b06bff']), seg: 7, surf: [0.15, 0, 0.18, 0] });
  f.at([29, 1.9, 15.4], () => { for (const x of [-2.6, 2.6]) f.box(x, -1.9, 0, 0.1, 2.6, 0.1, { col: '#e0a93f', r: 0.02, surf: GOLD }); f.box(0, 0, 0, 5.4, 0.74, 0.12, { col: '#1f0c28', r: 0.05 }); f.neon('MORE JUICE', -f.width('MORE JUICE', 0.42) / 2, 0.16, 0.09, 0.42, '#6ff2cf', 0.036); });
  // Velvet rope, for keeping people out of nothing in particular.
  for (const [a, b] of [[[10.4, 14.4], [10.4, 17]], [[24.4, 14.8], [24.4, 17]]] as const) {
    for (const [x, z] of [a, b]) f.turned(x, 0, z, [[0.2, 0], [0.18, 0.05], [0.04, 0.09], [0.035, 0.82], [0.08, 0.88], [0, 0.98]], { col: '#ffcf4a', seg: 12, surf: GOLD });
    f.tube(Array.from({ length: 9 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 8, 0.8 - 0.34 * sin((i / 8) * PI), a[1] + ((b[1] - a[1]) * i) / 8] as V3), 0.05, { col: '#c9304a', seg: 8, surf: [0.95, 0, 0, 0] });
  }
  for (const r of CASINO_GIGS.rides!) {
    const swing = r.look === 'trapeze';
    if (!swing) t.tube(Array.from({ length: 14 }, (_, i) => { const p = rideAt(r, false, i / 13); return [p.x, p.z + 1.55, p.y] as V3; }), 0.022, { col: '#ffe9ae', seg: 4, surf: METAL });
    for (const [x, z, y] of [r.a, r.b]) t.box(x, max(0, y - 0.6), z, 0.1, min(2.4, y + 1.6), 0.1, { col: '#e0a93f', r: 0.015, surf: GOLD });
  }
  Object.assign(parts, movers(CASINO, own), { prop_lever: lever(), prop_bell: desk(), prop_chandelier: chandelier(), prop_lamp: candles(), prop_tree: jungleTree(), prop_boulder: die(), prop_spin_flipper: flipper() });
  void VIP;

  const far = kit('far');
  skyline(far, W, D, 9);
  return finish('casino', parts, ['prop_boulder', 'prop_spin_flipper', ...CASINO.flatMap((p, i) => (p.turns ? [`slab_${i}`] : []))]);
}
/** Buttoned, padded, and hiding a door that is not there. */
function velvet(j: Job): void {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.02, h - 0.05, d - 0.04, { col: worn('#a8324f', 0.3), r: 0.02, div: 0.8, surf: [0.95, 0, 0, 0] });
  sides(j, 0.7, (u) => k.turned(u, h * 0.5, 0, [[0, 0], [0.05, 0.02], [0, 0.05]], { col: '#ffcf4a', seg: 6, surf: GOLD }));
  k.box(0, h - 0.1, 0, w + 0.03, 0.09, d + 0.03, { col: '#ffcf4a', r: 0.02, surf: GOLD });
  lip(j, 0.05);
}
/** The middle of the wheel. The ball is up there somewhere. */
function spindle(j: Job): void {
  const { k, h } = j;
  k.turned(0, 0, 0, [[0.5, 0], [0.5, 0.1], [0.24, 0.2], [0.2, h * 0.5], [0.4, h * 0.7], [0.5, h - 0.05], [0.44, h]], { col: '#ffcf4a', seg: 26, surf: GOLD });
  for (let i = 0; i < 4; i++) k.at([0, h * 0.62, 0], () => { k.box(0.5, 0, 0, 0.6, 0.09, 0.09, { col: '#ffcf4a', r: 0.03, surf: GOLD }); k.turned(0.82, -0.02, 0, [[0, 0], [0.1, 0.05], [0, 0.15]], { col: '#ffe9a0', seg: 10, surf: GOLD }); }, { ry: (i / 4) * 2 * PI });
  k.turned(0, h - 0.01, 0, [[0.44, 0], [0, 0.01]], { col: '#c9304a', seg: 24 });
  ringLip(k, 0.46, h, 24);
}
