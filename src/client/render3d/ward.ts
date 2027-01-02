import { AdditiveBlending, Color, DoubleSide, DynamicDrawUsage, type Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, Vector3, Vector4 } from 'three';
import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import type { OwlView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import { settle } from './spring.ts';
import type { Warp } from './warp.ts';

const { cos, sin, PI, min, max, sqrt } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Blows it remembers at once, and pieces it comes apart into. */
const [HITS, SHARDS] = [4, 90];

/** Six-sided plates. They ring where they are hit, go out one at a time as it wears thin, and are drawn on from the feet up. */
const plates = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    uniforms: {
      uK: { value: 0.5 }, uT: { value: 0 }, uWorn: { value: 0 }, uBorn: { value: 0 }, uA: { value: new Color('#2f8dff') }, uB: { value: new Color('#8ff2ff') },
      uHit: { value: Array.from({ length: HITS }, () => new Vector4(0, 1, 0, 9)) },
    },
    vertexShader: 'varying vec3 vN; varying vec3 vE; varying vec3 vP; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); vP = position; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float uK, uT, uWorn, uBorn; uniform vec3 uA, uB; uniform vec4 uHit[${HITS}]; varying vec3 vN; varying vec3 vE; varying vec3 vP;
// How near the edge of its plate this is, 0 in the middle and 1 on the line, and which plate it is.
vec3 hex(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5;
  vec2 b = mod(p - s * 0.5, s) - s * 0.5;
  bool first = dot(a, a) < dot(b, b);
  vec2 c = first ? a : b;
  vec2 g = abs(c);
  return vec3(max(g.x, dot(g, normalize(s))) * 2.0, p - c);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 eye = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(vE);
  vec3 dir = normalize(vP);
  float edge = pow(max(0.0, 1.0 - abs(dot(normalize(vN), eye))), 2.0);
  vec3 n = abs(dir);
  vec2 uv = n.y > n.x && n.y > n.z ? vP.xz : n.x > n.z ? vP.zy : vP.xy + 17.0;
  vec3 h = hex(uv * 4.2);
  float cell = smoothstep(0.86, 0.98, h.x);
  float own = hash(floor(h.yz * 3.0 + 0.5));
  // Rings, running round it from where it was hit.
  float ring = 0.0, near = 0.0;
  for (int i = 0; i < ${HITS}; i++) {
    float t = uHit[i].w;
    if (t > 0.9) continue;
    float d = acos(clamp(dot(dir, uHit[i].xyz), -1.0, 1.0));
    float k = 1.0 - t / 0.9;
    ring += exp(-pow((d - t * 3.6) * 7.0, 2.0)) * k;
    near += smoothstep(0.75, 0.0, d) * k * k;
  }
  // Worn thin: some of the plates have gone, and more of them are thinking about it.
  float out1 = step(own, uWorn * 0.62);
  float weak = step(own, uWorn * 0.95) * (0.5 + 0.5 * sin(uT * (17.0 + own * 23.0) + own * 40.0));
  float sweep = smoothstep(0.86, 1.0, sin(vP.y * 3.0 - uT * 2.4));
  float shine = smoothstep(0.965, 1.0, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.66))));
  float body = edge * 0.85 + cell * (0.12 + edge * 0.6 + sweep * 0.35) + 0.04 + shine * 0.5;
  body *= 1.0 - out1 * 0.85 - weak * 0.5;
  // Cracks run between the plates that are left.
  body += cell * uWorn * uWorn * 0.35 * (0.6 + 0.4 * sin(uT * 31.0 + own * 9.0));
  float k = body * uK + ring * (0.35 + cell * 0.9) + near * (0.25 + 0.6 * cell);
  // From the feet up, with a bright line where it has got to.
  float at = vP.y * 0.5 + 0.5;
  k *= smoothstep(uBorn + 0.02, uBorn - 0.02, at);
  k += smoothstep(0.07, 0.0, abs(at - uBorn)) * step(uBorn, 1.05) * 1.2;
  gl_FragColor = vec4(mix(uA, uB, clamp(edge + cell * 0.6 + ring + near, 0.0, 1.0)), k);
}`,
  });
interface Bubble {
  mesh: Mesh;
  m: ShaderMaterial;
  t: number;
  hits: Vector4[];
  next: number;
  jolt: number;
  /** The most there has been in it. */
  full: number;
  size: number;
}
interface Shard {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  t: number;
  life: number;
  size: number;
  seed: number;
}

/** What the Aegis Flask puts round you, how it takes a blow, and how it goes. */
export class Wards {
  private readonly all = new Map<number, Bubble>();
  private readonly shards: Shard[] = [];
  private readonly mesh: InstancedMesh;
  private time = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly axis = new Vector3();
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
  ) {
    this.mesh = new InstancedMesh(new RingGeometry(0.5, 1, 6), new MeshBasicMaterial({ color: '#9ff4ff', transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }), SHARDS);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 6;
    root.add(this.mesh);
  }
  /** Drunk. It goes up round them from the ground. */
  raise(slot: number, x: number, y: number, z: number, calm: boolean): void {
    const b = this.all.get(slot);
    if (b) b.t = 0.001;
    const { fx } = this;
    fx.ring(x, y, 1.5, '#8fe8ff', 0.4, z + 0.06);
    fx.flares.flash(x, y, z + 0.8, '#6fd8ff', 1.1, 6, 0.5);
    this.warp.push(x, y, z + 0.7, 2.2, 0.55, 0.4);
    if (!calm) for (let i = 0; i < 18; i++) {
      const a = (i / 18) * PI * 2;
      fx.emit('spark', x + cos(a) * 0.8, y + sin(a) * 0.8, z + 0.05, { vx: -sin(a) * 2, vy: cos(a) * 2, vz: rand(2.6, 4.6), g: 0, drag: 1.6, life: rand(0.35, 0.6), size: rand(0.025, 0.05), color: '#e8fdff', to: '#2f8dff' });
    }
  }
  /** `a` is the way the blow was going, so it landed on the other side. */
  hit(slot: number, a: number, d: number, calm: boolean): void {
    const b = this.all.get(slot);
    if (!b) return;
    b.jolt = 1;
    b.hits[b.next++ % HITS]!.set(-cos(a), 0.12, -sin(a), 0).normalize().setW(0);
    const p = b.mesh.position;
    const [x, y, z] = [p.x - cos(a) * b.size, p.z - sin(a) * b.size, p.y + 0.1];
    this.fx.flares.flash(x, y, z, '#8fe8ff', 0.5 + min(0.8, d / 80), 4, 0.14);
    if (!calm) this.fx.sparks(x, y, z, 5 + Math.round(min(12, d / 6)), '#bff6ff', 4);
  }
  /** That was the last of it. */
  shatter(slot: number, x: number, y: number, z: number, calm: boolean): void {
    const b = this.all.get(slot);
    const { fx } = this;
    fx.flares.flash(x, y, z + 0.7, '#bff6ff', 1.8, 8, 0.24);
    this.warp.push(x, y, z + 0.7, 3.2, 0.9, 0.36);
    fx.ring(x, y, 1.7, '#8fe8ff', 0.3, z + 0.7);
    const n = calm ? 8 : 40;
    const r = b?.size ?? 0.85;
    for (let i = 0; i < n; i++) {
      // Off the whole of it at once, evenly.
      const up = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const flat = sqrt(max(0, 1 - up * up));
      const v = rand(2.4, 5.6);
      if (this.shards.length >= SHARDS) this.shards.shift();
      this.shards.push({ x: x + cos(a) * flat * r, y: y + sin(a) * flat * r, z: max(0.05, z + 0.7 + up * r), vx: cos(a) * flat * v, vy: sin(a) * flat * v, vz: up * v + 1.6, t: 0, life: rand(0.5, 1.15), size: rand(0.05, 0.13), seed: i });
    }
    if (b) this.drop(slot, b);
  }

  step(dt: number, owls: readonly OwlView[], calm: boolean): void {
    this.time += dt;
    const seen = new Set<number>();
    for (const o of owls) {
      if (o.dead > 0 || (o.guard ?? 0) <= 0 || o.unseen) continue;
      seen.add(o.slot);
      let b = this.all.get(o.slot);
      if (!b) {
        const m = plates();
        const mesh = new Mesh(new SphereGeometry(1, 30, 20), m);
        mesh.renderOrder = 5;
        this.root.add(mesh);
        this.all.set(o.slot, (b = { mesh, m, t: 0, hits: m.uniforms.uHit!.value as Vector4[], next: 0, jolt: 0, full: 0, size: 0.86 }));
      }
      b.t += dt;
      b.jolt = max(0, b.jolt - dt * 4.5);
      b.full = max(b.full, o.guard ?? 0);
      for (const h of b.hits) h.w = min(9, h.w + dt);
      const grown = settle(min(1, b.t / 0.42), 3);
      // Past where it is going, and back.
      const over = 1 + 0.16 * sin(min(1, b.t / 0.55) * PI) * (1 - b.t / 0.55 > 0 ? 1 : 0);
      const big = o.big ? 1.7 : 1;
      const wobble = calm ? 1 : 1 + 0.014 * sin(this.time * 5 + o.slot) + b.jolt * 0.07 * sin(this.time * 46);
      b.size = 0.86 * big * (0.55 + 0.45 * grown) * over;
      b.mesh.position.set(o.x, o.z + 0.68 * big, o.y);
      b.mesh.scale.set(b.size * wobble, (b.size * 1.06) / wobble, b.size * wobble);
      const u = b.m.uniforms;
      const left = (o.guard ?? 0) / b.full;
      u.uT!.value = this.time;
      u.uK!.value = 0.34 + 0.5 * min(1, (o.guard ?? 0) / LEGENDS.aegis.most) + b.jolt * 0.5;
      u.uWorn!.value = calm ? 0 : max(0, 1 - left * 1.15);
      u.uBorn!.value = b.t < 0.5 ? grown * 1.12 : 9;
    }
    for (const [slot, b] of this.all) if (!seen.has(slot)) this.drop(slot, b);
    let n = 0;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const q = this.shards[i]!;
      if ((q.t += dt) >= q.life) {
        this.shards.splice(i, 1);
        continue;
      }
      const k = Math.exp(-1.7 * dt);
      q.vx *= k;
      q.vy *= k;
      q.vz = q.vz * k - 5.5 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z = max(0.03, q.z + q.vz * dt);
      const f = q.t / q.life;
      this.q.setFromAxisAngle(this.axis.set(sin(q.seed), cos(q.seed * 1.3), sin(q.seed * 2.1)).normalize(), q.seed + q.t * (4 + (q.seed % 5)));
      // They do not land. They stop being there, a corner at a time.
      this.mesh.setMatrixAt(n++, this.m.compose(this.p.set(q.x, q.z, q.y), this.q, this.s.setScalar(q.size * (1 - f * f) * (f > 0.6 && Math.sin(q.t * 70 + q.seed) > 0.2 ? 0.4 : 1))));
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  private drop(slot: number, b: Bubble): void {
    this.root.remove(b.mesh);
    b.mesh.geometry.dispose();
    b.m.dispose();
    this.all.delete(slot);
  }
  clear(): void {
    for (const [slot, b] of this.all) this.drop(slot, b);
    this.shards.length = 0;
    this.mesh.count = 0;
  }
}
