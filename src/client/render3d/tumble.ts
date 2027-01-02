import { Quaternion, Vector3 } from 'three';

/**
 * Somebody who is no longer in charge of themselves: a stiff body with a weight, a spin and three round places it can land on.
 * It is thrown once, and after that nobody tells it what to do. It falls, hits things, slides and stops, and never quite the
 * same way twice.
 *
 * Scene directions: y is up. It is decoration, on one screen. The server has already taken their points.
 */
export interface Ground {
  /** Height of whatever is under here. */
  floor(x: number, z: number, y: number): number;
  /** Is there something in the way here? */
  solid(x: number, y: number, z: number): boolean;
}
export const NOWHERE: Ground = { floor: () => 0, solid: () => false };
export interface Knock {
  /** How fast it was going, and whether that was a wall. */
  speed: number;
  wall: boolean;
  x: number;
  y: number;
  z: number;
}

const { min, max, sqrt, abs, cos, sin, PI, ceil, exp } = Math;
const STEP = 1 / 120;
/** Eight ways of looking for a wall. */
const ROUND = Array.from({ length: 8 }, (_, i) => [cos((i / 8) * PI * 2), sin((i / 8) * PI * 2)] as const);
const EDGE = 60;

export class Tumble {
  /** The middle of them. */
  readonly at = new Vector3();
  readonly v = new Vector3();
  readonly q = new Quaternion();
  /** Radians a second, about an axis in the world. */
  readonly w = new Vector3();
  gravity = 24;
  bounce = 0.34;
  /** How much the floor holds on to them. */
  grip = 0.55;
  /** Less than one and the air is thicker for them, spinning. */
  drag = 0.25;
  /** Seconds on the ground and hardly moving. */
  rest = 0;
  /** Seconds since they last touched anything. */
  air = 0;
  /** Everything it has bumped into since anybody last asked, hardest first. */
  readonly knocks: Knock[] = [];
  /** Round places: along the body from the middle of them, and how round. */
  private readonly ends: Array<{ y: number; r: number }>;
  private readonly spin: number;
  private left = 0;
  private readonly arm = new Vector3();
  private readonly n = new Vector3();
  private readonly p = new Vector3();
  private readonly t = new Vector3();
  private readonly c = new Vector3();
  private readonly dq = new Quaternion();
  constructor(
    readonly tall: number,
    readonly thick: number,
    private readonly ground: Ground,
  ) {
    const r = min(thick, tall * 0.42);
    this.ends = [{ y: -tall / 2 + r, r }, { y: 0, r: r * 1.02 }, { y: tall / 2 - r * 0.85, r: r * 0.85 }];
    // How hard they are to turn, for something shaped like that.
    this.spin = max(0.03, (tall * tall + 3 * r * r) / 13);
  }
  /** Standing here, facing that way. */
  stand(x: number, y: number, z: number, yaw: number): void {
    this.q.setFromAxisAngle(this.n.set(0, 1, 0), yaw);
    this.at.set(x, y + this.tall / 2, z);
  }
  /** Feet here, whichever way up the rest of them is. */
  lift(x: number, y: number, z: number): void {
    this.at.set(0, this.tall / 2, 0).applyQuaternion(this.q);
    this.at.x += x;
    this.at.y += y;
    this.at.z += z;
  }
  /** Where the feet have got to, which is where a model is put down. */
  feet(out: Vector3): Vector3 {
    return out.set(0, -this.tall / 2, 0).applyQuaternion(this.q).add(this.at);
  }
  /** How far over they are: 1 is upright, 0 flat, -1 on their head. */
  get upright(): number {
    return this.n.set(0, 1, 0).applyQuaternion(this.q).y;
  }

  step(dt: number): void {
    this.left = min(0.1, this.left + dt);
    this.knocks.length = 0;
    const n = ceil(this.left / STEP - 1e-6);
    if (n < 1) return;
    const h = this.left / n;
    this.left = 0;
    for (let i = 0; i < n; i++) this.once(h);
    this.knocks.sort((a, b) => b.speed - a.speed);
  }
  private once(h: number): void {
    const { at, v, w, q } = this;
    v.y -= this.gravity * h;
    w.multiplyScalar(exp(-this.drag * h));
    at.addScaledVector(v, h);
    const turn = w.length();
    if (turn > 1e-5) q.premultiply(this.dq.setFromAxisAngle(this.n.copy(w).divideScalar(turn), turn * h)).normalize();
    let touching = false;
    for (const e of this.ends) {
      const c = this.c.set(0, e.y, 0).applyQuaternion(q).add(at);
      if (abs(c.x) > EDGE * 9 || abs(c.z) > EDGE * 9) continue;
      const floor = this.ground.floor(c.x, c.z, c.y);
      const deep = floor + e.r - c.y;
      if (deep > 0 && deep < e.r * 2.4) {
        touching = true;
        this.meet(this.n.set(0, 1, 0), this.p.set(c.x, c.y - e.r, c.z), false, h);
        at.y += deep * 0.9;
        c.y += deep * 0.9;
      }
      if (!this.ground.solid(c.x, c.y, c.z) && !ROUND.some(([a, b]) => this.ground.solid(c.x + a * e.r, c.y, c.z + b * e.r))) continue;
      let [nx, nz, hits] = [0, 0, 0];
      for (const [a, b] of ROUND) if (this.ground.solid(c.x + a * e.r, c.y, c.z + b * e.r)) {
        nx -= a;
        nz -= b;
        hits++;
      }
      const len = sqrt(nx * nx + nz * nz);
      if (len < 0.1) {
        // Inside something. Back the way they came.
        const s = sqrt(v.x * v.x + v.z * v.z) || 1;
        [nx, nz] = [-v.x / s, -v.z / s];
      } else [nx, nz] = [nx / len, nz / len];
      this.meet(this.n.set(nx, 0, nz), this.p.set(c.x - nx * e.r, c.y, c.z - nz * e.r), true, h);
      const out = e.r * min(0.5, 0.06 * hits);
      at.x += nx * out;
      at.z += nz * out;
    }
    this.air = touching ? 0 : this.air + h;
    if (touching) {
      // Coats do not roll for ever.
      w.multiplyScalar(exp(-2.4 * h));
      const slow = v.lengthSq() < 0.35 && w.lengthSq() < 2.2;
      this.rest = slow ? this.rest + h : 0;
      if (this.rest > 0.12) {
        w.multiplyScalar(exp(-14 * h));
        v.x *= exp(-9 * h);
        v.z *= exp(-9 * h);
      }
    } else this.rest = 0;
  }
  /** Something solid at `p`, facing `n`. */
  private meet(n: Vector3, p: Vector3, wall: boolean, h: number): void {
    const { v, w } = this;
    const r = this.arm.copy(p).sub(this.at);
    // How fast that part of them is going, spin and all.
    const u = this.t.crossVectors(w, r).add(v);
    const into = u.dot(n);
    if (into >= 0) return;
    const speed = -into;
    if (speed > 1.6) this.knocks.push({ speed, wall, x: p.x, y: p.y, z: p.z });
    const rn = new Vector3().crossVectors(r, n);
    // Slow things do not bounce, or they never stop.
    const e = speed < 1.3 ? 0 : wall ? max(0.3, this.bounce) : this.bounce;
    const j = ((1 + e) * speed) / (1 + rn.lengthSq() / this.spin);
    v.addScaledVector(n, j);
    w.addScaledVector(rn, j / this.spin);
    // And sideways: it holds on, up to a point.
    const slide = u.addScaledVector(n, -into);
    const s = slide.length();
    if (s < 1e-4) return;
    slide.divideScalar(s);
    const rt = rn.crossVectors(r, slide);
    const f = min(this.grip * max(j, this.gravity * h), s / (1 + rt.lengthSq() / this.spin));
    v.addScaledVector(slide, -f);
    w.addScaledVector(rt, -f / this.spin);
  }
  /** Shoved, somewhere on them, or all over. */
  shove(x: number, y: number, z: number): void {
    this.v.x += x;
    this.v.y += y;
    this.v.z += z;
    this.rest = 0;
  }
  turn(x: number, y: number, z: number): void {
    this.w.x += x;
    this.w.y += y;
    this.w.z += z;
    this.rest = 0;
  }
}
