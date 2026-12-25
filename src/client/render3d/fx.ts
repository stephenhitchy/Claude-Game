import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion,
  type Scene, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry, Euler,
} from 'three';
import type { DamageKind } from '../../shared/sim/chaos/weapons.ts';
import type { Quality } from '../stageTypes.ts';
import type { Library } from './library.ts';
import { toyMaterial } from './toy.ts';

/**
 * Everything short-lived. Each kind of bit is one instanced mesh with a fixed
 * number of slots, so a pile-up costs the same as a sneeze. When the street is
 * busy, new decorative bits thin out first; the ones that mean something keep
 * their place.
 */
type Kind = 'feather' | 'puff' | 'chunk' | 'shard' | 'spark' | 'flame' | 'drop';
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
const ROOM: Record<Kind, number> = { feather: 220, puff: 150, chunk: 150, shard: 110, spark: 160, flame: 110, drop: 170 };
const SHARE: Record<Quality, number> = { low: 0.3, medium: 0.65, high: 1 };
const DECALS = 34;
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

export class Fx {
  private readonly pools: Record<Kind, Pool>;
  private readonly rings: Array<{ mesh: Mesh; t: number; life: number; r: number }> = [];
  private readonly balls: Array<{ mesh: Mesh; t: number; life: number; r: number }> = [];
  private readonly marks: Mesh[] = [];
  private markAt = 0;
  private readonly flashLight = new PointLight('#ffb35c', 0, 11, 1.4);
  private flash = 0;
  private share = 1;
  /** How busy the last second has been, 0-1. */
  private crowd = 0;
  /** Camera shake waiting to be spent. */
  shake = 0;

  constructor(private readonly scene: Scene, lib: Library) {
    const geo = (n: string) => lib.props.get(n)!;
    const matte = toyMaterial({ rim: 0.15 });
    const glow = new MeshBasicMaterial({ color: '#ffffff', fog: false });
    const cube = new SphereGeometry(0.5, 7, 5);
    this.pools = {
      feather: new Pool(geo('feather'), this.instanced(matte), ROOM.feather, false),
      puff: new Pool(geo('puff'), this.instanced(toyMaterial({ rim: 0.1 })), ROOM.puff, false),
      chunk: new Pool(geo('chunk'), this.instanced(toyMaterial({ rim: 0.15 })), ROOM.chunk, true),
      shard: new Pool(geo('shard'), this.instanced(toyMaterial({ rim: 0.4 })), ROOM.shard, false),
      spark: new Pool(cube, glow, ROOM.spark, false),
      flame: new Pool(geo('puff'), new MeshBasicMaterial({ fog: false }), ROOM.flame, false),
      drop: new Pool(cube, new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), ROOM.drop, false),
    };
    for (const p of Object.values(this.pools)) scene.add(p.mesh);
    const soft = smudge(0.15, 1.3);
    const flat = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let i = 0; i < DECALS; i++) {
      const m = new Mesh(flat, new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      m.visible = false;
      m.renderOrder = 1;
      this.marks.push(m);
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
      const r = p.getY(i) > 0 ? 1 : 0.8;
      p.setXYZ(i, Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    return g;
  }
  setQuality(q: Quality): void {
    this.share = SHARE[q];
  }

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
    for (let i = 0; i < n * 2; i++) this.emit('puff', x + rand(-0.15, 0.15), y + rand(-0.15, 0.15), 0.08, { vx: rand(-0.7, 0.7), vy: rand(-0.7, 0.7), vz: rand(0.3, 0.8), g: 0, drag: 2.4, life: rand(0.22, 0.5), size: rand(0.07, 0.17), grow: 1.1, color });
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
  ring(x: number, y: number, r: number, color: string, life = 0.42, z = 0.06): void {
    const s = this.rings.toSorted((a, b) => b.t / b.life - a.t / a.life)[0]!;
    Object.assign(s, { t: 0, life, r });
    s.mesh.position.set(x, z, y);
    (s.mesh.material as MeshBasicMaterial).color.set(color);
  }
  mark(x: number, y: number, r: number, color: string, opacity: number): void {
    const m = this.marks[this.markAt++ % DECALS]!;
    m.position.set(x, 0.012 + (this.markAt % 9) * 0.0015, y);
    m.rotation.y = rand(0, 6.28);
    m.scale.set(r * rand(0.9, 1.15), 1, r * rand(0.8, 1.05));
    const mat = m.material as MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
  }

  boom(x: number, y: number, r: number, calm: boolean): void {
    const b = this.balls.toSorted((p, q) => q.t / q.life - p.t / p.life)[0]!;
    Object.assign(b, { t: 0, life: 0.17, r: r * 0.62 });
    b.mesh.position.set(x, 0.5, y);
    this.flash = 1;
    this.flashLight.position.set(x, 1.5, y);
    this.ring(x, y, r * 1.05, '#ffcf8a', 0.38);
    this.mark(x, y, r * 0.72, '#0f0a1c', 0.72);
    const n = Math.round(15 * (calm ? 0.4 : 1) * Math.max(0.5, this.share));
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28);
      const s = rand(0.4, 1) * r * 1.4;
      this.emit('flame', x, y, 0.35, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(0.6, 3), g: 0, drag: 4.2, life: rand(0.26, 0.5), size: rand(0.5, 1) * r * 0.42, grow: 0.3, color: '#fff0b0', to: Math.random() < 0.4 ? '#ffb02e' : '#f0561c' });
      if (i % 2) this.emit('flame', x, y, 0.55, { t: -0.03, vx: Math.cos(a) * s * 0.55, vy: Math.sin(a) * s * 0.55, vz: rand(1.4, 3.4), g: 0, drag: 4.4, life: rand(0.2, 0.36), size: rand(0.4, 0.7) * r * 0.34, color: '#fffbe0', to: '#ffd54a' });
      this.emit('puff', x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25, 0.35, { t: -0.09, vx: Math.cos(a) * s * 0.6, vy: Math.sin(a) * s * 0.6, vz: rand(0.8, 2.4), g: 0, drag: 2.6, life: rand(0.6, 1.1), size: rand(0.45, 0.85) * r * 0.36, grow: 0.8, color: '#8a7590', to: '#4d4566' });
    }
    this.sparks(x, y, 0.4, calm ? 4 : 14, '#ffd45c', 6.5);
    for (let i = 0; i < 9 * this.share; i++) this.debris(x, y, 0.3, ['#4a4468', '#8d6a5a', '#2f2b4c'], 5.5);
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
  hit(kind: DamageKind, x: number, y: number, z: number, amount: number, a: number, force: number, color: string, calm: boolean): void {
    const big = Math.min(1.4, 0.4 + amount / 60);
    this.feathers(x, y, z, color, Math.round((3 + amount * 0.24) * (calm ? 0.4 : 1)), a, force);
    const h = z + 0.65;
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
      (r.mesh.material as MeshBasicMaterial).opacity = (1 - k) * 0.5;
    }
    for (const b of this.balls) {
      b.t += dt;
      const k = b.t / b.life;
      b.mesh.visible = k < 1;
      if (k >= 1) continue;
      b.mesh.scale.setScalar(b.r * (0.45 + 0.55 * k));
      (b.mesh.material as MeshBasicMaterial).color.set('#ffe2a0');
      (b.mesh.material as MeshBasicMaterial).opacity = (1 - k) * 0.8;
    }
    this.flash = Math.max(0, this.flash - dt * 4.2);
    this.flashLight.intensity = this.flash * this.flash * 90;
    this.shake = Math.max(0, this.shake - dt * 2.6);
  }
  clear(): void {
    for (const p of Object.values(this.pools)) p.bits.length = 0;
    for (const m of this.marks) m.visible = false;
    this.shake = this.flash = this.crowd = 0;
  }
  dispose(): void {
    for (const p of Object.values(this.pools)) {
      this.scene.remove(p.mesh);
      p.mesh.dispose();
    }
  }
}
