/**
 * Model-shop tools for things with edges: rounded boxes, turned posts, bent
 * tubes. Everything lands in one Geo, already painted, ready to merge.
 * x and z are centres, y is the underside, unless a comment says otherwise.
 */
import { clamp, cos, floor, type Geo, gradient, hypot, max, mesh, min, mix, newGeo, type Paint, PI, rgb, type Sdf, sin, type Surface, tan, tint, type V3 } from './sculpt.ts';

export type Col = string | V3 | Paint;
export interface Finish {
  col?: Col;
  /** Edge radius. */
  r?: number;
  /** Extra cuts across flat faces, so baked light has somewhere to land. */
  div?: number;
  surf?: Surface;
  seg?: number;
}
export const MATTE: Surface = [0.86, 0, 0, 0];
export const GLOSS: Surface = [0.28, 0, 0, 0];
export const METAL: Surface = [0.42, 0.75, 0, 0];
export const GOLD: Surface = [0.24, 1, 0, 0];
export const lit = (glow: number): Surface => [0.6, 0, glow, 0];

type M = [V3, V3, V3, V3];
const I: M = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]];
const apply = (m: M, p: V3): V3 => [0, 1, 2].map((i) => m[0][i]! * p[0] + m[1][i]! * p[1] + m[2][i]! * p[2] + m[3][i]!) as V3;
const rot = (m: M, p: V3): V3 => {
  const v = [0, 1, 2].map((i) => m[0][i]! * p[0] + m[1][i]! * p[1] + m[2][i]! * p[2]) as V3;
  const l = hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export class Kit {
  geo: Geo = newGeo();
  private m: M = I;
  /** Moisture, grime and grain: everything gets slightly darker at the bottom of a wall. */
  grime = 0;

  /** Work in a moved, turned and scaled corner of the model. Angles in radians. */
  at(p: V3, fn: () => void, o: { ry?: number; rx?: number; rz?: number; s?: number } = {}): this {
    const was = this.m;
    const { ry = 0, rx = 0, rz = 0, s = 1 } = o;
    const spin = ([x, y, z]: V3): V3 => {
      [x, y] = [x * cos(rz) - y * sin(rz), x * sin(rz) + y * cos(rz)];
      [y, z] = [y * cos(rx) - z * sin(rx), y * sin(rx) + z * cos(rx)];
      [x, z] = [x * cos(ry) + z * sin(ry), -x * sin(ry) + z * cos(ry)];
      return [x * s, y * s, z * s];
    };
    const axis = (v: V3): V3 => {
      const q = spin(v);
      return [0, 1, 2].map((i) => was[0][i]! * q[0] + was[1][i]! * q[1] + was[2][i]! * q[2]) as V3;
    };
    this.m = [axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1]), apply(was, p)];
    fn();
    this.m = was;
    return this;
  }
  /** Where a point in the current corner is in the finished model, and which way that corner faces. */
  where(p: V3): { at: V3; out: V3 } {
    return { at: apply(this.m, p), out: rot(this.m, [0, 0, 1]) };
  }
  /** Low-level: one painted vertex in the current corner. */
  put(p: V3, n: V3, f: Finish): number {
    const g = this.geo;
    const q = apply(this.m, p);
    const w = rot(this.m, n);
    const col = f.col ?? '#ffffff';
    const c = rgb(typeof col === 'function' ? col(...p, ...n) : col);
    g.position.push(...q);
    g.normal.push(...w);
    g.color.push(...c);
    g.surface.push(...(f.surf ?? MATTE));
    g.joints.push([]);
    return g.position.length / 3 - 1;
  }
  tri(...i: number[]): void {
    this.geo.index.push(...i);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, f: Finish = {}): this {
    const half: V3 = [w / 2, h / 2, d / 2];
    const r = min(f.r ?? 0.03, ...half.map((v) => v * 0.98));
    const c: V3 = [x, y + h / 2, z];
    const div = f.div ?? 0;
    const S = r > 0.05 ? 2 : 1;
    const cuts = (l: number): number[] => {
      const inner = l - r;
      const out: number[] = [];
      if (r > 0) for (let k = S; k > 0; k--) out.push(-inner - r * tan((k / S) * (PI / 4)));
      const n = 1 + (div ? floor((2 * inner) / div) : 0);
      for (let k = 0; k <= n; k++) out.push(-inner + (2 * inner * k) / n);
      if (r > 0) for (let k = 1; k <= S; k++) out.push(inner + r * tan((k / S) * (PI / 4)));
      return out;
    };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const [u, v] = [(ax + 1) % 3, (ax + 2) % 3];
      const [U, V] = [cuts(half[u]!), cuts(half[v]!)];
      const ids: number[] = [];
      for (const b of V) for (const a of U) {
        const p: V3 = [0, 0, 0];
        p[ax] = half[ax]! * s;
        p[u] = a;
        p[v] = b;
        const inn = p.map((q, i) => clamp(q, -(half[i]! - r), half[i]! - r)) as V3;
        let n: V3 = [p[0] - inn[0], p[1] - inn[1], p[2] - inn[2]];
        const l = hypot(...n);
        if (l < 1e-6) {
          n = [0, 0, 0];
          n[ax] = s;
        } else n = [n[0] / l, n[1] / l, n[2] / l];
        const q = r > 0 ? (inn.map((k, i) => k + n[i]! * r + c[i]!) as V3) : (p.map((k, i) => k + c[i]!) as V3);
        ids.push(this.put(q, n, f));
      }
      const W = U.length;
      for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i + 1 < W; i++) {
        const a = ids[j * W + i]!, b = ids[j * W + i + 1]!, d2 = ids[(j + 1) * W + i]!, e = ids[(j + 1) * W + i + 1]!;
        this.tri(...(s > 0 ? [a, b, e, a, e, d2] : [a, e, b, a, d2, e]));
      }
    }
    return this;
  }

  /** Turned on a lathe: profile points are [radius, height] from bottom to top. */
  turned(x: number, y: number, z: number, profile: Array<[number, number]>, f: Finish = {}): this {
    const seg = f.seg ?? 16;
    for (let i = 0; i + 1 < profile.length; i++) {
      const [a, b] = [profile[i]!, profile[i + 1]!];
      const dr = b[0] - a[0], dh = b[1] - a[1];
      const l = hypot(dr, dh) || 1;
      const flat: [number, number] = [dh / l, -dr / l];
      const soft = (j: number, own: [number, number]): [number, number] => {
        const o = profile[j + (j === i ? -1 : 1)];
        if (!o) return own;
        const q = profile[j]!;
        const [er, eh] = j === i ? [q[0] - o[0], q[1] - o[1]] : [o[0] - q[0], o[1] - q[1]];
        const m = hypot(er, eh) || 1;
        const n: [number, number] = [eh / m, -er / m];
        if (n[0] * own[0] + n[1] * own[1] < 0.62) return own;
        const s: [number, number] = [n[0] + own[0], n[1] + own[1]];
        const t = hypot(...s) || 1;
        return [s[0] / t, s[1] / t];
      };
      const [na, nb] = [soft(i, flat), soft(i + 1, flat)];
      const ring = (p: [number, number], n: [number, number]) => Array.from({ length: seg + 1 }, (_, k) => {
        const t = (k / seg) * 2 * PI;
        return this.put([x + sin(t) * p[0], y + p[1], z + cos(t) * p[0]], [sin(t) * n[0], n[1], cos(t) * n[0]], f);
      });
      const [A, B] = [ring(a, na), ring(b, nb)];
      for (let k = 0; k < seg; k++) this.tri(A[k]!, A[k + 1]!, B[k + 1]!, A[k]!, B[k + 1]!, B[k]!);
    }
    return this;
  }
  /** A post with bevelled ends. */
  post(x: number, y: number, z: number, r0: number, r1: number, h: number, f: Finish = {}): this {
    const b = min(f.r ?? 0.02, h / 3, r0 * 0.6, r1 * 0.6);
    return this.turned(x, y, z, [[0, 0], [r0 - b, 0], [r0, b], [r1, h - b], [r1 - b, h], [0, h]], f);
  }
  /** A bent pipe, or neon. */
  tube(pts: V3[], r: number, f: Finish = {}): this {
    const seg = f.seg ?? 6;
    let side: V3 = [0, 0, 1];
    const rings = pts.map((p, i) => {
      const a = pts[max(0, i - 1)]!, b = pts[min(pts.length - 1, i + 1)]!;
      const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = hypot(...d) || 1;
      const w: V3 = [d[0] / l, d[1] / l, d[2] / l];
      let k = side[0] * w[0] + side[1] * w[1] + side[2] * w[2];
      if (Math.abs(k) > 0.95) {
        side = [1, 0, 0];
        k = w[0];
      }
      const u: V3 = [side[0] - w[0] * k, side[1] - w[1] * k, side[2] - w[2] * k];
      const ul = hypot(...u);
      u[0] /= ul;
      u[1] /= ul;
      u[2] /= ul;
      side = u;
      const v: V3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      return Array.from({ length: seg + 1 }, (_, s) => {
        const t = (s / seg) * 2 * PI;
        const n: V3 = [u[0] * cos(t) + v[0] * sin(t), u[1] * cos(t) + v[1] * sin(t), u[2] * cos(t) + v[2] * sin(t)];
        return this.put([p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n, f);
      });
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let s = 0; s < seg; s++) {
      const [a, b, c, d] = [rings[i]![s]!, rings[i]![s + 1]!, rings[i + 1]![s + 1]!, rings[i + 1]![s]!];
      this.tri(a, b, c, a, c, d);
    }
    for (const [ring, sgn] of [[rings[0]!, -1], [rings.at(-1)!, 1]] as const) {
      const mid = pts[sgn < 0 ? 0 : pts.length - 1]!;
      const c = this.put(mid, [0, 0, 1], f);
      for (let s = 0; s < seg; s++) this.tri(...(sgn > 0 ? [c, ring[s]!, ring[s + 1]!] : [c, ring[s + 1]!, ring[s]!]));
    }
    return this;
  }
  /** Something organic among the carpentry: hedges, rubble, foam. */
  clay(f: Sdf, box: [V3, V3], cell: number, fin: Finish = {}): this {
    const g = newGeo();
    mesh(g, f, box, cell, { paint: () => '#ffffff' });
    const at = g.position.length / 3;
    const base = this.geo.position.length / 3;
    for (let i = 0; i < at; i++) this.put(g.position.slice(i * 3, i * 3 + 3) as V3, g.normal.slice(i * 3, i * 3 + 3) as V3, fin);
    for (const i of g.index) this.geo.index.push(base + i);
    return this;
  }
  /** A flat painted shape lying on the ground or a wall. */
  poly(pts: V3[], n: V3, f: Finish = {}): this {
    const ids = pts.map((p) => this.put(p, n, f));
    for (let i = 1; i + 1 < ids.length; i++) this.tri(ids[0]!, ids[i]!, ids[i + 1]!);
    return this;
  }

  /** Neon lettering, standing off the wall on little clips. Returns its width. */
  neon(text: string, x: number, y: number, z: number, h: number, col: string, r = 0.028, glow = 0.95, squeeze = 1): number {
    const v = h / 1.4;
    const u = v * squeeze;
    let pen = x;
    for (const ch of text) {
      for (const line of FONT[ch] ?? []) this.tube(bend(line).map(([a, b]) => [pen + a * u, y + (1.4 - b) * v, z] as V3), r, { col: tint(col, '#ffffff', 0.3), surf: lit(glow), seg: 6 });
      pen += (ch === ' ' ? 0.6 : ch === 'I' ? 0.55 : 1.36) * u;
    }
    return pen - x - 0.36 * u;
  }
  width(text: string, h: number): number {
    return ([...text].reduce((n, ch) => n + (ch === ' ' ? 0.6 : ch === 'I' ? 0.55 : 1.36), 0) - 0.36) * (h / 1.4);
  }
}

/** Single-stroke letters on a 1 x 1.4 grid, y down, drawn for this game. */
const FONT: Record<string, Array<Array<[number, number]>>> = {
  A: [[[0, 1.4], [0, 0.45], [0.18, 0], [0.82, 0], [1, 0.45], [1, 1.4]], [[0, 0.9], [1, 0.9]]],
  B: [[[0, 0], [0, 1.4], [0.72, 1.4], [1, 1.2], [1, 0.9], [0.75, 0.7], [0, 0.7]], [[0, 0], [0.7, 0], [0.92, 0.18], [0.92, 0.5], [0.75, 0.7]]],
  C: [[[1, 0.25], [0.8, 0], [0.2, 0], [0, 0.3], [0, 1.1], [0.2, 1.4], [0.8, 1.4], [1, 1.15]]],
  D: [[[0, 0], [0, 1.4], [0.65, 1.4], [1, 1.05], [1, 0.35], [0.65, 0], [0, 0]]],
  E: [[[1, 0], [0, 0], [0, 1.4], [1, 1.4]], [[0, 0.7], [0.8, 0.7]]],
  F: [[[1, 0], [0, 0], [0, 1.4]], [[0, 0.7], [0.8, 0.7]]],
  G: [[[1, 0.25], [0.8, 0], [0.2, 0], [0, 0.3], [0, 1.1], [0.2, 1.4], [0.8, 1.4], [1, 1.1], [1, 0.75], [0.6, 0.75]]],
  H: [[[0, 0], [0, 1.4]], [[1, 0], [1, 1.4]], [[0, 0.7], [1, 0.7]]],
  I: [[[0.1, 0], [0.1, 1.4]]],
  J: [[[1, 0], [1, 1.1], [0.8, 1.4], [0.25, 1.4], [0, 1.12]]],
  K: [[[0, 0], [0, 1.4]], [[1, 0], [0.05, 0.75]], [[0.3, 0.58], [1, 1.4]]],
  L: [[[0, 0], [0, 1.4], [0.95, 1.4]]],
  M: [[[0, 1.4], [0, 0], [0.5, 0.75], [1, 0], [1, 1.4]]],
  N: [[[0, 1.4], [0, 0], [1, 1.4], [1, 0]]],
  O: [[[0.5, 0], [0.12, 0.08], [0, 0.35], [0, 1.05], [0.12, 1.32], [0.5, 1.4], [0.88, 1.32], [1, 1.05], [1, 0.35], [0.88, 0.08], [0.5, 0]]],
  P: [[[0, 1.4], [0, 0], [0.75, 0], [1, 0.2], [1, 0.55], [0.75, 0.75], [0, 0.75]]],
  Q: [[[0.5, 0], [0.12, 0.12], [0, 0.4], [0, 1], [0.12, 1.28], [0.5, 1.4], [0.88, 1.28], [1, 1], [1, 0.4], [0.88, 0.12], [0.5, 0]], [[0.6, 1], [1, 1.45]]],
  X: [[[0, 0], [1, 1.4]], [[1, 0], [0, 1.4]]],
  R: [[[0, 1.4], [0, 0], [0.75, 0], [1, 0.2], [1, 0.55], [0.75, 0.75], [0, 0.75]], [[0.5, 0.75], [1, 1.4]]],
  S: [[[0.98, 0.22], [0.78, 0], [0.22, 0], [0, 0.2], [0, 0.5], [0.22, 0.68], [0.78, 0.74], [1, 0.92], [1, 1.2], [0.78, 1.4], [0.22, 1.4], [0.02, 1.18]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1.4]]],
  U: [[[0, 0], [0, 1.1], [0.2, 1.4], [0.8, 1.4], [1, 1.1], [1, 0]]],
  V: [[[0, 0], [0.5, 1.4], [1, 0]]],
  W: [[[0, 0], [0.24, 1.4], [0.5, 0.55], [0.76, 1.4], [1, 0]]],
  Y: [[[0, 0], [0.5, 0.7], [1, 0]], [[0.5, 0.7], [0.5, 1.4]]],
  '7': [[[0, 0], [1, 0], [0.42, 1.4]]],
  '1': [[[0.2, 0.3], [0.5, 0], [0.5, 1.4]], [[0.15, 1.4], [0.85, 1.4]]],
  '3': [[[0, 0.15], [0.3, 0], [0.75, 0], [1, 0.25], [0.85, 0.6], [0.45, 0.68], [0.85, 0.76], [1, 1.12], [0.75, 1.4], [0.25, 1.4], [0, 1.22]]],
  '0': [[[0.5, 0], [0.12, 0.12], [0, 0.4], [0, 1], [0.12, 1.28], [0.5, 1.4], [0.88, 1.28], [1, 1], [1, 0.4], [0.88, 0.12], [0.5, 0]]],
  '5': [[[1, 0], [0.08, 0], [0, 0.62], [0.6, 0.55], [1, 0.8], [0.95, 1.2], [0.6, 1.4], [0.1, 1.32]]],
  '8': [[[0.5, 0], [0.14, 0.08], [0.06, 0.3], [0.2, 0.56], [0.5, 0.66], [0.86, 0.8], [1, 1.04], [0.86, 1.32], [0.5, 1.4], [0.14, 1.32], [0, 1.04], [0.14, 0.8], [0.5, 0.66], [0.8, 0.56], [0.94, 0.3], [0.86, 0.08], [0.5, 0]]],
  Z: [[[0, 0], [1, 0], [0, 1.4], [1, 1.4]]],
};
/** Glass cannot turn a sharp corner, so neither do the letters. */
function bend(p: Array<[number, number]>): Array<[number, number]> {
  let q = p;
  for (let k = 0; k < 2; k++) {
    const out: Array<[number, number]> = [q[0]!];
    for (let i = 0; i + 1 < q.length; i++) {
      const [a, b] = [q[i]!, q[i + 1]!];
      const t = min(0.25, 0.14 / (hypot(b[0] - a[0], b[1] - a[1]) || 1));
      if (i > 0) out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
      if (i + 2 < q.length) out.push([mix(b[0], a[0], t), mix(b[1], a[1], t)]);
    }
    out.push(q.at(-1)!);
    q = out;
  }
  return q;
}

/** Beat something up: buckle it, drop it, burn it. */
export function wreck(g: Geo, o: { seed?: number; sag?: number; dent?: number; burn?: number } = {}): Geo {
  const { seed = 1, sag = 0.25, dent = 0.12, burn = 0.8 } = o;
  const n = (x: number, y: number, z: number) => sin(x * 3.1 + seed) * cos(z * 3.7 - seed * 2) + 0.6 * sin(y * 5.3 + x * 2.2 + seed * 3) + 0.4 * sin(z * 8.1 + y * 6 + seed);
  const out: Geo = { ...g, position: [...g.position], color: [...g.color], surface: [...g.surface], normal: [...g.normal] };
  const top = max(...g.position.filter((_v, i) => i % 3 === 1));
  for (let i = 0; i < g.position.length; i += 3) {
    const [x, y, z] = [g.position[i]!, g.position[i + 1]!, g.position[i + 2]!];
    const k = clamp(y / (top || 1));
    const q = n(x, y, z);
    out.position[i] = x + q * dent * k;
    out.position[i + 1] = max(0.005, y * (1 - sag * k) + q * dent * 0.5 * k);
    out.position[i + 2] = z + n(z, x, y) * dent * k;
    const s = burn * clamp(0.55 + 0.45 * n(x * 1.7, y, z * 1.7));
    for (let c = 0; c < 3; c++) out.color[i + c] = mix(g.color[i + c]!, [0.022, 0.018, 0.028][c]!, s);
    const j = (i / 3) * 4;
    out.surface[j] = mix(g.surface[j]!, 0.95, s);
    out.surface[j + 1] = g.surface[j + 1]! * (1 - s);
    out.surface[j + 2] = 0;
  }
  return out;
}
export { gradient };
