import { AdditiveBlending, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, RingGeometry, type Scene, Shape, ShapeGeometry, Vector3 } from 'three';
import { FLOCK, LASER, SLIPPER } from '../../shared/sim/chaos/shows.ts';
import type { WorldView } from '../net/game.ts';
import { flock, type ShowView, slipperAt, strip } from '../shows.ts';
import type { Fx } from './fx.ts';
import type { Library } from './library.ts';
import { throwShadow } from './lean.ts';
import { toyMaterial } from './toy.ts';

const { sin, cos, max, min, abs, PI } = Math;
const CROSSES = 190;
const HUES = ['#ff3b6e', '#ff8a3c', '#ffe45c', '#5cffa8', '#4fc8ff', '#b06bff'];

/**
 * The big events, in 3D: what flies over, what comes down, and the marks on
 * the ground that say where. All of it is worked out from one row the server
 * sends, so everybody ducks at the same moment.
 */
export class Spectacle {
  private readonly geese: Array<{ root: Group; wings: Mesh[] }> = [];
  private readonly crosses: InstancedMesh;
  private readonly beam = new Group();
  private readonly shells: Mesh[] = [];
  private readonly pool: Mesh;
  private readonly aimed: Mesh;
  /** Light it would throw, for whoever has a lamp to spare. One more real one costs every pixel something. */
  glow: { x: number; y: number; z: number; color: Color; power: number } | null = null;
  private readonly slipper: Mesh;
  private readonly shade: Mesh;
  private readonly rim: Mesh;
  private readonly chute: Mesh;
  private readonly m = new Matrix4();
  private readonly at = new Vector3();
  private readonly hue = new Color();
  private readonly spot = { x: 0, y: 0, z: 0, here: false };
  private painted = '';
  private folded = 1;
  private time = 0;

  constructor(scene: Scene, lib: Library, private readonly fx: Fx) {
    const feathers = toyMaterial({ rim: 0.5 });
    for (let i = 0; i < FLOCK.n; i++) {
      const root = new Group();
      root.add(new Mesh(lib.props.get('gander')!, feathers));
      const wings = [0, PI].map((ry) => {
        const w = new Mesh(lib.props.get('goosewing')!, feathers);
        w.rotation.order = 'YXZ';
        w.rotation.y = ry;
        root.add(w);
        return w;
      });
      root.traverse((o) => (o.castShadow = true));
      root.visible = false;
      scene.add(root);
      this.geese.push({ root, wings });
    }
    const flat = (o: ConstructorParameters<typeof MeshBasicMaterial>[0]) => new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5, ...o });

    // An X, because it has to say no from every direction.
    const x = new Shape();
    const [a, b] = [0.34, 0.085];
    ([[a - b, a], [a, a - b], [b, 0], [a, b - a], [a - b, -a], [0, -b], [b - a, -a], [-a, b - a], [-b, 0], [-a, a - b], [b - a, a], [0, b]] as const).forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v)));
    this.crosses = new InstancedMesh(new ShapeGeometry(x).rotateX(-PI / 2), flat({ color: '#ff4a5e', opacity: 0.8 }), CROSSES);
    this.crosses.frustumCulled = false;
    this.crosses.count = 0;
    this.crosses.renderOrder = 3;

    // Three tubes of light, one inside another, going up for as long as anybody can see.
    for (const [r, k] of [[LASER.r, 0.2], [LASER.r * 0.62, 0.34], [LASER.r * 0.24, 0.95]] as const) {
      const s = new Mesh(new CylinderGeometry(r, r, 30, 28, 1, true).translate(0, 15, 0), new MeshBasicMaterial({ color: '#ff5fa8', transparent: true, opacity: k, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
      s.userData.k = k;
      s.renderOrder = 7;
      s.frustumCulled = false;
      this.shells.push(s);
      this.beam.add(s);
    }
    this.pool = new Mesh(new CircleGeometry(1, 40).rotateX(-PI / 2), flat({ color: '#ffffff', opacity: 0.7, blending: AdditiveBlending }));
    this.aimed = new Mesh(new RingGeometry(0.82, 1, 48).rotateX(-PI / 2), flat({ color: '#ff3b6e', opacity: 0.95 }));
    this.pool.renderOrder = this.aimed.renderOrder = 4;
    this.beam.visible = this.pool.visible = this.aimed.visible = false;

    const wool = toyMaterial({ rim: 0.4 });
    this.slipper = new Mesh(lib.props.get('slipper')!, wool);
    this.slipper.castShadow = true;
    const sole = new CircleGeometry(1, 40).rotateX(-PI / 2).scale(SLIPPER.long, 1, SLIPPER.wide);
    this.shade = new Mesh(sole, flat({ color: '#0a0716', opacity: 0.5 }));
    this.rim = new Mesh(new RingGeometry(0.93, 1.03, 56).rotateX(-PI / 2).scale(SLIPPER.long, 1, SLIPPER.wide), flat({ color: '#ff5fa8', opacity: 0.95 }));
    this.shade.renderOrder = 3;
    this.rim.renderOrder = 4;
    const silk = toyMaterial({ rim: 0.5 });
    silk.side = DoubleSide;
    this.chute = new Mesh(lib.props.get('chute')!, silk);
    this.chute.castShadow = true;
    throwShadow(this.chute, lib.props.get('chute')!);
    this.slipper.visible = this.shade.visible = this.rim.visible = this.chute.visible = false;
    scene.add(this.crosses, this.beam, this.pool, this.aimed, this.slipper, this.shade, this.rim, this.chute);
  }

  update(world: WorldView, dt: number, calm: boolean): void {
    this.time += dt;
    const v = world.show ?? null;
    const top = (x: number, y: number) => world.floorAt?.(x, y, 99) ?? 0;
    this.fly(v, world, top, dt, calm);
    this.burn(v, top, dt, calm);
    this.stomp(v, top, calm);
    this.drift(world, dt, calm);
  }

  private fly(v: ShowView | null, world: WorldView, top: (x: number, y: number) => number, dt: number, calm: boolean): void {
    const map = world.map;
    const birds = v && map ? flock(map, v) : [];
    this.geese.forEach(({ root, wings }, i) => {
      const g = birds[i];
      root.visible = !!g;
      if (!g) return;
      root.position.set(g.x, g.z, g.y);
      root.rotation.set(0, -g.a, 0);
      root.rotation.order = 'YXZ';
      root.rotation.x = calm ? 0 : sin(this.time * 2 + i) * 0.12;
      for (const w of wings) w.rotation.x = -(calm ? 0.1 : 0.12 + g.flap * 0.62);
      root.scale.setScalar(1.3);
      if (!calm && Math.random() < dt * 5) this.fx.emit('feather', g.x, g.y, g.z - 0.2, { color: '#ffffff', vx: cos(g.a) * 4, vy: sin(g.a) * 4, life: 2.2 });
    });
    // The line goes down as soon as it is known, and comes up behind them as they pass.
    const on = v?.id === 'geese' && map;
    const key = on ? `${map.id} ${v.x} ${v.y} ${v.a}` : '';
    if (key !== this.painted) {
      this.painted = key;
      let n = 0;
      if (on) for (const p of strip(map, v)) {
        if (n >= CROSSES) break;
        this.crosses.setMatrixAt(n++, this.m.makeRotationY(-v.a).setPosition(p.x, top(p.x, p.y) + 0.05, p.y));
      }
      this.crosses.count = n;
      this.crosses.instanceMatrix.needsUpdate = true;
    }
    this.crosses.visible = !!on;
    if (on) {
      const beat = calm ? 0.8 : 0.5 + 0.45 * abs(sin(this.time * (v.stage === 1 ? 9 : 5)));
      (this.crosses.material as MeshBasicMaterial).opacity = v.stage === 1 && v.on > 3 ? max(0, beat * (4 - v.on)) : beat;
    }
  }

  private burn(v: ShowView | null, top: (x: number, y: number) => number, dt: number, calm: boolean): void {
    const on = v?.id === 'laser';
    const { spot } = this;
    this.glow = null;
    if (!on) {
      spot.here = false;
      this.beam.visible = this.pool.visible = this.aimed.visible = false;
      return;
    }
    const k = spot.here ? 1 - Math.exp(-dt * 12) : 1;
    spot.x += (v.x - spot.x) * k;
    spot.y += (v.y - spot.y) * k;
    spot.z = top(spot.x, spot.y);
    spot.here = true;
    const live = v.stage === 1;
    this.beam.visible = true;
    this.pool.visible = live;
    this.aimed.visible = !live;
    this.beam.position.set(spot.x, spot.z, spot.y);
    this.hue.set(HUES[Math.floor(this.time * (calm ? 0.6 : 5)) % HUES.length]!);
    // Before it is on it is a thread, and it shakes.
    const warm = live ? min(1, v.on / 0.18) * min(1, v.left / 0.25) : 0;
    this.shells.forEach((s, i) => {
      const w = live ? warm * (1 + (calm ? 0 : 0.09 * sin(this.time * 41 + i * 2))) : i === 2 ? 0.16 : 0.001;
      s.scale.set(w, 1, w);
      const m = s.material as MeshBasicMaterial;
      m.color.copy(i === 2 ? this.hue.clone().lerp(new Color('#ffffff'), 0.7) : this.hue);
      m.opacity = (s.userData.k as number) * (live ? 1 : 0.75);
    });
    for (const [m, r] of [[this.pool, LASER.r * 1.12 * warm], [this.aimed, LASER.r * (1 + (v.stage === 0 ? min(2.4, v.left) * 0.9 : 0))]] as const) {
      m.position.set(spot.x, spot.z + 0.06, spot.y);
      m.scale.set(max(0.01, r), 1, max(0.01, r));
    }
    (this.pool.material as MeshBasicMaterial).color.copy(this.hue);
    this.glow = { x: spot.x, y: spot.y, z: spot.z + 1.1, color: this.hue, power: live ? 26 * warm : 3 };
    if (!live || calm) return;
    if (Math.random() < dt * 60) this.fx.emit('spark', spot.x + (Math.random() - 0.5), spot.y + (Math.random() - 0.5), spot.z + 0.1, { color: `#${this.hue.getHexString()}`, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 9, vz: 6, size: 0.12, life: 0.5 });
    if (Math.random() < dt * 14) this.fx.smoke(spot.x, spot.y, spot.z + 0.3, '#6f5a86', 0.4);
    if (Math.random() < dt * 9) this.fx.mark(spot.x, spot.y, 0.7, '#150b1c', 0.42);
  }

  private stomp(v: ShowView | null, top: (x: number, y: number) => number, calm: boolean): void {
    const on = v?.id === 'slipper' && v.stage > 0;
    this.slipper.visible = this.shade.visible = this.rim.visible = !!on;
    if (!on) return;
    const { up, sure } = slipperAt(v);
    const z = top(v.x, v.y);
    this.slipper.position.set(v.x, z + up + 0.06, v.y);
    // Heel first, on the way down.
    this.slipper.rotation.set(0, -v.a, v.stage === 1 && v.left > 0.17 ? 0.34 : up > 0.1 && v.stage === 1 ? 0.12 : 0, 'YXZ');
    const squash = up < 0.05 && !calm ? 1 - 0.14 * max(0, 1 - (SLIPPER.down - v.left) / 0.12) : 1;
    this.slipper.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
    for (const m of [this.shade, this.rim]) {
      m.position.set(v.x, z + 0.05 + (m === this.rim ? 0.01 : 0), v.y);
      m.rotation.y = -v.a;
    }
    const k = v.stage === 1 ? 0.55 + 0.45 * sure : 1;
    this.shade.scale.set(k, 1, k);
    (this.shade.material as MeshBasicMaterial).opacity = v.stage === 1 ? 0.18 + 0.42 * sure : max(0, 0.5 - up * 0.1);
    this.rim.visible = v.stage === 1;
    (this.rim.material as MeshBasicMaterial).color.set(v.left < SLIPPER.lock ? '#ff2d4a' : '#ff9ec8');
    (this.rim.material as MeshBasicMaterial).opacity = calm ? 0.9 : v.left < SLIPPER.lock ? 1 : 0.5 + 0.4 * abs(sin(this.time * 8));
  }

  /** The parachute belongs to whatever is hanging from it, until it lands. Then it belongs to the wind. */
  private drift(world: WorldView, dt: number, calm: boolean): void {
    const p = world.things?.find((t) => t.kind === 'parcel') ?? null;
    const high = p ? p.z - (p.ground ?? world.floorAt?.(p.x, p.y, p.z + 0.1) ?? 0) : 0;
    if (p && high > 0.5) {
      this.folded = 0;
      this.at.set(p.x, p.z + 3.1, p.y);
    } else this.folded = min(1, this.folded + dt * 1.1);
    this.chute.visible = this.folded < 1 && !!(p || this.folded > 0);
    if (!this.chute.visible) return;
    const f = this.folded;
    this.at.x += f > 0 ? dt * 2.4 : 0;
    this.chute.position.set(this.at.x + (calm ? 0 : sin(this.time * 1.5) * 0.14), max(0.1, this.at.y - f * 2.6), this.at.z);
    this.chute.scale.set(1 + f * 0.35, 1 - f * 0.86, 1 + f * 0.35);
    this.chute.rotation.set(calm ? 0 : sin(this.time * 1.7) * 0.06, 0, (calm ? 0 : cos(this.time * 1.3) * 0.07) + f * 0.5);
    if (f > 0.96) this.chute.visible = false;
  }
}
