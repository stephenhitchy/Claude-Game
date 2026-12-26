import { HOLE, MINE, TRACK } from '../../src/shared/sim/chaos/mine.ts';
import { barrel, lantern, ore, rock } from './beasts.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import type { Part } from './glb.ts';
import { type Col, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { cos, floor, hypot, max, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { bulbs } from './town.ts';

/** Fool's Gold, from the props holding the roof up to whatever is glowing at the bottom. */
const W = 26, D = 20, DOWN = 9;
const stone: Col = (x, y, z) => tint(tint('#6b5048', '#4a3640', 0.8 * speck(x, y, z, 1.1)), '#9a7862', 0.4 * smooth(0.55, 0.8, speck(x, y, z, 3)));
/** Rock that gives up being visible as it goes down. */
const sinking = (c: Col, deep = DOWN): Col => (x, y, z) => tint((c as (...a: number[]) => V3)(x, y, z, 0, 0, 0), '#07070f', 0.94 * smooth(-0.2, -deep * 0.86, y));
/** A face of rough rock, in blocks, along x or along z. */
function face(k: Kit, right: boolean, from: number, to: number, at: number, y0: number, y1: number, size: number, col: Col, soft = 0.13): void {
  const [n, m] = [max(1, Math.round((to - from) / size)), max(1, Math.round((y1 - y0) / (size * 0.72)))];
  const [du, dy] = [(to - from) / n, (y1 - y0) / m];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const [u, y] = [from + (i + 0.5 + (j % 2 ? 0.22 : -0.1)) * du, y0 + j * dy];
    const out = 0.34 * rnd();
    const [w, h] = [du * (0.96 + 0.3 * rnd()), dy * (1 + 0.22 * rnd())];
    right ? k.box(at - 0.45 + out, y, u, 1, h, w, { col, r: soft, div: 1.1 }) : k.box(u, y, at - 0.45 + out, w, h, 1, { col, r: soft, div: 1.1 });
  }
}
function crystal(k: Kit, x: number, y: number, z: number, s: number, col: string, glow = 0.6): void {
  for (let i = 0; i < 5; i++) k.at([x + (i ? sin(i * 2.4) * 0.2 * s : 0), y, z + (i ? cos(i * 2.4) * 0.2 * s : 0)], () => k.turned(0, 0, 0, [[0.09 * s, 0], [0.13 * s, 0.34 * s], [0.1 * s, (i ? 0.7 : 1.2) * s], [0, (i ? 0.92 : 1.5) * s]], { col: (_x, py) => tint(col, '#ffffff', smooth(0, 1.4 * s, py) * 0.5), seg: 6, surf: lit(glow) }), { rz: i ? -sin(i * 2.4) * 0.45 : 0, rx: i ? cos(i * 2.4) * 0.45 : 0 });
}
/** Two uprights and a lintel. The only reason any of this is still here. */
function prop(k: Kit, x: number, z: number, w: number, h: number, left: boolean): void {
  k.at([x, 0, z], () => {
    for (const s of [-1, 1]) k.box((s * w) / 2, 0, 0.1, 0.32, h, 0.32, { col: worn('#8a5a38', 0.4), r: 0.03, div: 0.5 });
    k.box(0, h - 0.04, 0.12, w + 0.9, 0.34, 0.38, { col: worn('#9a6640', 0), r: 0.03, div: 0.5 });
    for (const s of [-1, 1]) k.at([(s * (w - 0.7)) / 2, h - 0.5, 0.1], () => k.box(0, -0.4, 0, 0.18, 0.95, 0.2, { col: worn('#7a4e32', 0), r: 0.02 }), { rz: s * 0.78 });
    for (const s of [-1, 1]) for (const y of [0.3, h - 0.5]) k.box((s * w) / 2, y, 0.11, 0.36, 0.09, 0.35, { col: '#4a5070', r: 0.01, surf: METAL });
  }, { ry: left ? PI / 2 : 0 });
}
function rails(k: Kit, a: V3, b: V3): void {
  const long = hypot(b[0] - a[0], b[2] - a[2]);
  const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  k.at([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], () => {
    const n = Math.round(long / 0.52);
    for (let i = 0; i < n; i++) k.box(-long / 2 + ((i + 0.5) * long) / n, -0.05, 0.04 * (rnd() - 0.5), 0.2, 0.075, 1.12 + 0.1 * rnd(), { col: worn(tint('#7a5238', '#4f3830', rnd() * 0.7), 0), r: 0.02 });
    for (const s of [-1, 1]) {
      k.box(0, 0.02, s * 0.36, long, 0.03, 0.12, { col: '#5a5f7c', r: 0, div: 1, surf: METAL });
      k.box(0, 0.045, s * 0.36, long, 0.045, 0.06, { col: '#c2cae8', r: 0.012, div: 1, surf: METAL });
    }
  }, { ry });
}

export function mine(): Part[] {
  reseed(1849);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- the floor, which stops ---------- */
  const g = kit('ground');
  const mud = () => {
    const c = tint(tint('#8a6c5a', '#a08268', rnd()), pick(['#7a6a78', '#9a7a58', '#6f5a5c']), rnd() * 0.35);
    return ((x, _y, z) => tint(tint(c, '#4a3a40', 0.45 * speck(x, 0, z, 2.2)), '#3a2e38', 0.5 * smooth(0.66, 0.85, speck(x, 3, z, 5)))) as Col;
  };
  const o = { r: 0.02, gap: 0.004, thick: 0.1, sink: 0.012, div: 0.5, surf: [0.95, 0, 0, 0] as [number, number, number, number] };
  lay(g, -0.4, -0.4, W + 0.4, HOLE.y0 + 0.4, 0, 1.3, 1.3, mud, o);
  lay(g, -0.4, HOLE.y1, W + 0.4, D - HOLE.y1, 0, 1.3, 1.3, mud, o);
  lay(g, -0.4, HOLE.y0, HOLE.x0 + 0.4, HOLE.y1 - HOLE.y0, 0, 1.3, 1.2, mud, o);
  lay(g, HOLE.x1, HOLE.y0, W - HOLE.x1, HOLE.y1 - HOLE.y0, 0, 1.3, 1.2, mud, o);
  for (let i = 0; i < 170; i++) {
    const [x, z] = [0.4 + rnd() * (W - 0.8), 3.2 + rnd() * (D - 3.6)];
    if (x > HOLE.x0 - 0.2 && x < HOLE.x1 + 0.2 && z > HOLE.y0 - 0.2 && z < HOLE.y1 + 0.2) continue;
    const r = 0.035 + rnd() * 0.075;
    const gold = rnd() < 0.12;
    g.turned(x, 0, z, [[r, 0], [r * 0.85, r * 0.5], [0, r * 0.75]], { col: gold ? '#ffcf4a' : tint('#a08878', '#5a4650', rnd()), seg: 6, ...(gold ? { surf: GOLD } : {}) });
  }
  for (const [x, z, r] of [[5.6, 15.2, 0.7], [23.4, 13.4, 0.6], [12.4, 5, 0.5], [2.6, 10.4, 0.6]] as const) g.poly(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * 2 * PI;
    const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
    return [x + sin(a) * q, 0.006, z + cos(a) * q * 0.7] as V3;
  }), [0, 1, 0], { col: '#2b2c52', surf: [0.04, 0.3, 0, 0] });
  // The line. It has been moved back twice.
  const edge = (x: number, z: number, w: number, d: number) => g.box(x, -0.05, z, w, 0.1, d, { col: worn(tint('#9a6640', '#6a4632', rnd() * 0.6), 0), r: 0.02 });
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) edge(HOLE.x0 + (i + 0.5) * ((HOLE.x1 - HOLE.x0) / 9), s ? HOLE.y1 + 0.1 : HOLE.y0 - 0.1, (HOLE.x1 - HOLE.x0) / 9 - 0.04, 0.24);
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) edge(s ? HOLE.x1 + 0.1 : HOLE.x0 - 0.1, HOLE.y0 + (i + 0.5) * ((HOLE.y1 - HOLE.y0) / 6), 0.24, (HOLE.y1 - HOLE.y0) / 6 - 0.04);
  for (let i = 0; i < 22; i++) {
    const [u, s] = [i / 22, i % 2];
    const [x, z] = i < 14 ? [HOLE.x0 + 0.3 + (i / 14) * (HOLE.x1 - HOLE.x0), s ? HOLE.y0 - 0.42 : HOLE.y1 + 0.42] : [s ? HOLE.x0 - 0.42 : HOLE.x1 + 0.42, HOLE.y0 + 0.4 + ((i - 14) / 8) * 5.4];
    g.at([x, 0.004, z], () => g.box(0, -0.012, 0, 0.42, 0.016, 0.13, { col: i % 4 < 2 ? '#ffcb45' : '#2a2440', r: 0 }), { ry: 0.78 + u * 0 });
  }
  /* ---------- rails ---------- */
  const [x0, z0, x1, z1] = [TRACK.x0, TRACK.y0, TRACK.x1, TRACK.y1];
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as const) {
    const [ux, uz] = [Math.sign(b[0] - a[0]) * 0.6, Math.sign(b[1] - a[1]) * 0.6];
    rails(g, [a[0] + ux, 0, a[1] + uz], [b[0] - ux, 0, b[1] - uz]);
  }
  // Two that go off into the dark, where the carts say they come from.
  rails(g, [x1, 0, 0.1], [x1, 0, z0 - 0.6]);
  rails(g, [0.1, 0, z1], [x0 - 0.6, 0, z1]);
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) {
    g.turned(x, -0.02, z, [[0.78, 0], [0.76, 0.05], [0, 0.06]], { col: (px, _y, pz) => tint('#59607e', '#3f4562', (floor(Math.atan2(px - x, pz - z) * 3) & 1) * 0.5), seg: 26, surf: METAL });
    g.turned(x, 0.03, z, [[0.12, 0], [0.1, 0.04], [0, 0.05]], { col: '#ffcb45', seg: 10, surf: METAL });
  }

  /* ---------- the hole ---------- */
  const f = kit('floors');
  const e = kit('edge');
  face(e, false, HOLE.x0 - 0.4, HOLE.x1 + 0.4, HOLE.y0 - 0.3, -DOWN, -0.05, 1.25, sinking(stone));
  face(e, true, HOLE.y0 - 0.4, HOLE.y1 + 0.4, HOLE.x0 - 0.3, -DOWN, -0.05, 1.25, sinking(stone));
  e.box((HOLE.x0 + HOLE.x1) / 2, -DOWN - 0.1, (HOLE.y0 + HOLE.y1) / 2, 14, 0.1, 12, { col: '#07070f', r: 0 });
  for (const [x, y, s, c] of [[11.6, -2.6, 0.8, '#5fe0ff'], [16.2, -3.6, 1.1, '#6ff2cf'], [18.6, -1.9, 0.6, '#b06bff']] as const) e.at([x, y, HOLE.y0 + 0.2], () => crystal(e, 0, 0, 0, s, c, 0.75), { rx: 1.0 });
  for (const [z, y, s, c] of [[9, -2.2, 0.8, '#b06bff'], [12, -4, 1.1, '#5fe0ff']] as const) e.at([HOLE.x0 + 0.2, y, z], () => crystal(e, 0, 0, 0, s, c, 0.75), { rz: -1.0 });
  // A ladder. It goes down as far as anybody has been.
  for (const s of [-0.24, 0.24]) e.box(12.8 + s, -4.4, HOLE.y0 + 0.34, 0.08, 4.5, 0.08, { col: worn('#a8764a', 0), r: 0.01, div: 0.6 });
  for (let i = 0; i < 12; i++) if (i !== 4 && i !== 9) e.box(12.8, -4.2 + i * 0.37, HOLE.y0 + 0.36, 0.5, 0.06, 0.06, { col: '#a8764a', r: 0 });

  /* ---------- the walls ---------- */
  const t = kit('town');
  const high = 5.4;
  // Leave room for the two tunnels.
  face(t, false, -4, x1 - 1.3, 0, 0, high, 1.5, stone);
  face(t, false, x1 + 1.3, W, 0, 0, high, 1.5, stone);
  face(t, false, x1 - 1.4, x1 + 1.4, 0, 2.7, high, 1.4, stone);
  face(t, true, 0, z1 - 1.3, 0, 0, high, 1.5, stone);
  face(t, true, z1 + 1.3, D, 0, 0, high, 1.5, stone);
  face(t, true, z1 - 1.4, z1 + 1.4, 0, 2.7, high, 1.4, stone);
  t.box(x1, 0, -1.6, 2.7, 2.8, 0.1, { col: '#0a0812', r: 0 });
  t.box(-1.6, 0, z1, 0.1, 2.8, 2.7, { col: '#0a0812', r: 0 });
  for (const s of [-1, 1]) {
    t.box(x1 + s * 1.36, 0, -0.8, 0.2, 2.8, 1.6, { col: '#2a1f2c', r: 0 });
    t.box(-0.8, 0, z1 + s * 1.36, 1.6, 2.8, 0.2, { col: '#2a1f2c', r: 0 });
  }
  t.box((W - 4) / 2, high - 0.1, -2.2, W + 4, 0.3, 4.2, { col: mottle('#54404a', 0.5, '#2a2030'), r: 0.1, div: 1.4 });
  t.box(-2.2, high - 0.1, D / 2, 4.2, 0.3, D, { col: mottle('#54404a', 0.5, '#2a2030'), r: 0.1, div: 1.4 });
  for (let i = 0; i < 46; i++) {
    // Rubble along the top, so nobody asks where it stops.
    const left = i % 2;
    const [x, z] = left ? [-3.8 + rnd() * 3.4, rnd() * D] : [-3 + rnd() * (W + 2), -3.8 + rnd() * 3.4];
    const r = 0.3 + rnd() * 0.75;
    t.turned(x, high, z, [[r, 0], [r * 1.05, r * 0.4], [r * 0.6, r * 0.95], [0, r * 1.1]], { col: stone, seg: 7 });
  }
  prop(t, x1, 0.22, 2.5, 2.75, false);
  prop(t, 0.22, z1, 2.5, 2.75, true);
  for (const x of [17.6, 24.6]) prop(t, x, 0.3, 1.7, 4.1, false);
  for (const z of [5, 9.6]) prop(t, 0.3, z, 2.2, 3.9, true);
  // Gold, all over, none of it worth the walk.
  const vein = (pts: V3[]) => {
    t.tube(pts, 0.085, { col: '#ffcf4a', seg: 6, surf: [0.24, 1, 0.16, 0] });
    for (const p of pts) t.at(p, () => t.box(0, -0.12, 0, 0.26, 0.24, 0.26, { col: '#ffd95c', r: 0.04, surf: [0.2, 1, 0.2, 0] }), { ry: p[0], rx: p[1] });
  };
  vein([[0.8, 4.3, 0.5], [2, 4.7, 0.5], [3.1, 4.4, 0.5], [4.6, 4.9, 0.5]]);
  vein([[8, 3.1, 0.5], [9.2, 3.5, 0.52], [10.4, 3.2, 0.5], [11.2, 3.7, 0.5]]);
  vein([[0.5, 1.4, 11.4], [0.52, 1.9, 12.2], [0.5, 1.5, 12.9]]);
  vein([[0.5, 2.6, 17.4], [0.5, 3.1, 18.2], [0.5, 2.8, 19.2]]);
  for (const [x, y, z, s, c] of [[16.2, 3.6, 0.5, 0.5, '#6ff2cf'], [22.9, 3.4, 0.5, 0.6, '#5fe0ff'], [0.5, 3.4, 7.4, 0.6, '#b06bff'], [0.5, 4.3, 2.4, 0.5, '#5fe0ff']] as const) t.at([x, y, z], () => crystal(t, 0, 0, 0, s, c), { rx: z > 0.6 ? 0 : 1.1, rz: z > 0.6 ? -1.1 : 0 });
  // The name of the place, over the way out. Both of them are the way out.
  const name = 'FOOLS GOLD';
  const long = t.width(name, 0.86);
  t.box(12.4, 3.7, 0.62, long + 0.9, 1.4, 0.16, { col: (x, y, z) => tint('#a8764a', '#6a4430', 0.6 * speck(x * 0.4, y * 5, z, 3)), r: 0.04, div: 0.3 });
  for (const s of [-1, 1]) t.tube([[12.4 + s * (long / 2 - 0.4), 5.1, 0.7], [12.4 + s * (long / 2 - 0.4), 5.9, 0.4]], 0.035, { col: '#c7cff2', surf: METAL });
  t.neon(name, 12.4 - long / 2, 3.98, 0.74, 0.86, '#ffcf4a', 0.062, 0.7);
  for (const s of [-1, 1]) t.at([12.4 + s * (long / 2 + 0.2), 4.4, 0.72], () => {
    for (const q of [-1, 1]) t.at([0, 0, 0.02], () => {
      t.box(0, -0.5, 0, 0.06, 1, 0.05, { col: '#7a4e32', r: 0.01 });
      t.box(0, 0.4, 0, 0.62, 0.1, 0.06, { col: '#c7cff2', r: 0.03, surf: METAL });
    }, { rz: q * 0.7 });
  });
  bulbs(t, [0.6, 3.6, 0.7], [8.2, 3.6, 0.7], 13, 0.4, ['#ffd58a', '#ffc46b']);
  bulbs(t, [17, 3.9, 0.7], [25.6, 3.9, 0.7], 13, 0.4, ['#ffd58a', '#ffc46b']);
  bulbs(t, [0.7, 3.5, 0.6], [0.7, 3.5, 6.6], 10, 0.4, ['#ffd58a', '#ffc46b']);
  bulbs(t, [0.7, 3.5, 6.6], [0.7, 3.5, 13.4], 11, 0.4, ['#ffd58a', '#ffc46b']);

  /* ---------- what you stand on ---------- */
  floors(f, MINE);
  Object.assign(parts, movers(MINE));
  Object.assign(parts, { prop_barrel: barrel(), prop_rock: rock(), prop_ore: ore(), prop_lamp: lantern() });

  /* ---------- and past it ---------- */
  const far = kit('far');
  const deep = 7;
  const under = sinking(stone, deep + 1.5);
  face(far, false, -4, W + 0.2, D - 0.15, -deep, 0.04, 1.6, under, 0.05);
  face(far, true, -4, D + 0.2, W - 0.15, -deep, 0.04, 1.6, under, 0.05);
  far.box(W / 2, -deep - 0.4, D / 2, 150, 0.4, 150, { col: (x, _y, z) => tint('#0f0e1f', '#241c30', speck(x, 0, z, 0.3)), r: 0, div: 5 });
  // Other caves, other lanterns, other people with the same idea.
  for (let i = 0; i < 74; i++) {
    const a = rnd();
    const [x, z] = a < 0.5 ? [-14 + rnd() * (W + 40), D + 3 + rnd() * 24] : [W + 3 + rnd() * 26, -12 + rnd() * (D + 26)];
    const [r, h] = [0.8 + rnd() * 1.9, 0.8 + rnd() * 4.2];
    far.turned(x, -deep, z, [[r * 1.25, 0], [r, h * 0.35], [r * 0.7, h * 0.8], [r * 0.45, h], [0, h * 1.04]], { col: (_x, y) => tint('#191628', '#4a3a4a', smooth(-deep, -deep + 4, y)), seg: 8 });
    if (i % 3 === 0) far.turned(x + r, -deep + 0.3, z + r, [[0, 0], [0.13, 0.08], [0.11, 0.26], [0, 0.34]], { col: '#ffd58a', seg: 7, surf: lit(1) });
    if (i % 5 === 0) crystal(far, x - r, -deep, z + r, 0.9 + rnd(), pick(['#5fe0ff', '#b06bff', '#6ff2cf']), 0.55);
  }
  for (let i = 0; i < 5; i++) {
    const z = D + 5 + i * 5.4;
    far.poly([[-20, -deep + 0.03, z + 0.5], [W + 30, -deep + 0.03, z + 0.5], [W + 30, -deep + 0.03, z], [-20, -deep + 0.03, z]], [0, 1, 0], { col: '#2a2436' });
    for (let c = 0; c < 5; c++) far.box(-14 + rnd() * (W + 34), -deep, z + 0.25, 0.9, 0.5, 0.5, { col: pick(['#8a6a3c', '#7a4450', '#3f6a66']), r: 0.06 });
  }
  return finish('mine', parts, ['slab_0', 'slab_1', 'slab_2', 'prop_barrel', 'prop_rock']);
}
