import { HOLE, LEDGE, MINE, MINE_GIGS, SHAFT, TERRACE, TRACK } from '../../src/shared/sim/chaos/mine.ts';
import { barrel, lantern, ore, rock } from './beasts.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import './floors3.ts';
import { outline } from './shape.ts';
import { plunger } from './beasts2.ts';
import type { Part } from './glb.ts';
import { type Col, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { bulbs } from './town.ts';

/** Fool's Gold, from the props holding the roof up to whatever is glowing at the bottom. */
const W = 36, D = 28, DOWN = 9;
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
  const shape = outline(MINE, W, D);

  /* ---------- the floor, which stops ---------- */
  const g = kit('ground');
  const mud = () => {
    const c = tint(tint('#8a6c5a', '#a08268', rnd()), pick(['#7a6a78', '#9a7a58', '#6f5a5c']), rnd() * 0.35);
    return ((x, _y, z) => tint(tint(c, '#4a3a40', 0.45 * speck(x, 0, z, 2.2)), '#3a2e38', 0.5 * smooth(0.66, 0.85, speck(x, 3, z, 5)))) as Col;
  };
  // Small stones, so that the edges of things can be where the map says they are.
  const buried = (x: number, z: number) => MINE.some((p) => p.size && !p.pit && !p.path && !p.gives && !p.slope && (p.z ?? 0) < 0.05 && p.size.h > 0.5 && abs(x - p.x) < p.size.w / 2 - 0.6 && abs(z - p.y) < p.size.d / 2 - 0.6);
  lay(g, 0, 0, W, D, 0, 1, 1, mud, { flat: true, gap: 0.02, sink: 0.012, div: 0.55, surf: [0.95, 0, 0, 0], skip: (x, z, a, b) => shape.skip(x, z, a, b) || buried(x, z) || Math.hypot(max(0, abs(x - SHAFT.x) - a), max(0, abs(z - SHAFT.y) - b)) < SHAFT.r });
  for (let i = 0; i < 260; i++) {
    const [x, z] = [0.4 + rnd() * (W - 0.8), 3.2 + rnd() * (D - 3.6)];
    if (!shape.solid(x - 0.2, z - 0.2) || !shape.solid(x + 0.2, z + 0.2) || buried(x, z)) continue;
    const r = 0.035 + rnd() * 0.075;
    const gold = rnd() < 0.12;
    g.turned(x, 0, z, [[r, 0], [r * 0.85, r * 0.5], [0, r * 0.75]], { col: gold ? '#ffcf4a' : tint('#a08878', '#5a4650', rnd()), seg: 6, ...(gold ? { surf: GOLD } : {}) });
  }
  for (const [x, z, r] of [[10.6, 12, 0.7], [23.2, 21.6, 0.6], [12.4, 6, 0.5], [28.4, 24.4, 0.8], [34.4, 9.8, 0.5]] as const) g.poly(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * 2 * PI;
    const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
    return [x + sin(a) * q, 0.006, z + cos(a) * q * 0.7] as V3;
  }), [0, 1, 0], { col: '#2b2c52', surf: [0.04, 0.3, 0, 0] });

  /* ---------- everywhere it stops ---------- */
  const e = kit('edge');
  const under = sinking(stone, DOWN);
  for (const s of shape.sides) {
    face(e, s.face === 1, s.from - 0.1, s.to + 0.1, s.at - 0.3, -DOWN + (s.outer ? 1.5 : 0), -0.05, s.outer ? 2 : 1.4, under, 0.05);
    // The line. It has been moved back twice.
    const n = max(1, Math.round((s.to - s.from) / 1.1));
    for (let i = 0; i < n; i++) {
      const u = s.from + ((i + 0.5) * (s.to - s.from)) / n;
      const len = (s.to - s.from) / n - 0.04;
      if (s.outer) continue;
      const wood = { col: worn(tint('#9a6640', '#6a4632', rnd() * 0.6), 0), r: 0.02 };
      s.face ? g.box(s.at + 0.1, -0.05, u, 0.24, 0.1, len, wood) : g.box(u, -0.05, s.at + 0.1, len, 0.1, 0.24, wood);
    }
  }
  // The other two sides of the hole, which nobody can see the inside of.
  for (let i = 0; i < 8; i++) g.box(HOLE.x0 + (i + 0.5) * ((HOLE.x1 - HOLE.x0) / 8), -0.05, HOLE.y1 + 0.1, (HOLE.x1 - HOLE.x0) / 8 - 0.04, 0.1, 0.24, { col: worn('#8a5a3c', 0), r: 0.02 });
  for (let i = 0; i < 6; i++) g.box(HOLE.x1 + 0.1, -0.05, HOLE.y0 + (i + 0.5) * ((HOLE.y1 - HOLE.y0) / 6), 0.24, 0.1, (HOLE.y1 - HOLE.y0) / 6 - 0.04, { col: worn('#8a5a3c', 0), r: 0.02 });
  for (let i = 0; i < 24; i++) {
    const s = i % 2;
    const [x, z] = i < 14 ? [HOLE.x0 + 0.3 + (i / 14) * (HOLE.x1 - HOLE.x0), s ? HOLE.y0 - 0.42 : HOLE.y1 + 0.42] : [s ? HOLE.x0 - 0.42 : HOLE.x1 + 0.42, HOLE.y0 + 0.4 + ((i - 14) / 10) * 6.6];
    g.at([x, 0.004, z], () => g.box(0, -0.012, 0, 0.42, 0.016, 0.13, { col: i % 4 < 2 ? '#ffcb45' : '#2a2440', r: 0 }), { ry: 0.78 });
  }
  e.box(W / 2, -DOWN - 0.1, D / 2, W + 8, 0.1, D + 8, { col: '#07070f', r: 0, div: 6 });
  // Ground, up to the stones.
  for (let i = 0; i < 40; i++) {
    const [a0, a1] = [(i / 40) * 2 * PI, ((i + 1) / 40) * 2 * PI];
    const at = (a: number, r: number): V3 => [SHAFT.x + sin(a) * r, -0.014, SHAFT.y + cos(a) * r];
    g.poly([at(a0, SHAFT.r + 1.5), at(a1, SHAFT.r + 1.5), at(a1, SHAFT.r + 0.1), at(a0, SHAFT.r + 0.1)], [0, 1, 0], { col: mud(), surf: [0.95, 0, 0, 0] });
  }
  // The round one: a ring of stones, and a wall that goes round the back of it.
  const ring = 26;
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * 2 * PI;
    g.at([SHAFT.x + sin(a) * (SHAFT.r + 0.22), -0.06, SHAFT.y + cos(a) * (SHAFT.r + 0.22)], () => g.box(0, 0, 0, 0.58, 0.2, 0.62, { col: worn(tint('#8a7a78', '#5a4a52', rnd()), 0), r: 0.05, div: 0.4 }), { ry: a });
  }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) {
    const [a0, a1] = [PI * 0.72 + (i / 12) * PI * 1.06, PI * 0.72 + ((i + 1) / 12) * PI * 1.06];
    const [y0, y1] = [-j, -j - 1];
    const at = (a: number, y: number): V3 => [SHAFT.x + sin(a) * SHAFT.r, y, SHAFT.y + cos(a) * SHAFT.r];
    const mid = (a0 + a1) / 2;
    e.poly([at(a0, y1), at(a0, y0), at(a1, y0), at(a1, y1)], [-sin(mid), 0, -cos(mid)], { col: (x, y, z) => (sinking(((_x, _y, _z) => tint('#8a7a78', '#5a4a52', ((i * 7 + j * 5) % 9) / 9)) as Col, DOWN) as (...q: number[]) => V3)(x, y, z, 0, 0, 0) });
  }
  for (const [x, y, z, s, c] of [[15.4, -2.6, HOLE.y0 + 0.2, 0.8, '#5fe0ff'], [19.4, -3.4, HOLE.y0 + 0.2, 1.1, '#6ff2cf']] as const) e.at([x, y, z], () => crystal(e, 0, 0, 0, s, c, 0.75), { rx: 1.0 });
  for (const [z, y, s, c] of [[12.6, -2.2, 0.8, '#b06bff'], [16, -3.6, 1.1, '#5fe0ff']] as const) e.at([HOLE.x0 + 0.2, y, z], () => crystal(e, 0, 0, 0, s, c, 0.75), { rz: -1.0 });
  e.at([SHAFT.x - 1.2, -2.4, SHAFT.y - 1.8], () => crystal(e, 0, 0, 0, 0.8, '#b06bff', 0.75), { rx: 0.9, rz: -0.6 });
  // A ladder. It goes down as far as anybody has been.
  for (const s of [-0.24, 0.24]) e.box(18.4 + s, -4.4, HOLE.y0 + 0.34, 0.08, 4.5, 0.08, { col: worn('#a8764a', 0), r: 0.01, div: 0.6 });
  for (let i = 0; i < 12; i++) if (i !== 4 && i !== 9) e.box(18.4, -4.2 + i * 0.37, HOLE.y0 + 0.36, 0.5, 0.06, 0.06, { col: '#a8764a', r: 0 });

  /* ---------- rails ---------- */
  const [x0, z0, x1, z1] = [TRACK.x0, TRACK.y0, TRACK.x1, TRACK.y1];
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as const) {
    const [ux, uz] = [Math.sign(b[0] - a[0]) * 0.6, Math.sign(b[1] - a[1]) * 0.6];
    rails(g, [a[0] + ux, 0, a[1] + uz], [b[0] - ux, 0, b[1] - uz]);
  }
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) {
    g.turned(x, -0.02, z, [[0.78, 0], [0.76, 0.05], [0, 0.06]], { col: (px, _y, pz) => tint('#59607e', '#3f4562', (floor(Math.atan2(px - x, pz - z) * 3) & 1) * 0.5), seg: 26, surf: METAL });
    g.turned(x, 0.03, z, [[0.12, 0], [0.1, 0.04], [0, 0.05]], { col: '#ffcb45', seg: 10, surf: METAL });
  }

  /* ---------- the two walls ---------- */
  const t = kit('town');
  const high = 7.2;
  // Behind the ledge and the terrace there is no wall to see, so it starts where they stop.
  face(t, false, -1, 20.4, 0, LEDGE - 0.3, high, 1.6, stone, 0.05);
  face(t, false, 20.2, W, 0, 0, high, 1.7, stone, 0.05);
  face(t, true, -1, 3.4, 0, LEDGE - 0.3, high, 1.6, stone, 0.05);
  face(t, true, 3, 20.4, 0, TERRACE - 0.3, high, 1.7, stone, 0.05);
  face(t, true, 20.2, 22.2, 0, 0, high, 1.7, stone, 0.05);
  t.box((W - 4) / 2, high - 0.1, -2.2, W + 4, 0.3, 4.2, { col: mottle('#54404a', 0.5, '#2a2030'), r: 0.1, div: 1.4 });
  t.box(-2.2, high - 0.1, 11, 4.2, 0.3, 22, { col: mottle('#54404a', 0.5, '#2a2030'), r: 0.1, div: 1.4 });
  for (let i = 0; i < 60; i++) {
    const left = i % 2;
    const [x, z] = left ? [-3.8 + rnd() * 3.4, rnd() * 22] : [-3 + rnd() * (W + 2), -3.8 + rnd() * 3.4];
    const r = 0.3 + rnd() * 0.75;
    t.turned(x, high, z, [[r, 0], [r * 1.05, r * 0.4], [r * 0.6, r * 0.95], [0, r * 1.1]], { col: stone, seg: 7 });
  }
  // Teeth, from the roof, along the back.
  for (let i = 0; i < 16; i++) {
    const [x, r] = [1.4 + i * 2.2 + rnd(), 0.16 + rnd() * 0.24];
    t.turned(x, high - 0.6 - r * 5, 0.35, [[0, 0], [r * 0.35, r * 1.6], [r, r * 5], [r, r * 5 + 0.3]], { col: stone, seg: 7 });
  }
  const lift = (h: number, fn: () => void) => t.at([0, h, 0], fn);
  for (const x of [22.6, 26.6, 34]) prop(t, x, 0.3, 2, 4.4, false);
  lift(LEDGE, () => { for (const x of [3.4, 9.6]) prop(t, x, 0.3, 2.2, 2, false); });
  lift(TERRACE, () => { for (const z of [10.6, 15.4]) prop(t, 0.3, z, 2.2, 3.2, true); });
  const vein = (pts: V3[]) => {
    t.tube(pts, 0.085, { col: '#ffcf4a', seg: 6, surf: [0.24, 1, 0.16, 0] });
    for (const p of pts) t.at(p, () => t.box(0, -0.12, 0, 0.24, 0.22, 0.24, { col: '#ffd95c', r: 0.04, surf: [0.2, 1, 0.2, 0] }), { ry: p[0], rx: p[1] });
  };
  vein([[1, 6.2, 0.5], [2.2, 6.5, 0.5], [3, 6.2, 0.5]]);
  vein([[23.6, 3.2, 0.5], [24.8, 3.6, 0.52], [25.8, 3.3, 0.5]]);
  vein([[29.4, 5.6, 0.5], [30.6, 6, 0.52], [31.8, 5.7, 0.5]]);
  vein([[0.5, 4.6, 11.4], [0.52, 5.1, 12.2], [0.5, 4.7, 13.4]]);
  vein([[0.5, 5.4, 17.4], [0.5, 5.9, 18.2], [0.5, 5.6, 19.2]]);
  for (const [x, y, z, s, c] of [[20.8, 4.6, 0.5, 0.7, '#6ff2cf'], [33.4, 5.6, 0.5, 0.7, '#5fe0ff'], [0.5, 5.8, 7.4, 0.7, '#b06bff'], [0.5, 2.4, 21.2, 0.6, '#5fe0ff']] as const) t.at([x, y, z], () => crystal(t, 0, 0, 0, s, c), { rx: z > 0.6 ? 0 : 1.1, rz: z > 0.6 ? -1.1 : 0 });
  // The name of the place, over the ledge.
  const name = 'FOOLS GOLD';
  const long = t.width(name, 0.86);
  t.box(14.6, 5.4, 0.62, long + 0.9, 1.4, 0.16, { col: (x, y, z) => tint('#a8764a', '#6a4430', 0.6 * speck(x * 0.4, y * 5, z, 3)), r: 0.04, div: 0.3 });
  t.neon(name, 14.6 - long / 2, 5.68, 0.74, 0.86, '#ffcf4a', 0.062, 0.7);
  for (const s of [-1, 1]) t.at([14.6 + s * (long / 2 + 0.2), 6.1, 0.72], () => {
    for (const q of [-1, 1]) t.at([0, 0, 0.02], () => {
      t.box(0, -0.5, 0, 0.06, 1, 0.05, { col: '#7a4e32', r: 0.01 });
      t.box(0, 0.4, 0, 0.62, 0.1, 0.06, { col: '#c7cff2', r: 0.03, surf: METAL });
    }, { rz: q * 0.7 });
  });
  const warm = ['#ffd58a', '#ffc46b'];
  bulbs(t, [0.6, 6.6, 0.7], [10.4, 6.6, 0.7], 14, 0.4, warm);
  bulbs(t, [18.8, 6.4, 0.7], [27, 6.2, 0.7], 13, 0.5, warm);
  bulbs(t, [27, 6.2, 0.7], [35.4, 6, 0.7], 13, 0.5, warm);
  bulbs(t, [0.7, 5.8, 4], [0.7, 5.6, 12], 12, 0.4, warm);
  bulbs(t, [0.7, 5.6, 12], [0.7, 5.6, 19.6], 12, 0.4, warm);

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  floors(f, MINE);
  // The mouths of the tunnel, and what they are held up with.
  for (const z of [3.08, 19.96]) {
    f.box(7.5, TERRACE - 0.3, z, 3, 0.3, 0.22, { col: worn('#9a6640', 0), r: 0.03 });
    f.box(6.14, 0, z, 0.26, TERRACE - 0.3, 0.26, { col: worn('#8a5a38', 0.4), r: 0.03 });
  }
  for (let i = 0; i < 4; i++) f.turned(6.2, 1.9, 5 + i * 4.2, [[0, 0], [0.09, 0.06], [0.08, 0.2], [0, 0.26]], { col: '#ffd58a', seg: 8, surf: lit(1) });
  // The office, inside: a counter, scales, and a sign about credit.
  f.box(12.4, 0, 25.2, 2.4, 0.9, 0.7, { col: worn('#8a5a3a', 0.3), r: 0.03 });
  f.box(12.4, 0.88, 25.2, 2.6, 0.08, 0.86, { col: worn('#b8804f', 0), r: 0.02 });
  f.turned(12.2, 0.96, 25.2, [[0.16, 0], [0.04, 0.05], [0.03, 0.4], [0, 0.42]], { col: '#ffcf4a', seg: 10, surf: GOLD });
  for (const s of [-1, 1]) f.turned(12.2 + s * 0.3, 1.1 + s * 0.06, 25.2, [[0, 0], [0.13, 0.02], [0.14, 0.05]], { col: '#ffcf4a', seg: 10, surf: GOLD });
  f.box(12.2, 1.34, 25.2, 0.7, 0.03, 0.03, { col: '#ffcf4a', r: 0, surf: GOLD });
  // A lift shaft with no shaft, a chute with no bottom, and a hatch.
  f.at([12, LEDGE, 1.5], () => {
    f.turned(0, -0.02, 0, [[0.98, 0], [0.98, 0.16], [0.74, 0.16], [0.72, 0.02], [0, 0.021]], { col: (x, y) => (Math.hypot(x, 0) < 0.72 && y < 0.05 ? '#0a0812' : '#8a93b8'), seg: 22, surf: METAL });
    for (let i = 0; i < 5; i++) f.at([0, 0.012, 0], () => f.box(0, 0, 0.3 + i * 0.001, 0.12, 0.004, 0.3, { col: '#ffcb45', r: 0 }), { ry: i * 1.257 });
  });
  f.at([28.2, 0, 18.7], () => {
    f.turned(0, 0, 0, [[0.78, 0], [0.76, 0.07], [0.6, 0.07], [0.58, 0.02], [0, 0.02]], { col: (x, _y, z) => (Math.hypot(x, z) < 0.6 ? '#0a0812' : '#6a4632'), seg: 20 });
    for (const s of [-0.2, 0.2]) f.box(s, 0, -0.35, 0.06, 1.1, 0.06, { col: worn('#a8764a', 0), r: 0.01 });
    for (let i = 0; i < 3; i++) f.box(0, 0.3 + i * 0.3, -0.35, 0.42, 0.05, 0.05, { col: '#a8764a', r: 0 });
  });
  // Out of here, eventually: the mouth of the chute, halfway up the ledge.
  f.at([12.2, 1.1, 3.02], () => {
    f.turned(0, 0, 0, [[0.6, 0], [0.62, 0.2], [0.48, 0.2], [0.46, 0.04], [0, 0.04]], { col: (x, y) => (Math.hypot(x, y) < 0.46 ? '#0a0812' : '#8a93b8'), seg: 20, surf: METAL });
  }, { rx: PI / 2 });
  // The grotto is why anybody dug any further.
  for (const [x, z, s, c] of [[27.3, 13.9, 1.2, '#6ff2cf'], [31.6, 19, 1.3, '#b06bff'], [27, 17.9, 0.7, '#5fe0ff'], [31.5, 13.9, 0.9, '#5fe0ff'], [30.6, 19.2, 0.6, '#ff8ac0']] as const) crystal(f, x, 0, z, s, c, 0.7);
  for (let i = 0; i < 30; i++) f.box(30 + sin(i * 2.4) * 0.19 * Math.sqrt(i), 0, 16.4 + cos(i * 2.4) * 0.19 * Math.sqrt(i), 0.16, 0.05 + 0.05 * (i % 3), 0.14, { col: tint('#ffd95c', '#e0a02c', rnd()), r: 0.03, surf: GOLD });
  // The canary. It is a good judge.
  f.at([26.3, 2.2, 13.9], () => {
    f.turned(0, 0, 0, [[0.2, 0], [0.22, 0.04], [0.05, 0.05]], { col: '#d8a63f', seg: 12, surf: GOLD });
    for (let i = 0; i < 8; i++) f.tube([[0.2 * sin(i * 0.785), 0.03, 0.2 * cos(i * 0.785)], [0.2 * sin(i * 0.785), 0.36, 0.2 * cos(i * 0.785)], [0, 0.52, 0]], 0.01, { col: '#d8a63f', seg: 3, surf: GOLD });
    f.turned(0, 0.12, 0, [[0, 0], [0.08, 0.04], [0.07, 0.12], [0.05, 0.18], [0, 0.22]], { col: '#ffe04a', seg: 9 });
    f.turned(0.05, 0.27, 0.05, [[0, 0], [0.02, 0.01], [0, 0.03]], { col: '#ff8a2e', seg: 5 });
  });
  // The wire.
  const { a, b: end } = MINE_GIGS.rides![0]!;
  f.box(a[0], LEDGE, a[1], 0.18, 2.1, 0.18, { col: worn('#8a5a38', 0), r: 0.02 });
  f.box(end[0], 0, end[1], 0.18, 3, 0.18, { col: worn('#8a5a38', 0.3), r: 0.02 });
  t.tube(Array.from({ length: 12 }, (_, i) => [a[0] + ((end[0] - a[0]) * i) / 11, a[2] + 1.55 + ((end[2] - a[2]) * i) / 11 - 0.5 * sin((i / 11) * PI), a[1] + ((end[1] - a[1]) * i) / 11] as V3), 0.024, { col: '#c7cff2', seg: 4, surf: METAL });
  Object.assign(parts, movers(MINE));
  Object.assign(parts, { prop_barrel: barrel(), prop_rock: rock(), prop_ore: ore(), prop_lamp: lantern(), prop_lever: plunger() });

  /* ---------- and past it ---------- */
  const far = kit('far');
  const deep = 8;
  far.box(W / 2, -deep - 0.4, D / 2, 150, 0.4, 150, { col: (x, _y, z) => tint('#0f0e1f', '#241c30', speck(x, 0, z, 0.3)), r: 0, div: 5 });
  // Other caves, other lanterns, other people with the same idea.
  for (let i = 0; i < 84; i++) {
    const q = rnd();
    const [x, z] = q < 0.5 ? [-14 + rnd() * (W + 40), D + 3 + rnd() * 24] : [W + 3 + rnd() * 26, -12 + rnd() * (D + 26)];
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
  return finish('mine', parts, ['slab_0', 'slab_1', 'slab_2', 'slab_3', 'prop_barrel', 'prop_rock', ...MINE.flatMap((p, i) => (p.look === 'door' ? [`slab_${i}`] : []))]);
}
