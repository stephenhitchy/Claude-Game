import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, type Group, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { FEEL } from './feel.ts';
import type { Fx } from './fx.ts';
import type { Warp } from './warp.ts';

const { cos, sin, PI, min, max } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const AHEAD = new Vector3(0, 0, 1);

/** Gas on fire, leaving in a hurry: one long tongue forward, and shorter ones round the sides. White at the root. */
function tongues(): BufferGeometry {
  const [pos, col]: [number[], number[]] = [[], []];
  const spike = (dir: Vector3, side: Vector3, long: number, wide: number) => {
    const root = dir.clone().multiplyScalar(-0.04);
    const waist = dir.clone().multiplyScalar(long * 0.28);
    const tip = dir.clone().multiplyScalar(long);
    for (const s of [-1, 1]) {
      const out = waist.clone().addScaledVector(side, wide * s);
      for (const [v, k] of [[root, 1], [waist, 1], [out, 0.12], [waist, 1], [tip, 0], [out, 0.12]] as const) {
        pos.push(v.x, v.y, v.z);
        col.push(k, k * k * 0.9 + 0.1 * k, k ** 3);
      }
    }
  };
  for (let i = 0; i < 3; i++) spike(AHEAD, new Vector3(cos((i * PI) / 3), sin((i * PI) / 3), 0), 1, 0.13);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const d = new Vector3(cos(a) * 0.72, sin(a) * 0.72, 0.6).normalize();
    spike(d, new Vector3(-sin(a), cos(a), 0), i % 2 ? 0.5 : 0.36, 0.09);
    spike(d, new Vector3().crossVectors(d, new Vector3(-sin(a), cos(a), 0)), i % 2 ? 0.5 : 0.36, 0.07);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g;
}
const TINT: Partial<Record<WeaponId, string>> = { magnum: '#ffb35c', sniper: '#a8e2ff', aurum: '#ffd45c', lance: '#ffc46a', graviton: '#8fe8ff', piston: '#ffa45c' };

/** The end of a barrel: what comes out of it at once, and what goes on coming out of it afterwards. */
export class Muzzles {
  private readonly all: Array<{ flame: Mesh; core: Mesh; t: number; life: number; size: number }> = [];
  private next = 0;
  /** Whose barrel is still smoking, and how much. */
  private readonly smoking = new Map<number, { id: WeaponId; t: number; heat: number; due: number }>();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  constructor(
    root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
  ) {
    const geo = tongues();
    const ball = new SphereGeometry(1, 10, 8);
    for (let i = 0; i < 6; i++) {
      const mat = (vertex: boolean) => new MeshBasicMaterial({ color: '#ffffff', vertexColors: vertex, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide });
      const [flame, core] = [new Mesh(geo, mat(true)), new Mesh(ball, mat(false))];
      flame.renderOrder = core.renderOrder = 7;
      flame.visible = core.visible = false;
      root.add(flame, core);
      this.all.push({ flame, core, t: 9, life: 0.06, size: 1 });
    }
  }
  /** `dir` is the way it went. `mine` gets the whole of it. */
  fire(slot: number, id: WeaponId, at: Vector3, dir: Vector3, mine: boolean, calm: boolean): void {
    const f = FEEL[id];
    const { fx } = this;
    const color = TINT[id] ?? '#ffd08a';
    const vary = rand(0.82, 1.22);
    const gentle = fx.flares.gentle;
    if (f.flash) {
      const q = this.all[this.next++ % this.all.length]!;
      Object.assign(q, { t: 0, life: 0.055 + f.flash * 0.04, size: f.flash * vary * (0.55 + 0.45 * gentle) });
      q.flame.position.copy(at);
      q.core.position.copy(at).addScaledVector(dir, f.flash * 0.1);
      q.flame.quaternion.copy(this.q.setFromUnitVectors(AHEAD, dir)).multiply(this.q2.setFromAxisAngle(AHEAD, rand(0, 6.28)));
      (q.flame.material as MeshBasicMaterial).color.set(color).multiplyScalar(2.4 * gentle);
      (q.core.material as MeshBasicMaterial).color.set('#fff4da').multiplyScalar(1.6 * gentle);
      q.flame.visible = q.core.visible = true;
    }
    if (f.light.power) fx.flares.flash(at.x + dir.x * 0.5, at.z + dir.z * 0.5, at.y + 0.1, f.light.color, f.light.power * vary, f.light.reach, f.light.life);
    if (f.wave && mine) this.warp.push(at.x, at.z, at.y, 1.3 + f.wave * 2.2, f.wave * 0.8, 0.24 + f.wave * 0.2);
    // Powder that did not finish burning.
    if (!calm && f.flash > 0.3) for (let i = 0; i < 4 + f.flash * 9; i++) {
      const s = rand(5, 13);
      fx.emit('spark', at.x, at.z, at.y, { vx: dir.x * s + rand(-1.6, 1.6), vy: dir.z * s + rand(-1.6, 1.6), vz: rand(-0.6, 1.8), g: 9, drag: 5, life: rand(0.08, 0.24), size: rand(0.02, 0.05), color: '#fff0c8', to: color });
    }
    // Rolled out ahead of it, and round the sides.
    if (!calm && f.smoke > 0.4) for (let i = 0; i < 3 + f.smoke * 4; i++) {
      const s = rand(1.5, 5) * f.smoke;
      fx.puffAt(at.x + dir.x * 0.1, at.z + dir.z * 0.1, at.y, dir.x * s + rand(-0.7, 0.7), dir.z * s + rand(-0.7, 0.7), rand(0, 0.6), rand(0.1, 0.2) * (0.7 + f.smoke * 0.4), rand(0.35, 0.8));
    }
    if (f.smoke) {
      const was = this.smoking.get(slot);
      this.smoking.set(slot, { id, t: 0, heat: min(1, (was?.id === id ? was.heat : 0) + (f.smoke > 0.4 ? 0.7 : 0.12)), due: 0 });
    }
  }
  /** Brass, over the shoulder. */
  casing(at: Vector3, dir: Vector3, size: number, color = '#ffcf5a'): void {
    // Back along the barrel to where it comes out, and away to the right.
    const [rx, rz] = [-dir.z, dir.x];
    this.fx.emit('chunk', at.x - dir.x * 0.62 + rx * 0.08, at.z - dir.z * 0.62 + rz * 0.08, at.y + 0.02, { vx: rx * rand(1.6, 2.8) - dir.x * rand(0.2, 1), vy: rz * rand(1.6, 2.8) - dir.z * rand(0.2, 1), vz: rand(2.4, 3.8), g: 15, bounce: 0.46, life: rand(1.4, 2.6), size, wx: rand(-22, 22), wz: rand(-22, 22), color });
  }
  step(dt: number, muzzle: (slot: number) => Vector3 | null, calm: boolean): void {
    for (const q of this.all) {
      if (!q.flame.visible) continue;
      q.t += dt;
      const k = q.t / q.life;
      if (k >= 1) {
        q.flame.visible = q.core.visible = false;
        continue;
      }
      // All of it at once, and then it lets go of the barrel.
      const s = q.size * (k < 0.35 ? 0.8 + k : 1.15 - (k - 0.35) * 0.8);
      q.flame.scale.set(s * (1 - k * 0.4), s * (1 - k * 0.4), s * 1.5);
      q.core.scale.setScalar(max(0.001, q.size * 0.4 * (1 - k * k)));
      (q.flame.material as MeshBasicMaterial).opacity = 1 - k ** 3;
    }
    for (const [slot, s] of this.smoking) {
      s.t += dt;
      const long = 0.35 + s.heat * 1.1;
      const at = muzzle(slot);
      if (s.t > long || !at) {
        this.smoking.delete(slot);
        continue;
      }
      if (calm || (s.due -= dt) > 0 || s.t < 0.05) continue;
      // A thread of it, thinner and thinner, from wherever the barrel is now.
      s.due = 0.024;
      const k = 1 - s.t / long;
      this.fx.wisp(at.x, at.z, at.y + 0.02, 0.014 + 0.026 * s.heat * k, 0.34 + 0.36 * k);
    }
  }
  clear(): void {
    this.smoking.clear();
    for (const q of this.all) q.flame.visible = q.core.visible = false;
  }
}
