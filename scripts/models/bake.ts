import type { Geo, V3 } from './sculpt.ts';

/**
 * Ray-traced ambient occlusion, painted into the vertices. Corners, eaves and
 * the ground under a bench go soft and violet. Done once here so the game
 * never has to work it out while people are fighting.
 */
interface Node {
  lo: V3;
  hi: V3;
  a?: Node;
  b?: Node;
  tris?: Int32Array;
}
export class Caster {
  private readonly p: Float32Array;
  private readonly root: Node;
  constructor(geos: Geo[]) {
    const pts: number[] = [];
    for (const g of geos) for (const i of g.index) pts.push(g.position[i * 3]!, g.position[i * 3 + 1]!, g.position[i * 3 + 2]!);
    this.p = new Float32Array(pts);
    this.root = this.build(Int32Array.from({ length: pts.length / 9 }, (_, i) => i));
  }
  private build(t: Int32Array): Node {
    const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
    for (const i of t) for (let k = 0; k < 9; k++) {
      const v = this.p[i * 9 + k]!;
      if (v < lo[k % 3]!) lo[k % 3] = v;
      if (v > hi[k % 3]!) hi[k % 3] = v;
    }
    if (t.length <= 6) return { lo, hi, tris: t };
    const ax = [0, 1, 2].toSorted((a, b) => hi[b]! - lo[b]! - (hi[a]! - lo[a]!))[0]!;
    const mid = (i: number) => this.p[i * 9 + ax]! + this.p[i * 9 + 3 + ax]! + this.p[i * 9 + 6 + ax]!;
    const s = t.toSorted((a, b) => mid(a) - mid(b));
    const h = s.length >> 1;
    return { lo, hi, a: this.build(s.slice(0, h)), b: this.build(s.slice(h)) };
  }
  /** Distance to the first hit, or `far`. */
  cast(o: V3, d: V3, far: number): number {
    const inv = [1 / (d[0] || 1e-9), 1 / (d[1] || 1e-9), 1 / (d[2] || 1e-9)];
    const stack: Node[] = [this.root];
    let best = far;
    const P = this.p;
    while (stack.length) {
      const n = stack.pop()!;
      let t0 = 0, t1 = best;
      for (let k = 0; k < 3; k++) {
        const a = (n.lo[k]! - o[k]!) * inv[k]!, b = (n.hi[k]! - o[k]!) * inv[k]!;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
      if (t0 > t1) continue;
      if (!n.tris) {
        stack.push(n.a!, n.b!);
        continue;
      }
      for (const i of n.tris) {
        const q = i * 9;
        const e1x = P[q + 3]! - P[q]!, e1y = P[q + 4]! - P[q + 1]!, e1z = P[q + 5]! - P[q + 2]!;
        const e2x = P[q + 6]! - P[q]!, e2y = P[q + 7]! - P[q + 1]!, e2z = P[q + 8]! - P[q + 2]!;
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-10) continue;
        const tx = o[0] - P[q]!, ty = o[1] - P[q + 1]!, tz = o[2] - P[q + 2]!;
        const u = (tx * px + ty * py + tz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t > 1e-4 && t < best) best = t;
      }
    }
    return best;
  }
}

/** Evenly spread directions over a hemisphere, denser toward the normal. */
const DIRS: V3[] = Array.from({ length: 28 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 28);
  const a = i * 2.399963;
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)];
});
export function occlude(target: Geo[], caster: Caster, reach = 1.1, strength = 1): void {
  for (const g of target) for (let i = 0; i < g.position.length; i += 3) {
    if (g.surface[(i / 3) * 4 + 2]! > 0.3) continue;
    const n: V3 = [g.normal[i]!, g.normal[i + 1]!, g.normal[i + 2]!];
    const u: V3 = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0];
    const l = Math.hypot(...u) || 1;
    u[0] /= l;
    u[1] /= l;
    u[2] /= l;
    const v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const o: V3 = [g.position[i]! + n[0] * 0.012, g.position[i + 1]! + n[1] * 0.012, g.position[i + 2]! + n[2] * 0.012];
    let shut = 0;
    for (const d of DIRS) {
      const w: V3 = [u[0] * d[0] + v[0] * d[1] + n[0] * d[2], u[1] * d[0] + v[1] * d[1] + n[1] * d[2], u[2] * d[0] + v[2] * d[1] + n[2] * d[2]];
      const t = caster.cast(o, w, reach);
      if (t < reach) shut += (1 - t / reach) ** 0.7;
    }
    const k = Math.min(1, (shut / DIRS.length) * 1.25 * strength);
    g.color[i]! *= 1 - k * 0.86;
    g.color[i + 1]! *= 1 - k * 0.89;
    g.color[i + 2]! *= 1 - k * 0.76;
  }
}
