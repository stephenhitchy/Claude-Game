import { type Object3D, Quaternion, Vector3 } from 'three';
import type { Rig } from './rig.ts';

/**
 * Limbs with weight. Each wing and leg is a short chain of points living in
 * the world, not on the body: throw the body and the limbs find out late,
 * whip past, stretch a little and slap the ground.
 *
 * `amount` runs from 0 (the animation has full control and this only adds a
 * trace of follow-through) to 1 (nobody is driving). It is decoration. It
 * reads where the owl is and never has an opinion about it.
 */
interface Link {
  bone: Object3D;
  /** To the next joint, in the bone's own rest frame. */
  out: Vector3;
  long: number;
  p: Vector3;
  was: Vector3;
}
interface Chain {
  links: Link[];
  /** Heavier limbs follow more slowly. */
  drag: number;
}
/** Bones in order from the body outward, and where the last one ends. */
const LIMBS: ReadonlyArray<{ names: readonly string[]; tip: readonly [number, number, number]; drag: number }> = [
  { names: ['wingL', 'wingL2'], tip: [0.02, -0.3, 0.02], drag: 1.1 },
  { names: ['wingR', 'wingR2'], tip: [-0.02, -0.3, 0.02], drag: 1.1 },
  { names: ['legL', 'shinL', 'footL'], tip: [0, -0.05, 0.13], drag: 0.8 },
  { names: ['legR', 'shinR', 'footR'], tip: [0, -0.05, 0.13], drag: 0.8 },
];
const STEP = 1 / 100;
const GRAVITY = 26;
/** How much longer than life a limb may get when it is really moving. */
const STRETCH = 1.55;

export class Limp {
  private readonly chains: Chain[] = [];
  private left = 0;
  private fresh = true;
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly d = new Vector3();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();

  constructor(rig: Rig) {
    for (const l of LIMBS) {
      const bones = l.names.map((n) => rig.get(n)).filter((b): b is Object3D => !!b);
      if (!bones.length) continue;
      const links = bones.map((bone, i): Link => {
        const next = bones[i + 1];
        const out = next ? next.position.clone() : new Vector3(...l.tip);
        return { bone, out, long: Math.max(0.02, out.length()), p: new Vector3(), was: new Vector3() };
      });
      this.chains.push({ links, drag: l.drag });
    }
  }
  /** The wings have hold of something, and are not to be given ideas. */
  held = false;
  /** Start again from wherever the animation has them. */
  reset(): void {
    this.fresh = true;
  }

  /** Call once a frame, after the body and the pose are in place. */
  step(dt: number, amount: number, floor = 0.03): void {
    if (amount < 0.02 && this.fresh) return;
    this.left = Math.min(0.06, this.left + dt);
    const n = Math.floor(this.left / STEP);
    this.left -= n * STEP;
    for (const [c, { links, drag }] of this.chains.entries()) {
      const trace = this.held && c < 2 ? 0 : 0.12;
      const root = links[0]!.bone;
      root.parent!.updateWorldMatrix(true, false);
      const grow = root.parent!.getWorldScale(this.d).y;
      if (grow < 0.02) continue;
      // Where the animation wants every joint this frame.
      const want: Vector3[] = [];
      for (const l of links) {
        l.bone.updateWorldMatrix(false, false);
        want.push(this.a.copy(l.out).applyMatrix4(l.bone.matrixWorld).clone());
      }
      const anchor = new Vector3().setFromMatrixPosition(root.matrixWorld);
      if (this.fresh || links[0]!.p.distanceToSquared(anchor) > 9) {
        links.forEach((l, i) => {
          l.p.copy(want[i]!);
          l.was.copy(want[i]!);
        });
      }
      const hold = (1 - amount) ** 2 * 0.55 + (1 - amount) * 0.02;
      for (let s = 0; s < n; s++) {
        links.forEach((l, i) => {
          this.a.copy(l.p);
          l.p.addScaledVector(this.b.copy(l.p).sub(l.was), 1 - 0.012 * drag * (i + 1));
          l.p.y -= GRAVITY * amount * STEP * STEP;
          l.was.copy(this.a);
          l.p.lerp(want[i]!, hold);
          if (l.p.y < floor) {
            l.p.y = floor;
            // The ground has opinions about sliding.
            l.was.x += (l.p.x - l.was.x) * 0.4;
            l.was.z += (l.p.z - l.was.z) * 0.4;
          }
        });
        for (let pass = 0; pass < 2; pass++) {
          let from = anchor;
          for (const l of links) {
            this.b.copy(l.p).sub(from);
            const len = this.b.length() || 1e-4;
            const rest = l.long * grow;
            const to = Math.max(rest * 0.8, Math.min(rest * (1 + (STRETCH - 1) * amount), len));
            l.p.copy(from).addScaledVector(this.b, to / len);
            from = l.p;
          }
        }
      }
      // Point each bone at its joint, from the body outward.
      let from = anchor;
      for (const l of links) {
        const parent = l.bone.parent!;
        parent.updateWorldMatrix(false, false);
        parent.getWorldQuaternion(this.q).invert();
        const len = this.d.copy(l.p).sub(from).length();
        this.d.divideScalar(len || 1).applyQuaternion(this.q);
        this.q2.setFromUnitVectors(this.b.copy(l.out).normalize(), this.d);
        l.bone.quaternion.slerp(this.q2, Math.min(1, trace + amount * 1.1));
        l.bone.scale.y = 1 + (Math.max(0.85, Math.min(STRETCH, len / (l.long * grow))) - 1) * amount;
        l.bone.updateWorldMatrix(false, false);
        from = l.p;
      }
    }
    this.fresh = false;
  }
}
