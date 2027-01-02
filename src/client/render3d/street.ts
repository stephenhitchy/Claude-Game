import {
  AdditiveBlending, BoxGeometry,
  type BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight,
  type Scene, Shape, ShapeGeometry, type Texture, Vector3,
} from 'three';
import { ARENA } from '../../shared/sim/arena.ts';
import { MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { ROOTED, thingSpec, type Placed, type ThingKind } from '../../shared/sim/chaos/things.ts';
import { BigDuck } from './bigDuck.ts';
import { CAR_PAINT, carPaint } from '../carPaint.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { TAKE } from '../../shared/sim/chaos/reach.ts';
import { weapon } from '../../shared/sim/chaos/weapons.ts';
import { TAXI } from '../../shared/sim/lastSlice.ts';
import { GRUDGES } from '../../shared/sim/chaos/goose.ts';
import { ZONE_KINDS } from '../../shared/sim/round.ts';
import type { WorldView } from '../net/game.ts';
import type { ThingView } from '../net/things.ts';
import type { Look } from '../../shared/looks.ts';
import type { Quality } from '../stageTypes.ts';
import { type Heap, Heaps } from './clarity.ts';
import { Extras } from './extras.ts';
import { Fittings, midnight } from './fittings.ts';
import { Pads } from './pads.ts';
import { type Fx, pane, smudge } from './fx.ts';
import { glint, LURE } from './lure.ts';
import { Placard } from './placard.ts';
import { chopped } from './chop.ts';
import { dropShadow, lean, throwShadow } from './lean.ts';
import { type Library, PLACES } from './library.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';
import { awayGeometry, districtGeometry, floorGeometry, partGeometry, slabGeometry, standIn } from './terrain.ts';
import type { GigEvent } from '../gigs.ts';
import { running } from '../../shared/sim/movement.ts';
import { Rigs } from './rigs.ts';
import { Spectacle } from './spectacle.ts';
import { settled } from './slabs.ts';
import { Vip } from './vip.ts';

/** Tall enough to hide behind, so these open up around you. */
const TALL = new Set<ThingKind>(['tree', 'fountain', 'truck', 'newsstand', 'vending', 'lamp', 'sign', 'dumpster', 'fridge', 'loo']);
const SIGNS = ['PIZZA', 'SING', 'ROOMS'];
/** Weapons with a handle. They lie down on the road, and swing. The rest stand up. */
export const LONG: ReadonlySet<string> = new Set(['pan', 'bat', 'plunger', 'mic', 'umbrella', 'maul']);
/** Drawn by whoever knows what they are (fame.ts). */
const ELSEWHERE: ReadonlySet<string> = new Set(['arrow', 'bees', 'chopper']);
const CART = 1.36;
/** The same, for somewhere to sit. */
const CHAIR = 1.3;
/** Bigger than you thought. They always are. */
const GOOSE_SIZE = 1.22;
const LAMP_LIGHT = '#ffc070';
/** The buildings, as their shadows see them: x, z, width, depth, height. Must match scripts/models/city.ts. */
const BLOCKS = [[0.35, -3.9, 4.9, 3.9, 3.35], [9.55, -3.9, 4, 3.9, 4.35], [13.95, -3.9, 4.05, 3.9, 3.2], [-3.9, 0.35, 3.9, 4.5, 3.75], [-3.9, 4.85, 3.9, 4.5, 3], [-3.9, 9.35, 3.9, 3.65, 2.8], [-4.4, -4.4, 4.4, 4.4, 8.4]] as const;
const STRIP_BLOCKS = [[18.15, -3.9, 7.3, 3.9, 3.9], [25.6, -3.6, 4.4, 3.6, 2.6], [-3.9, 13.2, 3.9, 7.1, 3.5]] as const;
const TAU = Math.PI * 2;
const GLOWS = ['#ffc84a', '#b56bff', '#5fd6ff', '#ffb52e'].map((c) => new Color(c));
const SPARKLE = ['#fff0b0', '#e2b8ff', '#c9f4ff', '#ffe9a0'];
/**
 * What a pickup is made of, best first: 0 is a token, 1 a chip worth three.
 * Diamonds (2) and feathers (3) are never lying about. Those live in a ring.
 */
export function change(v: number): number[] {
  const out: number[] = [];
  for (const [kind, worth] of [[1, 3], [0, 1]] as const) for (; v >= worth; v -= worth) out.push(kind);
  return out.length ? out : [0];
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);

const height0 = (k: ThingKind): number => thingSpec(k).height;
/** One object in the street: its mesh, and what it was last frame. */
interface Prop {
  mesh: Mesh;
  key: string;
  own: ToyMaterial | null;
  /** Rolling and tumbling, kept here because the server only sends one angle. */
  roll: number;
  /** Shaking from something nearby, dying down. */
  rattle: number;
  dust: number;
  /** Where it was, for things that have to be seen to turn. */
  lx?: number;
  ly?: number;
  /** Seconds since it broke. */
  age: number;
  /** Something that comes and goes with the building has been drawn at least once. */
  met?: boolean;
  shown: number;
  /** A weapon with nobody holding it: how far it has got off the ground, and its bright edge. */
  up?: number;
  edge?: Mesh;
  /** What it has to say for itself. */
  sign?: Placard;
}
interface Flight {
  x: number;
  y: number;
  z: number;
  to: number;
  t: number;
  v: number;
  prize?: boolean;
}

/** Classic's fixed scenery, described the way Mayhem describes things. */
const CLASSIC: readonly ThingView[] = ARENA.solids.map((s, id) => {
  const rect = s.kind === 'rect';
  return {
    id: 1000 + id, kind: s.prop, x: rect ? s.x + s.w / 2 : s.x, y: rect ? s.y + s.d / 2 : s.y, z: 0, a: 0, fixed: true, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0,
  };
});
/** Every lamp on any street, once each: the bigger ones have the smaller one's. */
export const LAMPS = [...new Map([...MAPS.strip.layout, ...MAPS.district.layout, ...MAPS.penthouse.layout, ...MAPS.canal.layout, ...MAPS.mine.layout, ...MAPS.forest.layout, ...MAPS.manor.layout, ...MAPS.site.layout, ...MAPS.airport.layout, ...MAPS.desert.layout, ...MAPS.casino.layout, ...MAPS.yard.layout].filter((p) => p.kind === 'lamp').map((p) => [`${p.x.toFixed(1)},${p.y.toFixed(1)}`, p])).values()];
export const lampsOf = (map: StreetMap): ReadonlySet<string> => new Set(map.layout.filter((p) => p.kind === 'lamp').map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`));
/** An untouched street, for the lobby. */

/** Everything on the street that is not an owl. */
export class Street {
  private readonly props = new Map<number, Prop>();
  private readonly near: ToyMaterial;
  /** Trees and the like: what opens up round you, and gets out of the way of the camera. */
  private readonly grown: ToyMaterial;
  /** Parked cars, one tin of paint each. */
  private readonly paint: Map<string, ToyMaterial>;
  private readonly tall: ToyMaterial;
  /** A window in a place that has no art yet. Once it has, the art knows what glass looks like. */
  private readonly window = new MeshStandardMaterial({ color: '#a9c6d4', transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false });
  /** Wreckage, from just now to a while ago. */
  private readonly ash: ToyMaterial[];
  private readonly soft: Texture;
  private readonly lamps: Array<{ x: number; y: number; z: number; pool: Mesh; on: number; here: boolean }> = [];
  /** Real light is dear, so four of them go round the lamps nearest the camera. */
  private readonly bright: Array<{ light: PointLight; at: { x: number; y: number; z: number; on: number } | null; k: number }> = [];
  /** Where the camera is looking. */
  readonly focus = { x: 9, y: 6.5 };
  map: StreetMap = MAPS.corner;
  private strip: Group | null = null;
  private edge: Object3D | null = null;
  /** The corner and everything on it. */
  private town: Group | null = null;
  /** Everywhere else, built the first time somebody goes there. */
  private readonly places = new Map<string, Group>();
  private readonly landmark: ToyMaterial[] = [];
  /** One, three, five, ten. */
  private readonly money: Array<{ v: number; mesh: InstancedMesh; n: number }>;
  private readonly beams: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly vip: Vip;
  /** What has been done to it all: balloons, eyes, beams, holes. */
  readonly extras: Extras;
  private readonly pads: Pads;
  private readonly rigs: Rigs;
  private readonly spectacle: Spectacle;
  private readonly fittings: Fittings;
  private readonly flights: Flight[] = [];
  private readonly gather = new Heaps();
  /** Money that landed on other money is drawn as one heap. What it is worth does not change. */
  heaped = true;
  /** What is lying about, as drawn. */
  heaps: readonly Heap[] = [];
  private readonly where = new Map<number, [number, number, number, number]>();
  private readonly water: Mesh[] = [];
  private readonly spouts: Mesh[] = [];
  private readonly wetFor = new Map<number, number>();
  private readonly lane: Mesh;
  private readonly arrows: InstancedMesh;
  private readonly taxi: { mesh: Mesh; own: ToyMaterial };
  private readonly ember = new PointLight('#ff8a3c', 0, 7, 1.5);
  private readonly dummy = new Object3D();
  private readonly m = new Matrix4();
  private readonly v = new Vector3();
  private time = 0;
  /** Lamps that are out, by position. */
  readonly dark = new Set<string>();

  constructor(
    private readonly scene: Scene,
    private readonly lib: Library,
    private readonly fx: Fx,
  ) {
    this.near = toyMaterial({ mains: true, rim: 0.28, airy: true });
    this.grown = toyMaterial({ mains: true, rim: 0.28, cutaway: true, airy: true });
    this.paint = new Map(CAR_PAINT.map((c) => [c, toyMaterial({ mains: true, rim: 0.28, accent: c })]));
    this.tall = toyMaterial({ mains: true, rim: 0.28, cutaway: true });
    this.ash = [0.05, 0.3, 0.55, 0.75, 0.88].map((k) => {
      const m = toyMaterial({ rim: 0.12 * (1 - k * 0.6) });
      m.toy.uSoot.value = 0.18 + k * 0.12;
      m.toy.uDrain.value = k;
      return m;
    });
    this.soft = smudge(0, 1.7);
    this.city(lib.city);

    const flat = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (const s of LAMPS) {
      const pool = new Mesh(flat, new MeshBasicMaterial({ map: this.soft, color: LAMP_LIGHT, transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      pool.position.set(s.x, (s.z ?? 0) + 0.02, s.y);
      pool.scale.set(3.1, 1, 3.1);
      scene.add(pool);
      this.lamps.push({ x: s.x, y: s.y, z: s.z ?? 0, pool, on: 1, here: s.x < MAPS.corner.w && s.y < MAPS.corner.d });
    }
    for (let i = 0; i < 4; i++) {
      const light = new PointLight(LAMP_LIGHT, 0, 8.5, 1.35);
      scene.add(light);
      this.bright.push({ light, at: null, k: 0 });
    }
    scene.add(this.ember);

    const loot = (this.gilt = toyMaterial({ rim: 0.7 }));
    loot.toy.uGlow.value = 1;
    this.money = ([[1, 'token', 110], [3, 'chip', 36], [5, 'gem', 14], [10, 'plume', 6]] as const).map(([v, name, max]) => {
      const full = lib.props.get(name)!;
      const mesh = new InstancedMesh(lean(full, name === 'token' ? 0.021 : 0.026, true), loot, max);
      mesh.castShadow = true;
      throwShadow(mesh, lean(full, 0.07));
      return { v, mesh, n: 0 };
    });
    // A little light over anything worth fighting about.
    // One soft pane each is enough, as long as it turns to face you (`pane` in `fx.ts`).
    const shaft = new PlaneGeometry(1.3, 3.1, 12, 8).translate(0, 1.5, 0).rotateY(Math.PI / 4);
    const wide = new PlaneGeometry(1.3, 3.1, 12, 8).attributes.position!;
    shaft.setAttribute('color', new Float32BufferAttribute(Array.from({ length: wide.count }, (_, i) => {
      const [u, k] = [wide.getX(i) / 0.65, wide.getY(i) / 3.1 + 0.5];
      const lit = Math.cos((Math.PI / 2) * Math.min(1, Math.abs(u) / (0.5 + k * 0.5))) ** 2 * (1 - k) ** 1.3;
      return [lit, lit, lit];
    }).flat(), 3));
    this.vip = new Vip(scene, lib, fx, shaft);
    this.extras = new Extras(scene, lib, fx, shaft, this.soft);
    this.pads = new Pads(scene, fx, shaft, this.soft);
    this.rigs = new Rigs(scene, fx, (id) => this.art.get(this.map.id)?.props.get(id) ?? null);
    this.fittings = new Fittings(scene, fx, (id) => this.art.get(this.map.id)?.props.get(id) ?? null);
    this.spectacle = new Spectacle(scene, lib, fx);
    this.beams = new InstancedMesh(shaft, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }), 12);
    this.halos = new InstancedMesh(flat, new MeshBasicMaterial({ map: this.soft, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 80);
    for (const i of [...this.money.map((q) => q.mesh), this.beams, this.halos]) {
      i.frustumCulled = false;
      i.count = 0;
      scene.add(i);
    }

    const pond = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
    const p = pond.attributes.position!;
    for (let i = 1; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const r = 0.92 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5);
      p.setXYZ(i, Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    const jet = new CylinderGeometry(0.42, 0.17, 2.6, 14, 1, true).translate(0, 1.3, 0);
    for (let i = 0; i < 6; i++) {
      const w = new Mesh(pond, new MeshStandardMaterial({ color: '#31539c', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }));
      w.visible = false;
      w.position.y = 0.022;
      this.water.push(w);
      const s = new Mesh(jet, new MeshStandardMaterial({ color: '#cfeaff', roughness: 0.1, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false }));
      s.visible = false;
      this.spouts.push(s);
      scene.add(w, s);
    }

    this.lane = new Mesh(flat, new MeshBasicMaterial({ color: '#ffb22e', transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }));
    this.lane.scale.set(this.map.w / 2, 1, TAXI.halfWidth + 0.1);
    this.lane.visible = false;
    const chev = new Shape();
    chev.moveTo(0, -0.42);
    chev.lineTo(0.28, -0.42);
    chev.lineTo(0.7, 0);
    chev.lineTo(0.28, 0.42);
    chev.lineTo(0, 0.42);
    chev.lineTo(0.42, 0);
    this.arrows = new InstancedMesh(new ShapeGeometry(chev).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0.8, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }), 12);
    this.arrows.frustumCulled = false;
    this.arrows.count = 0;
    const own = toyMaterial({ mains: true, rim: 0.3 });
    this.taxi = { mesh: new Mesh(lib.props.get('taxi')!, own), own };
    this.taxi.mesh.castShadow = true;
    this.taxi.mesh.visible = false;
    scene.add(this.lane, this.arrows, this.taxi.mesh);
  }

  private city(g: Group): void {
    this.town = g;
    this.build(g);
    this.edge = g.getObjectByName('edge') ?? null;
    for (const [x, z, w, d, h] of BLOCKS) this.cast(x, z, w, d, h, g);
  }
  /** Whole buildings cast from plain boxes. Nobody can tell, and it halves the shadow pass. */
  private cast(x: number, z: number, w: number, d: number, h: number, to: Object3D): void {
    const b = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    b.position.set(x + w / 2, h / 2, z + d / 2);
    b.castShadow = true;
    to.add(b);
  }
  private build(g: Group): void {
    const plain = toyMaterial({ mains: true, rim: 0.16 });
    // Ground a step darker than the birds, so the birds win.
    const flat = toyMaterial({ mains: true, rim: 0.02 });
    flat.color.set('#c2b9d2');
    const far = toyMaterial({ mains: true, rim: 0, far: true });
    let duck: Mesh | null = null;
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.material = o.name.endsWith('ground') ? flat : o.name === 'skyline' || o.name === 'strip_far' ? far : plain;
      if (o.name === 'landmark') {
        const m = toyMaterial({ mains: true, rim: 0.16 });
        o.material = m;
        this.landmark.push(m);
      }
      o.castShadow = o.name === 'pizza' || o.name === 'edge' || o.name === 'strip_edge';
      o.receiveShadow = true;
      if (o.name === 'strip_duck') {
        duck = o;
        return;
      }
      o.matrixAutoUpdate = false;
      o.updateMatrix();
    });
    if (duck) this.mascot = new BigDuck(duck, g);
    // The ground is one model as big as the map. Nobody has ever been able to see all of it.
    for (const o of [...g.children]) if (o instanceof Mesh && o.name.endsWith('ground')) {
      const pieces = chopped(o);
      if (pieces.length < 2) continue;
      g.remove(o);
      g.add(...pieces);
    }
    this.scene.add(g);
  }
  /** The duck on the casino, wherever it has got to. */
  mascot: BigDuck | null = null;

  /** Point lights cost every pixel something, so slower machines keep only the painted pools. */
  setQuality(q: Quality): void {
    for (const l of this.bright) l.light.visible = q !== 'low';
    this.ember.visible = q === 'high';
  }

  update(dt: number, world: WorldView, calm: boolean, above = Infinity): void {
    this.van = world.van ?? null;
    this.mascot?.update(dt, world.things?.find((t) => t.kind === 'statue') ?? null, calm, this.fx);
    if (!this.van) this.vault.phase = -1;
    this.time += dt;
    const { time } = this;
    // One tube is on its way out. It buzzes off for a moment every few seconds.
    const p = time % 7.3;
    const off = !calm && ((p > 5.1 && p < 5.2) || (p > 5.32 && p < 5.75) || (p > 5.82 && p < 5.88));
    for (const m of this.landmark) m.toy.uGlow.value = off ? 0.45 : 1;
    this.dance.toy.uGlow.value = calm ? 1 : 0.9 + 0.5 * Math.max(0, Math.sin(time * Math.PI * 2.1));

    const list = world.things ?? CLASSIC;
    const seen = new Set<number>();
    const { dark } = this;
    dark.clear();
    for (const t of list) {
      seen.add(t.id);
      this.prop(t, dt, calm, above);
      if (t.kind !== 'lamp') continue;
      // Its light stays where it was planted, so a lamp that has gone anywhere leaves the dark behind.
      const at = this.map.layout[t.id] ?? t;
      if (t.broken || !t.fixed || Math.hypot(at.x - t.x, at.y - t.y) > 0.1) dark.add(`${at.x.toFixed(1)},${at.y.toFixed(1)}`);
    }
    for (const [id, q] of this.props) if (!seen.has(id)) this.drop(id, q);
    this.now = world.tick ?? 0;
    const out = midnight(world.map, this.now);
    for (const l of this.lamps) {
      const lit = !out && l.here && !dark.has(`${l.x.toFixed(1)},${l.y.toFixed(1)}`);
      l.on += ((lit ? this.power(l.x, l.y) : 0) - l.on) * Math.min(1, dt * 24);
      l.pool.visible = l.on > 0.01;
      (l.pool.material as MeshBasicMaterial).opacity = 0.24 * l.on;
    }
    this.shine(dt);
    this.loot(world, dt, calm);
    this.pads.update(dt, world, calm, above);
    this.rigs.update(world, dt, calm);
    this.fittings.update(world, dt, calm);
    this.spectacle.update(world, dt, calm);
    this.zones(world, dt, calm);
    this.warn(world, dt, calm);
  }

  /** Hand the four lights to the four nearest lamps. One that has to move goes out first. */
  private shine(dt: number): void {
    const far = (l: { x: number; y: number }) => Math.hypot(l.x - this.focus.x, l.y - this.focus.y);
    const near = this.lamps.filter((l) => l.here).toSorted((a, b) => far(a) - far(b)).slice(0, 4);
    for (const b of this.bright) {
      const stay = b.at !== null && near.includes(b.at as (typeof near)[number]);
      if (!stay && b.k < 0.03) {
        b.at = near.find((l) => !this.bright.some((o) => o.at === l)) ?? null;
        if (b.at) b.light.position.set(b.at.x, b.at.z + 2.45, b.at.y);
      }
      b.k += ((stay ? 1 : 0) - b.k) * Math.min(1, dt * 7);
      b.light.intensity = 7.5 * b.k * (b.at?.on ?? 0);
    }
  }

  /** One of this street's own tricks has gone off. */
  hear(e: GigEvent): void {
    this.rigs.hear(e);
    this.fittings.hear(e);
  }

  /** Change of street. The corner is always there; the rest of The Strip comes and goes round it. */
  setMap(map: StreetMap): void {
    this.map = map;
    const lit = lampsOf(map);
    for (const l of this.lamps) l.here = lit.has(`${l.x.toFixed(1)},${l.y.toFixed(1)}`);
    const big = !!map.strip;
    if (this.edge) this.edge.visible = !(big && this.strip);
    if (this.strip) {
      this.strip.visible = big;
      const edge = this.strip.getObjectByName('strip_edge');
      if (edge) edge.visible = map.id !== 'district';
    }
    if (this.town) this.town.visible = !map.away;
    if (map.away && !this.places.has(map.id)) this.places.set(map.id, this.elsewhere(map));
    for (const [id, g] of this.places) g.visible = id === map.id;
    this.rigs.setMap(map);
    this.fittings.setMap(map);
    this.lane.scale.x = map.w / 2;
    if (this.floors) this.scene.remove(this.floors);
    this.floors = null;
    const art = this.art.get(map.id);
    for (const [id, a] of this.art) a.group.visible = id === map.id;
    if (map.layout.some(settled)) {
      // The plain shapes are what is walked on. Once there is art they only throw the shadows.
      this.floors = new Mesh(floorGeometry(map), art ? this.unseen : this.tall);
      this.floors.castShadow = true;
      this.floors.receiveShadow = !art;
      this.floors.matrixAutoUpdate = false;
      this.scene.add(this.floors);
    }
    if (map.id === 'district') this.newTown ??= this.build2(map);
    if (this.newTown) this.newTown.visible = map.id === 'district';
    for (const g of [this.places.get(map.id), map.id === 'district' ? this.newTown : null]) if (g && art) for (const m of g.children as Mesh[]) {
      if (m.name === 'behind') m.material = this.unseen;
      else if (m.name !== 'lit') m.visible = false;
    }
    if (big && !this.strip) this.fetch();
    this.scout(map.id);
  }
  /** What a place really looks like, once it has arrived. */
  private readonly art = new Map<string, { group: Group; slabs: Map<string, BufferGeometry>; props: Map<string, BufferGeometry> }>();
  private readonly asked = new Set<string>();
  /** Casts, and is not there. */
  private readonly unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  /** Send for a place's art, now or ahead of time. Until it comes, it is boxes, and plays the same. */
  scout(id: string): void {
    if (!PLACES.has(id) || this.asked.has(id)) return;
    this.asked.add(id);
    this.lib.place(id).then(
      (file) => {
        const group = new Group();
        const slabs = new Map<string, BufferGeometry>();
        const props = new Map<string, BufferGeometry>();
        const flat = toyMaterial({ mains: true, rim: 0.02 });
        flat.color.set('#c2b9d2');
        const [plain, far] = [toyMaterial({ mains: true, rim: 0.16 }), toyMaterial({ mains: true, rim: 0, far: true })];
        for (const o of [...file.children]) {
          if (!(o instanceof Mesh)) continue;
          const part = o.name.slice(id.length + 1);
          if (part.startsWith('slab')) {
            slabs.set(part, o.geometry);
            continue;
          }
          if (part.startsWith('prop_')) {
            props.set(part.slice(5), o.geometry);
            continue;
          }
          const m = new Mesh(o.geometry, part === 'ground' ? flat : part === 'far' ? far : part === 'floors' || part === 'crane' ? this.tall : plain);
          m.receiveShadow = part !== 'far';
          m.castShadow = part === 'edge' || part === 'crane';
          m.matrixAutoUpdate = false;
          group.add(...chopped(m, part === 'far' ? 16 : 9));
        }
        this.scene.add(group);
        this.art.set(id, { group, slabs, props });
        this.setMap(this.map);
      },
      () => this.asked.delete(id),
    );
  }
  /** Nowhere near here. */
  private elsewhere(map: StreetMap): Group {
    const g = new Group();
    const { ground, behind, far } = awayGeometry(map);
    const flat = toyMaterial({ mains: true, rim: 0.02 });
    flat.color.set('#c2b9d2');
    for (const [name, shape, material] of [['ground', ground, flat], ['behind', behind, toyMaterial({ mains: true, rim: 0.16 })], ['far', far, toyMaterial({ mains: true, rim: 0, far: true })]] as const) {
      const m: Mesh = new Mesh(shape, material);
      m.name = name;
      m.receiveShadow = shape !== far;
      m.castShadow = shape === behind;
      m.matrixAutoUpdate = false;
      g.add(m);
    }
    this.scene.add(g);
    return g;
  }
  /** Every floor that stays where it is. */
  private floors: Mesh | null = null;
  /** The District's ground and what is behind it, as boxes, and the part of the dance floor that lights up. */
  private newTown: Group | null = null;
  private readonly dance = toyMaterial({ mains: true, rim: 0.02 });
  private build2(map: StreetMap): Group {
    const g = new Group();
    const { ground, behind, lit } = districtGeometry(map);
    const flat = toyMaterial({ mains: true, rim: 0.02 });
    flat.color.set('#c2b9d2');
    for (const [name, shape, material] of [['ground', ground, flat], ['behind', behind, toyMaterial({ mains: true, rim: 0.16 })], ['lit', lit, this.dance]] as const) {
      const m: Mesh = new Mesh(shape, material);
      m.name = name;
      m.receiveShadow = true;
      m.castShadow = shape === behind;
      m.matrixAutoUpdate = false;
      g.add(m);
    }
    this.scene.add(g);
    return g;
  }
  /** Bring the other half in early, so it is there when it is needed. */
  fetch(): void {
    if (this.fetching) return;
    this.fetching = true;
    this.lib.strip().then(
      (g) => {
        this.strip = g;
        this.build(g);
        for (const [x, z, w, d, h] of STRIP_BLOCKS) this.cast(x, z, w, d, h, g);
        this.setMap(this.map);
      },
      () => (this.fetching = false),
    );
  }
  private fetching = false;
  private now = 0;
  private van: WorldView['van'] = null;

  private geometry(t: ThingView): string {
    const placed = t.id < this.map.layout.length ? this.map.layout[t.id] : null;
    if (t.kind === 'window') return t.broken ? 'window_x' : '';
    if (placed?.size) return (t.broken && !placed.gives) || settled(placed) ? '' : `slab ${this.map.id} ${t.id}${this.art.has(this.map.id) ? ' art' : ''}`;
    if (t.kind === 'sign') return `sign${Math.max(0, SIGNS.indexOf(placed?.text ?? 'PIZZA'))}`;
    // What a place calls a lamp is its own business.
    const local = this.art.get(this.map.id)?.props;
    const name = t.broken && (local?.has(`${t.kind}_x`) || this.lib.props.has(`${t.kind}_x`)) ? `${t.kind}_x` : t.kind === 'flytrap' && this.rigs.shut.has(t.id) ? 'flytrap_shut' : t.kind === 'dog' && !((t.mode ?? 0) & 7) ? 'dog_asleep' : t.kind;
    return local?.has(name) ? `${this.map.id}:${name}` : name;
  }
  /** The local version, the usual version, or a box until one of them gets here. */
  private model(geo: string): BufferGeometry | null {
    const at = geo.indexOf(':');
    if (at > 0) return this.art.get(geo.slice(0, at))!.props.get(geo.slice(at + 1))!;
    return this.lib.props.get(geo) ?? standIn(geo.replace(/_(x|shut|asleep)$/, '') as ThingKind);
  }
  private prop(t: ThingView, dt: number, calm: boolean, above: number): void {
    if (t.kind === 'statue' || ELSEWHERE.has(t.kind)) return;
    const geo = this.geometry(t);
    let q = this.props.get(t.id);
    if (!geo) {
      if (q) this.drop(t.id, q);
      return;
    }
    const special = t.kind === 'taxi' || t.kind === 'van' || t.fuse > 0 || t.left !== undefined;
    const key = `${geo}${special ? '!' : ''}`;
    if (!q || q.key !== key) {
      if (q) this.drop(t.id, q);
      const land = t.id < this.map.layout.length ? this.map.layout[t.id]! : null;
      const made = land?.size ? this.art.get(this.map.id)?.slabs.get(`slab_${t.id}`) : null;
      const g = made ?? (land?.size ? slabGeometry(land) : t.kind === 'post' || t.kind === 'plank' ? partGeometry(t.kind, thingSpec(t.kind).height) : this.model(geo));
      if (!g) return;
      const own = special ? toyMaterial({ mains: true, rim: 0.3 }) : null;
      const mesh: Mesh = new Mesh(g, own ?? (!made && land?.look === 'glass' ? this.window : t.broken && t.kind !== 'window' ? this.ash[0]! : land?.size || t.kind === 'post' ? this.tall : TALL.has(t.kind) ? this.grown : t.kind === 'car' ? this.paint.get(carPaint(t.id))! : this.near));
      mesh.castShadow = t.kind !== 'window' && t.kind !== 'peel';
      mesh.receiveShadow = true;
      if (made) throwShadow(mesh, slabGeometry(land!));
      this.scene.add(mesh);
      this.props.set(t.id, (q = { mesh, key, own, roll: 0, rattle: 0, dust: 0, age: 0, shown: t.id >= 100 && t.id < 1000 ? 0 : 1 }));
    }
    const { mesh } = q;
    const placed = t.id < this.map.layout.length ? this.map.layout[t.id]! : null;
    q.shown += (1 - q.shown) * Math.min(1, dt * 16);
    const size = (t.giant ? 1.7 : 1) * q.shown;
    mesh.scale.setScalar(size);
    mesh.position.set(t.x, t.z, t.y);
    mesh.rotation.set(0, 0, 0);
    if (placed?.path?.loop) this.trundle(q, t, dt, calm);
    if (placed?.turns || (placed?.opens?.turns && t.broken)) {
      const go = (t.broken ? placed.opens?.turns ?? placed.turns ?? 0 : placed.turns ?? 0) * (running(placed, this.now) ? 1 : 0);
      mesh.rotation.y = -(q.roll = (q.roll + go * dt) % (Math.PI * 2));
      return;
    }
    if (placed?.gives && !placed.opens) return this.gate(q, t, placed, dt, calm);
    if (placed?.size) return void (q.rattle = 0);
    if (t.kind === 'window') return this.pane(mesh, placed!);
    if (t.broken && !q.own) {
      // It was in colour when it broke. It is scenery now.
      q.age += dt;
      mesh.material = this.ash[Math.min(this.ash.length - 1, Math.floor(q.age / 0.55))]!;
    }
    if (t.kind === 'van') this.cashVan(q, t, dt, calm);
    else if (t.fixed) this.fixture(mesh, t, placed, calm);
    else {
      this.loose(q, t, dt, calm, size);
      if (this.map.id === 'lantern' && thingSpec(t.kind).weapon) {
        mesh.visible = !!t.thrown || t.fuse > 0 || (t.ground ?? t.z) <= above;
      }
    }
    if (q.rattle > 0.01 && !calm) {
      const w = q.rattle * q.rattle;
      q.rattle = Math.max(0, q.rattle - dt * 1.6);
      const swing = Math.sin(this.time * 38 + t.id * 2);
      mesh.rotation.x += swing * 0.11 * w;
      mesh.rotation.z += Math.cos(this.time * 33 + t.id) * 0.11 * w;
      mesh.scale.y *= 1 + swing * 0.13 * w;
      if (t.z <= (t.ground ?? 0)) mesh.position.y += Math.abs(Math.sin(this.time * 21 + t.id)) * 0.2 * w;
    }
  }
  /** Doors, bookcases, rotten boards: how each of them stops being there, and how it comes back. */
  private gate(q: Prop, t: ThingView, p: Placed, dt: number, calm: boolean): void {
    const { mesh } = q;
    const { w, d, h } = p.size!;
    const goal = t.broken ? 1 : 0;
    const was = q.roll;
    const door = p.look === 'door';
    q.roll += (goal - q.roll) * Math.min(1, dt * (door ? 13 : goal ? 9 : 5));
    if (Math.abs(goal - q.roll) < 0.003) q.roll = goal;
    const k = q.roll;
    const wide = w > d;
    mesh.visible = true;
    const shake = this.fittings.creak.has(t.id) && !t.broken && !calm ? Math.sin(this.time * 52 + t.id) * 0.025 : 0;
    if (p.gives!.rises || (p.gives!.lasts === Infinity && !p.gives!.slow)) {
      // Into the floor, or out of it, at the speed of something that weighs what it weighs.
      // Unless this is the first anybody has seen of it. Then it has always been like that.
      q.roll = q.met ? Math.max(0, Math.min(1, was + Math.sign(goal - was) * dt * 0.8)) : goal;
      q.met = true;
      const k = q.roll * q.roll * (3 - 2 * q.roll);
      const busy = q.roll > 0 && q.roll < 1;
      mesh.visible = k < 0.995;
      mesh.position.y -= k * (h + 0.04);
      if (busy && !calm) {
        mesh.position.x += Math.sin(this.time * 47 + t.id) * 0.02;
        if (Math.random() < dt * 14) this.fx.dust(t.x + rand(-w / 2, w / 2), t.y + rand(-d / 2, d / 2), 2, '#cbbccf');
      } else if (this.fittings.creak.has(t.id) && !t.broken && !calm) mesh.position.x += Math.sin(this.time * 52 + t.id) * 0.025;
      return;
    }
    if (p.gives!.on === 'fallen') {
      // What fell is drawn lying there. This is only the part you can stand on.
      mesh.visible = false;
      return;
    }
    if (p.gives!.slow) {
      // Slowly, then not slowly.
      q.age = t.broken ? q.age + dt : 0;
      const f = Math.min(1, q.age / p.gives!.slow);
      const bounce = f >= 1 ? Math.max(0, 1 - (q.age - p.gives!.slow) / 0.35) : 0;
      const [ty, a] = [p.gives!.topples![1], (Math.PI / 2) * (f ** 2.6 - 0.035 * Math.sin(bounce * Math.PI))];
      mesh.position.set(t.x, t.z + Math.sin(a) * d * 0.5, t.y + Math.sign(ty) * (d / 2) * (1 - Math.cos(a)));
      mesh.rotation.set(Math.sign(ty) * a + shake * 0.35, 0, shake * 0.5);
      if (f >= 1 && q.roll < 1) for (let i = 0; i < 7; i++) this.fx.dust(t.x + rand(-1.4, 1.4), t.y + d / 2 + (h * (i + 0.5)) / 7, 8, '#cbb8a0');
      q.roll = f >= 1 ? 1 : 0;
      return;
    }
    if (door) {
      // On a hinge at one end, and out of the way.
      const [long, turn] = [(wide ? w : d) / 2 - 0.05, k * 1.75];
      const [ux, uz] = wide ? [1, 0] : [0, -1];
      mesh.rotation.y = turn;
      mesh.position.set(t.x - ux * long + (ux * Math.cos(turn) + uz * Math.sin(turn)) * long, t.z, t.y - uz * long + (uz * Math.cos(turn) - ux * Math.sin(turn)) * long);
    } else if (p.gives!.topples) {
      const [tx, ty] = p.gives!.topples;
      const a = (k * k * Math.PI) / 2 * 0.86;
      // About whichever foot it is falling over.
      mesh.position.set(t.x + Math.sign(tx) * (w / 2) * (1 - Math.cos(a)), t.z + Math.sin(a) * (tx ? w : d) * 0.5, t.y + Math.sign(ty) * (d / 2) * (1 - Math.cos(a)));
      mesh.rotation.set(ty ? Math.sign(ty) * a : shake, 0, tx ? -Math.sign(tx) * a : shake);
      if (goal && was < 0.93 && k >= 0.93) this.fx.dust(t.x + tx, t.y + ty, 16, '#cbb8a0');
    } else if (p.gives!.on === 'pull' && h > 0.5) {
      // Down into the floor, the way they do.
      mesh.position.y -= k * (h + 0.02);
      mesh.visible = k < 0.98;
    } else if (p.gives!.on === 'hit') {
      if (goal && was < 0.05) {
        const glass = p.look === 'glass';
        for (let i = 0; i < 5; i++) this.fx.debris(t.x + rand(-w / 2, w / 2), t.y + rand(-d / 2, d / 2), t.z + rand(0.3, h), glass ? ['#dff4ff', '#ffffff', '#a8d8e8'] : ['#b08a70', '#8a7a8a', '#6a4a40'], 5, 0.8);
      }
      mesh.visible = !t.broken;
      mesh.scale.y = Math.max(0.02, 1 - k);
    } else {
      // A floor, until recently.
      q.age = t.broken ? q.age + dt : 0;
      const fall = Math.min(9, 9 * q.age * q.age);
      mesh.position.y -= fall;
      mesh.rotation.set(t.broken ? q.age * 1.3 : shake, 0, t.broken ? q.age * 0.8 : shake);
      mesh.visible = fall < 8;
      if (goal && was < 0.05) this.fx.dust(t.x, t.y, 10, '#a89078');
      if (!t.broken) mesh.scale.setScalar(Math.max(0.05, 1 - k));
    }
    if (shake) mesh.position.x += shake;
  }
  /** On rails: it turns at the corners, a moment after it should have. */
  private trundle(q: Prop, t: ThingView, dt: number, calm: boolean): void {
    const [dx, dy] = [t.x - (q.lx ?? t.x), t.y - (q.ly ?? t.y)];
    q.lx = t.x;
    q.ly = t.y;
    const go = Math.hypot(dx, dy);
    if (go > 0.0005 && go < 1) {
      const to = Math.atan2(dx, dy);
      const off = Math.atan2(Math.sin(to - q.roll), Math.cos(to - q.roll));
      q.roll += off * Math.min(1, dt * 11);
      if (!calm && Math.abs(off) > 0.3 && Math.random() < dt * 60) this.fx.sparks(t.x, t.y, t.z + 0.1, 1, '#ffd98a', 3.2);
    }
    q.mesh.rotation.set(0, q.roll, 0);
    if (!calm) q.mesh.position.y += Math.abs(Math.sin(this.time * 17 + t.id * 2)) * 0.025;
  }
  /** HONK, from the one that is standing there. */
  bray(x: number, y: number): void {
    for (const q of this.props.values()) if (q.sign && Math.hypot(q.mesh.position.x - x, q.mesh.position.z - y) < 1.6) q.dust = 1;
  }
  private loose(q: Prop, t: ThingView, dt: number, calm: boolean, size: number): void {
    const { mesh } = q;
    if (t.kind === 'claw') {
      // Open, wide open, or shut round something.
      const grip = t.a > 1.5 ? 1.16 : t.a > 0.5 ? 0.76 : 1;
      mesh.scale.set(grip, 1, grip);
      mesh.rotation.set(calm ? 0 : Math.sin(this.time * 2.1) * 0.05, this.time * 0.2, calm ? 0 : Math.cos(this.time * 1.7) * 0.05);
      return;
    }
    if (t.kind === 'ball') {
      const pin = this.map.gigs?.ball;
      if (pin) mesh.rotation.set(pin.way === 'y' ? -Math.atan2(t.y - pin.y, pin.rope) : 0, 0, pin.way === 'x' ? Math.atan2(t.x - pin.x, pin.rope) : 0);
      return;
    }
    if (t.kind === 'boulder') {
      mesh.visible = !t.broken;
      const r = height0('boulder') / 2;
      if (Math.hypot(t.vx, t.vy) > 0.5) q.lx = Math.atan2(t.vx, t.vy);
      mesh.rotation.set(t.a / r, q.lx ?? 0, 0, 'YXZ');
      this.v.set(0, -r, 0).applyEuler(mesh.rotation);
      mesh.position.set(t.x + this.v.x, t.z + r + this.v.y, t.y + this.v.z);
      if (Math.hypot(t.vx, t.vy) > 1 && !calm && Math.random() < dt * 30) this.fx.dust(t.x, t.y, 2, '#b8a488');
      return;
    }
    if (t.kind === 'magnet') {
      mesh.rotation.set(calm ? 0 : Math.sin(this.time * (t.mode ? 41 : 1.3)) * (t.mode ? 0.02 : 0.04), 0, calm ? 0 : Math.cos(this.time * 1.1) * 0.03);
      return;
    }
    if (t.kind === 'dog') {
      const [mood, v] = [(t.mode ?? 0) & 7, Math.hypot(t.vx, t.vy)];
      const gait = calm ? 0 : this.time * 15;
      mesh.rotation.set(0, -t.a, v > 1 ? Math.sin(gait) * 0.16 : mood === 1 ? Math.sin(this.time * 50) * 0.03 : 0, 'YXZ');
      if (v > 1) mesh.position.y += Math.abs(Math.sin(gait)) * 0.16;
      // In, and out.
      const breath = !mood && !calm ? 1 + 0.03 * Math.sin(this.time * 1.8) : 1;
      mesh.scale.set(1.3, 1.3 * breath, 1.3);
      if (v > 4 && !calm && Math.random() < dt * 16) this.fx.dust(t.x, t.y);
      return;
    }
    if (t.kind === 'load') {
      // Shivers while the brake is going, and leaves the rest to gravity.
      if (t.mode === 1 && !calm) mesh.rotation.z = 0.02 * Math.sin(this.time * 40);
      return;
    }
    if (t.kind === 'chandelier') {
      // It sways when it is up, shivers when it is about to not be, and does neither on the floor.
      const w = calm ? 0 : t.a > 0.5 ? 0.05 * Math.sin(this.time * 34) : t.z > 3 ? 0.018 * Math.sin(this.time * 1.1) : 0;
      mesh.rotation.set(w, 0, w * 0.7);
      return;
    }
    const v = Math.hypot(t.vx, t.vy);
    const { mass, height } = thingSpec(t.kind);
    /** Off whatever it was lying on. */
    const up = t.z - (t.ground ?? 0);
    if (q.edge) q.edge.visible = false;
    if (up > 0.06 || t.thrown) q.up = 0;
    if (t.kind === 'taxi') {
      mesh.rotation.set(0, -t.a, v > 1 && !calm ? Math.sin(this.time * 40) * 0.008 : 0);
      q.own!.toy.uFade.value = Math.max(0, Math.min(1, (t.x + 1.6) / 1.5, (this.map.w + 1.4 - t.x) / 1.2));
      if (v > 9 && up < 0.1 && !calm && Math.random() < dt * 14) this.fx.dust(t.x - (t.vx / v) * 1.3, t.y - (t.vy / v) * 1.3);
    } else if (t.kind === 'honker') {
      // Feet first, head never. Running, everything leans at whoever it is about.
      const step = this.time * (v > 4 ? 21 : 12) + t.id;
      const going = Math.min(1, v / 3);
      q.dust = Math.max(0, q.dust - dt * 3.2);
      const bray = calm ? 0 : Math.sin(Math.min(1, q.dust) * Math.PI);
      const s = size * GOOSE_SIZE;
      mesh.scale.set(s * (1 + bray * 0.16), s * (1 - bray * 0.12 + (up > 0.1 ? 0.05 : 0)), s);
      mesh.rotation.set(calm ? 0 : Math.sin(step) * 0.15 * going + (up > 0.1 ? Math.sin(this.time * 30) * 0.12 : 0), -t.a, -(v > 4 ? 0.34 : 0.05) * going - bray * 0.45, 'YXZ');
      if (!calm && up < 0.06) mesh.position.y += Math.abs(Math.sin(step)) * 0.07 * going;
      if (up > 0.2 && !calm && Math.random() < dt * 16) this.fx.feathers(t.x, t.y, t.z + 0.4, '#fbf7f0', 1, Math.random() * 6, 1);
      if (v > 5 && up < 0.1 && !calm && Math.random() < dt * 12) this.fx.dust(t.x, t.y);
      if (!q.sign) mesh.add((q.sign = new Placard()).sprite);
      const grudge = GRUDGES[t.mode ?? 0];
      q.sign.say(grudge?.sign ?? '', grudge?.id === 'you');
      q.sign.sprite.position.set(0, 1.6, 0);
    } else if (thingSpec(t.kind).castors) {
      // It goes where it is pushed and faces where it likes.
      const fast = Math.min(1, v / 9);
      mesh.scale.setScalar(size * CHAIR);
      const lean = calm ? 0 : up > 0.06 ? Math.sin(this.time * 3 + t.id) * 0.2 : 0.09 * fast;
      const way = Math.atan2(t.vy, t.vx) - t.a;
      mesh.rotation.set(Math.sin(way) * lean + (calm ? 0 : Math.sin(this.time * 47 + t.id) * 0.018 * fast), -t.a, -Math.cos(way) * lean, 'YXZ');
      if (up < 0.1 && v > 5 && !calm && Math.random() < dt * 14) this.fx.dust(t.x, t.y);
    } else if (thingSpec(t.kind).wheels) {
      // Right way up, whatever it has been through. One wheel shakes, more the faster it goes.
      const fast = Math.min(1, v / 12);
      const shake = calm ? 0 : Math.sin(this.time * 43 + t.id) * 0.035 * fast;
      // Big enough to get into. The one in your wings is the same cart, further off.
      mesh.scale.setScalar(size * CART);
      const dive = up > 0.06 && !calm ? Math.sin(this.time * 2.6 + t.id) * 0.16 : 0;
      mesh.rotation.set(dive * 0.6 + shake * 0.5, -t.a, shake + dive, 'YXZ');
      if (up < 0.1 && v > 6 && !calm && Math.random() < dt * 22) this.fx.sparks(t.x + Math.cos(t.a) * 0.4, t.y + Math.sin(t.a) * 0.4, (t.ground ?? 0) + 0.06, 1, '#ffd98a', 2.6);
      if (up < 0.1 && v > 4 && !calm && Math.random() < dt * 12) this.fx.dust(t.x - Math.cos(t.a) * 0.5, t.y - Math.sin(t.a) * 0.5);
    } else if (t.kind === 'tire' || t.kind === 'can') {
      // Rolls on its rim, leaning into the direction it is going.
      q.roll += (v * dt) / (t.kind === 'tire' ? 0.34 : 0.13);
      const heading = v > 0.3 ? Math.atan2(t.vx, t.vy) : t.a;
      if (v > 0.3 || up > 0.05) mesh.rotation.set(q.roll, heading, 0, 'YXZ');
      else mesh.rotation.set(t.kind === 'tire' ? Math.PI / 2 : 0, t.a, 0, 'YXZ');
      mesh.position.y += v > 0.3 || up > 0.05 ? 0.02 : t.kind === 'tire' ? 0.1 : 0;
    } else if (up > 0.06 || (t.thrown && v > 2)) {
      // In the air everything turns end over end, about its middle.
      // Unless it was bolted down a moment ago. That kind of thing sways, and thinks about it.
      const stately = ROOTED.has(t.kind) || t.kind === 'crate' || t.kind === 'piano' || t.kind === 'parcel';
      const heading = stately ? (t.kind === 'piano' ? Math.PI / 4 : 0) : v > 0.2 ? Math.atan2(t.vx, t.vy) : 0;
      const spin = calm ? 0 : stately ? 0.17 * Math.sin(this.time * 3.1 + t.id) : t.a * (mass > 5 ? 0.6 : 1);
      const mid = (height / 2) * size;
      mesh.rotation.set(spin, heading, 0, 'YXZ');
      this.v.set(0, -height / 2, 0).applyEuler(mesh.rotation).multiplyScalar(size);
      mesh.position.set(t.x + this.v.x, t.z + mid + this.v.y, t.y + this.v.z);
    } else {
      mesh.rotation.y = -t.a;
      const arm = thingSpec(t.kind).weapon;
      if (arm && t.fuse <= 0) {
        // Up off the ground, turning, and in no doubt about whether you want it.
        q.up = Math.min(1, (q.up ?? 0) + dt * 5);
        const k = calm ? 1 : 1 + 2.2 * (1 - q.up) * q.up;
        const grown = size * (1 + (LURE.size - 1) * q.up) * k;
        mesh.scale.setScalar(grown);
        mesh.rotation.set(0, this.time * 1.25 + t.id, LONG.has(t.kind) ? LURE.tilt : 0.12, 'YXZ');
        this.v.set(0, -height / 2, 0).applyEuler(mesh.rotation).multiplyScalar(grown);
        mesh.position.set(t.x + this.v.x, t.z + LURE.up * q.up + (calm ? 0 : Math.sin(this.time * 2.4 + t.id) * 0.06) + 0.1 + this.v.y, t.y + this.v.z);
        q.edge ??= glint(mesh.geometry, weapon(arm).rarity);
        if (!q.edge.parent) mesh.add(q.edge);
        q.edge.visible = true;
      } else if (t.kind === 'pigeon') {
        // One good leg. The head arrives first and the rest catches up.
        const step = this.time * 6.5 + t.id * 1.9;
        mesh.rotation.set(calm ? 0 : 0.1 + 0.16 * Math.sin(step * 2), v > 0.2 ? Math.atan2(t.vx, t.vy) : Math.PI / 2 - t.a, calm ? 0 : 0.24 * Math.sin(step), 'YXZ');
        mesh.position.y += Math.max(0, Math.sin(step)) * 0.09 * size;
      } else if (t.kind === 'raccoon') {
        mesh.rotation.y = v > 0.3 ? Math.atan2(t.vx, t.vy) : -t.a;
        mesh.position.y += Math.abs(Math.sin(this.time * 14)) * 0.07 * Math.min(1, v);
      }
      if (v > 5 && !calm && mass > 1 && Math.random() < dt * 20) {
        this.fx.low = t.ground ?? 0;
        this.fx.dust(t.x, t.y);
        this.fx.low = 0;
      }
    }
    if (t.dented && t.kind !== 'taxi') mesh.scale.y *= 0.9;
    if (t.left !== undefined && t.fuse <= 0) {
      // Somebody left it there, and it is not staying. The last second of it comes and goes, and mostly goes.
      const k = Math.min(1, t.left / TAKE.fades);
      const on = k >= 1 || calm || Math.sin(this.time * 24) > -0.3;
      q.own!.toy.uFade.value = k >= 1 ? 1 : (0.2 + 0.8 * k) * (on ? 1 : 0.35);
      if (q.edge) q.edge.visible = k >= 1 || (on && k > 0.4);
    }
    if (t.fuse > 0) {
      // It is about to go off, and says so louder the nearer it gets.
      const beat = Math.sin(this.time * (t.fuse < 0.6 ? 46 : t.fuse < 1.3 ? 26 : 14)) > 0;
      const u = q.own!.toy;
      u.uFlash.value.set(t.kind === 'duck' ? '#ff3b2e' : '#ff7a3c');
      u.uFlashAmount.value = beat ? 0.45 : 0;
      mesh.scale.multiplyScalar(1 + (beat ? 0.1 : 0) + Math.max(0, 0.5 - t.fuse) * 0.4);
      if (Math.random() < dt * 24) this.fx.sparks(t.x, t.y, t.z + height * 0.95, 1, '#ffe08a', 2.2);
      if (t.kind !== 'duck' && t.kind !== 'disco' && Math.random() < dt * 14) this.fx.smoke(t.x, t.y, t.z + height);
    }
  }
  /** What the van was doing a moment ago, so a change can throw it about. */
  private vault = { full: 100, tip: 0, tipV: 0, phase: -1, struck: 0 };
  /**
   * Three tonnes of somebody else's money. It stops on its nose, sulks, jumps
   * every time it is hit, and leaves on its back wheels.
   */
  private cashVan(q: Prop, t: ThingView, dt: number, calm: boolean): void {
    const { mesh, own } = q;
    const v = this.vault;
    const row = this.van;
    const dir = Math.cos(t.a) > 0 ? 1 : -1;
    const phase = row?.[0] ?? VAN_PHASE.leaving;
    if (row && row[3] < v.full - 1) {
      // Every coin that falls out, everybody hears about.
      q.rattle = Math.max(q.rattle, 0.95);
      v.struck = 1;
      if (!calm) this.fx.sparks(t.x + rand(-1, 1), t.y + 0.5, 1.4, 7, '#ffdf62', 5);
    }
    v.full = row?.[3] ?? 100;
    if (phase !== v.phase) {
      if (phase === VAN_PHASE.stopped) v.tipV = -3.4;
      if (phase === VAN_PHASE.cracked) v.tipV = 2.6;
      if (phase === VAN_PHASE.leaving && v.phase >= 0) v.tipV = 4.6;
      v.phase = phase;
    }
    // Braking tips it on its nose. A spring brings it back, past level, and back again.
    const braking = phase === VAN_PHASE.coming && Math.abs(t.vx) < 7.5 ? -0.13 : phase === VAN_PHASE.leaving && Math.abs(t.vx) < 9 ? 0.09 : 0;
    v.tipV += ((braking - v.tip) * 130 - v.tipV * 7) * dt;
    v.tip = Math.max(-0.35, Math.min(0.42, v.tip + v.tipV * dt));
    const tip = calm ? 0 : v.tip;
    const shiver = calm || !t.fixed ? 0 : Math.sin(this.time * 46) * 0.006;
    mesh.rotation.set(shiver, -t.a, tip);
    // It turns on whichever axle is still on the ground.
    mesh.position.y = Math.abs(Math.sin(tip)) * 1.04;
    const u = own!.toy;
    u.uFade.value = Math.max(0, Math.min(1, (t.x + 2.4) / 1.8, (this.map.w + 2 - t.x) / 1.6));
    v.struck = Math.max(0, v.struck - dt * 7);
    u.uFlash.value.set('#fff3c0');
    u.uFlashAmount.value = v.struck * (calm ? 0.2 : 0.55);
    if (calm) return;
    if (phase === VAN_PHASE.stopped && Math.random() < dt * 9) this.fx.smoke(t.x + dir * 1.25, t.y + rand(-0.3, 0.3), 1.05, '#8f8ab0', 0.42);
    if (phase !== VAN_PHASE.stopped && Math.abs(t.vx) > 2 && Math.random() < dt * 26) this.fx.dust(t.x - dir * 1.5, t.y + rand(-0.5, 0.5));
    if (t.broken && Math.random() < dt * (t.fixed ? 26 : 9)) this.fx.debris(t.x - dir * 1.8, t.y, 0.8, ['#ffcb45', '#ffe08a', '#e0961c'], 3.2, 0.5);
  }
  /** A thing that is still bolted to something. */
  private fixture(mesh: Mesh, t: ThingView, placed: Placed | null, calm: boolean): void {
    if (t.kind === 'sign') {
      const wob = calm ? 0 : Math.sin(this.time * 1.3 + t.x * 2) * 0.03 * (t.dented ? 5 : 1);
      mesh.rotation.set(0, placed?.wall === 'x' ? Math.PI / 2 : 0, wob);
      return;
    }
    if (t.kind === 'armor') {
      mesh.rotation.y = Math.PI / 2 - (placed?.turn ?? 0);
      return;
    }
    if (t.kind === 'lever') {
      const k = this.fittings.pulled.get(t.id) ?? 0;
      mesh.rotation.z = k > 0 ? Math.sin((k / 0.6) * Math.PI) * 0.5 : 0;
      return;
    }
    // Machines along the left-hand wall have their backs to it.
    if ((t.x < 0.9 && t.kind === 'vending') || t.kind === 'cabinet' || t.kind === 'speaker') mesh.rotation.y = Math.PI / 2;
    if (t.kind === 'car') mesh.rotation.y = -0.06;
    if (t.dented) mesh.rotation.z = Math.sin(t.id * 7) * 0.05;
    if (t.broken && (t.kind === 'car' || t.kind === 'vending') && Math.random() < 0.05) this.fx.smoke(t.x + rand(-0.4, 0.4), t.y, 0.9, '#3a3558', 0.3);
  }
  private pane(mesh: Mesh, p: Placed): void {
    const [top, wide, tall] = p.glass!;
    if (p.wall === 'x') {
      mesh.position.set(0.01, top, p.y);
      mesh.rotation.y = Math.PI / 2;
    } else mesh.position.set(p.x, top, 0.01);
    mesh.scale.set(wide / 1.6, tall / 0.92, 1);
  }
  private drop(id: number, q: Prop): void {
    this.scene.remove(q.mesh);
    dropShadow(q.mesh);
    q.own?.dispose();
    this.props.delete(id);
  }

  /** Everything near a bang jumps. */
  /** How much electricity a lamp is getting. Somebody else may have views about that. */
  power: (x: number, y: number) => number = () => 1;
  /** Everything that is not nailed down has started to walk. */
  tremble(k: number): void {
    if (k > 0) for (const q of this.props.values()) q.rattle = Math.max(q.rattle, k);
  }
  shock(x: number, y: number, r: number): void {
    for (const q of this.props.values()) {
      const d = Math.hypot(q.mesh.position.x - x, q.mesh.position.z - y);
      if (d < r * 2.6) q.rattle = Math.max(q.rattle, 1.15 - d / (r * 2.6));
    }
  }

  ring(world: WorldView | null, dt: number, calm: boolean, look: (slot: number) => Look, kick: (k: number) => void): void {
    this.vip.update(world?.prize ?? null, dt, calm, look, kick);
  }
  /** A ring was won. */
  award(x: number, y: number, v: number, to: number, z = 0): void {
    this.flights.push({ x, y, z: z + 1.2, to, t: 0, v, prize: true });
  }
  /** Something was picked up. It flies to whoever has it now. */
  collect(id: number, to: { slot: number; x: number; y: number; z: number }): void {
    const w = this.where.get(id);
    this.flights.push({ x: w?.[0] ?? to.x, y: w?.[1] ?? to.y, z: (w?.[3] ?? to.z) + 0.5, to: to.slot, t: 0, v: w?.[2] ?? 1 });
  }
  /** Money, and how much it is allowed to be noticed. 1 is in the middle of a fight, when it can wait. */
  private gilt: ToyMaterial;
  fight = 0;
  private faded = 0;
  private loot(world: WorldView | null, dt: number, calm: boolean): void {
    const { dummy, time, money } = this;
    this.faded += (this.fight - this.faded) * (1 - Math.exp(-dt * (this.fight > this.faded ? 5 : 1.6)));
    const quiet = 1 - 0.72 * this.faded;
    this.gilt.toy.uGlow.value = quiet;
    for (const i of [this.halos, this.beams]) (i.material as MeshBasicMaterial).opacity = (i.userData.full ??= (i.material as MeshBasicMaterial).opacity) as number * quiet;
    let [h, g] = [0, 0];
    this.where.clear();
    for (const q of money) q.n = 0;
    /** `flat` lies it down as part of a pile. */
    const put = (kind: number, x: number, y: number, z: number, size: number, spin: number, flat = false) => {
      const q = money[kind]!;
      if (q.n >= q.mesh.instanceMatrix.count) return;
      dummy.position.set(x, z, y);
      dummy.rotation.set(flat ? Math.PI / 2 : 0, flat ? 0 : spin, flat ? spin : 0, 'YXZ');
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      q.mesh.setMatrixAt(q.n++, dummy.matrix);
    };
    const worth = new Map((world?.loot ?? []).map((l) => [l[0], l[3]]));
    this.heaps = this.gather.gather(world?.loot ?? [], dt, this.heaped);
    for (const { id, x, y, z, v, ids } of this.heaps) {
      for (const i of ids) this.where.set(i, [x, y, worth.get(i)!, z]);
      const [best, ...rest] = change(v).slice(0, 13);
      const rich = best! >= 2;
      // The best of it stands up and turns. The rest is the pile it is standing on.
      rest.forEach((kind, i) => {
        const a = id * 2.4 + i * 2.1;
        const r = i < 4 ? 0.2 : 0.07;
        put(kind, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.06 + (i < 4 ? (i % 2) * 0.085 : 0.16 + (i - 4) * 0.09), 0.92, a, true);
      });
      const lift = rest.length ? 0.14 : 0;
      const size = [1.05, 1.2, 1.25 + 0.05 * Math.sin(time * 5 + id), 1.3][best!]!;
      put(best!, x, y, z + [0.42, 0.46, 0.62, 0.78][best!]! + lift + Math.sin(time * 2.6 + id) * 0.06, size, calm ? Math.PI / 4 : time * (rich ? 1.4 : 1.9) + id);
      if (h < 80) {
        const s = [0.55, 0.85, 1.1, 1.5][best!]!;
        this.m.makeScale(s, 1, s).setPosition(x, z + 0.024, y);
        this.halos.setMatrixAt(h, this.m);
        this.halos.setColorAt(h++, GLOWS[best!]!);
      }
      if (rich && g < 12) {
        const s = best === 3 ? 1.35 : 1;
        this.beams.setMatrixAt(g, pane(this.m, s, best === 3 ? 1.25 : 0.9, x, y, z + 0.03));
        this.beams.setColorAt(g++, GLOWS[best!]!);
      }
      if (!calm && Math.random() < dt * [0.9, 4, 7, 14][best!]! * quiet * quiet) this.fx.emit('spark', x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + rand(0.3, rich ? 1.4 : 0.8), { vz: 0.7, g: 0, life: 0.5, size: 0.055, color: SPARKLE[best!]! });
    }
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i]!;
      f.t += dt / 0.34;
      const o = world?.owls.find((q) => q.slot === f.to);
      const parts = f.prize ? [f.v >= 10 ? 3 : 2, 0, 0, 0, 0] : change(f.v);
      if (f.t >= 1 || !o) {
        if (o) this.fx.sparks(o.x, o.y, o.z + 1.1, 3 + parts.length + parts[0]! * 5, SPARKLE[parts[0]!]!, 2.4 + parts[0]! * 0.5);
        this.flights.splice(i, 1);
        continue;
      }
      // A pile leaves the ground one piece after another.
      parts.slice(0, 6).forEach((kind, n) => {
        const t = Math.max(0, f.t - n * 0.09) / (1 - n * 0.09);
        const k = t * t;
        put(kind, f.x + (o.x - f.x) * k, f.y + (o.y - f.y) * k, f.z + Math.sin(t * Math.PI) * (1.2 + n * 0.18) + (o.z + 0.9 - f.z) * k, 1.1 * (1 - k * 0.55), time * 22 + n);
      });
    }
    for (const q of money) {
      q.mesh.count = q.n;
      q.mesh.instanceMatrix.needsUpdate = true;
    }
    this.halos.count = h;
    this.beams.count = g;
    for (const i of [this.halos, this.beams]) {
      i.instanceMatrix.needsUpdate = true;
      if (i.instanceColor) i.instanceColor.needsUpdate = true;
    }
  }

  private zones(world: WorldView | null, dt: number, calm: boolean): void {
    let [w, s] = [0, 0];
    let hot: { x: number; y: number; z: number } | null = null;
    if (!world?.zones.length) this.wetFor.clear();
    for (const [id, kind, xx, yy, rr, live, zz = 0] of world?.zones ?? []) {
      const [x, y, r, z] = [xx / 100, yy / 100, rr / 100, zz / 100];
      const k = ZONE_KINDS[kind];
      if (k === 'puddle') {
        const m = this.water[w++];
        if (!m) continue;
        m.visible = true;
        m.position.set(x, z + 0.022 + w * 0.001, y);
        m.scale.set(r, 1, r);
        const mat = m.material as MeshStandardMaterial;
        const buzz = live === 1 ? 0.5 + 0.5 * Math.sin(this.time * 34) : 0;
        mat.emissive.set('#5fd0ff');
        mat.emissiveIntensity = live === 1 ? 0.25 + buzz * 0.55 : 0;
        if (live === 1 && Math.random() < dt * 30) {
          const a = rand(0, TAU);
          this.fx.sparks(x + Math.cos(a) * r * rand(0.2, 0.9), y + Math.sin(a) * r * rand(0.2, 0.9), z + 0.06, 2, '#9fe6ff', 2.6);
        }
      } else if (k === 'geyser') {
        const m = this.spouts[s++];
        if (m) {
          m.visible = true;
          m.position.set(x, z, y);
          m.scale.set(1 + Math.sin(this.time * 21) * 0.08, 1 + Math.sin(this.time * 13) * 0.06, 1 + Math.cos(this.time * 19) * 0.08);
        }
        // Spectacular for a moment, then just a leak. It still throws you just as far.
        const age = (this.wetFor.get(id) ?? 0) + dt;
        this.wetFor.set(id, age);
        const fuss = Math.max(0.3, 1 - Math.max(0, age - 1.5) * 0.22);
        if (m) m.scale.multiplyScalar(0.72 + 0.28 * fuss);
        this.fx.drops(x, y, z + 2.4, Math.random() < dt * 60 * fuss ? 2 : 0, 2.6);
        if (Math.random() < dt * 22 * fuss) this.fx.emit('puff', x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + 2.3, { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(0.6, 1.6), g: 5, life: 0.6, size: rand(0.3, 0.55), color: '#e6f4ff' });
        if (!calm && Math.random() < dt * 10) this.fx.dust(x, y, 1, '#d5ecff');
      } else if (k === 'fire') {
        hot ??= { x, y, z };
        const n = dt * 34 * Math.min(1.6, r);
        for (let i = 0; i < n || Math.random() < n - i; i++) {
          const a = rand(0, TAU);
          const q = Math.sqrt(Math.random()) * r * 0.75;
          this.fx.flame(x + Math.cos(a) * q, y + Math.sin(a) * q, z + 0.08, rand(0.35, 0.75));
          if (i > 6) break;
        }
        if (Math.random() < dt * 6) this.fx.smoke(x, y, z + 1.1);
      } else if (k === 'sparks') {
        if (Math.random() < dt * 9) this.fx.sparks(x, y, z + rand(0.4, 1.4), 5, '#9fe6ff', 3.4);
      }
    }
    for (let i = w; i < this.water.length; i++) this.water[i]!.visible = false;
    for (let i = s; i < this.spouts.length; i++) this.spouts[i]!.visible = false;
    const { glow } = this.spectacle;
    if (glow) {
      this.ember.color.copy(glow.color);
      this.ember.position.set(glow.x, glow.z, glow.y);
      this.ember.intensity = glow.power;
      return;
    }
    this.ember.color.set('#ff8a3c');
    if (hot) this.ember.position.set(hot.x, hot.z + 0.9, hot.y);
    this.ember.intensity += ((hot ? 9 + (calm ? 0 : Math.sin(this.time * 17) * 2) : 0) - this.ember.intensity) * Math.min(1, dt * 8);
  }

  /** Somebody is about to be reminded that this is a road. */
  private warn(world: WorldView | null, dt: number, calm: boolean): void {
    const row = world?.taxi;
    const horn = row?.[0] === 1;
    this.lane.visible = horn;
    this.arrows.count = 0;
    this.taxi.mesh.visible = row?.[0] === 2;
    if (!row) return;
    const [, lane, dir, x100] = row;
    const y = ARENA.lanes[lane]!;
    if (horn) {
      this.lane.position.set(this.map.w / 2, 0.026, y);
      (this.lane.material as MeshBasicMaterial).opacity = 0.2 + (calm ? 0 : 0.14 * Math.sin(this.time * 14));
      for (let i = 0; i < 9; i++) {
        const x = (((i * 2 + (calm ? 0 : this.time * 5 * dir)) % this.map.w) + this.map.w) % this.map.w;
        this.m.makeRotationY(dir === 1 ? 0 : Math.PI).setPosition(x, 0.03, y);
        this.arrows.setMatrixAt(i, this.m);
      }
      this.arrows.count = 9;
      this.arrows.instanceMatrix.needsUpdate = true;
      return;
    }
    const x = x100 / 100;
    this.taxi.mesh.position.set(x, 0, y);
    this.taxi.mesh.rotation.y = dir === 1 ? 0 : Math.PI;
    this.taxi.own.toy.uFade.value = Math.max(0, Math.min(1, (x + 1.6) / 1.5, (this.map.w + 1.4 - x) / 1.2));
    if (!calm && Math.random() < dt * 14) this.fx.dust(x - dir * 1.3, y);
  }

  /** What comes off a thing when it breaks. */
  smash(kind: ThingKind, x: number, y: number, z: number, a: number): void {
    const { fx } = this;
    if (kind === 'van') {
      fx.pow(x, y, 1.4, 2, '#ffd45c');
      fx.ring(x, y, 3.6, '#ffdf62', 0.5);
      fx.sparks(x, y, 1.3, 40, '#ffdf62', 9);
      for (let i = 0; i < 34; i++) fx.debris(x + Math.cos(a) * 1.7, y, 0.9, ['#ffcb45', '#ffe08a', '#e0961c', '#7fd6bb'], 6.5, 0.6);
      return;
    }
    const bits = (cols: string[], n: number, force = 4.5, size = 0.8) => {
      for (let i = 0; i < n; i++) fx.debris(x, y, z + 0.4, cols, force, size);
    };
    fx.dust(x, y, 6);
    switch (thingSpec(kind).onBreak) {
      case 'collapse':
        // One floor, no longer one. The planks themselves are real, and on their way down.
        fx.dust(x, y, 16);
        for (let i = 0; i < 26; i++) fx.debris(x + rand(-1.5, 1.5), y + rand(-1.2, 1.2), z + rand(0, 0.4), ['#d9a066', '#9a6a44', '#c98a50'], 4.5, 1.1);
        for (let i = 0; i < 10; i++) fx.smoke(x + rand(-1.4, 1.4), y + rand(-1.1, 1.1), z, '#b8a48e', 0.7);
        return;
      case 'feathers':
        fx.feathers(x, y, z + 0.5, '#8b93ad', 16, a, 6);
        fx.sparks(x, y, z + 0.5, 6, '#b9ff5a', 4);
        return bits(['#5c6480', '#7a9a5a', '#efe6d0'], 6, 4.5, 0.5);
      case 'parcel':
        fx.pow(x, y, z + 0.9, 1.5, '#ffd45c');
        for (let i = 0; i < 10; i++) fx.smoke(x + rand(-0.8, 0.8), y + rand(-0.8, 0.8), z + 0.5, '#e6d9ff', 0.6);
        return bits(['#e8433c', '#ffd45c', '#a8263a', '#fff6e2'], 30, 7, 1.1);
      case 'glass':
        return fx.glass(x, y, z + 0.6, 26, a);
      case 'garbage':
        return bits(['#a5afdb', '#f3ead7', '#c98a50', '#5fb84a', '#ff9ebd'], 14, 4.2, 0.7);
      case 'geyser':
        bits(['#ea4434', '#ffd27a'], 7);
        return fx.drops(x, y, 0.4, 18, 5);
      case 'cans':
        fx.sparks(x, y, 1.2, 12, '#9fe6ff');
        return bits(['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff'], 9);
      case 'wreck':
        fx.glass(x, y, 0.8, 14, a);
        return bits(['#3a3558', '#c9d2f2', '#ffbe2e'], 10, 5.5, 1);
      case 'sparks':
        fx.glass(x, y, 2.6, 6, a);
        return fx.sparks(x, y, 2.6, 22, '#ffe08a', 5);
      case 'food':
        return bits(['#ffffff', '#ff7a4d', '#7ed957', '#ffc857', '#f3b4c6'], 16);
      default:
        return bits(['#c98a50', '#9a5f3c', '#8e98cc', '#f3ead7'], 12);
    }
  }
  reset(): void {
    this.extras.clear();
    this.mascot?.reset();
    for (const [id, q] of this.props) this.drop(id, q);
    this.flights.length = 0;
  }
}
