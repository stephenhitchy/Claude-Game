import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { reseed, rnd } from './city.ts';
import { truss } from './district.ts';
import { floors, mottle, movers, worn } from './floors.ts';
import type { Part } from './glb.ts';
import { Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** The Building Site: The Corner, after the builders moved in and lost interest. The shops behind are The Corner's own. */
export function yard(): Part[] {
  reseed(5150);
  const { layout, gigs, w: W } = MAPS.yard;
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const g = kit('ground');
  // Mud, where there used to be pavement. It stops at the road, because the road is somebody else's problem.
  const mud = (x: number, z: number, w: number, d: number) => {
    const n = 26;
    for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) {
      const [u, v] = [(i + 0.5) / n - 0.5, (j + 0.5) / 10 - 0.5];
      // Ragged round the edge.
      if (abs(u) + 0.03 * sin(j * 2.3 + x) > 0.48 || abs(v) + 0.05 * sin(i * 1.7 + z) > 0.47) continue;
      g.box(x + u * w, -0.05, z + v * d, w / n + 0.004, 0.056 + 0.006 * speck(i, 0, j, 1), d / 10 + 0.004, { col: (px, _y, pz) => {
        const rut = Math.min(abs(((pz + 0.3 * sin(px * 0.8)) % 1.9) - 0.4), abs(((pz + 0.3 * sin(px * 0.8)) % 1.9) - 1.0));
        return tint(tint(tint('#8a6f58', '#a58a6c', 0.6 * speck(px, 0, pz, 3)), '#5c4738', 0.5 * speck(px, 2, pz, 9)), '#4a382e', 0.55 * smooth(0.16, 0.06, rut));
      }, r: 0, div: 0.2, surf: [0.95, 0, 0, 0] });
    }
  };
  mud(11.4, 3.1, 11.6, 3.2);
  mud(9.2, 11, 16.6, 3.4);
  for (let i = 0; i < 70; i++) {
    const [x, z] = [2 + rnd() * 15, rnd() < 0.4 ? 2 + rnd() * 2.6 : 9.6 + rnd() * 3];
    const r = 0.03 + rnd() * 0.05;
    g.turned(x, 0.004, z, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.7]], { col: tint('#b9a48c', '#6d5a50', rnd()), seg: 5 });
  }
  for (const [x, z, ry, n, l] of [[6.2, 3.7, 0.05, 4, 2.6], [12.4, 10.3, -0.2, 4, 2], [6.6, 10.9, 0.3, 5, 1.9]] as const) g.at([x, 0.012, z], () => {
    for (let i = 0; i < n; i++) g.box(0.06 * sin(i * 3), 0, (i - n / 2) * 0.26, l - 0.2 * rnd(), 0.026, 0.23, { col: worn(tint('#c98a50', '#8f5c3c', rnd()), 0), r: 0.008, div: 0.5 });
  }, { ry });
  const stripe = (x: number, z: number, w: number, d: number, col: string, y = 0.012, ry = 0) => g.at([x, y, z], () => g.box(0, -0.014, 0, w, 0.016, d, { col: mottle(col, 0.4), r: 0, div: 0.24 }), { ry });
  // Round where the lift comes down, and along where the girder goes.
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    stripe(14.95 - 1.05 + 0.18 + i * 0.35, 1.7 + s * 1.05, 0.35, 0.15, i % 2 ? '#1c2142' : '#ffcb45');
    stripe(14.95 + s * 1.05, 1.7 - 1.05 + 0.18 + i * 0.35, 0.15, 0.35, i % 2 ? '#1c2142' : '#ffcb45');
  }
  for (const [x, z] of [[1.9, 9.8], [5.3, 4.4], [16.9, 12.4]] as const) for (const s of [-1, 1]) stripe(x, z, 0.8, 0.12, '#ff5d3a', 0.014, s * 0.78);
  for (const [x, z, r] of [[8.4, 10.7, 0.5], [14.2, 10.5, 0.45], [9, 3.5, 0.45]] as const) g.poly(Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * 2 * PI;
    const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
    return [x + sin(a) * q, 0.018, z + Math.cos(a) * q * 0.7] as V3;
  }), [0, 1, 0], { col: '#2c2a4c', surf: [0.04, 0.3, 0, 0] });

  const f = kit('floors');
  floors(f, layout);
  Object.assign(parts, movers(layout));

  /* ---------- the crane everything is hanging from ---------- */
  const ball = gigs?.ball;
  if (ball) {
    const c = kit('crane');
    const y = ball.rope + 0.5;
    const [mx, mz] = [-2.4, ball.y];
    // The mast stands behind the shops on the left, and the arm goes over the lot.
    truss(c, [mx, 3.2, mz], [mx, y + 1.6, mz], 0.3, '#ffcb45');
    truss(c, [mx - 2.6, y + 0.2, mz], [W - 2.4, y + 0.2, mz], 0.24, '#ffcb45');
    for (const x of [-2.6, 6.2, 12.4]) c.tube([[mx, y + 1.6, mz], [mx + (x < 0 ? x : x - mx), y + 0.45, mz]], 0.02, { col: '#c7cff2', surf: METAL, seg: 4 });
    c.box(mx - 2.4, y - 0.7, mz, 0.9, 0.8, 0.7, { col: '#5d6796', r: 0.04 });
    c.box(mx + 0.5, y - 0.75, mz + 0.3, 0.8, 0.86, 0.8, { col: '#e8453c', r: 0.08 });
    c.box(mx + 0.5, y - 0.45, mz + 0.71, 0.62, 0.42, 0.02, { col: '#ffd58a', r: 0, surf: lit(0.7) });
    c.box(ball.x, y - 0.1, mz, 0.6, 0.18, 0.62, { col: '#4a5288', r: 0.03, surf: METAL });
    c.turned(mx, y + 1.9, mz, [[0, 0], [0.12, 0.06], [0, 0.2]], { col: '#ff4a5e', seg: 8, surf: lit(1) });
    c.turned(W - 2.4, y + 0.5, mz, [[0, 0], [0.1, 0.05], [0, 0.17]], { col: '#ff4a5e', seg: 8, surf: lit(1) });
  }
  return finish('yard', parts);
}
