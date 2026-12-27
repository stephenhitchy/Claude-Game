import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, FrontSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion,
  type Scene, SphereGeometry, TorusGeometry, Vector3,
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
import { Fuse } from './fuse.ts';
import { Muzzles } from './muzzle.ts';
import { Nightjar } from './nightjar.ts';
import { type Head, Storm } from './storm.ts';
import { Sunbeam } from './sunbeam.ts';
import { Hornets } from './swarm.ts';
import { Wards } from './ward.ts';
import type { Warp } from './warp.ts';
import { Well } from './well.ts';

const { cos, sin, hypot, min, max, PI } = Math;
const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const LINES = 140;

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
  /** How hard they are pulling at something: 0, or some, or 1 for having got it. */
  pull(slot: number, k: number): void;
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
  private readonly glints = new Map<number, Mesh>();
  private readonly pencils: InstancedMesh;
  private readonly heading = new Map<number, Quaternion>();
  private readonly column: Mesh;
  private readonly m = new Matrix4();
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
  private readonly hoops: Hoops;
  private readonly well: Well;
  private readonly hornets: Hornets;
  private readonly wards: Wards;
  private readonly fuse: Fuse;
  private readonly nightjar: Nightjar;
  /** Who has a Graviton Caster pulling at something, and for how much longer we believe it. */
  private readonly pulls = new Map<number, number>();
  private world: WorldView | null = null;
  constructor(scene: Scene, private readonly lib: Library, private readonly fx: Fx, private readonly toy: ToyMaterial, private readonly warp: Warp) {
    const { root } = this;
    scene.add(root);
    const bolt = this.bolt.bind(this);
    this.muzzles = new Muzzles(root, fx, warp);
    this.sun = new Sunbeam(root, fx, warp, bolt);
    this.storm = new Storm(root, fx, warp, bolt);
    const line = this.line.bind(this);
    this.hoops = new Hoops(root);
    this.well = new Well(root, fx, warp, lib.props.get('rubble'), toy);
    this.hornets = new Hornets(root, fx, lib.props.get('bee'), toy);
    this.wards = new Wards(root, fx, warp);
    this.fuse = new Fuse(root, fx, warp, line);
    this.nightjar = new Nightjar(root, lib, fx, toy, warp, this.fuse, line);
    for (let i = 0; i < LINES; i++) {
      const m = glow('#ffffff', 0);
      const mesh = new Mesh(this.tube, m);
      mesh.visible = false;
      mesh.renderOrder = 6;
      root.add(mesh);
      this.lines.push({ mesh, m, t: 9, life: 1, wide: 1, k: 1 });
    }
    this.pencils = new InstancedMesh(lib.props.get('arrow') ?? new BoxGeometry(0.06, 0.06, 0.6), toy, 40);
    this.pencils.frustumCulled = false;
    this.pencils.count = 0;
    this.pencils.castShadow = true;
    root.add(this.pencils);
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
      if (id === 'gunship') return this.nightjar.shot(e.p, to, e.p === mine);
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
        // The air it went through, still turning, in rings that get wider the longer ago it was.
        const far = from.distanceTo(to);
        for (let i = 0; i < (calm ? 2 : min(7, Math.floor(far / 2.4))); i++) this.hoops.add(from.clone().addScaledVector(dir, 1.2 + i * 2.4), dir, 0.16 + i * 0.03, '#8fd8ff', 0.3 + i * 0.03);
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
        Object.assign(f, { t: 0, far: max(0.4, far), jolt: 0 });
        const dir = new Vector3(to.x - from.x, 0, to.z - from.z).normalize();
        this.muzzles.fire(e.p, 'piston', from, dir, e.p === mine, calm);
        this.line(from, to, 0.16, '#ffb27a', 0.14, 0.4);
        // Rings of air it went through the middle of, and what it drove out of the back.
        for (let i = 0; i < (calm ? 1 : 3); i++) this.hoops.add(from.clone().addScaledVector(dir, far * (0.3 + i * 0.3)), dir, 0.3 + i * 0.09, '#ffd2a0', 0.2 + i * 0.05);
        if (!calm) for (let i = 0; i < 7; i++) {
          const s = i % 2 ? 1 : -1;
          fx.puffAt(from.x - dir.x * 0.5, from.z - dir.z * 0.5, from.y + 0.1, -dir.x * rand(1.5, 4) - dir.z * s * rand(0.6, 2.2), -dir.z * rand(1.5, 4) + dir.x * s * rand(0.6, 2.2), rand(0, 0.8), rand(0.08, 0.2), rand(0.3, 0.6));
        }
        this.spiked(to, dir, '#ffb27a', calm ? 4 : 8, 0.75);
        this.struck(to, dir, '#ff9a4a', calm ? 3 : 9);
        this.warp.push(to.x, to.z, to.y, 1.7, 0.55, 0.22);
        fx.flares.flash(to.x, to.z, to.y, '#ffb27a', 0.9, 5, 0.1);
        fx.kick(0.28 * near);
      } else {
        // Nothing in it, so what goes is the air.
        const dir = new Vector3(to.x - from.x, 0, to.z - from.z).normalize();
        this.well.release(e.p, from, dir, false, e.p === mine, calm);
        fx.kick(0.25 * near);
      }
    } else if (e.s === 'fling') {
      this.sent.set(e.p, this.time);
      const [dx, dy] = [cos(owl?.aim ?? 0), sin(owl?.aim ?? 0)];
      const dir = new Vector3(dx, 0, dy);
      this.muzzles.fire(e.p, 'graviton', from, dir, e.p === mine, calm);
      this.well.release(e.p, from, dir, true, e.p === mine, calm);
      this.pulls.delete(e.p);
      fx.kick(0.45 * near);
    } else if (e.s === 'suck') this.pulls.set(e.p, 0.45);
    else if (e.s === 'grip') {
      this.pulls.set(e.p, 0.2);
      this.well.catch(to, 0.6, calm);
      fx.kick(0.2 * near);
    } else if (e.s === 'slam') {
      const r = (e.n ?? 300) / 100;
      this.storm.slam(to.x, to.z, to.y, r, owl?.aim ?? 0, e.p === mine, calm);
      const d = owl ? hypot(owl.x - to.x, owl.y - to.z) : 0;
      fx.kick(e.p === mine ? 0.5 : max(0.1, 0.4 - d * 0.02));
    } else if (e.s === 'pop') {
      if (owl) this.wards.shatter(e.p, owl.x, owl.y, owl.z, calm);
    } else if (e.s === 'gulp' && owl) this.wards.raise(e.p, owl.x, owl.y, owl.z, calm);
    else if (e.s === 'swarm') this.hornets.burst(to.x, to.z, to.y, calm);
    else if (e.s === 'sting') this.hornets.sting(to.x, to.z, to.y, null);
    else if (e.s === 'vanish' && owl) {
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
  /** Light going out sideways from a blow, in the plane of it: what a hit looks like for two frames. */
  private spiked(at: Vector3, dir: Vector3, color: string, n: number, far: number): void {
    const side = new Vector3(-dir.z, 0, dir.x);
    const up = new Vector3().crossVectors(side, dir);
    const turn = rand(0, 6.28);
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * PI * 2;
      const r = far * (i % 2 ? 0.55 : 1) * rand(0.8, 1.2);
      const [c, s] = [cos(a), sin(a)];
      const go = (k: number) => at.clone().addScaledVector(side, c * k).addScaledVector(up, s * k).addScaledVector(dir, -0.12 * k);
      this.line(go(r * 0.22), go(r), i % 2 ? 0.02 : 0.036, i % 2 ? color : '#ffffff', rand(0.07, 0.12));
    }
  }
  /** One of them has got there. Sparks and light, off whoever it was. */
  land(e: Extract<RoundEvent, { k: 'hit' }>, calm: boolean): void {
    const { fx } = this;
    const id = weaponFromCode(e.w!);
    const [x, y, z, a] = [e.x / 100, e.y / 100, e.z / 100 + 0.65, e.a / 100];
    const color = SPARK[weaponFromCode(e.w!) ?? ''] ?? '#ffe0a8';
    const n = calm ? 3 : Math.round(4 + min(16, e.d / 6));
    for (let i = 0; i < n; i++) {
      const b = a + rand(-0.7, 0.7);
      const v = rand(3, 9);
      fx.emit('spark', x, y, z, { vx: cos(b) * v, vy: sin(b) * v, vz: rand(0.5, 4), g: 12, bounce: 0.4, life: rand(0.2, 0.5), size: rand(0.04, 0.1), color: i % 4 ? color : '#ffffff' });
    }
    if (id === 'hive') return;
    if (e.d < 20) return;
    const [at, dir] = [new Vector3(x, z, y), new Vector3(cos(a), 0, sin(a))];
    const big = min(1.4, 0.55 + e.d / 160);
    this.spiked(at, dir, color, calm ? 4 : e.c ? 12 : 8, big);
    this.hoops.add(at, dir, 0.45 + e.d / 220, color, 0.2);
    if (id === 'sniper' || id === 'magnum') {
      // Out of the far side of them.
      for (let i = 0; i < (calm ? 2 : 6); i++) {
        const [b, v] = [a + rand(-0.22, 0.22), rand(7, 15)];
        fx.emit('spark', x + cos(a) * 0.25, y + sin(a) * 0.25, z, { vx: cos(b) * v, vy: sin(b) * v, vz: rand(-0.6, 1.8), g: 6, drag: 2.5, life: rand(0.16, 0.34), size: rand(0.03, 0.06), color: '#ffffff', to: color });
      }
      if (id === 'sniper') this.line(at, at.clone().addScaledVector(dir, 2.6), 0.05, '#dff6ff', 0.16);
    } else if (id === 'bow' && !calm) for (let i = 0; i < 7; i++) {
      // Splinters. An arrow only does it once.
      const [b, v] = [a + PI + rand(-1, 1), rand(1, 3.6)];
      fx.emit('chunk', x, y, z, { vx: cos(b) * v, vy: sin(b) * v, vz: rand(1, 4), g: 15, bounce: 0.3, life: rand(0.5, 1.1), size: rand(0.08, 0.17), color: i % 2 ? '#bfe4ff' : '#8d6a4a' });
    }
  }
  /** Something round somebody has just been hit. */
  soak(slot: number, a: number, d: number, calm: boolean): void {
    this.wards.hit(slot, a, d, calm);
  }
  /** Something has blown up, and it was one of these. */
  bang(kind: string, x: number, y: number, z: number, r: number, calm: boolean): void {
    if (kind === 'comet') this.fuse.burst(x, y, z, r, calm);
  }
  /** How the floor of a gunship is lying, if that is where they are. */
  lean(slot: number, yaw: number): { roll: number; dip: number } | null {
    return this.nightjar.lean(slot, yaw);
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
      this.punch(dt, o, hands);
      this.gravity(dt, o, world, hands, mine, calm);
      const head = o.weapon === 'maul' && !o.unseen ? hands.head(o.slot) : null;
      if (head) this.storm.hold(o.slot, head, dt, calm);
    }
    const muzzle = (slot: number) => hands.muzzle(slot);
    this.muzzles.step(dt, muzzle, calm);
    this.sun.step(dt, muzzle, calm);
    this.storm.step(dt, calm);
    for (const [slot, a] of this.aims) if (!seen.has(slot)) this.unaim(slot, a);
    for (const [slot, g] of this.glints) if (!seen.has(slot)) g.visible = false;
    for (const [slot, f] of this.fists) if (!seen.has(slot)) this.unspring(slot, f, hands);
    this.hoops.step(dt);
    this.wards.step(dt, world.owls, calm);
    this.hornets.step(dt, world.things ?? [], world.owls, calm);
    this.nightjar.step(dt, world.things ?? [], mine, behind, calm);
    this.things(dt, world, calm);
    this.well.step(dt, calm);
    this.fuse.end(dt, calm, world.floorAt);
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
    this.well.face(q);
  }
  private unaim(slot: number, a: { core: Mesh; m: MeshBasicMaterial; dot: Mesh }): void {
    this.root.remove(a.core, a.dot);
    a.m.dispose();
    a.dot.geometry.dispose();
    (a.dot.material as MeshBasicMaterial).dispose();
    this.aims.delete(slot);
  }

  /** What the Graviton Caster in somebody's hands is doing to everything in front of it. */
  private gravity(dt: number, o: OwlView, world: WorldView, hands: Hands, mine: number, calm: boolean): void {
    const left = (this.pulls.get(o.slot) ?? 0) - dt;
    if (o.weapon !== 'graviton') {
      this.pulls.delete(o.slot);
      return hands.pull(o.slot, 0);
    }
    const t = world.things?.find((q) => q.mode === o.slot + 1 && q.kind !== 'chopper' && q.kind !== 'honker');
    if (left > 0) this.pulls.set(o.slot, left);
    else this.pulls.delete(o.slot);
    const on = !!t || left > 0;
    hands.pull(o.slot, t ? 1 : on ? 0.7 : 0);
    const at = on ? hands.muzzle(o.slot) : null;
    if (!at) return;
    const spec = t && thingSpec(t.kind);
    const size = spec ? max(0.32, hypot(spec.radius, spec.height / 2)) : 0;
    this.v.set(cos(o.aim), 0, sin(o.aim));
    this.well.pull(o.slot, at, this.v.clone(), t ? new Vector3(t.x, t.z + spec!.height / 2, t.y) : null, size, dt, o.slot === mine, o.ground ?? 0, calm);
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
    f.coil.scale.z = far + 0.2;
    f.fist.position.set(0, f.t > out + stay ? 0.06 * sin(f.t * 40) * k : 0, far);
    f.fist.rotation.z = f.t > out + stay ? 0.5 * sin(f.t * 23) * k : 0;
    // Flat, for as long as it is against something.
    const squash = f.t > out && f.t < out + stay ? 0.72 : 1;
    const big = 1.05 + (f.t < out + stay ? 0.5 : 0.2 * k);
    f.fist.scale.set(big / squash ** 0.5, big / squash ** 0.5, big * squash);
    f.coil.scale.x = f.coil.scale.y = f.t > out + stay ? 1 + 0.12 * sin(f.t * 60) * k : 1;
  }
  private unspring(slot: number, f: Fist, hands: Hands): void {
    hands.spring(slot, false);
    this.root.remove(f.root);
    this.fists.delete(slot);
  }

  private things(dt: number, world: WorldView, calm: boolean): void {
    let pencils = 0;
    this.fuse.begin(dt);
    const list = world.things ?? [];
    for (const t of list) {
      if (t.kind === 'comet' && t.fuse > 0) this.fuse.burn(t, dt, calm);
      else if (t.kind === 'arrow' && pencils < 40) this.pencil(t, pencils++);
    }
    this.pencils.count = pencils;
    this.pencils.instanceMatrix.needsUpdate = true;
    if (this.heading.size > 60) for (const id of this.heading.keys()) if (!list.some((t) => t.id === id)) this.heading.delete(id);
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
  clear(): void {
    for (const l of this.lines) l.mesh.visible = false;
    this.muzzles.clear();
    this.sun.clear();
    this.storm.clear();
    for (const [s, a] of this.aims) this.unaim(s, a);
    for (const f of this.fists.values()) this.root.remove(f.root);
    this.fists.clear();
    for (const g of this.glints.values()) g.visible = false;
    for (const q of [this.well, this.hornets, this.wards, this.fuse, this.nightjar, this.hoops]) q.clear();
    this.pulls.clear();
    this.heading.clear();
    this.was.clear();
    this.last = null;
    this.pencils.count = 0;
  }
}

/** Rings of air, square on to whatever went through them. */
class Hoops {
  private readonly all: Array<{ mesh: Mesh; m: MeshBasicMaterial; t: number; life: number; r: number }> = [];
  private at = 0;
  constructor(root: Group) {
    const geo = new TorusGeometry(1, 0.045, 5, 30);
    for (let i = 0; i < 18; i++) {
      const m = glow('#ffffff', 0);
      const mesh = new Mesh(geo, m);
      mesh.visible = false;
      mesh.renderOrder = 6;
      root.add(mesh);
      this.all.push({ mesh, m, t: 9, life: 1, r: 1 });
    }
  }
  add(at: Vector3, dir: Vector3, r: number, color: string, life: number): void {
    const h = this.all[this.at++ % this.all.length]!;
    Object.assign(h, { t: 0, life, r });
    h.mesh.position.copy(at);
    h.mesh.quaternion.setFromUnitVectors(AHEAD, dir);
    h.m.color.set(color);
    h.mesh.visible = true;
  }
  step(dt: number): void {
    for (const h of this.all) {
      if (!h.mesh.visible) continue;
      const k = (h.t += dt) / h.life;
      h.mesh.visible = k < 1;
      h.mesh.scale.set(...([1, 1].map(() => h.r * (0.35 + 0.95 * (1 - (1 - min(1, k)) ** 2.4))) as [number, number]), 1);
      h.m.opacity = max(0, 1 - k) ** 1.5 * 0.7;
    }
  }
  clear(): void {
    for (const h of this.all) h.mesh.visible = false;
  }
}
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
