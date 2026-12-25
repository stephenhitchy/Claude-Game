import { type Group, Group as Pivot, type Mesh, Quaternion, Vector3 } from 'three';
import { DUCK_PHASE, PERCH } from '../../shared/sim/chaos/mascot.ts';
import type { ThingView } from '../net/things.ts';
import type { Fx } from './fx.ts';

/** The middle of its body, as modelled, above its base. */
const MIDDLE = 0.9;
/** The bits that stick out, from the middle: a duck is not a ball, and must not roll like one. */
const KNOBS: ReadonlyArray<readonly [x: number, y: number, z: number, r: number]> = [
  [0, 0, 0, 0.86], [0.42, 0, 0, 0.84], [-0.42, 0, 0, 0.84], [0, 0, 0.25, 0.82], [0, 0, -0.3, 0.78], [0, 1.12, 0.48, 0.68], [0, 0.8, -1.2, 0.1], [0, 0.98, 1.42, 0.12],
];

/**
 * The duck off the Lucky Duck. On its perch it sways. Off it, it rolls on
 * whatever part of itself is lowest: over its beak, onto its head, and thump,
 * onto its back again.
 */
export class BigDuck {
  /** Where it is and how squashed, then which way up. */
  private readonly hold = new Pivot();
  private readonly spin = new Pivot();
  private readonly turn = new Quaternion();
  private readonly axis = new Vector3();
  private readonly p = new Vector3();
  private lean = 0;
  private leanV = 0;
  private want = 0;
  private flat = 0;
  private flatV = 0;
  private time = 0;
  private loose = false;
  private was = { x: 0, y: 0 };

  constructor(mesh: Mesh, home: Group) {
    mesh.geometry.translate(-PERCH.x, -PERCH.z - MIDDLE, -PERCH.y);
    mesh.position.set(0, 0, 0);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.spin.add(mesh);
    this.hold.add(this.spin);
    home.add(this.hold);
    this.sit(0);
  }

  reset(): void {
    this.lean = this.leanV = this.want = this.flat = this.flatV = 0;
    this.loose = false;
    this.spin.quaternion.identity();
  }
  /** Something happened to it. The numbers are DUCK_PHASE. */
  stir(phase: number): void {
    if (phase === DUCK_PHASE.creak) this.leanV += 2.2;
    if (phase === DUCK_PHASE.lean) {
      this.want = 0.2;
      this.leanV += 3.6;
    }
    if (phase === DUCK_PHASE.land) this.flatV = 9;
  }

  private sit(sway: number): void {
    // Tipped about its feet, forwards, over the street.
    const a = this.lean + sway;
    this.spin.rotation.set(a, 0, sway * 0.6);
    this.hold.position.set(PERCH.x, PERCH.z + Math.cos(a) * MIDDLE, PERCH.y + Math.sin(a) * MIDDLE);
  }

  update(dt: number, t: ThingView | null, calm: boolean, fx: Fx): void {
    this.time += dt;
    this.flatV += (-this.flat * 210 - this.flatV * 11) * dt;
    this.flat += this.flatV * dt;
    const s = calm ? 0 : Math.max(-0.25, Math.min(0.42, this.flat));
    this.hold.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    if (!t) {
      if (this.loose) this.reset();
      this.leanV += ((this.want - this.lean) * 60 - this.leanV * 2.4) * dt;
      this.lean += this.leanV * dt;
      return this.sit(calm ? 0 : Math.sin(this.time * (this.want ? 3.1 : 0.9)) * (this.want ? 0.035 : 0.006));
    }
    if (!this.loose) {
      this.loose = true;
      this.was = { x: t.x, y: t.y };
    }
    // It turns by exactly as far as it went. No slipping, no matter who is watching.
    const [dx, dy] = [t.x - this.was.x, t.y - this.was.y];
    this.was = { x: t.x, y: t.y };
    const far = Math.hypot(dx, dy);
    const v = dt > 0 ? far / dt : 0;
    if (far > 1e-4 && far < 3) {
      this.axis.set(dy / far, 0, -dx / far);
      this.turn.setFromAxisAngle(this.axis, far / 1.05);
      this.spin.quaternion.premultiply(this.turn);
      if (!calm && t.z < 0.2 && v > 4 && Math.random() < dt * 40) fx.dust(t.x - (dx / far) * 0.9, t.y - (dy / far) * 0.9, 1);
    }
    let low = 0;
    for (const [x, y, z, r] of KNOBS) low = Math.max(low, r - this.p.set(x, y, z).applyQuaternion(this.spin.quaternion).y);
    this.hold.position.set(t.x, t.z + low * (1 - s), t.y);
  }
}
