import { AdditiveBlending, BoxGeometry, Color, DoubleSide, DynamicDrawUsage, type Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { cues } from '../cues.ts';
import type { Fx } from './fx.ts';
import { part, smooth } from './spring.ts';
import { toyMaterial } from './toy.ts';
import type { Warp } from './warp.ts';

const { cos, sin, PI, max } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const AHEAD = new Vector3(0, 0, 1);
/** Bits of street going round one of these, and how many of these there can be. */
const [BITS, WELLS] = [22, 4];
/** Turns of light between the two ends of it. */
const COILS = 40;

/** Light falling into something: a black middle, a thin bright rim, and a disc going round it faster the nearer it gets. */
const disc = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 1 }, uA: { value: new Color('#2f8dff') }, uB: { value: new Color('#c8fbff') } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uA, uB; varying vec2 vP;
void main() {
  float r = length(vP);
  if (r > 1.0) discard;
  float a = atan(vP.y, vP.x);
  // Wound tighter the further in it is.
  float arm = 0.5 + 0.5 * sin(a * 3.0 + 7.0 / max(r, 0.12) - uT * 9.0);
  float fine = 0.5 + 0.5 * sin(a * 11.0 - 9.0 / max(r, 0.12) + uT * 14.0);
  float body = smoothstep(1.0, 0.45, r) * smoothstep(0.24, 0.36, r);
  float rim = smoothstep(0.05, 0.0, abs(r - 0.29));
  float k = body * (0.18 + 0.75 * arm * arm + 0.2 * fine) + rim * 1.5;
  gl_FragColor = vec4(mix(uA, uB, clamp(rim + arm * 0.5 * (1.0 - r), 0.0, 1.0)) * k * uK, k * uK);
}`,
  });

interface Hole {
  slot: number;
  /** How open it is, 0 to 1, and how long ago it was shut. */
  k: number;
  seen: boolean;
  ball: Mesh;
  disc: Mesh;
  halo: Mesh;
  m: ShaderMaterial;
  at: Vector3;
  held: Vector3 | null;
  size: number;
  due: number;
}
interface Tube {
  mesh: Mesh;
  t: number;
  life: number;
  far: number;
  a: Vector3;
  d: Vector3;
}

/**
 * The Graviton Caster. Everything else in the game pushes. This pulls: light, dirt and air all go one way, toward two places at
 * once, the end of the gun and whatever it has got hold of. Then all of that is let go of.
 */
export class Well {
  private readonly holes = new Map<number, Hole>();
  private readonly bits: InstancedMesh;
  private readonly coil: InstancedMesh;
  private readonly tubes: Tube[] = [];
  private time = 0;
  private bit = 0;
  private turn = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly u = new Vector3();
  private readonly v = new Vector3();
  private readonly toward = new Quaternion();
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
    chunk: ConstructorParameters<typeof InstancedMesh>[0] | undefined,
  ) {
    // They are given their colours one at a time, and not by whoever sculpted them.
    const toy = toyMaterial({ rim: 0.6 });
    toy.vertexColors = false;
    toy.toy.uGlow.value = 0.6;
    this.bits = new InstancedMesh(chunk ?? new BoxGeometry(0.1, 0.1, 0.1), toy, BITS * WELLS);
    this.coil = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: '#8fe8ff', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }), COILS * WELLS);
    for (const i of [this.bits, this.coil]) {
      i.instanceMatrix.setUsage(DynamicDrawUsage);
      i.frustumCulled = false;
      i.count = 0;
      root.add(i);
    }
    const stone = ['#e4e9ff', '#8fe8ff', '#a39bd0', '#c9c4e6'].map((c) => new Color(c));
    for (let i = 0; i < BITS * WELLS; i++) this.bits.setColorAt(i, stone[i % 4]!);
    this.coil.renderOrder = 6;
    const hoop = new TorusGeometry(1, 0.05, 6, 36);
    for (let i = 0; i < 6; i++) {
      const mesh = new Mesh(hoop, new MeshBasicMaterial({ color: '#8fe8ff', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
      mesh.visible = false;
      mesh.renderOrder = 6;
      root.add(mesh);
      this.tubes.push({ mesh, t: 9, life: 1, far: 1, a: new Vector3(), d: new Vector3() });
    }
  }

  /** It is on, this frame. `held` is where the thing it has got is, and `size` how big that is. */
  pull(slot: number, at: Vector3, d: Vector3, held: Vector3 | null, size: number, dt: number, mine: boolean, floor: number, calm: boolean): void {
    let h = this.holes.get(slot);
    if (!h) {
      if (this.holes.size >= WELLS) return;
      const m = disc();
      const [ball, plate, halo] = [
        new Mesh(new SphereGeometry(1, 18, 14), new MeshBasicMaterial({ color: '#02030c', fog: false })),
        new Mesh(new PlaneGeometry(2, 2), m),
        new Mesh(new SphereGeometry(1, 14, 10), new MeshBasicMaterial({ color: '#1f5dff', transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, fog: false })),
      ];
      plate.renderOrder = halo.renderOrder = 7;
      this.root.add(ball, plate, halo);
      this.holes.set(slot, (h = { slot, k: 0, seen: true, ball, disc: plate, halo, m, at: new Vector3(), held: null, size: 0.4, due: 0 }));
    }
    if (h.k <= 0) cues.say('well-open', at.x, at.z, at.y);
    h.seen = true;
    h.k += (1 - h.k) * (1 - Math.exp(-dt * 7));
    h.at.copy(at).addScaledVector(d, 0.1);
    if (held) (h.held ??= new Vector3()).copy(held);
    else h.held = null;
    h.size = size;
    const { fx } = this;
    // Enough to see by, and not enough to lose what it is holding in.
    fx.flares.glow(`well${slot}`, h.at.x - d.x * 0.3, h.at.z - d.z * 0.3, h.at.y - 0.45, '#5fc8ff', held ? 0.13 : 0.2, 4);
    if (calm) return;
    // Air, dust and light, in from the front, winding as they come.
    for (let n = dt * (held ? 26 : 62); n > 0; n--) {
      if (n < 1 && Math.random() > n) break;
      const far = rand(0.9, held ? 1.7 : 3.4);
      const a = rand(0, 6.28);
      const wide = far * rand(0.18, 0.5);
      const [sx, sz] = [-d.z, d.x];
      const [cx, cy] = [cos(a) * wide, sin(a) * wide];
      const life = rand(0.28, 0.46);
      const [ox, oy, oz] = [sx * cx + d.x * far, cy, sz * cx + d.z * far];
      if (h.at.y + oy < floor + 0.05) continue;
      const w = 5 * wide;
      fx.emit('spark', h.at.x + ox, h.at.z + oz, h.at.y + oy, { vx: -ox / life + sx * -sin(a) * w, vy: -oz / life + sz * -sin(a) * w, vz: -oy / life + cos(a) * w, g: 0, drag: 0, life, size: rand(0.018, 0.042), grow: -0.7, color: '#dffaff', to: '#3f9fff' });
    }
    // The floor gives up its dirt.
    if (Math.random() < dt * 22) {
      const far = rand(0.8, 3);
      const off = rand(-0.9, 0.9);
      const [x, y] = [h.at.x + d.x * far - d.z * off, h.at.z + d.z * far + d.x * off];
      fx.emit('puff', x, y, floor + 0.06, { vx: (h.at.x - x) * 1.7, vy: (h.at.z - y) * 1.7, vz: rand(0.9, 1.7), g: 0, drag: 0, life: 0.55, size: rand(0.03, 0.08), grow: -0.5, color: '#a9b8e8' });
    }
    if ((h.due -= dt) < 0) {
      h.due = 0.24;
      const o = held ?? h.at;
      if (mine || Math.random() < 0.5) this.warp.push(o.x, o.z, o.y, held ? 1.1 + size * 1.6 : 1.5, held ? -0.8 : -0.6, 0.3);
    }
  }
  /** Something has just been caught. */
  catch(at: Vector3, size: number, calm: boolean): void {
    this.warp.push(at.x, at.z, at.y, 2 + size, -1.2, 0.26);
    this.fx.ring(at.x, at.z, 0.6 + size, '#8fe8ff', 0.24, at.y);
    if (!calm) this.fx.sparks(at.x, at.z, at.y, 10, '#8fe8ff', 3);
  }
  /** And let go. First it falls in on itself, and then it does the opposite of that. */
  release(slot: number, at: Vector3, d: Vector3, full: boolean, mine: boolean, calm: boolean): void {
    const { fx } = this;
    this.shut(slot);
    cues.say('well-shut', at.x, at.z, at.y, full ? 1 : 0.5);
    const n = calm ? 2 : full ? 6 : 3;
    this.tubes.slice(0, n).forEach((t, i) => {
      Object.assign(t, { t: -i * 0.022, life: 0.32 + i * 0.03, far: (full ? 0.95 : 0.7) + i * 0.12 });
      t.a.copy(at).addScaledVector(d, 0.2 + i * (full ? 0.85 : 0.55));
      t.d.copy(d);
    });
    fx.flares.flash(at.x + d.x * 0.8, at.z + d.z * 0.8, at.y, '#8fe8ff', full ? 1.8 : 0.9, full ? 9 : 6, 0.22);
    if (mine) this.warp.push(at.x + d.x * 0.6, at.z + d.z * 0.6, at.y, full ? 4 : 2.6, full ? 1.1 : 0.7, 0.36);
    if (calm) return;
    // Everything that was on its way in is now on its way out.
    for (let i = 0; i < (full ? 26 : 14); i++) {
      const a = rand(0, 6.28);
      const wide = rand(0.05, 0.5);
      const v = rand(6, 16);
      const [sx, sz] = [-d.z, d.x];
      fx.emit('spark', at.x, at.z, at.y, { vx: d.x * v + sx * cos(a) * wide * v * 0.6, vy: d.z * v + sz * cos(a) * wide * v * 0.6, vz: sin(a) * wide * v * 0.6, g: 2, drag: 3.6, life: rand(0.14, 0.38), size: rand(0.02, 0.05), color: '#f2feff', to: '#3f9fff' });
    }
    for (let i = 0; i < (full ? 9 : 6); i++) {
      const v = rand(3, 8);
      fx.puffAt(at.x + d.x * 0.3, at.z + d.z * 0.3, at.y - 0.3, d.x * v + rand(-1.4, 1.4), d.z * v + rand(-1.4, 1.4), rand(-0.3, 1), rand(0.1, 0.24), rand(0.3, 0.6));
    }
    if (full) for (let i = 0; i < 6; i++) fx.debris(at.x + d.x * 0.5, at.z + d.z * 0.5, max(0.1, at.y - 0.4), ['#8f88b8', '#6a6496'], 4, 0.4);
  }

  /** `q` turns flat things to whoever is looking. */
  face(q: Quaternion): void {
    this.toward.copy(q);
  }
  step(dt: number, calm: boolean): void {
    this.time += dt;
    [this.bit, this.turn] = [0, 0];
    for (const [slot, h] of this.holes) {
      if (!h.seen) {
        h.k -= dt * 6;
        if (h.k <= 0) {
          this.shut(slot);
          continue;
        }
      }
      h.seen = false;
      const k = smooth(h.k);
      const beat = 1 + 0.06 * sin(this.time * 11 + slot);
      h.ball.position.copy(h.at);
      h.disc.position.copy(h.at);
      h.halo.position.copy(h.at);
      const r = (h.held ? 0.36 : 0.44) * k * beat;
      h.ball.scale.setScalar(max(0.001, r * 0.3));
      h.disc.scale.setScalar(max(0.001, r));
      h.halo.scale.setScalar(max(0.001, r * 0.72));
      h.disc.quaternion.copy(this.toward);
      h.m.uniforms.uT!.value = this.time;
      h.m.uniforms.uK!.value = k * 0.85;
      if (!calm) this.around(h, k);
      if (h.held) this.thread(h, k);
    }
    this.bits.count = this.bit;
    this.coil.count = this.turn;
    this.bits.instanceMatrix.needsUpdate = this.coil.instanceMatrix.needsUpdate = true;
    for (const t of this.tubes) {
      t.t += dt;
      const k = t.t / t.life;
      t.mesh.visible = k > 0 && k < 1;
      if (!t.mesh.visible) continue;
      // In for an instant, and then out.
      const s = t.far * (k < 0.12 ? 0.5 - k * 2.4 : 0.21 + (1 - (1 - part(k, 0.12, 1)) ** 2.4) * 0.95);
      t.mesh.position.copy(t.a).addScaledVector(t.d, k * 1.2);
      t.mesh.quaternion.setFromUnitVectors(AHEAD, t.d);
      t.mesh.scale.set(s, s, 1);
      (t.mesh.material as MeshBasicMaterial).opacity = (1 - k) ** 1.4 * 0.8;
    }
  }
  /** Pebbles and worse, going round whatever it has, in three planes at three speeds. */
  private around(h: Hole, k: number): void {
    const at = h.held ?? h.at;
    const base = h.held ? h.size + 0.18 : 0.42;
    for (let i = 0; i < BITS && this.bit < BITS * WELLS; i++) {
      const r = (base + 0.42 * ((i * 7) % BITS) / BITS) * (0.6 + 0.4 * k) * (1 + 0.08 * sin(this.time * 3 + i));
      const w = (2.2 + (i % 5) * 0.55) / (0.6 + r);
      const a = this.time * w + i * 2.399;
      const tilt = (i % 3) * 1.05 + 0.3;
      const [x, y] = [cos(a) * r, sin(a) * r];
      this.p.set(at.x + x, at.y + y * sin(tilt), at.z + y * cos(tilt));
      if (this.p.y < 0.03) continue;
      this.q.setFromAxisAngle(this.u.set(sin(i), cos(i * 1.7), 0.4).normalize(), this.time * (3 + (i % 4)));
      this.bits.setMatrixAt(this.bit++, this.m.compose(this.p, this.q, this.s.setScalar((0.24 + 0.42 * ((i * 13) % 7) / 7) * k)));
    }
  }
  /** Between the two of them, a rope of light, wound round nothing and always running back toward the gun. */
  private thread(h: Hole, k: number): void {
    const [a, b] = [h.at, h.held!];
    this.u.subVectors(b, a);
    const long = this.u.length();
    if (long < 0.05) return;
    this.u.divideScalar(long);
    this.v.set(-this.u.z, 0, this.u.x);
    if (this.v.lengthSq() < 0.01) this.v.set(1, 0, 0);
    this.v.normalize();
    for (let i = 0; i < COILS && this.turn < COILS * WELLS; i++) {
      const f = (i / COILS - this.time * 1.7) % 1;
      const t = f < 0 ? f + 1 : f;
      const w = t * 9 + (i % 2) * PI + this.time * 5;
      const r = 0.05 + 0.13 * sin(t * PI);
      const up = sin(w) * r;
      this.p.copy(a).addScaledVector(this.u, t * long).addScaledVector(this.v, cos(w) * r);
      this.p.y += up;
      this.coil.setMatrixAt(this.turn++, this.m.compose(this.p, this.q.identity(), this.s.setScalar(k * 0.026 * (0.6 + sin(t * PI)))));
    }
  }
  private shut(slot: number): void {
    const h = this.holes.get(slot);
    if (!h) return;
    this.root.remove(h.ball, h.disc, h.halo);
    for (const o of [h.ball, h.disc, h.halo]) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
    this.holes.delete(slot);
  }
  clear(): void {
    for (const slot of [...this.holes.keys()]) this.shut(slot);
    for (const t of this.tubes) t.mesh.visible = false;
    this.bits.count = this.coil.count = 0;
  }
  get open(): number {
    return this.holes.size;
  }
}
