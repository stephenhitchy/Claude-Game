import { AdditiveBlending, CircleGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, type PlaneGeometry, type Scene } from 'three';
import { colorHex, type Look } from '../../shared/looks.ts';
import { FEATHER, LANDING, PRIZE_STATE, RING } from '../../shared/sim/prize.ts';
import type { PrizeRow } from '../../shared/sim/round.ts';
import { audience, type Fx } from './fx.ts';
import { lean, throwShadow } from './lean.ts';
import type { Library } from './library.ts';
import { ribbon } from './outline.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';

/**
 * The ring everybody wants: a pop-up VIP area. A circle of red carpet with a
 * gold edge, whatever it is worth turning in the middle, and a thick band
 * round it that fills up in the colour of whoever is holding it.
 */
const STEPS = 72;
const round = (r: number) => Array.from({ length: STEPS }, (_, i) => [Math.sin((i / STEPS) * Math.PI * 2) * r, Math.cos((i / STEPS) * Math.PI * 2) * r] as const);
const dashes = (r: number, wide: number) => {
  const g = ribbon(round(r), wide);
  // Every third piece is missing, so you can see it turn.
  const all = [...g.index!.array];
  g.setIndex(all.filter((_, i) => Math.floor(i / 6) % 6 < 3));
  return g;
};
const paint = (color: string, opacity: number, order: number, glow = false) => {
  const m = new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -3 - order });
  if (glow) m.blending = AdditiveBlending;
  return m;
};
const RED = new Color('#ff3b55');

export class Vip {
  private readonly root = new Group();
  private readonly floor = new Group();
  private readonly carpet: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly band: Mesh;
  private readonly rail: Mesh;
  private readonly aim: Mesh;
  private readonly beam: Mesh;
  private readonly prizes: Record<number, Mesh>;
  private readonly toy: ToyMaterial;
  private id = -1;
  private shown = 0;
  private fill = 0;
  private down = true;
  private high = 0;
  private time = 0;
  private readonly tint = new Color();

  constructor(scene: Scene, lib: Library, private readonly fx: Fx, shaft: PlaneGeometry) {
    const lay = <T extends Mesh>(m: T, y: number, order: number): T => {
      m.position.y = y;
      m.renderOrder = order;
      this.floor.add(m);
      return m;
    };
    const turn = (g: CircleGeometry | ReturnType<typeof ribbon>) => g.rotateX(-Math.PI / 2);
    this.carpet = lay(new Mesh(turn(new CircleGeometry(RING, 56)) as CircleGeometry, paint('#c2204f', 0.5, 0)), 0.02, 1);
    lay(new Mesh(turn(ribbon(round(RING - 0.06), 0.1)), paint('#ffcf5a', 1, 1)), 0.026, 2);
    lay(new Mesh(turn(ribbon(round(RING * 0.52), 0.035)), paint('#ffcf5a', 0.7, 1)), 0.026, 2);
    // Empty track, then what has been filled of it.
    lay(new Mesh(turn(ribbon(round(RING + 0.17), 0.24)), paint('#131c38', 0.62, 1)), 0.028, 2);
    this.band = lay(new Mesh(turn(ribbon(round(RING + 0.17), 0.24)), paint('#ffffff', 1, 2)), 0.032, 3);
    this.rail = lay(new Mesh(turn(dashes(RING + 0.17, 0.24)), paint('#ff3b55', 1, 3)), 0.036, 4);
    this.aim = lay(new Mesh(turn(dashes(RING, 0.1)), paint('#ffffff', 0.9, 3)), 0.04, 4);
    this.beam = new Mesh(shaft, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
    this.beam.scale.set(2.1, 1.7, 2.1);
    this.toy = toyMaterial({ rim: 0.8 });
    this.prizes = Object.fromEntries(([[5, 'gem'], [FEATHER, 'plume']] as const).map(([v, name]) => {
      const g = lib.props.get(name)!;
      const m = new Mesh(g, this.toy);
      m.castShadow = true;
      throwShadow(m, lean(g, 0.06));
      this.root.add(m);
      return [v, m];
    }));
    this.root.add(this.floor, this.beam);
    this.root.visible = false;
    scene.add(this.root);
  }

  /** `kick` shakes the camera. `look` says what colour somebody is. */
  update(row: PrizeRow | null, dt: number, calm: boolean, look: (slot: number) => Look, kick: (k: number) => void): void {
    this.time += dt;
    this.root.visible = !!row;
    if (!row) {
      this.id = -1;
      this.shown = 0;
      return;
    }
    const [id, xx, yy, v, holder, progress, state, ms, zz = 0] = row;
    const [x, y, z] = [xx / 100, yy / 100, zz / 100];
    const key = id * 100 + v;
    if (key !== this.id) {
      this.id = key;
      this.shown = this.fill = 0;
      this.down = state !== PRIZE_STATE.landing;
    }
    const { time } = this;
    const S = PRIZE_STATE;
    this.root.position.set(x, z, y);
    this.shown = Math.min(1, this.shown + dt * 3.4);
    const pop = 1 + 0.5 * Math.exp(-this.shown * 6) * Math.sin(this.shown * 14) - (1 - this.shown) ** 3;
    this.floor.scale.setScalar(Math.max(0.01, pop));

    /* On the way down. */
    const left = ms / 1000;
    const landing = state === S.landing;
    if (!landing && !this.down) {
      this.down = true;
      this.fx.low = z;
      this.fx.slam(x, y, v >= FEATHER ? 1.35 : 1.05, calm);
      this.fx.ring(x, y, RING * 1.9, v >= FEATHER ? '#ffd45c' : '#8fe8ff', 0.5);
      this.fx.low = 0;
      this.fx.sparks(x, y, z + 0.5, calm ? 6 : 24, v >= FEATHER ? '#ffe9a0' : '#c9f4ff', 6);
      kick(0.4);
    }
    this.aim.visible = landing;
    if (landing) {
      const k = 1 + (left / LANDING) * 0.9;
      this.aim.scale.set(k, 1, k);
      this.aim.rotation.y = calm ? 0 : time * 1.6;
    }
    const drop = landing ? Math.min(1, left / 0.45) : 0;
    const prize = this.prizes[v] ?? this.prizes[5]!;
    for (const m of Object.values(this.prizes)) m.visible = m === prize && (!landing || left < 0.5);
    const contested = state === S.contested;
    const shake = contested && !calm ? Math.sin(time * 46) * 0.035 : 0;
    // Up out of the way of whoever is standing under it.
    this.high += ((state === S.held || contested ? 1.05 : 0) - this.high) * Math.min(1, dt * 6);
    prize.position.set(shake, 1.25 + this.high + Math.sin(time * 2.2) * 0.1 + drop * drop * 11, 0);
    prize.rotation.y = calm ? Math.PI / 4 : time * (contested ? 0.5 : 1.5 + this.fill * 7);
    prize.scale.setScalar(v >= FEATHER ? 1.85 : 1.75 + (contested ? 0.08 * Math.sin(time * 23) : 0));

    /* Whose is it? */
    this.fill += (progress / 100 - this.fill) * Math.min(1, dt * 14);
    const colour = this.tint.set(holder >= 0 ? colorHex(look(holder).color) : '#ffffff');
    const band = this.band.material as MeshBasicMaterial;
    this.band.visible = !landing && this.fill > 0.004;
    this.band.geometry.setDrawRange(0, Math.ceil(STEPS * this.fill) * 6);
    // Brighter than it should be, so nobody asks.
    band.color.copy(colour).multiplyScalar(state === S.held ? 1.35 + 0.25 * Math.sin(time * 12) : 1);
    band.opacity = contested ? 0.45 : 1;
    this.rail.visible = contested;
    this.rail.rotation.y = calm ? 0 : -time * 2.4;
    this.carpet.material.color.set('#c2204f').lerp(contested ? RED : colour, contested ? 0.6 : state === S.held ? 0.42 : 0);
    this.carpet.material.opacity = 0.46 + (contested && !calm ? 0.16 * Math.sin(time * 16) : 0) + (state === S.held ? 0.1 : 0);
    this.beam.rotation.y = audience.yaw - Math.PI / 4;
    const beam = this.beam.material as MeshBasicMaterial;
    beam.color.set(v >= FEATHER ? '#ffb52e' : '#5fd6ff');
    beam.opacity = (landing ? 0.3 + 0.3 * Math.max(0, Math.sin(time * 14)) : 0.62) * this.shown;
    if (!calm && !landing && Math.random() < dt * 16) {
      const a = Math.random() * Math.PI * 2;
      this.fx.emit('spark', x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6, z + 0.5 + Math.random() * 1.6, { vz: 0.9, g: 0, life: 0.6, size: 0.06, color: v >= FEATHER ? '#ffe9a0' : '#c9f4ff' });
    }
    // Being filled should look like it is being pulled out of the ground.
    if (state === S.held && !calm && Math.random() < dt * 30) {
      const a = this.fill * Math.PI * 2;
      this.fx.emit('spark', x + Math.sin(a) * (RING + 0.17), y - Math.cos(a) * (RING + 0.17), z + 0.1, { vz: 2.2, g: 5, life: 0.45, size: 0.09, color: `#${colour.getHexString()}` });
    }
  }
}
