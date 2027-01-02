import {
  AdditiveBlending, BackSide, BoxGeometry, type BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial,
  Object3D, PlaneGeometry, RingGeometry, type Scene, Shape, type Texture, TorusGeometry,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SNACKS } from '../../shared/sim/chaos/food.ts';
import { PAD } from '../../shared/sim/chaos/pads.ts';
import { RARITIES, RARITY, weapon } from '../../shared/sim/chaos/weapons.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { countdown, resting, type WorldView } from '../net/game.ts';
import { type Fx, pane } from './fx.ts';
import { toyMaterial } from './toy.ts';

/** The colour of being well, everywhere in this game: the bar, the cross and the light over it. */
const WELL = new Color('#3dff9e');
const EMPTY = new Color('#3a4578');
const MOST = 26;
const PIPS = 5;
/** The most seconds one platform counts one by one, and how many platforms might be counting. */
const SECONDS = 30;
const COUNTING = 12;
/** About to have something on it. Not the colour of any tier, because nobody knows yet what it will be. */
const SOON = new Color('#fff1c9');
/** By tier: how tall the light round it is, and how bright. The better it is, the farther off you can see that it is. */
const AURA = [[0.85, 0.5], [1.15, 0.72], [1.6, 0.86], [2.3, 0.98], [3.3, 1.05]] as const;

type Surface = readonly [rough: number, metal: number, glow: number];
/** A shape in one colour, ready to be stuck to others. */
function piece(g: BufferGeometry, color: string, surface: Surface = [0.55, 0.1, 0]): BufferGeometry {
  g.deleteAttribute('uv');
  const flat = g.index ? g : mergeVertices(g);
  const n = flat.attributes.position!.count;
  const c = new Color(color);
  flat.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  flat.setAttribute('_surface', new Float32BufferAttribute(Array.from({ length: n }, () => [...surface, 0]).flat(), 4));
  return flat;
}
const join = (list: BufferGeometry[]): BufferGeometry => mergeGeometries(list)!;
const round = (r0: number, r1: number, y0: number, y1: number, n: number, turn = 0) => new CylinderGeometry(r1, r0, y1 - y0, n).toNonIndexed().rotateY(turn).translate(0, (y0 + y1) / 2, 0);
const spun = <T extends BufferGeometry>(n: number, make: (a: number) => T) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2 + Math.PI / n));

/** Eight sides, two steps, and four hands holding the light in. */
function plinth(): BufferGeometry {
  const { r, h } = PAD.item;
  const eighth = Math.PI / 8;
  return join([
    piece(round(r + 0.13, r + 0.09, 0, h * 0.5, 8, eighth), '#1b2147', [0.5, 0.35, 0]),
    piece(round(r + 0.09, r + 0.05, h * 0.5, h * 0.58, 8, eighth), '#fff1c9', [0.6, 0, 0.12]),
    piece(round(r + 0.02, r - 0.04, h * 0.58, h, 8, eighth), '#46509a', [0.4, 0.4, 0]),
    piece(round(0.5, 0.5, h, h + 0.012, 28), '#0f1430', [0.3, 0.2, 0]),
    ...spun(4, (a) => piece(new BoxGeometry(0.17, 0.42, 0.13).toNonIndexed().rotateX(0.42).translate(0, h + 0.13, r + 0.02).rotateY(a), '#8f9ad2', [0.35, 0.5, 0])),
    ...spun(4, (a) => piece(new BoxGeometry(0.24, 0.16, 0.2).toNonIndexed().translate(0, h * 0.62, r + 0.06).rotateY(a), '#2b3468', [0.4, 0.4, 0])),
  ]);
}
/** What says that this is the good one: gold, and twice as many points. */
function crown(): BufferGeometry {
  const { r, h } = PAD.item;
  return join([
    piece(new TorusGeometry(r + 0.13, 0.045, 8, 40).rotateX(Math.PI / 2).translate(0, h * 0.5, 0), '#ffc23d', [0.25, 0.8, 0.18]),
    ...spun(8, (a) => piece(new CylinderGeometry(0, 0.07, 0.24, 6).toNonIndexed().translate(0, h * 0.5 + 0.12, r + 0.16).rotateY(a), '#ffc23d', [0.25, 0.8, 0.22])),
  ]);
}
/** The parts of a platform that light up: a ring, and the tips of the hands. */
const lamps = (): BufferGeometry => {
  const { r, h } = PAD.item;
  return join([
    new TorusGeometry(0.6, 0.042, 8, 44).rotateX(Math.PI / 2).translate(0, h + 0.012, 0).toNonIndexed(),
    ...spun(4, (a) => new BoxGeometry(0.19, 0.09, 0.15).rotateX(0.42).translate(0, h + 0.35, r - 0.08).rotateY(a).toNonIndexed()),
  ]);
};
/** White, round and clean, with a cross let into the top of it. Nothing else on the street is any of those. */
function clinic(): BufferGeometry {
  const { r, h } = PAD.health;
  return join([
    piece(round(r + 0.1, r + 0.07, 0, h * 0.55, 36), '#dff3ea', [0.7, 0, 0.05]),
    piece(round(r + 0.01, r - 0.03, h * 0.55, h, 36), '#ffffff', [0.55, 0, 0.1]),
  ]);
}
const clinicLamps = (): BufferGeometry => {
  const { r, h } = PAD.health;
  return join([
    new TorusGeometry(r + 0.04, 0.036, 8, 44).rotateX(Math.PI / 2).translate(0, h * 0.58, 0).toNonIndexed(),
    new BoxGeometry(0.84, 0.02, 0.27).translate(0, h + 0.008, 0).toNonIndexed(),
    new BoxGeometry(0.27, 0.02, 0.84).translate(0, h + 0.008, 0).toNonIndexed(),
  ]);
};
/** A cross with thickness to it, standing up, about its middle. */
function cross(reach: number, arm: number, deep: number, bevel: number): BufferGeometry {
  const s = new Shape();
  const at = [[-arm, reach], [arm, reach], [arm, arm], [reach, arm], [reach, -arm], [arm, -arm], [arm, -reach], [-arm, -reach], [-arm, -arm], [-reach, -arm], [-reach, arm], [-arm, arm]] as const;
  at.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -deep / 2);
}
/** Green, with a white edge, so that it is the same sign from across the street as it is up close. */
const medicine = (): BufferGeometry => join([piece(cross(0.36, 0.125, 0.2, 0.035), '#12d873', [0.4, 0, 0.42]), piece(cross(0.41, 0.175, 0.1, 0.03), '#f6fffb', [0.6, 0, 0.3])]);

/**
 * Every place there is something to pick up. The dark ones with hands have an item on them, and a light as tall and as
 * bright as the item is good, in its colour. The white ones have a green cross. An empty one is dim, and a ring grows
 * out to its edge until there is something on it again. In free-for-all on Dead Letter it has a light for every second
 * instead, that go out one at a time, and the last three are bright enough to turn round for.
 */
export class Pads {
  private readonly stands: InstancedMesh;
  private readonly crowns: InstancedMesh;
  private readonly lamps: InstancedMesh;
  private readonly pips: InstancedMesh;
  private readonly clinics: InstancedMesh;
  private readonly clinicLamps: InstancedMesh;
  private readonly crosses: InstancedMesh;
  private readonly fills: InstancedMesh;
  private readonly beads: InstancedMesh;
  private readonly auras: InstancedMesh;
  private readonly glows: InstancedMesh;
  private readonly beams: InstancedMesh;
  private readonly all: InstancedMesh[];
  private readonly m = new Matrix4();
  private readonly o = new Object3D();
  private readonly c = new Color();
  /** How far each light has come up since the thing arrived, so that it does arrive. */
  private readonly lit = new Map<number, number>();
  private time = 0;

  constructor(scene: Scene, private readonly fx: Fx, shaft: PlaneGeometry, soft: Texture) {
    const solid = (g: BufferGeometry, glow = 1) => {
      const m = toyMaterial({ rim: 0.35 });
      m.toy.uGlow.value = glow;
      const mesh = new InstancedMesh(g, m, MOST);
      mesh.receiveShadow = true;
      return mesh;
    };
    const light = (g: BufferGeometry, opacity: number, o: { map?: Texture; paint?: boolean; side?: boolean; n?: number } = {}) =>
      new InstancedMesh(g, new MeshBasicMaterial({ transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false, ...(o.map ? { map: o.map } : {}), ...(o.paint ? { vertexColors: true } : {}), ...(o.side ? { side: DoubleSide } : {}), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), o.n ?? MOST * 2);
    const bright = (g: BufferGeometry, n = MOST) => new InstancedMesh(g, new MeshBasicMaterial({ fog: false }), n);

    this.stands = solid(plinth());
    this.crowns = solid(crown());
    this.clinics = solid(clinic());
    this.crosses = solid(medicine());
    this.crosses.castShadow = true;
    this.lamps = bright(lamps());
    this.clinicLamps = bright(clinicLamps());
    this.pips = bright(new CircleGeometry(0.052, 10).rotateX(-Math.PI / 2), MOST * PIPS);
    this.beads = bright(new BoxGeometry(0.05, 0.014, 0.1), COUNTING * SECONDS);
    this.fills = light(new RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), 0.85, { side: true });
    // An open tube that fades out as it goes up.
    const tube = new CylinderGeometry(0.92, 0.66, 1, 32, 6, true).translate(0, 0.5, 0);
    const p = tube.attributes.position!;
    tube.setAttribute('color', new Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => Array(3).fill((1 - p.getY(i)) ** 1.7)).flat(), 3));
    // Only the far side of it, so that all of the light is behind the thing and none of it is in front.
    this.auras = light(tube, 0.8, { paint: true });
    (this.auras.material as MeshBasicMaterial).side = BackSide;
    this.glows = light(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 0.75, { map: soft });
    this.beams = light(shaft, 0.6, { paint: true, side: true });
    this.all = [this.stands, this.crowns, this.lamps, this.pips, this.clinics, this.clinicLamps, this.crosses, this.fills, this.beads, this.auras, this.glows, this.beams];
    for (const i of this.all) {
      i.frustumCulled = false;
      i.count = 0;
      i.setColorAt(0, this.c.set('#ffffff'));
      scene.add(i);
    }
    for (const i of [this.stands, this.crowns, this.clinics, this.crosses]) for (let n = 0; n < MOST; n++) i.setColorAt(n, this.c);
  }

  update(dt: number, world: WorldView | null, calm: boolean): void {
    this.time += dt;
    const { m, o, c, time } = this;
    for (const i of this.all) i.count = 0;
    const put = (i: InstancedMesh, matrix: Matrix4, color?: Color) => {
      if (i.count >= i.instanceMatrix.count) return;
      i.setMatrixAt(i.count, matrix);
      if (color) i.setColorAt(i.count, color);
      i.count++;
    };
    const flat = (x: number, y: number, z: number, wide = 1, tall = 1) => m.makeScale(wide, tall, wide).setPosition(x, z, y);
    /** The glow round it and the light over it. */
    const shine = (x: number, y: number, z: number, wide: number, tall: number, k: number, color: Color) => {
      const breath = calm ? 1 : 1 + 0.06 * Math.sin(time * 2.6 + x);
      put(this.auras, flat(x, y, z + 0.02, wide * breath, tall), c.copy(color).multiplyScalar(k));
      put(this.glows, flat(x, y, z - PAD.item.h + 0.03, wide * 4.4 * breath), c.copy(color).multiplyScalar(k * 1.05));
      // Thinner where the thing itself is, or the best of them would be the hardest to make out.
      put(this.beams, pane(m, wide * 1.25, tall * 0.62, x, y, z + 0.02), c.copy(color).multiplyScalar(k * 0.3));
    };

    for (const [i, p] of (world?.pads ?? []).entries()) {
      const top = p.z + PAD.item.h;
      put(this.stands, flat(p.x, p.y, p.z));
      if (p.good) put(this.crowns, flat(p.x, p.y, p.z));
      const thing = world!.things?.find((t) => resting(p, t));
      const id = thing && thingSpec(thing.kind).weapon;
      const up = Math.max(0, Math.min(1, (this.lit.get(i) ?? 0) + dt * (id ? 2.6 : -4)));
      this.lit.set(i, up);
      const tier = id ? RARITIES.indexOf(weapon(id).rarity) : -1;
      const color = id ? new Color(RARITY[weapon(id).rarity].color) : EMPTY;
      put(this.lamps, flat(p.x, p.y, p.z), c.copy(color).multiplyScalar(id ? 1.35 : 0.55));
      // As many lights as it has going for it, for anybody who cannot tell the colours apart.
      // While it is counting, the clock has that part of the top to itself.
      const clock = !id && p.counts && p.wait > 0;
      for (let n = 0; n < PIPS && !clock; n++) {
        const a = Math.PI / 4 + (n - 2) * 0.3;
        for (const s of [0, Math.PI]) put(this.pips, flat(p.x + Math.cos(a + s) * 0.72, p.y + Math.sin(a + s) * 0.72, top + 0.014), c.copy(n <= tier ? color : EMPTY).multiplyScalar(n <= tier ? 1.6 : 0.35));
      }
      if (id) {
        const [tall, k] = AURA[tier]!;
        const pop = up * (2 - up);
        shine(p.x, p.y, top, 0.9 + tier * 0.05, tall * pop, k * pop * (up < 1 ? 1.6 : 1), color);
        if (!calm && Math.random() < dt * (1.5 + tier * tier * 1.7)) this.fx.emit('spark', p.x + (Math.random() - 0.5) * 1.1, p.y + (Math.random() - 0.5) * 1.1, top + Math.random() * tall * 0.5, { vz: 0.8 + tier * 0.25, g: 0, life: 0.8, size: 0.05 + tier * 0.01, color: RARITY[weapon(id).rarity].color });
      } else if (clock) {
        const { lights, lit, soon } = countdown(p, SECONDS);
        const beat = soon && !calm ? 0.75 + 0.25 * Math.cos((p.wait % 1) * Math.PI * 2) : 1;
        for (let n = 0; n < lights; n++) {
          // Clockwise from the far side, and the one that goes out next is the last one lit.
          const a = -Math.PI / 2 + (n / lights) * Math.PI * 2;
          o.position.set(p.x + Math.cos(a) * 0.7, top + 0.02, p.y + Math.sin(a) * 0.7);
          o.rotation.set(0, Math.PI / 2 - a, 0);
          o.scale.set(n < lit && soon ? 1.9 : 1, 1, n < lit && soon ? 1.5 : 1);
          o.updateMatrix();
          put(this.beads, o.matrix, n < lit ? (soon ? c.copy(SOON).multiplyScalar(1.5 * beat) : c.set(p.good ? '#ffc23d' : '#8f9ff0').multiplyScalar(0.9)) : c.copy(EMPTY).multiplyScalar(0.3));
        }
        // And for the last three, a thin light over it, so that it can be seen from across a room.
        if (soon) shine(p.x, p.y, top, 0.5, 1.5, 0.3 * beat, SOON);
      } else if (p.of > 0) put(this.fills, flat(p.x, p.y, top + 0.02, 0.58 * Math.max(0.05, 1 - p.wait / p.of)), c.set('#7f8fd8'));
    }

    for (const s of world?.food ?? []) {
      const full = s.kind === 1;
      // Out of a machine, and not one of the places.
      const loose = s.id >= 100;
      const base = s.z - (loose ? 0 : PAD.health.h);
      const here = s.wait <= 0;
      if (!loose) {
        put(this.clinics, flat(s.x, s.y, base));
        put(this.clinicLamps, flat(s.x, s.y, base), c.copy(WELL).multiplyScalar(here ? 1.15 : 0.28));
      }
      if (!here) {
        put(this.fills, flat(s.x, s.y, s.z + 0.03, 0.56 * Math.max(0.05, 1 - s.wait / SNACKS[s.kind]!.back)), c.copy(WELL).multiplyScalar(0.6));
        continue;
      }
      const size = loose ? 0.72 : full ? 1.42 : 1;
      o.position.set(s.x, s.z + (full ? 0.82 : 0.62) + (calm ? 0 : Math.sin(time * 2.2 + s.id) * 0.06), s.y);
      o.rotation.set(0, calm ? Math.PI / 4 : time * 1.1 + s.id, 0);
      o.scale.setScalar(size);
      o.updateMatrix();
      put(this.crosses, o.matrix);
      if (!loose) shine(s.x, s.y, s.z, full ? 1 : 0.78, full ? 2.1 : 1.05, full ? 1.15 : 0.7, WELL);
      if (!calm && Math.random() < dt * (full ? 9 : 3)) this.fx.emit('spark', s.x + (Math.random() - 0.5) * 0.8, s.y + (Math.random() - 0.5) * 0.8, s.z + 0.2, { vz: 1.1, g: 0, life: 0.7, size: 0.05, color: '#9ff7c9' });
    }
    for (const i of this.all) {
      i.instanceMatrix.needsUpdate = true;
      if (i.instanceColor) i.instanceColor.needsUpdate = true;
    }
  }
}
