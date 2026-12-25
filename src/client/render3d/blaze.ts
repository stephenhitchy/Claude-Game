import { DynamicDrawUsage, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, type Scene, ShaderMaterial, Vector3, Vector4 } from 'three';
import { MOON } from './light.ts';

/**
 * Fire that turns into smoke. Lumpy balls that start white-hot, cool from the
 * outside in, and break up into holes instead of fading, so they stay solid
 * cartoon shapes and never become fog. One draw call for all of them.
 */
interface Ball {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Radius at birth and when fully grown. */
  from: number;
  to: number;
  heat: number;
  /** Seconds to go from white to soot. */
  cool: number;
  t: number;
  life: number;
  drag: number;
  rise: number;
  seed: number;
  shade: number;
}
const MAX = 170;
/** Owls it can open up around, at once. */
export const KEEP = 9;
const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;

export class Blaze {
  readonly mesh: InstancedMesh;
  private readonly balls: Ball[] = [];
  private readonly state: InstancedBufferAttribute;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly mat: ShaderMaterial;
  /** Where not to be, in view space: x, y, how wide, and how deep. A width of 0 is nobody. */
  readonly keep = Array.from({ length: KEEP }, () => new Vector4());

  constructor(scene: Scene) {
    const g = new IcosahedronGeometry(1, 4);
    this.state = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage);
    g.setAttribute('aState', this.state);
    this.mat = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uMoon: { value: MOON.clone().normalize() }, uKeep: { value: this.keep } },
      vertexShader: /* glsl */ `
attribute vec4 aState;
uniform float uTime;
uniform vec4 uKeep[${KEEP}];
varying vec4 vState;
varying vec3 vLocal, vNormalW, vToEye;
varying float vFront, vOpen;
${NOISE}
void main() {
  vState = aState;
  vec3 q = position * 1.7 + aState.y * vec3(13.0, 7.3, 4.1) + vec3(0.0, -uTime * 1.1, 0.0);
  float lump = noise(q) + 0.5 * noise(q * 2.3);
  vLocal = position * 2.1 + aState.y * vec3(7.0, 3.1, 11.7) + vec3(0.0, -uTime * 0.7, 0.0);
  vec3 p = position * (0.72 + lump * 0.42);
  // (Each axis is shifted by its own amount. Shifted alike, the noise mirrors about the diagonal the
  // camera looks down, and every cloud of smoke has a face.)
  // Tilt the normal by the slope of the lumps, so each one catches the light.
  vec3 e = vec3(0.12, 0.0, 0.0);
  vec3 slope = vec3(noise(q + e.xyy), noise(q + e.yxy), noise(q + e.yyx)) - noise(q);
  vNormalW = normalize(mat3(instanceMatrix) * (position - slope * 2.6));
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vToEye = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
  vFront = max(0.0, dot(normalize(position), vToEye));
  vec4 v = viewMatrix * w;
  // Let go of anybody it is standing in front of, once the flash is over.
  vOpen = 0.0;
  for (int i = 0; i < ${KEEP}; i++) {
    vec4 k = uKeep[i];
    if (k.z > 0.0 && v.z > k.w) vOpen = max(vOpen, 1.0 - smoothstep(k.z * 0.6, k.z, distance(v.xy, k.xy)));
  }
  vOpen *= aState.x < -1.5 ? 0.8 : 1.0 - smoothstep(0.55, 0.95, aState.x);
  gl_Position = projectionMatrix * v;
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uMoon;
varying vec4 vState;
varying vec3 vLocal, vNormalW, vToEye;
varying float vFront, vOpen;
${NOISE}
void main() {
  float n = noise(vLocal) * 0.65 + noise(vLocal * 2.6) * 0.35;
  // It frays from the outside in. Holes in the middle look like faces.
  float left = vFront * 0.72 + n * 0.42;
  float gone = max(vState.z * 1.25, vOpen * 1.16);
  if (left < gone) discard;
  vec3 N = normalize(vNormalW);
  float rim = 1.0 - max(0.0, dot(N, vToEye));
  float h = vState.x + (n - 0.5) * 0.7 - rim * 0.55;
  float moon = 0.5 + 0.5 * dot(N, uMoon);
  // Anything colder than cold was never on fire. It is dust.
  float dust = step(vState.x, -1.5);
  float lit = smoothstep(0.25, 0.95, moon + (n - 0.5) * 0.25);
  vec3 smoke = mix(vec3(0.045, 0.026, 0.115), vec3(0.34, 0.25, 0.62), lit) * vState.w;
  smoke = mix(smoke, mix(vec3(0.17, 0.13, 0.32), vec3(0.54, 0.47, 0.74), lit), dust);
  // Hard-ish steps between the colours. This is a drawing of a fire.
  vec3 c = smoke;
  c = mix(c, vec3(0.42, 0.045, 0.02), smoothstep(0.08, 0.16, h));
  c = mix(c, vec3(1.25, 0.23, 0.03), smoothstep(0.24, 0.32, h));
  c = mix(c, vec3(1.9, 0.72, 0.09), smoothstep(0.46, 0.54, h));
  c = mix(c, vec3(2.4, 1.75, 0.62), smoothstep(0.72, 0.82, h));
  // The edges of the holes still smoulder.
  c = mix(c, vec3(1.6, 0.42, 0.05), (1.0 - smoothstep(0.0, 0.06, left - gone)) * step(0.001, gone) * smoothstep(-0.25, 0.1, vState.x) * (1.0 - dust));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new InstancedMesh(g, this.mat, MAX);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  add(o: Partial<Ball> & Pick<Ball, 'x' | 'y' | 'z' | 'to' | 'life'>): void {
    if (this.balls.length >= MAX) this.balls.shift();
    this.balls.push({ vx: 0, vy: 0, vz: 0, from: o.to * 0.35, heat: 1.1, cool: 0.5, t: 0, drag: 2.5, rise: 0, seed: Math.random() * 10, shade: 1, ...o });
  }
  /** A kicked-up lump of street, gone in half a second. */
  dust(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life = 0.5): void {
    this.add({ x, y, z, vx, vy, vz, from: size * 0.3, to: size, heat: -3, cool: 9, life, drag: 5.5, rise: 0.4 });
  }
  get count(): number {
    return this.balls.length;
  }
  step(dt: number): void {
    this.mat.uniforms.uTime!.value += dt;
    let n = 0;
    for (let i = this.balls.length - 1; i >= 0; i--) if ((this.balls[i]!.t += dt) >= this.balls[i]!.life) this.balls.splice(i, 1);
    for (const b of this.balls) {
      if (b.t < 0) continue;
      const k = Math.exp(-b.drag * dt);
      b.vx *= k;
      b.vy *= k;
      b.vz = b.vz * k + b.rise * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z = Math.max(0.05, b.z + b.vz * dt);
      const f = b.t / b.life;
      const r = b.from + (b.to - b.from) * (1 - Math.exp(-b.t * 9));
      // Dust closes up as it goes. Small balls with holes in them look like skulls.
      const dust = b.heat < -1 || b.to < 0.42;
      const shut = dust ? 1 - Math.max(0, (f - 0.35) / 0.65) ** 1.7 : 1 - 0.4 * Math.max(0, (f - 0.45) / 0.55) ** 2;
      this.m.compose(this.p.set(b.x, b.z, b.y), this.q, this.s.setScalar(Math.max(0.001, r * shut * Math.min(1, b.t * 40 + 0.2))));
      this.mesh.setMatrixAt(n, this.m);
      this.state.setXYZW(n, b.heat - (b.t / b.cool) * 1.15, b.seed, dust ? 0 : Math.max(0, (f - 0.38) / 0.62) * 0.86, b.shade);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.state.needsUpdate = true;
  }
  clear(): void {
    this.balls.length = 0;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.dispose();
  }
}
