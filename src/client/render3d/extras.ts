import { AdditiveBlending, CircleGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, type Scene, type Texture } from 'three';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { RARITY, weapon, type Rarity } from '../../shared/sim/chaos/weapons.ts';
import { ZONE_KINDS } from '../../shared/sim/round.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import type { ThingView } from '../net/things.ts';
import { Signals } from '../signals.ts';
import { audience, type Fx, pane } from './fx.ts';
import type { Library } from './library.ts';
import { ribbon } from './outline.ts';
import { Ropes } from './ropes.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';

const TAU = Math.PI * 2;
const { sin, cos, max, min, floor, hypot, random } = Math;
const BEAMS = 40;
const LANDINGS = 8;
const FLOORS = 3;
const WEDGES = 10;
/** How tall the light over a weapon is, and how bright, by tier. Even a frying pan gets one: from behind somebody it is a long way off and lying down. */
const SHINE: Record<Rarity, readonly [tall: number, bright: number]> = { common: [0.75, 0.5], uncommon: [0.95, 0.62], rare: [1.2, 0.75], epic: [1.6, 0.95], legendary: [2.2, 1.15] };
/** The ring and the glow it stands in. */
const SPOTS = 40;
const TILES = ['#ff5d98', '#5fb8ff', '#ffd23f', '#6ff2cf', '#c77dff'].map((c) => new Color(c));
const circle = (r: number, n = 56) => Array.from({ length: n }, (_, i) => [sin((i / n) * TAU) * r, cos((i / n) * TAU) * r] as const);
const paint = (color: string, opacity: number, order: number) =>
  new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -3 - order });

/** Balloons and eyes, worn by whatever they were put on. */
interface Costume {
  root: Group;
  balloons: Mesh;
  eyes: readonly [Mesh, Mesh];
  roll: number;
  seen: boolean;
}
interface Landing {
  root: Group;
  aim: Mesh;
  edge: Mesh;
  prize: Mesh;
}

/**
 * Everything that has been done to the street, as opposed to what is in it:
 * the light a delivery comes down in, ropes, dance floors, open manholes, and
 * a vending machine with eyes.
 */
export class Extras {
  readonly signals = new Signals();
  private readonly beams: InstancedMesh;
  /** Under every weapon that is lying about: a ring, and a soft pool of the same colour. */
  private readonly spots: InstancedMesh[];
  private readonly landings: Landing[] = [];
  private readonly floors: Array<{ root: Group; tiles: Mesh[]; ball: Mesh; shown: number }> = [];
  private readonly ropes: Ropes;
  private readonly holes: Array<{ x: number; y: number; lid: Mesh; hole: Mesh }> = [];
  private readonly costumes = new Map<string, Costume>();
  private readonly toy: ToyMaterial;
  /** For things that are part of the road. */
  private readonly iron: ToyMaterial;
  private readonly m = new Matrix4();
  private readonly tint = new Color();
  private map: StreetMap | null = null;
  private time = 0;

  constructor(
    private readonly scene: Scene,
    private readonly lib: Library,
    private readonly fx: Fx,
    shaft: PlaneGeometry,
    soft: Texture,
  ) {
    this.toy = toyMaterial({ rim: 0.7 });
    this.toy.toy.uGlow.value = 1;
    this.iron = toyMaterial({ rim: 0.08 });
    this.beams = new InstancedMesh(shaft, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }), BEAMS);
    this.beams.setColorAt(0, this.tint.set('#ffffff'));
    this.beams.frustumCulled = false;
    this.beams.count = 0;
    scene.add(this.beams);

    const flat = (r: number, wide: number) => ribbon(circle(r), wide).rotateX(-Math.PI / 2);
    const glow = new MeshBasicMaterial({ map: soft, color: '#ffffff', opacity: 0.5, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
    this.spots = [new InstancedMesh(flat(1, 0.17), paint('#ffffff', 0.95, 1), SPOTS), new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow, SPOTS)];
    for (const q of this.spots) {
      q.setColorAt(0, this.tint.set('#ffffff'));
      q.frustumCulled = false;
      q.count = 0;
      scene.add(q);
    }
    const [near, far] = [flat(0.62, 0.11), flat(1, 0.1)];
    for (let i = 0; i < LANDINGS; i++) {
      const root = new Group();
      const aim = new Mesh(near, paint('#ffffff', 0.95, 2));
      const edge = new Mesh(far, paint('#ffffff', 0.8, 2));
      const prize = new Mesh(lib.props.get('pan')!, this.toy);
      aim.position.y = edge.position.y = 0.036;
      aim.renderOrder = edge.renderOrder = 3;
      root.add(aim, edge, prize);
      root.visible = false;
      scene.add(root);
      this.landings.push({ root, aim, edge, prize });
    }
    for (let i = 0; i < FLOORS; i++) {
      const root = new Group();
      const tiles = Array.from({ length: WEDGES }, (_, n) => {
        const t = new Mesh(new CircleGeometry(1, 5, (n / WEDGES) * TAU, TAU / WEDGES).rotateX(-Math.PI / 2), paint('#ffffff', 0.4, 1));
        t.position.y = 0.03;
        t.renderOrder = 2;
        root.add(t);
        return t;
      });
      const ball = new Mesh(lib.props.get('disco')!, this.toy);
      root.add(ball);
      root.visible = false;
      scene.add(root);
      this.floors.push({ root, tiles, ball, shown: 0 });
    }
    this.ropes = new Ropes(scene, this.signals, fx, lib.props.get('cup') ?? lib.props.get('plunger')!, this.toy);
  }

  clear(): void {
    this.signals.clear();
    this.ropes.clear();
    for (const [key, c] of this.costumes) this.undress(key, c);
  }

  update(dt: number, world: WorldView, calm: boolean, tall: (slot: number) => number, me: number | null = null): void {
    this.time += dt;
    for (const n of this.signals.notes) {
      // A held note, drawn as where it has got to.
      const [was, now] = [n.t, n.t + dt];
      for (const [at, d] of [[0, 1.1], [0.09, 2.6], [0.19, 4.2]] as const) if (was <= at && now > at) this.fx.ring(n.x + cos(n.a) * d, n.y + sin(n.a) * d, 0.6 + d * 0.36, '#ff8ab8', 0.34, 0.7 + n.z);
    }
    this.signals.update(dt);
    this.light(world, dt, calm);
    this.drains(world);
    this.dance(world, dt, calm);
    this.ropes.update(dt, world, me, calm);
    this.dress(world, dt, calm, tall);
  }

  /* ---------- deliveries ---------- */

  private light(world: WorldView, dt: number, calm: boolean): void {
    let [n, s] = [0, 0];
    const put = (x: number, y: number, z: number, tier: Rarity, wide: number, high: number, k: number) => {
      if (n >= BEAMS) return;
      this.beams.setMatrixAt(n, pane(this.m, wide, high, x, y, z + 0.03));
      this.beams.setColorAt(n++, this.tint.set(RARITY[tier].color).multiplyScalar(k));
    };
    for (const t of world.things ?? []) {
      const id = thingSpec(t.kind).weapon;
      const floor = t.ground ?? 0;
      if (!id || t.fuse > 0 || t.thrown || t.z - floor > 1) continue;
      const tier = weapon(id).rarity;
      const [high, bright] = SHINE[tier];
      if (s < SPOTS) {
        const wide = (0.5 + high * 0.09) * (calm ? 1 : 1 + 0.05 * sin(this.time * 3.2 + t.id));
        this.spots.forEach((q, i) => {
          this.m.makeScale(i ? wide * 2.5 : wide, 1, i ? wide * 2.5 : wide).setPosition(t.x, floor + 0.034 - i * 0.008, t.y);
          q.setMatrixAt(s, this.m);
          q.setColorAt(s, this.tint.set(RARITY[tier].color));
        });
        s++;
      }
      put(t.x, t.y, floor, tier, 0.75 + high * 0.2, high, bright * (calm ? 1 : 0.9 + 0.1 * sin(this.time * 4 + t.id)));
      if (!calm && random() < dt * high * 5) this.fx.emit('spark', t.x + (random() - 0.5) * 0.7, t.y + (random() - 0.5) * 0.7, floor + 0.2 + random() * high, { vz: 0.9, g: 0, life: 0.6, size: 0.06, color: RARITY[tier].color });
    }
    for (const q of this.spots) {
      q.count = s;
      q.instanceMatrix.needsUpdate = true;
      if (q.instanceColor) q.instanceColor.needsUpdate = true;
    }
    this.landings.forEach((l, i) => {
      const b = this.signals.beacons[i];
      l.root.visible = !!b;
      if (!b) return;
      const k = max(0, min(1, b.left / b.of));
      const fine = b.rarity === 'epic' || b.rarity === 'legendary';
      l.root.position.set(b.x, b.z, b.y);
      for (const q of [l.aim, l.edge]) (q.material as MeshBasicMaterial).color.set(b.color);
      l.aim.scale.setScalar(fine ? 1.3 : 1);
      // Closing in. When it gets there, so does the delivery.
      l.edge.scale.setScalar(0.62 + k * (fine ? 2.4 : 1.4));
      (l.edge.material as MeshBasicMaterial).opacity = 0.35 + 0.55 * (1 - k);
      const on = min(1, (b.of - b.left) * 5);
      const pulse = calm ? 1 : 0.8 + 0.2 * sin(this.time * (fine ? 13 : 9));
      put(b.x, b.y, b.z, b.rarity, (fine ? 1.9 : 1.1) * on, fine ? 3.6 : 2.2, (fine ? 1.5 : 0.95) * pulse);
      // What it is, for the ones worth running towards.
      l.prize.visible = fine;
      if (fine) {
        const geo = this.lib.props.get(b.id);
        if (geo && l.prize.geometry !== geo) l.prize.geometry = geo;
        l.prize.position.set(0, 1.7 + (calm ? 0 : sin(this.time * 3) * 0.12), 0);
        l.prize.rotation.y = calm ? audience.yaw : this.time * 2.2;
        l.prize.scale.setScalar(1.5 * on);
        if (!calm && random() < dt * 26) this.fx.emit('spark', b.x + (random() - 0.5) * 1.4, b.y + (random() - 0.5) * 1.4, b.z + random() * 2.6, { vz: -1.2, g: 0, life: 0.5, size: 0.08, color: b.color });
      }
    });
    this.beams.count = n;
    this.beams.instanceMatrix.needsUpdate = true;
    if (this.beams.instanceColor) this.beams.instanceColor.needsUpdate = true;
  }

  /* ---------- the road ---------- */

  private drains(world: WorldView): void {
    const map = world.things ? (world.map ?? null) : null;
    if (map !== this.map) {
      this.map = map;
      for (const h of this.holes.splice(0)) this.scene.remove(h.lid, h.hole);
      for (const [x, y, z = 0] of map?.holes ?? []) {
        const lid = new Mesh(this.lib.props.get('lid')!, this.iron);
        const hole = new Mesh(this.lib.props.get('hole')!, this.iron);
        lid.position.set(x, z + (z ? 0.012 : 0.006), y);
        hole.position.set(x, z + (z ? 0.018 : 0.012), y);
        lid.receiveShadow = hole.receiveShadow = true;
        this.scene.add(lid, hole);
        this.holes.push({ x, y, lid, hole });
      }
    }
    for (const h of this.holes) {
      h.hole.visible = world.zones.some(([, k, x, y]) => ZONE_KINDS[k] === 'hole' && hypot(x / 100 - h.x, y / 100 - h.y) < 0.3);
      h.lid.visible = !h.hole.visible;
    }
  }

  private dance(world: WorldView, dt: number, calm: boolean): void {
    const on = world.zones.filter(([, k]) => ZONE_KINDS[k] === 'party');
    const beat = calm ? 0 : floor(this.time * 2);
    this.floors.forEach((f, i) => {
      const z = on[i];
      f.shown = max(0, min(1, f.shown + (z ? dt * 6 : -dt * 4)));
      f.root.visible = f.shown > 0.01;
      if (z) f.root.position.set(z[2] / 100, (z[6] ?? 0) / 100, z[3] / 100);
      if (!f.root.visible) return;
      const r = z ? z[4] / 100 : 3;
      f.tiles.forEach((t, n) => {
        t.scale.setScalar(r * f.shown);
        const m = t.material as MeshBasicMaterial;
        m.color.copy(TILES[(n + beat) % TILES.length]!);
        m.opacity = 0.42 * f.shown;
      });
      f.ball.position.set(0, 2.7 + (1 - f.shown) * 2, 0);
      f.ball.rotation.y = calm ? 0 : this.time * 2.4;
      f.ball.scale.setScalar(1.7);
      if (!z || calm || random() > dt * 24) return;
      const a = random() * TAU;
      const q = random() * r;
      this.fx.emit('spark', z[2] / 100 + cos(a) * q, z[3] / 100 + sin(a) * q, (z[6] ?? 0) / 100 + 0.1, { vz: 1.8, g: 0, life: 0.5, size: 0.08, color: `#${TILES[floor(random() * TILES.length)]!.getHexString()}` });
    });
  }

  /* ---------- what things are wearing ---------- */

  private dress(world: WorldView, dt: number, calm: boolean, tall: (slot: number) => number): void {
    for (const c of this.costumes.values()) c.seen = false;
    for (const t of world.things ?? []) {
      if (t.floating || t.alive) this.wear(`t${t.id}`, t, thingSpec(t.kind).height, thingSpec(t.kind).radius, dt, calm);
      this.weather(t, dt, calm);
    }
    for (const o of world.owls) {
      if (!o.floating || o.dead > 0) continue;
      const c = this.costume(`o${o.slot}`);
      this.fly(c, o, tall(o.slot) * 0.9, calm);
      c.eyes[0].visible = c.eyes[1].visible = false;
    }
    for (const [key, c] of this.costumes) if (!c.seen) this.undress(key, c);
  }
  private costume(key: string): Costume {
    let c = this.costumes.get(key);
    if (!c) {
      const root = new Group();
      const balloons = new Mesh(this.lib.props.get('balloons')!, this.toy);
      const eye = this.lib.props.get('eye')!;
      const eyes = [new Mesh(eye, this.toy), new Mesh(eye, this.toy)] as const;
      balloons.castShadow = true;
      root.add(balloons, ...eyes);
      this.scene.add(root);
      this.costumes.set(key, (c = { root, balloons, eyes, roll: random() * TAU, seen: true }));
    }
    c.seen = true;
    return c;
  }
  private undress(key: string, c: Costume): void {
    this.scene.remove(c.root);
    this.costumes.delete(key);
  }
  private fly(c: Costume, at: Pick<OwlView, 'x' | 'y' | 'z'>, top: number, calm: boolean): void {
    c.root.position.set(at.x, at.z, at.y);
    c.balloons.visible = true;
    c.balloons.position.set(0, top, 0);
    c.balloons.rotation.set(calm ? 0 : sin(this.time * 1.9 + c.roll) * 0.12, this.time * 0.4 + c.roll, calm ? 0 : cos(this.time * 1.6) * 0.1);
  }
  private wear(key: string, t: ThingView, height: number, radius: number, dt: number, calm: boolean): void {
    const c = this.costume(key);
    this.fly(c, t, height, calm);
    c.balloons.visible = !!t.floating;
    // Pupils are loose. The faster it moves, the more they rattle.
    c.roll += dt * (calm ? 0 : 3 + hypot(t.vx, t.vy) * 2.4);
    const size = min(1.5, 0.75 + radius * 0.6);
    const out = min(0.62, radius * 0.72) + 0.06;
    const gap = 0.2 * size;
    c.eyes.forEach((e, i) => {
      const s = i ? 1 : -1;
      e.visible = !!t.alive;
      e.scale.setScalar(size);
      // Side by side, on the side that faces the room.
      e.position.set(cos(audience.yaw) * out + s * gap * sin(audience.yaw), min(height * 0.78, 1.5), sin(audience.yaw) * out - s * gap * cos(audience.yaw));
      e.rotation.set(-0.35, audience.yaw, c.roll * (i ? 1 : -1.13), 'YXZ');
    });
  }
  /** Fire, current and offence. */
  private weather(t: ThingView, dt: number, calm: boolean): void {
    const { fx } = this;
    if (!t.burning && !t.live && !t.alarm) return;
    const { radius, height } = thingSpec(t.kind);
    const r = min(1, radius);
    if (t.burning) {
      if (random() < dt * 40) fx.flame(t.x + (random() - 0.5) * r * 1.5, t.y + (random() - 0.5) * r * 1.5, t.z + random() * height * 0.7, 0.3 + random() * 0.35);
      if (random() < dt * 4) fx.smoke(t.x, t.y, t.z + height);
    }
    if (t.live && random() < dt * (calm ? 4 : 12)) fx.sparks(t.x + (random() - 0.5) * r * 2, t.y + (random() - 0.5) * r * 2, t.z + random() * height, 3, '#9fe6ff', 2.8);
    if (t.alarm && !calm && sin(this.time * 14) > 0.6 && random() < dt * 40) for (const s of [-1, 1]) fx.emit('spark', t.x + s * 1.1, t.y + 0.4, t.z + 0.55, { vz: 0.3, g: 0, life: 0.16, size: 0.3, color: '#ff9a45' });
  }
}
