import { type BufferGeometry, ConeGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, Quaternion, type Scene, TorusGeometry, Vector3 } from 'three';
import { TICK_DT } from '../../shared/constants.ts';
import type { Ride } from '../../shared/sim/arena.ts';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { ZONE_KINDS } from '../../shared/sim/round.ts';
import { blowing, rideAt } from '../../shared/sim/movement.ts';
import type { GigEvent } from '../gigs.ts';
import type { WorldView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import { DOG, pressAt } from '../../shared/sim/chaos/scrap.ts';
import { spun, type Spinner } from '../../shared/sim/chaos/works.ts';
import { toyMaterial } from './toy.ts';

const { sin, cos, max, min, PI } = Math;
/** How high over your feet your hands are. */
const HANDS = 1.2;
const UP = new Vector3(0, 1, 0);

/** Is it one of the moments when all the lights are out? */
export const midnight = (map: StreetMap | undefined, tick: number): boolean => !!map?.gigs?.midnight && blowing(map.gigs.midnight, tick);

/**
 * The moving parts of a building that are not things in the street: the arms
 * of empty suits, vines and wires with somebody on them, bad air, and doors
 * that are making up their minds. What is true comes from the server; this is
 * what it looks like.
 */
export class Fittings {
  /** Gates that have started to go, by place in the layout, and seconds since. */
  readonly creak = new Map<number, number>();
  /** Levers that have just been pulled. */
  readonly pulled = new Map<number, number>();
  private readonly arms = new Map<number, { mesh: Mesh; t: number; mood: 0 | 1 | 2 }>();
  private readonly ropes: Array<{ ride: Ride; line: Mesh; grip: Mesh; at: Vector3; top: Vector3; home: Vector3 }> = [];
  private readonly spins: Array<{ s: Spinner; mesh: Mesh | null }> = [];
  /** The head of the press, what the magnet hangs from, and what the dog would like to be off. */
  private head: Mesh | null = null;
  private cable: Mesh | null = null;
  private chain: Mesh | null = null;
  private wheel: Mesh | null = null;
  /** The two hands of a clock on a wall, the long one first. */
  private hands: Mesh[] = [];
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  private map: StreetMap | null = null;
  private time = 0;

  constructor(private readonly scene: Scene, private readonly fx: Fx, private readonly model: (name: string) => BufferGeometry | null) {}

  setMap(map: StreetMap): void {
    this.map = map;
    this.creak.clear();
    this.pulled.clear();
    for (const a of this.arms.values()) this.scene.remove(a.mesh);
    this.arms.clear();
    for (const r of this.ropes.splice(0)) {
      this.scene.remove(r.line, r.grip);
      r.line.geometry.dispose();
      r.grip.geometry.dispose();
    }
    for (const o of this.spins.splice(0)) if (o.mesh) this.scene.remove(o.mesh);
    for (const s of map.gigs?.spinners ?? []) this.spins.push({ s, mesh: null });
    for (const m of [this.head, this.cable, this.chain, this.wheel]) if (m) this.scene.remove(m);
    this.head = this.cable = this.chain = this.wheel = null;
    for (const h of this.hands.splice(0)) {
      this.scene.remove(h);
      h.geometry.dispose();
    }
    const { dial } = map.gigs ?? {};
    if (dial) this.hands = [[0.86, 0.05], [0.56, 0.085]].map(([long, wide]) => {
      // A blade, from a little behind the middle to a point.
      const m = new Mesh(new CylinderGeometry(0.004, dial.r * wide!, dial.r * long! * 1.16, 4, 1).translate(0, dial.r * long! * 0.42, 0).scale(1, 1, 0.3), new MeshBasicMaterial({ color: '#1c1426' }));
      m.position.set(dial.x, dial.z, dial.y);
      this.scene.add(m);
      return m;
    });
    const line = (r: number, color: string) => {
      const m = new Mesh(new CylinderGeometry(r, r, 1, 6, 1).translate(0, 0.5, 0), new MeshBasicMaterial({ color }));
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    };
    if (map.gigs?.magnet) this.cable = line(0.05, '#22222e');
    if (map.gigs?.dog) this.chain = line(0.035, '#aab4dc');
    for (const ride of map.gigs?.rides ?? []) {
      const vine = ride.look !== 'wire';
      const bar = ride.look === 'trapeze';
      const line = new Mesh(new CylinderGeometry(vine ? 0.045 : 0.015, vine ? 0.06 : 0.015, 1, 6, 1).translate(0, 0.5, 0), new MeshBasicMaterial({ color: bar ? '#ffe9ae' : vine ? '#4f8a48' : '#dfe6ff' }));
      const grip = new Mesh(bar ? new CylinderGeometry(0.04, 0.04, 0.9, 8).rotateZ(PI / 2) : vine ? new ConeGeometry(0.17, 0.42, 7).translate(0, -0.1, 0) : new TorusGeometry(0.17, 0.035, 6, 14), toyMaterial({ rim: 0.5 }));
      if (!vine) grip.rotation.y = PI / 4;
      for (const m of [line, grip]) {
        m.frustumCulled = false;
        this.scene.add(m);
      }
      grip.castShadow = true;
      const mid = rideAt(ride, false, 0.5);
      const home = new Vector3(ride.a[0], ride.a[2] + HANDS, ride.a[1]);
      this.ropes.push({ ride, line, grip, at: home.clone(), home, top: new Vector3(mid.x, max(ride.a[2], ride.b[2]) + 7, mid.y) });
    }
  }

  hear(e: GigEvent): void {
    const id = e.n ?? -1;
    if (e.id === 'armor') {
      const a = this.arms.get(id);
      if (a) Object.assign(a, { t: 0, mood: e.s === 0 ? 1 : 2 });
    } else if (e.id === 'lever') this.pulled.set(id, 0.6);
    else if (e.s === 0 && ['door', 'shelf', 'floor', 'crack', 'glass'].includes(e.id)) this.creak.set(id, 0);
    else if (e.s === 1 || e.s === 2) this.creak.delete(id);
    if (e.id === 'passage') {
      const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
      this.fx.ring(x, y, 1.1, '#b98aff', 0.4, z + 0.06);
      this.fx.sparks(x, y, z + 0.9, 14, e.s ? '#d8c4ff' : '#8f6aff', 4);
    }
  }

  update(world: WorldView, dt: number, calm: boolean): void {
    this.time += dt;
    for (const [id, t] of this.creak) t > 3 ? this.creak.delete(id) : this.creak.set(id, t + dt);
    for (const [id, t] of this.pulled) t <= dt ? this.pulled.delete(id) : this.pulled.set(id, t - dt);
    this.suits(world, dt);
    this.swings(world, dt, calm);
    this.air(world, dt, calm);
    this.rounds(world, dt, calm);
    this.scrap(world, dt, calm);
    this.tell(world);
  }
  /** Midnight is when both of them are at the top. Everybody can see it coming, which has never helped. */
  private tell(world: WorldView): void {
    const m = world.map?.gigs?.midnight;
    if (!m || !this.hands.length) return;
    const s = ((world.tick ?? 0) * TICK_DT + m.from) % m.every;
    const k = s < m.lasts ? 1 : (s - m.lasts) / (m.every - m.lasts);
    this.hands[0]!.rotation.z = -2 * PI * k;
    this.hands[1]!.rotation.z = (PI / 6) * (1 - k);
  }
  private between(m: Mesh, a: Vector3, b: Vector3): void {
    m.position.copy(a);
    this.v.copy(b).sub(a);
    m.scale.set(1, this.v.length(), 1);
    m.quaternion.copy(this.q.setFromUnitVectors(UP, this.v.normalize()));
  }
  /** Something coming down, something hanging, and something on a chain. */
  private scrap(world: WorldView, dt: number, calm: boolean): void {
    const { press, dog, magnet, wheel } = this.map?.gigs ?? {};
    if (wheel) {
      const g = this.wheel ? null : this.model('wheel');
      if (g) {
        this.wheel = new Mesh(g, toyMaterial({ rim: 0.3 }));
        this.wheel.castShadow = true;
        this.wheel.position.set(wheel.x, wheel.z, wheel.y);
        this.scene.add(this.wheel);
      }
      if (this.wheel) this.wheel.rotation.x = -((world.tick ?? 0) * TICK_DT * wheel.pace);
    }
    if (press) {
      if (!this.head) {
        const g = this.model('press');
        if (g) {
          this.head = new Mesh(g, toyMaterial({ rim: 0.3 }));
          this.head.castShadow = true;
          this.scene.add(this.head);
        }
      }
      const { z, mood } = pressAt(press, world.tick ?? 0);
      const shake = mood === 'warn' && !calm ? 0.03 * sin(this.time * 60) : 0;
      this.head?.position.set(press.x + shake, (press.z ?? 0) + z, press.y);
      if (mood === 'warn' && !calm && Math.random() < dt * 20) this.fx.sparks(press.x + (Math.random() - 0.5) * press.w, press.y + press.d / 2, z, 1, '#ffcb45', 2);
    }
    const [m, d] = [world.things?.find((t) => t.kind === 'magnet'), world.things?.find((t) => t.kind === 'dog')];
    if (this.cable && magnet) {
      this.cable.visible = !!m;
      if (m) this.between(this.cable, this.w.set(m.x, m.z + 0.6, m.y), new Vector3(m.x, magnet.z + 3.4, m.y));
      if (m?.mode && !calm && Math.random() < dt * 26) {
        const a = Math.random() * PI * 2;
        this.fx.emit('spark', m.x + sin(a) * magnet.r * 0.8, m.y + cos(a) * magnet.r * 0.8, m.z - 2.4 * Math.random(), { color: '#8fb4ff', vz: 5, g: 0, size: 0.09, life: 0.4 });
      }
    }
    if (this.chain && dog) {
      this.chain.visible = !!d;
      if (d) this.between(this.chain, this.w.set(dog.x, (dog.z ?? 0) + 0.22, dog.y), new Vector3(d.x + cos(d.a) * 0.18, d.z + ((d.mode ?? 0) & 7 ? 0.55 : 0.26), d.y + sin(d.a) * 0.18));
      if (d && !calm && ((d.mode ?? 0) & 7) === DOG.asleep && Math.random() < dt * 1.2) this.fx.emit('puff', d.x + 0.5, d.y, d.z + 0.7, { color: '#cfe0ff', vz: 0.9, g: 0, size: 0.14, grow: 0.5, life: 1.3 });
    }
  }

  private suits(world: WorldView, dt: number): void {
    for (const t of world.things ?? []) {
      if (t.kind !== 'armor') continue;
      let a = this.arms.get(t.id);
      if (!a) {
        const g = this.model('armor_arm');
        if (!g) return;
        const mesh = new Mesh(g, toyMaterial({ rim: 0.3 }));
        mesh.castShadow = true;
        mesh.rotation.order = 'YXZ';
        this.scene.add(mesh);
        this.arms.set(t.id, (a = { mesh, t: 9, mood: 0 }));
      }
      a.t += dt;
      const face = PI / 2 - (this.map?.layout[t.id]?.turn ?? 0);
      // Its right shoulder.
      a.mesh.position.set(t.x + cos(face) * 0.4, t.z + 1.32, t.y - sin(face) * 0.4);
      let [lift, turn] = [0, 0];
      if (a.mood === 1) lift = -1.9 * min(1, a.t / 0.34) ** 0.6 + 0.05 * sin(this.time * 40);
      else if (a.mood === 2) {
        const k = min(1, a.t / 0.13);
        const home = max(0, min(1, (a.t - 0.7) / 0.9));
        lift = (-1.9 + 2.3 * k) * (1 - home);
        turn = (0.9 - 1.9 * k) * (1 - home);
      }
      a.mesh.rotation.set(lift, face + turn, 0);
    }
  }

  private swings(world: WorldView, dt: number, calm: boolean): void {
    for (const [i, r] of this.ropes.entries()) {
      const on = world.owls.find((o) => o.dead <= 0 && !!o.ride && (o.ride - 1) >> 1 === i);
      const vine = r.ride.look !== 'wire';
      if (on) r.at.set(on.x, on.z + HANDS, on.y);
      else if (vine) {
        // It hangs where it was left, and thinks about swinging back.
        const near = r.at.distanceToSquared(r.home) < r.at.distanceToSquared(this.w.set(r.ride.b[0], r.ride.b[2] + HANDS, r.ride.b[1])) ? r.home : this.w;
        this.v.copy(near);
        if (!calm) this.v.add(new Vector3(sin(this.time * 1.4 + i) * 0.16, 0, cos(this.time * 1.1 + i) * 0.12));
        r.at.lerp(this.v, min(1, dt * 3));
      } else r.at.lerp(r.home, min(1, dt * 1.6));
      r.grip.position.copy(r.at);
      if (vine) {
        this.v.copy(r.top).sub(r.at);
        const long = this.v.length();
        r.line.position.copy(r.at);
        r.line.quaternion.copy(this.q.setFromUnitVectors(UP, this.v.normalize()));
        r.line.scale.set(1, long, 1);
      } else {
        // The part between your hands and the wire.
        r.line.position.copy(r.at);
        r.line.quaternion.identity();
        r.line.scale.set(1, 0.36, 1);
        if (on && Math.random() < dt * 30) this.fx.sparks(on.x, on.y, on.z + HANDS + 0.4, 1, '#ffe9ae', 2);
      }
    }
  }

  /** Whatever goes round. The model has its first arm along x, or it is a plank until there is one. */
  private rounds(world: WorldView, dt: number, calm: boolean): void {
    for (const o of this.spins) {
      const { s } = o;
      if (!o.mesh) {
        const g = this.model(`spin_${s.look}`);
        if (!g) continue;
        o.mesh = new Mesh(g, toyMaterial({ rim: 0.3 }));
        o.mesh.castShadow = true;
        o.mesh.position.set(s.x, s.z, s.y);
        this.scene.add(o.mesh);
      }
      const { a, v } = spun(s, world.tick ?? 0);
      o.mesh.rotation.y = -a;
      if (!calm && Math.abs(v) > 3) for (let i = 0; i < s.arms; i++) if (Math.random() < dt * 24) {
        const q = a + (i / s.arms) * PI * 2;
        this.fx.emit('puff', s.x + cos(q) * s.r, s.y + sin(q) * s.r, s.z + 0.2, { color: '#e8f0ff', vz: 0.2, g: 0, size: 0.2, grow: 0.5, life: 0.35 });
      }
    }
  }

  /** Green, drifting, and on its way to a lamp. */
  private air(world: WorldView, dt: number, calm: boolean): void {
    for (const [, kind, x100, y100, r100, , z100 = 0] of world.zones) {
      if (ZONE_KINDS[kind] !== 'gas') continue;
      const [x, y, r, z] = [x100 / 100, y100 / 100, r100 / 100, z100 / 100];
      const n = dt * (calm ? 12 : 30) * r;
      for (let i = 0; i < n || Math.random() < n - i; i++) {
        const [a, d] = [Math.random() * PI * 2, Math.sqrt(Math.random()) * r];
        this.fx.emit('puff', x + sin(a) * d, y + cos(a) * d, z + 0.1 + Math.random() * 0.5, { color: Math.random() < 0.3 ? '#d8f28a' : '#9fd05a', to: '#5f8a4a', vz: 0.35, g: 0, size: 0.3, grow: 0.7, life: 0.9 + Math.random() * 0.6 });
      }
    }
  }
}
