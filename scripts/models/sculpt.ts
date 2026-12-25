/**
 * A small digital clay kit. Shapes are signed distance functions, so tufts
 * grow out of heads and cheeks melt into bodies instead of being stuck on.
 * `mesh` turns clay into triangles with real curvature for normals, and
 * `shade` bakes soft occlusion into the paint.
 *
 * Model space: metres are tiles, +Y up, +Z the way the owl faces, +X its left.
 */
export type V3 = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;
/** Roughness, metalness, glow, and how much the player's colour takes over. */
export type Surface = [rough: number, metal: number, glow: number, accent: number];
export type Paint = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => string | V3;

export const { sin, cos, tan, abs, min, max, sqrt, PI, hypot, atan2, floor, exp } = Math;
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- clay ---------- */

export const ball = (c: V3, r: number): Sdf => (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r;
/** An egg: any three radii. */
export const egg = (c: V3, r: V3): Sdf => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
};
/** A limb: two radii and a straight line between them. */
export const limb = (a: V3, b: V3, ra: number, rb = ra): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2);
    return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - mix(ra, rb, t);
  };
};
/** A limb through several points, tapering. */
export const vine = (pts: V3[], r: number[], k = 0.02): Sdf => blend(k, ...pts.slice(1).map((p, i) => limb(pts[i]!, p, r[i] ?? r.at(-1)!, r[i + 1] ?? r.at(-1)!)));
export const slab = (c: V3, h: V3, round = 0.02): Sdf => (x, y, z) => {
  const qx = abs(x - c[0]) - h[0] + round, qy = abs(y - c[1]) - h[1] + round, qz = abs(z - c[2]) - h[2] + round;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - round;
};
export const ring = (c: V3, R: number, r: number): Sdf => (x, y, z) => hypot(hypot(x - c[0], z - c[2]) - R, y - c[1]) - r;
/** Upright round post with soft edges. */
export const post = (c: V3, r: number, h: number, round = 0.01): Sdf => (x, y, z) => {
  const dx = hypot(x - c[0], z - c[2]) - r + round, dy = abs(y - c[1]) - h + round;
  return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - round;
};

export const join = (...s: Sdf[]): Sdf => (x, y, z) => {
  let d = Infinity;
  for (const f of s) d = min(d, f(x, y, z));
  return d;
};
/** Melt together over a distance k. */
export const blend = (k: number, ...s: Sdf[]): Sdf => (x, y, z) => {
  let d = s[0]!(x, y, z);
  for (let i = 1; i < s.length; i++) {
    const e = s[i]!(x, y, z);
    const h = max(k - abs(d - e), 0) / k;
    d = min(d, e) - h * h * k * 0.25;
  }
  return d;
};
export const carve = (a: Sdf, b: Sdf, k = 0.02): Sdf => (x, y, z) => {
  const d = a(x, y, z), e = -b(x, y, z);
  const h = max(k - abs(d - e), 0) / k;
  return max(d, e) + h * h * k * 0.25;
};
export const both = (a: Sdf, b: Sdf): Sdf => (x, y, z) => max(a(x, y, z), b(x, y, z));
export const puff = (a: Sdf, by: number): Sdf => (x, y, z) => a(x, y, z) - by;
export const shell = (a: Sdf, thick: number): Sdf => (x, y, z) => abs(a(x, y, z)) - thick;
/** Add surface relief, for feathers and wrinkles. */
export const relief = (a: Sdf, h: Sdf): Sdf => (x, y, z) => {
  const d = a(x, y, z);
  return abs(d) > 0.12 ? d : d - h(x, y, z);
};
/** The same shape on both sides. Blending across the middle stays smooth. */
export const mirror = (a: Sdf): Sdf => (x, y, z) => a(abs(x), y, z);
export const flipX = (a: Sdf): Sdf => (x, y, z) => a(-x, y, z);
export const move = (a: Sdf, by: V3): Sdf => (x, y, z) => a(x - by[0], y - by[1], z - by[2]);
/** Rotate a shape about a point. Angles in radians, applied z, then y, then x. */
export const turn = (a: Sdf, about: V3, rx = 0, ry = 0, rz = 0): Sdf => {
  const [cx, sx, cy, sy, cz, sz] = [cos(-rx), sin(-rx), cos(-ry), sin(-ry), cos(-rz), sin(-rz)];
  return (x, y, z) => {
    let px = x - about[0], py = y - about[1], pz = z - about[2];
    [py, pz] = [py * cx - pz * sx, py * sx + pz * cx];
    [px, pz] = [px * cy + pz * sy, -px * sy + pz * cy];
    [px, py] = [px * cz - py * sz, px * sz + py * cz];
    return a(px + about[0], py + about[1], pz + about[2]);
  };
};

/**
 * Overlapping feather scallops wrapped around an upright body. Returns 0-1:
 * low where one feather tucks under the next, high at its rounded tip.
 */
export const scallop = (x: number, y: number, z: number, row = 0.11, count = 18): number => feather(x, y, z, row, count).h;
/** The same, plus which feather it was and where on it you are standing. */
export function feather(x: number, y: number, z: number, row: number, count: number): { h: number; u: number; s: number; id: number } {
  const v = y / row;
  const turnAt = (atan2(x, z) / (2 * PI)) * count + count * 4;
  let best = { h: 0, u: 0, s: 0, id: 0 };
  // Each feather covers two rows, so the one above always tucks underneath.
  for (let r = floor(v) - 1; r <= floor(v) + 1; r++) {
    const k = turnAt + (r & 1 ? 0.5 : 0);
    const a = k % 1;
    const u = abs(a - 0.5) * 2;
    const s = v - r - u * u * 0.6;
    const h = smooth(-0.3, 0.2, s) * clamp(1 - s / 2.05);
    if (h > best.h) best = { h, u, s, id: (floor(k) % count) + r * 97 };
  }
  return best;
}
/** Cheap repeatable speckle, 0-1. */
export function speck(x: number, y: number, z: number, s: number): number {
  const h = sin(floor(x * s) * 127.1 + floor(y * s) * 311.7 + floor(z * s) * 74.7) * 43758.5453;
  return h - floor(h);
}

/* ---------- colour ---------- */

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function rgb(hex: string | V3): V3 {
  if (typeof hex !== 'string') return hex;
  const n = parseInt(hex.slice(1), 16);
  return [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
}
/** Mix two colours in linear light. */
export const tint = (a: string | V3, b: string | V3, t: number): V3 => {
  const [p, q] = [rgb(a), rgb(b)];
  return [mix(p[0], q[0], clamp(t)), mix(p[1], q[1], clamp(t)), mix(p[2], q[2], clamp(t))];
};

/* ---------- triangles ---------- */

export interface Geo {
  position: number[];
  normal: number[];
  /** Linear RGB. */
  color: number[];
  surface: number[];
  index: number[];
  /** Bone names and weights, four a vertex. Rigid props leave these empty. */
  joints: Array<Array<[string, number]>>;
}
export const newGeo = (): Geo => ({ position: [], normal: [], color: [], surface: [], index: [], joints: [] });

export function gradient(f: Sdf, x: number, y: number, z: number, e = 0.004): V3 {
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const l = hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

export interface Look {
  paint: Paint;
  surface?: Surface | ((x: number, y: number, z: number) => Surface);
}
export type Bind = string | ((x: number, y: number, z: number) => Array<[string, number]>);

/** Surface nets: one vertex per crossed cell, pulled onto the true surface. */
export function mesh(out: Geo, f: Sdf, box: [V3, V3], cell: number, look: Look, bind: Bind = ''): void {
  const [lo, hi] = box;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i]! - lo[i]!) / cell) + 2) as V3;
  const [nx, ny, nz] = n;
  const o: V3 = [lo[0] - cell, lo[1] - cell, lo[2] - cell];
  const g = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
  const at = (i: number, j: number, k: number) => i + (nx + 1) * (j + (ny + 1) * k);
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) g[at(i, j, k)] = f(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
  const id = new Int32Array(g.length).fill(-1);
  const base = out.position.length / 3;
  let count = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2;
      const u = e & 1, v = (e >> 1) & 1;
      const p = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0];
      const q = [...p] as number[];
      q[ax] = 1;
      const a = g[at(i + p[0]!, j + p[1]!, k + p[2]!)]!;
      const b = g[at(i + q[0]!, j + q[1]!, k + q[2]!)]!;
      if (a < 0 === b < 0) continue;
      const t = a / (a - b);
      sx += p[0]! + (q[0]! - p[0]!) * t;
      sy += p[1]! + (q[1]! - p[1]!) * t;
      sz += p[2]! + (q[2]! - p[2]!) * t;
      m++;
    }
    if (!m) continue;
    let x = o[0] + (i + sx / m) * cell, y = o[1] + (j + sy / m) * cell, z = o[2] + (k + sz / m) * cell;
    for (let s = 0; s < 3; s++) {
      const d = f(x, y, z);
      const [a, b, c] = gradient(f, x, y, z);
      const step = clamp(d, -cell * 0.45, cell * 0.45);
      x -= a * step;
      y -= b * step;
      z -= c * step;
    }
    const nr = gradient(f, x, y, z, max(0.006, cell * 0.42));
    id[at(i, j, k)] = base + count++;
    vertex(out, [x, y, z], nr, look, bind);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    out.index.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const a = g[at(i, j, k)]! < 0;
    if (a !== g[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !a);
    if (a !== g[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !a);
    if (a !== g[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !a);
  }
}

export function vertex(out: Geo, p: V3, n: V3, look: Look, bind: Bind): void {
  out.position.push(...p);
  out.normal.push(...n);
  out.color.push(...rgb(look.paint(...p, ...n)));
  out.surface.push(...(typeof look.surface === 'function' ? look.surface(...p) : (look.surface ?? [0.72, 0, 0, 0])));
  out.joints.push(typeof bind === 'string' ? [[bind, 1]] : bind(...p));
}

/**
 * An eyeball: a ball whose pole points at you, with crisp painted rings.
 * `rings` are angles from the pole in degrees, each with the colour inside it.
 */
export function eyeball(out: Geo, c: V3, r: number, rings: Array<[deg: number, color: string]>, bone: string, rough = 0.12, look: V3 = [0, 0, 1]): void {
  const seg = 28;
  const stops: Array<[number, string]> = [];
  let from = 0;
  for (const [deg, col] of rings) {
    const steps = max(1, Math.ceil((deg - from) / 14));
    for (let s = 0; s <= steps; s++) stops.push([from + ((deg - from) * s) / steps, col]);
    from = deg;
  }
  const l = hypot(...look);
  const w: V3 = [look[0] / l, look[1] / l, look[2] / l];
  const u: V3 = [w[2], 0, -w[0]];
  const ul = hypot(...u) || 1;
  u[0] /= ul;
  u[2] /= ul;
  const v: V3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const base = out.position.length / 3;
  stops.forEach(([deg, col]) => {
    const a = (deg * PI) / 180;
    for (let s = 0; s <= seg; s++) {
      const b = (s / seg) * 2 * PI;
      const [i, j, k] = [sin(a) * cos(b), sin(a) * sin(b), cos(a)];
      const n: V3 = [u[0] * i + v[0] * j + w[0] * k, u[1] * i + v[1] * j + w[1] * k, u[2] * i + v[2] * j + w[2] * k];
      vertex(out, [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], n, { paint: () => col, surface: [rough, 0, 0, 0] }, bone);
    }
  });
  for (let t = 0; t + 1 < stops.length; t++) for (let s = 0; s < seg; s++) {
    if (stops[t]![0] === stops[t + 1]![0]) continue;
    const a = base + t * (seg + 1) + s;
    const b = a + seg + 1;
    out.index.push(a, b, b + 1, a, b + 1, a + 1);
  }
}

/** The lid that closes over an eyeball: half a shell that turns on its bone. */
export function eyelid(out: Geo, c: V3, r: number, color: string, bone: string, upper: boolean): void {
  const seg = 20, arc = 9;
  const base = out.position.length / 3;
  for (let t = 0; t <= arc; t++) for (let s = 0; s <= seg; s++) {
    // Swept around the ear-to-ear axis, from the front edge over the top.
    const a = (s / seg) * PI;
    const b = (t / arc) * PI * 0.62;
    const [i, j, k] = [cos(a), sin(a) * sin(b) * (upper ? 1 : -1), sin(a) * cos(b)];
    const lip = t === 0 ? 1.045 : 1;
    vertex(out, [c[0] + i * r, c[1] + j * r * lip, c[2] + k * r * lip], [i, j, k], { paint: () => (t === 0 ? tint(color, '#2a1c3a', 0.55) : color), surface: [0.7, 0, 0, 0] }, bone);
  }
  for (let t = 0; t < arc; t++) for (let s = 0; s < seg; s++) {
    const a = base + t * (seg + 1) + s;
    const b = a + seg + 1;
    out.index.push(...(upper ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
  }
}

/**
 * Cloth: a sheet with real thickness and rolled hems. `at` gives the middle of
 * the sheet for u (around) and v (up), both 0-1. Far cleaner than carving
 * something this thin out of clay.
 */
export interface Cloth {
  cols: number;
  rows: number;
  at(u: number, v: number): V3;
  thick: number;
  closed?: boolean;
  flip?: boolean;
  look: Look;
  lining?: Look;
  bind: Bind;
}
export function drape(out: Geo, o: Cloth): void {
  const { cols, rows, thick } = o;
  const h = thick / 2;
  const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: V3): V3 => {
    const l = hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const wrap = (u: number) => (o.closed ? ((u % 1) + 1) % 1 : clamp(u));
  const frame = (u: number, v: number) => {
    const e = 0.004;
    const p = o.at(wrap(u), v);
    const du = unit(sub3(o.at(wrap(u + e), v), o.at(wrap(u - e), v)));
    const dv = unit(sub3(o.at(wrap(u), clamp(v + e)), o.at(wrap(u), clamp(v - e))));
    const n = unit([du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]);
    return { p, du, dv, n: o.flip ? ([-n[0], -n[1], -n[2]] as V3) : n };
  };
  const side = (sgn: 1 | -1) => {
    const base = out.position.length / 3;
    const look = sgn > 0 ? o.look : (o.lining ?? o.look);
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const { p, n } = frame(c / cols, r / rows);
      vertex(out, [p[0] + n[0] * h * sgn, p[1] + n[1] * h * sgn, p[2] + n[2] * h * sgn], [n[0] * sgn, n[1] * sgn, n[2] * sgn], look, o.bind);
    }
    const same = sgn > 0 !== !!o.flip;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = base + r * (cols + 1) + c;
      const b = a + cols + 1;
      out.index.push(...(same ? [a, a + 1, b + 1, a, b + 1, b] : [a, b + 1, a + 1, a, b, b + 1]));
    }
  };
  side(1);
  side(-1);
  /** Roll an edge over from the outside to the lining. */
  const hem = (n: number, uv: (t: number) => [number, number], away: (f: ReturnType<typeof frame>) => V3) => {
    const base = out.position.length / 3;
    const K = 4;
    for (let i = 0; i <= n; i++) {
      const f = frame(...uv(i / n));
      const e = away(f);
      for (let k = 0; k <= K; k++) {
        const a = (k / K) * PI;
        const d = [0, 1, 2].map((q) => f.n[q]! * cos(a) + e[q]! * sin(a)) as V3;
        vertex(out, [f.p[0] + d[0] * h, f.p[1] + d[1] * h, f.p[2] + d[2] * h], d, k < 3 ? o.look : (o.lining ?? o.look), o.bind);
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) {
      const a = base + i * (K + 1) + k;
      const b = a + K + 1;
      const P = (q: number): V3 => [out.position[q * 3]!, out.position[q * 3 + 1]!, out.position[q * 3 + 2]!];
      const [pa, pb, pc] = [P(a), P(b), P(a + 1)];
      const [s1, s2] = [sub3(pb, pa), sub3(pc, pa)];
      const fn: V3 = [s1[1] * s2[2] - s1[2] * s2[1], s1[2] * s2[0] - s1[0] * s2[2], s1[0] * s2[1] - s1[1] * s2[0]];
      const ok = fn[0] * out.normal[a * 3]! + fn[1] * out.normal[a * 3 + 1]! + fn[2] * out.normal[a * 3 + 2]! + fn[0] * out.normal[a * 3 + 3]! + fn[1] * out.normal[a * 3 + 4]! + fn[2] * out.normal[a * 3 + 5]! > 0;
      out.index.push(...(ok ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]));
    }
  };
  const neg = (a: V3): V3 => [-a[0], -a[1], -a[2]];
  hem(cols, (t) => [t, 0], (f) => neg(f.dv));
  hem(cols, (t) => [t, 1], (f) => f.dv);
  if (!o.closed) {
    hem(rows, (t) => [0, t], (f) => neg(f.du));
    hem(rows, (t) => [1, t], (f) => f.du);
  }
}
/** Straight-line lookup through [key, value] pairs, eased between them. */
export const table = (pts: ReadonlyArray<readonly [number, number]>) => (k: number): number => {
  if (k <= pts[0]![0]) return pts[0]![1];
  for (let i = 1; i < pts.length; i++) if (k <= pts[i]![0]) return mix(pts[i - 1]![1], pts[i]![1], smooth(pts[i - 1]![0], pts[i]![0], k));
  return pts.at(-1)![1];
};
/** A sleeve: a tube of cloth down a path of points, one radius for each. */
export function sleeveAt(path: V3[], radius: number[]): (u: number, v: number) => V3 {
  const n = path.length - 1;
  const at = (v: number): V3 => {
    const k = clamp(v) * n;
    const i = min(floor(k), n - 1);
    const t = k - i;
    const P = (q: number) => path[max(0, min(n, q))]!;
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    return [0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t ** 3)) as V3;
  };
  const r = table(radius.map((q, i) => [i / n, q] as const));
  return (u, v) => {
    const c = at(v);
    const [p, q] = [at(v - 0.02), at(v + 0.02)];
    const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const l = hypot(...d) || 1;
    const w: V3 = [d[0] / l, d[1] / l, d[2] / l];
    // Two directions across the arm: roughly forward, and roughly outward.
    const sl = hypot(w[1], w[0]) || 1;
    const s: V3 = [w[1] / sl, -w[0] / sl, 0];
    const f: V3 = [s[1] * w[2] - s[2] * w[1], s[2] * w[0] - s[0] * w[2], s[0] * w[1] - s[1] * w[0]];
    const a = u * 2 * PI;
    return [0, 1, 2].map((k) => c[k]! + (s[k]! * cos(a) + f[k]! * sin(a)) * r(v)) as V3;
  };
}

/**
 * Bake soft occlusion into the paint by feeling for clay in front of each
 * point. Shade turns violet, not grey, to match the night.
 */
export function shade(g: Geo, clay: Sdf, strength = 1, reach = 0.16, skip?: (surface: number[]) => boolean): void {
  const dark: V3 = [0.36, 0.27, 0.52];
  for (let i = 0; i < g.position.length; i += 3) {
    const s = g.surface.slice((i / 3) * 4, (i / 3) * 4 + 4);
    if (skip?.(s)) continue;
    const [x, y, z] = [g.position[i]!, g.position[i + 1]!, g.position[i + 2]!];
    const [a, b, c] = [g.normal[i]!, g.normal[i + 1]!, g.normal[i + 2]!];
    let hid = 0, w = 1;
    for (let k = 1; k <= 5; k++) {
      const h = (reach * k) / 5;
      hid += max(0, h - max(clay(x + a * h, y + b * h, z + c * h), -0.02)) * w * (5 / reach) * 0.2;
      w *= 0.72;
    }
    const o = clamp(hid * 0.62 * strength);
    for (let k = 0; k < 3; k++) g.color[i + k]! *= mix(1, dark[k]! * 0.55, o);
  }
}
