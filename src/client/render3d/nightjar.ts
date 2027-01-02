import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { cues } from '../cues.ts';
import type { ThingView } from '../net/things.ts';
import type { Fx } from './fx.ts';
import type { Fuse } from './fuse.ts';
import type { Library } from './library.ts';
import { Spring, wander } from './spring.ts';
import type { ToyMaterial } from './toy.ts';
import type { Warp } from './warp.ts';

const { cos, sin, hypot, min, max, atan2, PI } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new Vector3(0, 1, 0);
/** How high up it is, and how long a round takes to come down from there. */
const [HIGH, FALL] = [7.5, 0.07];
/** Every one of these is the big one. */
const HEAVY = 5;

const BLUR = new RingGeometry(0.3, 1.5, 40, 1, 0, PI * 1.6).rotateX(-PI / 2);
const BEAM = new ConeGeometry(LEGENDS.gunship.r * 1.05, HIGH, 26, 1, true).translate(0, HIGH / 2, 0);
const POOL = new RingGeometry(LEGENDS.gunship.r * 0.93, LEGENDS.gunship.r * 1.05, 40).rotateX(-PI / 2);

interface Ship {
  root: Group;
  rotor: Mesh;
  blur: Mesh;
  beam: Mesh;
  pool: Mesh;
  x: number; y: number;
  vx: number; vy: number;
  seen: number;
  shots: number;
  kick: Spring;
}
interface Round {
  t: number;
  x: number; y: number; z: number;
  from: Vector3;
  heavy: boolean;
  near: number;
}
type Draw = (a: Vector3, b: Vector3, wide: number, color: string, life: number, k?: number) => void;

/** The Nightjar: something very large, a long way up, that has been given an address. */
export class Nightjar {
  private readonly ships = new Map<number, Ship>();
  private readonly falling: Round[] = [];
  private time = 0;
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  constructor(
    private readonly root: Group,
    private readonly lib: Library,
    private readonly fx: Fx,
    private readonly toy: ToyMaterial,
    private readonly warp: Warp,
    private readonly fuse: Fuse,
    private readonly line: Draw,
  ) {}
  /** One of them has been let go. It lands in a moment, not now: something that far up is not a torch. */
  shot(slot: number, to: Vector3, mine: boolean): void {
    const c = [...this.ships.values()].find((s) => s.root.userData.slot === slot);
    const n = c ? c.shots++ : Math.floor(rand(0, 9));
    const heavy = n % HEAVY === HEAVY - 1;
    // One wing, and then the other.
    const side = n % 2 ? 1 : -1;
    const from = new Vector3(to.x + side * 0.9, to.y + HIGH, to.z);
    if (c) {
      from.set(side * 0.62, -0.26, 0.4).multiplyScalar(1.25);
      from.applyQuaternion(c.root.quaternion).add(c.root.position);
      c.kick.kick(heavy ? 0.09 : 0.03);
    }
    if (this.falling.length > 14) this.falling.shift();
    this.falling.push({ t: 0, x: to.x, y: to.z, z: to.y, from, heavy, near: mine ? 1 : 0.3 });
    this.fx.flares.flash(from.x, from.z, from.y, '#ffc46a', heavy ? 1.1 : 0.55, 6, 0.06);
  }
  private land(r: Round, calm: boolean): void {
    const { fx } = this;
    const { x, y, z, heavy } = r;
    const k = heavy ? 1.7 : 1;
    cues.say(heavy ? 'nightjar-heavy' : 'nightjar-land', x, y, z, r.near);
    fx.low = z;
    fx.ring(x, y, 0.95 * k, heavy ? '#fff0c8' : '#ffb04a', heavy ? 0.3 : 0.18, z + 0.08);
    fx.flares.flash(x, y, z + 0.3, '#ffb04a', heavy ? 1.6 : 0.7, heavy ? 7 : 4.5, 0.1);
    fx.scars.add('chip', x, y, z, 0.2 * k, { dark: 0.9, hot: '#ff8a2e', cool: 0.9 });
    if (heavy) {
      fx.crack(x, y, 0.95, { hot: '#ff6a1c', cool: 1.3 });
      fx.mark(x, y, 0.7, '#1a1420', 0.6);
      this.warp.push(x, y, z + 0.3, 2.1, 0.5 * r.near + 0.1, 0.26);
      fx.blasts.push({ x, y, r: 0.9 });
    }
    // Straight up, and out: whatever the pavement was made of.
    for (let i = 0; i < (calm ? 2 : heavy ? 14 : 7); i++) {
      const [a, v] = [rand(0, 6.28), rand(1, 4.5) * k];
      fx.emit('spark', x, y, z + 0.06, { vx: cos(a) * v, vy: sin(a) * v, vz: rand(2.5, 8) * (0.7 + 0.3 * k), g: 15, bounce: 0.35, life: rand(0.2, 0.55), size: rand(0.02, 0.055), color: '#fff2cc', to: '#ff7a24' });
    }
    if (!calm) for (let i = 0; i < (heavy ? 6 : 3); i++) {
      const [a, v] = [rand(0, 6.28), rand(0.5, 2) * k];
      fx.puffAt(x, y, z + 0.1, cos(a) * v, sin(a) * v, rand(1.4, 3.4) * k, rand(0.12, 0.24) * k, rand(0.4, 0.8), heavy ? 0.7 : -3);
    }
    if (!calm) for (let i = 0; i < (heavy ? 4 : 1); i++) fx.emit('chunk', x, y, z + 0.08, { vx: rand(-3, 3) * k, vy: rand(-3, 3) * k, vz: rand(3, 6) * k, g: 18, bounce: 0.35, life: rand(0.9, 1.8), size: rand(0.14, 0.34), color: Math.random() < 0.5 ? '#8f88b8' : '#6a6496' });
    if (heavy && !calm) {
      this.fuse.fling(x, y, z + 0.15, 2, 2.5, 5, '#ff9a3a');
      fx.column(x, y, z, 0.42);
    }
    fx.kick((heavy ? 0.24 : 0.08) * r.near);
    fx.low = 0;
  }

  step(dt: number, things: readonly ThingView[], mine: number, behind: boolean, calm: boolean): void {
    this.time += dt;
    const seen = new Set<number>();
    for (const t of things) if (t.kind === 'chopper') {
      seen.add(t.id);
      this.fly(dt, t, mine, behind, calm);
    }
    for (const [id, c] of this.ships) if (!seen.has(id)) this.leave(id, c, dt);
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const r = this.falling[i]!;
      const was = r.t / FALL;
      r.t += dt;
      const now = min(1, r.t / FALL);
      this.w.set(r.x, r.z, r.y);
      // A dash of light on its way down, never the whole way at once.
      const [a, b] = [r.from.clone().lerp(this.w, max(0, was - 0.35)), r.from.clone().lerp(this.w, now)];
      this.line(a, b, r.heavy ? 0.085 : 0.045, r.heavy ? '#fff0c8' : '#ffb45a', 0.06);
      if (now >= 1) {
        this.falling.splice(i, 1);
        this.land(r, calm);
      }
    }
  }
  private fly(dt: number, t: ThingView, mine: number, behind: boolean, calm: boolean): void {
    let c = this.ships.get(t.id);
    if (!c) {
      const root = new Group();
      const body = new Mesh(this.lib.props.get('chopper'), this.toy);
      const rotor = new Mesh(this.lib.props.get('rotor'), this.toy);
      body.castShadow = rotor.castShadow = true;
      rotor.position.y = 0.72;
      const air = (opacity: number, color: string) => new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide });
      // Four blades that nobody can see, and what they do to the light.
      const blur = new Mesh(BLUR, air(0.05, '#dfe8ff'));
      blur.position.y = 0.74;
      root.add(body, rotor, blur);
      root.scale.setScalar(1.25);
      const beam = new Mesh(BEAM, air(0.05, '#ffb04a'));
      const pool = new Mesh(POOL, air(0.85, '#ff5a3a'));
      beam.renderOrder = pool.renderOrder = blur.renderOrder = 5;
      this.root.add(root, beam, pool);
      this.ships.set(t.id, (c = { root, rotor, blur, beam, pool, x: t.x, y: t.y, vx: 0, vy: 0, seen: 0, shots: 0, kick: new Spring(5, 0.45) }));
      root.position.set(t.x - 14, 14, t.y - 14);
    }
    c.root.userData.slot = (t.mode ?? 0) - 1;
    c.seen += dt;
    const [px, py] = [c.x, c.y];
    [c.x, c.y] = [t.x, t.y];
    const e = 1 - Math.exp(-dt * 6);
    c.vx += ((c.x - px) / max(dt, 1e-3) - c.vx) * e;
    c.vy += ((c.y - py) / max(dt, 1e-3) - c.vy) * e;
    // It arrives from somewhere else, and then it does not quite keep up.
    const k = 1 - Math.exp(-dt * (c.seen < 0.8 ? 4 : 9));
    c.root.position.x += (t.x - c.root.position.x) * k;
    c.root.position.z += (t.y - c.root.position.z) * k;
    c.root.position.y += (t.z + HIGH + 0.15 * sin(this.time * 2.2) + c.kick.step(dt) - c.root.position.y) * k;
    const yaw = hypot(c.vx, c.vy) > 1 ? atan2(c.vx, c.vy) : c.root.rotation.y;
    const turn = atan2(sin(yaw - c.root.rotation.y), cos(yaw - c.root.rotation.y));
    c.root.rotation.y += turn * min(1, dt * 3);
    c.root.rotation.x = min(0.4, hypot(c.vx, c.vy) * 0.035) + wander(this.time * 0.5, 2) * 0.03;
    // It leans into a corner, like anything else that heavy.
    c.root.rotation.z += (max(-0.4, min(0.4, turn * -0.5)) + wander(this.time * 0.4, 4) * 0.04 - c.root.rotation.z) * min(1, dt * 4);
    c.rotor.rotation.y += dt * 34;
    c.blur.rotation.y -= dt * 21;
    // Your own is what you are sitting in.
    const own = (t.mode ?? 0) - 1 === mine && behind;
    c.root.visible = !own;
    this.v.set(c.root.position.x, c.root.position.y - 0.7, c.root.position.z).sub(this.w.set(t.x, t.z, t.y));
    const len = max(0.1, this.v.length());
    c.beam.position.set(t.x, t.z, t.y);
    c.beam.quaternion.setFromUnitVectors(UP, this.v.divideScalar(len));
    c.beam.scale.set(1, len / HIGH, 1);
    c.beam.visible = !own;
    c.pool.position.set(t.x, t.z + 0.05, t.y);
    c.pool.rotation.y = this.time;
    (c.pool.material as MeshBasicMaterial).opacity = own ? 0.4 : 0.85;
    if (!calm && Math.random() < dt * 26) {
      // Everything on the floor would like to be further away.
      const a = rand(0, 6.28);
      this.fx.puffAt(t.x + cos(a) * 1.3, t.y + sin(a) * 1.3, t.z + 0.1, cos(a) * 3.4, sin(a) * 3.4, 0.3, rand(0.1, 0.22), rand(0.4, 0.7));
    }
  }
  /** Called off. It goes home, over the roofs, and nobody waves. */
  private leave(id: number, c: Ship, dt: number): void {
    this.root.remove(c.beam, c.pool);
    c.seen = min(c.seen, 0) - dt;
    c.root.visible = true;
    c.root.position.y += dt * (3 - c.seen * 5);
    c.root.position.x += sin(c.root.rotation.y) * dt * (4 - c.seen * 9);
    c.root.position.z += cos(c.root.rotation.y) * dt * (4 - c.seen * 9);
    c.root.rotation.x += (0.35 - c.root.rotation.x) * min(1, dt * 2);
    c.rotor.rotation.y += dt * 34;
    if (c.seen > -2.2) return;
    this.root.remove(c.root);
    for (const m of [c.beam, c.pool, c.blur]) (m.material as MeshBasicMaterial).dispose();
    this.ships.delete(id);
  }
  /** How hard they are banking, for whoever is sitting in one: sideways, and forward. */
  lean(slot: number, yaw: number): { roll: number; dip: number } | null {
    const c = [...this.ships.values()].find((s) => s.root.userData.slot === slot);
    if (!c) return null;
    const [cy, sy] = [cos(yaw), sin(yaw)];
    return { roll: (-c.vx * sy + c.vy * cy) * 0.0105 + wander(this.time * 0.35, 1) * 0.012, dip: (c.vx * cy + c.vy * sy) * 0.005 + wander(this.time * 0.3, 3) * 0.008 };
  }
  clear(): void {
    for (const c of this.ships.values()) this.root.remove(c.root, c.beam, c.pool);
    this.ships.clear();
    this.falling.length = 0;
  }
}
