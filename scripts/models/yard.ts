import { rideAt } from '../../src/shared/sim/movement.ts';
import { BUS, DOGHOUSE, PRESSED, SHREDDER, YARD, YARD_GIGS } from '../../src/shared/sim/chaos/yard.ts';
import { dog, dogAsleep, lever, magnet, press, teeth } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { truss } from './district.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import './floors3.ts';
import { pancake } from './floors4.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { outline } from './shape.ts';
import { tower } from './town.ts';

/** The Scrapyard: a small building site that bought the land next door, and what they keep on it. */
const W = 36, D = 28, DOWN = 5;
const CARS = ['#c9566b', '#4a8ad0', '#ffb13b', '#3f9f8c', '#8a7ac8', '#e8e0d0', '#d8705a', '#5a8f5a', '#6f9fc8', '#8a4f3a', '#a8603a'];
const under = (y: number) => 0.74 * smooth(-0.8, -DOWN, y);

export function yard(): Part[] {
  reseed(5150);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(YARD, W, D);

  /* ---------- the ground, most of which is oil ---------- */
  const g = kit('ground');
  const dirt: Col = (x, _y, z) => {
    const old = smooth(18.8, 17.8, x) * smooth(13.4, 12.6, z);
    const c = tint(tint('#7d7078', '#97898c', 0.7 * speck(x, 0, z, 2.2)), tint('#8f7458', '#a88c6c', 0.7 * speck(x, 0, z, 2.4)), old);
    // Round and round the post, as far as the chain goes.
    const r = hypot(x - DOGHOUSE.x, z - DOGHOUSE.y);
    const worn = smooth(DOGHOUSE.chain + 0.5, DOGHOUSE.chain - 0.3, r);
    const rut = smooth(0.35, 0.1, abs(r - DOGHOUSE.chain + 0.35));
    const oil = smooth(0.62, 0.8, speck(x, 5, z, 0.8)) * (1 - worn) * (1 - old);
    const tread = (1 - worn) * (1 - old) * smooth(0.16, 0.05, abs(abs(z - 21.7 + 0.3 * sin(x * 0.5)) - 0.55));
    return tint(tint(tint(c, '#b0946a', 0.75 * worn), '#6f5638', 0.6 * rut), '#35304a', 0.5 * max(oil, 0.8 * tread));
  };
  lay(g, 0, 0, W, D, 0, 0.5, 0.5, () => dirt, { flat: true, gap: 0, sink: 0, div: 0.6, surf: [0.95, 0, 0, 0], skip: shape.skip });
  const clear = (x: number, z: number, m = 0.3) => shape.solid(x - m, z - m) && shape.solid(x + m, z + m) && !YARD.some((p) => p.size && !p.pit && (p.z ?? 0) < 0.3 && abs(x - p.x) < p.size.w / 2 + 0.15 && abs(z - p.y) < p.size.d / 2 + 0.15);
  // The bed of the press, which has seen things, all of them flat.
  lay(g, PRESSED.x - 1.5, PRESSED.y - 1.4, 3, 3.6, 0.014, 0.75, 0.72, () => mottle(tint('#6a7096', '#565b80', rnd()), 0.4, '#8a4f3a'), { flat: true, gap: 0.02, sink: 0.004, div: 0.5, surf: METAL });
  const stripe = (x: number, z: number, w: number, d: number, col: string, y = 0.02, ry = 0) => g.at([x, y, z], () => g.box(0, -0.014, 0, w, 0.016, d, { col: mottle(col, 0.4), r: 0, div: 0.24 }), { ry });
  for (let i = 0; i < 10; i++) stripe(PRESSED.x - 1.35 + i * 0.3, 17.2, 0.3, 0.2, i % 2 ? '#1c2142' : '#ffcb45');
  // Round where the lift comes down, and round anything else that would rather you did not.
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    stripe(14.95 - 1.05 + 0.18 + i * 0.35, 1.7 + s * 1.05, 0.35, 0.15, i % 2 ? '#1c2142' : '#ffcb45');
    stripe(14.95 + s * 1.05, 1.7 - 1.05 + 0.18 + i * 0.35, 0.15, 0.35, i % 2 ? '#1c2142' : '#ffcb45');
  }
  for (let i = 0; i < 20; i++) for (const z of [SHREDDER.y0 - 0.14, SHREDDER.y1 + 0.14]) stripe(SHREDDER.x0 + 0.15 + i * 0.3, z, 0.3, 0.22, i % 2 ? '#1c2142' : '#ff8a3c');
  // Under the magnet, painted by somebody who had watched it work.
  const m = YARD_GIGS.magnet!;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * PI;
    if (i % 4 < 3) stripe(m.way[0][0] + sin(a) * m.r, m.way[0][1] + cos(a) * m.r, 0.42, 0.13, '#8fb4ff', 0.016, a);
  }
  for (const [x, z] of [[1.9, 9.8], [5.3, 4.4], [16.9, 12.4], [32.4, 19.2]] as const) for (const s of [-1, 1]) stripe(x, z, 0.8, 0.12, '#ff5d3a', 0.014, s * 0.78);
  for (let i = 0; i < 420; i++) {
    const [x, z] = [rnd() * W, rnd() * D];
    if (!clear(x, z, 0.2)) continue;
    const r = 0.03 + rnd() * 0.06;
    const what = i % 7;
    if (what < 3) g.turned(x, 0, z, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.7]], { col: tint('#a89a9c', '#5d5464', rnd()), seg: 5 });
    else if (what === 3) g.at([x, 0.005, z], () => g.box(0, 0, 0, 0.16 + rnd() * 0.3, 0.03, 0.1 + rnd() * 0.14, { col: worn(pick(CARS), 0.4), r: 0.005, surf: METAL }), { ry: rnd() * 6, rz: (rnd() - 0.5) * 0.2 });
    else if (what === 4) g.turned(x, 0.004, z, [[0.05, 0], [0.07, 0.012], [0.05, 0.03], [0, 0.03]], { col: '#c7cff2', seg: 6, surf: METAL });
    else if (what === 5 && i % 3 === 0) g.turned(x, 0, z, [[0.17, 0.0], [0.3, 0.02], [0.33, 0.07], [0.3, 0.14], [0.17, 0.15], [0.15, 0.07]], { col: tint('#34344a', '#4c4c66', rnd()), seg: 12 });
    else if (i % 5 === 0 && clear(x, z, 0.6)) g.poly(Array.from({ length: 16 }, (_, q) => {
      const a = (q / 16) * 2 * PI;
      const e = (0.3 + rnd() * 0.05) * (1 + 0.25 * sin(a * 3 + x) + 0.1 * sin(a * 5));
      return [x + sin(a) * e * 1.2, 0.012, z + cos(a) * e * 0.8] as V3;
    }), [0, 1, 0], { col: tint('#2c2a4c', pick(['#5a3a6a', '#3a5a6a', '#6a5a3a']), 0.4), surf: [0.04, 0.4, 0, 0] });
  }

  /* ---------- what is under it, which is more of the same ---------- */
  const e = kit('edge');
  for (const s of shape.sides) {
    const len = s.to - s.from;
    e.at(s.face ? [s.at, 0, s.to] : [s.from, 0, s.at], () => {
      const n = max(1, Math.round(len / 1.9));
      const w = len / n;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * w;
        e.box(u, -DOWN, -0.55, w + 0.02, DOWN - 0.02, 0.5, { col: (x, y, z) => tint(tint('#4a3f4a', '#2f2838', speck(x, y, z, 2)), '#141028', under(y)), r: 0, div: 1.4 });
        for (let r = 0; r < 8; r++) {
          const [y, h] = [-0.12 - (r + 1) * 0.6, 0.58];
          const col = pick(CARS);
          // Doors, wings, bonnets. All the way down.
          e.box(u + (rnd() - 0.5) * 0.14, y, -0.16 + rnd() * 0.12, w - 0.06, h * 0.52, 0.5, { col: (_x, yy) => tint(tint(col, '#6a3f38', 0.35), '#141028', under(yy)), r: r < 3 ? 0.04 : 0, div: 2, surf: GLOSS });
          e.box(u + (rnd() - 0.5) * 0.2, y + h * 0.5, -0.24, w * 0.7, h * 0.24, 0.5, { col: tint('#1c1a30', '#141028', under(y)), r: 0 });
          e.box(u + (rnd() - 0.5) * 0.2, y + h * 0.72, -0.18 + rnd() * 0.08, w - 0.2, h * 0.24, 0.5, { col: tint(tint(col, '#8a4f3a', 0.3), '#141028', under(y)), r: r < 2 ? 0.03 : 0 });
          if (r < 5) for (const q of [-0.3, 0.3]) if (rnd() < 0.6) e.at([u + q * w, y + 0.15, 0.32], () => e.turned(0, 0, 0, [[0.1, 0], [0.1, 0.02], [0, 0.03]], { col: tint(pick(['#ffe9ae', '#e8485e', '#c7cff2']), '#141028', under(y)), seg: 6, surf: rnd() < 0.12 ? lit(0.8) : GLOSS }), { rx: PI / 2 });
        }
      }
      if (len > 1.2) e.box(len / 2, -0.12, -0.1, len, 0.12, 0.34, { col: worn('#6a5f68', 0.3), r: 0.02, div: 0.7 });
    }, { ry: s.face ? PI / 2 : 0 });
  }

  /* ---------- corrugated iron, and opinions ---------- */
  const t = kit('town');
  const sheets = (len: number, signs: ReadonlyArray<readonly [string, number, number, string, number]>) => {
    const n = Math.round(len / 0.95);
    for (let i = 0; i < n; i++) {
      const [x, h, col] = [((i + 0.5) * len) / n, 2.5 + rnd() * 0.5, tint(pick(['#8f8ca4', '#7a8a9c', '#a07a6c', '#8a94a8']), '#8a4f3a', 0.3 * rnd())];
      t.box(x, 0, -0.14, len / n - 0.01, h, 0.05, { col: (px, y, z) => tint(col, '#6a3828', 0.55 * smooth(0.5, 0.8, speck(px, y * 0.4, z, 3)) + 0.35 * smooth(0.5, 0, y)), r: 0, div: 0.6, surf: [0.6, 0.35, 0, 0] });
      for (let q = 0; q < 5; q++) t.box(x - len / n / 2 + ((q + 0.5) * len) / n / 5, 0.02, -0.1, 0.07, h - 0.05, 0.05, { col: tint(col, '#ffffff', 0.12), r: 0, surf: [0.6, 0.35, 0, 0] });
    }
    for (let u = 0.6; u < len; u += 2.8) t.box(u, 0, -0.26, 0.12, 2.9, 0.12, { col: '#4a3a3a', r: 0.01 });
    // Wire along the top, for keeping people out, or something in.
    t.tube(Array.from({ length: Math.round(len * 5) }, (_, i) => [i / 5, 3.05 + 0.13 * sin(i * 1.9), -0.14 + 0.13 * cos(i * 1.9)] as V3).filter((p) => p[0] < len), 0.014, { col: '#c7cff2', seg: 3, surf: METAL });
    for (const [text, u, y, col, size] of signs) {
      const w = t.width(text, size);
      t.box(u + w / 2, y - size * 0.5, -0.04, w + 0.5, size * 2, 0.06, { col: '#22203a', r: 0.02 });
      t.neon(text, u, y, 0.02, size, col, size * 0.075);
    }
  };
  t.at([0, 0, 0], () => sheets(33.75, [['EVERYTHING MUST GO', 20.2, 1.5, '#ffcb45', 0.62]]));
  t.at([0, 0, 20], () => sheets(20, [['SCRAP', 1.4, 1.55, '#ff5d5d', 0.8], ['MIND THE DOG', 7.4, 1.3, '#6ff2cf', 0.42]]), { ry: PI / 2 });

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  floors(f, YARD);
  Object.assign(parts, movers(YARD));
  // The bus has not had wheels since they needed the wheels. It has bricks.
  for (const x of [BUS.x0 + 1.6, BUS.x1 - 1.9]) f.at([x, 0, BUS.y1 + 0.02], () => {
    f.box(0, 0, 0.05, 1.05, 0.2, 0.18, { col: '#1a1730', r: 0.02 });
    for (let i = 0; i < 2; i++) f.box(-0.2 + i * 0.42, 0, 0.13, 0.36, 0.14, 0.2, { col: worn('#b8604a', 0.3), r: 0.015 });
  });
  f.at([BUS.x1 + 0.13, 0, (BUS.y0 + BUS.y1) / 2], () => {
    // Its face. It used to be pleased to see you.
    f.box(0, 0.05, 0, 0.1, 0.3, 2.9, { col: '#1c1a30', r: 0.03 });
    for (const s of [-1, 1]) f.at([0.06, 0.66, s * 1.1], () => f.turned(0, 0, 0, [[0.19, 0], [0.17, 0.05], [0, 0.07]], { col: '#ffe9ae', seg: 14, surf: lit(0.95) }), { rz: -PI / 2 });
    f.box(0.02, 0.5, 0, 0.05, 0.3, 1.2, { col: '#3a3f5c', r: 0.02, surf: METAL });
  });
  f.at([16.72, 0.62, BUS.y1 + 0.135], () => f.neon('BUS 13', 0, 0, 0, 0.24, '#1c1a30', 0.028, 0));
  // His dinner, his other dinner, and somebody's shoe.
  f.turned(9.2, 0, 16.6, [[0.34, 0], [0.38, 0.12], [0.32, 0.13], [0.28, 0.05], [0, 0.05]], { col: '#4a8ad0', seg: 18, surf: GLOSS });
  for (let i = 0; i < 6; i++) f.turned(9.2 + 0.16 * sin(i * 1.05), 0.05, 16.6 + 0.16 * cos(i * 1.05), [[0.07, 0], [0.06, 0.05], [0, 0.07]], { col: '#8a5a3a', seg: 7 });
  for (const [x, z, a] of [[10.2, 19.4, 0.4], [15, 16.2, 2], [13.6, 20.2, 1.2]] as const) f.at([x, 0.05, z], () => {
    f.at([0, 0, 0], () => f.turned(0, -0.22, 0, [[0.045, 0], [0.045, 0.44]], { col: '#f4ead0', seg: 7 }), { rz: PI / 2 });
    for (const s of [-1, 1]) for (const q of [-1, 1]) f.turned(s * 0.24, -0.05, q * 0.055, [[0, 0], [0.065, 0.04], [0.065, 0.08], [0, 0.12]], { col: '#f4ead0', seg: 8 });
  }, { ry: a });
  f.post(DOGHOUSE.x, 0, DOGHOUSE.y, 0.09, 0.07, 0.34, { col: '#8d97c8', seg: 9, surf: METAL });
  f.turned(DOGHOUSE.x, 0.3, DOGHOUSE.y, [[0, 0], [0.13, 0.03], [0.13, 0.09], [0, 0.13]], { col: '#c7cff2', seg: 12, surf: METAL });
  // In the office on stilts: a kettle, a calendar, and a view of everybody.
  f.at([21.25, 2.4, 18.72], () => {
    f.box(0, 0.3, 0, 1.1, 0.5, 0.05, { col: '#ffd58a', r: 0.02, surf: lit(0.7) });
    f.box(0, 0.3, 0.02, 0.05, 0.5, 0.05, { col: '#2a3a6a', r: 0 });
  });
  f.box(22, 5.0, 17.3, 0.08, 0.7, 0.08, { col: '#3a4276', r: 0, surf: METAL });
  // Wires, and what holds them up.
  for (const r of YARD_GIGS.rides!) {
    t.tube(Array.from({ length: 16 }, (_, i) => {
      const p = rideAt(r, false, i / 15);
      return [p.x, p.z + 1.55, p.y] as V3;
    }), 0.022, { col: '#dfe6ff', seg: 4, surf: METAL });
    for (const [x, z, y] of [r.a, r.b]) t.box(x, max(0, y - 0.5), z, 0.1, min(2.3, y + 1.6), 0.1, { col: '#3a4276', r: 0.015, surf: METAL });
  }

  /* ---------- everything that hangs off something ---------- */
  Object.assign(parts, {
    prop_dog: dog(), prop_dog_asleep: dogAsleep(), prop_magnet: magnet(), prop_press: press(PRESSED.w, PRESSED.d), prop_lever: lever(), prop_spin_teeth: teeth(1.25, 6),
  });
  const c = kit('crane');
  const ball = YARD_GIGS.ball!;
  const y = ball.rope + 0.5;
  const [mx, mz] = [-2.4, ball.y];
  truss(c, [mx, -DOWN, mz], [mx, y + 1.6, mz], 0.3, '#ffcb45');
  truss(c, [mx - 2.6, y + 0.2, mz], [15.6, y + 0.2, mz], 0.24, '#ffcb45');
  for (const x of [-2.6, 6.2, 12.4]) c.tube([[mx, y + 1.6, mz], [mx + (x < 0 ? x : x - mx), y + 0.45, mz]], 0.02, { col: '#c7cff2', surf: METAL, seg: 4 });
  c.box(mx - 2.4, y - 0.7, mz, 0.9, 0.8, 0.7, { col: '#5d6796', r: 0.04 });
  c.box(mx + 0.5, y - 0.75, mz + 0.3, 0.8, 0.86, 0.8, { col: '#e8453c', r: 0.08 });
  c.box(mx + 0.5, y - 0.45, mz + 0.71, 0.62, 0.42, 0.02, { col: '#ffd58a', r: 0, surf: lit(0.7) });
  c.box(ball.x, y - 0.1, mz, 0.6, 0.18, 0.62, { col: '#4a5288', r: 0.03, surf: METAL });
  c.turned(mx, y + 1.9, mz, [[0, 0], [0.12, 0.06], [0, 0.2]], { col: '#ff4a5e', seg: 8, surf: lit(1) });
  // The rail the magnet runs on, from the pile to the press and back again.
  const [a, z] = [m.way[0], m.way[1]];
  const [dx, dz] = [(z[0] - a[0]) / hypot(z[0] - a[0], z[1] - a[1]), (z[1] - a[1]) / hypot(z[0] - a[0], z[1] - a[1])];
  const top = m.z + 3.5;
  truss(c, [a[0] - dx * 9.6, top + 0.2, a[1] - dz * 9.6], [z[0] + dx * 1.4, top + 0.2, z[1] + dz * 1.4], 0.2, '#e8485e');
  truss(c, [a[0] - dx * 9.6, 0, a[1] - dz * 9.6], [a[0] - dx * 9.6, top + 1, a[1] - dz * 9.6], 0.2, '#e8485e');
  // The frame of the press, holding up the part that is not holding itself up.
  for (const s of [-1, 1]) c.box(PRESSED.x + s * 1.7, 2.2, PRESSED.y - 1.4, 0.3, 3.4, 0.3, { col: worn('#c9566b', 0.3), r: 0.02, div: 0.8, surf: METAL });
  c.box(PRESSED.x, 5.5, PRESSED.y - 1.4, 3.9, 0.4, 0.4, { col: worn('#c9566b', 0.3), r: 0.03, div: 0.8, surf: METAL });
  c.box(PRESSED.x, 5.5, PRESSED.y - 0.6, 0.9, 0.42, 1.7, { col: worn('#8a94c4', 0.3), r: 0.03, div: 0.8, surf: METAL });

  /* ---------- everything else that did not go ---------- */
  const far = kit('far');
  far.box(W / 2, -DOWN - 0.3, D / 2, 150, 0.3, 150, { col: (x, _y, zz) => tint('#2f2838', '#443a48', speck(x, 0, zz, 0.4)), r: 0, div: 3.4 });
  for (let i = 0; i < 120; i++) {
    const [x, zz] = [-10 + rnd() * (W + 26), -10 + rnd() * (D + 26)];
    if (x > -1.6 && zz > -1.6 && x < W + 1 && zz < D + 1) continue;
    const n = 1 + floor(rnd() * 5);
    far.at([x, -DOWN, zz], () => {
      for (let q = 0; q < n; q++) {
        const col = tint(pick(CARS), '#1a1430', 0.45);
        far.box((rnd() - 0.5) * 0.2, q * 0.7, 0, 2.2, 0.38, 1.15, { col, r: 0 });
        far.box(0, q * 0.7 + 0.36, 0, 1.6, 0.32, 1, { col: '#17132a', r: 0 });
        far.box(0, q * 0.7 + 0.6, 0, 2, 0.1, 1.05, { col, r: 0 });
      }
    }, { ry: rnd() < 0.5 ? 0.05 : PI / 2 });
  }
  far.at([-6, -DOWN, 9], () => { for (let i = 0; i < 9; i++) pancake(far, i * 0.95, 2.3, 1.2, 0.95, pick(CARS)); }, { ry: 0.3 });
  for (let i = -9; i < 14; i++) for (let q = -9; q < 13; q++) {
    const [x, zz] = [W / 2 + (i - 2) * 6 + 0.6, D / 2 + (q - 2) * 6 + 0.6];
    const out = max(-x, -zz, x - W, zz - D);
    if (out < 9 || out > 27 || rnd() < 0.1) continue;
    tower(far, x, zz, 3.8 + rnd() * 1.4, 3.8 + rnd() * 1.4, -DOWN, 5 + rnd() * 6, min(0.55, 0.12 + out / 60));
  }
  return finish('yard', parts, ['prop_dog', 'prop_dog_asleep', 'prop_magnet', 'prop_spin_teeth', ...YARD.flatMap((p, i) => (p.gives?.topples ? [`slab_${i}`] : []))]);
}
