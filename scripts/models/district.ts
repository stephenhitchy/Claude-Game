import { BACKDROPS, FLOOR } from '../../src/client/plan.ts';
import { DISTRICT } from '../../src/shared/sim/chaos/district.ts';
import { pick, pipe, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, planks, worn } from './floors.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { bulbs, house, rail, tower } from './town.ts';

/**
 * The Roost District past where The Strip stops: plaza, garage floor, market,
 * building site, and the road going on. It fits round The Strip's own art.
 */
const W = 40, D = 32, R0 = 5.2, R1 = 8.8, END = 42.4;

export function district(): Part[] {
  reseed(3131);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());

  /* ---------- underfoot ---------- */
  const g = kit('ground');
  const stone = () => mottle(tint(tint('#7d7b9c', '#9a96b4', rnd()), pick(['#a08aa8', '#7f8bb0', '#9c9690']), 0.3), 0.26, '#4a4668');
  const o = { bond: true, sink: 0.012, div: 0.7 };
  lay(g, 30, 0, W - 30, R0 - 0.2, 0, 1.5, 1.6, stone, o);
  lay(g, 32, R1 + 0.2, W - 32, 12.4, 0, 1.5, 1.5, stone, { ...o, skip: (x, z, a, b) => x - a > 33.1 && z - b > 12.1 && z + b < 20.3 });
  lay(g, 0, 20.4, 15.4, 0.7, 0, 1.5, 0.7, stone, o);
  lay(g, 30, R1 + 0.2, 2, 14.4, 0, 1, 1.5, stone, o);
  lay(g, 30.1, 23.4, 1.5, 8.5, 0, 1.5, 1.2, stone, o);
  lay(g, 15.2, 22.6, 16.2, 0.8, 0, 1.5, 0.8, stone, o);
  for (const [x, z, w, d] of [[(30 + W) / 2, R0 / 2, W - 30, R0], [(30 + W) / 2, (R1 + D) / 2, W - 30, D - R1], [15, (20.4 + D) / 2, 30, D - 20.4]] as const) g.box(x, -0.42, z, w, 0.32, d, { col: '#3a4274', r: 0, div: 1.5 });
  for (const z of [R0 - 0.1, R1 + 0.1]) for (let i = 0; i < 9; i++) g.box(30.6 + i * 1.17, -0.14, z, 1.14, 0.145, 0.19, { col: z > 6 && i > 3 && i < 7 ? '#d6a53a' : tint('#b9b4cc', '#a29dbb', rnd()), r: 0.045, div: 0.5, surf: [0.7, 0, 0, 0] });
  const tar: Col = (x, _y, z) => tint(tint('#3d3b58', '#504d6e', 0.5 * speck(x, 1, z, 22) + 0.3 * speck(x, 1, z, 5)), '#2c2a46', 0.45 * smooth(0.55, 0.25, abs((((z - R0) % 1.8) + 1.8) % 1.8 - 0.9)));
  g.box((32.4 + END) / 2, -0.3, (R0 + R1) / 2, END - 32.4, 0.215, R1 - R0, { col: tar, r: 0, div: 0.3, surf: [0.62, 0, 0, 0] });
  const mark = (x: number, z: number, w: number, d: number, col: string, y = 0.006, ry = 0) => g.at([x, y, z], () => g.box(0, -0.014, 0, w, 0.016, d, { col: mottle(col, 0.45), r: 0, div: 0.24 }), { ry });
  for (let x = 33.2; x < END - 0.6; x += 1.6) mark(x, (R0 + R1) / 2, 0.82, 0.11, '#f3d583', -0.079);

  // The plaza: rings of stone round a floor nobody has ever danced on well.
  const [cx, cz] = [FLOOR.x + (FLOOR.cols * FLOOR.size) / 2, FLOOR.y + (floor(FLOOR.rows) * FLOOR.size) / 2];
  const [hx, hz] = [(FLOOR.cols * FLOOR.size) / 2 + 0.24, (floor(FLOOR.rows) * FLOOR.size) / 2 + 0.24];
  lay(g, 0.2, 21, 14.9, 10.8, 0.004, 0.9, 0.9, (i, n) => {
    const [x, z] = [0.65 + i * 0.93, 21.45 + n * 0.9];
    const star = floor(hypot(x - cx, z - cz) * 0.9 + 0.35 * cos(Math.atan2(z - cz, x - cx) * 8)) % 2;
    return mottle(tint(star ? '#9d8fd0' : '#6f64a6', pick(['#ffffff', '#4a3f80', '#c98fc0']), rnd() * 0.16), 0.24, '#37305f');
  }, { sink: 0.008, div: 0.5, surf: [0.55, 0, 0, 0], skip: (x, z, a, b) => abs(x - cx) + a < hx && abs(z - cz) + b < hz });
  g.box(cx, -0.04, cz, hx * 2, 0.046, hz * 2, { col: '#140f30', r: 0.01, div: 0.6, surf: GLOSS });
  for (const s of [-1, 1]) {
    g.box(cx, -0.02, cz + s * hz, hx * 2 + 0.16, 0.062, 0.16, { col: '#e0a93f', r: 0.02, div: 0.6, surf: METAL });
    g.box(cx + s * hx, -0.02, cz, 0.16, 0.062, hz * 2, { col: '#e0a93f', r: 0.02, div: 0.6, surf: METAL });
    for (let i = 0; i < 16; i++) g.turned(cx - hx + 0.2 + (i * (hx * 2 - 0.4)) / 15, 0.03, cz + s * hz, [[0.04, 0], [0.034, 0.02], [0, 0.024]], { col: i % 2 ? '#ffd58a' : '#ff9ec2', seg: 6, surf: lit(1) });
    for (let i = 0; i < 14; i++) g.turned(cx + s * hx, 0.03, cz - hz + 0.2 + (i * (hz * 2 - 0.4)) / 13, [[0.04, 0], [0.034, 0.02], [0, 0.024]], { col: i % 2 ? '#7ff0ff' : '#ff9ec2', seg: 6, surf: lit(1) });
  }

  // Under the garage: tarmac, oil, and a queue for a lift that has no queue.
  g.box(24, -0.05, 16.5, 15.9, 0.054, 12.2, { col: (x, _y, z) => tint(tint('#464a74', '#565c8a', 0.55 * speck(x, 1, z, 20) + 0.3 * speck(x, 1, z, 4)), '#2c3058', 0.6 * smooth(0.72, 0.9, speck(x, 5, z, 1.3))), r: 0.01, div: 0.34, surf: [0.66, 0, 0, 0] });
  for (let i = 0; i < 6; i++) mark(17.6 + i * 1.5, 19.2, 0.08, 1.9, '#e8ecff');
  for (let i = 0; i < 4; i++) mark(26.7 + i * 1.2, 16, 0.08, 1.9, '#e8ecff');
  for (const [x, z, ry] of [[20, 12.6, 0], [24.6, 12.4, 0], [24, 19.6, PI]] as const) {
    mark(x, z, 1.2, 0.13, '#f3d583', 0.007, ry);
    for (const s of [-1, 1]) g.at([x, 0.007, z], () => g.at([0.5, 0, s * 0.14], () => g.box(0, -0.014, 0, 0.44, 0.016, 0.12, { col: '#f3d583', r: 0 }), { ry: s * 0.75 }), { ry });
  }
  // The hole the lift lives in, and how much it does not want you there.
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    mark(22.15 + i * 0.4, 15.6 + s * 1.68, 0.4, 0.17, i % 2 ? '#1c2142' : '#ffcb45');
    if (i < 8) mark(23.75 + s * 1.88, 14.15 + i * 0.4, 0.17, 0.4, i % 2 ? '#1c2142' : '#ffcb45');
  }
  for (const [x, z, r] of [[19.2, 15.4, 0.6], [27.6, 13, 0.5], [22.4, 21.4, 0.55], [12.4, 21.9, 0.5], [33.2, 10.8, 0.6]] as const) g.poly(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * 2 * PI;
    const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
    return [x + sin(a) * q, 0.009, z + cos(a) * q * 0.7] as V3;
  }), [0, 1, 0], { col: '#232a55', surf: [0.04, 0.3, 0, 0] });

  // The market: boards over whatever was here before.
  g.at([22.7, 0, 27.6], () => planks(g, 14.6, 8.4, 0.006, true, 0.46));
  for (const [x, z, w, d] of [[22.7, 23.4, 14.7, 0.12], [22.7, 31.8, 14.7, 0.12], [15.4, 27.6, 0.12, 8.4], [30, 27.6, 0.12, 8.4]] as const) g.box(x, -0.06, z, w, 0.076, d, { col: '#7a4f34', r: 0.015, div: 0.8 });
  g.box(26.4, 0.004, 28.9, 1.6, 0.012, 1.1, { col: (x, _y, z) => (abs(x - 26.4) > 0.68 || abs(z - 28.9) > 0.43 ? '#e0a93f' : tint('#b3264f', '#4f3a9a', floor((x + z) * 4) & 1 ? 0.7 : 0.1)), r: 0, div: 0.1, surf: [0.95, 0, 0, 0] });
  // The building site: mud, tracks through it, planks over the worst of it.
  g.box(35.7, -0.05, 26.6, 8.2, 0.056, 10.4, { col: (x, _y, z) => {
    const rut = min2(abs(((z + 0.4 * sin(x * 0.7)) % 3.4) - 0.7), abs(((z + 0.4 * sin(x * 0.7)) % 3.4) - 1.5));
    return tint(tint(tint('#8a6f58', '#a58a6c', 0.6 * speck(x, 0, z, 3)), '#5c4738', 0.5 * speck(x, 2, z, 9)), '#4a382e', 0.6 * smooth(0.2, 0.08, rut));
  }, r: 0.02, div: 0.16, surf: [0.95, 0, 0, 0] });
  for (let i = 0; i < 90; i++) {
    const [x, z] = [31.8 + rnd() * 7.8, 21.6 + rnd() * 10];
    const r = 0.03 + rnd() * 0.05;
    g.turned(x, 0.002, z, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.7]], { col: tint('#b9a48c', '#6d5a50', rnd()), seg: 5 });
  }
  for (const [x, z, ry, n] of [[33.4, 24.6, 0.3, 5], [36.6, 23, -0.15, 4], [32.6, 30.6, 0.05, 4]] as const) g.at([x, 0.006, z], () => {
    for (let i = 0; i < n; i++) g.box(0.05 * sin(i * 3), 0, (i - n / 2) * 0.26, 2.0 - 0.2 * rnd(), 0.026, 0.23, { col: worn(tint('#c98a50', '#8f5c3c', rnd()), 0), r: 0.008, div: 0.5 });
  }, { ry });
  for (const [x, z] of [[34, 22.4], [38.6, 30.8]] as const) for (const s of [-1, 1]) mark(x, z, 0.9, 0.13, '#ff5d3a', 0.012, s * 0.78);

  /* ---------- where it stops ---------- */
  const e = kit('edge');
  const brickish = (x: number, y: number, z: number) => {
    const row = floor(y / 0.16);
    return tint('#56508e', '#6e5f9c', speck(floor((x + z) / 0.36 + (row & 1) * 0.5), row, 2, 1));
  };
  const dirt: Col = (x, y, z) => (y > -0.42 ? '#7c88be' : y > -0.62 ? '#4b5590' : tint(brickish(x, y, z), '#171c3c', 0.35 * smooth(-0.6, -2.2, y)));
  e.box(W / 2 - 1.95, -2.5, D - 0.06, W + 3.9, 2.38, 0.18, { col: dirt, r: 0, div: 0.34 });
  e.box(W - 0.06, -2.5, R0 / 2, 0.18, 2.38, R0, { col: dirt, r: 0, div: 0.34 });
  e.box(W - 0.06, -2.5, (R1 + D) / 2, 0.18, 2.38, D - R1, { col: dirt, r: 0, div: 0.34 });
  e.box((W + END) / 2, -0.72, (R0 + R1) / 2, END - W, 0.42, R1 - R0 + 0.1, { col: '#4b5590', r: 0.03, div: 0.5 });
  for (let i = 0; i < 8; i++) {
    e.box(1 + i * 5.4, -2.5, D + 0.08, 0.5, 2.1, 0.24, { col: dirt, r: 0.03, div: 0.5 });
    if (i < 5) e.box(W + 0.08, -2.5, 10 + i * 5, 0.24, 2.1, 0.5, { col: dirt, r: 0.03, div: 0.5 });
  }
  e.at([0, -1.85, D + 0.03], () => {
    for (const [x, col] of [[3.6, '#ffb45c'], [14.4, '#7fe0ff'], [20, '#ff9d5c'], [31, '#ffd58a'], [36.2, '#ff9ec2']] as const) {
      e.box(x, -0.06, 0, 1.5, 0.86, 0.06, { col: '#c0cbf5', r: 0.02 });
      e.box(x, 0, 0.03, 1.36, 0.74, 0.03, { col, r: 0, surf: lit(0.4) });
      for (const s of [-0.34, 0, 0.34]) e.box(x + s, 0, 0.05, 0.04, 0.74, 0.02, { col: '#c0cbf5', r: 0 });
    }
  });
  pipe(e, [[6, -0.95, D + 0.1], [12.6, -0.95, D + 0.1], [12.8, -1.15, D + 0.1], [12.8, -2.5, D + 0.1]], 0.075, '#a86f55');
  pipe(e, [[22, -2.3, D + 0.1], [22, -1.1, D + 0.1], [22.2, -0.9, D + 0.1], [39.6, -0.9, D + 0.1]], 0.06, '#7c86b8');
  rail(e, 0.05, D - 0.05, W - 0.05, D - 0.05);
  rail(e, W - 0.05, 0.1, W - 0.05, R0 - 0.15);
  rail(e, W - 0.05, R1 + 0.15, W - 0.05, D - 0.05);

  /* ---------- behind it ---------- */
  const t = kit('town');
  const trims = ['#cfe0ff', '#ffd9b8', '#cfeee6', '#ffd9b8'];
  BACKDROPS.forEach((b, i) => {
    const left = b.x < 0;
    house(t, {
      x: b.x, z: b.y, w: b.w, d: b.d, h: b.h, col: b.color, trim: trims[i]!, storeys: b.rows, left, brick: i === 1 || i === 3, balconies: i === 0, shutters: i === 2 ? '#ffc857' : undefined,
      gaps: i < 2 ? [[0, -1]] : [[0, -1], ...(i === 2 ? [[1, 0], [1, 1], [1, 2]] as const : [[1, 2], [1, 3], [1, 4]] as const)],
      on: ([['tank', 'vents'], ['vents', 'chimney'], ['aerial', 'tank'], ['washing', 'chimney']] as const)[i]!.slice() as never,
    });
  });
  // The kitchen breathes out here.
  t.box(33.4, 2.7, 0.3, 0.5, 0.42, 0.9, { col: '#8f97c4', r: 0.03, surf: METAL });
  pipe(t, [[33.4, 2.9, 0.1], [33.4, 4.3, 0.12], [33.4, 5.2, -0.3]], 0.2, '#a9b2dc');
  t.box(36.9, 3.05, 0.06, 2.6, 0.6, 0.1, { col: '#2a0d28', r: 0.04 });
  t.neon('SLICE', 36.9 - t.width('SLICE', 0.38) / 2, 3.16, 0.13, 0.38, '#ffd23f', 0.03);
  // Backstage. A frame, a curtain, and more lamps than the wiring can take.
  t.at([0.06, 0, 26.3], () => {
    const [half, top] = [3.7, 4.3];
    for (let i = 0; i < 26; i++) {
      const u = -half + 0.2 + (i * (half * 2 - 0.4)) / 25;
      t.box(u, 1.2, 0.02 + 0.05 * abs(sin(i * 1.7)), 0.31, 2.7, 0.1, { col: (_x, y) => tint(i % 2 ? '#8f1f5a' : '#b32a6c', '#2a0d28', smooth(2.6, 1.2, y) * 0.6), r: 0.045, div: 0.5, surf: [0.7, 0, 0.03, 0] });
    }
    for (const s of [-1, 1]) truss(t, [s * half, 1.2, 0.2], [s * half, top, 0.2]);
    truss(t, [-half, top, 0.2], [half, top, 0.2]);
    for (let i = 0; i < 9; i++) {
      const u = -half + 0.6 + (i * (half * 2 - 1.2)) / 8;
      t.at([u, top - 0.34, 0.34], () => {
        t.post(0, 0, 0, 0.12, 0.1, 0.24, { col: '#20264f', seg: 10 });
        t.turned(0, -0.03, 0, [[0, 0], [0.15, 0.0], [0.12, 0.05], [0, 0.05]], { col: ['#ff5fa8', '#4fc3ff', '#ffd45c', '#5ff2c0'][i % 4]!, seg: 12, surf: lit(1) });
      }, { rx: 0.5 });
    }
    const long = t.width('ENCORE', 0.62);
    t.neon('ENCORE', -long / 2, 2.7, 0.2, 0.62, '#ff5fa8', 0.05);
    t.neon('ENCORE', -long / 2, 2.7, 0.16, 0.62, '#4a1238', 0.085, 0.05);
  }, { ry: PI / 2 });
  // Strings of lamps from the plaza's wall to its corners, over everybody's heads.
  for (const [z0, z1] of [[20.8, 22.4], [30.2, 31.8]] as const) bulbs(t, [0.12, 3, z0], [0.12, 3, z1], 5, 0.3);

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  floors(f, DISTRICT);
  // Under the garage's two decks there are lights, some of which work.
  for (const [x, z] of [[19.2, 12.2], [28, 12.6], [28, 18.4], [19.2, 18.6]] as const) for (const s of [0, 1]) if (!(s && x < 25 && z > 13)) f.box(x, s ? 4.5 : 2.12, z, 1.2, 0.035, 0.14, { col: '#eef4ff', r: 0, surf: lit(0.9) });
  Object.assign(parts, movers(DISTRICT));

  const far = kit('far');
  for (const [x, z, w, d, h] of [[31, -8.6, 4, 3.8, 6.2], [36, -8.2, 4, 3.6, 5.2], [41.4, -8.6, 4, 3.8, 6.6], [41.6, -3.8, 3.6, 4.2, 4.4], [-9, 20.6, 4, 4, 5.8], [-9.4, 26, 4, 4, 4.8], [-9, 31.4, 4, 3.8, 6], [-4, 33.2, 3.4, 3.4, 2.2]] as const) tower(far, x, z, w, d, 0, h, 0.2);
  return finish('district', parts);
}
const min2 = (a: number, b: number) => (a < b ? a : b);
/** Two rails and a zigzag, from here to there. */
export function truss(k: Kit, a: V3, b: V3, r = 0.13, col = '#c7cff2'): void {
  const up = abs(b[1] - a[1]) > abs(b[0] - a[0]);
  const off: V3[] = up ? [[-r, 0, -r], [r, 0, -r], [-r, 0, r], [r, 0, r]] : [[0, -r, -r], [0, r, -r], [0, -r, r], [0, r, r]];
  for (const q of off) k.tube([[a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]]], 0.024, { col, seg: 5, surf: METAL });
  const n = Math.max(2, Math.round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.34));
  const at = (i: number, s: number): V3 => {
    const u = i / n;
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + r];
    return up ? [p[0] + s * r, p[1], p[2]] : [p[0], p[1] + s * r, p[2]];
  };
  for (let i = 0; i < n; i++) k.tube([at(i, i % 2 ? 1 : -1), at(i + 1, i % 2 ? -1 : 1)], 0.016, { col, seg: 4, surf: METAL });
}
