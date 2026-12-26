/**
 * A plain software view of the built models, from the game's own camera angle.
 * It is not the game's renderer and shares no code with it: no lamps, no
 * shadows, no glow. It answers "is it there, and is it the right shape", in a
 * session that cannot install Three.js.
 */
import { readFileSync } from 'node:fs';

export interface Mesh { pos: Float32Array; nor: Float32Array; col: Float32Array; surf: Float32Array; idx: Uint32Array }
type Three = [number, number, number];

const PARTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
/** How many bytes a number takes, how to read it, and what 1 is when it stands for a fraction. */
const KINDS: Record<number, [bytes: number, read: (b: Buffer, at: number) => number, one: number]> = {
  5120: [1, (b, at) => b.readInt8(at), 127], 5121: [1, (b, at) => b.readUInt8(at), 255],
  5122: [2, (b, at) => b.readInt16LE(at), 32767], 5123: [2, (b, at) => b.readUInt16LE(at), 65535],
  5125: [4, (b, at) => b.readUInt32LE(at), 1], 5126: [4, (b, at) => b.readFloatLE(at), 1],
};
interface Gltf {
  accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean }>;
  bufferViews: Array<{ byteOffset?: number; byteStride?: number }>;
  meshes: Array<{ primitives: Array<{ indices: number; attributes: Record<string, number> }> }>;
  nodes: Array<{ name: string; mesh?: number; scale?: Three; translation?: Three }>;
}

/** Every mesh in one of public/models, by name. */
export function load(path: string): Map<string, Mesh> {
  const file = readFileSync(path);
  const length = file.readUInt32LE(12);
  const g = JSON.parse(file.subarray(20, 20 + length).toString()) as Gltf;
  const bin = file.subarray(28 + length);
  const numbers = (i: number) => {
    const a = g.accessors[i]!;
    const v = g.bufferViews[a.bufferView]!;
    const n = PARTS[a.type]!;
    const [bytes, read, one] = KINDS[a.componentType]!;
    const out = new Float32Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let q = 0; q < n; q++) {
      out[k * n + q] = read(bin, (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + k * (v.byteStride ?? n * bytes) + q * bytes) / (a.normalized ? one : 1);
    }
    return { out, n };
  };
  const all = new Map<string, Mesh>();
  for (const node of g.nodes) {
    if (node.mesh === undefined) continue;
    const { attributes, indices } = g.meshes[node.mesh]!.primitives[0]!;
    const pos = numbers(attributes.POSITION!).out;
    for (let i = 0; i < pos.length; i++) pos[i] = pos[i]! * (node.scale?.[i % 3] ?? 1) + (node.translation?.[i % 3] ?? 0);
    const paint = numbers(attributes.COLOR_0!);
    const col = new Float32Array(pos.length);
    for (let i = 0; i < col.length; i++) col[i] = paint.out[Math.floor(i / 3) * paint.n + (i % 3)]!;
    const surf = attributes._SURFACE === undefined ? new Float32Array((pos.length / 3) * 4) : numbers(attributes._SURFACE).out;
    all.set(node.name, { pos, nor: numbers(attributes.NORMAL!).out, col, surf, idx: Uint32Array.from(numbers(indices).out) });
  }
  return all;
}

const DOWN = (40 * Math.PI) / 180;
const LIGHT = [-0.35, 0.8, 0.5].map((v) => v / Math.hypot(-0.35, 0.8, 0.5)) as Three;

export class View {
  private readonly px: Uint8Array;
  private readonly depth: Float32Array;
  constructor(readonly w: number, readonly h: number, readonly k: number, readonly cx: number, readonly cy: number, sky: Three = [24, 27, 66]) {
    this.px = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) this.px.set(sky, i * 3);
    this.depth = new Float32Array(w * h).fill(-1e9);
  }

  /** The scene's x, height and depth to pixels, and how near it is. */
  private place(x: number, y: number, z: number): Three {
    const f = (x + z) * Math.SQRT1_2;
    return [this.cx + (x - z) * Math.SQRT1_2 * this.k, this.cy + (f * Math.sin(DOWN) - y * Math.cos(DOWN)) * this.k, f * Math.cos(DOWN) + y * Math.sin(DOWN)];
  }

  draw(m: Mesh, at: Three, o: { ry?: number; rx?: number; tint?: Three } = {}): void {
    const { ry = 0, rx = 0, tint = [1, 1, 1] } = o;
    const turn = (list: Float32Array, i: number): Three => {
      const [x, y, z] = [list[i * 3]!, list[i * 3 + 1]!, list[i * 3 + 2]!];
      const [b, c] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
      return [x * Math.cos(ry) + c * Math.sin(ry), b, -x * Math.sin(ry) + c * Math.cos(ry)];
    };
    const P = new Float32Array(m.pos.length);
    const C = new Float32Array(m.pos.length);
    for (let i = 0; i < m.pos.length / 3; i++) {
      const p = turn(m.pos, i);
      const n = turn(m.nor, i);
      P.set(this.place(at[0] + p[0], at[1] + p[1], at[2] + p[2]), i * 3);
      const lit = 0.38 + 0.75 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) + m.surf[i * 4 + 2]! * 0.6;
      for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.min(1, m.col[i * 3 + q]! * lit * tint[q]!);
    }
    for (let t = 0; t < m.idx.length; t += 3) {
      const [a, b, c] = [m.idx[t]! * 3, m.idx[t + 1]! * 3, m.idx[t + 2]! * 3];
      const [ax, ay, bx, by, cx, cy] = [P[a]!, P[a + 1]!, P[b]!, P[b + 1]!, P[c]!, P[c + 1]!];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      // Faces that point away, as the game leaves them out.
      if (area >= 0) continue;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(ax, bx, cx))), Math.min(this.w - 1, Math.ceil(Math.max(ax, bx, cx)))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(ay, by, cy))), Math.min(this.h - 1, Math.ceil(Math.max(ay, by, cy)))];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        const w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const near = u * P[a + 2]! + v * P[b + 2]! + w * P[c + 2]!;
        const i = y * this.w + x;
        if (near <= this.depth[i]!) continue;
        this.depth[i] = near;
        for (let q = 0; q < 3; q++) this.px[i * 3 + q] = 255 * (u * C[a + q]! + v * C[b + q]! + w * C[c + q]!) ** (1 / 2.2);
      }
    }
  }

  /** A see-through sheet at one height: water. */
  sheet(x0: number, x1: number, z0: number, z1: number, y: number, paint: Three, thick: number): void {
    const [o, u, w] = [this.place(x0, y, z0), this.place(x1, y, z0), this.place(x0, y, z1)];
    const [ux, uy, wx, wy] = [u[0] - o[0], u[1] - o[1], w[0] - o[0], w[1] - o[1]];
    const det = ux * wy - uy * wx;
    for (let py = 0; py < this.h; py++) for (let px = 0; px < this.w; px++) {
      const [dx, dy] = [px - o[0], py - o[1]];
      const s = (dx * wy - dy * wx) / det;
      const t = (dy * ux - dx * uy) / det;
      const i = py * this.w + px;
      if (s < 0 || t < 0 || s > 1 || t > 1 || o[2] + (u[2] - o[2]) * s + (w[2] - o[2]) * t < this.depth[i]!) continue;
      for (let q = 0; q < 3; q++) this.px[i * 3 + q] = this.px[i * 3 + q]! * (1 - thick) + paint[q]! * thick;
    }
  }

  /** As a PPM, which ffmpeg turns into anything else. */
  ppm(): Buffer {
    return Buffer.concat([Buffer.from(`P6 ${this.w} ${this.h} 255\n`), this.px]);
  }
}
