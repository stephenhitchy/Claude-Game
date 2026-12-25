import { type Object3D, Vector3 } from 'three';

/**
 * A skeleton you pose by adding to it. Each frame starts from rest; anything
 * may lean on any bone; `settle` blends toward the total. Bones a character
 * does not have are ignored, so one walk cycle serves a snowball and an
 * accountant.
 *
 * Loose bones (tufts, ties, coat tails, and every limb of an owl in flight)
 * hang from springs instead. That is the whole of our cosmetic physics for
 * now. Each bone in the model also carries a mass and a swing limit, so a real
 * ragdoll can take the same skeleton over later: see `release` and `reclaim`.
 */
interface Joint {
  bone: Object3D;
  rest: Vector3;
  want: Vector3;
  move: Vector3;
  now: Vector3;
  shift: Vector3;
  scale: number;
  size: number;
  mass: number;
  swing: number;
}
export interface Dangle {
  bone: string;
  stiff: number;
  damp: number;
  /** How hard acceleration throws it, forward and sideways. */
  pull: number;
  limit?: number;
}
interface Hanging extends Dangle {
  ax: number;
  az: number;
  vx: number;
  vz: number;
}

export class Rig {
  private readonly joints = new Map<string, Joint>();
  private readonly hanging: Hanging[];
  /** 0 posed, 1 every limb hanging loose. */
  loose = 0;
  /** Limbs that `Limp` moves, so the made-up flailing leaves them alone. */
  readonly weighted = new Set<string>();
  private flail = 0;
  private free = false;
  /** Bones that have left. They belong to whoever took them. */
  private readonly gone = new Set<Joint>();

  constructor(root: Object3D, dangles: readonly Dangle[] = []) {
    root.traverse((o) => {
      if (!(o as Object3D & { isBone?: boolean }).isBone) return;
      const { mass = 0, swing = 45 } = o.userData as { mass?: number; swing?: number };
      this.joints.set(o.name, { bone: o, rest: o.position.clone(), want: new Vector3(), move: new Vector3(), now: new Vector3(), shift: new Vector3(), scale: 1, size: 1, mass, swing });
    });
    this.hanging = dangles.filter((d) => this.joints.has(d.bone)).map((d) => ({ ...d, ax: 0, az: 0, vx: 0, vz: 0 }));
  }
  has(name: string): boolean {
    return this.joints.has(name);
  }
  get(name: string): Object3D | undefined {
    return this.joints.get(name)?.bone;
  }
  /** Stop moving one bone, because something else is about to. */
  drop(name: string): void {
    const j = this.joints.get(name);
    if (j) this.gone.add(j);
  }
  names(): string[] {
    return [...this.joints.keys()];
  }
  /** Add rotation, in radians: x nods, y turns, z tips sideways. */
  turn(name: string, x = 0, y = 0, z = 0): this {
    const j = this.joints.get(name);
    if (j) j.want.set(j.want.x + x, j.want.y + y, j.want.z + z);
    return this;
  }
  shift(name: string, x = 0, y = 0, z = 0): this {
    const j = this.joints.get(name);
    if (j) j.move.set(j.move.x + x, j.move.y + y, j.move.z + z);
    return this;
  }
  size(name: string, k: number): this {
    const j = this.joints.get(name);
    if (j) j.size *= k;
    return this;
  }
  /** Both sides at once: the right side mirrors turn and tip. */
  pair(name: string, x = 0, y = 0, z = 0): this {
    return this.turn(`${name}L`, x, y, z).turn(`${name}R`, x, -y, -z);
  }

  /** Drop whatever has been asked for since the last `settle`. */
  forget(): void {
    for (const j of this.joints.values()) {
      j.want.set(0, 0, 0);
      j.move.set(0, 0, 0);
      j.size = 1;
    }
  }

  /** Throw every loose thing about. Local acceleration: forward and to the left. */
  jolt(forward: number, left: number): void {
    for (const h of this.hanging) {
      h.vx -= forward * h.pull;
      h.vz += left * h.pull;
    }
  }

  settle(dt: number, snap = 14): void {
    if (this.free) return;
    this.flail += dt * (8 + this.loose * 10);
    for (const h of this.hanging) {
      const n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i++) {
        const d = dt / n;
        h.vx += (-h.ax * h.stiff - h.vx * h.damp) * d;
        h.vz += (-h.az * h.stiff - h.vz * h.damp) * d;
        h.ax += h.vx * d;
        h.az += h.vz * d;
      }
      const m = h.limit ?? 0.9;
      h.ax = Math.max(-m, Math.min(m, h.ax));
      h.az = Math.max(-m, Math.min(m, h.az));
      this.turn(h.bone, h.ax, 0, h.az);
    }
    const k = 1 - Math.exp(-dt * snap);
    let i = 0;
    for (const j of this.joints.values()) {
      i++;
      if (this.gone.has(j)) continue;
      if (this.loose > 0.01 && j.mass > 0 && j.mass < 3 && !this.weighted.has(j.bone.name)) {
        // Limbs with nothing left to do. Lighter ones flap faster and further.
        const reach = ((j.swing * Math.PI) / 180) * 0.75 * this.loose;
        j.want.x = j.want.x * (1 - this.loose) + Math.sin(this.flail * (1.3 - j.mass * 0.2) + i * 2.1) * reach;
        j.want.z = j.want.z * (1 - this.loose) + Math.cos(this.flail * (1.1 - j.mass * 0.15) + i * 1.3) * reach * 0.7;
      }
      j.now.lerp(j.want, k);
      j.shift.lerp(j.move, k);
      j.scale += (j.size - j.scale) * k;
      j.bone.rotation.set(j.now.x, j.now.y, j.now.z, 'YXZ');
      j.bone.position.copy(j.rest).add(j.shift);
      j.bone.scale.setScalar(Math.max(0.001, j.scale));
      j.want.set(0, 0, 0);
      j.move.set(0, 0, 0);
      j.size = 1;
    }
  }

  /**
   * Hand the bones to something else, such as a physics ragdoll. Returns what
   * it needs to know. Nothing here may ever feed back into the simulation.
   */
  release(): Array<{ name: string; bone: Object3D; parent: string | null; mass: number; swing: number }> {
    this.free = true;
    return [...this.joints].map(([name, j]) => ({ name, bone: j.bone, parent: j.bone.parent && this.joints.has(j.bone.parent.name) ? j.bone.parent.name : null, mass: j.mass, swing: j.swing }));
  }
  /** Take them back. The pose blends out of wherever the bones were left. */
  reclaim(): void {
    this.free = false;
    for (const j of this.joints.values()) {
      j.now.set(j.bone.rotation.x, j.bone.rotation.y, j.bone.rotation.z);
      j.shift.copy(j.bone.position).sub(j.rest);
    }
  }
}
