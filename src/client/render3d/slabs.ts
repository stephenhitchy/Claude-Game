import { ARENA } from '../../shared/sim/arena.ts';
import type { Placed } from '../../shared/sim/chaos/things.ts';
import { type Backdrop, BACKDROPS, DANCE, FLOOR, type Patch, PATCHES, type Plan } from '../plan.ts';
import { makeRng } from '../../shared/sim/rng.ts';

/**
 * What terrain looks like, made from the same numbers it is walked on with.
 * No Three.js in here: it only fills in lists, so the shapes can be tested and
 * looked at anywhere. Scene axes: x along the shops, y up, z toward the viewer.
 *
 * One promise to the player: anything with a pale edge round the top can be
 * stood on. Nothing else in the street has one.
 */
export interface Shape {
  position: number[];
  normal: number[];
  color: number[];
  /** Roughness, metalness, glow, accent. The same four the models carry. */
  surface: number[];
}
type P3 = readonly [number, number, number];
type Finish = readonly [rough: number, metal: number, glow: number];
const MATT: Finish = [0.85, 0, 0];
const STEEL: Finish = [0.42, 0.55, 0];
const LIT: Finish = [0.6, 0, 1];

/** Painted colours are given as people write them. Light is added up in straight lines. */
const paint = (hex: string, k = 1): P3 => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.min(1, (c / 255) ** 2.2 * k)) as unknown as P3;
};
export const EDGE = '#fff1c9';

class Maker {
  readonly shape: Shape = { position: [], normal: [], color: [], surface: [] };
  /** Four corners, going round so that the front faces you, in one colour. */
  quad(a: P3, b: P3, c: P3, d: P3, col: P3, f: Finish = MATT): void {
    // From corner to corner across it, not along two edges: a triangle is a quad with a corner said twice, and one of those edges is no length at all. That way up is no way up, and is drawn black.
    const [u, v] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const, [d[0] - b[0], d[1] - b[1], d[2] - b[2]] as const];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    const l = Math.hypot(...n) || 1;
    for (const p of [a, b, c, a, c, d]) {
      this.shape.position.push(...p);
      this.shape.normal.push(n[0] / l, n[1] / l, n[2] / l);
      this.shape.color.push(...col);
      this.shape.surface.push(f[0], f[1], f[2], 0);
    }
  }
  /** A box from one corner to the other. The underside is left out unless asked for: nobody looks up. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: P3, f: Finish = MATT, top = col): void {
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, f);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, f);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, f);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, f);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, f);
  }
}
/** Letters out of blocks, five high, for signs that have to be read from across town. */
const LETTERS: Record<string, readonly string[]> = {
  A: ['010', '101', '111', '101', '101'], F: ['111', '100', '110', '100', '100'], T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], R: ['110', '101', '110', '101', '101'],
  H: ['101', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], L: ['100', '100', '100', '100', '111'], C: ['111', '100', '100', '100', '111'], K: ['101', '101', '110', '101', '101'], 8: ['111', '101', '111', '101', '111'], ' ': ['000', '000', '000', '000', '000'], U: ['101', '101', '101', '101', '111'], S: ['111', '100', '111', '001', '111'], G: ['111', '100', '101', '101', '111'], D: ['110', '101', '101', '101', '110'],
};
function word(m: Maker, text: string, x: number, y: number, w: number, h: number, z: number, color = '#fff6de'): void {
  const [cw, ch] = [w / (text.length * 4 - 1), h / 5];
  [...text].forEach((c, i) => LETTERS[c]!.forEach((row, r) => [...row].forEach((on, k) => {
    if (on !== '1') return;
    const [a, b] = [x + (i * 4 + k) * cw, y + (4 - r) * ch];
    m.quad([a, b, z], [a + cw, b, z], [a + cw, b + ch, z], [a, b + ch, z], paint(color), LIT);
  })));
}
/** Paint goes all over these, and only down the sides of the rest. */
const TINTED = new Set(['grey', 'container', 'float', 'awning', 'board', 'mushroom', 'cart', 'bed']);
/** The colours of a kind of floor, before anybody paints it. */
const PLAIN: Record<NonNullable<Placed['look']> | 'lift', { side: string; top: string; finish: Finish }> = {
  // A greybox. It is not a style.
  grey: { side: '#747c84', top: '#8b9298', finish: [0.92, 0, 0] },
  office: { side: '#d8705a', top: '#8d86b4', finish: MATT },
  container: { side: '#3f9f8c', top: '#6fc4b2', finish: STEEL },
  bridge: { side: '#5d6796', top: '#8791c4', finish: STEEL },
  stairs: { side: '#7d6a86', top: '#b5a4c4', finish: MATT },
  boards: { side: '#9a6a44', top: '#d9a066', finish: MATT },
  beam: { side: '#e0a02c', top: '#ffcb45', finish: STEEL },
  lift: { side: '#54608f', top: '#9aa6dc', finish: STEEL },
  parking: { side: '#4a5388', top: '#7a84b8', finish: MATT },
  stone: { side: '#8a6fb8', top: '#b7a4da', finish: MATT },
  pillar: { side: '#6d77ac', top: '#8d97c8', finish: MATT },
  billboard: { side: '#1b2654', top: '#33427c', finish: STEEL },
  grate: { side: '#2a2f55', top: '#171a36', finish: STEEL },
  fan: { side: '#5d6796', top: '#1b2044', finish: STEEL },
  water: { side: '#1d5f9c', top: '#2f8fd0', finish: [0.08, 0.15, 0.1] },
  board: { side: '#d9e2ff', top: '#5fd0ff', finish: MATT },
  float: { side: '#ff7fb4', top: '#ffa6cb', finish: [0.35, 0, 0.05] },
  awning: { side: '#c8443f', top: '#ff8a6b', finish: MATT },
  belt: { side: '#3b4270', top: '#23284d', finish: MATT },
  tile: { side: '#7a6fae', top: '#cbbfe8', finish: [0.6, 0, 0.02] },
  quay: { side: '#8a5a4c', top: '#8f8fbe', finish: MATT },
  hull: { side: '#2f6fc4', top: '#c99a68', finish: [0.5, 0.1, 0] },
  pit: { side: '#04050f', top: '#04050f', finish: [1, 0, 0] },
  // Drawn by `pads.ts`, and better.
  pad: { side: '#232a52', top: '#39427a', finish: STEEL },
  med: { side: '#cfe9dd', top: '#f4fffa', finish: MATT },
  mushroom: { side: '#f3e2c8', top: '#ff5d6e', finish: [0.4, 0, 0.05] },
  log: { side: '#6a4a34', top: '#8a6444', finish: MATT },
  trunk: { side: '#5d4232', top: '#c79a68', finish: MATT },
  ruin: { side: '#7f8f7a', top: '#a9b89f', finish: MATT },
  thatch: { side: '#a8854a', top: '#d6b56c', finish: MATT },
  rock: { side: '#7a5a48', top: '#a88870', finish: MATT },
  cart: { side: '#5a607f', top: '#ffcf4a', finish: STEEL },
  shack: { side: '#8a5a3a', top: '#8e98b8', finish: MATT },
  panel: { side: '#5d3b63', top: '#c79a5e', finish: MATT },
  gallery: { side: '#6b3f5c', top: '#a3324f', finish: MATT },
  shelf: { side: '#6a4630', top: '#8f6444', finish: MATT },
  dining: { side: '#7a4a30', top: '#f3e8da', finish: MATT },
  conservatory: { side: '#5f9a86', top: '#b9d8c4', finish: MATT },
  bed: { side: '#8a5a3a', top: '#f1e6f4', finish: MATT },
  wall: { side: '#5d3b63', top: '#efe2d0', finish: MATT },
  door: { side: '#8a5638', top: '#a56a44', finish: MATT },
  crack: { side: '#8a7a8a', top: '#a89aa8', finish: MATT },
  trapdoor: { side: '#7a5a40', top: '#8f6a48', finish: MATT },
  rotten: { side: '#6a4a3a', top: '#8f6a48', finish: MATT },
  plate: { side: '#5f6f58', top: '#a8b094', finish: MATT },
  glass: { side: '#dfeee6', top: '#f4fbf6', finish: MATT },
  hedge: { side: '#2f6a4a', top: '#4f9a5a', finish: MATT },
  shingle: { side: '#5a3a4a', top: '#7a4a5a', finish: MATT },
  bath: { side: '#5f8f9f', top: '#9fc6d0', finish: MATT },
  stove: { side: '#8d97c8', top: '#e8dfe6', finish: MATT },
  crate: { side: '#8a5a30', top: '#c98a50', finish: MATT },
  girder: { side: '#5a607f', top: '#8d97c8', finish: MATT },
  totem: { side: '#7f8f7a', top: '#a9b89f', finish: MATT },
  idol: { side: '#c98a1c', top: '#ffcf4a', finish: MATT },
  root: { side: '#4a3a30', top: '#6f5a44', finish: MATT },
  nugget: { side: '#c98a1c', top: '#ffcf4a', finish: MATT },
  tin: { side: '#5a6080', top: '#8e98b8', finish: MATT },
  phone: { side: '#5a3fc0', top: '#8a6fe8', finish: MATT },
  wash: { side: '#3f8fd8', top: '#8fd0ee', finish: MATT },
  scrap: { side: '#c9566b', top: '#d88a94', finish: STEEL },
  tires: { side: '#2a2a3c', top: '#4a4a62', finish: MATT },
  bus: { side: '#ffc23b', top: '#ffe08a', finish: MATT },
  kennel: { side: '#d8705a', top: '#a84a3a', finish: MATT },
  ejector: { side: '#22222e', top: '#ff5d5d', finish: LIT },
  gondola: { side: '#ffcb45', top: '#fff1c9', finish: MATT },
  chip: { side: '#e8485e', top: '#ff7a8a', finish: MATT },
  felt: { side: '#6a3a2a', top: '#1f7a55', finish: MATT },
  rail: { side: '#c98a2c', top: '#ffb13b', finish: MATT },
  marble: { side: '#8a6fb8', top: '#b8a0d8', finish: MATT },
  vault: { side: '#8f8ca4', top: '#c7cff2', finish: MATT },
  gold: { side: '#e0a93f', top: '#ffcf4a', finish: MATT },
  roulette: { side: '#8a3a2a', top: '#c94a3a', finish: MATT },
  playfield: { side: '#2a2f7a', top: '#3a40a0', finish: MATT },
  bumper: { side: '#ff5d98', top: '#ffffff', finish: MATT },
  target: { side: '#ff5d6e', top: '#ffffff', finish: MATT },
  butte: { side: '#b87a4e', top: '#d89a68', finish: MATT },
  sandstone: { side: '#c9a068', top: '#e0bc84', finish: MATT },
  dust: { side: '#d0a878', top: '#e0b888', finish: MATT },
  quicksand: { side: '#c9a068', top: '#e8cc94', finish: MATT },
  grave: { side: '#a8a0b4', top: '#c8c0d4', finish: MATT },
  bull: { side: '#a85a3a', top: '#d88a5a', finish: MATT },
  well: { side: '#8f8ca0', top: '#3f9ad0', finish: MATT },
  trestle: { side: '#7a4a34', top: '#a06a48', finish: MATT },
  rockstep: { side: '#b87a4e', top: '#d89a68', finish: MATT },
  apron: { side: '#5a6078', top: '#5a6078', finish: MATT },
  plane: { side: '#dfe6ff', top: '#eef2ff', finish: MATT },
  wing: { side: '#a9b4e6', top: '#c7cff2', finish: MATT },
  engine: { side: '#5a6fb0', top: '#8f9ad8', finish: MATT },
  seat: { side: '#4f63d8', top: '#6f84e8', finish: MATT },
  tower: { side: '#dfe6ff', top: '#8f9ad8', finish: MATT },
  digger: { side: '#e0a52c', top: '#ffcb45', finish: MATT },
  loo: { side: '#3f7fc4', top: '#e8eeff', finish: MATT },
  stud: { side: '#efe6d8', top: '#fff6ea', finish: MATT },
  slab: { side: '#8f8ca4', top: '#b4b0c4', finish: MATT },
  cement: { side: '#8f8ca0', top: '#a8a4b4', finish: MATT },
  mixer: { side: '#c97a2a', top: '#e8963a', finish: MATT },
  lock: { side: '#4a3a3a', top: '#6a5a50', finish: MATT },
  sand: { side: '#d8b878', top: '#e8cc8c', finish: MATT },
  slide: { side: '#c93a4e', top: '#e8485e', finish: MATT },
  castle: { side: '#ff7fb4', top: '#ff9ec8', finish: MATT },
  ice: { side: '#a8d8e8', top: '#dff4ff', finish: MATT },
  mire: { side: '#3a3a2c', top: '#4a4a34', finish: MATT },
  leaf: { side: '#2f8a5a', top: '#57b05f', finish: MATT },
  blowhole: { side: '#5f6f58', top: '#2a4a44', finish: MATT },
  flags: { side: '#6a7a66', top: '#94a38c', finish: MATT },
};

/** Every floor of a street that stays where it is, as one shape: one thing to draw instead of sixty. */
export function floors(layout: readonly Placed[], lantern = false): Shape {
  const all: Shape = { position: [], normal: [], color: [], surface: [] };
  for (const p of layout) {
    if (!settled(p)) continue;
    const s = lantern && p.look !== 'pad' && p.look !== 'med' ? valleyBlock(p) : slab(p);
    for (let i = 0; i < s.position.length; i += 3) all.position.push(s.position[i]! + p.x, s.position[i + 1]! + (p.z ?? 0), s.position[i + 2]! + p.y);
    for (const k of ['normal', 'color', 'surface'] as const) for (const n of s[k]) all[k].push(n);
  }
  return all;
}
/** Terrain that will never move, break or be picked up. */
export const settled = (p: Placed): boolean => (p.kind === 'deck' || p.kind === 'ramp') && !p.turns;

/** Simple massing for Lantern Bend. Separate the floors even in the absence of art.
 * The two silhouette marks are traversal hints, visible without relying on colour. */
function valleyBlock(p: Placed): Shape {
  const z = p.z ?? 0;
  if (p.slope) return slab({ ...p, look: 'grey', paint: '#ba9464' });
  if (!p.round) {
    const tint = p.look === 'bridge' ? (z > 6 ? '#9b7859' : '#67908b')
      : p.size!.h > 12 ? '#364851' : z > 6 ? '#695748'
      : p.x >= 28 && !z ? '#426184' : '#425757';
    return slab({ ...p, look: 'grey', paint: tint });
  }
  const m = new Maker();
  const r = p.size!.w / 2, h = p.size!.h, top = h + .009;
  const cap = p.look === 'mushroom', stone = p.look === 'ruin';
  const tint = cap ? p.paint! : stone ? '#4c91a3' : '#4e4846';
  const around = (i: number, y: number, scale = 1): P3 => {
    const a = i * Math.PI / 12;
    return [Math.sin(a) * r * scale, y, Math.cos(a) * r * scale];
  };
  const lit: Finish = [.75, 0, .34];
  for (let i = 0; i < 24; i++) {
    const j = i + 1;
    m.quad(around(i, 0), around(j, 0), around(j, h), around(i, h), paint(tint), cap ? lit : MATT);
    // A bridge post stops flush with the deck in collision. Offset its visible cap
    // just enough to avoid overlapping the planks at exactly the same depth.
    const end = p.look === 'trunk' && h === 7.2 ? h - .012 : h;
    m.quad([0, end, 0], around(i, end), around(j, end), [0, end, 0], paint(tint, 1.13), cap ? lit : MATT);
    if (!cap) continue;
    m.quad([0, 0, 0], around(j, 0), around(i, 0), [0, 0, 0], paint(tint, .67), lit);
    m.quad(around(i, top, .9), around(i, top), around(j, top), around(j, top, .9), paint('#e7f5fb'), lit);
  }
  if (cap) {
    const ink = paint('#162d40');
    if (p.spring) {
      for (const k of [-.4, .17]) for (const s of [-1, 1]) {
        const lo = Math.min(0, s * .7), hi = Math.max(0, s * .7);
        const at = (x: number, dz: number): P3 => [x, top, k + Math.abs(x) * .58 + dz];
        m.quad(at(lo,.23), at(hi,.23), at(hi,0), at(lo,0), ink);
      }
    } else lie(m, -1, -.16, 1, .16, top, ink);
  }
  return m.shape;
}

const lie = (m: Maker, x0: number, z0: number, x1: number, z1: number, y: number, col: P3, f: Finish = MATT) => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, f);
/** What stands behind a street, with its windows. */
function building(b: Maker, list: readonly Backdrop[]): void {
  for (const q of list) {
    const [x1, z1] = [q.x + q.w, q.y + q.d];
    b.box(q.x, 0, q.y, x1, q.h, z1, paint(q.color), MATT, paint(q.color, 0.6));
    b.box(q.x - 0.06, q.h, q.y - 0.06, x1 + 0.06, q.h + 0.16, z1 + 0.06, paint(q.color, 1.3));
    const shop = q.y < 0;
    const lo = q.from ?? 0.55;
    const cols = Math.round((shop ? q.w : q.d) / 1.15);
    for (let i = 0; i < cols; i++) for (let j = 0; j < q.rows; j++) {
      const on = (i * 5 + j * 3) % 4 !== 1;
      const [col, f]: [P3, Finish] = on ? [paint((i + j) % 3 ? '#ffcf7a' : '#ff9ec2', 0.85), LIT] : [paint('#232c5c'), [0.2, 0.2, 0]];
      const [u0, u1] = [((i + 0.2) / cols), ((i + 0.8) / cols)];
      const [y0, y1] = [lo + (j * (q.h - lo - 0.15)) / q.rows, lo + ((j + 0.62) * (q.h - lo - 0.15)) / q.rows];
      if (shop) b.quad([q.x + q.w * u0, y0, z1 + 0.012], [q.x + q.w * u1, y0, z1 + 0.012], [q.x + q.w * u1, y1, z1 + 0.012], [q.x + q.w * u0, y1, z1 + 0.012], col, f);
      else b.quad([x1 + 0.012, y0, z1 - q.d * u0], [x1 + 0.012, y0, z1 - q.d * u1], [x1 + 0.012, y1, z1 - q.d * u1], [x1 + 0.012, y1, z1 - q.d * u0], col, f);
    }
  }
}
/** Posts and two bars. Past it there is only downwards. */
function rail(g: Maker, x0: number, z0: number, x1: number, z1: number, up = 0): void {
  const bar = paint('#a9b4e6');
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5);
  for (let i = 0; i <= n; i++) {
    const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
    g.box(x - 0.05, up, z - 0.05, x + 0.05, up + 0.62, z + 0.05, bar, STEEL);
  }
  for (const y of [0.3, 0.58]) g.box(Math.min(x0, x1) - 0.025, up + y, Math.min(z0, z1) - 0.025, Math.max(x0, x1) + 0.025, up + y + 0.05, Math.max(z0, z1) + 0.025, bar, STEEL);
}

/**
 * A place that is not on the corner: its ground, its outside, what is behind
 * it, and what is past the edge. `behind` casts shadows and `far` does not.
 */
export function away(w: number, d: number, plan: Plan): { ground: Shape; behind: Shape; far: Shape } {
  const [g, b, o] = [new Maker(), new Maker(), new Maker()];
  plan.patches.forEach((p: Patch, i) => {
    const y = p.z ?? -0.01 + i * 0.003;
    lie(g, p.x0, p.y0, p.x1, p.y1, y, paint(p.color));
    if (!p.joints) return;
    const line = paint(p.joints.color);
    for (let x = p.x0 + p.joints.every; x < p.x1 - 0.1; x += p.joints.every) lie(g, x, p.y0, x + 0.045, p.y1, y + 0.001, line);
    for (let z = p.y0 + p.joints.every; z < p.y1 - 0.1; z += p.joints.every) lie(g, p.x0, z, p.x1, z + 0.045, y + 0.001, line);
  });
  building(b, plan.backdrops);

  // The outside of it, going down, on the two sides anybody can see.
  const { color, down, windows } = plan.skin;
  const rows = windows ? Math.floor(down / 1.5) : 3;
  for (let j = 0; j < rows; j++) {
    const [y1, y0] = [(-j * down) / rows, (-(j + 1) * down) / rows];
    const skin = paint(color, 0.85 - (0.6 * j) / rows);
    o.quad([-4, y0, d], [w, y0, d], [w, y1, d], [-4, y1, d], skin);
    o.quad([w, y0, d], [w, y0, -4], [w, y1, -4], [w, y1, d], skin);
    if (!windows) continue;
    const lit = (i: number): [P3, Finish] => ((i * 7 + j * 11 + ((i * j) % 5)) % 5 < 2 ? [paint((i + j) % 4 ? '#ffb95e' : '#e87fb0', 0.5 - (0.35 * j) / rows), [0.6, 0, 0.55]] : [paint('#1c2350'), [0.2, 0.2, 0]]);
    for (let i = 0; i * 1.5 < w + 3; i++) {
      const [col, f] = lit(i);
      const x = -3.6 + i * 1.5;
      o.quad([x, y0 + 0.35, d + 0.012], [x + 0.85, y0 + 0.35, d + 0.012], [x + 0.85, y1 - 0.3, d + 0.012], [x, y1 - 0.3, d + 0.012], col, f);
    }
    for (let i = 0; i * 1.5 < d + 3; i++) {
      const [col, f] = lit(i + 2);
      const z = d - 0.4 - i * 1.5;
      o.quad([w + 0.012, y0 + 0.35, z], [w + 0.012, y0 + 0.35, z - 0.85], [w + 0.012, y1 - 0.3, z - 0.85], [w + 0.012, y1 - 0.3, z], col, f);
    }
  }
  const { fall, sign, arch, pipe } = plan;
  // A quay stands higher than the ground does, so its railing does too.
  const up = plan.past === 'water' ? 1.2 : 0;
  rail(b, 0.05, d - 0.05, w - 0.05, d - 0.05, up);
  if (fall) {
    rail(b, w - 0.05, 0.1, w - 0.05, fall.y0 - 0.1, up);
    rail(b, w - 0.05, fall.y1 + 0.1, w - 0.05, d - 0.05, up);
    // Over it goes, in three goes, with white where it lands.
    const steps = [[0, fall.top], [0.5, -0.4], [0.85, -down]] as const;
    for (let i = 0; i < 2; i++) o.quad([w + steps[i + 1]![0], steps[i + 1]![1], fall.y1], [w + steps[i + 1]![0], steps[i + 1]![1], fall.y0], [w + steps[i]![0], steps[i]![1], fall.y0], [w + steps[i]![0], steps[i]![1], fall.y1], paint(i ? '#7cc8f2' : '#4fa8e0'), [0.1, 0.1, 0.12]);
    for (let i = 0; i < 14; i++) o.quad([w + 0.86, -down, fall.y0 + i * 0.5 + 0.3], [w + 0.86, -down, fall.y0 + i * 0.5 + 0.12], [w + 0.06, fall.top + 0.01, fall.y0 + i * 0.5 + 0.12], [w + 0.06, fall.top + 0.01, fall.y0 + i * 0.5 + 0.3], paint('#d8f1ff', 0.8), [0.3, 0, 0.2]);
    o.box(w + 0.7, -down, fall.y0 - 0.3, w + 2.2, -down + 0.05, fall.y1 + 0.3, paint('#cfeaff', 0.8), [0.3, 0, 0.2]);
  } else rail(b, w - 0.05, 0.1, w - 0.05, d - 0.05, up);
  if (sign) {
    b.box(sign.x - 0.15, sign.z - 0.12, sign.y - 0.12, sign.x + sign.w + 0.15, sign.z, sign.y, paint('#1b2654'), STEEL);
    word(b, sign.text, sign.x, sign.z + 0.06, sign.w, sign.h, sign.y + 0.02, sign.color);
    word(b, sign.text, sign.x + 0.05, sign.z + 0.01, sign.w, sign.h, sign.y - 0.04, '#1b2654');
  }
  if (arch) {
    const { y0, y1, h } = arch;
    b.box(-4, h, y0, 0, h + 1.5, y1, paint('#6a5a9a'), MATT, paint('#54477e'));
    for (let i = 0; i < 12; i++) b.box(-0.02, h - 0.05, y0 + (i * (y1 - y0)) / 12 + 0.03, 0.14, h + 0.4, y0 + ((i + 1) * (y1 - y0)) / 12 - 0.03, paint(i % 2 ? '#b9a9cf' : '#a493be'));
    b.quad([-0.6, 0, y1], [-0.6, 0, y0], [-0.6, h, y0], [-0.6, h, y1], paint('#0b1030'));
    b.quad([-0.6, h, y1], [-0.6, h, y0], [0, h, y0], [0, h, y1], paint('#141b45'));
  }
  if (pipe) {
    const [n, r] = [12, 0.62];
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const at = (x: number, q: number, k: number): P3 => [x, pipe.z + Math.sin(a + (c - a) * q) * r * k, pipe.y - Math.cos(a + (c - a) * q) * r * k];
      b.quad(at(0, 0, 1), at(0, 1, 1), at(0.62, 1, 1), at(0.62, 0, 1), paint('#6fbf9a'), STEEL);
      b.quad(at(0.5, 0, 1.18), at(0.5, 1, 1.18), at(0.72, 1, 1.18), at(0.72, 0, 1.18), paint('#8fe0b8'), STEEL);
      b.quad(at(0.72, 1, 1.18), at(0.72, 0, 1.18), at(0.72, 0, 0.82), at(0.72, 1, 0.82), paint('#8fe0b8'), STEEL);
      b.quad(at(0.5, 1, 0.84), at(0.5, 0, 0.84), at(0.5, 0, 0), at(0.5, 1, 0), paint('#0d1430'));
    }
  }

  // And past that.
  const rnd = makeRng(41);
  const deep = -down - (plan.past === 'city' ? 1 : 0);
  if (plan.past === 'city') {
    lie(o, -70, -70, w + 60, d + 60, deep, paint('#191d47'));
    for (let i = 0; i < 9; i++) {
      // Streets, with everybody still out on them.
      lie(o, -30, d + 3.2 + i * 6, w + 44, d + 4.1 + i * 6, deep + 0.02, paint('#ff9a4a', 0.32), [0.9, 0, 0.5]);
      lie(o, w + 3.2 + i * 6, -30, w + 4.1 + i * 6, d + 44, deep + 0.03, paint('#ff9a4a', 0.32), [0.9, 0, 0.5]);
    }
    const tones = ['#2b3570', '#33306f', '#27406f', '#3b2f68', '#24305f'];
    for (let i = -9; i < 13; i++) for (let j = -9; j < 12; j++) {
      const [x, z] = [w + 4.5 + (i - 5) * 6 + 0.3, d + 4.5 + (j - 4) * 6 + 0.3];
      // Not where the hotel is.
      if (x > -9 && z > -9 && x < w + 3 && z < d + 3) continue;
      const near = Math.max(x - w, z - d);
      if (Math.max(x - w, z - d) > 38 || rnd() < 0.08) continue;
      // In front, never as high as the street. Nobody came to look at an office block.
      const h = Math.min(2 + rnd() * (near > 8 ? 7.5 : 5), near > 2 ? -deep - 0.2 : 99);
      const [bw, bd] = [3.4 + rnd() * 1.6, 3.4 + rnd() * 1.6];
      o.box(x, deep, z, x + bw, deep + h, z + bd, paint(tones[Math.floor(rnd() * tones.length)]!), MATT, paint('#3a4384'));
      const floors = Math.floor(h / 0.9);
      for (let f = 0; f < floors; f++) for (let k = 0; k < 4; k++) {
        const glow = paint(rnd() < 0.75 ? '#ffc56a' : '#8fb8ff', 0.7);
        const [y0, y1] = [deep + 0.3 + f * 0.9, deep + 0.75 + f * 0.9];
        if (rnd() < 0.45) o.quad([x + 0.4 + k * 0.85, y0, z + bd + 0.01], [x + 0.85 + k * 0.85, y0, z + bd + 0.01], [x + 0.85 + k * 0.85, y1, z + bd + 0.01], [x + 0.4 + k * 0.85, y1, z + bd + 0.01], glow, LIT);
        if (rnd() < 0.45) o.quad([x + bw + 0.01, y0, z + bd - 0.4 - k * 0.85], [x + bw + 0.01, y0, z + bd - 0.85 - k * 0.85], [x + bw + 0.01, y1, z + bd - 0.85 - k * 0.85], [x + bw + 0.01, y1, z + bd - 0.4 - k * 0.85], glow, LIT);
      }
    }
  } else if (plan.past === 'dark') lie(o, -70, -70, w + 60, d + 60, deep, paint('#0c0d22'));
  else {
    lie(o, -70, -70, w + 60, d + 60, deep, paint('#122a55'), [0.12, 0.1, 0.02]);
    for (let i = 0; i < 90; i++) {
      // Lights from somewhere, broken up.
      const [x, z] = [-6 + rnd() * (w + 30), -6 + rnd() * (d + 30)];
      if (x < w + 2.4 && z < d + 1) continue;
      lie(o, x, z, x + 0.5 + rnd() * 1.4, z + 0.07, deep + 0.02, paint(rnd() < 0.5 ? '#ffb45c' : '#8fd0ff', 0.5), [0.2, 0, 0.45]);
    }
    for (const [x, z, long, col] of [[w + 5, 3, 0, '#c9566b'], [w + 7.5, 19, 0, '#3f9f8c'], [4, d + 3.4, 1, '#d9a441'], [13, d + 5, 1, '#5a6fd0'], [22, d + 3.2, 1, '#8a5fc0']] as const) {
      // Other people's boats.
      const [bw, bd] = long ? [5, 1.7] : [1.7, 5];
      o.box(x, deep - 0.1, z, x + bw, deep + 0.75, z + bd, paint(col), MATT, paint('#c99a68'));
      const [cx, cz] = [x + bw * 0.28, z + bd * 0.28];
      o.box(cx, deep + 0.75, cz, cx + bw * 0.42, deep + 1.4, cz + bd * 0.42, paint('#e8e2ff', 0.8), MATT, paint('#8d86b4'));
      o.quad([cx + 0.1, deep + 0.95, cz + bd * 0.42 + 0.01], [cx + bw * 0.42 - 0.1, deep + 0.95, cz + bd * 0.42 + 0.01], [cx + bw * 0.42 - 0.1, deep + 1.25, cz + bd * 0.42 + 0.01], [cx + 0.1, deep + 1.25, cz + bd * 0.42 + 0.01], paint('#ffcf7a'), LIT);
    }
  }
  return { ground: g.shape, behind: b.shape, far: o.shape };
}

/**
 * The ground of The Roost District past where The Strip stops, its edge, the
 * road going on, and what stands behind it. `lit` is the dance floor, which
 * has a light of its own.
 */
export function district(w: number, d: number): { ground: Shape; behind: Shape; lit: Shape } {
  const [g, b, l] = [new Maker(), new Maker(), new Maker()];
  PATCHES.forEach((p, i) => {
    // The first three are the pavement, side by side. Everything else goes on top, and never at the same height.
    const y = i < 3 ? -0.006 : 0.002 + i * 0.0015;
    lie(g, p.x0, p.y0, p.x1, p.y1, y, paint(p.color));
    if (!p.joints) return;
    const line = paint(p.joints.color, 0.8);
    for (let x = p.x0 + p.joints.every; x < p.x1 - 0.1; x += p.joints.every) lie(g, x, p.y0, x + 0.045, p.y1, y + 0.0007, line);
    for (let z = p.y0 + p.joints.every; z < p.y1 - 0.1; z += p.joints.every) lie(g, p.x0, z, p.x1, z + 0.045, y + 0.0007, line);
  });
  // The road goes on, a little below the kerb, and off the edge.
  const { y0: r0, y1: r1 } = ARENA.road;
  const end = w + 2.4;
  g.box(32.4, -0.3, r0, end, -0.085, r1, paint('#45425f'));
  for (let x = 32.8; x < end - 0.6; x += 1.6) lie(g, x, (r0 + r1) / 2 - 0.055, x + 0.82, (r0 + r1) / 2 + 0.055, -0.08, paint('#f3d583'));
  for (const z of [r0 - 0.1, r1 + 0.1]) g.box(30, -0.14, z - 0.095, w, 0.005, z + 0.095, paint('#aaa6c4'));
  // What it is all standing on, and the railing. The posts mark the line; past it there is only downwards.
  const [side, dark] = [paint('#46508c'), paint('#2f3768')];
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    g.box(x0, -0.5, z0, x1, -0.02, z1, side);
    g.box(x0, -2.6, z0, x1, -0.5, z1, dark);
  };
  wall(0, d - 0.3, w, d);
  wall(w - 0.3, 0, w, r0);
  wall(w - 0.3, r1, w, d);
  rail(g, 0.05, d - 0.05, w - 0.05, d - 0.05);
  rail(g, w - 0.05, 0.1, w - 0.05, r0 - 0.15);
  rail(g, w - 0.05, r1 + 0.15, w - 0.05, d - 0.05);

  building(b, BACKDROPS);
  for (let i = 0; i < FLOOR.cols; i++) for (let j = 0; j < Math.floor(FLOOR.rows); j++) {
    const [x, z] = [FLOOR.x + i * FLOOR.size, FLOOR.y + j * FLOOR.size];
    lie(l, x, z, x + FLOOR.size - 0.05, z + FLOOR.size - 0.05, 0.019, paint(DANCE[(i * 2 + j * 3) % DANCE.length]!, 0.8), [0.25, 0, 0.55]);
  }
  return { ground: g.shape, behind: b.shape, lit: l.shape };
}

/** One piece of terrain, about the middle of its footprint, with its bottom at 0. */
export function slab(p: Placed): Shape {
  const m = new Maker();
  const { w, d, h } = p.size ?? { w: 1, d: 1, h: 0.25 };
  const [x, z] = [w / 2, d / 2];
  const look = p.look ?? (p.kind === 'lift' ? 'lift' : 'boards');
  const base = PLAIN[look];
  const side = paint(p.paint ?? base.side);
  const dark = paint(p.paint ?? base.side, 0.55);
  const dyed = p.paint && TINTED.has(look);
  const top = paint(dyed ? p.paint! : base.top, dyed ? (look === 'grey' ? 1.12 : 1.35) : 1);
  const f = base.finish;

  if (p.slope) {
    const rise = p.slope.x * w + p.slope.y * d;
    const long = p.slope.x ? w : d;
    /** Along the slope from 0 to 1, across from -1 to 1, and up. */
    const at = (k: number, s: number, y: number): P3 => (p.slope!.x ? [-x + w * (p.slope!.x > 0 ? k : 1 - k), y, s * z * (p.slope!.x > 0 ? 1 : -1)] : [s * x * (p.slope!.y > 0 ? -1 : 1), y, -z + d * (p.slope!.y > 0 ? k : 1 - k)]);
    const up = Math.abs(rise);
    const n = look === 'stairs' ? Math.max(3, Math.round(up / 0.2)) : Math.max(4, Math.round(long / 0.3));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      if (look === 'stairs') {
        const y = up * b;
        m.quad(at(a, 1, y), at(b, 1, y), at(b, -1, y), at(a, -1, y), top, f);
        m.quad(at(a, 1, up * a), at(a, 1, y), at(a, -1, y), at(a, -1, up * a), side, f);
        // The nose of every step, so they can be counted in the dark.
        m.quad(at(a, 1, y + 0.006), at(a + 0.18 / n, 1, y + 0.006), at(a + 0.18 / n, -1, y + 0.006), at(a, -1, y + 0.006), paint(EDGE));
        m.quad(at(a, 1, 0), at(b, 1, 0), at(b, 1, y), at(a, 1, y), side, f);
        m.quad(at(b, -1, 0), at(a, -1, 0), at(a, -1, y), at(b, -1, y), side, f);
      } else {
        const shade = paint(look === 'grey' && p.paint ? p.paint : base.top, i % 2 ? 0.86 : 1);
        m.quad(at(a, 1, up * a), at(b, 1, up * b), at(b, -1, up * b), at(a, -1, up * a), shade, f);
      }
    }
    if (look !== 'stairs') {
      m.quad(at(0, 1, 0), at(1, 1, 0), at(1, 1, up), at(0, 1, 0), side, f);
      m.quad(at(1, -1, 0), at(0, -1, 0), at(0, -1, 0), at(1, -1, up), side, f);
      for (const s of [1, -1]) {
        const [o, i] = [s, s * (1 - 0.14 / (p.slope.x ? z : x))];
        const e = [at(0, o, 0.012), at(1, o, up + 0.012), at(1, i, up + 0.012), at(0, i, 0.012)] as const;
        s > 0 ? m.quad(e[0], e[1], e[2], e[3], paint(EDGE)) : m.quad(e[3], e[2], e[1], e[0], paint(EDGE));
      }
    }
    m.quad(at(1, 1, 0), at(1, -1, 0), at(1, -1, up), at(1, 1, up), dark, f);
    return m.shape;
  }

  if (look === 'pit') {
    // Nothing, going down for as long as anybody can see.
    lie(m, -x, -z, x, z, 0.004, side, f);
    return m.shape;
  }
  if (p.round) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const [p0, p1] = [[Math.sin(a) * x, Math.cos(a) * x], [Math.sin(b) * x, Math.cos(b) * x]] as const;
      m.quad([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p1[0], h, p1[1]], [p0[0], h, p0[1]], side, f);
      m.quad([0, h, 0], [p0[0], h, p0[1]], [p1[0], h, p1[1]], [0, h, 0], i % 4 ? top : paint('#fff6e2'), f);
      m.quad([p0[0] * 0.95, h + 0.012, p0[1] * 0.95], [p0[0], h + 0.012, p0[1]], [p1[0], h + 0.012, p1[1]], [p1[0] * 0.95, h + 0.012, p1[1] * 0.95], paint(EDGE));
    }
    return m.shape;
  }
  if (look === 'grate' || look === 'fan') {
    // Bars over something dark, with something moving about down there.
    m.box(-x, 0, -z, x, h, z, side, f, paint(look === 'fan' ? '#0d1030' : '#0a0c22'));
    const glow = paint(look === 'fan' ? '#4fc3ff' : '#ffb45c', 0.5);
    m.quad([-x + 0.12, h + 0.002, z - 0.12], [x - 0.12, h + 0.002, z - 0.12], [x - 0.12, h + 0.002, -z + 0.12], [-x + 0.12, h + 0.002, -z + 0.12], glow, [0.6, 0, 0.35]);
    const bar = paint(look === 'fan' ? '#c9d2f2' : '#8f97c8');
    const n = Math.max(4, Math.round(w / 0.16));
    for (let i = 0; i <= n; i++) m.box(-x + (w / n) * i - 0.022, h, -z, -x + (w / n) * i + 0.022, h + 0.022, z, bar, STEEL);
    for (const s of [-1, 0, 1]) m.box(-x, h, s * (z - 0.03) - 0.03, x, h + 0.028, s * (z - 0.03) + 0.03, bar, STEEL);
    for (const s of [-1, 1]) m.box(s * (x - 0.03) - 0.03, h, -z, s * (x - 0.03) + 0.03, h + 0.028, z, paint('#ffcb45'), STEEL);
    return m.shape;
  }
  if (look === 'water') {
    // The bottom of it. The top is drawn by whoever can draw something you can see through.
    lie(m, -x, -z, x, z, h, paint(p.belt ? '#173a66' : '#35b4d6'), [0.7, 0, p.belt ? 0 : 0.1]);
    if (!p.belt) {
      for (let i = 1; i * 0.75 < w; i++) lie(m, -x + i * 0.75, -z, -x + i * 0.75 + 0.04, z, h + 0.004, paint('#8fe0f2'));
      for (let i = 1; i * 0.75 < d; i++) lie(m, -x, -z + i * 0.75, x, -z + i * 0.75 + 0.04, h + 0.005, paint('#8fe0f2'));
      for (const k of [-0.33, 0.33]) lie(m, -x + 0.8, k * d - 0.09, x - 0.8, k * d + 0.09, h + 0.007, paint('#1b4f9a'));
    }
    return m.shape;
  }
  if (look === 'belt') {
    m.box(-x, 0, -z, x, h, z, side, f, top);
    for (const s of [-1, 1]) m.box(-x, h, s * (z - 0.05) - 0.05, x, h + 0.026, s * (z - 0.05) + 0.05, paint('#ffcb45'), STEEL);
    return m.shape;
  }
  const thin = h < 0.5;
  if (look === 'pillar') {
    // Holding something up, so there is nothing to promise about the top of it. Striped at bumper height, for all the good it does.
    m.box(-x, 0, -z, x, h, z, side, f);
    for (const [i, y] of [0.25, 0.55].entries()) if (y + 0.22 < h) m.box(-x - 0.012, y, -z - 0.012, x + 0.012, y + 0.22, z + 0.012, paint(i ? '#1c2142' : '#ffcb45'));
    return m.shape;
  }
  if (look === 'container' && !thin) {
    m.box(-x, 0, -z, x, h, z, dark, f, top);
    // Ribs, on the sides anybody sees.
    const rib = 0.24;
    for (let i = 0; i * rib < w - 0.2; i++) m.box(-x + 0.1 + i * rib, 0.12, z - 0.01, -x + 0.1 + i * rib + rib * 0.55, h - 0.14, z + 0.035, side, f);
    for (let i = 0; i * rib < d - 0.2; i++) m.box(x - 0.01, 0.12, -z + 0.1 + i * rib, x + 0.035, h - 0.14, -z + 0.1 + i * rib + rib * 0.55, side, f);
    for (const [a, b] of [[0, 0.12], [h - 0.14, h]] as const) {
      m.box(-x, a, z - 0.01, x + 0.045, b, z + 0.045, side, f);
      m.box(x - 0.01, a, -z, x + 0.045, b, z + 0.045, side, f);
    }
  } else if (look === 'office') {
    m.box(-x, 0, -z, x, h, z, side, f, top);
    const [lo, hi] = [h * 0.36, h * 0.76];
    const pane = (i: number): [P3, Finish] => (i % 3 === 1 ? [paint('#2b3568'), [0.15, 0.2, 0]] : [paint(i % 2 ? '#ffcf7a' : '#ffb45c', 0.9), LIT]);
    const across = Math.max(1, Math.round(w / 1.15));
    for (let i = 0; i < across; i++) {
      const a = -x + (w / across) * (i + 0.18);
      const [col, g] = pane(i);
      m.box(a - 0.06, lo - 0.07, z, a + (w / across) * 0.64 + 0.06, hi + 0.06, z + 0.03, dark, f);
      m.quad([a, lo, z + 0.034], [a + (w / across) * 0.64, lo, z + 0.034], [a + (w / across) * 0.64, hi, z + 0.034], [a, hi, z + 0.034], col, g);
    }
    const down = Math.max(1, Math.round(d / 1.3));
    for (let i = 0; i < down; i++) {
      const a = z - (d / down) * (i + 0.18);
      const [col, g] = pane(i + 1);
      m.box(x, lo - 0.07, a - (d / down) * 0.64 - 0.06, x + 0.03, hi + 0.06, a + 0.06, dark, f);
      m.quad([x + 0.034, lo, a], [x + 0.034, lo, a - (d / down) * 0.64], [x + 0.034, hi, a - (d / down) * 0.64], [x + 0.034, hi, a], col, g);
    }
  } else {
    m.box(-x, 0, -z, x, h, z, side, f, top);
    m.quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], dark, f);
    if (look === 'parking') {
      // Bays. Nobody has ever parked in one.
      const n = Math.round(w / 1.45);
      for (let i = 1; i < n; i++) m.quad([-x + (w / n) * i - 0.035, h + 0.004, z - 0.25], [-x + (w / n) * i + 0.035, h + 0.004, z - 0.25], [-x + (w / n) * i + 0.035, h + 0.004, Math.max(-z + 0.25, z - 2)], [-x + (w / n) * i - 0.035, h + 0.004, Math.max(-z + 0.25, z - 2)], paint('#dfe5ff'));
    } else if (look === 'billboard') {
      m.box(-x + 0.12, 0.25, z, x - 0.12, h - 0.12, z + 0.04, paint('#ff5fa8'), LIT);
      word(m, 'AFTER', -x + 0.3, h * 0.55, x * 2 - 0.6, h * 0.3, z + 0.05);
      word(m, 'HOURS', -x + 0.3, h * 0.18, x * 2 - 0.6, h * 0.3, z + 0.05);
    }
    if (look === 'tile' || look === 'quay') {
      const [every, line] = look === 'tile' ? [0.9, paint('#b3a5d6')] : [1.5, paint('#7f7fae')];
      for (let i = 1; i * every < w - 0.1; i++) lie(m, -x + i * every, -z, -x + i * every + 0.04, z, h + 0.003, line);
      for (let i = 1; i * every < d - 0.1; i++) lie(m, -x, -z + i * every, x, -z + i * every + 0.04, h + 0.004, line);
    }
    if (look === 'quay') {
      // Courses of brick, and a darker line where the water has been.
      const mortar = paint('#6b4238');
      for (let y = 0.26; y < h - 0.1; y += 0.26) {
        m.quad([-x, y, z + 0.006], [x, y, z + 0.006], [x, y + 0.03, z + 0.006], [-x, y + 0.03, z + 0.006], mortar);
        m.quad([x + 0.006, y, z], [x + 0.006, y, -z], [x + 0.006, y + 0.03, -z], [x + 0.006, y + 0.03, z], mortar);
      }
      m.quad([-x, 0, z + 0.009], [x, 0, z + 0.009], [x, 0.86, z + 0.009], [-x, 0.86, z + 0.009], paint('#4a3a44'));
    }
    if (look === 'hull') {
      for (const [a, b, col] of [[0, h * 0.4, '#1c2142'], [h * 0.72, h * 0.84, '#ffffff']] as const) {
        m.box(-x - 0.012, a, -z - 0.012, x + 0.012, b, z + 0.012, paint(col));
      }
      // Tyres, for the bumping.
      if (w > 4) for (let i = 0; i < 4; i++) m.box(-x + 0.7 + i * (w / 4.2), h * 0.42, z, -x + 1.05 + i * (w / 4.2), h * 0.78, z + 0.055, paint('#0f1230'));
    }
    if (look === 'awning') {
      const n = Math.max(3, Math.round(w / 0.45));
      for (let i = 1; i < n; i += 2) {
        lie(m, -x + (w / n) * i, -z, -x + (w / n) * (i + 1), z, h + 0.004, paint('#fff3e0'));
        m.quad([-x + (w / n) * i, 0, z + 0.006], [-x + (w / n) * (i + 1), 0, z + 0.006], [-x + (w / n) * (i + 1), h, z + 0.006], [-x + (w / n) * i, h, z + 0.006], paint('#fff3e0'));
      }
    }
    if (look === 'board') for (let i = 0; i < 4 && 0.45 + i * 0.4 < w; i++) lie(m, -x + 0.25 + i * 0.4, -z + 0.12, -x + 0.45 + i * 0.4, z - 0.12, h + 0.004, paint('#ffffff'));
    if (look === 'float') {
      // Rubber, with a hole in it that nobody has ever fitted through.
      const n = 14;
      for (let i = 0; i < n; i++) {
        const [a, c] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
        m.quad([0, h + 0.005, 0], [0, h + 0.005, 0], [Math.cos(a) * x * 0.42, h + 0.005, Math.sin(a) * z * 0.42], [Math.cos(c) * x * 0.42, h + 0.005, Math.sin(c) * z * 0.42], paint('#2f8fd0'));
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        lie(m, Math.cos(a) * x * 0.72 - 0.05, Math.sin(a) * z * 0.72 - 0.05, Math.cos(a) * x * 0.72 + 0.05, Math.sin(a) * z * 0.72 + 0.05, h + 0.006, paint(['#ffffff', '#ffd45c', '#6ff2cf'][i % 3]!));
      }
    }
    if (look === 'boards' || look === 'hull') {
      const n = Math.round(w / 0.32);
      for (let i = 0; i < n; i++) if (i % 2) m.quad([-x + (w / n) * i, h + 0.004, z], [-x + (w / n) * (i + 0.94), h + 0.004, z], [-x + (w / n) * (i + 0.94), h + 0.004, -z], [-x + (w / n) * i, h + 0.004, -z], paint(base.top, 0.78), f);
    } else if (look === 'bridge') {
      const n = Math.round(d / 0.4);
      for (let i = 1; i < n; i++) m.quad([-x, h + 0.004, -z + (d / n) * i + 0.02], [x, h + 0.004, -z + (d / n) * i + 0.02], [x, h + 0.004, -z + (d / n) * i - 0.02], [-x, h + 0.004, -z + (d / n) * i - 0.02], paint(base.top, 0.5), f);
    } else if (look === 'beam' || look === 'lift') {
      // Stripes: it moves, and it will not stop for you.
      const n = Math.round(w / 0.4);
      for (let i = 0; i < n; i += 2) {
        const [a, b] = [-x + (w / n) * i, -x + (w / n) * (i + 1)];
        m.quad([a, 0.01, z + 0.012], [b, 0.01, z + 0.012], [b, h, z + 0.012], [a, h, z + 0.012], paint('#1c2142'));
      }
      const r = Math.round(d / 0.4);
      for (let i = 0; i < r; i += 2) {
        const [a, b] = [z - (d / r) * i, z - (d / r) * (i + 1)];
        m.quad([x + 0.012, 0.01, a], [x + 0.012, 0.01, b], [x + 0.012, h, b], [x + 0.012, h, a], paint('#1c2142'));
      }
      // What it hangs from.
      if (look === 'beam') for (const s of [-0.8, 0.8]) m.box(x * s - 0.025, h, -0.025, x * s + 0.025, h + 7, 0.025, paint('#2a3060'), STEEL);
    }
  }
  // The promise.
  const e = 0.075;
  const y = h + 0.012;
  const edge = paint(EDGE, look === 'lift' || look === 'beam' ? 1.15 : 1);
  m.quad([-x, y, z], [x, y, z], [x, y, z - e], [-x, y, z - e], edge);
  m.quad([x - e, y, z - e], [x, y, z - e], [x, y, -z + e], [x - e, y, -z + e], edge);
  m.quad([-x, y, -z + e], [x, y, -z + e], [x, y, -z], [-x, y, -z], edge);
  m.quad([-x, y, z - e], [-x + e, y, z - e], [-x + e, y, -z + e], [-x, y, -z + e], edge);
  m.quad([-x, h - 0.06, z + 0.02], [x, h - 0.06, z + 0.02], [x, h + 0.012, z + 0.02], [-x, h + 0.012, z + 0.02], edge);
  m.quad([x + 0.02, h - 0.06, z], [x + 0.02, h - 0.06, -z], [x + 0.02, h + 0.012, -z], [x + 0.02, h + 0.012, z], edge);
  return m.shape;
}

/** The small parts: something to hold a floor up with, and something for it to turn into. */
export function part(kind: 'post' | 'plank', h: number): Shape {
  const m = new Maker();
  if (kind === 'plank') {
    m.box(-0.72, 0, -0.14, 0.72, 0.09, 0.14, paint('#9a6a44'), MATT, paint('#d9a066'));
    return m.shape;
  }
  const r = 0.07;
  m.box(-0.2, 0, -0.2, 0.2, 0.05, 0.2, paint('#6d76a8'), STEEL);
  m.box(-r, 0.05, -r, r, h, r, paint('#ff9a3d'), STEEL);
  for (const y of [0.55, h * 0.72]) m.box(-r - 0.035, y, -r - 0.035, r + 0.035, y + 0.12, r + 0.035, paint('#c7cff2'), STEEL);
  return m.shape;
}
/** Roughly it: a box the right size and the right color, for a moment, until the real one has been delivered. */
export function stand(w: number, d: number, h: number, color: string): Shape {
  const m = new Maker();
  m.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, paint(color), MATT);
  return m.shape;
}
