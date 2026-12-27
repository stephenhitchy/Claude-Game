import type { Placed } from '../../src/shared/sim/chaos/things.ts';
import { brick as bricks, pick, rnd, wall, win } from './city.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { abs, atan2, clamp, cos, floor, type Geo, hypot, max, min, mix, PI, sin, smooth, speck, type Surface, tint, type V3 } from './sculpt.ts';

/**
 * Every kind of floor there is, made properly: planks, tiles, quay stones,
 * ribs, treads. It is sculpted from the same list the rules walk on, so what
 * you see is always where your feet will be, and moving something on the map
 * moves its art.
 *
 * One promise to the player: anything with a pale edge round the top can be
 * stood on. Nothing else in the street has one.
 */
const EDGE = '#fff1c9';
const STEEL: Surface = [0.42, 0.55, 0, 0];
const STONE: Surface = [0.78, 0, 0, 0];
const INK = '#1c2142';

/**
 * Throw away what nobody can see. While there was one camera and it never turned, that was the backs of everything, and it
 * was a third of every model. Since the camera went behind people's shoulders it is only what is lying on the ground.
 */
export function facing(g: Geo): Geo {
  const p = g.position;
  const index: number[] = [];
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [g.index[i]! * 3, g.index[i + 1]! * 3, g.index[i + 2]! * 3];
    const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [vx, vy, vz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = hypot(nx, ny, nz);
    if (l < 1e-10 || (ny / l < -0.85 && Math.max(p[a + 1]!, p[b + 1]!, p[c + 1]!) < 0.1)) continue;
    index.push(g.index[i]!, g.index[i + 1]!, g.index[i + 2]!);
  }
  // Points nobody uses any more go too.
  const to = new Int32Array(p.length / 3).fill(-1);
  const out: Geo = { position: [], normal: [], color: [], surface: [], index: [], joints: [] };
  for (const i of index) {
    if (to[i] === -1) {
      to[i] = out.position.length / 3;
      for (let k = 0; k < 3; k++) {
        out.position.push(g.position[i * 3 + k]!);
        out.normal.push(g.normal[i * 3 + k]!);
        out.color.push(g.color[i * 3 + k]!);
      }
      for (let k = 0; k < 4; k++) out.surface.push(g.surface[i * 4 + k]!);
      out.joints.push([]);
    }
    out.index.push(to[i]!);
  }
  return out;
}

export const settled = (p: Placed): boolean => p.kind === 'deck' || p.kind === 'ramp';
/** A platform with something on it. The game makes those, so that they can be moved without sculpting the map again. */
export const platform = (p: Placed): boolean => p.look === 'pad' || p.look === 'med';
/** Is there something solid here already, so that nothing need be made? */
export type Buried = (x: number, y: number, z: number) => boolean;
export const buried = (layout: readonly Placed[]): Buried => {
  const solid = layout.filter((p) => settled(p) && !platform(p) && p.size && !p.slope && p.look !== 'water');
  return (x, y, z) => solid.some((p) => {
    const lo = p.z ?? 0;
    return abs(x - p.x) < p.size!.w / 2 - 0.02 && abs(z - p.y) < p.size!.d / 2 - 0.02 && y > lo + 0.01 && y < lo + p.size!.h - 0.01;
  });
};
export interface Job {
  k: Kit;
  p: Placed;
  w: number;
  d: number;
  h: number;
  /** In this slab's own corner: is that spot inside something else? */
  shut: Buried;
  /** Bays on a wall to leave alone, for something better. */
  gap?: (face: 0 | 1, i: number) => boolean;
}
export const mottle = (c: string | V3, by = 0.22, dark: string | V3 = '#33305c'): Col => (x, y, z) => tint(c, dark, by * speck(x, y, z, 5) + 0.6 * by * speck(z, 1, x, 13));
export const worn = (c: string | V3, lo = 0.35): Col => (x, y, z) => tint(tint(c, '#1b1a3a', lo * (1 - smooth(0, 1.1, y))), '#ffffff', 0.05 * speck(x, y, z, 7));

/** The promise. */
export function lip({ k, w, d, h, shut }: Job, e = 0.085, col = EDGE): void {
  const f = { col, r: 0.02, surf: [0.62, 0, 0.03, 0] as Surface };
  const run = (len: number, make: (at: number, l: number) => void, clear: (at: number) => boolean) => {
    const n = max(1, Math.round(len / 0.9));
    for (let i = 0; i < n; i++) {
      const at = -len / 2 + ((i + 0.5) * len) / n;
      if (clear(at)) make(at, len / n - 0.012);
    }
  };
  for (const s of [-1, 1]) {
    run(w + 0.02, (x, l) => k.box(x, h - 0.075, s * (d / 2 - e / 2 + 0.012), l, 0.083, e, f), (x) => !shut(clamp(x, -w / 2 + 0.1, w / 2 - 0.1), h - 0.05, s * (d / 2 + 0.06)) || !shut(clamp(x, -w / 2 + 0.1, w / 2 - 0.1), h - 0.05, s * (d / 2 + 0.3)));
    run(d - e * 2 + 0.02, (z, l) => k.box(s * (w / 2 - e / 2 + 0.012), h - 0.075, z, e, 0.083, l, f), (z) => !shut(s * (w / 2 + 0.06), h - 0.05, z) || !shut(s * (w / 2 + 0.3), h - 0.05, z));
  }
}
/** Whether nobody will ever see this piece: middle, and half its size. */
export type Hidden = (x: number, z: number, hw: number, hd: number) => boolean;
const under = (shut: Buried, y: number): Hidden => (x, z, a, b) => [[-a, -b], [a, -b], [-a, b], [a, b], [0, 0]].every(([u, v]) => shut(x + u! * 0.95, y, z + v! * 0.95));
/** Pieces side by side, each its own, set by somebody who mostly cared. */
export function lay(k: Kit, x0: number, z0: number, w: number, d: number, top: number, sx: number, sz: number, tone: (i: number, j: number) => Col, o: { bond?: boolean; r?: number; thick?: number; gap?: number; surf?: Surface; div?: number; sink?: number; skip?: Hidden; /** Only the tops, for floors whose gaps nobody could see down. */ flat?: boolean } = {}): void {
  const rows = max(1, Math.round(d / sz));
  const dz = d / rows;
  const { gap = 0.03, r = 0.016, thick = 0.07, surf = STONE, sink = 0.01, div = 0.5 } = o;
  for (let j = 0; j < rows; j++) {
    const n = max(1, Math.round(w / sx));
    const dx = w / n;
    const half = o.bond && j % 2;
    for (let i = 0; i < n + (half ? 1 : 0); i++) {
      const [a, b] = half ? [max(0, (i - 0.5) * dx), min(w, (i + 0.5) * dx)] : [i * dx, (i + 1) * dx];
      const [x, z] = [x0 + (a + b) / 2, z0 + (j + 0.5) * dz];
      if (o.skip?.(x, z, (b - a) / 2, dz / 2)) continue;
      if (!o.flat) {
        k.box(x, top - thick - rnd() * sink, z, b - a - gap, thick, dz - gap, { col: tone(i, j), r, surf, div });
        continue;
      }
      const [lx, lz, y, col] = [b - a - gap, dz - gap, top - rnd() * sink, tone(i, j)];
      const [nx, nz] = [1 + floor(lx / div), 1 + floor(lz / div)];
      const first = Array.from({ length: (nx + 1) * (nz + 1) }, (_, q) => k.put([x - lx / 2 + ((q % (nx + 1)) * lx) / nx, y, z - lz / 2 + (floor(q / (nx + 1)) * lz) / nz], [0, 1, 0], { col, surf }))[0]!;
      for (let e = 0; e < nz; e++) for (let q = 0; q < nx; q++) {
        const c = first + e * (nx + 1) + q;
        k.tri(c + nx + 1, c + nx + 2, c + 1, c + nx + 1, c + 1, c);
      }
    }
  }
}
/** Something stuck on the two walls anybody can see, wherever they are open to the air. */
export function sides(j: Job, step: number, each: (u: number, len: number, i: number, face: 0 | 1, full: number) => void, at = 0.5): void {
  const { k, w, d, h, shut } = j;
  for (const face of [0, 1] as const) {
    const len = face ? d : w;
    const n = max(1, Math.round(len / step));
    k.at(face ? [w / 2, 0, 0] : [0, 0, d / 2], () => {
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + ((i + 0.5) * len) / n;
        const [x, z] = face ? [w / 2 + 0.12, -u] : [u, d / 2 + 0.12];
        if (!shut(x, h * at, z)) each(u, len / n, i, face, len);
      }
    }, { ry: face ? PI / 2 : 0 });
  }
}
/** A few bricks that stand out from the rest. The eye fills in the others. */
function masonry(j: Job, col: string, y0: number, y1: number, o: { every?: number; share?: number; row?: number; long?: number; tones?: ReadonlyArray<string | V3> } = {}): void {
  const { row = 0.17, long = 0.42, share = 0.3, tones = [tint(col, '#ffd9c0', 0.2), tint(col, '#1b1236', 0.24), tint(col, '#ff9a7a', 0.16)] } = o;
  sides(j, long, (u, len, _i, _face, full) => {
    for (let r = 0; r * row + y0 + row < y1; r++) {
      if (rnd() > share) continue;
      const q = u + (r % 2 ? len / 2 : 0);
      if (q + len / 2 > full / 2) continue;
      j.k.box(q, y0 + r * row + 0.012, 0.008, len - 0.03, row - 0.024, 0.03, { col: pick(tones), r: 0, surf: [0.88, 0, 0, 0] });
    }
  });
}
const door = (k: Kit, x: number, col: string, h = 1.55): void => {
  k.box(x, 0, 0.02, 1.04, h + 0.1, 0.07, { col: '#efe6f6', r: 0.02 });
  k.box(x, 0.02, 0.045, 0.86, h, 0.06, { col: (_x, y) => tint(col, '#14122e', 0.3 * (1 - smooth(0, 0.8, y))), r: 0.02, surf: [0.5, 0, 0, 0] });
  k.box(x, h * 0.58, 0.075, 0.5, h * 0.3, 0.012, { col: '#ffd58a', r: 0, surf: lit(0.45) });
  k.box(x, h * 0.72, 0.082, 0.02, h * 0.16, 0.012, { col, r: 0 });
  k.box(x, 0.16, 0.075, 0.56, h * 0.28, 0.012, { col: tint(col, '#ffffff', 0.14), r: 0 });
  k.turned(x + 0.32, h * 0.44, 0.09, [[0, 0], [0.035, 0.012], [0.035, 0.05], [0, 0.065]], { col: '#ffd27a', seg: 8, surf: METAL });
  // A lamp over it, for finding keys by.
  k.box(x, h + 0.2, 0.05, 0.08, 0.1, 0.1, { col: '#3a3f6e', r: 0.01 });
  k.turned(x, h + 0.1, 0.15, [[0, 0], [0.07, 0.02], [0.09, 0.08], [0.05, 0.14], [0, 0.15]], { col: '#ffe3ae', seg: 10, surf: lit(0.85) });
};

/* ---------- one of each ---------- */

export const LOOKS: Partial<Record<NonNullable<Placed['look']> | 'lift', (j: Job) => void>> = {
  office(j) {
    const { k, p, w, d, h } = j;
    const col = p.paint ?? '#d8705a';
    const brick = ['#d8705a', '#a5614a', '#b4566f', '#a8597a'].includes(col);
    k.box(0, 0, 0, w, h - 0.05, d, { col: brick ? bricks(col) : wall(col), r: 0.03, div: 0.42 });
    if (brick) masonry(j, col, 0.3, h - 0.3);
    else for (let y = 0.34; y < h - 0.3; y += 0.21) sides(j, 50, (_u, len) => k.box(0, y, 0.006, len - 0.12, 0.024, 0.02, { col: tint(col, '#14122e', 0.35), r: 0 }));
    // Plinth, corners, cornice.
    k.box(0, 0, 0, w + 0.09, 0.2, d + 0.09, { col: tint(col, '#2b2350', 0.55), r: 0.03, div: 0.5 });
    k.box(0, h - 0.27, 0, w + 0.13, 0.1, d + 0.13, { col: '#efe6f6', r: 0.03, div: 0.6 });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1]] as const) k.box(x * (w / 2 - 0.05), 0.18, z * (d / 2 - 0.05), 0.2, h - 0.42, 0.2, { col: tint(col, '#ffffff', 0.22), r: 0.02, div: 0.6 });
    const tall = clamp(h * 0.4, 0.5, 1);
    const sill = max(0.45, h * 0.62 - tall / 2 - 0.12);
    const doorway = h > 2 && w > 3;
    sides(j, 1.22, (u, len, i, face) => {
      if (j.gap?.(face, i)) return;
      if (doorway && !face && i === 1) return door(k, u, brick ? '#2f8f8a' : '#d8456f', min(1.6, h * 0.66));
      win(k, u, sill, min(0.78, len * 0.62), tall, { frame: '#efe6f6', on: (i * 5 + face * 2) % 7 !== 3 });
    });
    // Felt, in strips, with one replaced.
    lay(k, -w / 2, -d / 2, w, d, h, 1.7, 0.86, (i, n) => mottle(tint((i * 3 + n) % 7 === 2 ? '#a49bc8' : '#837ca8', '#6a6496', rnd() * 0.5), 0.2), { bond: true, r: 0.01, gap: 0.014, surf: [0.92, 0, 0, 0], thick: 0.05, sink: 0.006 });
    lip(j);
  },
  container(j) {
    const { k, p, w, d, h } = j;
    const col = p.paint ?? '#3f9f8c';
    const dim = tint(col, '#14122e', 0.35);
    const rust: Col = (x, y, z) => tint(tint(col, '#7a3a24', 0.75 * smooth(0.74, 0.9, speck(x, y, z, 2.3)) * (1 - smooth(0.1, 0.9, y))), '#ffffff', 0.05 * speck(x, y, z, 6));
    k.box(0, 0, 0, w, h - 0.03, d, { col: dim, r: 0.01, div: 0.5, surf: STEEL });
    sides(j, 0.28, (u, len) => k.box(u, 0.12, 0.012, len * 0.56, h - 0.25, 0.05, { col: rust, r: 0, div: 1.1, surf: STEEL }));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1]] as const) {
      k.box(x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03), 0.15, h - 0.02, 0.15, { col, r: 0.02, surf: STEEL, div: 0.6 });
      for (const y of [0, h - 0.17]) k.box(x * (w / 2 - 0.03), y, z * (d / 2 - 0.03), 0.2, 0.15, 0.2, { col: '#dfe5ff', r: 0.02, surf: STEEL });
    }
    for (const y of [0.0, h - 0.15]) k.box(0, y, 0, w + 0.05, 0.12, d + 0.05, { col, r: 0.02, surf: STEEL, div: 0.8 });
    // Doors at the end, and what is in it, according to the paperwork.
    if (h > 1 && d > 1.4 && d < 3 && !j.shut(w / 2 + 0.12, h * 0.5, 0)) k.at([w / 2 + 0.035, 0, 0], () => {
      for (const s of [-1, 1]) {
        k.box((s * d) / 4, 0.12, 0.01, d / 2 - 0.14, h - 0.28, 0.05, { col: rust, r: 0.02, surf: STEEL, div: 0.6 });
        for (const q of [0.3, 0.72]) k.tube([[s * (d / 2) * q, 0.1, 0.06], [s * (d / 2) * q, h - 0.16, 0.06]], 0.018, { col: '#dfe5ff', surf: METAL, seg: 5 });
        k.box(s * d * 0.18, h * 0.42, 0.075, 0.2, 0.05, 0.04, { col: '#dfe5ff', r: 0.01, surf: METAL });
      }
      k.box(-d * 0.25, h * 0.68, 0.05, 0.3, 0.2, 0.012, { col: '#fff6de', r: 0 });
    }, { ry: PI / 2 });
    if (w > 2.2 && h > 1 && !j.shut(0, h * 0.5, d / 2 + 0.12)) k.at([0, 0, d / 2 + 0.05], () => {
      const name = ({ '#d9a441': 'NEST', '#3f9f8c': 'TALON', '#c9566b': 'PECK', '#5a8fd6': 'COO' } as Record<string, string>)[col] ?? 'HOOT';
      const t = min(0.62, h * 0.32);
      const long = k.width(name, t);
      if (long < w - 0.6) k.neon(name, -long / 2, h * 0.42, 0, t, '#fff6de', 0.045, 0.06);
    });
    lay(k, -w / 2, -d / 2, w, d, h, 0.3, d, (i) => mottle(tint(col, i % 2 ? '#ffffff' : '#14122e', i % 2 ? 0.26 : 0.04), 0.14), { r: 0.012, gap: 0.05, surf: STEEL, thick: 0.05, sink: 0, div: 0.7 });
    lip(j);
  },
  bridge(j) {
    const { k, w, d, h } = j;
    const across = w > d;
    k.box(0, 0, 0, w, h - 0.05, d, { col: '#4a5488', r: 0.02, div: 0.6, surf: STEEL });
    // Flanges, rivets, and a stiffener here and there.
    for (const y of [0, h - 0.13]) k.box(0, y, 0, w + 0.08, 0.05, d + 0.08, { col: '#7f8ac2', r: 0.012, div: 0.7, surf: STEEL });
    sides(j, 0.62, (u) => {
      k.box(u, 0.03, 0.02, 0.05, h - 0.14, 0.06, { col: '#6c77b0', r: 0, surf: STEEL });
      for (const s of [-0.16, 0.16]) k.turned(u + s, h - 0.2, 0.012, [[0, 0], [0.022, 0.006], [0.022, 0.032], [0, 0.04]], { col: '#a9b4e6', seg: 5, surf: STEEL });
    });
    const tone = (i: number, n: number): Col => mottle(tint('#8b95c8', (i + n) % 5 === 2 ? '#6f79ae' : '#99a4d6', rnd() * 0.6), 0.2);
    lay(k, -w / 2, -d / 2, w, d, h, across ? 0.42 : w, across ? d : 0.42, tone, { r: 0.014, gap: 0.022, surf: [0.55, 0.35, 0, 0], thick: 0.055, sink: 0.004 });
    lip(j);
  },
  boards(j) {
    const { k, p, w, d, h } = j;
    const side = p.paint ?? '#9a6a44';
    if (h > 0.4) {
      k.box(0, 0, 0, w - 0.06, h - 0.06, d - 0.06, { col: worn(side), r: 0.02, div: 0.4 });
      sides(j, 0.62, (u, len) => {
        k.box(u, 0.08, 0, len - 0.05, h - 0.24, 0.05, { col: worn(tint(side, pick(['#ffffff', '#14122e']), 0.05 + rnd() * 0.08)), r: 0.014, div: 0.5 });
        k.turned(u, h * 0.42, 0.03, [[0, 0], [0.11, 0.05], [0.13, 0.11], [0.11, 0.17], [0, 0.22]], { col: '#ffd45c', seg: 10, surf: lit(0.5) });
      });
      k.box(0, 0, 0, w + 0.03, 0.1, d + 0.03, { col: tint(side, '#14122e', 0.5), r: 0.02 });
    } else {
      // Joists, showing at the ends.
      k.box(0, 0.02, 0, w - 0.05, h - 0.08, d - 0.05, { col: '#7a4f34', r: 0.01, div: 0.6 });
      sides(j, 0.55, (u) => k.box(u, 0, 0.004, 0.11, h - 0.075, 0.05, { col: '#b98354', r: 0.01 }));
    }
    planks(k, w, d, h, w >= d);
    lip(j);
  },
  beam(j) {
    const { k, w, d, h } = j;
    k.box(0, 0.03, 0, w - 0.06, h - 0.07, d - 0.06, { col: '#a8701c', r: 0, div: 0.6, surf: STEEL });
    for (const y of [0, h - 0.06]) k.box(0, y, 0, w, 0.05, d, { col: '#e0a02c', r: 0.014, div: 0.5, surf: STEEL });
    lay(k, -w / 2, -d / 2, w, d, h, 0.62, d, (i) => mottle(i % 2 ? '#ffd05a' : '#f0b132', 0.14), { r: 0.012, gap: 0.02, surf: STEEL, thick: 0.045, sink: 0 });
    hazard(j);
    for (const s of [-0.8, 0.8]) {
      const [x, z] = w >= d ? [(w / 2) * s, 0] : [0, (d / 2) * s];
      k.box(x, h, z, 0.2, 0.1, 0.2, { col: INK, r: 0.02, surf: STEEL });
      k.tube([[x, h + 0.05, z], [x, h + 7, z]], 0.026, { col: '#2a3060', surf: METAL, seg: 5 });
      k.turned(x, h + 0.1, z, [[0, 0], [0.07, 0.03], [0.05, 0.16], [0.02, 0.2]], { col: '#c7cff2', seg: 8, surf: METAL });
    }
    lip(j, 0.07);
  },
  lift(j) {
    const { k, w, d, h } = j;
    k.box(0, 0, 0, w, h - 0.05, d, { col: '#3d4678', r: 0.02, div: 0.6, surf: STEEL });
    hazard(j);
    lay(k, -w / 2, -d / 2, w, d, h, 0.62, 0.62, (i, n) => mottle((i + n) % 2 ? '#98a3d8' : '#8a95cb', 0.16), { r: 0.012, gap: 0.02, surf: [0.4, 0.5, 0, 0], thick: 0.05, sink: 0 });
    // Tread plate, and an arrow that is right half the time.
    for (let x = -w / 2 + 0.24; x < w / 2 - 0.2; x += 0.2) for (let z = -d / 2 + 0.24; z < d / 2 - 0.2; z += 0.2) k.at([x, h - 0.002, z], () => k.box(0, 0, 0, 0.1, 0.012, 0.028, { col: '#b9c3ee', r: 0, surf: METAL }), { ry: (Math.round(x * 5 + z * 5) & 1 ? 1 : -1) * 0.78 });
    lip(j);
  },
  parking(j) {
    const { k, w, d, h, shut } = j;
    k.box(0, 0, 0, w, h - 0.05, d, { col: worn('#58629a', 0.1), r: 0.02, div: 0.6 });
    sides(j, 1.1, (u, len, i) => {
      // Bumper stripes, for all the good they do.
      if (i % 2) k.box(u, 0.02, 0.004, len - 0.02, h - 0.1, 0.022, { col: '#ffcb45', r: 0 });
      else k.box(u, 0.02, 0.004, len - 0.02, h - 0.1, 0.022, { col: INK, r: 0 });
    });
    lay(k, -w / 2, -d / 2, w, d, h, 1.5, 1.5, () => {
      const c = tint('#7680b2', pick(['#8a93c0', '#6a74a6', '#8086ac']), rnd());
      return (x, _y, z) => tint(tint(c, '#4a5080', 0.4 * smooth(0.5, 0.95, speck(x, 2, z, 1.4))), '#ffffff', 0.05 * speck(x, 0, z, 9));
    }, { r: 0.012, gap: 0.018, thick: 0.05, sink: 0.003, div: 0.36, skip: under(shut, h + 0.1) });
    const n = Math.round(w / 1.45);
    if (w > 3 && d > 2.6) for (let i = 1; i < n; i++) k.box(-w / 2 + (w / n) * i, h - 0.01, d / 2 - 1.15, 0.075, 0.016, 1.8, { col: mottle('#e8ecff', 0.3), r: 0, div: 0.3 });
    if (w > 3 && d > 2.6) for (let i = 0; i < 2; i++) {
      // Somebody left in a hurry.
      const [x, z] = [mix(-w / 2 + 0.8, w / 2 - 0.8, rnd()), -d / 2 + 0.4];
      for (const s of [-0.18, 0.18]) k.box(x + s, h - 0.012, z + d * 0.24, 0.085, 0.015, d * 0.36, { col: '#3b4372', r: 0 });
    }
    lip(j);
  },
  stone(j) {
    const { k, p, w, d, h, shut } = j;
    const col = p.paint ?? '#8a6fb8';
    k.box(0, 0, 0, w - 0.06, h - 0.05, d - 0.06, { col: tint(col, '#14122e', 0.4), r: 0, div: 0.5 });
    const rows = max(2, Math.round((h - 0.1) / 0.36));
    const dy = (h - 0.08) / rows;
    for (let r = 0; r < rows; r++) sides(j, 0.72, (u, len, _i, _face, full) => {
      // Every other course starts half a block along, so its last one is a half.
      const [a, b] = r % 2 ? [u, min(full / 2, u + len)] : [u - len / 2, u + len / 2];
      if (r % 2 && u - len < -full / 2) k.box(-full / 2 + len / 4, r * dy, -0.045, len / 2 - 0.028, dy - 0.022, 0.1, { col: worn(col, 0.2), r: 0.024, surf: STONE });
      k.box((a + b) / 2, r * dy, -0.045, b - a - 0.028, dy - 0.022, 0.1, { col: worn(tint(tint(col, '#ffffff', 0.04 + rnd() * 0.16), '#2b2350', rnd() * 0.22), 0.2), r: 0.024, surf: STONE });
    }, (r + 0.5) / rows);
    lay(k, -w / 2, -d / 2, w, d, h, 1.0, 1.0, () => mottle(tint(tint(col, '#cfc3e6', 0.55), pick(['#ffffff', '#6a5a9a', '#ffd9c0']), rnd() * 0.18), 0.22), { bond: true, skip: under(shut, h + 0.1) });
    lip(j);
  },
  pillar(j) {
    const { k, p, w, d, h } = j;
    if (w < 0.4) {
      // A pole.
      k.post(0, 0, 0, 0.16, 0.14, 0.09, { col: '#c7d0f2', seg: 14, surf: METAL });
      k.post(0, 0.05, 0, 0.055, 0.05, h - 0.05, { col: '#eef2ff', seg: 12, surf: METAL });
      return;
    }
    k.box(0, 0, 0, w, h, d, { col: worn(p.paint ?? '#7a84b8', 0.3), r: 0.05, div: 0.4 });
    k.box(0, 0, 0, w + 0.1, 0.09, d + 0.1, { col: '#4a5288', r: 0.02 });
    k.box(0, h - 0.14, 0, w + 0.14, 0.14, d + 0.14, { col: tint(p.paint ?? '#7a84b8', '#ffffff', 0.12), r: 0.03 });
    if (h > 1.4) for (const [i, y] of [0.3, 0.5, 0.7].entries()) k.box(0, y, 0, w + 0.025, 0.2, d + 0.025, { col: i % 2 ? INK : '#ffcb45', r: 0.02 });
  },
  billboard(j) {
    const { k, w, d, h } = j;
    k.box(0, 0.2, 0, w, h - 0.2, d * 0.7, { col: '#1b2654', r: 0.03, surf: STEEL });
    for (const s of [-0.36, 0.36]) k.box(s * w, 0, 0, 0.2, 0.3, d, { col: '#5d6796', r: 0.02, surf: STEEL });
    k.at([0, 0, d * 0.35], () => {
      k.box(0, 0.34, 0.015, w - 0.26, h - 0.52, 0.05, { col: (x, y) => tint(tint('#ff4f98', '#7a35d8', smooth(-w / 2, w / 2, x)), '#ffd45c', 0.35 * smooth(h * 0.45, h * 0.2, y)), r: 0, div: 0.24, surf: lit(0.24) });
      for (const [t, y] of [['AFTER', 0.57], ['HOURS', 0.22]] as const) {
        const l = k.width(t, h * 0.28);
        k.neon(t, -l / 2, h * y, 0.09, h * 0.28, '#fff6de', 0.05);
      }
      const n = Math.round(w / 0.3);
      for (let i = 0; i <= n; i++) for (const y of [0.24, h - 0.12]) k.turned(-w / 2 + 0.06 + ((w - 0.12) * i) / n, y, 0.03, [[0, 0], [0.04, 0.016], [0.04, 0.05], [0, 0.065]], { col: i % 2 ? '#ffd58a' : '#7ff0ff', surf: lit(0.85), seg: 6 });
    });
    k.box(0, h - 0.07, 0, w + 0.08, 0.07, d, { col: '#33427c', r: 0.02, surf: STEEL });
  },
  fan(j) {
    const { k, w, d, h } = j;
    k.box(0, 0, 0, w, h - 0.03, d, { col: '#59639a', r: 0.03, surf: STEEL });
    k.box(0, h - 0.03, 0, w - 0.18, 0.014, d - 0.18, { col: (x, _y, z) => tint('#0b0f2e', '#2f7fd0', 0.6 * smooth(w * 0.52, 0.1, hypot(x, z))), r: 0, div: 0.12, surf: [0.6, 0, 0.18, 0] });
    for (let i = 0; i < 6; i++) k.at([0, h - 0.02, 0], () => k.box(w * 0.21, 0, 0, w * 0.36, 0.012, 0.22, { col: '#7f8ccc', r: 0.004, surf: STEEL }), { ry: (i / 6) * 2 * PI, rx: 0.06 });
    k.turned(0, h - 0.02, 0, [[0.13, 0], [0.12, 0.022], [0, 0.026]], { col: '#ffcb45', seg: 14, surf: STEEL });
    const n = 9;
    for (let i = 1; i < n; i++) k.box(-w / 2 + (w / n) * i, h - 0.004, 0, 0.026, 0.02, d - 0.1, { col: '#c9d2f2', r: 0, surf: METAL });
    for (const s of [-0.24, 0.24]) k.box(0, h - 0.008, s * d, w - 0.1, 0.016, 0.03, { col: '#a9b4e6', r: 0, surf: METAL });
    for (const s of [-1, 1]) {
      k.box(0, h - 0.03, s * (d / 2 - 0.05), w, 0.055, 0.1, { col: '#ffcb45', r: 0.016, surf: STEEL });
      k.box(s * (w / 2 - 0.05), h - 0.03, 0, 0.1, 0.055, d - 0.2, { col: '#ffcb45', r: 0.016, surf: STEEL });
    }
  },
  water(j) {
    // The bottom of it. The top is drawn by whoever can draw something you can see through.
    const { k, p, w, d, h } = j;
    if (p.belt) {
      k.box(0, h - 0.06, 0, w, 0.06, d, { col: (x, _y, z) => tint('#122d55', '#24568c', 0.6 * speck(x, 0, z, 1.1) + 0.3 * speck(x, 1, z, 4)), r: 0, div: 0.5, surf: [0.7, 0, 0, 0] });
      return;
    }
    lay(k, -w / 2, -d / 2, w, d, h, 0.5, 0.5, (i, n) => {
      const lane = [0.22, 0.5, 0.78].some((q) => abs((n + 0.5) / Math.round(d / 0.5) - q) < 0.05);
      return lane && i > 1 && i < w / 0.5 - 2 ? '#1b4f9a' : tint('#3dbddc', pick(['#6fd6ea', '#2aa4c8', '#5accde']), rnd());
    }, { r: 0, gap: 0.03, thick: 0.03, sink: 0, div: 0, surf: [0.4, 0, 0.12, 0] });
    k.box(0, h - 0.05, 0, w, 0.03, d, { col: '#9fe6f2', r: 0, surf: [0.6, 0, 0.1, 0] });
  },
  board(j) {
    const { k, p, w, d, h } = j;
    if (p.paint === '#3a4276') {
      // One blade of two.
      const long = w > d;
      k.box(0, 0, 0, long ? w : 0.3, h, long ? 0.3 : d, { col: (x, _y, z) => (max(abs(x), abs(z)) > max(w, d) / 2 - 0.4 ? '#ffd45c' : '#3a4276'), r: 0.02, div: 0.2, surf: STEEL });
      lip({ ...j, w: long ? w : 0.34, d: long ? 0.34 : d }, 0.04);
      return;
    }
    const col = p.paint ?? '#5fd0ff';
    k.box(0, 0, 0, w, h - 0.03, d - 0.06, { col: '#e9eeff', r: 0.03, div: 0.5, surf: GLOSS });
    lay(k, -w / 2 + 0.02, -d / 2 + 0.04, w - 0.04, d - 0.08, h, 0.24, d, (i) => (i % 2 ? '#ffffff' : col), { r: 0.008, gap: 0.012, thick: 0.035, sink: 0, surf: [0.7, 0, 0.04, 0], div: 0.5 });
    for (const s of [-1, 1]) k.box(s * (w / 2 - 0.3) * -1, -0.05, 0, 0.16, 0.06, d + 0.1, { col: '#8d97c8', r: 0.015, surf: METAL });
    lip(j, 0.06);
  },
  float(j) {
    const { k, p, w, d, h } = j;
    const col = p.paint ?? '#ff7fb4';
    // A lilo. It has never once been the right way round.
    const n = 5;
    for (let i = 0; i < n; i++) {
      const z = -d / 2 + 0.16 + ((d - 0.32) * i) / (n - 1);
      k.box(0.06, 0.02, z, w - 0.3, h - 0.02, d / n + 0.035, { col: i % 2 ? '#fff6ea' : col, r: 0.13, div: 0.3, surf: [0.28, 0, 0.05, 0] });
    }
    k.box(-w / 2 + 0.16, 0.03, 0, 0.32, h - 0.022, d, { col: tint(col, '#ffffff', 0.18), r: 0.13, div: 0.3, surf: [0.28, 0, 0.05, 0] });
    k.turned(w / 2 - 0.12, h * 0.7, d * 0.36, [[0.045, 0], [0.04, 0.05], [0, 0.06]], { col: '#ffffff', seg: 8 });
  },
  awning(j) {
    const { k, p, w, d, h } = j;
    const col = p.paint ?? '#ff8a6b';
    const n = max(4, Math.round(w / 0.4)) | 1;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      const c = i % 2 ? '#fff3e0' : col;
      k.box(x, h - 0.05, 0, w / n - 0.006, 0.05, d, { col: mottle(c, 0.08), r: 0.014, div: 0.4, surf: [0.85, 0, 0.03, 0] });
      // The frill.
      for (const s of [1, -1]) k.turned(x, -0.1, s * (d / 2 - 0.012), [[0, 0], [w / n / 2 - 0.01, 0.05], [w / n / 2 - 0.006, h + 0.08]], { col: c, seg: 8, surf: [0.85, 0, 0.03, 0] });
    }
    const m = max(3, Math.round(d / 0.4));
    for (let i = 0; i < m; i++) k.turned(w / 2 - 0.012, -0.1, -d / 2 + ((i + 0.5) * d) / m, [[0, 0], [d / m / 2 - 0.01, 0.05], [d / m / 2 - 0.006, h + 0.08]], { col: i % 2 ? '#fff3e0' : col, seg: 8, surf: [0.85, 0, 0.03, 0] });
    lip(j, 0.06);
  },
  belt(j) {
    const { k, w, d, h } = j;
    k.box(0, 0.05, 0, w, h - 0.09, d - 0.1, { col: '#171b38', r: 0, div: 1 });
    lay(k, -w / 2, -d / 2 + 0.08, w, d - 0.16, h, 0.3, d, (i) => (i % 4 ? '#2a2f58' : '#3a4178'), { r: 0.012, gap: 0.02, thick: 0.05, sink: 0, surf: [0.8, 0, 0, 0] });
    for (const s of [-1, 1]) k.box(0, h - 0.13, s * (d / 2 - 0.045), w, 0.155, 0.09, { col: '#ffcb45', r: 0.016, div: 0.6, surf: STEEL });
    sides(j, 0.75, (u) => {
      k.turned(u, h - 0.11, 0.01, [[0, 0], [0.05, 0.02], [0.05, 0.08], [0, 0.1]], { col: '#8d97c8', seg: 8, surf: METAL });
      k.box(u + 0.3, 0, -0.03, 0.09, h - 0.12, 0.07, { col: '#5d6796', r: 0.01, surf: STEEL });
    });
    for (const s of [-1, 1]) k.at([(s * w) / 2, h / 2, 0], () => k.post(0, -d / 2 + 0.06, 0, h / 2 - 0.01, h / 2 - 0.01, d - 0.12, { col: '#4a5288', seg: 14, surf: STEEL }), { rx: PI / 2 });
  },
  hull(j) {
    const { k, p, w, d, h } = j;
    if (h < 0.5) {
      // The tail of something that used to fly.
      k.box(0, 0, 0, w, h - 0.02, d, { col: p.paint ?? '#e8453c', r: 0.06, div: 0.4, surf: GLOSS });
      for (const x of [-0.3, 0.1]) k.box(x, 0, 0, 0.1, h - 0.018, d + 0.012, { col: '#ffffff', r: 0.02 });
      lip(j, 0.045);
      return;
    }
    const col = p.paint ?? '#2f6fc4';
    k.box(0, 0, 0, w - 0.05, h - 0.05, d - 0.05, { col: (x, y, z) => (y < h * 0.36 ? tint('#8c2f38', '#3a1430', speck(x, y, z, 3) * 0.7) : tint(col, '#14122e', 0.22 * speck(x, y, z, 4))), r: 0.16, div: 0.18, surf: [0.45, 0.05, 0, 0] });
    k.box(0, h * 0.36, 0, w, 0.05, d, { col: '#ffffff', r: 0.02 });
    k.box(0, h - 0.2, 0, w + 0.05, 0.1, d + 0.05, { col: '#ffcb45', r: 0.035, div: 0.6 });
    sides(j, 1.15, (u) => {
      // Tyres, for the bumping.
      k.tube(Array.from({ length: 13 }, (_, i) => [u + 0.17 * sin((i / 12) * 2 * PI), h * 0.44 + 0.17 * cos((i / 12) * 2 * PI), 0.06] as V3), 0.062, { col: '#141833', seg: 7 });
      k.tube([[u, h * 0.62, 0.05], [u, h - 0.05, 0.02]], 0.014, { col: '#d9c7a0', seg: 5 });
    });
    planks(k, w, d, h, true);
    lip(j);
  },
};
function hazard(j: Job): void {
  sides(j, 0.36, (u, len, i) => j.k.box(u, 0.045, 0.003, len, j.h - 0.12, 0.018, { col: i % 2 ? INK : '#ffcb45', r: 0, surf: STEEL }));
}
/** Boards of slightly different ages, nailed down by different people. */
export function planks(k: Kit, w: number, d: number, top: number, along: boolean, wide = 0.27): void {
  const [len, across] = along ? [w, d] : [d, w];
  const n = max(1, Math.round(across / wide));
  const step = across / n;
  for (let i = 0; i < n; i++) {
    const v = -across / 2 + (i + 0.5) * step;
    let u = -len / 2 - rnd() * (len > 2.4 ? 1.2 : 0);
    while (u < len / 2 - 0.02) {
      const to = min(len / 2, u + (len > 2.4 ? 1.7 + rnd() * 0.8 : 99));
      const from = max(u, -len / 2);
      if (to - from > 0.12) {
        const c = tint(tint('#d29a62', '#b97f4e', rnd()), pick(['#e8bb84', '#8f5c3c', '#c9a08a']), rnd() * 0.4);
        const f = { col: ((x, _y, z) => tint(c, '#6a4028', 0.34 * speck(along ? x * 0.3 : x * 3, i, along ? z * 3 : z * 0.3, 6))) as Col, r: 0.014, div: 0.5, surf: [0.74, 0, 0, 0] as Surface };
        const [m, l] = [(from + to) / 2, to - from - 0.012];
        const y = top - 0.062 - rnd() * 0.008;
        if (along) k.box(m, y, v, l, 0.062, step - 0.018, f);
        else k.box(v, y, m, step - 0.018, 0.062, l, f);
        if (rnd() < 0.5) for (const s of [-0.07, 0.07]) k.box(along ? from + 0.06 : v + s, top - 0.012, along ? v + s : from + 0.06, 0.018, 0.013, 0.018, { col: tint(c, '#4a3030', 0.6), r: 0 });
      }
      u = to;
    }
  }
}

/** Slopes and stairs. */
function climb(j: Job): void {
  const { k, p, w, d } = j;
  const s = p.slope!;
  const long = s.x ? w : d;
  const wide = s.x ? d : w;
  const up = abs(s.x * w + s.y * d);
  // Everything is made going up towards +x, then turned round to suit.
  const ry = s.x > 0 ? 0 : s.x < 0 ? PI : s.y > 0 ? -PI / 2 : PI / 2;
  // The sides anybody sees, once it is turned.
  const seen = s.x > 0 ? 1 : s.x < 0 ? -1 : s.y > 0 ? -1 : 1;
  k.at([0, 0, 0], () => {
    if (p.look === 'stairs') {
      const [c0, c1, t0, t1] = p.paint ? [tint(p.paint, '#1d1626', 0.18), tint(p.paint, '#1d1626', 0.38), tint(p.paint, '#ffffff', 0.22), tint(p.paint, '#ffffff', 0.08)] : ['#8d7ba4', '#6d5f8c', '#bcaccd', '#a898c2'];
      const n = max(3, Math.round(up / 0.2));
      const run = long / n;
      for (let i = 0; i < n; i++) {
        const x = -long / 2 + (i + 0.5) * run;
        const y = (up * (i + 1)) / n;
        k.box(x, 0, 0, run + 0.002, y - 0.05, wide - 0.06, { col: worn(tint(c0!, c1!, i % 2 ? 0.3 : 0), 0.4), r: 0, div: 0.5 });
        k.box(x + 0.01, y - 0.06, 0, run + 0.03, 0.06, wide, { col: mottle(tint(t0!, t1!, rnd()), 0.2), r: 0.014, div: 0.5, surf: STONE });
        // The nose of every step, so they can be counted in the dark.
        k.box(-long / 2 + i * run + 0.035, y - 0.034, 0, 0.075, 0.04, wide + 0.012, { col: EDGE, r: 0.012, surf: [0.62, 0, 0.03, 0] });
      }
      for (const q of [1, -1]) if (q === seen) for (let i = 0; i < n; i += 2) {
        const y = (up * (i + 1)) / n;
        if (y > 0.5) k.box(-long / 2 + (i + 1) * run, 0.06, q * (wide / 2 - 0.015), run * 2 - 0.05, y - 0.2, 0.03, { col: worn(tint(c0!, c1!, rnd()), 0.4), r: 0.01, div: 0.6 });
      }
      return;
    }
    const slope = atan2(up, long);
    const run = hypot(long, up);
    if (p.look === 'slide') {
      // Polished daily, by children.
      k.at([0, up / 2, 0], () => {
        k.box(0, -0.08, 0, run, 0.08, wide - 0.2, { col: (x, _y, z) => tint('#ff5d6e', '#ffc0c8', 0.6 * smooth(0.2, 0, abs(z)) + 0.1 * speck(x, 0, z, 3)), r: 0, div: 0.2, surf: [0.12, 0.1, 0.02, 0] });
        for (const q of [-1, 1]) k.box(0, -0.1, q * (wide / 2 - 0.06), run, 0.26, 0.12, { col: '#ffd45c', r: 0.04, div: 0.4, surf: GLOSS });
      }, { rz: slope });
      for (let i = 1; i <= 2; i++) for (const q of [-1, 1]) k.box(-long / 2 + (long * i) / 2.2, 0, q * (wide / 2 - 0.1), 0.09, (up * i) / 2.2 - 0.1, 0.09, { col: '#8d97c8', r: 0.01, surf: METAL });
      return;
    }
    if (p.look === 'bridge') {
      // A gangway: plates, two rails, and a truss under it that is doing its best.
      k.at([0, up / 2, 0], () => {
        const n = Math.round(run / 0.42);
        for (let i = 0; i < n; i++) k.box(-run / 2 + ((i + 0.5) * run) / n, -0.05, 0, run / n - 0.02, 0.05, wide - 0.16, { col: mottle(tint('#8b95c8', i % 5 === 2 ? '#6f79ae' : '#a3aede', rnd() * 0.6), 0.2), r: 0.01, div: 0.5, surf: [0.55, 0.35, 0, 0] });
        for (let i = 0; i < n; i += 2) k.box(-run / 2 + ((i + 1) * run) / n, 0, 0, 0.05, 0.022, wide - 0.5, { col: '#c5cdf2', r: 0.006, surf: METAL });
        for (const q of [-1, 1]) {
          k.box(0, -0.2, q * (wide / 2 - 0.05), run, 0.21, 0.1, { col: '#5d68a0', r: 0.015, div: 0.6, surf: STEEL });
          k.box(0, 0.008, q * (wide / 2 - 0.05), run - 0.02, 0.022, 0.105, { col: EDGE, r: 0.008, surf: [0.62, 0, 0.03, 0] });
        }
        const bays = max(1, Math.round(run / 0.9));
        const bay = run / bays;
        k.box(0, -0.62, seen * (wide / 2 - 0.06), run - bay, 0.07, 0.07, { col: '#6c77b0', r: 0.01, div: 0.8, surf: STEEL });
        for (let i = 0; i < bays; i++) for (const q of [-1, 1]) k.at([-run / 2 + (i + 0.5 + q * 0.25) * bay, -0.38, seen * (wide / 2 - 0.06)], () => k.box(0, -0.27, 0, 0.055, 0.54, 0.055, { col: '#7f8ac2', r: 0.008, surf: STEEL }), { rz: -q * atan2(bay / 2, 0.45) });
      }, { rz: slope });
      return;
    }
    k.at([0, up / 2, 0], () => {
      if (p.look === 'boards' || !p.look) {
        const n = Math.round(run / 0.29);
        for (let i = 0; i < n; i++) {
          const c = tint(tint('#d29a62', '#b97f4e', rnd()), pick(['#e8bb84', '#8f5c3c', '#c9a08a']), rnd() * 0.4);
          k.box(-run / 2 + ((i + 0.5) * run) / n, -0.062 - rnd() * 0.006, 0, run / n - 0.018, 0.062, wide - 0.05, { col: (x, _y, z) => tint(c, '#6a4028', 0.34 * speck(x * 3, i, z * 0.3, 6)), r: 0.012, div: 0.6, surf: [0.74, 0, 0, 0] });
          // Something for the feet to push against, every so often.
          if (i % 3 === 1) k.box(-run / 2 + ((i + 0.5) * run) / n, -0.004, 0, 0.04, 0.026, wide - 0.4, { col: '#8a5a38', r: 0.008 });
        }
      }
      for (const q of [-1, 1]) {
        k.box(0, -0.16, q * (wide / 2 - 0.045), run, 0.172, 0.09, { col: '#c98a50', r: 0.012, div: 0.6 });
        k.box(0, -0.008, q * (wide / 2 - 0.045), run - 0.02, 0.022, 0.095, { col: EDGE, r: 0.008, surf: [0.62, 0, 0.03, 0] });
      }
    }, { rz: slope });
    // What holds it up: more of the same, cut to fit.
    for (let y = 0.02; y < up - 0.22; y += 0.21) {
      const from = -long / 2 + ((y + 0.32) / up) * long;
      if (long / 2 - from > 0.15) k.box((from + long / 2) / 2, y, seen * (wide / 2 - 0.09), long / 2 - from, 0.19, 0.05, { col: worn(tint('#a06a42', pick(['#7a4d32', '#c08a5a']), rnd() * 0.5), 0.35), r: 0.01, div: 0.6 });
    }
    const posts = max(2, Math.round(long / 1.3));
    for (let i = 1; i <= posts; i++) {
      const y = (up * i) / posts - 0.16;
      if (y > 0.1) for (const q of [-1, 1]) k.box(-long / 2 + (long * i) / posts - 0.06, 0, q * (wide / 2 - 0.08), 0.11, y, 0.11, { col: worn('#b57c4c', 0.35), r: 0.014, div: 0.6 });
    }
    k.box(long / 2 - 0.03, 0, 0, 0.05, up - 0.1, wide - 0.1, { col: worn('#8a5a3a', 0.35), r: 0, div: 0.5 });
  }, { ry });
}

/** Deck tiles and quay stones need to know what is next to them, so they come with the map. */
export function slabOf(k: Kit, p: Placed, shut: Buried, at: V3 = [p.x, p.z ?? 0, p.y], own?: (j: Job) => void): void {
  if (!p.size) return;
  const { w, d, h } = p.size;
  const local: Buried = (x, y, z) => shut(x + at[0], y + at[1], z + at[2]);
  const job: Job = { k, p, w, d, h, shut: local };
  k.at(at, () => {
    if (own) return own(job);
    if (p.slope) return climb(job);
    const look = p.look ?? (p.kind === 'lift' ? 'lift' : 'boards');
    (LOOKS[look] ?? LOOKS.stone!)(job);
  });
}
LOOKS.tile = (j) => {
  const { k, w, d, h, shut } = j;
  k.box(0, 0, 0, w - 0.04, h - 0.05, d - 0.04, { col: worn('#6d62a4', 0.3), r: 0.02, div: 0.5 });
  // Mosaic, all the way round. Some of it has gone home with people.
  const row = 0.2;
  for (let r = 0; r * row + 0.12 < h - 0.16; r++) sides(j, 0.42, (u, len, i) => {
    if (rnd() < 0.1) return;
    k.box(u, 0.08 + r * row, 0, len - 0.03, row - 0.028, 0.012, { col: tint(pick(['#5fc6d6', '#4aa7cc', '#7fd8da', '#6f7fd0']), '#ffffff', ((i + r) % 5 === 0 ? 0.4 : 0) + rnd() * 0.1), r: 0, surf: [0.3, 0, 0.02, 0] });
  });
  lay(k, -w / 2, -d / 2, w, d, h, 0.9, 0.9, (i, n) => {
    const c = tint((i + n) % 2 ? '#d3c8ec' : '#c2b5e0', pick(['#ffffff', '#a99bd0', '#e8c9dc']), rnd() * 0.22);
    return (x, _y, z) => tint(c, '#7a6fae', 0.18 * speck(x, 1, z, 3));
  }, { flat: true, surf: [0.42, 0, 0, 0], skip: under(shut, h + 0.1), sink: 0.004 });
  lip(j, 0.13);
};
LOOKS.quay = (j) => {
  const { k, p, w, d, h, shut } = j;
  const col = p.paint ?? '#8a5a4c';
  // Dry above, and a tidemark, and what grows below it.
  k.box(0, 0, 0, w - 0.02, h - 0.05, d - 0.02, { col: (x, y, z) => (y > 0.86 ? tint(col, '#1b1a3a', 0.1 * speck(x, y, z, 3)) : tint(tint(col, '#24483f', 0.75), '#101a30', 0.5 * speck(x, y, z, 2))), r: 0, div: 0.6 });
  masonry(j, col, 0.8, h - 0.1, { share: 0.3, long: 0.6 });
  masonry(j, '#35564c', 0.06, 0.76, { share: 0.14, long: 0.6, tones: ['#3f6b58', '#2c4a4a', '#547a5a'] });
  lay(k, -w / 2 + 0.3, -d / 2 + 0.3, w - 0.6, d - 0.6, h, 1.35, 0.94, () => mottle(tint(tint('#8f8db4', '#a39ec0', rnd()), pick(['#b09cae', '#7f8bb0', '#a89f9c']), 0.4 * rnd()), 0.26, '#3f3c66'), { flat: true, bond: true, skip: under(shut, h + 0.1) });
  // Coping: longer, paler stones round the edge.
  for (const s of [-1, 1]) {
    lay(k, -w / 2, s > 0 ? d / 2 - 0.3 : -d / 2, w, 0.3, h, 1.5, 0.3, () => mottle(tint('#c2b8cc', '#a89fc0', rnd()), 0.2, '#4a4668'), { flat: true });
    lay(k, s > 0 ? w / 2 - 0.3 : -w / 2, -d / 2 + 0.3, 0.3, d - 0.6, h, 0.3, 1.5, () => mottle(tint('#c2b8cc', '#a89fc0', rnd()), 0.2, '#4a4668'), { flat: true });
  }
  lip(j);
};
/** Some of them are worth making by hand. */
export type Special = (p: Placed, i: number) => ((j: Job) => void) | undefined;
/** Every floor of a map that stays where it is. */
export function floors(k: Kit, layout: readonly Placed[], mine: Special = () => undefined): void {
  const shut = buried(layout);
  layout.forEach((p, i) => {
    if (settled(p) && !platform(p)) slabOf(k, p, shut, undefined, mine(p, i));
  });
}
/** The ones that move, each about its own middle. */
export function movers(layout: readonly Placed[], mine: Special = () => undefined): Record<string, Kit> {
  const out: Record<string, Kit> = {};
  layout.forEach((p, i) => {
    if (!p.size || settled(p)) return;
    const k = (out[`slab_${i}`] = new Kit());
    slabOf(k, p, () => false, [0, 0, 0], mine(p, i));
  });
  return out;
}
