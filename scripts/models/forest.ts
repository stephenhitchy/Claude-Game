import { CROWN, FOREST, ROAD, TEMPLE } from '../../src/shared/sim/chaos/forest.ts';
import { barrel, flytrap, flytrapShut, jungleTree, torch } from './beasts.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, lay, mottle, movers, worn } from './floors.ts';
import './floors2.ts';
import './floors3.ts';
import { outline } from './shape.ts';
import { handle } from './beasts2.ts';
import type { Part } from './glb.ts';
import { type Col, GOLD, Kit, lit } from './kit.ts';
import { finish } from './place.ts';
import { abs, blend, cos, egg, floor, max, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { bulbs } from './town.ts';

/** The Understory: everything green, a good deal of it moving, and what the gorge is full of. */
const W = 36, D = 30, DOWN = 9;
const earth: Col = (x, y, z) => {
  const band = floor((y + 0.4 * sin(x * 0.7 + z)) / 0.55) & 1;
  return tint(tint(tint('#6a4c3c', '#54403a', band * 0.7), '#8a6a50', 0.4 * speck(x, y, z, 3)), '#5f8f4a', 0.85 * smooth(-0.75, -0.05, y + 0.3 * sin(x * 2.3 + z * 1.7)));
};
const sinking = (deep: number): Col => (x, y, z) => tint((earth as (...a: number[]) => V3)(x, y, z, 0, 0, 0), '#0b2a2c', 0.92 * smooth(-0.8, -deep * 0.9, y));
function face(k: Kit, right: boolean, from: number, to: number, at: number, y0: number, y1: number, size: number, col: Col, soft = 0.13): void {
  const [n, m] = [max(1, Math.round((to - from) / size)), max(1, Math.round((y1 - y0) / (size * 0.72)))];
  const [du, dy] = [(to - from) / n, (y1 - y0) / m];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const [u, y, out] = [from + (i + 0.5 + (j % 2 ? 0.22 : -0.1)) * du, y0 + j * dy, 0.32 * rnd()];
    const [w, h] = [du * (0.96 + 0.3 * rnd()), dy * (1 + 0.2 * rnd())];
    right ? k.box(at - 0.45 + out, y, u, 1, h, w, { col, r: soft, div: 0.8 }) : k.box(u, y, at - 0.45 + out, w, h, 1, { col, r: soft, div: 0.8 });
  }
}
/** A leaf from a to b, folded down the middle. */
function leaf(k: Kit, x: number, y: number, z: number, ry: number, long: number, wide: number, lift: number, col: string | V3): void {
  k.at([x, y, z], () => {
    const n = 4;
    const at = (q: number, s: number): V3 => {
      const u = q / n;
      return [s * wide * sin(Math.min(1, u * 1.1 + 0.04) * PI) ** 0.8, lift * sin(u * 2.4) * long - abs(s) * wide * 0.3, u * long];
    };
    for (let q = 0; q < n; q++) for (const s of [-1, 1]) {
      const pts: V3[] = s > 0 ? [at(q, 0), at(q, 1), at(q + 1, 1), at(q + 1, 0)] : [at(q, -1), at(q, 0), at(q + 1, 0), at(q + 1, -1)];
      const c = tint(col, '#12403c', 0.3 * (1 - q / n) + (s > 0 ? 0.1 : 0));
      k.poly(pts.slice().reverse(), [0, 1, 0], { col: c, surf: [0.5, 0, 0.02, 0] });
      k.poly(pts, [0, 1, 0], { col: c, surf: [0.5, 0, 0.02, 0] });
    }
  }, { ry });
}
const GREENS = ['#3f9a5a', '#57b05f', '#2f8a5a', '#7ac05a', '#3a8f70'];
const fern = (k: Kit, x: number, y: number, z: number, s: number, n = 7): void => {
  for (let i = 0; i < n; i++) leaf(k, x, y, z, (i / n) * 2 * PI + x, s * (0.8 + 0.3 * rnd()), s * 0.17, 0.4, pick(GREENS));
};
/** The sort of tree other trees live on. */
function giant(k: Kit, x: number, z: number, r: number, h: number): void {
  const bark: Col = (px, y, pz) => tint(tint('#5f4838', '#3a2e30', 0.6 * abs(sin(Math.atan2(px - x, pz - z) * 6 + 0.4 * sin(y)))), '#5f8f4a', 0.75 * smooth(0.6, 0.8, speck(px, y, pz, 1.1)));
  k.turned(x, 0, z, [[r * 1.5, 0], [r * 1.12, 0.4], [r, 1.4], [r * 0.92, h * 0.7], [r * 1.05, h]], { col: bark, seg: 18 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI + x;
    k.tube([[x + sin(a) * r * 0.9, 1.5, z + cos(a) * r * 0.9], [x + sin(a) * r * 1.35, 0.5, z + cos(a) * r * 1.35], [x + sin(a) * r * 1.9, -0.05, z + cos(a) * r * 1.9]], r * 0.17, { col: bark, seg: 7 });
  }
  for (let i = 0; i < 9; i++) {
    const [a, d] = [i * 2.4, r * (0.5 + 0.75 * Math.sqrt(i))];
    const q = r * (1.25 + 0.5 * rnd());
    const c = pick(GREENS);
    k.turned(x + sin(a) * d, h - 0.5 + 0.3 * sin(i * 1.7), z + cos(a) * d, [[q * 0.5, 0], [q, q * 0.22], [q * 0.94, q * 0.5], [q * 0.55, q * 0.8], [0, q * 0.9]], { col: (px, y, pz) => tint(tint(c, '#12403c', 0.55 * smooth(h + q * 0.5, h - 0.4, y)), '#c8e07a', 0.24 * smooth(0.55, 0.8, speck(px, y, pz, 3))), seg: 11, surf: [0.8, 0, 0, 0] });
  }
  // Shelves of fungus, and vines nobody should pull.
  for (let i = 0; i < 4; i++) k.turned(x + r * 0.7, 1 + i * 0.55, z + r * 0.72, [[0, 0], [0.24, 0.02], [0.3, 0.08], [0, 0.12]], { col: pick(['#ffb13b', '#ff8a6b', '#ffd45c']), seg: 9, surf: [0.5, 0, 0.12, 0] });
}
const vine = (k: Kit, a: V3, l: number): void => {
  k.tube(Array.from({ length: 6 }, (_, i) => [a[0] + 0.12 * sin(i * 1.4 + a[0]), a[1] - (l * i) / 5, a[2] + 0.1 * cos(i * 1.7)] as V3), 0.028, { col: '#4f8a48', seg: 5 });
  for (let i = 1; i < l * 2.2; i++) leaf(k, a[0], a[1] - i * 0.44, a[2], i * 2.1, 0.3, 0.08, 0.2, pick(GREENS));
};
/** Small ones. They light up at night, to be rude to the big ones. */
const glowcaps = (k: Kit, x: number, y: number, z: number, col: string, n = 5): void => {
  for (let i = 0; i < n; i++) {
    const [a, d, s] = [i * 2.4, 0.13 * Math.sqrt(i), 0.6 + 0.6 * rnd()];
    k.post(x + sin(a) * d, y, z + cos(a) * d, 0.026 * s, 0.02 * s, 0.17 * s, { col: '#f0e6d8', seg: 6, r: 0 });
    k.turned(x + sin(a) * d, y + 0.15 * s, z + cos(a) * d, [[0.03, 0], [0.1 * s, 0.02], [0.08 * s, 0.07 * s], [0, 0.11 * s]], { col, seg: 9, surf: lit(0.7) });
  }
};

const canopy = (k: Kit, x: number, y: number, z: number, r: number, n = 9): void => {
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * 2.4 + x, r * (0.35 + 0.55 * Math.sqrt(i))];
    const q = r * (1 + 0.4 * rnd());
    const c = pick(GREENS);
    k.turned(x + sin(a) * d, y - 0.4 + 0.3 * sin(i * 1.7), z + cos(a) * d, [[q * 0.5, 0], [q, q * 0.22], [q * 0.94, q * 0.5], [q * 0.55, q * 0.8], [0, q * 0.9]], { col: (px, py, pz) => tint(tint(c, '#12403c', 0.55 * smooth(y + q * 0.5, y - 0.4, py)), '#c8e07a', 0.24 * smooth(0.55, 0.8, speck(px, py, pz, 3))), seg: 11, surf: [0.8, 0, 0, 0] });
  }
};

export function forest(): Part[] {
  reseed(2716);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(FOREST, W, D);

  /* ---------- the ground, on both sides of it ---------- */
  const g = kit('ground');
  // Where people have walked: from the camp to the log, along the river, and up to the temple door.
  const trails: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
    [[5, 26], [4.6, 20], [3.6, 15], [3.6, 8.2], [8, 8], [14, 7.8], [18, 11], [22, 13.8], [26.7, 14], [26.7, 11.5]],
    [[24, 16], [24, 14]], [[24, 21.6], [19, 22], [11, 22.2], [6, 23]], [[24, 21.6], [30, 22], [34, 22.4]], [[9.2, 8.2], [9.2, 6]],
  ];
  const inPath = (x: number, z: number) => {
    let best = 9;
    for (const t of trails) for (let i = 0; i + 1 < t.length; i++) {
      const [[ax, az], [bx, bz]] = [t[i]!, t[i + 1]!];
      const l = (bx - ax) ** 2 + (bz - az) ** 2;
      const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
      best = Math.min(best, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u));
    }
    return best;
  };
  const inTemple = (x: number, z: number) => x > TEMPLE.x0 && x < TEMPLE.x1 && z > 0.6 && z < TEMPLE.y1;
  const turf: Col = (x, _y, z) => {
    const c = tint(tint('#3a7a52', '#5a9f58', 0.6 * speck(x, 0, z, 2) + 0.3 * speck(x, 1, z, 9)), '#2a5a4a', 0.5 * smooth(0.6, 0.8, speck(x, 4, z, 1.2)));
    return tint(c, tint('#8f7050', '#a88860', speck(x, 2, z, 5)), smooth(0.85, 0.5, inPath(x, z) + 0.18 * sin(x * 3 + z * 2)));
  };
  const o = { flat: true, gap: 0, thick: 0.1, sink: 0, div: 0.34, surf: [0.94, 0, 0, 0] as [number, number, number, number], skip: (x: number, z: number, a: number, b: number) => shape.skip(x, z, a, b) || (inTemple(x - a, z) && inTemple(x + a, z) && inTemple(x, z - b) && inTemple(x, z + b)) };
  lay(g, 0, 0, W, D, 0, 0.5, 0.5, () => turf, { ...o, div: 0.6 });
  // Inside, it is stone, and somebody has swept it.
  lay(g, 20, 0.5, 13.5, 10.5, 0, 1, 1, () => {
    const c = pick(['#7f8f7a', '#74846f', '#8a9a84']);
    return (x, _y, z) => tint(tint(c, '#2a3a38', 0.4 * speck(x, 0, z, 3)), '#5f8f4a', 0.5 * smooth(0.62, 0.8, speck(x, 3, z, 1.7)));
  }, { flat: true, gap: 0.03, sink: 0.008, div: 0.5, surf: [0.85, 0, 0, 0] });
  const clear = (x: number, z: number) => shape.solid(x - 0.3, z - 0.3) && shape.solid(x + 0.3, z + 0.3) && shape.solid(x, z) && !inTemple(x, z) && !FOREST.some((p) => p.size && !p.pit && (p.z ?? 0) < 0.2 && abs(x - p.x) < p.size.w / 2 + 0.25 && abs(z - p.y) < p.size.d / 2 + 0.25);
  for (let i = 0; i < 560; i++) {
    const [x, z] = [0.3 + rnd() * (W - 0.6), 0.3 + rnd() * (D - 0.6)];
    if (!clear(x, z)) continue;
    const q = inPath(x, z);
    if (q < 0.6) {
      if (i % 3 === 0) g.turned(x, 0, z, [[0.07, 0], [0.06, 0.03], [0, 0.045]], { col: tint('#b8a48a', '#7a6a5a', rnd()), seg: 6 });
    } else if (i % 5 === 0) for (let b = 0; b < 5; b++) g.at([x + 0.07 * sin(b * 2), 0, z + 0.07 * cos(b * 2)], () => g.turned(0, 0, 0, [[0.022, 0], [0.014, 0.12], [0, 0.22]], { col: pick(GREENS), seg: 4 }), { rz: 0.3 * sin(b * 3), rx: 0.3 * cos(b * 3) });
    else if (i % 5 === 1) for (let b = 0; b < 5; b++) g.turned(x + 0.09 * sin((b / 5) * 6.28), 0.005, z + 0.09 * cos((b / 5) * 6.28), [[0, 0], [0.05, 0.02], [0, 0.045]], { col: pick(['#ff9ec2', '#ffd45c', '#b99bff', '#ffffff']), seg: 6, surf: [0.7, 0, 0.08, 0] });
    else if (i % 5 === 2) for (let b = 0; b < 3; b++) leaf(g, x, 0.01, z, rnd() * 6.28, 0.3, 0.1, 0.05, pick(['#8a6a3a', '#a8803f', '#6a7a3f']));
    else if (i % 10 === 3) glowcaps(g, x, 0, z, pick(['#6ff2cf', '#5fe0ff', '#b06bff']), 4);
  }
  for (let i = 0; i < 18; i++) {
    const x = 7.6 + i * 0.72;
    if (x < 20) fern(g, x, 0, 0.2 + 0.2 * rnd(), 0.6 + 0.3 * rnd(), 6);
  }

  /* ---------- the river, and everywhere else the ground stops ---------- */
  const e = kit('edge');
  for (const s of shape.sides) {
    face(e, s.face === 1, s.from - 0.1, s.to + 0.1, s.at - 0.2, s.outer ? -7.5 : -DOWN, -0.06, s.outer ? 1.9 : 1.5, sinking(DOWN), 0.05);
    for (let u = s.from + 0.5; u < s.to - 0.3; u += 1.1 + rnd() * 0.5) {
      const p = (y: number, off: number): V3 => (s.face ? [s.at + off, y, u] : [u, y, s.at + off]);
      const kind = floor(rnd() * 4);
      if (kind < 2) {
        const [x, y, z] = p(0.02, 0.34);
        vine(e, [x, y, z], 1 + rnd() * 2.2);
      } else if (kind === 2) {
        const [x, y, z] = p(-0.25 - rnd() * 1.6, 0.3);
        fern(e, x, y, z, 0.62, 6);
      } else {
        const [x, y, z] = p(-1 - rnd() * 1.8, 0.42);
        glowcaps(e, x, y, z, pick(['#6ff2cf', '#5fe0ff', '#b06bff']), 4);
      }
    }
  }
  // Water, a long way down, going the way it is going.
  const run: Col = (x, _y, z) => tint(tint('#1f6a7a', '#3f9aa8', speck(x * 0.5, 0, z * 1.4, 2)), '#dff8ff', 0.8 * smooth(0.66, 0.84, speck(x * 0.6, 7, z * 1.8, 3)));
  e.box(17, -DOWN - 0.1, 15, 44, 0.1, 16, { col: run, r: 0, div: 0.6, surf: [0.16, 0.05, 0.08, 0] });
  for (let i = 0; i < 30; i++) {
    const [ax, az, w, d] = pick([[0, 9, 13, 5], [8.5, 14, 4.5, 7], [13, 16.5, 23, 4.5]] as Array<[number, number, number, number]>);
    const [x, z, r] = [ax + rnd() * w, az + 0.6 + rnd() * (d - 0.8), 0.7 + rnd() * 1.1];
    e.turned(x, -DOWN + 0.5 + rnd() * 1.4, z, [[0, 0], [r * 0.8, r * 0.1], [r, r * 0.26], [r * 0.7, r * 0.46], [0, r * 0.55]], { col: tint('#2f7a78', '#5fb0a0', rnd() * 0.6), seg: 12, surf: [0.9, 0, 0.1, 0] });
  }
  // It arrives from the left, all at once.
  const water: Col = (x, y, z) => tint(tint('#4fb0d8', '#e8fbff', smooth(0.42, 0.78, speck(x * 0.2, y * 0.14, z, 4.4)) * 0.9), '#ffffff', 0.6 * smooth(-DOWN + 2.4, -DOWN + 0.4, y));
  const fall = (face: 0 | 1, u0: number, wide: number, top: (q: number) => readonly [out: number, y: number], bottom: number): void => {
    for (let i = 0; i < 18; i++) for (let q = 0; q < 18; q++) {
      const [a, b] = [top(i / 18), top((i + 1) / 18)];
      const [s0, s1] = [u0 + (q * wide) / 18, u0 + ((q + 1) * wide) / 18];
      const at = ([out, y]: readonly [number, number], s: number): V3 => (face ? [out, max(bottom, y), s] : [s, max(bottom, y), out]);
      e.poly(face ? [at(b, s1), at(b, s0), at(a, s0), at(a, s1)] : [at(b, s0), at(b, s1), at(a, s1), at(a, s0)], face ? [0.88, 0.47, 0] : [0, 0.47, 0.88], { col: water, surf: [0.12, 0.05, 0.16, 0] });
    }
  };
  fall(1, 9.6, 3.8, (u) => [-1.9 + 0.9 * u ** 0.55, 3.4 - (3.4 + DOWN) * u ** 1.5], -DOWN);
  e.box(-3.2, 3.2, 11.5, 2.8, 0.2, 3.9, { col: '#6fc4e6', r: 0, surf: [0.1, 0.05, 0.12, 0] });
  for (let i = 0; i < 16; i++) e.turned(-0.8 + rnd() * 1.4, -DOWN + 0.6, 9.8 + rnd() * 3.6, [[0.5, 0], [0.55, 0.2], [0.3, 0.5], [0, 0.6]], { col: tint('#f4ffff', '#a8dce8', rnd() * 0.5), seg: 9, surf: [0.5, 0, 0.2, 0] });

  /* ---------- behind it all ---------- */
  const t = kit('town');
  const bank: Col = (x, y, z) => tint((earth as (...a: number[]) => V3)(x, y - 2.6, z, 0, 0, 0), '#23483c', 0.3);
  face(t, false, -4, W, -0.5, 0, 2.3, 1.7, bank, 0.05);
  face(t, true, -0.5, 9.3, -0.5, 0, 2.6, 1.7, bank, 0.05);
  face(t, true, 13.8, 28, -0.5, 0, 2.2, 1.7, bank, 0.05);
  t.box((W - 4) / 2, 2, -2.7, W + 4, 0.4, 4.2, { col: mottle('#3f7a50', 0.5, '#1f4a40'), r: 0.1, div: 1.4 });
  t.box(-2.8, 2.2, 2.6, 4, 0.4, 13.2, { col: mottle('#3f7a50', 0.5, '#1f4a40'), r: 0.1, div: 1.4 });
  t.box(-2.8, 1.9, 21, 4, 0.4, 14.4, { col: mottle('#3f7a50', 0.5, '#1f4a40'), r: 0.1, div: 1.4 });
  for (const [x, z, r, h] of [[9.4, -2.8, 1, 8.2], [18.4, -2.9, 1.1, 8.8], [24.6, -2.4, 0.85, 7.4], [30.4, -2.8, 1.05, 8.4], [35, -2.3, 0.8, 7], [-2.7, 7, 0.8, 7], [-2.6, 15.8, 0.9, 7], [-2.8, 20.6, 0.8, 6.6], [-2.6, 25.8, 0.95, 7.4]] as const) giant(t, x, z, r, h);
  for (let i = 0; i < 44; i++) {
    const left = i % 3 === 0;
    const [x, z] = left ? [-1 - rnd() * 1.4, pick([rnd() * 8.6, 14.6 + rnd() * 13])] : [rnd() * W, -1 - rnd() * 1.4];
    fern(t, x, left && z > 14 ? 2.25 : 2.35, z, 0.9 + 0.7 * rnd(), 7);
    if (i % 4 === 0) glowcaps(t, x + 0.4, 2.35, z + 0.5, pick(['#6ff2cf', '#5fe0ff', '#b06bff']), 6);
  }
  for (let i = 0; i < 19; i++) vine(t, [1 + i * 1.85, 2.3, 0.12], 0.9 + rnd() * 1.1);
  const lights = ['#ffd58a', '#7ff0c0', '#ffe9ae'];
  bulbs(t, [7, ROAD + 1.6, 4.5], [12.4, ROAD + 1.6, 4.5], 11, 0.5, lights);
  bulbs(t, [17, ROAD + 1.6, 4.3], [20.1, ROAD + 1.4, 4.3], 7, 0.35, lights);

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  floors(f, FOREST);
  // The big trees do not stop where you do.
  canopy(f, 3.6, 7.7, 4.4, 1.7, 10);
  canopy(f, 14.6, 6.7, 2.6, 1.4, 8);
  canopy(f, 2.4, 4.2, 22.8, 1, 6);
  // What holds the road up, where there is no tree to do it.
  for (const [x, z, h] of [[6.8, 6.8, ROAD], [1.2, 6.8, ROAD], [12.6, 4.8, ROAD], [16.8, 4.8, ROAD], [9.8, 3.9, ROAD], [6.8, 2.8, CROWN], [1.2, 2.8, CROWN]] as const) f.turned(x, 0, z, [[0.12, 0], [0.09, 0.1], [0.09, h - 0.24]], { col: worn('#7a5a44', 0.3), seg: 8 });
  // The hollow one: a hole at the bottom, with a light on.
  const hollow = (x: number, z: number, wide: number, tall: number) => f.at([x, 0, z], () => {
    f.clay(egg([0, tall * 0.42, 0], [wide, tall * 0.62, 0.12]), [[-wide - 0.1, 0, -0.16], [wide + 0.1, tall * 1.1, 0.16]], 0.09, { col: (px, y) => tint('#0c1416', '#6ff2cf', 0.5 * smooth(tall * 0.8, 0, y) * smooth(wide, 0, abs(px))), surf: [0.6, 0, 0.12, 0] });
    for (let i = 0; i < 9; i++) f.turned(sin((i / 8 - 0.5) * 3.4) * wide * 1.05, tall * 0.42 + cos((i / 8 - 0.5) * 3.4) * tall * 0.62 - 0.05, 0.05, [[0, 0], [0.1, 0.03], [0, 0.12]], { col: pick(['#57b05f', '#7ac05a']), seg: 6 });
  });
  hollow(2.8, 24.86, 0.5, 1.3);
  hollow(31.5, 26.06, 0.45, 0.8);
  // The one thing in the temple worth having, and it knows.
  f.at([26.8, 1.2, 6.7], () => {
    f.clay(blend(0.05, egg([0, 0.2, 0], [0.2, 0.22, 0.16]), egg([0, 0.5, 0.02], [0.17, 0.16, 0.15])), [[-0.3, 0, -0.26], [0.3, 0.7, 0.26]], 0.06, { col: '#ffcf4a', surf: GOLD });
    for (const s of [-1, 1]) f.turned(s * 0.07, 0.52, 0.13, [[0, 0], [0.045, 0.02], [0, 0.05]], { col: '#ff3b4e', seg: 7, surf: lit(0.9) });
  });
  // The alcove, where it has been sitting for some time.
  for (let i = 0; i < 9; i++) f.turned(30.2 + rnd() * 2.2, 0, 1.4 + rnd() * 1.8, [[0.1 + rnd() * 0.12, 0], [0.12, 0.08], [0, 0.14]], { col: pick(['#8f9f86', '#6a7a66']), seg: 6 });
  Object.assign(parts, movers(FOREST));
  Object.assign(parts, { prop_barrel: barrel(), prop_flytrap: flytrap(), prop_flytrap_shut: flytrapShut(), prop_tree: jungleTree(), prop_lamp: torch(), prop_boulder: handle() });

  /* ---------- and past it, more of the same, lower down ---------- */
  const far = kit('far');
  const deep = 8;
  far.box(W / 2, -deep - 0.5, D / 2, 150, 0.4, 150, { col: (x, _y, z) => tint('#0a2028', '#123438', speck(x, 0, z, 0.3)), r: 0, div: 5 });
  for (let i = 0; i < 250; i++) {
    const [x, z] = [-24 + rnd() * (W + 56), -24 + rnd() * (D + 56)];
    if (x > -8 && z > -8 && x < W + 2.4 && z < D + 2.4) continue;
    const near = max(x - W, z - D);
    const r = 1.5 + rnd() * 1.7;
    const y = -deep + 0.6 + rnd() * 2.6 - (near < 4 && near > 0 ? 1.4 : 0);
    const c = tint(pick(GREENS), '#0d2c30', 0.62 + 0.24 * rnd());
    far.turned(x, y, z, [[r * 0.6, -0.6], [r, r * 0.2], [r * 0.92, r * 0.46], [r * 0.5, r * 0.76], [0, r * 0.84]], { col: (px, py, pz) => tint(c, '#8fc47a', 0.2 * smooth(y, y + r * 0.8, py) * speck(px, py, pz, 2)), seg: 9 });
    if (i % 5 === 0) far.turned(x + r * 0.6, y + r * 0.9, z, [[0, 0], [0.06, 0.03], [0, 0.1]], { col: pick(['#f4ffb0', '#7ff0c0']), seg: 5, surf: lit(1) });
  }
  return finish('forest', parts, ['prop_barrel', 'prop_boulder', ...FOREST.flatMap((p, i) => (p.look === 'door' ? [`slab_${i}`] : []))]);
}
