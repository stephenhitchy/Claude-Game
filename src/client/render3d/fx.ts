import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion,
  type Scene, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry, Euler,
} from 'three';
import type { DamageKind } from '../../shared/sim/chaos/weapons.ts';
import type { Quality } from '../stageTypes.ts';
import { Blaze } from './blaze.ts';
import type { Library } from './library.ts';
import { type Level, LEVELS } from './clarity.ts';
import { parting, toyMaterial } from './toy.ts';
import { ELEVATION } from './view.ts';

/**
 * Everything short-lived. Each kind of bit is one instanced mesh with a fixed
 * number of slots, so a pile-up costs the same as a sneeze. When the street is
 * busy, new decorative bits thin out first; the ones that mean something keep
 * their place.
 */
type Kind = 'feather' | 'puff' | 'chunk' | 'shard' | 'spark' | 'flame' | 'drop' | 'paper';
interface Bit {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  rx: number; ry: number; rz: number;
  wx: number; wy: number; wz: number;
  t: number;
  life: number;
  size: number;
  grow: number;
  g: number;
  drag: number;
  bounce: number;
  /** Feathers rock from side to side on the way down. */
  sway: number;
  color: Color;
  to: Color | null;
}
const ROOM: Record<Kind, number> = { feather: 220, puff: 150, chunk: 150, shard: 110, spark: 200, flame: 130, drop: 170, paper: 60 };
const SHARE: Record<Quality, number> = { low: 0.3, medium: 0.65, high: 1 };
const DECALS = 34;
const CRACKS = 12;
const STARS = 48;
/** What faces the camera, faces this way. */
const TOWARD = new Quaternion().setFromEuler(new Euler(-ELEVATION, Math.PI / 4, 0, 'YXZ'));
/** Where the audience is, as a turn and a tilt. Overhead it never moves. From behind somebody it is wherever they are not looking. */
export const audience = { yaw: Math.PI / 4, tilt: ELEVATION };
/** A soft pane of light is only a pane: turn it to whoever is looking. The panes are made facing the overhead camera. */
export const pane = (m: Matrix4, wide: number, tall: number, x: number, y: number, z: number): Matrix4 =>
  m.makeRotationY(audience.yaw - Math.PI / 4).scale(SIZE.set(wide, tall, wide)).setPosition(x, z, y);
const SIZE = new Vector3();
export function sitAt(yaw: number, tilt: number): void {
  if (audience.yaw === yaw && audience.tilt === tilt) return;
  Object.assign(audience, { yaw, tilt });
  TOWARD.setFromEuler(new Euler(-tilt, yaw, 0, 'YXZ'));
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const WHITE = new Color('#ffffff');

class Pool {
  readonly mesh: InstancedMesh;
  readonly bits: Bit[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly c = new Color();
  constructor(geo: BufferGeometry, mat: ConstructorParameters<typeof InstancedMesh>[1], readonly max: number, shadow: boolean) {
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.setColorAt(0, WHITE);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
  }
  step(dt: number, calm: boolean): void {
    let n = 0;
    for (let i = this.bits.length - 1; i >= 0; i--) if ((this.bits[i]!.t += dt) >= this.bits[i]!.life) this.bits.splice(i, 1);
    for (const b of this.bits) {
      if (b.t < 0) continue;
      const k = Math.exp(-b.drag * dt);
      b.vx *= k;
      b.vy *= k;
      b.vz = b.vz * k - b.g * dt;
      b.x += (b.vx + (b.sway ? Math.sin(b.t * 5 + b.rx) * b.sway : 0)) * dt;
      b.y += (b.vy + (b.sway ? Math.cos(b.t * 4.3 + b.rz) * b.sway : 0)) * dt;
      b.z += b.vz * dt;
      if (b.z < 0.02 && b.vz < 0 && b.g > 0) {
        b.z = 0.02;
        if (b.bounce > 0.05 && b.vz < -0.8) b.vz *= -b.bounce;
        else {
          b.vz = b.wx = b.wy = b.wz = b.sway = 0;
          b.rx = b.sway || b.g < 8 ? Math.PI / 2 : b.rx;
          b.drag = 9;
        }
      }
      if (!calm) {
        b.rx += b.wx * dt;
        b.ry += b.wy * dt;
        b.rz += b.wz * dt;
      }
      const f = b.t / b.life;
      const size = b.size * (1 + b.grow * f) * Math.min(1, b.t * 22) * Math.min(1, (1 - f) * 4.5);
      this.m.compose(this.p.set(b.x, b.z, b.y), this.q.setFromEuler(this.e.set(b.rx, b.ry, b.rz)), this.s.setScalar(size));
      this.mesh.setMatrixAt(n, this.m);
      this.mesh.setColorAt(n, b.to ? this.c.copy(b.color).lerp(b.to, Math.min(1, f * 1.5)) : b.color);
      if (++n >= this.max) break;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** A soft round smudge, shared by scorch marks, light pools and shadows. */
export function smudge(inner = 0.0, power = 1.6): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const img = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const d = Math.hypot(x - 63.5, y - 63.5) / 63.5;
    const a = Math.max(0, Math.min(1, 1 - (d - inner) / (1 - inner))) ** power;
    const i = (y * 128 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Broken paving, drawn once: jagged lines that fork as they run outward. */
function fracture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#fff';
  const run = (x: number, y: number, a: number, len: number, w: number) => {
    g.beginPath();
    g.moveTo(x, y);
    let [px, py] = [x, y];
    for (let d = 0; d < len; d += 9) {
      a += rand(-0.55, 0.55);
      px += Math.cos(a) * 9;
      py += Math.sin(a) * 9;
      g.lineTo(px, py);
      if (w > 1.6 && Math.random() < 0.28) {
        const [bx, by] = [px, py];
        g.lineWidth = w;
        g.stroke();
        run(bx, by, a + (Math.random() < 0.5 ? 0.8 : -0.8), len * 0.4, w * 0.55);
        g.beginPath();
        g.moveTo(bx, by);
      }
    }
    g.lineWidth = w;
    g.stroke();
  };
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand(-0.2, 0.2);
    run(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14, a, rand(55, 100), rand(3, 5.5));
  }
  const pit = g.createRadialGradient(128, 128, 0, 128, 128, 42);
  pit.addColorStop(0, 'rgba(255,255,255,.75)');
  pit.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = pit;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}
/** The shape comics put behind a punch. */
function burst(points: number, inner: number): Shape {
  const s = new Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 ? inner * rand(0.85, 1.1) : rand(0.72, 1.12);
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
interface Pow {
  root: Mesh;
  core: Mesh;
  lines: Mesh;
  t: number;
  life: number;
  size: number;
}
/** Something on fire, on its way somewhere else. */
interface Comet {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  t: number;
  size: number;
}

export class Fx {
  private readonly blaze: Blaze;
  private readonly pows: Pow[] = [];
  private readonly comets: Comet[] = [];
  private readonly cracks: Array<{ mesh: Mesh; t: number; life: number }> = [];
  private crackAt = 0;
  private readonly stars: InstancedMesh;
  private starAt = 0;
  private readonly m = new Matrix4();
  private readonly embers: Array<{ x: number; y: number; z: number; r: number; t: number }> = [];
  /** Where the last big bang was, for things that rattle and flinch. Read and cleared by the stage. */
  readonly blasts: Array<{ x: number; y: number; r: number }> = [];
  private readonly pools: Record<Kind, Pool>;
  private readonly rings: Array<{ mesh: Mesh; t: number; life: number; r: number }> = [];
  private readonly balls: Array<{ mesh: Mesh; t: number; life: number; r: number }> = [];
  private readonly marks: Array<{ mesh: Mesh; t: number; r: number; k: number }> = [];
  private markAt = 0;
  private readonly flashLight = new PointLight('#ffb35c', 0, 11, 1.4);
  private flash = 0;
  private share = 1;
  /** How busy the last second has been, 0-1. */
  private crowd = 0;
  /** Camera shake waiting to be spent. */
  shake = 0;
  /** The height of the floor that dust, rings, cracks and scorch marks are on. Whoever asks for one sets it first, and puts it back. */
  low = 0;

  /** Seconds since the last explosion. */
  private quiet = 9;

  constructor(private readonly scene: Scene, lib: Library) {
    const geo = (n: string) => lib.props.get(n)!;
    const matte = toyMaterial({ rim: 0.15 });
    const glow = new MeshBasicMaterial({ color: '#ffffff', fog: false });
    const cube = new SphereGeometry(0.5, 7, 5);
    this.pools = {
      feather: new Pool(geo('feather'), this.instanced(matte), ROOM.feather, false),
      puff: new Pool(geo('puff'), this.instanced(toyMaterial({ rim: 0.1, cutaway: parting })), ROOM.puff, false),
      chunk: new Pool(geo('chunk'), this.instanced(toyMaterial({ rim: 0.15, cutaway: parting })), ROOM.chunk, true),
      shard: new Pool(geo('shard'), this.instanced(toyMaterial({ rim: 0.4 })), ROOM.shard, false),
      spark: new Pool(cube, glow, ROOM.spark, false),
      flame: new Pool(geo('puff'), new MeshBasicMaterial({ fog: false }), ROOM.flame, false),
      paper: new Pool(new PlaneGeometry(0.17, 0.23), new MeshBasicMaterial({ side: DoubleSide }), ROOM.paper, false),
      drop: new Pool(cube, new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), ROOM.drop, false),
    };
    for (const p of Object.values(this.pools)) scene.add(p.mesh);
    const soft = smudge(0.15, 1.3);
    const flat = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let i = 0; i < DECALS; i++) {
      const m = new Mesh(flat, new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      m.visible = false;
      m.renderOrder = 1;
      this.marks.push({ mesh: m, t: 0, r: 0, k: 0 });
      scene.add(m);
    }
    const hoop = this.hoop();
    for (let i = 0; i < 8; i++) {
      const m = new Mesh(hoop, new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false }));
      m.visible = false;
      m.renderOrder = 3;
      scene.add(m);
      this.rings.push({ mesh: m, t: 9, life: 0.4, r: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(new SphereGeometry(1, 18, 12), new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
      m.visible = false;
      scene.add(m);
      this.balls.push({ mesh: m, t: 9, life: 0.2, r: 1 });
    }
    scene.add(this.flashLight);

    this.blaze = new Blaze(scene);
    const broken = fracture();
    for (let i = 0; i < CRACKS; i++) {
      const m = new Mesh(flat, new MeshBasicMaterial({ map: broken, color: '#0b0820', transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
      m.visible = false;
      m.renderOrder = 1;
      this.cracks.push({ mesh: m, t: 99, life: 9 });
      scene.add(m);
    }
    const loud = (color: string) => new MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, side: DoubleSide });
    const rays = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2 + rand(-0.12, 0.12);
      const w = rand(0.014, 0.03);
      const [near, far] = [rand(0.85, 1.1), rand(1.35, 1.8)];
      const r = new Shape();
      r.moveTo(Math.cos(a) * near, Math.sin(a) * near);
      r.lineTo(Math.cos(a + w) * (near + 0.3), Math.sin(a + w) * (near + 0.3));
      r.lineTo(Math.cos(a) * far, Math.sin(a) * far);
      r.lineTo(Math.cos(a - w) * (near + 0.3), Math.sin(a - w) * (near + 0.3));
      return r;
    });
    for (let i = 0; i < 7; i++) {
      const root = new Mesh(new ShapeGeometry(burst(11, 0.5)), loud('#ff9d2e'));
      const core = new Mesh(new ShapeGeometry(burst(9, 0.42)), loud('#ffffff'));
      const lines = new Mesh(new ShapeGeometry(rays), loud('#fff3cf'));
      core.position.z = 0.01;
      lines.position.z = 0.02;
      root.quaternion.copy(TOWARD);
      root.add(core, lines);
      for (const o of [root, core, lines]) o.renderOrder = 12;
      core.renderOrder = 13;
      root.visible = false;
      scene.add(root);
      this.pows.push({ root, core, lines, t: 9, life: 0.2, size: 1 });
    }
    const five = new Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.46 : 1;
      if (i) five.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else five.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    this.stars = new InstancedMesh(new ShapeGeometry(five), new MeshBasicMaterial({ color: '#ffd94a', side: DoubleSide, fog: false }), STARS);
    this.stars.frustumCulled = false;
    this.stars.count = 0;
    scene.add(this.stars);
  }
  /** Pools tint through the instance colour, on top of the painted vertices. */
  private instanced(m: ReturnType<typeof toyMaterial>) {
    return m;
  }
  private hoop(): BufferGeometry {
    const g = new PlaneGeometry(1, 1, 48, 1);
    const p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + 0.5) * Math.PI * 2;
      const r = p.getY(i) > 0 ? 1 : 0.88;
      p.setXYZ(i, Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    return g;
  }
  /** `level` is how much of a show was asked for; quality is how much the computer can manage. */
  setQuality(q: Quality, level: Level = this.level): void {
    this.level = level;
    this.share = SHARE[q] * level.bits;
  }
  private level: Level = LEVELS.clear;
  /** Where the smoke should not be. The stage fills this in. */
  get keep(): Blaze['keep'] {
    return this.blaze.keep;
  }
  /** Bangs lately, dying away. The third in a second gets less smoke than the first. */
  private chain = 0;

  emit(kind: Kind, x: number, y: number, z: number, o: Partial<Omit<Bit, 'color' | 'to'>> & { color: string; to?: string }): void {
    const p = this.pools[kind];
    const cap = p.max * this.share;
    // Thin out decoration as things pile up.
    if (p.bits.length > cap || Math.random() < this.crowd * 0.55) return;
    p.bits.push({
      x, y, z, vx: 0, vy: 0, vz: 0, rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-6, 6), wy: rand(-6, 6), wz: rand(-6, 6),
      t: 0, life: 1, size: 1, grow: 0, g: 14, drag: 0.8, bounce: 0.3, sway: 0, ...o, color: new Color(o.color), to: o.to ? new Color(o.to) : null,
    });
  }

  feathers(x: number, y: number, z: number, color: string, n: number, a = 0, force = 4): void {
    for (let i = 0; i < n * this.share; i++) {
      const s = rand(0.3, 1) * Math.min(5.5, 1.2 + force * 0.35);
      const b = a + rand(-1.1, 1.1);
      this.emit('feather', x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + rand(0.4, 1.1), { vx: Math.cos(b) * s, vy: Math.sin(b) * s, vz: rand(1.5, 4.2), g: 3.4, drag: 2.3, sway: 0.7, bounce: 0, life: rand(1.5, 2.8), size: rand(0.65, 1.1), color: Math.random() < 0.25 ? '#ffffff' : color });
    }
  }
  dust(x: number, y: number, n = 1, color = '#a29cc8'): void {
    if (n > 2 && color === '#a29cc8') {
      for (let i = 0; i < n; i++) this.blaze.dust(x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), this.low + 0.08, rand(-1.2, 1.2), rand(-1.2, 1.2), rand(0.3, 1), rand(0.09, 0.18), rand(0.3, 0.5));
      return;
    }
    for (let i = 0; i < n * 2; i++) this.emit('puff', x + rand(-0.15, 0.15), y + rand(-0.15, 0.15), this.low + 0.08, { vx: rand(-0.7, 0.7), vy: rand(-0.7, 0.7), vz: rand(0.3, 0.8), g: 0, drag: 2.4, life: rand(0.22, 0.5), size: rand(0.07, 0.17), grow: 1.1, color });
  }
  smoke(x: number, y: number, z: number, color = '#6f6890', size = 0.4): void {
    this.emit('puff', x + rand(-0.15, 0.15), y + rand(-0.15, 0.15), z, { vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), vz: rand(0.8, 1.6), g: 0, drag: 0.7, wx: rand(-1, 1), wy: rand(-1, 1), wz: rand(-1, 1), life: rand(0.5, 1.1), size: size * rand(0.5, 1), grow: 0.9, color, to: '#5b5580' });
  }
  sparks(x: number, y: number, z: number, n: number, color = '#ffe08a', force = 5): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28);
      const s = rand(0.3, 1) * force;
      this.emit('spark', x, y, z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(0.5, 1) * force, g: 13, bounce: 0.45, life: rand(0.25, 0.6), size: rand(0.045, 0.1), color });
    }
  }
  drops(x: number, y: number, z: number, n: number, force = 3, color = '#a8dcff'): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28);
      this.emit('drop', x, y, z, { vx: Math.cos(a) * rand(0.2, 1) * force, vy: Math.sin(a) * rand(0.2, 1) * force, vz: rand(0.6, 1.2) * force, g: 15, bounce: 0, life: rand(0.4, 0.8), size: rand(0.05, 0.11), color });
    }
  }
  /** Two arcs of tears, as large as the injury was small. */
  tears(x: number, y: number, z: number, yaw: number): void {
    for (const s of [-1, 1]) {
      const a = yaw + s * 0.9;
      this.emit('drop', x + Math.sin(yaw) * 0.35 + Math.cos(yaw) * s * 0.2, y + Math.cos(yaw) * 0.35 - Math.sin(yaw) * s * 0.2, z, { vx: Math.sin(a) * 1.5, vy: Math.cos(a) * 1.5, vz: rand(1.9, 2.5), g: 10, bounce: 0, life: 0.6, size: rand(0.07, 0.11), color: '#c9ecff' });
    }
  }
  flame(x: number, y: number, z: number, size: number): void {
    this.emit('flame', x, y, z, { vx: rand(-0.25, 0.25), vy: rand(-0.25, 0.25), vz: rand(1.1, 2.1), g: 0, drag: 0.5, wx: 2, wy: 2, wz: 2, life: rand(0.35, 0.6), size, grow: -0.6, color: '#ffd45c', to: '#e0361c' });
  }
  ring(x: number, y: number, r: number, color: string, life = 0.42, z = this.low + 0.06): void {
    const s = this.rings.toSorted((a, b) => b.t / b.life - a.t / a.life)[0]!;
    Object.assign(s, { t: 0, life, r });
    s.mesh.position.set(x, z, y);
    (s.mesh.material as MeshBasicMaterial).color.set(color);
  }
  mark(x: number, y: number, r: number, color: string, opacity: number): void {
    // Burning the same spot twice does not make it blacker than black.
    const old = this.marks.find((q) => q.mesh.visible && Math.hypot(q.mesh.position.x - x, q.mesh.position.z - y) < Math.min(q.r, r) * 0.75);
    const slot = old ?? this.marks[this.markAt++ % DECALS]!;
    Object.assign(slot, { t: 0, r: Math.max(r, old?.r ?? 0), k: opacity });
    r = slot.r;
    const m = slot.mesh;
    m.position.set(x, this.low + 0.012 + (this.markAt % 9) * 0.0015, y);
    m.rotation.y = rand(0, 6.28);
    m.scale.set(r * rand(0.9, 1.15), 1, r * rand(0.8, 1.05));
    const mat = m.material as MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
  }

  /* ---------- contact ---------- */

  /** A star-shaped punctuation mark, with lines coming off it. */
  pow(x: number, y: number, z: number, size: number, color = '#ff9d2e'): void {
    // One star is a hit. Six of them are wallpaper, so each one in a pile gets less room.
    const busy = this.pows.reduce((n, p) => n + (p.t < p.life ? 1 : 0), 0);
    size *= Math.max(0.4, 1 - busy * 0.22) * (0.4 + this.level.words * 0.6);
    const p = this.pows.toSorted((a, b) => b.t / b.life - a.t / a.life)[0]!;
    // The big ones are over sooner than they look, so whoever is under them is not gone for long.
    Object.assign(p, { t: 0, life: 0.13 + (this.level.part ? Math.min(size, 1.2) : size) * 0.07, size });
    p.root.position.set(x, z, y);
    p.root.rotateZ(rand(-1, 1));
    (p.root.material as MeshBasicMaterial).color.set(color);
  }
  /** The paving did not enjoy that either. */
  crack(x: number, y: number, r: number, life = 8): void {
    const c = this.cracks[this.crackAt++ % CRACKS]!;
    c.t = 0;
    c.life = life;
    c.mesh.position.set(x, this.low + 0.015 + (this.crackAt % 5) * 0.001, y);
    c.mesh.rotation.y = rand(0, 6.28);
    c.mesh.scale.set(r, 1, r);
    c.mesh.visible = true;
  }
  /** Something heavy arrives. `k` runs from a stumble (0.3) to a problem (1.3). */
  slam(x: number, y: number, k: number, calm: boolean): void {
    const n = Math.round((7 + k * 13) * (calm ? 0.4 : 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.15, 0.15);
      const v = rand(2.2, 3.6) * (0.6 + k * 0.75);
      this.blaze.dust(x + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, this.low + 0.08, Math.cos(a) * v * 1.5, Math.sin(a) * v * 1.5, rand(0.3, 1.5), rand(0.12, 0.27) * (0.6 + k * 0.6), rand(0.35, 0.65));
    }
    this.ring(x, y, 0.8 + k * 1.1, '#fff0d8', 0.3);
    if (k > 0.75) {
      this.crack(x, y, 0.55 + k * 0.5, 4);
      for (let i = 0; i < 5; i++) this.debris(x, y, this.low + 0.1, ['#8f88b8', '#6a6496'], 2.4 + k * 1.6, 0.45);
    }
  }
  /** Left behind by anything flying. */
  wake(x: number, y: number, z: number): void {
    this.blaze.dust(x + rand(-0.15, 0.15), y + rand(-0.15, 0.15), z, 0, 0, 0, rand(0.09, 0.19), 0.38);
  }
  /** Slow, pale, and none of your business. */
  steam(x: number, y: number, z: number, k: number): void {
    this.blaze.add({ x: x + rand(-0.12, 0.12), y: y + rand(-0.12, 0.12), z, vx: 0.25, vy: -0.12, vz: rand(0.9, 1.3), from: 0.05, to: rand(0.12, 0.24) * k, heat: -3, cool: 9, life: rand(0.9, 1.5), drag: 0.5, rise: 0.15 });
  }
  /** Paperwork, no longer filed. */
  papers(x: number, y: number, z: number, n: number): void {
    for (let i = 0; i < n; i++) this.emit('paper', x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + rand(0, 0.5), { vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(2, 4.5), g: 4.2, drag: 1.7, sway: 1.1, bounce: 0, life: rand(1.6, 2.8), size: rand(0.8, 1.3), color: Math.random() < 0.25 ? '#ffe9b0' : '#f6f7ff' });
  }
  /** Call every frame for as long as somebody is seeing stars. */
  daze(x: number, y: number, z: number, t: number, k = 1): void {
    for (let i = 0; i < 5 && this.starAt < STARS; i++) {
      const a = t * 6.5 + (i / 5) * Math.PI * 2;
      this.m.compose(new Vector3(x + Math.cos(a) * 0.52, z + Math.sin(a * 2) * 0.07, y + Math.sin(a) * 0.52), new Quaternion().setFromEuler(new Euler(0, -t * 9 + i, 0)), new Vector3().setScalar((0.1 + 0.025 * Math.sin(t * 20 + i * 2)) * k));
      this.stars.setMatrixAt(this.starAt++, this.m);
    }
  }

  /* ---------- explosions ---------- */

  boom(x: number, y: number, r: number, calm: boolean): void {
    const { level } = this;
    const nth = Math.min(3, Math.round(this.chain));
    this.chain = Math.min(5, this.chain + 1);
    // The fireball is the news and always gets through. What follows it is thinned out.
    const core = Math.max(0.4, this.share, level.bits * 0.8);
    const q = Math.max(0.12, core * level.chain[nth]!);
    const { linger } = level;
    this.blasts.push({ x, y, r });
    // One frame of everything being white. Only the first bang of a chain gets it, or the chain is all you see.
    const first = this.quiet > 0.7;
    this.quiet = 0;
    const b = this.balls.toSorted((p, v) => v.t / v.life - p.t / p.life)[0]!;
    Object.assign(b, { t: 0, life: first ? 0.2 : 0.1, r: r * (first ? 1.15 : 0.6) });
    b.mesh.position.set(x, this.low + 0.5, y);
    this.flash = calm ? 0.6 : first ? 1 : Math.max(this.flash, 0.4);
    this.flashLight.position.set(x, this.low + 1.8, y);
    this.flashLight.distance = 9 + r * 5;
    this.ring(x, y, r * 1.75, '#ffe2b0', 0.34);
    this.ring(x, y, r * 1.15, '#ff9a4a', 0.55);
    if (!calm) this.pow(x, y, this.low + 1.1, r * 0.95, '#ff7a1f');
    this.mark(x, y, r * 0.95, '#0a0616', 0.78);
    this.crack(x, y, r * 0.85, 8 * linger);

    // The ball itself, already bigger than it should be.
    const { blaze } = this;
    for (let i = 0; i < 11 * Math.max(q, core * 0.7); i++) {
      const a = rand(0, 6.28);
      const v = rand(0.5, 1) * r * 3.4;
      blaze.add({ x, y, z: this.low + rand(0.3, 0.8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(0.6, 3.6), to: r * rand(0.26, 0.42), heat: rand(1.05, 1.3), cool: rand(0.34, 0.55) * (0.4 + linger * 0.6), life: rand(0.6, 0.95) * (0.25 + linger * 0.75), drag: 5.2, rise: 2.4 });
    }
    // The stem, and then the cap, rolling over at the top.
    for (let i = 0; i < 5 * q; i++) blaze.add({ x: x + rand(-0.2, 0.2), y: y + rand(-0.2, 0.2), z: this.low + 0.4, vz: 3 + i * 1.5, to: r * rand(0.2, 0.28), heat: 1.15, cool: 0.7 * linger, life: (0.9 + i * 0.07) * linger, drag: 1.7, rise: 1, t: -0.04 - i * 0.03 });
    const cap = Math.round(10 * q);
    for (let i = 0; i < cap; i++) {
      const a = (i / cap) * Math.PI * 2;
      blaze.add({ x: x + Math.cos(a) * 0.25, y: y + Math.sin(a) * 0.25, z: this.low + 1.1, vx: Math.cos(a) * r * 0.95, vy: Math.sin(a) * r * 0.95, vz: 5.4, to: r * rand(0.25, 0.36), heat: 1.12, cool: rand(0.6, 0.85) * linger, life: rand(0.9, 1.2) * linger, drag: 2.1, rise: 0.8, t: -0.11 });
    }
    // Along the ground, faster than anyone can run.
    const roll = Math.round(18 * q * (calm ? 0.5 : 1));
    for (let i = 0; i < roll; i++) {
      const a = (i / roll) * Math.PI * 2 + rand(-0.1, 0.1);
      blaze.add({ x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3, z: this.low + 0.15, vx: Math.cos(a) * r * 5.4, vy: Math.sin(a) * r * 5.4, to: r * rand(0.1, 0.17), heat: 0.55, cool: 0.4, life: rand(0.45, 0.75), drag: 4.4, shade: 1.5 });
    }
    // Things that used to be near it.
    for (let i = 0; i < Math.round(5 * q * (calm ? 0.4 : 1)); i++) {
      const a = rand(0, 6.28);
      const v = rand(3, 6.5);
      if (this.comets.length < 24) this.comets.push({ x, y, z: this.low + 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(6, 11.5), t: 0, size: rand(0.1, 0.2) });
    }
    for (let i = 0; i < 16 * q; i++) this.debris(x, y, this.low + 0.3, ['#4a4468', '#8d6a5a', '#2f2b4c'], 8.5, 1.1);
    this.sparks(x, y, this.low + 0.5, Math.round(calm ? 6 : 26 * q), '#ffd45c', 9);
    this.embers.push({ x, y, z: this.low, r: r * 0.6, t: 1.5 * linger });
    if (this.embers.length > 5) this.embers.shift();
  }
  debris(x: number, y: number, z: number, cols: readonly string[], force: number, size = 0.7): void {
    const a = rand(0, 6.28);
    const s = rand(0.3, 1) * force;
    this.emit('chunk', x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(0.5, 1.1) * force, g: 19, bounce: 0.38, life: rand(1.6, 3.2), size: rand(0.5, 1.3) * size, color: cols[Math.floor(Math.random() * cols.length)]! });
  }
  glass(x: number, y: number, z: number, n: number, a: number): void {
    for (let i = 0; i < n * this.share; i++) {
      const b = a + rand(-1, 1);
      const s = rand(1, 4.5);
      this.emit('shard', x + rand(-0.6, 0.6), y + rand(-0.3, 0.3), z + rand(-0.3, 0.4), { vx: Math.cos(b) * s, vy: Math.sin(b) * s, vz: rand(0, 3.5), g: 17, bounce: 0.25, life: rand(0.8, 1.8), size: rand(0.6, 1.5), color: '#ffffff' });
    }
  }
  hit(kind: DamageKind, x: number, y: number, z: number, amount: number, a: number, force: number, color: string, calm: boolean, near = true, you = false, plain = false): void {
    const big = Math.min(1.4, 0.4 + amount / 60);
    this.feathers(x, y, z, color, Math.round((4 + amount * 0.34) * (calm ? 0.4 : 1)), a, force * 1.25);
    const h = z + 0.65;
    if (amount >= 7 && kind !== 'burn' && kind !== 'blast' && !plain) {
      // On the side it came from, where the contact was.
      const c = { clang: '#cfdcff', crack: '#ffc62e', vehicle: '#ffb01f', shock: '#5fc8ff', slap: '#ff86ae', crush: '#b68bff', wall: '#dbe3ff', object: '#ffd06a', bite: '#ffb27a', edge: '#dbe3ff' }[kind];
      // Beside you rather than on you, when it is you.
      const away = you && this.level.part ? 0.62 : 0.28;
      this.pow(x - Math.cos(a) * away, y - Math.sin(a) * away, h, (calm ? 0.5 : 0.42 + big * 0.62) * (near ? 1 : 0.68) * (away > 0.5 ? 0.82 : 1), c);
    }
    if (amount >= 24 && !calm) for (let i = 0; i < 9; i++) {
      // Dust, out the far side.
      const b = a + rand(-0.6, 0.6);
      const v = rand(2, 5.5);
      this.blaze.dust(x, y, z + 0.2, Math.cos(b) * v * 1.4, Math.sin(b) * v * 1.4, rand(0.3, 1.8), rand(0.12, 0.26), rand(0.3, 0.55));
    }
    if (kind === 'clang') this.sparks(x, y, h, 9, '#fff3c0', 4.5);
    else if (kind === 'shock') this.sparks(x, y, h, 12, '#8fe0ff', 4.5);
    else if (kind === 'crack' || kind === 'object' || kind === 'crush') this.dust(x, y, 5, '#b9a4c4');
    else if (kind === 'vehicle') {
      this.dust(x, y, 8);
      this.sparks(x, y, h, 8);
    } else if (kind === 'burn') for (let i = 0; i < 4; i++) this.flame(x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), h - 0.3, 0.3);
    if (amount >= 22) this.ring(x, y, 0.55 + big * 0.55, kind === 'shock' ? '#8fe0ff' : '#fff0c8', 0.24, Math.max(0.06, h - 0.1));
  }
  kick(k: number): void {
    this.shake = Math.min(1, Math.max(this.shake, k));
  }

  step(dt: number, calm: boolean): void {
    this.quiet += dt;
    this.chain = Math.max(0, this.chain - dt * 1.1);
    let n = 0;
    for (const p of Object.values(this.pools)) {
      p.step(dt, calm);
      n += p.bits.length / p.max;
    }
    this.crowd += (Math.min(1, n / 2.6) - this.crowd) * Math.min(1, dt * 3);
    for (const r of this.rings) {
      r.t += dt;
      const k = r.t / r.life;
      r.mesh.visible = k < 1;
      if (k >= 1) continue;
      const s = r.r * (1 - (1 - k) ** 3);
      r.mesh.scale.set(s, 1, s);
      (r.mesh.material as MeshBasicMaterial).opacity = (1 - k) ** 0.7 * 0.9;
    }
    for (const b of this.balls) {
      b.t += dt;
      const k = b.t / b.life;
      b.mesh.visible = k < 1;
      if (k >= 1) continue;
      b.mesh.scale.setScalar(b.r * (0.45 + 0.55 * k));
      (b.mesh.material as MeshBasicMaterial).color.set('#fff0c8');
      (b.mesh.material as MeshBasicMaterial).opacity = (1 - k) ** 2;
    }
    this.blaze.step(dt);
    for (const p of this.pows) {
      p.t += dt;
      const k = p.t / p.life;
      p.root.visible = k < 1;
      if (k >= 1) continue;
      // Full size at once, then the middle eats itself.
      const pop = k < 0.22 ? 0.55 + (k / 0.22) * 0.65 : 1.2 - (k - 0.22) * 0.35;
      p.root.scale.setScalar(p.size * pop);
      p.core.scale.setScalar(Math.max(0.01, k < 0.3 ? 0.86 : 0.86 * (1 - (k - 0.3) / 0.7) ** 0.6));
      p.lines.scale.setScalar(0.75 + k * 0.85);
      (p.root.material as MeshBasicMaterial).opacity = Math.min(1, (1 - k) * 2.4);
      (p.core.material as MeshBasicMaterial).opacity = Math.min(1, (1 - k) * 3);
      (p.lines.material as MeshBasicMaterial).opacity = Math.min(1, (1 - k) * 1.8);
    }
    for (const q of this.marks) {
      if (!q.mesh.visible) continue;
      // Always there, never the darkest thing on the street for long.
      q.t += dt;
      (q.mesh.material as MeshBasicMaterial).opacity = q.k * Math.max(0.42, 1 - Math.max(0, q.t - 2) * 0.12);
    }
    for (const c of this.cracks) {
      if ((c.t += dt) > c.life) {
        c.mesh.visible = false;
        continue;
      }
      (c.mesh.material as MeshBasicMaterial).opacity = (this.level.part ? 0.56 : 0.72) * Math.min(1, (c.life - c.t) / 2.5);
    }
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i]!;
      c.t += dt;
      c.vz -= 15 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      // Filled in along the way, or a fast one leaves beads.
      const gap = Math.hypot(c.vx, c.vy, c.vz) * dt;
      for (let q = 0; q < Math.min(5, Math.ceil(gap / 0.09)); q++) {
        const f = (q * 0.09) / Math.max(0.09, gap);
        this.emit('flame', c.x - c.vx * dt * f, c.y - c.vy * dt * f, c.z - c.vz * dt * f, { vz: 0.4, g: 0, drag: 1, life: rand(0.2, 0.34), size: c.size * rand(1.8, 2.5), grow: -0.75, color: '#fff0a0', to: '#e8391a' });
      }
      if (c.z < 0.08) {
        this.sparks(c.x, c.y, 0.1, 6, '#ffb347', 3.2);
        this.dust(c.x, c.y, 3);
        this.mark(c.x, c.y, 0.28, '#0f0a1c', 0.6);
        this.embers.push({ x: c.x, y: c.y, z: 0, r: 0.12, t: 0.7 });
        if (this.embers.length > 12) this.embers.shift();
        this.comets.splice(i, 1);
      }
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i]!;
      if ((e.t -= dt) < 0) {
        this.embers.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * (e.r > 0.3 ? 26 : 12)) this.flame(e.x + rand(-1, 1) * e.r, e.y + rand(-1, 1) * e.r, e.z + 0.05, rand(0.18, 0.42));
      if (e.r > 0.3 && Math.random() < dt * 9) this.smoke(e.x + rand(-1, 1) * e.r, e.y + rand(-1, 1) * e.r, 0.4, '#6d6590', 0.34);
      if (e.r > 0.3 && Math.random() < dt * 24) this.emit('spark', e.x + rand(-1, 1) * e.r, e.y + rand(-1, 1) * e.r, e.z + 0.2, { vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: rand(1, 2.6), g: 0, drag: 0.5, life: rand(0.6, 1.3), size: rand(0.035, 0.07), color: '#ffb347', to: '#ff4a1c' });
    }
    this.stars.count = this.starAt;
    this.stars.instanceMatrix.needsUpdate = true;
    this.starAt = 0;
    this.flash = Math.max(0, this.flash - dt * 3.1);
    this.flashLight.intensity = this.flash * this.flash * 260;
    this.shake = Math.max(0, this.shake - dt * 2.6);
  }
  clear(): void {
    for (const p of Object.values(this.pools)) p.bits.length = 0;
    for (const m of this.marks) m.mesh.visible = false;
    for (const c of this.cracks) c.t = 99;
    this.blaze.clear();
    this.comets.length = this.embers.length = this.blasts.length = 0;
    this.shake = this.flash = this.crowd = 0;
  }
  dispose(): void {
    this.blaze.dispose();
    for (const p of Object.values(this.pools)) {
      this.scene.remove(p.mesh);
      p.mesh.dispose();
    }
  }
}
