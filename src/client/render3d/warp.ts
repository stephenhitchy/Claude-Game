import { Vector2, Vector4 } from 'three';
import type { Lens } from './view.ts';

/**
 * Air that has been pushed. It is done to the finished picture, in the pass that was already there, so it costs the same
 * whether nothing is happening or everything is: three rings going outward, and one line of hot air.
 */
export const WAVES = 3;
interface Wave {
  x: number;
  y: number;
  z: number;
  /** Tiles it gets to, and how hard it bends things. Less than nothing pulls inward. */
  r: number;
  k: number;
  t: number;
  life: number;
}
export class Warp {
  readonly waves = Array.from({ length: WAVES }, () => new Vector4());
  readonly haze = new Vector4();
  readonly near = new Vector2();
  /** Strength and width of the hot air, as a share of the height of the picture. */
  readonly heat = new Vector2();
  private readonly all: Wave[] = [];
  private line: { a: readonly [number, number, number]; b: readonly [number, number, number]; t: number; life: number; k: number } | null = null;

  push(x: number, y: number, z: number, r: number, k: number, life = 0.45): void {
    this.all.push({ x, y, z, r, k, t: 0, life });
    if (this.all.length > WAVES) this.all.sort((a, b) => Math.abs(b.k) * (1 - b.t / b.life) - Math.abs(a.k) * (1 - a.t / a.life)).length = WAVES;
  }
  /** Along here, for this long. */
  burn(a: readonly [number, number, number], b: readonly [number, number, number], k: number, life: number): void {
    this.line = { a, b, t: 0, life, k };
  }
  /** Where all that is in the picture, this frame. `on` is none of it, for anybody who has asked for less movement. */
  step(dt: number, lens: Lens, w: number, h: number, on: boolean): void {
    for (let i = this.all.length - 1; i >= 0; i--) if ((this.all[i]!.t += dt) >= this.all[i]!.life) this.all.splice(i, 1);
    const size = (x: number, y: number, z: number): number => {
      const e = lens.eye;
      if (!e) return lens.scale / h;
      const [c, s, cp, sp] = [Math.cos(e.yaw), Math.sin(e.yaw), Math.cos(e.pitch), Math.sin(e.pitch)];
      const deep = (x - e.x) * c * cp + (y - e.y) * s * cp - (z - e.z) * sp;
      return deep < 0.25 ? 0 : 1 / (2 * Math.tan(e.fov / 2) * deep);
    };
    this.waves.forEach((v, i) => {
      const q = on ? this.all[i] : undefined;
      const tall = q ? size(q.x, q.y, q.z) : 0;
      if (!q || !tall) return v.set(0, 0, 0, 0);
      const p = lens.project(q.x, q.y, q.z);
      const f = q.t / q.life;
      const out = q.k < 0 ? 1 - f * f : 1 - (1 - f) ** 2.4;
      return v.set(p.x / w, 1 - p.y / h, Math.min(1.6, out * q.r * tall), q.k * (q.k < 0 ? Math.sin(f * Math.PI) : (1 - f) ** 1.4));
    });
    this.heat.set(0, 0);
    const l = this.line;
    if (!l || (l.t += dt) >= l.life) this.line = null;
    else if (on) {
      const [p, q] = [lens.project(...l.a), lens.project(...l.b)];
      const wide = size(...l.a) || 0.2;
      this.haze.set(p.x / w, 1 - p.y / h, q.x / w, 1 - q.y / h);
      this.heat.set(l.k * (1 - l.t / l.life), Math.min(0.2, wide * 0.55));
    }
  }
  clear(): void {
    this.all.length = 0;
    this.line = null;
  }
}
