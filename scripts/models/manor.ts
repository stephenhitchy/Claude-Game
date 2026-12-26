import { BALLROOM, MANOR } from '../../src/shared/sim/chaos/manor.ts';
import { bell, candles, chandelier, ghost } from './beasts.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, blend, cos, egg, floor, limb, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** Quiet Hours, with the front and the roof taken off so that you can see who is in. */
const W = 26, D = 20, HIGH = 4.7;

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

export function manor(): Part[] {
  reseed(1313);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- floors, one a room ---------- */
  const g = kit('ground');
  g.box(W / 2, -0.4, D / 2, W, 0.33, D, { col: '#2f2030', r: 0, div: 1.5 });
  const oak = () => {
    const c = tint(tint('#a06a44', '#7f4f36', rnd()), '#c98f5c', rnd() * 0.3);
    return ((x, _y, z) => tint(c, '#4a2c28', 0.28 * speck(x * 2, 1, z * 2, 4))) as Col;
  };
  const wood = { flat: true, gap: 0.014, thick: 0.06, sink: 0.004, div: 0.85, surf: [0.4, 0, 0, 0] as [number, number, number, number], bond: true };
  lay(g, 0, 0, 8, 9, 0, 1.7, 0.26, oak, wood);
  lay(g, 19, 0, 7, 9, 0, 1.7, 0.26, oak, wood);
  lay(g, 8, 0, 11, BALLROOM.y0, 0, 1.7, 0.26, oak, wood);
  lay(g, 8, BALLROOM.y1, 11, D - BALLROOM.y1, 0, 1.7, 0.26, oak, wood);
  // Black and white, for dancing, and in the middle something the first owner asked for.
  const [cx, cz] = [(BALLROOM.x0 + BALLROOM.x1) / 2, 10.4];
  lay(g, 8, BALLROOM.y0, 11, BALLROOM.y1 - BALLROOM.y0, 0, 1, 1, (i, n) => {
    const c = (i + n) % 2 ? '#e9dfd2' : '#3a2c4a';
    return (x, _y, z) => tint(c, (i + n) % 2 ? '#a898a8' : '#5f4a70', 0.4 * smooth(0.5, 0.7, abs(sin(x * 1.7 + 2.4 * speck(x, 0, z, 1.5) + z * 2.1))));
  }, { flat: true, gap: 0.014, thick: 0.06, sink: 0, div: 0.34, surf: [0.16, 0.05, 0, 0] });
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
  }, r: 0.008, div: 0.14, surf: [0.96, 0, 0, 0] });
  lay(g, 0, 9, 8, 11, 0, 2, 2.2, () => (x, _y, z) => tint(tint('#4a6a80', '#3a5268', speck(x, 0, z, 12)), '#7a94a4', (floor(x * 2.2) + floor(z * 2.2)) & 1 ? 0.12 : 0), { flat: true, gap: 0, thick: 0.05, sink: 0, div: 0.26, surf: [0.97, 0, 0, 0] });
  lay(g, 19, 9, 7, 11, 0, 0.7, 0.7, (i, n) => mottle((i + n) % 2 ? '#a8c0b0' : '#7f9f90', 0.3, '#4a6a60'), { flat: true, gap: 0.02, sink: 0.004, surf: [0.5, 0, 0, 0] });
  carpet(4.9, 2.6, 5, 2.2, '#2f5a4a', '#4f7a5a');
  carpet(22.7, 4.4, 5.6, 3.9, '#8f2a50', '#a83a5c');
  carpet(13.5, 17.4, 2.5, 5, '#a3264f', '#7a1c44');
  carpet(5.2, 12, 2.6, 1.8, '#c98a3f', '#a8682f', '#fff1d8');
  carpet(5.4, 17.8, 2.2, 1.6, '#6a4a8a', '#8a6aa8', '#fff1d8');
  // Four trapdoors' worth of scratches, from the inside.
  for (const [x, z] of [[2.2, 10.2], [20.6, 13], [11, 16]] as const) for (let i = 0; i < 4; i++) g.at([x + i * 0.09, 0.012, z], () => g.box(0, -0.008, 0, 0.02, 0.01, 0.5, { col: '#2a1828', r: 0 }), { ry: 0.3 });

  /* ---------- the two walls that are left ---------- */
  const t = kit('town');
  const across = (fn: () => void) => t.at([0, 0, 0], fn);
  across(() => {
    walls(t, W, [[8, '#3f6a5c', '#38604f'], [19, '#6b3f6f', '#5f3763'], [W, '#8f3f4a', '#833843']]);
    moonlit(t, 7.1, 1.5, 0.9, 2.4);
    for (const u of [9.6, 17.4]) moonlit(t, u, 2.75, 1, 1.4);
    portrait(t, 13.5, 2.7, 1.5, 1.6);
    portrait(t, 11.6, 2.9, 0.7, 0.95);
    portrait(t, 15.4, 2.9, 0.7, 0.95);
    portrait(t, 3, 2.9, 1.1, 1.2);
    portrait(t, 5.2, 3, 0.7, 0.9);
    portrait(t, 20.2, 2, 1, 1.3);
    moonlit(t, 25.1, 1.6, 0.8, 2.3);
    for (const u of [6.2, 10.7, 16.3, 19.5, 24.2]) sconce(t, u, u > 8 && u < 19 ? 3.3 : 2.3);
    // The fire has been lit. Nobody lit it.
    t.at([22.7, 0, 0], () => {
      t.box(0, 0, 0.12, 2.5, 1.7, 0.36, { col: worn('#cfc0c4', 0.3), r: 0.04, div: 0.4 });
      t.box(0, 0, 0.29, 1.5, 1.12, 0.06, { col: '#1a0f18', r: 0.03 });
      t.box(0, 1.66, 0.22, 2.9, 0.14, 0.6, { col: '#e8dce0', r: 0.04 });
      for (let i = 0; i < 9; i++) t.turned(-0.44 + i * 0.11, 0.1, 0.34, [[0.03, 0], [0.09, 0.12], [0.05, 0.3 + 0.24 * abs(sin(i * 1.9))], [0, 0.46 + 0.3 * abs(sin(i * 1.9))]], { col: i % 2 ? '#ffd45c' : '#ff8a3c', seg: 7, surf: lit(1) });
      for (const s of [-1, 1]) t.at([0, 0.08, 0.36], () => t.turned(0, -0.5, 0, [[0.08, 0], [0.09, 0.05], [0.08, 1]], { col: worn('#5a3a30', 0), seg: 8 }), { rz: PI / 2 + s * 0.12 });
      portrait(t, 0, 1.95, 1.5, 1.7);
      for (const s of [-1, 1]) t.turned(s * 1.15, 1.8, 0.26, [[0.1, 0], [0.16, 0.06], [0.07, 0.2], [0.12, 0.34], [0.09, 0.36]], { col: '#4f7a9a', seg: 12, surf: GLOSS });
    });
  });
  t.at([0, 0, D], () => {
    walls(t, D, [[11, '#46647a', '#3f5a6e'], [D, '#3f6a5c', '#38604f']]);
    // Along here u runs from the front of the house to the back.
    moonlit(t, 1.7, 1.5, 1.2, 2.3);
    moonlit(t, 7.2, 1.5, 1.2, 2.3);
    portrait(t, 4.4, 2.3, 1, 1.25);
    portrait(t, 9.4, 2.3, 0.9, 1.1);
    for (const u of [3.2, 5.7, 10.4, 18.4]) sconce(t, u, 2.4);
    portrait(t, 14.6, 2.9, 1.2, 1.2);
    // A clock, which stopped, short, never to go again. It still strikes.
    t.at([5.7, 0, 0.2], () => {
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

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  floors(f, MANOR);
  Object.assign(parts, movers(MANOR));
  Object.assign(parts, { prop_bell: bell(), prop_chandelier: chandelier(), prop_lamp: candles(), prop_ghost: ghost() });

  /* ---------- outside, which is not better ---------- */
  const far = kit('far');
  const deep = 2.4;
  const brickish: Col = (x, y, z) => {
    const row = floor(y / 0.17);
    return tint(tint('#5a4a6a', '#6f5a7a', speck(floor((x + z) / 0.42 + (row & 1) * 0.5), row, 2, 1)), '#1a1832', 0.7 * smooth(-0.6, -deep, y));
  };
  far.box(W / 2, -deep, D - 0.05, W, deep + 0.0, 0.2, { col: brickish, r: 0, div: 0.34 });
  far.box(W - 0.05, -deep, D / 2, 0.2, deep + 0.0, D, { col: brickish, r: 0, div: 0.34 });
  far.box(W / 2, -0.1, D + 0.03, W + 0.2, 0.12, 0.26, { col: '#cbbccf', r: 0.03, div: 1 });
  far.box(W + 0.03, -0.1, D / 2, 0.26, 0.12, D, { col: '#cbbccf', r: 0.03, div: 1 });
  for (let i = 0; i < 6; i++) {
    const x = 2.4 + i * 4.3;
    far.box(x, -1.6, D + 0.06, 1.1, 0.7, 0.05, { col: '#2a2440', r: 0 });
    if (i % 2) far.box(x, -1.54, D + 0.1, 0.96, 0.58, 0.02, { col: i === 3 ? '#8fe05a' : '#ffc46b', r: 0, surf: lit(0.5) });
    for (const s of [-0.28, 0, 0.28]) far.box(x + s, -1.6, D + 0.12, 0.05, 0.7, 0.04, { col: '#8d97c8', r: 0, surf: METAL });
  }
  far.box(W / 2, -deep - 0.3, D / 2, 150, 0.3, 150, { col: (x, _y, z) => tint(tint('#1c2c3a', '#2a4448', speck(x, 0, z, 0.7)), '#0f1828', 0.6 * smooth(6, 26, max(x - W, z - D))), r: 0, div: 2.4 });
  // The path, the gate, and people who were asked to leave quietly and did.
  for (let i = 0; i < 26; i++) for (const s of [-0.5, 0.5]) far.box(13.5 + s + 0.12 * (rnd() - 0.5), -deep - 0.02, D + 1 + i * 0.86, 0.86, 0.06, 0.74, { col: tint('#6a7088', '#4a5068', rnd()), r: 0.02 });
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
  for (let x = -2; x < 32; x += 2.5) for (const z of [D + 3, D + 6.4, D + 9.8]) if (abs(x - 13.5) > 1.7 && rnd() < 0.7) grave(x + rnd() * 0.7, z + rnd() * 0.5, n++);
  for (let z = -2; z < 18; z += 3.1) for (const x of [W + 3, W + 6.6]) if (rnd() < 0.6) grave(x + rnd() * 0.5, z, n++);
  const tree = (x: number, z: number, s: number) => {
    const c: Col = (px, y, pz) => tint('#3a3048', '#1f1a30', speck(px, y, pz, 3));
    far.clay(blend(0.08, limb([x, -deep, z], [x + 0.2 * s, -deep + 1.7 * s, z], 0.24 * s, 0.13 * s), limb([x + 0.2 * s, -deep + 1.6 * s, z], [x - 0.7 * s, -deep + 2.9 * s, z + 0.2], 0.12 * s, 0.03), limb([x + 0.2 * s, -deep + 1.7 * s, z], [x + 1.0 * s, -deep + 2.7 * s, z - 0.2], 0.11 * s, 0.03), limb([x + 0.6 * s, -deep + 2.2 * s, z], [x + 0.6 * s, -deep + 3.2 * s, z + 0.1], 0.07 * s, 0.02), limb([x - 0.2 * s, -deep + 2.2 * s, z], [x - 0.1 * s, -deep + 3.1 * s, z - 0.2], 0.07 * s, 0.02)), [[x - 1.1 * s, -deep - 0.1, z - 0.6], [x + 1.3 * s, -deep + 3.4 * s, z + 0.7]], 0.15, { col: c });
  };
  for (const [x, z, s] of [[4, D + 5, 1.1], [20.4, D + 4.6, 1.2], [28, D + 8, 1.3], [W + 5, 12, 1.1], [W + 4.4, 3.2, 1.2], [-3, D + 8, 1.1]] as const) tree(x, z, s);
  for (let i = 0; i < 90; i++) {
    // Railings, all the way round, to keep somebody in.
    const x = -9 + i * 0.5;
    if (abs(x - 13.5) < 1.2) continue;
    far.box(x, -deep, D + 13, 0.05, 1.25 + 0.1 * (i % 2), 0.05, { col: '#20243f', r: 0 });
  }
  for (const y of [0.3, 1.0]) for (const [a, b] of [[-9, 12.2], [14.8, 36]] as const) far.box((a + b) / 2, -deep + y, D + 13, b - a, 0.06, 0.06, { col: '#20243f', r: 0 });
  for (const s of [-1, 1]) {
    far.box(13.5 + s * 1.45, -deep, D + 13, 0.5, 1.9, 0.5, { col: '#7a7f98', r: 0.04 });
    far.turned(13.5 + s * 1.45, -deep + 1.9, D + 13, [[0.3, 0], [0.3, 0.06], [0.1, 0.12], [0.2, 0.3], [0, 0.52]], { col: '#8a90a8', seg: 10 });
  }
  for (let i = 0; i < 34; i++) {
    const a = rnd();
    const [x, z, r] = [a < 0.6 ? -8 + rnd() * 44 : W + 3 + rnd() * 14, a < 0.6 ? D + 2.4 + rnd() * 14 : rnd() * D, 0.9 + rnd() * 1.4];
    far.turned(x, -deep + 0.02, z, [[0, 0], [r, r * 0.04], [r * 0.9, r * 0.12], [0, r * 0.17]], { col: tint('#3f5a6a', '#5a7888', rnd() * 0.5), seg: 14, surf: [0.95, 0, 0.06, 0] });
  }
  return finish('manor', parts, ['prop_ghost']);
}
