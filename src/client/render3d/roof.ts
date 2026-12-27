import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, type Scene } from 'three';
import type { MapId } from '../../shared/sim/chaos/maps.ts';
import { makeRng } from '../../shared/sim/rng.ts';

/**
 * What is over your head indoors. The rooms on these maps have walls you can jump over, so a lid on each room would be
 * a lie: you would go through it. What there is instead is one high ceiling over the whole building, as if the rooms
 * were stalls in a very big hall, and outside walls that go all the way up to it.
 *
 * Everything here faces inwards and down and has no back. So the camera overhead sees straight through it, a camera
 * that has been pushed out through a wall can still see you, and nothing has to be switched off or faded. Nobody can
 * touch any of it: the rules do not know that it exists.
 */
type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
type Lamp = readonly [x: number, y: number, r: number, color: string];
interface Hall {
  /** The floor plan, in pieces. Where two of them meet there is no wall. */
  over: readonly Rect[];
  /** How high the painted walls along the back and the left of the map go, and where the ceiling is. */
  tall: number;
  top: number;
  /** Every other side is open up to here. That is where people jump over the wall, or are sent over it. */
  head?: number;
  /** What holds it up along the sides that are only a drop. */
  columns?: { every: number; r: number; color: string };
  /** Walls that are a long way down, for halls that go on past the edge of the floor. */
  sunk?: boolean;
  wall: readonly [low: string, high: string];
  ceiling: string;
  trim: string;
  /** Rafters, and which way they go: as far apart as this. */
  beams?: { every: number; way: 'x' | 'y'; deep: number; wide: number; color: string };
  /** Holes in the walls with the night in them. */
  windows?: { every: number; wide: number; sill: number; head: number; pointed: number; bars: number };
  /** Cloth, hanging in folds of this width. */
  drape?: { fold: number; dark: string };
  /** Glass overhead: bars, and the sky. */
  glass?: boolean;
  /** Tubes of light in the ceiling, as long as the building. */
  strips?: { every: number; color: string };
  /** Where the light on the ceiling comes from. */
  lamps?: readonly Lamp[];
  rings?: readonly Lamp[];
}

const HALLS: Partial<Record<MapId, readonly Hall[]>> = {
  manor: [
    {
      over: [[0, 0, 34, 8.15], [0, 8.15, 31, 15], [0, 15, 22, 21.5], [0, 21.5, 8.5, 28], [8.5, 21.5, 12, 24]], tall: 5.4, top: 9.4, head: 5.2, columns: { every: 3.6, r: 0.24, color: '#8a7ab0' }, wall: ['#4a3560', '#1d1838'], ceiling: '#221b44', trim: '#8a5f40',
      beams: { every: 2.9, way: 'x', deep: 0.5, wide: 0.34, color: '#4d3340' }, windows: { every: 3.6, wide: 1.5, sill: 0.75, head: 0.95, pointed: 0.8, bars: 1 },
      lamps: [[18, 10.7, 6.5, '#c07a3c'], [5, 5, 4.5, '#5f4030'], [4, 18, 5, '#6b3f50'], [28, 5, 5, '#80502f'], [17, 18, 4.5, '#5a3a4a'], [27, 11, 4, '#5f4030']],
    },
    { over: [[22, 15, 29.5, 28]], tall: 5.4, top: 7, head: 4.6, columns: { every: 3.75, r: 0.12, color: '#b8d0c4' }, wall: ['#38585c', '#23404a'], ceiling: '#1d3a48', trim: '#a8c0b0', glass: true, beams: { every: 1.5, way: 'y', deep: 0.14, wide: 0.12, color: '#b8d0c4' }, windows: { every: 1.5, wide: 1.3, sill: 0.1, head: 0.2, pointed: 0, bars: 0 } },
  ],
  // One plain lid over the depot. The yard is outside.
  deadletter: [
    {
      over: [[0, 0, 34, 24]], tall: 12.9, top: 13.2, head: 12.9, wall: ['#4b545c', '#2b3138'], ceiling: '#232a31', trim: '#59636c', beams: { every: 4.25, way: 'y', deep: 0.5, wide: 0.35, color: '#39424b' },
      strips: { every: 8.5, color: '#c9d6de' },
    },
  ],
  casino: [
    {
      over: [[0, 0, 43, 37]], tall: 5.1, top: 9.6, sunk: true, wall: ['#8a1f50', '#3a0f38'], ceiling: '#230c2e', trim: '#ffc857', beams: { every: 4.5, way: 'x', deep: 0.35, wide: 0.5, color: '#4a1a4a' }, drape: { fold: 0.55, dark: '#5f1440' },
      lamps: [[16.6, 11.6, 7, '#c8803c'], [5, 12, 7, '#a02f5a'], [28, 4, 5, '#6a5a8a'], [28, 11, 6, '#8a3f6a'], [18, 22, 7, '#2f6a9a'], [30, 23, 6, '#9a4f3a'], [4, 24, 5, '#8a3f6a']],
      rings: [[5, 12, 4.2, '#ff5fa2'], [5, 12, 3.4, '#ffc857'], [16.6, 11.6, 3.2, '#ffe9a8'], [28.5, 11, 3.6, '#7fe8d8'], [18, 23, 4.4, '#6fb8ff'], [30, 23.5, 3.2, '#ff9d3c']],
    },
  ],
  airport: [
    {
      over: [[0, 0, 38, 9.8]], tall: 4.5, top: 8.4, head: 4.7, columns: { every: 6.4, r: 0.16, color: '#a9b9d8' }, wall: ['#7f94b8', '#3a4a72'], ceiling: '#2c3860', trim: '#d8e4f5', beams: { every: 3.2, way: 'x', deep: 0.6, wide: 0.16, color: '#a9b9d8' }, strips: { every: 2.3, color: '#eaf6ff' },
      windows: { every: 3.2, wide: 2.9, sill: 0.8, head: 1, pointed: 0, bars: 0 }, lamps: [[7, 5, 9, '#5a6c9a'], [19, 5, 9, '#5a6c9a'], [31, 5, 9, '#6a78a0']],
    },
  ],
  desert: [
    { over: [[0, 0, 11, 8.3]], tall: 5.1, top: 7.4, head: 4.4, wall: ['#7a4a34', '#3a2430'], ceiling: '#33202c', trim: '#c08a50', beams: { every: 1.8, way: 'x', deep: 0.36, wide: 0.3, color: '#6b4432' }, lamps: [[5.5, 4.2, 5, '#c0783c']] },
    { over: [[12.5, 0, 20.5, 6.5]], tall: 4.6, top: 6.2, head: 4, wall: ['#a86a50', '#5a3440'], ceiling: '#40283a', trim: '#e0b070', beams: { every: 1.9, way: 'x', deep: 0.3, wide: 0.3, color: '#6b4432' }, lamps: [[16.5, 3.2, 4, '#a8683c']] },
    { over: [[19.4, 24.2, 34.4, 29.7]], tall: 4, top: 5.6, head: 4, wall: ['#a86a50', '#5a3440'], ceiling: '#40283a', trim: '#e0b070', beams: { every: 2.5, way: 'x', deep: 0.28, wide: 0.24, color: '#6b4432' }, lamps: [[22, 27, 3, '#8a4f6a'], [27, 27, 3, '#a8683c'], [32, 27, 3, '#4f7a8a']] },
  ],
};

type P3 = readonly [number, number, number];
const { min, max, hypot, floor, round, PI, sin, cos } = Math;

class Pen {
  readonly at: number[] = [];
  readonly col: number[] = [];
  /** Four corners in order, seen from the side `way` points to. A colour each, or one for all of them. */
  quad(p: readonly [P3, P3, P3, P3], way: P3, c: Color | readonly [Color, Color, Color, Color]): void {
    const [a, b, d] = [p[0], p[1], p[2]];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]] as const;
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const order = n[0]! * way[0] + n[1]! * way[1] + n[2]! * way[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of order) {
      this.at.push(...p[i]!);
      const k = c instanceof Color ? c : c[i]!;
      this.col.push(k.r, k.g, k.b);
    }
  }
  /** Everything but the top of a box, which only a bat would ever see. */
  bar(x0: number, z0: number, x1: number, z1: number, lo: number, hi: number, c: Color): void {
    const [side, end] = [c.clone().multiplyScalar(0.72), c.clone().multiplyScalar(0.55)];
    this.quad([[x0, lo, z0], [x1, lo, z0], [x1, lo, z1], [x0, lo, z1]], [0, -1, 0], c);
    for (const [z, s] of [[z0, -1], [z1, 1]] as const) this.quad([[x0, lo, z], [x1, lo, z], [x1, hi, z], [x0, hi, z]], [0, 0, s], side);
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) this.quad([[x, lo, z0], [x, lo, z1], [x, hi, z1], [x, hi, z0]], [s, 0, 0], end);
  }
  mesh(): Mesh {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.at, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, fog: false }));
    m.matrixAutoUpdate = false;
    return m;
  }
}

/** Where the outside of a floor plan is: straight pieces, each with the way in. */
export function outline(over: readonly Rect[]): Array<{ a: readonly [number, number]; b: readonly [number, number]; way: readonly [number, number] }> {
  const xs = [...new Set(over.flatMap((r) => [r[0], r[2]]))].sort((p, q) => p - q);
  const ys = [...new Set(over.flatMap((r) => [r[1], r[3]]))].sort((p, q) => p - q);
  const inside = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const [x, y] = [(xs[i]! + xs[i + 1]!) / 2, (ys[j]! + ys[j + 1]!) / 2];
    return over.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
  };
  const out: Array<{ a: [number, number]; b: [number, number]; way: readonly [number, number] }> = [];
  const add = (a: [number, number], b: [number, number], way: readonly [number, number]) => {
    const last = out.find((o) => o.way[0] === way[0] && o.way[1] === way[1] && o.b[0] === a[0] && o.b[1] === a[1]);
    if (last) last.b = b;
    else out.push({ a, b, way });
  };
  for (let j = 0; j < ys.length; j++) for (let i = 0; i < xs.length - 1; i++) {
    const [up, down] = [inside(i, j - 1), inside(i, j)];
    if (up !== down) add([xs[i]!, ys[j]!], [xs[i + 1]!, ys[j]!], [0, down ? 1 : -1]);
  }
  for (let i = 0; i < xs.length; i++) for (let j = 0; j < ys.length - 1; j++) {
    const [left, right] = [inside(i - 1, j), inside(i, j)];
    if (left !== right) add([xs[i]!, ys[j]!], [xs[i]!, ys[j + 1]!], [right ? 1 : -1, 0]);
  }
  return out;
}

function walls(pen: Pen, h: Hall, w: number, d: number): void {
  const [low, high, trim] = [new Color(h.wall[0]), new Color(h.wall[1]), new Color(h.trim)];
  const black = new Color('#07050c');
  const up = (y: number) => min(1, max(0, (y - 2) / (h.top - 2)));
  const shade = (y: number) => (y < 2 ? low.clone().lerp(black, min(1, (2 - y) / 7)) : low.clone().lerp(high, up(y) ** 0.8));
  const sides = outline(h.over).flatMap((s) => {
    const past = s.way[1] ? w : d;
    const k = s.way[1] ? 0 : 1;
    // Where the floor of the map stops, so do the walls that are painted on it.
    if (!(s.a[1 - k] === 0 && s.way[1 - k] === 1) || s.b[k]! <= past) return [s];
    const cut: [number, number] = k ? [s.a[0], past] : [past, s.a[1]];
    return [{ ...s, b: cut }, { ...s, a: cut }];
  });
  for (const side of sides) {
    const { way } = side;
    let { a, b } = side;
    // The two sides of a map that have walls painted on them already. This carries on from the top of those, from just behind them.
    const back = way[1] === 1 ? a[1] === 0 && b[0] <= w : way[0] === 1 && a[0] === 0 && b[1] <= d;
    // Round the corner, so that two of them meet.
    if (back) [a, b] = [[a[0] - (way[1] ? 0.45 : 0), a[1] - (way[0] ? 0.45 : 0)], b];
    const from = back ? h.tall - 0.3 : h.sunk ? -30 : (h.head ?? 4);
    const long = hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const n: P3 = [way[0], 0, way[1]];
    /** A point on the wall: so far along, so high, and so far out into the room. */
    const set = back ? -0.42 : 0;
    const p = (s: number, y: number, off = 0): P3 => [a[0] + ux * s + way[0] * (off + set), y, a[1] + uy * s + way[1] * (off + set)];
    const flat = (s0: number, s1: number, y0: number, y1: number, off = 0, c?: Color) => {
      if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
      const [k0, k1] = c ? [c, c] : [shade(y0), shade(y1)];
      pen.quad([p(s0, y0, off), p(s1, y0, off), p(s1, y1, off), p(s0, y1, off)], n, [k0, k0, k1, k1]);
    };
    const win = h.windows;
    const holes = win ? max(0, floor((long - 0.4) / win.every)) : 0;
    if (h.drape) {
      // Folds: every other strip further out, and darker down one side than the other.
      const folds = round(long / h.drape.fold);
      const dark = new Color(h.drape.dark);
      for (let i = 0; i < folds; i++) {
        const [s0, s1] = [(i / folds) * long, ((i + 1) / folds) * long];
        const [o0, o1] = i % 2 ? [0.16, 0] : [0, 0.16];
        const tone = (y: number, o: number) => dark.clone().lerp(low, o ? 1 : 0.25).multiplyScalar(1 - 0.72 * (y < 2 ? min(1, (2 - y) / 8) * 1.3 : up(y)));
        for (const [q0, q1] of from < 2 ? [[from, 2], [2, h.top]] as const : [[from, h.top]] as const) pen.quad([p(s0, q0, o0), p(s1, q0, o1), p(s1, q1, o1), p(s0, q1, o0)], n, [tone(q0, o0), tone(q0, o1), tone(q1, o1), tone(q1, o0)]);
      }
    } else if (!win || !holes) flat(0, long, from, h.top);
    else {
      const [y0, y1] = [from + win.sill, h.top - win.head];
      const step = long / holes;
      flat(0, long, from, y0);
      flat(0, long, y1, h.top);
      for (let i = 0; i < holes; i++) {
        const mid = (i + 0.5) * step;
        const [s0, s1] = [mid - win.wide / 2, mid + win.wide / 2];
        flat(i * step, s0, y0, y1);
        flat(s1, (i + 1) * step, y0, y1);
        // A point at the top, which is most of what makes a window a haunted one.
        if (win.pointed) for (const [s, m] of [[s0, mid], [s1, mid]] as const) pen.quad([p(s, y1 - win.pointed), p(s + (m - s) * 0.42, y1 - win.pointed * 0.34), p(m, y1), p(s, y1)], n, shade(y1));
        // A ledge, a frame, and what holds the glass.
        flat(s0 - 0.12, s1 + 0.12, y0 - 0.14, y0, 0.14, trim);
        for (let k = 1; k <= win.bars; k++) flat(s0, s1, y0 + ((y1 - y0) * k) / (win.bars + 1) - 0.035, y0 + ((y1 - y0) * k) / (win.bars + 1) + 0.035, 0.02, trim);
        if (win.wide > 0.8) flat(mid - 0.035, mid + 0.035, y0, y1, 0.02, trim);
        flat(s0 - 0.07, s0, y0, y1 - win.pointed, 0.03, trim);
        flat(s1, s1 + 0.07, y0, y1 - win.pointed, 0.03, trim);
      }
    }
    flat(0, long, h.top - 0.34, h.top, 0.12, trim.clone().multiplyScalar(0.55));
    if (back || h.sunk) continue;
    // A beam along the bottom of it, seen from below as well, and something for that to stand on.
    flat(0, long, from, from + 0.3, 0.12, trim.clone().multiplyScalar(0.7));
    pen.quad([p(0, from, 0.12), p(long, from, 0.12), p(long, from, -0.2), p(0, from, -0.2)], [0, -1, 0], trim.clone().multiplyScalar(0.4));
    const c = h.columns;
    if (!c) continue;
    const n0 = max(1, round(long / c.every));
    for (let i = 0; i <= n0; i++) {
      const [x, , y] = p((i / n0) * long, 0);
      const [foot, head] = [new Color(c.color).multiplyScalar(0.7), new Color(c.color).multiplyScalar(0.35)];
      for (let k = 0; k < 8; k++) {
        const [t0, t1] = [(k / 8) * 2 * PI, ((k + 1) / 8) * 2 * PI];
        const lit = 0.55 + 0.45 * cos(t0 + 0.9);
        const [f, g] = [foot.clone().multiplyScalar(lit), head.clone().multiplyScalar(lit)];
        for (const [r, lo, hi] of [[c.r, -0.4, from], [c.r * 1.5, from - 0.3, from], [c.r * 1.5, -0.4, 0.24]] as const) {
          pen.quad([[x + cos(t0) * r, lo, y + sin(t0) * r], [x + cos(t1) * r, lo, y + sin(t1) * r], [x + cos(t1) * r, hi, y + sin(t1) * r], [x + cos(t0) * r, hi, y + sin(t0) * r]], [cos((t0 + t1) / 2), 0, sin((t0 + t1) / 2)], lo > 1 ? g : hi < 1 ? f : [f, f, g, g]);
        }
      }
    }
  }
}

function overhead(pen: Pen, h: Hall): void {
  const [base, c] = [new Color(h.ceiling), new Color()];
  const lit = (x: number, y: number) => {
    const k = base.clone();
    for (const [lx, ly, r, color] of h.lamps ?? []) k.add(c.set(color).multiplyScalar(0.62 * Math.exp(-((x - lx) ** 2 + (y - ly) ** 2) / (r * r * 0.4))));
    return k;
  };
  for (const [x0, y0, x1, y1] of h.over) {
    const [nx, ny] = [Math.ceil((x1 - x0) / 1.4), Math.ceil((y1 - y0) / 1.4)];
    const [sx, sy] = [(x1 - x0) / nx, (y1 - y0) / ny];
    if (!h.glass) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q = [[x0 + i * sx, y0 + j * sy], [x0 + (i + 1) * sx, y0 + j * sy], [x0 + (i + 1) * sx, y0 + (j + 1) * sy], [x0 + i * sx, y0 + (j + 1) * sy]] as const;
      pen.quad(q.map(([x, y]) => [x, h.top, y] as const) as unknown as [P3, P3, P3, P3], [0, -1, 0], q.map(([x, y]) => lit(x, y)) as [Color, Color, Color, Color]);
    }
    const b = h.beams;
    if (b) {
      const [from, to] = b.way === 'x' ? [x0, x1] : [y0, y1];
      // In step with each other across the joins, so that they carry on.
      for (let s = Math.ceil(from / b.every + 0.02) * b.every; s < to - 0.1; s += b.every) {
        // In short pieces, so that the light on them comes and goes.
        const [p0, p1] = b.way === 'x' ? [y0, y1] : [x0, x1];
        const n = Math.ceil((p1 - p0) / 2.4);
        for (let k = 0; k < n; k++) {
          const [u0, u1] = [p0 + ((p1 - p0) * k) / n, p0 + ((p1 - p0) * (k + 1)) / n];
          const mid = (u0 + u1) / 2;
          const tone = new Color(b.color).multiplyScalar(0.55).add((b.way === 'x' ? lit(s, mid) : lit(mid, s)).multiplyScalar(0.7));
          if (b.way === 'x') pen.bar(s - b.wide / 2, u0, s + b.wide / 2, u1, h.top - b.deep, h.top, tone);
          else pen.bar(u0, s - b.wide / 2, u1, s + b.wide / 2, h.top - b.deep, h.top, tone);
        }
      }
    }
    if (h.glass) pen.bar((x0 + x1) / 2 - 0.12, y0, (x0 + x1) / 2 + 0.12, y1, h.top - 0.24, h.top, new Color(h.trim));
    if (h.strips) for (let y = y0 + h.strips.every / 2; y < y1; y += h.strips.every) pen.bar(x0 + 0.6, y - 0.09, x1 - 0.6, y + 0.09, h.top - 0.72, h.top - 0.64, new Color(h.strips.color));
  }
  for (const [x, y, r, color] of h.rings ?? []) {
    const k = new Color(color);
    for (let i = 0; i < 40; i++) {
      const [a, b] = [(i / 40) * 2 * PI, ((i + 1) / 40) * 2 * PI];
      const z = h.top - 0.55;
      const on = (t: number, d: number): P3 => [x + cos(t) * (r + d), z, y + sin(t) * (r + d)];
      pen.quad([on(a, -0.07), on(b, -0.07), on(b, 0.07), on(a, 0.07)], [0, -1, 0], k);
      const side = k.clone().multiplyScalar(0.8);
      const low = (t: number, d: number, up: number): P3 => [x + cos(t) * (r + d), z + up, y + sin(t) * (r + d)];
      pen.quad([low(a, 0.07, 0), low(b, 0.07, 0), low(b, 0.07, 0.12), low(a, 0.07, 0.12)], [cos(a), 0, sin(a)], side);
      pen.quad([low(a, -0.07, 0), low(b, -0.07, 0), low(b, -0.07, 0.12), low(a, -0.07, 0.12)], [-cos(a), 0, -sin(a)], side);
    }
  }
}

/** Under a mountain: a roof of rock that comes down all round, with teeth. */
function cave(pen: Pen, w: number, d: number): void {
  const rng = makeRng(77);
  const [n, far] = [26, 46];
  const at: P3[][] = [];
  const bump = (i: number, j: number) => sin(i * 1.7 + j * 0.6) * 0.9 + sin(j * 2.3 - i * 0.8) * 0.7 + (rng() - 0.5) * 1.6;
  for (let j = 0; j <= n; j++) {
    at.push([]);
    for (let i = 0; i <= n; i++) {
      const [x, y] = [w / 2 + ((i / n) * 2 - 1) * far, d / 2 + ((j / n) * 2 - 1) * far];
      const out = min(1, hypot(x - w / 2, y - d / 2) / far);
      at[j]!.push([x + (rng() - 0.5) * 1.6, 13 - out ** 2.4 * 13 + bump(i, j) * (0.5 + out), y + (rng() - 0.5) * 1.6]);
    }
  }
  const tone = (a: P3, b: P3, c: P3) => {
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as const;
    const m = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const l = hypot(...m) || 1;
    // Lit a little from one side by lamps, and a little from below by gold that is not gold.
    const k = 0.5 + 0.5 * ((m[0]! * 0.7 + m[2]! * 0.5) / l);
    const near = Math.exp(-((a[0] - w / 2) ** 2 + (a[2] - d / 2) ** 2) / 420);
    return new Color('#1c1624').lerp(new Color('#8a6250'), k * (0.3 + near * 0.6));
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at[j]![i]!, at[j]![i + 1]!, at[j + 1]![i + 1]!, at[j + 1]![i]!];
    pen.quad([a, b, c, c], [0, -1, 0], tone(a, b, c));
    pen.quad([a, c, e, e], [0, -1, 0], tone(a, c, e));
  }
  for (let k = 0; k < 70; k++) {
    const [x, y] = [w / 2 + (rng() - 0.5) * 56, d / 2 + (rng() - 0.5) * 50];
    const out = min(1, hypot(x - w / 2, y - d / 2) / far);
    const [top, r, long] = [14 - out ** 2.4 * 13, 0.3 + rng() * 0.7, 1.4 + rng() ** 2 * 3.6];
    for (let i = 0; i < 6; i++) {
      const [a, b] = [(i / 6) * 2 * PI, ((i + 1) / 6) * 2 * PI];
      const [p, q, tip]: [P3, P3, P3] = [[x + cos(a) * r, top, y + sin(a) * r], [x + cos(b) * r, top, y + sin(b) * r], [x, max(6.4, top - 1.4 - long), y]];
      const lit = new Color('#2a1f2c').lerp(new Color('#9a7054'), 0.5 + 0.5 * cos(a + 0.6));
      pen.quad([p, q, tip, tip], [cos((a + b) / 2), 0, sin((a + b) / 2)], [new Color('#18121c'), new Color('#18121c'), lit, lit]);
    }
  }
}

export const roofed = (id: MapId): boolean => id === 'mine' || !!HALLS[id];
/** All of it in one piece, and one draw call. */
export function raise(id: MapId, w: number, d: number): Mesh | null {
  if (!roofed(id)) return null;
  const pen = new Pen();
  if (id === 'mine') cave(pen, w, d);
  for (const h of HALLS[id] ?? []) {
    walls(pen, h, w, d);
    overhead(pen, h);
  }
  const m = pen.mesh();
  m.name = `roof ${id}`;
  return m;
}

export class Roof {
  private where: MapId | null = null;
  private mesh: Mesh | null = null;
  constructor(private readonly scene: Scene) {}
  /** Only for a camera with a horizon in it. From overhead there would be nothing to see but its back, and it has none. */
  update(on: boolean, map: { id: MapId; w: number; d: number }): void {
    if (on && map.id !== this.where) {
      this.where = map.id;
      if (this.mesh) {
        this.scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        (this.mesh.material as MeshBasicMaterial).dispose();
      }
      this.mesh = raise(map.id, map.w, map.d);
      if (this.mesh) this.scene.add(this.mesh);
    }
    if (this.mesh) this.mesh.visible = on;
  }
}
