import { AdditiveBlending, BoxGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, TorusGeometry, Vector3 } from 'three';
import { cues } from '../cues.ts';
import type { ThingView } from '../net/things.ts';
import type { OwlView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import type { ToyMaterial } from './toy.ts';

const { cos, sin, PI, min, max, hypot, sqrt } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const AHEAD = new Vector3(0, 0, 1);
/** Hornets in a swarm, and swarms anybody will ever draw at once. */
export const [EACH, MOST] = [30, 5];

/** A third of a ring, and a bit less. */
const HOOK = new TorusGeometry(1, 0.035, 5, 14, PI * 0.42);

interface Cloud {
  /** Where each of them is and how it is going: x, y, z and then the same again as speed. */
  p: Float32Array;
  v: Float32Array;
  t: number;
  /** Who they have noticed, and for how long. */
  foe: number;
  on: number;
  rage: number;
  mark: Group;
}

/**
 * The Hornet Nest. The server knows where the swarm is. Which hornet is where is nobody's business but ours, so each of them
 * flies itself: it wants to be somewhere near the middle, cannot turn as fast as it would like, and has the light on.
 */
export class Hornets {
  private readonly clouds = new Map<number, Cloud>();
  private readonly bodies: InstancedMesh;
  private readonly tails: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly s = new Vector3();
  private time = 0;
  private n = 0;
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    bee: ConstructorParameters<typeof InstancedMesh>[0] | undefined,
    toy: ToyMaterial,
  ) {
    this.bodies = new InstancedMesh(bee ?? new BoxGeometry(0.06, 0.06, 0.1), toy, EACH * MOST);
    this.bodies.castShadow = true;
    // Where it was just now. One long, with its front at the hornet.
    this.tails = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0, -0.5), new MeshBasicMaterial({ color: '#ff9d2e', transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, fog: false }), EACH * MOST);
    this.tails.renderOrder = 6;
    for (const i of [this.bodies, this.tails]) {
      i.instanceMatrix.setUsage(DynamicDrawUsage);
      i.frustumCulled = false;
      i.count = 0;
      root.add(i);
    }
  }
  private cloud(t: ThingView): Cloud | null {
    let c = this.clouds.get(t.id);
    if (c) return c;
    if (this.clouds.size >= MOST) return null;
    const [p, v] = [new Float32Array(EACH * 3), new Float32Array(EACH * 3)];
    for (let i = 0; i < EACH; i++) {
      p.set([t.x, t.y, t.z], i * 3);
      const a = (i / EACH) * PI * 2 * 5;
      const s = rand(3, 8);
      // Out of the hole in every direction, and then they look round.
      v.set([cos(a) * s, sin(a) * s, rand(0.5, 5)], i * 3);
    }
    const mark = new Group();
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(HOOK, new MeshBasicMaterial({ color: '#ffb02e', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
      m.rotation.set(PI / 2, 0, (i / 3) * PI * 2);
      m.renderOrder = 5;
      mark.add(m);
    }
    mark.visible = false;
    this.root.add(mark);
    this.clouds.set(t.id, (c = { p, v, t: 0, foe: -1, on: 0, rage: 0, mark }));
    return c;
  }
  /** The nest is open. */
  burst(x: number, y: number, z: number, calm: boolean): void {
    const { fx } = this;
    fx.ring(x, y, 1.4, '#ffb02e', 0.3, z);
    fx.flares.flash(x, y, z + 0.3, '#ff9d2e', 0.9, 6, 0.3);
    const n = calm ? 4 : 18;
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28);
      const v = rand(1.5, 5);
      fx.emit(i % 3 ? 'paper' : 'chunk', x, y, z, { vx: cos(a) * v, vy: sin(a) * v, vz: rand(1, 4.5), g: i % 3 ? 5 : 15, drag: i % 3 ? 1.6 : 0, bounce: 0.2, life: rand(0.8, 1.8), size: i % 3 ? rand(0.4, 0.9) : rand(0.2, 0.45), color: ['#8d8198', '#5a4d68', '#ffb02e'][i % 3]! });
    }
  }
  /** One of them got somebody. */
  sting(x: number, y: number, z: number, id: number | null): void {
    this.fx.sparks(x, y, z + 0.8, 4, '#ffc14a', 2.6);
    for (const [k, c] of this.clouds) if (id === null || k === id) c.rage = 0.35;
  }

  step(dt: number, things: readonly ThingView[], owls: readonly OwlView[], calm: boolean): void {
    this.time += dt;
    this.n = 0;
    const seen = new Set<number>();
    for (const t of things) {
      if (t.kind !== 'bees') continue;
      const c = this.cloud(t);
      if (!c) continue;
      seen.add(t.id);
      c.t += dt;
      c.rage = max(0, c.rage - dt);
      const foe = this.notice(c, t, owls, dt);
      this.fly(c, t, foe, dt, calm);
      if (!calm && Math.random() < dt * 5) this.fx.flares.glow(`bees${t.id}`, t.x, t.y, t.z, '#ff9d2e', 0.2, 3);
    }
    for (const [id, c] of this.clouds) if (!seen.has(id)) this.drop(id, c);
    this.bodies.count = this.tails.count = this.n;
    this.bodies.instanceMatrix.needsUpdate = this.tails.instanceMatrix.needsUpdate = true;
  }
  /** Who they are after is whoever they are flying at. Three hooks close round them, and stay closed. */
  private notice(c: Cloud, t: ThingView, owls: readonly OwlView[], dt: number): OwlView | null {
    const v = hypot(t.vx, t.vy);
    let [best, near]: [OwlView | null, number] = [null, 0.6];
    for (const o of owls) {
      if (o.dead > 0 || o.unseen) continue;
      const [dx, dy] = [o.x - t.x, o.y - t.y];
      const d = hypot(dx, dy);
      const toward = d < 0.9 ? 1 : v > 1.5 ? (dx * t.vx + dy * t.vy) / (d * v) : 0;
      if (toward > 0.8 && toward - d * 0.02 > near && d < 11) [best, near] = [o, toward - d * 0.02];
    }
    if (best && best.slot !== c.foe) {
      c.foe = best.slot;
      cues.say('hornets-notice', best.x, best.y, best.z);
      c.on = 0;
    } else if (!best) c.on = max(0, c.on - dt * 3);
    if (best) c.on = min(1, c.on + dt * 2.6);
    c.mark.visible = !!best && c.on > 0.02;
    if (best) {
      const k = 1 - (1 - c.on) ** 3;
      const r = 1.9 - 1.25 * k + 0.05 * sin(this.time * 12);
      c.mark.position.set(best.x, best.z + 0.75, best.y);
      c.mark.scale.setScalar(r);
      c.mark.rotation.y = this.time * 2.4 - 3 * (1 - k);
      for (const m of c.mark.children) ((m as Mesh).material as MeshBasicMaterial).opacity = 0.25 + 0.5 * k;
    }
    return best;
  }
  private fly(c: Cloud, t: ThingView, foe: OwlView | null, dt: number, calm: boolean): void {
    const n = max(1, Math.ceil(dt / 0.02));
    const h = dt / n;
    const close = foe ? hypot(foe.x - t.x, foe.y - t.y) : 9;
    /** Once they are there, they go round whoever it is and not round each other. */
    const [mx, my, mz] = foe && close < 1.3 ? [foe.x, foe.y, foe.z + 0.8] : [t.x, t.y, t.z + 0.1];
    for (let s = 0; s < n; s++) for (let i = 0; i < EACH; i++) {
      const j = i * 3;
      // A few of them fly ahead, most keep up, and one or two have gone the wrong way.
      const lead = i % 7 === 0 ? 0.16 : i % 11 === 3 ? -0.2 : 0;
      const w = this.time * (2.6 + (i % 5) * 0.8) * (i % 2 ? 1 : -1) + i * 2.4;
      const r = 0.2 + 0.5 * (((i * 7) % EACH) / EACH) * (c.rage > 0 ? 0.6 : 1);
      const gx = mx + t.vx * lead + cos(w) * r;
      const gy = my + t.vy * lead + sin(w) * r;
      const gz = mz + sin(w * 1.3 + i) * 0.42;
      const [dx, dy, dz] = [gx - c.p[j]!, gy - c.p[j + 1]!, gz - c.p[j + 2]!];
      const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
      const top = 5 + min(9, d * 5) + (c.rage > 0 ? 3 : 0);
      // As much of a turn as something that size has in it. That is what bends the path.
      const k = 1 - Math.exp(-h * (5.5 + (i % 4) * 1.6));
      c.v[j] = c.v[j]! + ((dx / d) * top - c.v[j]!) * k;
      c.v[j + 1] = c.v[j + 1]! + ((dy / d) * top - c.v[j + 1]!) * k;
      c.v[j + 2] = c.v[j + 2]! + ((dz / d) * top - c.v[j + 2]!) * k;
      for (let q = 0; q < 3; q++) c.p[j + q] = c.p[j + q]! + c.v[j + q]! * h;
      if (d > 7) c.p.set([gx, gy, gz], j);
      c.p[j + 2] = max(0.08, c.p[j + 2]!);
    }
    for (let i = 0; i < EACH && this.n < EACH * MOST; i++) {
      const j = i * 3;
      this.a.set(c.p[j]!, c.p[j + 2]!, c.p[j + 1]!);
      this.b.set(c.v[j]!, c.v[j + 2]!, c.v[j + 1]!);
      const v = this.b.length();
      this.q.setFromUnitVectors(AHEAD, v > 0.1 ? this.b.divideScalar(v) : AHEAD);
      this.bodies.setMatrixAt(this.n, this.m.compose(this.a, this.q, this.s.setScalar(2.1)));
      const long = calm ? 0.001 : min(0.7, v * 0.055);
      this.tails.setMatrixAt(this.n++, this.m.compose(this.a, this.q, this.s.set(0.018, 0.018, max(0.001, long))));
    }
  }
  private drop(id: number, c: Cloud): void {
    // The end of the day. They go home.
    for (let i = 0; i < EACH; i += 3) this.fx.emit('spark', c.p[i * 3]!, c.p[i * 3 + 1]!, c.p[i * 3 + 2]!, { vx: c.v[i * 3]! * 0.4, vy: c.v[i * 3 + 1]! * 0.4, vz: rand(1, 3), g: 0, drag: 1, life: rand(0.3, 0.7), size: 0.03, color: '#ffc14a', to: '#5a3010' });
    this.root.remove(c.mark);
    for (const m of c.mark.children) ((m as Mesh).material as MeshBasicMaterial).dispose();
    this.clouds.delete(id);
  }
  clear(): void {
    for (const [id, c] of this.clouds) {
      this.root.remove(c.mark);
      this.clouds.delete(id);
    }
    this.bodies.count = this.tails.count = 0;
  }
  /** Every hornet there is, for a test that wants to know they have not left the planet. */
  get flying(): Array<{ x: number; y: number; z: number }> {
    return [...this.clouds.values()].flatMap((c) => Array.from({ length: EACH }, (_, i) => ({ x: c.p[i * 3]!, y: c.p[i * 3 + 1]!, z: c.p[i * 3 + 2]! })));
  }
}
