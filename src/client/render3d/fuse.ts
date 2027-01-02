import { AdditiveBlending, Color, type Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { cues } from '../cues.ts';
import type { ThingView } from '../net/things.ts';
import type { Fx } from './fx.ts';
import { part, smooth } from './spring.ts';
import type { Warp } from './warp.ts';

const { cos, sin, min, max, hypot, PI } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** The last of it: everything goes in, and stops. Then it does not. */
const GASP = 0.24;
const WHITE = new Color();
const [FLIERS, STEPS] = [28, 3];

interface Lit {
  heart: Mesh;
  glow: Mesh;
  t: number;
  beat: number;
  /** The longest anybody has seen left on it. */
  full: number;
  x: number;
  y: number;
  z: number;
  gasped: boolean;
}
interface Flier {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  t: number;
  life: number;
  wide: number;
  color: string;
}
type Draw = (a: Vector3, b: Vector3, wide: number, color: string, life: number, k?: number) => void;

/** Comet Charge: a small star with a short temper. It gets whiter, and quicker, and for a moment it is not there at all. */
export class Fuse {
  private readonly all = new Map<number, Lit>();
  private readonly fliers: Flier[] = [];
  private time = 0;
  private readonly ball = new SphereGeometry(1, 14, 10);
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
    private readonly line: Draw,
  ) {}
  private readonly seen = new Set<number>();
  begin(dt: number): void {
    this.time += dt;
    this.seen.clear();
  }
  burn(t: ThingView, dt: number, calm: boolean): void {
    const { fx } = this;
    this.seen.add(t.id);
    let q = this.all.get(t.id);
    if (!q) {
      const make = (color: string, opacity: number) => {
        const m = new Mesh(this.ball, new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
        m.renderOrder = 6;
        this.root.add(m);
        return m;
      };
      this.all.set(t.id, (q = { heart: make('#fff0d0', 0.95), glow: make('#ff8a3a', 0.35), t: 0, beat: 0, full: t.fuse, x: t.x, y: t.y, z: t.z + 0.17, gasped: false }));
    }
    q.t += dt;
    q.full = max(q.full, t.fuse, 0.3);
    /** 0 when it is lit, 1 when it is time. */
    const k = 1 - min(1, t.fuse / q.full);
    q.beat += dt * (2.2 + 13 * k * k) * PI * 2;
    const pulse = 0.5 + 0.5 * cos(q.beat);
    const gasp = calm ? 0 : smooth(part(GASP - t.fuse, 0, GASP));
    const [x, y, z] = [t.x, t.y, t.z + 0.17];
    const size = (0.8 + 0.5 * k) * (0.78 + 0.32 * pulse) * (1 - 0.86 * gasp);
    q.heart.position.set(x, z, y);
    q.glow.position.set(x, z, y);
    q.heart.scale.setScalar(max(0.02, 0.15 * size + 0.05 * gasp));
    q.glow.scale.setScalar(max(0.02, 0.44 * size));
    // Amber, then gold, then no colour at all.
    (q.glow.material as MeshBasicMaterial).color.set('#ff6a1e').lerp(WHITE.set(k > 0.6 ? '#fff2d0' : '#ffb347'), k * k);
    (q.glow.material as MeshBasicMaterial).opacity = 0.25 + 0.3 * k + 0.15 * pulse;
    fx.flares.glow(`comet${t.id}`, x, y, z + 0.1, k > 0.6 ? '#ffd9a0' : '#ff9a3a', (0.5 + 1.1 * k) * (0.6 + 0.4 * pulse) * (1 - gasp), 4 + 3 * k);
    const v = hypot(t.vx, t.vy, (z - q.z) / max(dt, 1e-3));
    if (v > 4) {
      // What it leaves behind it: a hot line, a wide one, and sparks that cannot keep up.
      const [a, b] = [new Vector3(q.x, q.z, q.y), new Vector3(x, z, y)];
      this.line(a, b, 0.1, '#ff7a24', 0.3, 0.7);
      this.line(a, b, 0.045, '#fff0c8', 0.2, 1);
      if (!calm) for (let i = 0; i < 2; i++) fx.emit('spark', x + rand(-0.08, 0.08), y + rand(-0.08, 0.08), z + rand(-0.08, 0.08), { vx: t.vx * 0.25 + rand(-1, 1), vy: t.vy * 0.25 + rand(-1, 1), vz: rand(-0.4, 1.4), g: 6, drag: 1, life: rand(0.2, 0.5), size: rand(0.02, 0.05), color: '#ffe9b0', to: '#ff5a1e' });
    } else if (!calm) {
      // Stuck to something, spitting.
      for (let n = dt * (14 + 60 * k) * (1 - gasp); n > 0; n--) {
        if (n < 1 && Math.random() > n) break;
        const a = rand(0, 6.28);
        const s = rand(0.8, 2 + 2.4 * k);
        fx.emit('spark', x, y, z, { vx: cos(a) * s, vy: sin(a) * s, vz: rand(0.6, 2.6 + 2 * k), g: 9, bounce: 0.3, life: rand(0.18, 0.45), size: rand(0.018, 0.04), color: '#fff2cc', to: '#ff6a1e' });
      }
      if (t.fuse < GASP && t.fuse > 0.03) {
        if (!q.gasped) {
          this.warp.push(x, y, z, 2.6, -1.3, GASP);
          cues.say('comet-gasp', x, y, z);
        }
        q.gasped = true;
        for (let i = 0; i < 3; i++) {
          const [a, far, life] = [rand(0, 6.28), rand(0.7, 1.9), rand(0.1, 0.18)];
          const up = rand(-0.1, 1.1);
          fx.emit('spark', x + cos(a) * far, y + sin(a) * far, z + up, { vx: (-cos(a) * far) / life, vy: (-sin(a) * far) / life, vz: -up / life, g: 0, drag: 0, life, size: rand(0.03, 0.06), grow: -0.5, color: '#fff6da', to: '#ffb04a' });
        }
      }
    }
    Object.assign(q, { x, y, z });
  }
  /** That was it. The stage has already blown up; this is what makes it this one. */
  burst(x: number, y: number, z: number, r: number, calm: boolean): void {
    const { fx } = this;
    const at = new Vector3(x, z + 0.3, y);
    // A star, for two frames.
    if (!calm) for (let i = 0; i < 9; i++) {
      const [a, up] = [(i / 9) * PI * 2 + rand(-0.2, 0.2), rand(-0.05, 0.9)];
      const far = r * rand(1.1, 2);
      this.line(at, new Vector3(x + cos(a) * far, z + 0.3 + up * far * 0.7, y + sin(a) * far), i % 2 ? 0.05 : 0.09, i % 2 ? '#ffb04a' : '#fff6e0', rand(0.09, 0.16));
    }
    fx.ring(x, y, r * 1.35, '#fff0c8', 0.22, z + 0.5);
    // Bits of it that are still burning, and four pieces of claw.
    this.fling(x, y, z + 0.3, calm ? 3 : 9, 5, 11, '#ffb04a');
    if (calm) return;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + rand(-0.4, 0.4);
      const v = rand(3.5, 7);
      fx.emit('chunk', x, y, z + 0.3, { vx: cos(a) * v, vy: sin(a) * v, vz: rand(4, 8), g: 17, bounce: 0.42, life: rand(2.4, 4), size: rand(0.3, 0.5), wx: rand(-18, 18), wz: rand(-18, 18), color: i % 2 ? '#c9d2ee' : '#4c5270' });
    }
    for (let i = 0; i < 5; i++) fx.column(x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + 0.2 + i * 0.15, r * 0.24);
  }
  /** Something alight, thrown out of something. It draws its own line and leaves a mark where it comes down. */
  fling(x: number, y: number, z: number, n: number, slow: number, fast: number, color: string): void {
    for (let i = 0; i < n; i++) {
      if (this.fliers.length >= FLIERS) this.fliers.shift();
      const a = rand(0, 6.28);
      const v = rand(slow, fast);
      this.fliers.push({ x, y, z, vx: cos(a) * v, vy: sin(a) * v, vz: rand(3, 8.5), t: 0, life: rand(0.7, 1.5), wide: rand(0.02, 0.045), color });
    }
  }
  end(dt: number, calm: boolean, floorAt?: (x: number, y: number, z: number) => number): void {
    for (const [id, q] of this.all) if (!this.seen.has(id)) {
      this.root.remove(q.heart, q.glow);
      (q.heart.material as MeshBasicMaterial).dispose();
      (q.glow.material as MeshBasicMaterial).dispose();
      this.all.delete(id);
    }
    const [a, b] = [new Vector3(), new Vector3()];
    for (let i = this.fliers.length - 1; i >= 0; i--) {
      const f = this.fliers[i]!;
      a.set(f.x, f.z, f.y);
      const h = dt / STEPS;
      for (let s = 0; s < STEPS; s++) {
        f.vz -= 15 * h;
        f.x += f.vx * h;
        f.y += f.vy * h;
        f.z += f.vz * h;
      }
      b.set(f.x, f.z, f.y);
      if (dt > 0) this.line(a, b, f.wide, f.color, 0.22, 0.9);
      const floor = floorAt?.(f.x, f.y, f.z + 0.5) ?? 0;
      const down = f.z < floor + 0.04 && f.vz < 0;
      if (down && floor > -0.5) {
        this.fx.low = floor;
        this.fx.scars.add('burn', f.x, f.y, floor, rand(0.09, 0.17), { dark: 0.6, hot: '#ff6a1c', cool: 1.2, keep: 0.4 });
        this.fx.low = 0;
        if (!calm) this.fx.sparks(f.x, f.y, floor + 0.05, 4, '#ffb04a', 2.4);
      }
      if (down || (f.t += dt) > f.life) this.fliers.splice(i, 1);
    }
  }
  get flying(): number {
    return this.fliers.length;
  }
  clear(): void {
    this.seen.clear();
    this.end(0, true);
    this.fliers.length = 0;
  }
}
