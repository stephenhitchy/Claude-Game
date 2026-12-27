import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, FrontSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RingGeometry,
  type Scene, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { weapon, weaponFromCode, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import type { RoundEvent } from '../../shared/sim/round.ts';
import type { ActEvent } from '../acts.ts';
import type { ThingView } from '../net/things.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import type { Library } from './library.ts';
import type { ToyMaterial } from './toy.ts';
import { Muzzles } from './muzzle.ts';
import { type Head, Storm } from './storm.ts';
import { Sunbeam } from './sunbeam.ts';
import type { Warp } from './warp.ts';

const { cos, sin, hypot, min, max, atan2, PI } = Math;
const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Hornets in a swarm, and swarms anybody will ever draw at once. */
const [EACH, MOST] = [26, 5];
const LINES = 90;
/** How high up the gunship is. */
const HIGH = 7.5;

interface Line {
  mesh: Mesh;
  m: MeshBasicMaterial;
  t: number;
  life: number;
  wide: number;
  k: number;
}
interface Fist {
  root: Group;
  fist: Mesh;
  coil: Mesh;
  t: number;
  far: number;
}
interface Bubble {
  mesh: Mesh;
  m: ShaderMaterial;
  k: number;
  hit: number;
}
/** What it asks the stage about whoever is holding something. */
export interface Hands {
  /** The end of what they are holding, in the picture. Null if they are not being drawn. */
  muzzle(slot: number): Vector3 | null;
  /** How nearly ready what they are holding back is, 0 to 1. */
  charge(slot: number): number;
  /** The head of a hammer, if that is what they have. */
  head(slot: number): Head | null;
  /** It is out on its spring, and drawn from here. */
  spring(slot: number, out: boolean): void;
}

/** A spring one long, along Z, so that it can be any length. */
function coil(): BufferGeometry {
  const [pos, idx]: [number[], number[]] = [[], []];
  const [turns, seg, side, r, thick] = [9, 10, 4, 0.085, 0.017];
  const n = turns * seg;
  for (let i = 0; i <= n; i++) {
    const a = (i / seg) * PI * 2;
    for (let j = 0; j < side; j++) {
      const b = (j / side) * PI * 2;
      pos.push(cos(a) * (r + cos(b) * thick), sin(a) * (r + cos(b) * thick), i / n + sin(b) * 0.006);
    }
    if (i) for (let j = 0; j < side; j++) {
      const [p, q] = [(i - 1) * side + j, (i - 1) * side + ((j + 1) % side)];
      idx.push(p, q, p + side, q, q + side, p + side);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
const glow = (color: string, opacity = 1, side: typeof FrontSide | typeof DoubleSide | typeof BackSide = FrontSide) => new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false, side });

/** Everything the Hall of Fame leaves in the air: tracers, beams, lightning, hornets, a gunship, and the shield round whoever has one. */
export class Fame {
  private readonly root = new Group();
  private readonly lines: Line[] = [];
  private at = 0;
  private readonly aims = new Map<number, { core: Mesh; m: MeshBasicMaterial; dot: Mesh; t: number }>();
  private readonly fists = new Map<number, Fist>();
  private readonly bubbles = new Map<number, Bubble>();
  private readonly glints = new Map<number, Mesh>();
  private readonly bees: InstancedMesh;
  private readonly pencils: InstancedMesh;
  private readonly heading = new Map<number, Quaternion>();
  private readonly copters = new Map<number, { root: Group; rotor: Mesh; beam: Mesh; pool: Mesh; x: number; y: number; vx: number; vy: number; seen: number }>();
  private readonly column: Mesh;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  private readonly one = new Vector3(1, 1, 1);
  private time = 0;
  private readonly tube = new CylinderGeometry(1, 1, 1, 7, 1, true);
  private readonly spring = coil();
  private readonly steel = new MeshBasicMaterial({ color: '#8a90a8' });
  /** When each of them last let something go from a Graviton Caster. */
  private readonly sent = new Map<number, number>();
  /** Zero Hour: whose it is, and how long is left. */
  last: { slot: number; left: number } | null = null;

  private readonly muzzles: Muzzles;
  private readonly sun: Sunbeam;
  private readonly storm: Storm;
  private world: WorldView | null = null;
  constructor(scene: Scene, private readonly lib: Library, private readonly fx: Fx, private readonly toy: ToyMaterial, warp: Warp) {
    const { root } = this;
    scene.add(root);
    const bolt = this.bolt.bind(this);
    this.muzzles = new Muzzles(root, fx, warp);
    this.sun = new Sunbeam(root, fx, warp, bolt);
    this.storm = new Storm(root, fx, warp, bolt);
    for (let i = 0; i < LINES; i++) {
      const m = glow('#ffffff', 0);
      const mesh = new Mesh(this.tube, m);
      mesh.visible = false;
      mesh.renderOrder = 6;
      root.add(mesh);
      this.lines.push({ mesh, m, t: 9, life: 1, wide: 1, k: 1 });
    }
    const one = lib.props.get('bee') ?? new BoxGeometry(0.06, 0.06, 0.1);
    this.bees = new InstancedMesh(one, toy, EACH * MOST);
    this.pencils = new InstancedMesh(lib.props.get('arrow') ?? new BoxGeometry(0.06, 0.06, 0.6), toy, 40);
    for (const i of [this.bees, this.pencils]) {
      i.frustumCulled = false;
      i.count = 0;
      i.castShadow = true;
      root.add(i);
    }
    // Brightest at the feet, and gone before it gets to the top.
    const shaft = new CylinderGeometry(0.62, 0.8, 22, 24, 12, true).translate(0, 11, 0);
    const at = shaft.attributes.position!;
    shaft.setAttribute('color', new Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => {
      const k = max(0, 1 - at.getY(i) / 22) ** 1.6 * min(1, at.getY(i) / 1.5);
      return [k, k, k];
    }).flat(), 3));
    const light = glow('#ff3b2e', 0.3, DoubleSide);
    light.vertexColors = true;
    this.column = new Mesh(shaft, light);
    this.column.visible = false;
    root.add(this.column);
  }

  /** From here to there, this wide, for this long. */
  private line(a: Vector3, b: Vector3, wide: number, color: string, life: number, k = 1): void {
    const l = this.lines[this.at++ % LINES]!;
    this.lay(l.mesh, a, b, wide);
    l.m.color.set(color);
    Object.assign(l, { t: 0, life, wide, k });
    l.mesh.visible = true;
  }
  private lay(mesh: Mesh, a: Vector3, b: Vector3, wide: number): void {
    this.v.subVectors(b, a);
    const len = max(0.01, this.v.length());
    mesh.position.copy(a).addScaledVector(this.v, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, this.v.divideScalar(len));
    mesh.scale.set(wide, len, wide);
  }
  /** A crooked line that was never there. */
  private bolt(a: Vector3, b: Vector3, wide: number, color: string, life: number, k = 1): void {
    const n = max(3, Math.round(a.distanceTo(b) / 0.55));
    let from = a.clone();
    for (let i = 1; i <= n; i++) {
      const to = new Vector3().lerpVectors(a, b, i / n);
      if (i < n) to.add(this.w.set(rand(-0.2, 0.2), rand(-0.12, 0.28), rand(-0.2, 0.2)));
      this.line(from, to, wide * (1 - (0.6 * i) / n), color, life * rand(0.7, 1.1), k);
      from = to;
    }
  }
  hear(e: ActEvent, owl: OwlView | undefined, hands: Hands, mine: number, calm: boolean): void {
    const { fx } = this;
    const id = weaponFromCode(e.w) as WeaponId | null;
    const to = new Vector3(e.x / 100, e.z / 100, e.y / 100);
    const from = hands.muzzle(e.p)?.clone() ?? (owl ? new Vector3(owl.x, owl.z + 0.7, owl.y) : to.clone());
    const near = e.p === mine ? 1 : 0.3;
    if (e.s === 'shot') {
      if (id === 'gunship') {
        const c = this.copters.get(e.p);
        const high = c ? new Vector3(c.x + rand(-0.25, 0.25), to.y + HIGH - 0.7, c.y + rand(-0.25, 0.25)) : new Vector3(to.x, to.y + HIGH, to.z);
        this.line(high, to, 0.05, '#ff9a3a', 0.13);
        this.line(high.clone().lerp(to, 0.45), to, 0.03, '#fff0c0', 0.09);
        fx.low = to.y;
        fx.dust(to.x, to.z, calm ? 1 : 5);
        fx.sparks(to.x, to.z, to.y + 0.1, calm ? 2 : 6, '#ffb04a', 5);
        fx.ring(to.x, to.z, 1.1, '#ffb04a', 0.2);
        if (!calm) for (let i = 0; i < 2; i++) fx.flame(to.x + rand(-0.3, 0.3), to.z + rand(-0.3, 0.3), to.y + 0.1, 0.34);
        fx.mark(to.x, to.z, 0.42, '#1a1420', 0.5);
        fx.kick(0.1 * near);
        return;
      }
      // Out of the end of it, all at once.
      const [dx, dy] = [to.x - from.x, to.z - from.z];
      const d = hypot(dx, dy) || 1;
      const dir = new Vector3(dx / d, (to.y - from.y) / d, dy / d).normalize();
      this.muzzles.fire(e.p, id!, from, dir, e.p === mine, calm);
      if (id === 'magnum') {
        // Gone before the flash is, and it leaves a thin hot line to say so.
        this.line(from, to, 0.045, '#fff6e0', 0.07);
        this.line(from.clone().addScaledVector(dir, 0.5), to, 0.022, '#ffb04a', 0.2, 0.7);
        this.struck(to, dir, '#ffd08a', calm ? 4 : 11);
        fx.kick(0.2 * near);
      } else if (id === 'sniper') {
        this.line(from, to, 0.03, '#e8fbff', 0.5);
        this.line(from, to, 0.1, '#4fb8ff', 0.28, 0.4);
        this.struck(to, dir, '#bff0ff', calm ? 5 : 16);
        fx.kick(0.3 * near);
      } else {
        this.muzzles.casing(from, dir, 0.16);
        this.struck(to, dir, '#ffd08a', calm ? 1 : 3);
        this.line(from.clone().lerp(to, rand(0.02, 0.3)), from.clone().lerp(to, rand(0.6, 1)), 0.022, '#ffe28a', 0.07);
        fx.kick(0.06 * near);
      }
    } else if (e.s === 'beam') {
      this.sun.fire(e.p, from, to, e.p === mine, calm, this.world);
      fx.kick(0.7 * near);
    } else if (e.s === 'punch') {
      if (id === 'piston') {
        const far = hypot(to.x - from.x, to.z - from.z);
        let f = this.fists.get(e.p);
        if (!f) {
          const root = new Group();
          const fist = new Mesh(this.lib.props.get('piston_fist'), this.toy);
          fist.castShadow = true;
          const spring = new Mesh(this.spring, this.steel);
          root.add(fist, spring);
          this.root.add(root);
          this.fists.set(e.p, (f = { root, fist, coil: spring, t: 0, far }));
        }
        Object.assign(f, { t: 0, far: max(0.4, far) });
        this.line(from, to, 0.16, '#ffb27a', 0.14, 0.4);
        fx.sparks(to.x, to.z, to.y, calm ? 3 : 10, '#ff9a4a', 5);
        fx.kick(0.28 * near);
      } else {
        // Nothing in it, so what goes is the air.
        const [dx, dy] = [to.x - from.x, to.z - from.z];
        const d = hypot(dx, dy) || 1;
        for (let i = 0; i < (calm ? 4 : 12); i++) {
          const s = rand(-0.45, 0.45);
          fx.emit('puff', from.x, from.z, from.y + rand(-0.2, 0.2), { vx: (dx / d - (dy / d) * s) * rand(5, 9), vy: (dy / d + (dx / d) * s) * rand(5, 9), vz: rand(-0.4, 0.9), g: 0, drag: 3.2, life: rand(0.22, 0.42), size: rand(0.1, 0.24), grow: 1.4, color: '#dff4ff' });
        }
        fx.kick(0.25 * near);
      }
    } else if (e.s === 'fling') {
      this.sent.set(e.p, this.time);
      const [dx, dy] = [cos(owl?.aim ?? 0), sin(owl?.aim ?? 0)];
      this.muzzles.fire(e.p, 'graviton', from, new Vector3(dx, 0, dy), e.p === mine, calm);
      fx.kick(0.45 * near);
    } else if (e.s === 'suck') {
      for (let i = 0; i < (calm ? 1 : 3); i++) {
        const life = 0.28;
        const [x, y, z] = [to.x + rand(-0.4, 0.4), to.z + rand(-0.4, 0.4), to.y + rand(0, 0.6)];
        fx.emit('puff', x, y, z, { vx: (from.x - x) / life, vy: (from.z - y) / life, vz: (from.y - z) / life, g: 0, drag: 0, life, size: rand(0.05, 0.13), grow: -0.7, color: '#bfeaff' });
      }
    } else if (e.s === 'slam') {
      const r = (e.n ?? 300) / 100;
      this.storm.slam(to.x, to.z, to.y, r, owl?.aim ?? 0, e.p === mine, calm);
      const d = owl ? hypot(owl.x - to.x, owl.y - to.z) : 0;
      fx.kick(e.p === mine ? 0.5 : max(0.1, 0.4 - d * 0.02));
    } else if (e.s === 'pop') {
      if (owl) for (let i = 0; i < (calm ? 6 : 16); i++) fx.sparks(owl.x, owl.y, owl.z + rand(0.3, 1.1), 1, i % 2 ? '#8fe8ff' : '#ffffff', 5);
      const b = this.bubbles.get(e.p);
      if (b) b.k = 0;
    } else if (e.s === 'gulp' && owl) {
      {
      fx.sparks(owl.x, owl.y, owl.z + 0.6, calm ? 4 : 14, '#8fe8ff', 3);
      fx.ring(owl.x, owl.y, 1.2, '#8fe8ff', 0.4, owl.z + 0.7);
    }
    } else if (e.s === 'vanish' && owl) {
      for (let i = 0; i < (calm ? 5 : 14); i++) fx.smoke(owl.x, owl.y, owl.z + rand(0.2, 1), i % 2 ? '#8a7ad8' : '#d9ccff', 0.32);
    } else if (e.s === 'last') {
      this.last = null;
      const [x, y] = [e.x / 100, e.y / 100];
      const z = e.z / 100;
      if (!calm) for (let i = 0; i < 10; i++) this.bolt(new Vector3(x, z + 0.5, y), new Vector3(x + rand(-9, 9), z + rand(3, 11), y + rand(-9, 9)), 0.12, i % 2 ? '#ffe0a8' : '#ff8a3a', 0.7);
      this.line(new Vector3(x, z, y), new Vector3(x, z + 40, y), 1.3, '#ffd9a0', 1.4, 0.8);
      this.line(new Vector3(x, z, y), new Vector3(x, z + 40, y), 0.5, '#ffffff', 1.1);
    } else if (e.s === 'toll') {
      if ((e.n ?? 0) >= LEGENDS.bell.lasts) fx.ring(e.x / 100, e.y / 100, 12, '#ff3b3b', 1, e.z / 100 + 0.6);
      else fx.ring(e.x / 100, e.y / 100, 3.5 + (10 - (e.n ?? 10)) * 0.35, '#ff3b3b', 0.55, e.z / 100 + 0.6);
      this.last = { slot: e.p, left: e.n ?? 0 };
    } else if (e.s === 'lapse' && id === 'zerohour') this.last = null;
  }
  /** Was that thrown by a Graviton Caster? Then nothing says BONK. */
  sentBy(slot: number): boolean {
    return this.time - (this.sent.get(slot) ?? -9) < 1.6;
  }
  /** What it hit does not like it: sparks straight back, and bits. */
  private struck(at: Vector3, dir: Vector3, color: string, n: number): void {
    const { fx } = this;
    for (let i = 0; i < n; i++) {
      const v = rand(1.5, 7);
      fx.emit('spark', at.x, at.z, at.y, { vx: -dir.x * v + rand(-3, 3), vy: -dir.z * v + rand(-3, 3), vz: rand(-0.5, 4), g: 13, bounce: 0.4, life: rand(0.15, 0.45), size: rand(0.025, 0.06), color: '#fff6d8', to: color });
    }
    if (n < 4) return;
    for (let i = 0; i < n / 3; i++) fx.emit('chunk', at.x, at.z, at.y, { vx: -dir.x * rand(1, 4) + rand(-2, 2), vy: -dir.z * rand(1, 4) + rand(-2, 2), vz: rand(1, 4), g: 18, bounce: 0.35, life: rand(0.8, 1.6), size: rand(0.12, 0.3), color: '#8f88b8' });
    for (let i = 0; i < 3; i++) fx.puffAt(at.x, at.z, at.y, -dir.x * rand(0.6, 2) + rand(-0.6, 0.6), -dir.z * rand(0.6, 2) + rand(-0.6, 0.6), rand(0.1, 0.8), rand(0.08, 0.17), rand(0.3, 0.6));
  }
  /** One of them has got there. Sparks and light, off whoever it was. */
  land(e: Extract<RoundEvent, { k: 'hit' }>, calm: boolean): void {
    const { fx } = this;
    const [x, y, z, a] = [e.x / 100, e.y / 100, e.z / 100 + 0.65, e.a / 100];
    const color = SPARK[weaponFromCode(e.w!) ?? ''] ?? '#ffe0a8';
    const n = calm ? 3 : Math.round(4 + min(16, e.d / 6));
    for (let i = 0; i < n; i++) {
      const b = a + rand(-0.7, 0.7);
      const v = rand(3, 9);
      fx.emit('spark', x, y, z, { vx: cos(b) * v, vy: sin(b) * v, vz: rand(0.5, 4), g: 12, bounce: 0.4, life: rand(0.2, 0.5), size: rand(0.04, 0.1), color: i % 4 ? color : '#ffffff' });
    }
    if (e.d < 20) return;
    const side = new Vector3(x, z, y);
    for (const s of [-1, 1]) this.line(new Vector3(x - sin(a) * 0.75 * s, z + 0.2 * s, y + cos(a) * 0.75 * s), side, 0.05, color, 0.12);
    fx.ring(x, y, 0.75 + e.d / 120, color, 0.2, z);
  }
  /** Something round somebody has just been hit. */
  soak(slot: number): void {
    const b = this.bubbles.get(slot);
    if (b) b.hit = 1;
  }

  update(dt: number, world: WorldView, hands: Hands, mine: number, behind: boolean, calm: boolean): void {
    this.time += dt;
    this.world = world;
    for (const l of this.lines) {
      if (!l.mesh.visible) continue;
      l.t += dt;
      const k = 1 - l.t / l.life;
      l.mesh.visible = k > 0;
      l.m.opacity = max(0, k) * l.k;
      l.mesh.scale.x = l.mesh.scale.z = l.wide * (0.35 + 0.65 * max(0, k));
    }
    const seen = new Set<number>();
    for (const o of world.owls) {
      if (o.dead > 0) continue;
      seen.add(o.slot);
      this.sights(dt, o, world, hands, mine, behind);
      this.guard(dt, o);
      this.punch(dt, o, hands);
      const head = o.weapon === 'maul' && !o.unseen ? hands.head(o.slot) : null;
      if (head) this.storm.hold(o.slot, head, dt, calm);
    }
    const muzzle = (slot: number) => hands.muzzle(slot);
    this.muzzles.step(dt, muzzle, calm);
    this.sun.step(dt, muzzle, calm);
    this.storm.step(dt, calm);
    for (const [slot, a] of this.aims) if (!seen.has(slot)) this.unaim(slot, a);
    for (const [slot, g] of this.glints) if (!seen.has(slot)) g.visible = false;
    for (const [slot, b] of this.bubbles) if (!seen.has(slot)) this.unwrap(slot, b);
    for (const [slot, f] of this.fists) if (!seen.has(slot)) this.unspring(slot, f, hands);
    this.things(dt, world, mine, behind, calm);
    const ringer = this.last && world.owls.find((o) => o.slot === this.last!.slot && o.dead <= 0);
    const tolling = world.owls.find((o) => o.tolling && o.dead <= 0) ?? ringer;
    this.column.visible = !!tolling;
    if (tolling) {
      this.column.position.set(tolling.x, tolling.z, tolling.y);
      (this.column.material as MeshBasicMaterial).opacity = (calm ? 0.4 : 0.42 + 0.14 * sin(this.time * 7)) * (tolling.slot === mine && behind ? 0.28 : 1);
      this.column.rotation.y = this.time * 0.4;
    }
  }

  /** Where it is pointed, for the ones that say so first. */
  private sights(dt: number, o: OwlView, world: WorldView, hands: Hands, mine: number, behind: boolean): void {
    const on = !!o.aiming && (o.weapon === 'lance' || (o.weapon === 'sniper' && o.slot === mine && !behind));
    let a = this.aims.get(o.slot);
    if (!on) {
      if (a) this.unaim(o.slot, a);
    } else {
      if (!a) {
        const m = glow('#ffb04a', 0.5);
        const core = new Mesh(this.tube, m);
        const dot = new Mesh(new SphereGeometry(1, 10, 8), glow('#ffd98a', 0.9));
        core.renderOrder = dot.renderOrder = 6;
        this.root.add(core, dot);
        this.aims.set(o.slot, (a = { core, m, dot, t: 0 }));
      }
      a.t += dt;
      const from = hands.muzzle(o.slot) ?? this.w.set(o.x, o.z + 0.7, o.y);
      const [c, s] = [cos(o.aim), sin(o.aim)];
      let d = 0.6;
      for (; d < 34; d += 0.3) if (world.solidAt?.(from.x + c * d, from.z + s * d, from.y)) break;
      const end = new Vector3(from.x + c * d, from.y, from.z + s * d);
      const laser = o.weapon === 'lance';
      const k = laser ? min(1, a.t / weapon('lance').windup) : 0.25;
      if (laser) {
        this.fx.low = o.ground ?? 0;
        this.sun.charge(o.slot, from, this.v.set(c, 0, s).clone(), k, dt, o.slot === mine, false);
        this.fx.low = 0;
      }
      a.m.color.set(laser ? '#ffb04a' : '#8fe8ff');
      this.lay(a.core, from, end, laser ? 0.008 + 0.014 * k * k : 0.01);
      a.m.opacity = laser ? 0.3 + 0.5 * k + (k > 0.8 ? 0.15 * sin(this.time * 60) : 0) : 0.4;
      a.dot.position.copy(end);
      a.dot.scale.setScalar(laser ? 0.03 + 0.05 * k : 0.05);
      (a.dot.material as MeshBasicMaterial).color.set(laser ? '#ffe9b8' : '#8fe8ff');
    }
    // Somebody is looking at somebody, and the sun, or a streetlight, is on the glass.
    const glint = !!o.aiming && o.weapon === 'sniper' && o.slot !== mine;
    let g = this.glints.get(o.slot);
    if (glint && !g) {
      g = new Mesh(star(), glow('#dff8ff', 0.95, DoubleSide));
      g.renderOrder = 7;
      this.root.add(g);
      this.glints.set(o.slot, g);
    }
    if (!g) return;
    g.visible = glint;
    if (!glint) return;
    const at = hands.muzzle(o.slot);
    if (at) g.position.copy(at);
    g.scale.setScalar(0.42 + 0.16 * sin(this.time * 9));
  }
  /** Flat things face whoever is looking. The stage says which way that is. */
  face(q: Quaternion): void {
    for (const g of this.glints.values()) g.quaternion.copy(q);
  }
  private unaim(slot: number, a: { core: Mesh; m: MeshBasicMaterial; dot: Mesh }): void {
    this.root.remove(a.core, a.dot);
    a.m.dispose();
    a.dot.geometry.dispose();
    (a.dot.material as MeshBasicMaterial).dispose();
    this.aims.delete(slot);
  }

  private guard(dt: number, o: OwlView): void {
    const has = (o.guard ?? 0) > 0 && !o.unseen;
    let b = this.bubbles.get(o.slot);
    if (!has) {
      if (b) this.unwrap(o.slot, b);
      return;
    }
    if (!b) {
      const m = bubble();
      const mesh = new Mesh(new SphereGeometry(1, 28, 18), m);
      mesh.renderOrder = 5;
      this.root.add(mesh);
      this.bubbles.set(o.slot, (b = { mesh, m, k: 0, hit: 0 }));
    }
    b.k += (1 - b.k) * min(1, dt * 9);
    b.hit = max(0, b.hit - dt * 4);
    const wobble = 1 + 0.02 * sin(this.time * 5 + o.slot) + b.hit * 0.09 * sin(this.time * 40);
    const size = 0.86 * b.k * (o.big ? 1.7 : 1);
    b.mesh.position.set(o.x, o.z + 0.68 * (o.big ? 1.7 : 1), o.y);
    b.mesh.scale.set(size * wobble, size * 1.06 / wobble, size * wobble);
    b.m.uniforms.uK!.value = 0.34 + 0.5 * min(1, (o.guard ?? 0) / LEGENDS.aegis.most) + b.hit * 0.8;
    b.m.uniforms.uT!.value = this.time;
  }
  private unwrap(slot: number, b: Bubble): void {
    this.root.remove(b.mesh);
    b.mesh.geometry.dispose();
    b.m.dispose();
    this.bubbles.delete(slot);
  }

  /** Out at once, and back in its own time. */
  private punch(dt: number, o: OwlView, hands: Hands): void {
    const f = this.fists.get(o.slot);
    if (!f) return;
    f.t += dt;
    const [out, stay, back] = [0.07, 0.09, 0.42];
    const k = f.t < out ? f.t / out : f.t < out + stay ? 1 : 1 - (f.t - out - stay) / back;
    const from = hands.muzzle(o.slot);
    if (k <= 0 || !from || o.weapon !== 'piston') return this.unspring(o.slot, f, hands);
    hands.spring(o.slot, true);
    const far = max(0.05, f.far * (f.t < out + stay ? k : k * k));
    f.root.position.copy(from);
    f.root.rotation.y = PI / 2 - o.aim;
    f.coil.position.z = -0.25;
    f.coil.scale.set(1, 1, far + 0.2);
    f.fist.position.set(0, f.t > out + stay ? 0.06 * sin(f.t * 40) * k : 0, far);
    f.fist.scale.setScalar(1.05 + (f.t < out + stay ? 0.5 : 0.2 * k));
  }
  private unspring(slot: number, f: Fist, hands: Hands): void {
    hands.spring(slot, false);
    this.root.remove(f.root);
    this.fists.delete(slot);
  }

  private things(dt: number, world: WorldView, mine: number, behind: boolean, calm: boolean): void {
    let [bees, pencils] = [0, 0];
    const lit = new Set<number>();
    const copters = new Set<number>();
    const list = world.things ?? [];
    for (const t of list) {
      if (t.kind === 'bees') {
        for (let i = 0; i < EACH && bees < EACH * MOST; i++) {
          const a = this.time * (4 + (i % 5)) * (i % 2 ? 1 : -1) + i * 2.4;
          const b = this.time * (3 + (i % 3)) + i * 1.7;
          const r = 0.18 + 0.42 * (((i * 7) % EACH) / EACH) * (0.8 + 0.3 * sin(this.time * 2 + i));
          this.v.set(t.x + cos(a) * r - t.vx * 0.02 * (i % 6), t.z + sin(b) * 0.38, t.y + sin(a) * r - t.vy * 0.02 * (i % 6));
          this.q.setFromAxisAngle(UP, -a + (i % 2 ? 0 : PI));
          this.w.setScalar(1.9);
          this.bees.setMatrixAt(bees++, this.m.compose(this.v, this.q, this.w));
        }
      } else if (t.kind === 'comet' && t.fuse > 0) {
        lit.add(t.id);
        this.burn(t, calm);
      } else if (t.kind === 'arrow' && pencils < 40) this.pencil(t, pencils++);
      else if (t.kind === 'chopper') {
        copters.add(t.id);
        this.copter(dt, t, mine, behind, calm);
      } else if ((t.mode ?? 0) > 0 && t.kind !== 'honker') {
        lit.add(t.id);
        this.hold(t);
        if (Math.random() > dt * 26) continue;
        const o = world.owls.find((q) => q.slot === t.mode! - 1);
        if (o) this.fx.emit('puff', t.x + rand(-0.4, 0.4), t.y + rand(-0.4, 0.4), t.z + rand(0, 0.8), { vx: (o.x - t.x) * 2.4, vy: (o.y - t.y) * 2.4, vz: 0.2, g: 0, drag: 0, life: 0.3, size: rand(0.05, 0.11), grow: -0.7, color: '#8fe8ff' });
      }
    }
    for (const [id, h] of this.halos) if (!lit.has(id)) {
      this.root.remove(h);
      this.halos.delete(id);
    }
    this.bees.count = bees;
    this.pencils.count = pencils;
    this.bees.instanceMatrix.needsUpdate = this.pencils.instanceMatrix.needsUpdate = true;
    if (this.heading.size > 60) for (const id of this.heading.keys()) if (!list.some((t) => t.id === id)) this.heading.delete(id);
    for (const [id, c] of this.copters) if (!copters.has(id)) {
      this.root.remove(c.root, c.beam, c.pool);
      this.copters.delete(id);
    }
  }
  /** Whatever is round a thing: rings, if gravity has hold of it, and light, if it is burning. */
  private readonly halos = new Map<number, Group>();
  private halo(id: number, make: () => Group): Group {
    let h = this.halos.get(id);
    if (!h) {
      this.halos.set(id, (h = make()));
      this.root.add(h);
    }
    return h;
  }
  private hold(t: ThingView): void {
    const h = this.halo(t.id, () => {
      const g = new Group();
      for (let i = 0; i < 3; i++) {
        const m = new Mesh(hoop, glow(i ? '#7fe0ff' : '#e8fbff', i ? 0.85 : 0.6, DoubleSide));
        m.renderOrder = 6;
        g.add(m);
      }
      return g;
    });
    const { radius, height } = thingSpec(t.kind);
    const r = max(0.42, hypot(radius, height / 2) * 1.12);
    h.position.set(t.x, t.z + height / 2, t.y);
    h.scale.setScalar(r * (1 + 0.03 * sin(this.time * 9)));
    h.children.forEach((c, i) => c.rotation.set(this.time * (1.6 + i * 0.7) + i * 2, this.time * (1.1 - i * 0.8) + i, 0));
  }
  private burn(t: ThingView, calm: boolean): void {
    const h = this.halo(t.id, () => {
      const g = new Group();
      for (const [size, color, k] of [[0.3, '#fff0d0', 0.85], [0.62, '#ff8a3a', 0.35]] as const) {
        const m = new Mesh(orb, glow(color, k));
        m.scale.setScalar(size);
        m.renderOrder = 6;
        g.add(m);
      }
      return g;
    });
    // Faster and faster.
    const beat = 0.75 + 0.35 * sin(this.time * (8 + 26 / max(0.25, t.fuse)));
    h.position.set(t.x, t.z + 0.17, t.y);
    h.scale.setScalar(calm ? 0.8 : beat);
    if (!calm) for (let i = 0; i < 2; i++) this.fx.emit('flame', t.x + rand(-0.1, 0.1), t.y + rand(-0.1, 0.1), t.z + rand(0.1, 0.3), { vx: -t.vx * 0.12 + rand(-0.5, 0.5), vy: -t.vy * 0.12 + rand(-0.5, 0.5), vz: rand(0.4, 1.4), g: 0, drag: 0.6, life: rand(0.2, 0.42), size: rand(0.1, 0.2), grow: -0.6, color: '#ffd98a', to: '#ff5a1e' });
  }
  private readonly was = new Map<number, { x: number; y: number; z: number }>();
  private pencil(t: ThingView, i: number): void {
    const was = this.was.get(t.id);
    let q = this.heading.get(t.id);
    if (!q) this.heading.set(t.id, (q = new Quaternion().setFromAxisAngle(UP, PI / 2 - t.a)));
    if (was) {
      this.v.set(t.x - was.x, t.z - was.z, t.y - was.y);
      if (this.v.length() > 0.02) q.setFromUnitVectors(AHEAD, this.v.normalize());
    }
    this.was.set(t.id, { x: t.x, y: t.y, z: t.z });
    if (this.was.size > 80) this.was.clear();
    // The head goes in. The rest of it stays out here.
    this.v.set(0, 0, -0.16).applyQuaternion(q).add(this.w.set(t.x, t.z, t.y));
    this.pencils.setMatrixAt(i, this.m.compose(this.v, q, this.one));
    if (was && hypot(t.vx, t.vy) > 6) this.line(new Vector3(was.x, was.z, was.y), new Vector3(t.x, t.z, t.y), 0.03, '#bfe4ff', 0.28, 0.8);
  }
  private copter(dt: number, t: ThingView, mine: number, behind: boolean, calm: boolean): void {
    let c = this.copters.get(t.id);
    if (!c) {
      const root = new Group();
      const body = new Mesh(this.lib.props.get('chopper'), this.toy);
      const rotor = new Mesh(this.lib.props.get('rotor'), this.toy);
      body.castShadow = rotor.castShadow = true;
      rotor.position.y = 0.72;
      root.add(body, rotor);
      root.scale.setScalar(1.25);
      const beam = new Mesh(new ConeGeometry(LEGENDS.gunship.r * 1.05, HIGH, 26, 1, true).translate(0, HIGH / 2, 0), glow('#ffb04a', 0.05, DoubleSide));
      const pool = new Mesh(new RingGeometry(LEGENDS.gunship.r * 0.93, LEGENDS.gunship.r * 1.05, 40).rotateX(-PI / 2), glow('#ff5a3a', 0.85, DoubleSide));
      beam.renderOrder = pool.renderOrder = 5;
      this.root.add(root, beam, pool);
      this.copters.set(t.id, (c = { root, rotor, beam, pool, x: t.x, y: t.y, vx: 0, vy: 0, seen: 0 }));
      root.position.set(t.x - 14, 14, t.y - 14);
    }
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
    c.root.position.y += (t.z + HIGH + 0.15 * sin(this.time * 2.2) - c.root.position.y) * k;
    const yaw = hypot(c.vx, c.vy) > 1 ? atan2(c.vx, c.vy) : c.root.rotation.y;
    c.root.rotation.y += Math.atan2(sin(yaw - c.root.rotation.y), cos(yaw - c.root.rotation.y)) * min(1, dt * 3);
    c.root.rotation.x = min(0.4, hypot(c.vx, c.vy) * 0.035);
    c.rotor.rotation.y += dt * 34;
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
    if (!calm && Math.random() < dt * 20) {
      const a = rand(0, 6.28);
      this.fx.low = t.z;
      this.fx.dust(t.x + cos(a) * 1.2, t.y + sin(a) * 1.2, 1);
    }
  }

  clear(): void {
    for (const l of this.lines) l.mesh.visible = false;
    this.muzzles.clear();
    this.sun.clear();
    this.storm.clear();
    for (const [s, a] of this.aims) this.unaim(s, a);
    for (const [s, b] of this.bubbles) this.unwrap(s, b);
    for (const f of this.fists.values()) this.root.remove(f.root);
    this.fists.clear();
    for (const g of this.glints.values()) g.visible = false;
    for (const c of this.copters.values()) this.root.remove(c.root, c.beam, c.pool);
    this.copters.clear();
    for (const h of this.halos.values()) this.root.remove(h);
    this.halos.clear();
    this.heading.clear();
    this.was.clear();
    this.last = null;
    this.bees.count = this.pencils.count = 0;
  }
}

const hoop = new TorusGeometry(1, 0.016, 5, 40);
const orb = new SphereGeometry(1, 14, 10);
/** What each of them throws off when it lands. */
const SPARK: Record<string, string> = { maul: '#b79cff', lance: '#ffc46a', comet: '#ff9a4a', sniper: '#bff0ff', gunship: '#ffb04a', zerohour: '#ffd9a0', bow: '#cfeaff', magnum: '#ffd08a', graviton: '#8fe8ff', aurum: '#ffe28a', piston: '#ff9a4a', hive: '#ffb52e' };
/** Eight points, four of them long. */
let shine: BufferGeometry | null = null;
function star(): BufferGeometry {
  if (shine) return shine;
  const pos: number[] = [];
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * PI * 2, ((i + 0.5) / 8) * PI * 2];
    const c = ((i - 0.5) / 8) * PI * 2;
    const r = i % 2 ? 0.45 : 1.2;
    pos.push(0, 0, 0, cos(c) * 0.1, sin(c) * 0.1, 0, cos(a) * r, sin(a) * r, 0, 0, 0, 0, cos(a) * r, sin(a) * r, 0, cos(b) * 0.1, sin(b) * 0.1, 0);
  }
  shine = new BufferGeometry();
  shine.setAttribute('position', new Float32BufferAttribute(pos, 3));
  return shine;
}
/** Six-sided plates, brightest at the edges, and all of them when it is hit. */
const bubble = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    uniforms: { uK: { value: 0.5 }, uT: { value: 0 }, uA: { value: new Color('#2f8dff') }, uB: { value: new Color('#8ff2ff') } },
    vertexShader: 'varying vec3 vN; varying vec3 vE; varying vec3 vP; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); vP = position; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float uK, uT; uniform vec3 uA, uB; varying vec3 vN; varying vec3 vE; varying vec3 vP;
// How near the edge of a hexagon this is, 0 in the middle and 1 on the line.
float hex(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5;
  vec2 b = mod(p - s * 0.5, s) - s * 0.5;
  vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
  return max(g.x, dot(g, normalize(s))) * 2.0;
}
void main() {
  // An orthographic camera looks the same way everywhere.
  vec3 eye = isOrthographic ? vec3(0.0, 0.0, 1.0) : vE;
  float edge = pow(1.0 - abs(dot(normalize(vN), eye)), 2.0);
  vec3 n = abs(normalize(vP));
  vec2 uv = n.y > n.x && n.y > n.z ? vP.xz : n.x > n.z ? vP.zy : vP.xy;
  float cell = smoothstep(0.86, 0.98, hex(uv * 4.2));
  float sweep = smoothstep(0.86, 1.0, sin(vP.y * 3.0 - uT * 2.4));
  float shine = smoothstep(0.965, 1.0, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.66))));
  float k = edge * 0.85 + cell * (0.12 + edge * 0.6 + sweep * 0.35) + 0.04 + shine * 0.5;
  gl_FragColor = vec4(mix(uA, uB, clamp(edge + cell * 0.6, 0.0, 1.0)), k * uK);
}`,
  });

