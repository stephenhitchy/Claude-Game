import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, type Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Fx } from './fx.ts';
import type { Warp } from './warp.ts';

const { cos, sin, PI, min, max } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
type Bolt = (a: Vector3, b: Vector3, wide: number, color: string, life: number, k?: number) => void;
const VIOLET = '#a98bff';
const PALE = '#efe6ff';
/** How many places back it remembers its head being. */
const PAST = 14;

/** The head of a maul: where both ends of it are, how far through the lift, and how far through the fall. */
export interface Head {
  a: Vector3;
  b: Vector3;
  wind: number;
  fall: number;
}
interface Wake {
  mesh: Mesh;
  pos: BufferAttribute;
  col: BufferAttribute;
  past: Array<{ a: Vector3; b: Vector3; t: number }>;
}

/** The Thunder Maul: something shut in, and what happens to a street when it is let out. */
export class Storm {
  private readonly wakes = new Map<number, Wake>();
  private readonly walls: Array<{ mesh: Mesh; t: number; r: number }> = [];
  private readonly after: Array<{ x: number; y: number; z: number; r: number; t: number; due: number }> = [];
  private time = 0;
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
    private readonly bolt: Bolt,
  ) {
    // A low wall of light, open at the top, that runs outward along the floor.
    const wall = new CylinderGeometry(1, 0.96, 1, 48, 1, true).translate(0, 0.5, 0);
    const n = wall.attributes.position!.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.fill(wall.attributes.position!.getY(i) > 0.5 ? 0 : 1, i * 3, i * 3 + 3);
    wall.setAttribute('color', new BufferAttribute(c, 3));
    for (let i = 0; i < 3; i++) {
      const mesh = new Mesh(wall, new MeshBasicMaterial({ color: VIOLET, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }));
      mesh.visible = false;
      mesh.renderOrder = 6;
      root.add(mesh);
      this.walls.push({ mesh, t: 9, r: 1 });
    }
  }

  /** Every frame that somebody has hold of it. */
  hold(slot: number, h: Head, dt: number, calm: boolean): void {
    const mid = h.a.clone().add(h.b).multiplyScalar(0.5);
    const up = h.wind;
    const { fx } = this;
    // It knows.
    if (!calm && Math.random() < dt * (2.2 + 46 * up)) {
      const from = mid.clone().add(new Vector3(rand(-0.25, 0.25), rand(-0.22, 0.22), rand(-0.25, 0.25)));
      const far = 0.22 + 0.5 * up;
      this.bolt(from, from.clone().add(new Vector3(rand(-far, far), rand(-far, far), rand(-far, far))), 0.014 + 0.02 * up, Math.random() < 0.7 ? VIOLET : PALE, 0.1);
    }
    fx.flares.glow(`maul${slot}`, mid.x, mid.z, mid.y, VIOLET, 0.16 + 1.1 * up * up + 0.6 * h.fall, 3.4 + 4 * up);
    if (up > 0.35 && h.fall <= 0 && !calm && Math.random() < dt * 34) {
      const a = rand(0, 6.28);
      const r = rand(0.5, 1);
      fx.emit('spark', mid.x + cos(a) * r, mid.z + sin(a) * r, mid.y + rand(-0.5, 0.5), { vx: -cos(a) * r * 3.4, vy: -sin(a) * r * 3.4, vz: 0, g: 0, drag: 0, life: 0.27, size: 0.035, grow: -0.6, color: PALE, to: VIOLET });
    }
    // Behind it, on the way down, a sheet of torn air.
    let w = this.wakes.get(slot);
    if (h.fall > 0) {
      if (!w) {
        const g = new BufferGeometry();
        const pos = new BufferAttribute(new Float32Array(PAST * 6), 3).setUsage(DynamicDrawUsage);
        const col = new BufferAttribute(new Float32Array(PAST * 6), 3).setUsage(DynamicDrawUsage);
        g.setAttribute('position', pos).setAttribute('color', col);
        g.setIndex(Array.from({ length: PAST - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]).flat());
        const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }));
        mesh.frustumCulled = false;
        mesh.renderOrder = 6;
        this.root.add(mesh);
        this.wakes.set(slot, (w = { mesh, pos, col, past: [] }));
      }
      w.past.unshift({ a: h.a.clone(), b: h.b.clone(), t: 0 });
      if (w.past.length > PAST) w.past.length = PAST;
    }
  }

  /** It has arrived. `r` is how far it reaches, and `dir` is which way they were facing. */
  slam(x: number, y: number, z: number, r: number, dir: number, mine: boolean, calm: boolean): void {
    const { fx } = this;
    fx.low = z;
    fx.scars.add('crack', x, y, z, r * 0.78, { dark: 0.95, keep: 0.8, hot: '#8f6bff', cool: 1.9, heat: 1.5 });
    fx.scars.add('crack', x + cos(dir) * r * 0.5, y + sin(dir) * r * 0.5, z, r * 0.42, { dark: 0.8, keep: 0.65, hot: '#8f6bff', cool: 1.2, heat: 0.9 });
    fx.scars.add('chip', x, y, z, 0.6, { dark: 1, keep: 0.9 });
    fx.flares.flash(x, y, z + 0.9, '#a98bff', calm ? 1 : 2.1, 5 + r * 2.2, 0.36);
    this.warp.push(x, y, z + 0.2, r * 1.8, mine ? 1.2 : 0.8, 0.42);
    fx.ring(x, y, r * 1.1, PALE, 0.3, z + 0.07);
    fx.ring(x, y, r * 0.66, VIOLET, 0.5, z + 0.09);
    // Everything loose finds out.
    fx.blasts.push({ x, y, r: r * 0.95 });
    const wall = this.walls.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(wall, { t: 0, r });
    wall.mesh.position.set(x, z + 0.03, y);
    wall.mesh.visible = true;
    this.after.push({ x, y, z, r, t: 0, due: 0 });
    if (this.after.length > 4) this.after.shift();
    const at = new Vector3(x, z + 0.12, y);
    for (let i = 0; i < (calm ? 4 : 9); i++) {
      const a = (i / 9) * PI * 2 + rand(-0.2, 0.2);
      const far = r * rand(0.6, 1.05);
      this.bolt(at, new Vector3(x + cos(a) * far, z + rand(0.05, 0.22), y + sin(a) * far), 0.05, i % 3 ? VIOLET : PALE, rand(0.18, 0.34));
    }
    this.bolt(at, new Vector3(x + rand(-0.4, 0.4), z + 5.2, y + rand(-0.4, 0.4)), 0.085, PALE, 0.2);
    // Slabs of pavement, mostly away from whoever did it.
    const n = calm ? 5 : 20;
    for (let i = 0; i < n; i++) {
      const a = i % 3 ? dir + rand(-1.15, 1.15) : rand(0, 6.28);
      const v = rand(2.4, 7.4);
      fx.emit('chunk', x + cos(a) * 0.45, y + sin(a) * 0.45, z + 0.1, { vx: cos(a) * v, vy: sin(a) * v, vz: rand(3.4, 8.2), g: 20, bounce: 0.32, life: rand(1.6, 3), size: i < 7 ? rand(1.1, 1.9) : rand(0.35, 0.9), wx: rand(-13, 13), wz: rand(-13, 13), color: ['#8f88b8', '#6a6496', '#a7a0cc'][i % 3]! });
    }
    // The dust goes out flat, and then remembers to go up.
    const m = calm ? 8 : 26;
    for (let i = 0; i < m; i++) {
      const a = (i / m) * PI * 2 + rand(-0.12, 0.12);
      const v = rand(5, 8.5) * (0.6 + 0.4 * cos(a - dir)) * (r / 3);
      fx.puffAt(x + cos(a) * 0.5, y + sin(a) * 0.5, z + 0.12, cos(a) * v, sin(a) * v, rand(0.3, 2), rand(0.18, 0.4), rand(0.45, 0.95));
    }
    fx.sparks(x, y, z + 0.3, calm ? 6 : 24, '#c9b4ff', 8);
  }

  step(dt: number, calm: boolean): void {
    this.time += dt;
    for (const w of this.walls) {
      if (!w.mesh.visible) continue;
      w.t += dt;
      const k = w.t / 0.36;
      if (k >= 1) {
        w.mesh.visible = false;
        continue;
      }
      const s = w.r * (1 - (1 - k) ** 2.6) * 1.05 + 0.2;
      w.mesh.scale.set(s, 0.75 * sin(min(1, k * 1.6 + 0.25) * PI * 0.62) * (1 - k * 0.6), s);
      (w.mesh.material as MeshBasicMaterial).opacity = (1 - k) ** 1.5 * 0.8;
    }
    for (const [slot, w] of this.wakes) {
      for (const p of w.past) p.t += dt;
      while (w.past.length && w.past.at(-1)!.t > 0.16) w.past.pop();
      if (!w.past.length) {
        this.root.remove(w.mesh);
        w.mesh.geometry.dispose();
        (w.mesh.material as MeshBasicMaterial).dispose();
        this.wakes.delete(slot);
        continue;
      }
      for (let i = 0; i < PAST; i++) {
        const p = w.past[min(i, w.past.length - 1)]!;
        const k = max(0, 1 - p.t / 0.16) * (1 - i / PAST);
        w.pos.setXYZ(i * 2, p.a.x, p.a.y, p.a.z);
        w.pos.setXYZ(i * 2 + 1, p.b.x, p.b.y, p.b.z);
        w.col.setXYZ(i * 2, 0.3 * k, 0.2 * k, 0.6 * k);
        w.col.setXYZ(i * 2 + 1, 0.95 * k, 0.8 * k, 1.25 * k);
      }
      w.pos.needsUpdate = w.col.needsUpdate = true;
    }
    // Some of it is still in the ground.
    for (let i = this.after.length - 1; i >= 0; i--) {
      const q = this.after[i]!;
      if ((q.t += dt) > 1.5) {
        this.after.splice(i, 1);
        continue;
      }
      if (calm || (q.due -= dt) > 0) continue;
      q.due = 0.05 + q.t * 0.16;
      const a = rand(0, 6.28);
      const d = rand(0.1, 0.75) * q.r;
      const p = new Vector3(q.x + cos(a) * d, q.z + 0.05, q.y + sin(a) * d);
      this.bolt(p, new Vector3(p.x + rand(-0.6, 0.6), q.z + rand(0.05, 0.5) * (1 - q.t / 1.5), p.z + rand(-0.6, 0.6)), 0.022, Math.random() < 0.7 ? VIOLET : PALE, 0.09);
    }
  }
  clear(): void {
    for (const w of this.walls) w.mesh.visible = false;
    for (const w of this.wakes.values()) this.root.remove(w.mesh);
    this.wakes.clear();
    this.after.length = 0;
  }
}
