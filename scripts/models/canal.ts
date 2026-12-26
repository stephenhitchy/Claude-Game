import { PLANS } from '../../src/client/plan.ts';
import { CANAL, CANAL_WATER } from '../../src/shared/sim/chaos/canal.ts';
import { brick, pick, pipe, reseed, rnd, win } from './city.ts';
import { floors, type Job, lip, LOOKS, lay, mottle, movers, worn } from './floors.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { bulbs, house, rail, tower } from './town.ts';

/** Two quays, and everything along them that is not for standing on. */
const W = 28, D = 24, QUAY = 1.2;
const { y0: N, y1: S, top: WET } = CANAL_WATER;

/** Where the bargee sits, being right. */
function wheelhouse(j: Job): void {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w, h - 0.06, d, { col: worn('#ffb13b', 0.25), r: 0.05, div: 0.4, surf: GLOSS });
  k.box(0, 0, 0, w + 0.04, 0.16, d + 0.04, { col: '#b8323c', r: 0.03, surf: GLOSS });
  for (const [ry, len, at] of [[0, w, [0, 0, d / 2]], [PI / 2, d, [w / 2, 0, 0]]] as const) k.at(at as unknown as V3, () => {
    for (const s of len > 2 ? [-0.68, 0, 0.68] : [-0.32, 0.32]) win(k, s, 0.3, 0.42, 0.36, { frame: '#fff6ea', on: true, life: 0, cols: 1, rows: 1 });
  }, { ry });
  lay(k, -w / 2, -d / 2, w, d, h, 0.55, d, (i) => mottle(i % 2 ? '#e8963a' : '#d98527', 0.15), { r: 0.012, gap: 0.016, thick: 0.05, sink: 0 });
  lip(j, 0.07);
}
function barge(j: Job): void {
  const { k, w, d, h } = j;
  LOOKS.hull!(j);
  k.at([0.4, h * 0.42, d / 2 + 0.005], () => k.neon('GLADYS', 0.35, 0, 0, 0.2, '#ffffff', 0.016, 0.1));
  // Rope, coiled by somebody who takes it seriously.
  for (let i = 0; i < 4; i++) k.tube(Array.from({ length: 15 }, (_, q) => [w / 2 - 0.6 + sin((q / 14) * 2 * PI) * (0.1 + i * 0.05), h + 0.02, -0.45 + cos((q / 14) * 2 * PI) * (0.1 + i * 0.05)] as V3), 0.026, { col: '#d9c7a0', seg: 5 });
  for (const s of [-1, 1]) k.turned(w / 2 - 0.22, h - 0.01, s * (d / 2 - 0.25), [[0.07, 0], [0.05, 0.03], [0, 0.035]], { col: '#c7cff2', seg: 8, surf: METAL });
}
/** A gable: the top of a front, going up in steps, with a beam to haul pianos with. */
function gable(k: Kit, u: number, y: number, w: number, col: string, trim: string, hoist = true): void {
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const ww = w * (1 - i / (steps + 0.6));
    k.box(u, y + i * 0.34, -0.14, ww, 0.36, 0.34, { col: brick(col), r: 0.02, div: 0.4 });
    for (const s of [-1, 1]) k.box(u + s * (ww / 2 - w / (steps + 0.6) / 4), y + (i + 1) * 0.34, -0.14, w / (steps + 0.6) / 2 + 0.06, 0.07, 0.42, { col: trim, r: 0.015 });
  }
  k.box(u, y + steps * 0.34 + 0.05, -0.14, w * 0.16, 0.12, 0.44, { col: trim, r: 0.03 });
  win(k, u, y + 0.42, 0.5, 0.56, { frame: trim, on: true, life: 0 });
  if (!hoist) return;
  k.box(u, y + 1.26, 0.35, 0.12, 0.14, 0.9, { col: '#5a4650', r: 0.02 });
  k.tube([[u, y + 1.26, 0.68], [u, y + 0.2, 0.68]], 0.014, { col: '#d9c7a0', seg: 4 });
  k.turned(u, y + 0.08, 0.68, [[0, 0], [0.06, 0.03], [0.05, 0.12], [0, 0.14]], { col: '#59628f', seg: 8, surf: METAL });
}
/** Big doors, one over another, for things nobody has unloaded since. */
function loading(k: Kit, u: number, y: number, col: string): void {
  k.box(u, y - 0.03, 0.02, 1.3, 1.36, 0.08, { col: '#efe6f6', r: 0.02 });
  for (const s of [-1, 1]) {
    k.box(u + s * 0.3, y, 0.05, 0.58, 1.26, 0.06, { col: worn(col, 0.2), r: 0.015 });
    for (const q of [0.12, 1.02]) k.box(u + s * 0.3, y + q, 0.085, 0.5, 0.09, 0.02, { col: tint(col, '#ffffff', 0.2), r: 0 });
    k.at([u + s * 0.3, y + 0.6, 0.085], () => k.box(0, -0.4, 0, 0.08, 0.8, 0.018, { col: tint(col, '#ffffff', 0.2), r: 0 }), { rz: s * 0.5 });
  }
  k.box(u, y - 0.1, 0.12, 1.36, 0.07, 0.26, { col: '#8a5a38', r: 0.015 });
}

export function canal(): Part[] {
  reseed(8118);
  const plan = PLANS.canal!;
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- underneath ---------- */
  const g = kit('ground');
  g.box(W / 2 - 1, -0.3, D / 2, W + 2, 0.29, D, { col: '#152c52', r: 0, div: 1.5 });
  const on = QUAY + 0.004;
  // The garden: grass, a path through it, and beds. People have opinions about the beds.
  const lawn: Col = (x, _y, z) => tint(tint('#2d6b58', '#4b9a63', 0.55 * speck(x, 0, z, 6) + 0.45 * speck(x, 1, z, 20)), '#1f4a52', floor((x + z) / 0.8) % 2 ? 0.16 : 0);
  for (const [x, z, w, d] of [[4.4, 21.6, 7.6, 3.9], [1.7, 18.2, 2.2, 2.4]] as const) {
    g.box(x, on - 0.04, z, w, 0.052, d, { col: lawn, r: 0.02, div: 0.24, surf: [0.92, 0, 0, 0] });
    for (const s of [-1, 1]) {
      g.box(x, on - 0.04, z + s * (d / 2), w + 0.12, 0.062, 0.09, { col: '#c2b8cc', r: 0.015, div: 0.6 });
      g.box(x + s * (w / 2), on - 0.04, z, 0.09, 0.062, d, { col: '#c2b8cc', r: 0.015, div: 0.6 });
    }
  }
  for (let i = 0; i < 7; i++) {
    const [x, z] = [1.2 + i * 1.05 + 0.2 * sin(i * 3), 21.1 + 0.5 * sin(i * 1.3)];
    g.poly(Array.from({ length: 8 }, (_, q) => {
      const a = (q / 8) * 2 * PI + i;
      const r = 0.3 * (0.84 + 0.2 * speck(x, q, z, 3));
      return [x + sin(a) * r, on + 0.017, z + cos(a) * r] as V3;
    }), [0, 1, 0], { col: tint('#b9aec6', '#8f8db4', rnd()), surf: [0.8, 0, 0, 0] });
  }
  for (const [x, z, c] of [[3.6, 23.1, '#ff9ec2'], [5.4, 22.6, '#ffc857'], [1.1, 19.2, '#b99bff'], [6.6, 19.95, '#ff7a6a']] as const) for (let i = 0; i < 12; i++) {
    const [a, r] = [i * 2.4, 0.1 * Math.sqrt(i) + 0.04];
    g.turned(x + sin(a) * r * 1.2, on, z + cos(a) * r, [[0, 0], [0.06, 0.03], [0.045, 0.08], [0, 0.095]], { col: i % 4 === 3 ? '#3f9a6a' : tint(c, '#ffffff', 0.25 * rnd()), seg: 6, surf: [0.7, 0, 0.1, 0] });
  }
  // Bays, for the two cars, and an arrow into the water that everybody has complained about.
  const mark = (x: number, z: number, w: number, d: number, col = '#e8ecff', ry = 0) => g.at([x, on, z], () => g.box(0, -0.012, 0, w, 0.016, d, { col: mottle(col, 0.45), r: 0, div: 0.2 }), { ry });
  for (const x of [9.4, 12.7, 16.2]) mark(x, 20.6, 0.09, 2.6);
  mark(12.8, 21.95, 6.9, 0.09);
  mark(19.2, 18.2, 0.13, 1.1, '#ffcb45');
  for (const s of [-1, 1]) mark(19.2 + s * 0.16, 17.78, 0.13, 0.5, '#ffcb45', s * 0.7);
  // Hopscotch. It goes up to six and then somebody was called in for tea.
  for (const [i, [x, z]] of ([[0, 0], [0, 0.55], [-0.28, 1.1], [0.28, 1.1], [0, 1.65], [0, 2.2]] as const).entries()) for (const [a, b, w, d] of [[0, 0.25, 0.5, 0.03], [0, -0.25, 0.5, 0.03], [0.25, 0, 0.03, 0.5], [-0.25, 0, 0.03, 0.5]] as const) mark(15 + x + a, 5.4 + z * 0.92 + b * 0.9, w, d * 0.92, i % 2 ? '#ff9ec2' : '#8fe8ff');
  for (const p of CANAL) if (p.kind === 'tree') g.turned(p.x, on - 0.01, p.y, [[0.6, 0], [0.6, 0.03], [0.5, 0.032], [0, 0.032]], { col: (x, _y, z) => (hypot(x - p.x, z - p.y) > 0.52 ? '#d9cfe0' : '#4a3040'), seg: 22 });
  for (const [x, z] of [[4.4, 5.2], [16, 8.6], [25, 7.2], [6, 16.6], [21, 18.4]] as const) {
    g.box(x, on - 0.012, z, 0.62, 0.015, 0.34, { col: '#20264f', r: 0 });
    for (let i = -3; i <= 3; i++) g.box(x + i * 0.085, on, z, 0.035, 0.01, 0.3, { col: '#7f88b8', r: 0, surf: METAL });
  }

  /* ---------- the houses ---------- */
  const t = kit('town');
  const trims = ['#ffd9b8', '#cfe0ff', '#ffe3ae', '#cfeee6', '#d9d2ff', '#d9d2ff', '#ffd0dc'];
  plan.backdrops.forEach((b, i) => {
    const left = b.x < 0 && b.y >= 0;
    const bays = Math.max(2, Math.round((left ? b.d : b.w) / 1.3));
    const step = (left ? b.d : b.w) / bays;
    house(t, {
      x: b.x, z: b.y, w: b.w, d: b.d, h: b.h, col: b.color, trim: trims[i]!, storeys: b.rows, base: QUAY, left, brick: i === 0 || i === 2 || i === 6, shutters: i === 1 ? '#ffc857' : i === 3 ? '#ff7a6a' : undefined, balconies: i === 3,
      gaps: i === 0 ? [[1, 1], [2, 1]] : i === 1 ? [[0, 1], [0, 3]] : i === 2 ? [[0, 1], [0, 3], [1, 1]] : i === 3 ? [[0, 5]] : i === 5 ? [[0, -1], [1, 0], [1, 1], [1, 2], [1, 4], [1, 5]] : i === 6 ? [[0, 1], [0, 4]] : [],
      on: ([['chimney'], ['chimney', 'aerial'], ['vents'], ['washing', 'chimney'], ['tank'], ['skylight', 'vents', 'chimney'], ['aerial', 'washing']] as const)[i]!.slice() as never,
    }, () => {
      const [len, rise] = [left ? b.d : b.w, (b.h - QUAY - 0.25) / b.rows];
      const door = (u: number, col: string) => {
        t.box(u, QUAY, 0.03, 0.98, 1.36, 0.08, { col: trims[i]!, r: 0.03 });
        t.box(u, QUAY + 0.02, 0.06, 0.8, 1.24, 0.06, { col: worn(col, 0.2), r: 0.02 });
        t.box(u, QUAY + 0.8, 0.092, 0.44, 0.3, 0.012, { col: '#ffd58a', r: 0, surf: lit(0.5) });
        t.box(u, QUAY, 0.16, 1.1, 0.09, 0.3, { col: '#c2b8cc', r: 0.02 });
        t.turned(u + 0.62, QUAY + 1.18, 0.14, [[0, 0], [0.07, 0.03], [0.08, 0.12], [0, 0.2]], { col: '#ffe3ae', seg: 8, surf: lit(0.9) });
      };
      const shop = (u: number, w: number, a: string, sign: string, glow: string) => {
        t.box(u, QUAY + 0.36, 0.03, w, 0.94, 0.1, { col: '#efe6f6', r: 0.03 });
        t.box(u, QUAY + 0.44, 0.06, w - 0.16, 0.78, 0.05, { col: (_x, y) => tint('#ff9a5c', '#ffe9b8', smooth(QUAY + 0.4, QUAY + 1.1, y)), r: 0, surf: lit(0.4), div: 0.4 });
        for (let q = 0; q < 6; q++) t.turned(u - w / 2 + 0.24 + (q * (w - 0.48)) / 5, QUAY + 0.44, 0.09, [[0, 0], [0.09, 0.02], [0.1, 0.14], [0.05, 0.22], [0, 0.26]], { col: pick(['#ff5d8f', '#6ff2cf', '#5fb8ff', '#ffc857', '#b06bff']), seg: 8 });
        // Short awnings: these are for looking at.
        const n = Math.round(w / 0.24);
        for (let q = 0; q < n; q++) t.at([u - w / 2 + ((q + 0.5) * w) / n, QUAY + 1.62, 0.04], () => t.box(0, 0, 0.17, w / n - 0.004, 0.03, 0.38, { col: q % 2 ? '#fff6ea' : a, r: 0.008 }), { rx: 0.62 });
        t.neon(sign, u - t.width(sign, 0.24) / 2, QUAY + 1.66, 0.1, 0.24, glow, 0.02);
      };
      if (i === 0) {
        for (const n of [1, 2]) loading(t, 1.5 * step, QUAY + 0.08 + n * rise + 0.1, '#2f8f8a');
        gable(t, len / 2, b.h + 0.24, len - 0.5, b.color, trims[i]!);
      } else if (i === 1) {
        door(1.5 * step, '#d8456f');
        shop(3.5 * step, 1.9, '#5fb8ff', 'BAIT', '#7ff0ff');
      } else if (i === 2) {
        door(1.5 * step, '#4f63b8');
        shop(3.42 * step, 1.7, '#ff7a6a', 'BUNS', '#ffd23f');
      } else if (i === 3) door(5.5 * step, '#2f8f6a');
      else if (i === 6) {
        door(1.5 * step, '#ffb13b');
        door(4.5 * step, '#5fb8ff');
        gable(t, len / 2, b.h + 0.24, len * 0.6, b.color, trims[i]!, false);
      } else if (i === 5) {
        // Old lettering, painted by somebody on a rope in 1931.
        t.neon('ROPE', 1.1, 3.4, 0.014, 0.8, '#e8d9f6', 0.05, 0.02);
        t.neon('SALT', 5.3, 3.4, 0.014, 0.8, '#e8d9f6', 0.05, 0.02);
        for (const u of [1.6, 3.9, 6.2]) {
          t.box(u, QUAY + 0.02, 0.03, 1.5, 1.4, 0.08, { col: '#4a3f70', r: 0.03 });
          for (let q = 0; q < 5; q++) t.box(u - 0.58 + q * 0.29, QUAY + 0.04, 0.06, 0.26, 1.3, 0.05, { col: worn(q % 2 ? '#3f7f8a' : '#4a909a', 0.3), r: 0.012 });
        }
      }
    });
  });
  // The sign, on legs.
  const { sign, arch, pipe: out, fall } = plan;
  if (sign) {
    for (let i = 0; i <= 5; i++) t.box(sign.x + (i * sign.w) / 5, sign.z - 0.35, sign.y - 0.1, 0.06, sign.h + 0.5, 0.06, { col: '#3a3f78', r: 0.01, surf: METAL });
    for (const q of [0, sign.h]) t.box(sign.x + sign.w / 2, sign.z + q, sign.y - 0.1, sign.w + 0.3, 0.05, 0.05, { col: '#4a5090', r: 0, surf: METAL });
    const sq = sign.w / t.width(sign.text, sign.h);
    t.neon(sign.text, sign.x, sign.z, sign.y - 0.02, sign.h, '#1b5a5e', 0.1, 0.1, sq);
    t.neon(sign.text, sign.x, sign.z, sign.y + 0.05, sign.h, sign.color, 0.06, 0.95, sq);
  }
  // The tunnel the water comes out of: a wall with a bite out of it, and stones round the bite.
  if (arch) {
    const { y0, y1, h } = arch;
    const [mid, half, low] = [(y0 + y1) / 2, (y1 - y0) / 2, 1.0];
    const under = (z: number) => low + (h - low) * Math.sqrt(Math.max(0, 1 - ((z - mid) / half) ** 2));
    const top = h + 1.45;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const z = y0 + ((i + 0.5) * (y1 - y0)) / n;
      const lo = under(z);
      t.box(-0.3, lo, z, 0.6, top - lo, (y1 - y0) / n + 0.002, { col: brick('#6a5a9a'), r: 0, div: 0.34 });
    }
    t.box(-2.2, top - 0.1, mid, 3.6, 0.1, y1 - y0, { col: '#3f3868', r: 0, div: 1 });
    for (let i = 0; i < 17; i++) {
      const a = PI * ((i + 0.5) / 17);
      t.at([0.05, low + (h - low + 0.1) * sin(a), mid - (half + 0.02) * cos(a)], () => t.box(0, -0.2, 0, 0.18, i === 8 ? 0.62 : 0.46, 0.66 - 0.16 * sin(a), { col: mottle(i % 2 ? '#c9bbdc' : '#b3a4cc', 0.25), r: 0.035, div: 0.3 }), { rx: Math.atan2(cos(a) * (h - low), half * sin(a)) * -1 });
    }
    t.box(-2.4, 0, mid, 0.1, h, y1 - y0, { col: '#0a0e2a', r: 0 });
    t.box(-1.2, 0.0, mid, 2.4, 0.06, y1 - y0, { col: '#0d2547', r: 0 });
    t.box(0.02, top, mid, 0.62, 0.12, y1 - y0 + 0.1, { col: '#c9bbdc', r: 0.03, div: 0.8 });
    for (let i = 0; i < 12; i++) t.box(0.18, top - 0.32, y0 + 0.4 + i * 0.56, 0.1, 0.18, 0.3, { col: '#b3a4cc', r: 0.02 });
    // A lamp each side, and a gauge that has been wrong since the flood.
    for (const z of [y0 + 0.5, y1 - 0.5]) t.turned(0.24, 2.7, z, [[0, 0], [0.1, 0.04], [0.12, 0.2], [0, 0.32]], { col: '#ffe3ae', seg: 10, surf: lit(0.95) });
    bulbs(t, [0.2, top + 0.1, y0 + 0.2], [0.2, top + 0.1, y1 - 0.2], 14, 0.45);
  }
  if (out) t.at([0, out.z, out.y], () => {
    const f = { col: (x: number, y: number, z: number) => tint('#6fbf9a', '#7a4a34', 0.6 * smooth(0.6, 0.9, speck(x, y, z, 3))), seg: 22, surf: METAL };
    t.turned(0, -0.2, 0, [[0.62, 0], [0.62, 0.66], [0.76, 0.68], [0.76, 0.86], [0.6, 0.86], [0.54, 0.8], [0.54, 0.3], [0, 0.3]], f);
    for (let i = 0; i < 8; i++) t.turned(sin((i / 8) * 2 * PI) * 0.69, 0.65, cos((i / 8) * 2 * PI) * 0.69, [[0, 0], [0.045, 0.012], [0.04, 0.05], [0, 0.06]], { col: '#dfe5ff', seg: 6, surf: METAL });
    t.turned(0, 0.12, 0, [[0.53, 0], [0, 0.002]], { col: '#0a0e2a', seg: 20 });
  }, { rz: -PI / 2 });
  // A stain, where it has been coming out for some time.
  if (out) for (const [z, w, l] of [[0, 0.5, 1.0], [-0.24, 0.2, 0.7], [0.27, 0.16, 0.8]] as const) t.box(0.012, out.z - 0.7 - l * 0.5, out.y + z, 0.014, l * 0.8, w, { col: tint('#6a5a9a', '#2f5a4a', 0.7), r: 0 });
  for (const [a, b] of [[6.4, 9.8], [9.8, 13], [13.4, 16.2], [16.2, 19]] as const) bulbs(t, [a, 3.5, 0.24], [b, 3.5, 0.24], Math.round((b - a) * 3), 0.36);

  /* ---------- hanging off the edge ---------- */
  // Everything on the wall of the far quay, which is the one that faces you.
  const wet = kit('edge');
  for (const x of [2.6, 11, 17.2, 24.4]) {
    // Ladders.
    for (const s of [-0.18, 0.18]) wet.tube([[x + s, 0.1, N + 0.07], [x + s, QUAY - 0.06, N + 0.07]], 0.025, { col: '#8d97c8', surf: METAL, seg: 5 });
    for (let y = 0.2; y < QUAY - 0.1; y += 0.2) wet.box(x, y, N + 0.07, 0.36, 0.03, 0.04, { col: '#8d97c8', r: 0, surf: METAL });
  }
  for (const x of [1.4, 4, 9.8, 16.6, 19.4, 21.2, 23, 26]) wet.tube(Array.from({ length: 15 }, (_, i) => [x + 0.2 * sin((i / 14) * 2 * PI), 0.86 + 0.2 * cos((i / 14) * 2 * PI), N + 0.07] as V3), 0.072, { col: (_x, y) => tint('#161a36', '#2b3a40', smooth(0.9, 0.7, y)), seg: 7 });
  for (const x of [6.4, 18.4, 25.4]) wet.tube(Array.from({ length: 13 }, (_, i) => [x + 0.11 * sin((i / 12) * 2 * PI), 0.96 + 0.11 * cos((i / 12) * 2 * PI), N + 0.05] as V3), 0.02, { col: '#c7cff2', seg: 5, surf: METAL });
  // And the outside, all the way down to whatever that is.
  const deep = 2.6;
  const wall: Col = (x, y, z) => tint(y < -deep + 0.7 ? tint('#33524c', '#1d2c3a', speck(x, y, z, 2)) : (brick('#7d5148') as (...a: number[]) => V3)(x, y, z, 0, 0, 0), '#101430', 0.5 * smooth(-0.4, -deep, y));
  const outside = (x: number, z: number, w: number, d: number, top: number) => wet.box(x, -deep - 0.3, z, w, deep + 0.3 + top, d, { col: wall, r: 0, div: 0.42 });
  outside((W - 4) / 2, D + 0.02, W + 4, 0.12, 0.02);
  outside(W + 0.02, N / 2, 0.12, N, 0.02);
  outside(W + 0.02, (S + D) / 2, 0.12, D - S, 0.02);
  for (let i = 0; i < 260; i++) {
    const side = rnd();
    const y = -deep + 0.75 + floor(rnd() * 13) * 0.17;
    const col = tint('#7d5148', pick(['#c98a70', '#4a2c34', '#a8604a']), 0.45);
    if (side < 0.56) wet.box(-3.4 + rnd() * (W + 3), y, D + 0.085, 0.44, 0.14, 0.03, { col, r: 0 });
    else {
      const z = rnd() * (D - 1) + 0.5;
      if (z < N - 0.4 || z > S + 0.4) wet.box(W + 0.085, y, z, 0.03, 0.14, 0.44, { col, r: 0 });
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -1.4 + i * 4.8;
    wet.box(x, -deep - 0.3, D + 0.16, 0.6, deep + 0.1, 0.34, { col: wall, r: 0.03, div: 0.45 });
    wet.box(x, -0.22, D + 0.18, 0.7, 0.12, 0.42, { col: '#c2b8cc', r: 0.03 });
    if (i < 6) {
      wet.box(x + 2.4, -1.5, D + 0.1, 0.84, 0.84, 0.04, { col: '#4a2c34', r: 0 });
      if (i % 2) win(wet, x + 2.4, -1.42, 0.6, 0.6, { on: true, life: 0 });
      else for (let q = -2; q <= 2; q++) wet.box(x + 2.4 + q * 0.15, -1.48, D + 0.13, 0.04, 0.8, 0.03, { col: '#8d97c8', r: 0, surf: METAL });
    }
  }
  for (const z of [1.2, 4.6, 8, 18.2, 21.6]) {
    wet.box(W + 0.16, -deep - 0.3, z, 0.34, deep + 0.1, 0.6, { col: wall, r: 0.03, div: 0.45 });
    wet.box(W + 0.18, -0.22, z, 0.42, 0.12, 0.7, { col: '#c2b8cc', r: 0.03 });
  }
  for (const [x, z, w, d] of [[(W - 4) / 2, D + 0.06, W + 4.1, 0.24], [W + 0.06, N / 2, 0.24, N], [W + 0.06, (S + D) / 2, 0.24, D - S]] as const) wet.box(x, -0.06, z, w, 0.1, d, { col: '#c2b8cc', r: 0.03, div: 0.8 });
  rail(wet, 0.05, D - 0.05, W - 0.05, D - 0.05, QUAY);
  rail(wet, W - 0.05, 0.1, W - 0.05, N - 0.1, QUAY);
  rail(wet, W - 0.05, S + 0.1, W - 0.05, D - 0.05, QUAY);
  if (fall) {
    // Over it goes, and white where it lands.
    const drop = (u: number): V3 => [W + 0.05 + 0.75 * u ** 0.6, WET - (WET + deep) * u ** 1.7, 0];
    const col: Col = (_x, y, z) => tint(tint('#3f97d4', '#dff4ff', smooth(0.45, 0.8, speck(0, y * 0.16, z, 4.2)) * 0.85), '#ffffff', smooth(-deep + 1.1, -deep, y) * 0.7);
    for (let i = 0; i < 12; i++) for (let q = 0; q < 34; q++) {
      const [a, b] = [drop(i / 12), drop((i + 1) / 12)];
      const [z0, z1] = [fall.y0 + (q * (fall.y1 - fall.y0)) / 34, fall.y0 + ((q + 1) * (fall.y1 - fall.y0)) / 34];
      wet.poly([[b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], [a[0], a[1], z1]], [0.86, 0.5, 0], { col, surf: [0.12, 0.05, 0.14, 0] });
    }
    for (let i = 0; i < 30; i++) {
      const z = fall.y0 + 0.2 + rnd() * (fall.y1 - fall.y0 - 0.4);
      const r = 0.2 + rnd() * 0.3;
      wet.turned(W + 0.9 + rnd() * 0.7, -deep - 0.1, z, [[r, 0], [r * 1.02, r * 0.3], [r * 0.7, r * 0.75], [0, r]], { col: tint('#eaf7ff', '#a9d6f2', rnd() * 0.6), seg: 9, surf: [0.5, 0, 0.16, 0] });
    }
    // The gate it goes over, and the wheels that work it. Nobody has the key.
    for (const z of [N - 0.32, S + 0.32]) {
      wet.box(W + 0.42, -deep, z, 0.8, deep + QUAY + 0.35, 0.8, { col: wall, r: 0.05, div: 0.4 });
      wet.box(W + 0.42, QUAY + 0.35, z, 0.96, 0.14, 0.96, { col: '#c2b8cc', r: 0.04 });
      wet.at([W + 0.42, QUAY + 0.86, z], () => {
        wet.tube(Array.from({ length: 19 }, (_, i) => [0, 0.32 * sin((i / 18) * 2 * PI), 0.32 * cos((i / 18) * 2 * PI)] as V3), 0.045, { col: '#e8453c', surf: METAL });
        for (let i = 0; i < 4; i++) wet.at([0, 0, 0], () => wet.box(0, -0.3, 0, 0.04, 0.6, 0.04, { col: '#e8453c', r: 0, surf: METAL }), { rx: (i * PI) / 4 });
      }, { ry: 0.5 });
    }
    wet.box(W + 0.1, WET - 0.36, (fall.y0 + fall.y1) / 2, 0.16, 0.34, fall.y1 - fall.y0, { col: '#5a4650', r: 0.02, div: 0.8 });
  }

  /* ---------- what you stand on ---------- */
  floors(kit('floors'), CANAL);
  Object.assign(parts, movers(CANAL, (p) => (p.look === 'hull' ? barge : p.look === 'container' ? wheelhouse : undefined)));

  /* ---------- further out ---------- */
  const far = kit('far');
  const sea = -deep;
  far.box(W / 2, sea - 0.25, D / 2, 160, 0.25, 160, { col: (x, _y, z) => tint('#112650', '#1a3a6c', 0.6 * speck(x, 0, z, 0.35)), r: 0, div: 4, surf: [0.14, 0.1, 0, 0] });
  for (let i = 0; i < 240; i++) {
    const [x, z] = [-10 + rnd() * (W + 40), -10 + rnd() * (D + 40)];
    if (x < W + 2.6 && z < D + 1) continue;
    const l = 0.4 + rnd() * 1.3;
    far.poly([[x, sea + 0.02, z + 0.07], [x + l, sea + 0.02, z + 0.07], [x + l, sea + 0.02, z], [x, sea + 0.02, z]], [0, 1, 0], { col: rnd() < 0.4 ? '#c98a4a' : rnd() < 0.5 ? '#5c8fd0' : '#8fd0ff', surf: lit(0.32) });
  }
  // Other people's boats, moored where they can see the weir.
  const boat = (x: number, z: number, ry: number, col: string, kind: number) => far.at([x, sea - 0.12, z], () => {
    for (let i = 0; i < 9; i++) {
      const u = -2.3 + i * 0.52;
      const w = 1.7 * Math.min(1, 0.55 + 0.5 * Math.sqrt(Math.max(0, 1 - (abs(u + 0.2) / 2.5) ** 2.6)));
      far.box(u, 0, 0, 0.54, 0.86 + 0.16 * smooth(1.2, 2.3, u), w, { col: (_x, y) => (y < 0.22 ? '#8c2f38' : y > 0.74 ? '#ffffff' : col), r: 0, div: 0.24, surf: GLOSS });
    }
    far.box(-0.15, 0.84, 0, 3.6, 0.05, 1.2, { col: '#c99a68', r: 0.01 });
    if (kind === 0) {
      far.box(-0.5, 0.86, 0, 1.7, 0.72, 1.05, { col: '#eae6f8', r: 0.05 });
      far.box(-0.5, 1.56, 0, 1.9, 0.08, 1.22, { col, r: 0.03 });
      for (const s of [-0.5, 0, 0.5]) far.box(-0.5 + s, 1.12, 0.53, 0.34, 0.26, 0.02, { col: '#ffd58a', r: 0, surf: lit(0.7) });
      far.box(0.36, 1.12, 0, 0.02, 0.28, 0.7, { col: '#ffd58a', r: 0, surf: lit(0.7) });
      far.post(-1.0, 1.6, 0.2, 0.13, 0.12, 0.4, { col: '#e8453c', seg: 10 });
    } else {
      far.post(0.1, 0.86, 0, 0.055, 0.03, 3.2, { col: '#d9c7a0', seg: 7 });
      far.tube([[0.1, 1.35, 0], [-1.7, 1.3, 0]], 0.035, { col: '#d9c7a0', seg: 5 });
      far.box(-0.8, 1.32, 0, 1.6, 0.17, 0.2, { col: '#fff6ea', r: 0.07 });
      far.box(0.7, 0.86, 0, 1.0, 0.24, 0.8, { col: '#eae6f8', r: 0.05 });
      far.turned(0.1, 4.05, 0, [[0, 0], [0.06, 0.03], [0, 0.1]], { col: '#fff1c4', seg: 6, surf: lit(1) });
    }
  }, { ry });
  boat(W + 5.4, 4.4, PI / 2 + 0.1, '#c9566b', 0);
  boat(W + 8.2, 21, PI / 2 - 0.2, '#3f9f8c', 1);
  boat(5.4, D + 4, 0.06, '#d9a441', 0);
  boat(14.6, D + 5.6, -0.08, '#5a6fd0', 1);
  boat(23.6, D + 4.2, 0.05, '#8a5fc0', 0);
  boat(W + 11, 9.6, PI / 2 + 0.3, '#5a8fd6', 1);
  boat(9.4, D + 10.4, 0.5, '#e8703c', 1);
  for (const [x, z, c] of [[W + 3.4, 12.4, '#ff4a5e'], [W + 6, 14.6, '#6ff2cf'], [19.2, D + 8.4, '#ff4a5e'], [0.8, D + 7.4, '#6ff2cf']] as const) {
    far.turned(x, sea - 0.1, z, [[0.34, 0], [0.42, 0.14], [0.36, 0.3], [0.16, 0.42], [0.08, 0.95], [0.12, 0.97], [0, 1.0]], { col: (_x, y) => (y > sea + 0.42 ? '#ffffff' : c), seg: 12 });
    far.turned(x, sea + 0.88, z, [[0, 0], [0.09, 0.05], [0, 0.17]], { col: c, seg: 8, surf: lit(1) });
  }
  // The other bank, over the roofs.
  for (let i = 0; i < 13; i++) {
    tower(far, -16 + i * 4.6, -14.5 - (i % 3) * 1.8, 3.7, 4, sea, 5 + ((i * 7) % 5) * 0.9, 0.24);
    if (i < 9) tower(far, -15.5 - (i % 3) * 1.8, -6 + i * 4.6, 4, 3.7, sea, 4.6 + ((i * 5) % 6) * 0.8, 0.24);
  }
  pipe(wet, [[8.2, -0.5, D + 0.12], [12.6, -0.5, D + 0.12], [12.8, -0.7, D + 0.12], [12.8, -deep, D + 0.12]], 0.07, '#a86f55');
  return finish('canal', parts);
}
