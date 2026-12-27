import { AdditiveBlending, BoxGeometry, type BufferGeometry, Color, CylinderGeometry, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RingGeometry, type Scene, Shape, ShapeGeometry, Vector3 } from 'three';
import { LOAD_SIZE } from '../../shared/sim/chaos/cargo.ts';
import type { WorldView } from '../net/game.ts';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { type GigEvent, marks, nowMap, vents } from '../gigs.ts';
import type { Fx } from './fx.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';

const STREAKS = 72;
const MARKS = 90;
const { sin, max, min } = Math;

/** Seconds a plant is trusted to be chewing, if nobody says it has stopped. */
const CHEWING = 3;
const HAUNTED = 1.25;

/**
 * The moving parts that are not things: what the claw and the wrecking ball
 * hang from, the ring that says whose turn it is, wind coming up through a
 * grating, and arrows on anything that carries you off.
 */
export class Rigs {
  private readonly cable: Mesh;
  private readonly chain: Mesh;
  private readonly ring: InstancedMesh;
  private readonly wind: InstancedMesh;
  private readonly arrows: InstancedMesh;
  private readonly foam: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly at = new Vector3();
  private readonly s = new Vector3();
  private time = 0;
  /** The top of the water, which can be seen through, and for how much longer it is dangerous. */
  private readonly pools: Array<{ mesh: Mesh; m: MeshStandardMaterial; calm: Color; hot: number }> = [];

  /** Plants with their mouths full, and for how much longer at most. */
  readonly shut = new Map<number, number>();
  /** Whoever is lifting the furniture. */
  private ghost: { mesh: Mesh; m: ToyMaterial; thing: number; t: number; side: number } | null = null;

  constructor(private readonly scene: Scene, private readonly fx: Fx, private readonly model: (name: string) => BufferGeometry | null) {
    const steel = toyMaterial({ rim: 0.2 });
    steel.color.set('#39406b');
    const line = (r: number) => {
      const m = new Mesh(new CylinderGeometry(r, r, 1, 8, 1, true).translate(0, 0.5, 0), new MeshBasicMaterial({ color: '#39406b', fog: false }));
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    this.cable = line(0.035);
    this.chain = line(0.075);
    const many = (g: InstancedMesh['geometry'], m: InstancedMesh['material'], n: number, order: number) => {
      const i = new InstancedMesh(g, m, n);
      i.count = 0;
      i.frustumCulled = false;
      i.renderOrder = order;
      scene.add(i);
      return i;
    };
    this.ring = many(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ff4f9a', transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }), 6, 3);
    this.wind = many(new BoxGeometry(0.045, 0.9, 0.045), new MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.34, depthWrite: false, blending: AdditiveBlending, fog: false }), STREAKS, 6);
    const chev = new Shape();
    for (const [i, [x, y]] of ([[-0.18, -0.3], [0, -0.3], [0.24, 0], [0, 0.3], [-0.18, 0.3], [0.06, 0]] as const).entries()) i ? chev.lineTo(x, y) : chev.moveTo(x, y);
    this.arrows = many(new ShapeGeometry(chev).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffcb45', side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), MARKS, 1);
    this.foam = many(new BoxGeometry(0.62, 0.012, 0.075), new MeshBasicMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.55, depthWrite: false }), MARKS, 1);
  }

  setMap(map: StreetMap): void {
    this.shut.clear();
    if (this.ghost) this.ghost.t = 0;
    for (const p of this.pools.splice(0)) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.m.dispose();
    }
    for (const p of map.layout) {
      if (!p.fill || !p.size) continue;
      const calm = new Color(p.paint ?? (p.belt ? '#1f5fa8' : '#49c4e8'));
      const m = new MeshStandardMaterial({ color: calm.clone(), roughness: 0.12, metalness: 0.15, transparent: true, opacity: p.belt || p.paint ? 0.72 : 0.5, depthWrite: false });
      const mesh = new Mesh(new PlaneGeometry(p.size.w, p.size.d).rotateX(-Math.PI / 2), m);
      mesh.position.set(p.x, (p.z ?? 0) + p.size.h + p.fill, p.y);
      mesh.receiveShadow = true;
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      this.pools.push({ mesh, m, calm, hot: 0 });
    }
  }
  /** Something electric is in there. */
  hear(e: GigEvent): void {
    if (e.id === 'flytrap') {
      if (e.s === 0) this.shut.set(e.n ?? -1, CHEWING);
      else this.shut.delete(e.n ?? -1);
    }
    if (e.id === 'ghost') this.haunt(e.n ?? -1, e.s === 0 ? HAUNTED + 0.25 : 0.25);
    if (e.id === 'cavein') this.roof = { x: e.x / 100, y: e.y / 100, r: (e.n ?? 300) / 100, t: 1.1 };
    const p = e.id === 'pool' ? this.pools[e.n ?? 0] : null;
    if (p) p.hot = e.s === 1 ? 2.4 : e.s === 2 ? 0.7 : 0;
  }

  /** Dust, from where the ceiling was. */
  private roof = { x: 0, y: 0, r: 0, t: 0 };
  private haunt(thing: number, t: number): void {
    if (!this.ghost) {
      const g = this.model('ghost');
      if (!g) return;
      const m = toyMaterial({ rim: 0.9 });
      m.toy.uGlow.value = 1.2;
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.ghost = { mesh, m, thing, t, side: 1 };
    }
    if (this.ghost.thing !== thing) this.ghost.side = -this.ghost.side;
    this.ghost.thing = thing;
    this.ghost.t = t;
  }
  private spirits(world: WorldView, dt: number, calm: boolean): void {
    for (const [id, t] of this.shut) t > dt ? this.shut.set(id, t - dt) : this.shut.delete(id);
    const { roof } = this;
    if (roof.t > 0) {
      roof.t -= dt;
      if (Math.random() < dt * (calm ? 14 : 44)) {
        const [a, d] = [Math.random() * 6.28, Math.sqrt(Math.random()) * roof.r];
        this.fx.emit('puff', roof.x + sin(a) * d, roof.y + Math.cos(a) * d, 2.5 + Math.random() * 3, { color: '#8a7464', vz: -4, size: 0.3, life: 0.7 });
      }
    }
    const { ghost } = this;
    if (!ghost) return;
    ghost.t -= dt;
    ghost.mesh.visible = ghost.t > 0;
    const t = ghost.t > 0 ? world.things?.find((q) => q.id === ghost.thing) : null;
    if (!t) return;
    // Behind it and a little to one side, the way you would carry a wardrobe if you had no feet.
    const k = min(1, ghost.t / 0.25);
    ghost.m.toy.uFade.value = 0.82 * k;
    ghost.mesh.position.set(t.x - 0.55 + 0.3 * ghost.side, t.z - 0.35 + (calm ? 0 : 0.08 * sin(this.time * 5)), t.y - 0.55 - 0.3 * ghost.side);
    ghost.mesh.rotation.set(0, Math.PI / 4 + (calm ? 0 : 0.2 * sin(this.time * 3)), 0);
    ghost.mesh.scale.setScalar(0.95 + (1 - k) * 0.5);
    if (!calm && Math.random() < dt * 16) this.fx.emit('spark', t.x + (Math.random() - 0.5) * 0.8, t.y + (Math.random() - 0.5) * 0.8, t.z, { color: '#a8e8ff', vz: 1.6, size: 0.09, life: 0.5 });
  }

  update(world: WorldView, dt: number, calm: boolean): void {
    this.time += dt;
    this.spirits(world, dt, calm);
    for (const p of this.pools) {
      p.hot = max(0, p.hot - dt);
      const on = p.hot > 0;
      p.m.color.copy(p.calm);
      p.m.emissive.set(on ? '#ffe45c' : '#000000');
      p.m.emissiveIntensity = on ? (calm ? 0.5 : 0.35 + 0.4 * Math.abs(sin(this.time * 31) * sin(this.time * 17))) : 0;
      const { x, y: top, z } = p.mesh.position;
      const { width: w, height: d } = (p.mesh.geometry as PlaneGeometry).parameters;
      if (on && !calm && Math.random() < dt * 40) this.fx.emit('spark', x + (Math.random() - 0.5) * w, z + (Math.random() - 0.5) * d, top + 0.05, { color: '#fff6a0', vz: 4, size: 0.1, life: 0.4 });
      // Anybody wading leaves some of it in the air.
      for (const o of world.owls) {
        if (o.dead > 0 || o.z > top - 0.1 || Math.abs(o.x - x) > w / 2 || Math.abs(o.y - z) > d / 2) continue;
        if (Math.random() < dt * 5 * min(3, Math.hypot(o.vx, o.vy))) this.fx.emit('drop', o.x, o.y, top + 0.05, { color: '#bfe9ff', vx: -o.vx * 0.2, vy: -o.vy * 0.2, vz: 2.4, size: 0.07, life: 0.45 });
      }
    }
    const tick = world.tick ?? 0;
    const map = world.map && nowMap(world.map, world.things);
    const claw = world.things?.find((t) => t.kind === 'claw');
    const ball = world.things?.find((t) => t.kind === 'ball');
    const lights = world.things?.find((t) => t.kind === 'chandelier');
    const load = world.things?.find((t) => t.kind === 'load');
    this.cable.visible = !!claw || !!lights || !!load;
    if (load) {
      const top = load.z + LOAD_SIZE.h;
      this.cable.position.set(load.x, (top + 12.9) / 2, load.y);
      this.cable.scale.y = 12.9 - top;
    }
    if (lights) {
      // The chain is part of it as far as anybody can see. This is the rest.
      this.cable.position.set(lights.x, lights.z + 8.4, lights.y);
      this.cable.scale.y = 8;
    }
    if (claw) {
      // Straight up, and out of the picture. Nobody has ever asked.
      this.cable.position.set(claw.x, claw.z + 0.6, claw.y);
      this.cable.scale.y = 14;
    }
    const pin = map?.gigs?.ball;
    this.chain.visible = !!ball && !!pin;
    if (ball && pin) {
      const top = this.s.set(pin.x, pin.rope + 1.1, pin.y);
      this.at.set(ball.x, ball.z + 0.95, ball.y);
      top.sub(this.at);
      const long = top.length();
      this.chain.position.copy(this.at);
      this.chain.quaternion.setFromUnitVectors(this.up, top.normalize());
      // Past the pin, to a crane that is out of shot.
      this.chain.scale.set(1, long + 8, 1);
    }
    // Under the claw, while it is making up its mind and until it has.
    let n = 0;
    if (claw && claw.a > 1.5) {
      const floor = world.floorAt?.(claw.x, claw.y, claw.z) ?? 0;
      const beat = calm ? 0 : sin(this.time * 14) * 0.08;
      for (const r of [0.95 + beat, 0.45 - beat]) this.ring.setMatrixAt(n++, this.m.makeScale(r, 1, r).setPosition(claw.x, floor + 0.05, claw.y));
    }
    const drop = map?.gigs?.chandelier;
    if (lights && drop && lights.a > 0.5) for (const r of [drop.r, drop.r * 0.62, drop.r * 0.26]) this.ring.setMatrixAt(n++, this.m.makeScale(r + (calm ? 0 : 0.05 * sin(this.time * 20)), 1, r).setPosition(lights.x, 0.05, lights.y));
    // Under the load, for as long as the brake is squealing and until it lands.
    if (load && (load.mode === 1 || load.mode === 2)) {
      const floor = world.floorAt?.(load.x, load.y, load.z) ?? 0;
      for (const r of [1.9, 1.2, 0.5]) this.ring.setMatrixAt(n++, this.m.makeScale(r + (calm ? 0 : 0.06 * sin(this.time * 20)), 1, r * 0.8).setPosition(load.x, floor + 0.05, load.y));
    }
    this.show(this.ring, n);

    n = 0;
    if (map) for (const { p, on, soon } of vents(map, tick)) {
      const { w, d } = p.size!;
      const top = (p.z ?? 0) + p.size!.h;
      if (!on && soon < 1.1 && !calm && Math.random() < dt * 22) this.fx.smoke(p.x + (Math.random() - 0.5) * w, p.y + (Math.random() - 0.5) * d, top + 0.1, '#8f97c8', 0.22);
      if (!on) continue;
      const each = min(16, Math.floor(STREAKS / 4));
      for (let i = 0; i < each && n < STREAKS; i++) {
        const k = (((this.time * 1.9 + i * 0.317) % 1) + 1) % 1;
        const h = p.gust!.up + 1;
        this.at.set(p.x + (((i * 7) % each) / each - 0.5) * w * 0.9, top + k * h, p.y + (((i * 11) % each) / each - 0.5) * d * 0.9);
        this.s.set(1, 0.5 + sin(k * Math.PI) * 1.2, 1);
        this.wind.setMatrixAt(n++, this.m.compose(this.at, this.q.identity(), this.s));
      }
      if (!calm && Math.random() < dt * 30) this.fx.emit('puff', p.x + (Math.random() - 0.5) * w, p.y + (Math.random() - 0.5) * d, top + 0.2, { color: '#c5d3ff', vz: 7, g: 0, size: 0.3, life: 0.7 });
    }
    this.show(this.wind, n);

    let [a, f] = [0, 0];
    if (map) for (const q of marks(map, calm ? 0 : tick, MARKS)) {
      this.at.set(q.x, q.z + (q.water ? 0.02 : 0.018), q.y);
      this.q.setFromAxisAngle(this.up, -q.a);
      const k = max(0.01, q.k);
      this.s.set(q.water ? k : 0.7 + 0.3 * k, 1, q.water ? 1 : k);
      this.m.compose(this.at, this.q, this.s);
      if (q.water) this.foam.setMatrixAt(f++, this.m);
      else this.arrows.setMatrixAt(a++, this.m);
    }
    this.show(this.arrows, a);
    this.show(this.foam, f);
  }
  private show(i: InstancedMesh, n: number): void {
    i.count = n;
    i.visible = n > 0;
    if (n) i.instanceMatrix.needsUpdate = true;
  }
}
