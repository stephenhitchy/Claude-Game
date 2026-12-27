import {
  AdditiveBlending, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, type Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3, Vector4,
} from 'three';
import { MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { LAMPS, lampsOf } from './street.ts';
import type { Quality } from '../stageTypes.ts';
import type { Fx } from './fx.ts';
import { smudge } from './fx.ts';
import { WAVES } from './warp.ts';

/**
 * Air, damp and electricity. None of it can be touched, all of it stays under
 * or behind the owls, and Low detail does without most of it.
 *
 * It rained earlier. Seen from this camera, a light at height h is mirrored
 * about 1.2h toward us on wet ground, so every sign gets a broken streak of
 * its own colour lying in the street in front of it.
 */
const WET: ReadonlyArray<readonly [x: number, y: number, width: number, long: number, color: string, k: number]> = [
  [2.8, 0.1, 4.2, 4.6, '#ff4f9a', 0.52],
  [7.3, 0.1, 3.0, 3.7, '#ff9a3d', 0.42],
  [15.9, 0.1, 3.2, 4.0, '#4fd8ff', 0.46],
  [0.1, 1.5, 1.0, 4.4, '#ffc56b', 0.4],
  [0.1, 3.4, 2.0, 3.2, '#ffb14a', 0.36],
  [0.1, 11, 3.0, 3.6, '#56ffd0', 0.46],
  [14.35, 0.8, 0.9, 2.4, '#bfe9ff', 0.34],
  [0.9, 10.1, 0.8, 2.4, '#bfe9ff', 0.34],
  // From here on, only on The Strip.
  [21.8, 0.1, 5.6, 5.2, '#ffc23f', 0.5],
  [21.8, 0.1, 2.0, 4.2, '#ff5a6a', 0.3],
  [27.8, 0.1, 3.4, 4.0, '#ff7fb4', 0.44],
  [0.1, 16.8, 4.6, 4.6, '#ff6fb0', 0.42],
  [25.55, 0.8, 0.9, 2.4, '#bfe9ff', 0.34],
];
const CORNER_WET = 8;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Light lying on wet stone: bright near the wall, torn into patches as it runs out. */
function streak(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(128, 256);
  const seeds = Array.from({ length: 90 }, () => [rand(0, 128), rand(0, 256), rand(6, 26), rand(3, 12), rand(0.4, 1)] as const);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    const u = Math.abs(x - 64) / 64;
    const v = y / 256;
    const side = Math.max(0, 1 - u ** 2.4);
    const fade = Math.sin(Math.min(1, v * 5) * Math.PI * 0.5) * (1 - v) ** 1.3;
    let wet = 0.24;
    for (const [sx, sy, rx, ry, k] of seeds) {
      const d = ((x - sx) / rx) ** 2 + ((y - sy) / ry) ** 2;
      if (d < 1) wet = Math.max(wet, k * (1 - d * d));
    }
    const i = (y * 128 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
    img.data[i + 3] = 255 * side * fade * wet;
  }
  g.putImageData(img, 0, 0);
  return new CanvasTexture(c);
}

export class Mood {
  private readonly streaks: Mesh[] = [];
  private readonly cones: Mesh[] = [];
  private readonly moths: InstancedMesh;
  private readonly bulbs: InstancedMesh;
  private readonly wires: Mesh[] = [];
  private readonly spots: Array<{ x: number; y: number; z: number; color: Color; phase: number }> = [];
  private readonly motes: Points;
  private readonly tellies: Array<{ mesh: Mesh; at: number }> = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly c = new Color();
  private time = 0;
  private rich = true;
  private puffs = 0;

  /** Light does not lie on thin air, and where the air starts depends on the street. */
  private readonly size = { value: new Vector2(18, 13) };
  private big = false;
  private away = false;
  /** The lamps this street has. */
  private lit: ReadonlySet<string> = lampsOf(MAPS.corner);

  constructor(
    scene: Scene,
    private readonly fx: Fx,
  ) {
    const damp = streak();
    const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const [x, y, wide, long, color, k] of WET) {
      const m = new Mesh(flat, new MeshBasicMaterial({ map: damp, color, transparent: true, opacity: k, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      (m.material as MeshBasicMaterial).onBeforeCompile = (s) => {
        s.uniforms.uSize = this.size;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;\nuniform vec2 uSize;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vSpot.x < 0.0 || vSpot.y < 0.0 || vSpot.x > uSize.x || vSpot.y > uSize.y) discard;');
      };
      const d = (long / 2) * Math.SQRT1_2;
      m.position.set(x + d, 0.014, y + d);
      m.rotation.y = Math.PI / 4;
      m.scale.set(wide, 1, long);
      m.renderOrder = 1;
      m.userData.k = k;
      this.streaks.push(m);
      scene.add(m);
    }

    // The light under a lamp, with something to shine on.
    const cone = new CylinderGeometry(0.16, 1.35, 2.35, 28, 1, true).translate(0, -1.175, 0);
    for (const l of LAMPS) {
      const m = new Mesh(cone, new ShaderMaterial({
        transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
        uniforms: { uColor: { value: new Color('#ffbd6e') }, uK: { value: 0.16 } },
        vertexShader: 'varying float vY; varying float vEdge; void main() { vY = uv.y; vec3 n = normalize(normalMatrix * normal); vEdge = abs(n.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uColor; uniform float uK; varying float vY; varying float vEdge; void main() { gl_FragColor = vec4(uColor, uK * vY * vY * smoothstep(0.0, 0.8, vEdge)); }',
      }));
      m.position.set(l.x, (l.z ?? 0) + 2.5, l.y);
      m.userData.key = `${l.x.toFixed(1)},${l.y.toFixed(1)}`;
      m.renderOrder = 6;
      this.cones.push(m);
      scene.add(m);
    }
    this.moths = new InstancedMesh(new SphereGeometry(0.024, 5, 4), new MeshBasicMaterial({ color: '#fff2cf', fog: false }), this.cones.length * 5);
    this.moths.instanceMatrix.setUsage(DynamicDrawUsage);
    this.moths.frustumCulled = false;
    scene.add(this.moths);

    // Somebody at The Roost is expecting a party.
    const strands: Array<[Vector3, Vector3, number]> = [
      [new Vector3(0.12, 3.1, 4.6), new Vector3(5.1, 2.95, 0.12), 0.75],
      [new Vector3(9.1, 2.75, 0.12), new Vector3(13.5, 3.5, 0.12), 0.5],
    ];
    const colors = ['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#ffb35c'];
    for (const [a, b, sag] of strands) {
      const mid = a.clone().lerp(b, 0.5).setY((a.y + b.y) / 2 - sag);
      const path = new CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).setY(a.y * 0.42 + mid.y * 0.58), mid, b.clone().lerp(mid, 0.5).setY(b.y * 0.42 + mid.y * 0.58), b]);
      const wire = new Mesh(new TubeGeometry(path, 40, 0.012, 4), new MeshBasicMaterial({ color: '#0f1230' }));
      this.wires.push(wire);
      scene.add(wire);
      const n = Math.round(a.distanceTo(b) / 0.42);
      for (let i = 1; i < n; i++) {
        const p = path.getPoint(i / n);
        this.spots.push({ x: p.x, y: p.z, z: p.y - 0.07, color: new Color(colors[i % colors.length]!), phase: rand(0, 6) });
      }
    }
    this.bulbs = new InstancedMesh(new SphereGeometry(0.075, 8, 6), new MeshBasicMaterial({ fog: false }), this.spots.length);
    this.spots.forEach((p, i) => {
      this.bulbs.setMatrixAt(i, this.m.makeTranslation(p.x, p.z, p.y));
      this.bulbs.setColorAt(i, p.color);
    });
    scene.add(this.bulbs);

    // Late television, two floors of it.
    for (const [x, y, w, h, wall] of [[10.1, 2.55, 0.46, 0.6, 'y'], [13.01, 1.55, 0.46, 0.6, 'y'], [2.31, 2.5, 0.42, 0.64, 'x']] as const) {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: '#7fb4ff', transparent: true, blending: AdditiveBlending, depthWrite: false }));
      if (wall === 'y') m.position.set(x, y + h / 2, 0.055);
      else {
        m.position.set(0.055, y + h / 2, 4.85 - x);
        m.rotation.y = Math.PI / 2;
      }
      this.tellies.push({ mesh: m, at: rand(0, 9) });
      scene.add(m);
    }

    const n = 90;
    const at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) at.set([rand(-1, 19), rand(0.3, 4), rand(-1, 14)], i * 3);
    const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3));
    this.motes = new Points(g, new PointsMaterial({ map: smudge(0, 1.4), color: '#cfc4ff', size: 4, sizeAttenuation: false, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }));
    this.motes.frustumCulled = false;
    scene.add(this.motes);
  }

  setQuality(q: Quality): void {
    this.rich = q !== 'low';
    for (const o of [this.moths, this.motes]) o.visible = this.rich;
    this.sort();
  }
  setMap(map: StreetMap): void {
    this.big = !!map.strip;
    this.away = !!map.away;
    for (const o of [...this.wires, this.bulbs, ...this.tellies.map((q) => q.mesh)]) o.visible = !map.away;
    this.lit = lampsOf(map);
    this.size.value.set(map.w, map.d);
    this.motes.scale.set(map.w / 18, 1, map.d / 13);
    this.sort();
  }
  private sort(): void {
    this.streaks.forEach((s, i) => (s.visible = this.rich && !this.away && (this.big || i < CORNER_WET)));
    for (const c of this.cones) c.visible = this.rich && this.here(c);
  }
  private here(c: Mesh): boolean {
    return this.lit.has(c.userData.key as string);
  }

  /** `dark` names the lamps that have been put out. */
  update(dt: number, dark: ReadonlySet<string>, calm: boolean, power: (x: number, y: number) => number = () => 1): void {
    this.time += dt;
    const { time: t } = this;
    if (this.rich) {
      for (const [i, s] of this.streaks.entries()) (s.material as MeshBasicMaterial).opacity = (s.userData.k as number) * (0.93 + (calm ? 0 : 0.07 * Math.sin(t * 2.1 + i * 2)));
      let n = 0;
      for (const c of this.cones) {
        const on = power(c.position.x, c.position.z);
        c.visible = on > 0.15 && this.here(c) && !dark.has(c.userData.key as string);
        (c.material as ShaderMaterial).uniforms.uK!.value = 0.16 * on;
        for (let i = 0; i < 5; i++) {
          // Round and round, never quite arriving.
          const a = t * (1.6 + i * 0.5) * (i % 2 ? 1 : -1) + i * 2.2 + c.position.x;
          const r = 0.24 + 0.16 * Math.sin(t * 2.7 + i * 3);
          this.v.set(c.position.x + Math.cos(a) * r, 2.52 + 0.18 * Math.sin(t * 3.4 + i * 1.7), c.position.z + Math.sin(a) * r);
          this.moths.setMatrixAt(n++, this.m.compose(this.v, this.q, this.s.setScalar(c.visible && !calm ? 1 : 0.001)));
        }
      }
      this.moths.instanceMatrix.needsUpdate = true;
      this.motes.position.set(Math.sin(t * 0.11) * 0.7, Math.sin(t * 0.17) * 0.3, Math.cos(t * 0.13) * 0.7);
      // Steam: the manhole, the pizza oven, and whatever the hotel is cooking.
      if (!calm && (this.puffs -= dt) < 0) {
        this.puffs = 0.13;
        const [x, y, z, k] = ([[7.45, 7.0, 0.05, 0.75], [8.4, -2.4, 4.05, 1], [7.45, 7.0, 0.05, 0.75], [15.2, -1.9, 3.3, 0.8]] as const)[Math.floor(rand(0, 4))]!;
        this.fx.steam(x, y, z, k);
        // The fountain has never once been switched off.
        if (this.big) this.fx.drops(7.2, 16.7, 2.15, 3, 1.5, '#bfe4ff');
      }
    }
    this.spots.forEach((p, i) => this.bulbs.setColorAt(i, this.c.copy(p.color).multiplyScalar(calm ? 1.5 : 1.25 + 0.6 * Math.sin(t * 1.7 + p.phase))));
    if (this.bulbs.instanceColor) this.bulbs.instanceColor.needsUpdate = true;
    for (const v of this.tellies) {
      if ((v.at -= dt) < 0) v.at = rand(0.08, calm ? 9 : 1.3);
      else continue;
      (v.mesh.material as MeshBasicMaterial).opacity = rand(0.15, 0.75);
      (v.mesh.material as MeshBasicMaterial).color.setHSL(rand(0.55, 0.68), 0.8, rand(0.5, 0.75));
    }
  }
}

/** The last thing that happens to every pixel: deeper corners, cooler shadows, warmer lights. */
export const GRADE = {
  name: 'Grade',
  uniforms: { tDiffuse: { value: null }, uFlash: { value: 0 }, uFocus: { value: 0 }, uTint: { value: new Color('#fff2d6') }, uWave: { value: Array.from({ length: WAVES }, () => new Vector4()) }, uHaze: { value: new Vector4() }, uHeat: { value: new Vector2() }, uWide: { value: 1.78 }, uTime: { value: 0 }, uWarm: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uFlash, uFocus, uWide, uTime, uWarm;
uniform vec3 uTint;
uniform vec4 uWave[${WAVES}];
uniform vec4 uHaze;
uniform vec2 uHeat;
varying vec2 vUv;
void main() {
  vec2 at = vUv;
  float edge = 0.0;
  // A wall of air: whatever is behind the front of it is somewhere else for a moment.
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = uWave[i];
    if (w.w == 0.0) continue;
    vec2 off = (vUv - w.xy) * vec2(uWide, 1.0);
    float r = length(off);
    float wide = 0.035 + w.z * 0.22;
    float front = exp(-pow((r - w.z) / wide, 2.0));
    vec2 out2 = off / max(r, 0.001) / vec2(uWide, 1.0);
    at -= out2 * front * w.w * 0.045;
    edge += front * abs(w.w);
  }
  if (uHeat.x > 0.0) {
    vec2 s = vec2(uWide, 1.0);
    vec2 pa = (vUv - uHaze.xy) * s, ba = (uHaze.zw - uHaze.xy) * s;
    float t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    float k = smoothstep(uHeat.y, 0.0, length(pa - ba * t)) * uHeat.x;
    at += vec2(sin(vUv.y * 90.0 + uTime * 21.0) + sin(vUv.y * 41.0 - uTime * 13.0), sin(vUv.x * 70.0 - uTime * 17.0)) * k * 0.0022;
  }
  vec2 d = at - 0.5;
  // A blow pulls the colours apart at the edges, for a frame or two.
  vec2 off = d * (dot(d, d) * uFocus * 0.05 + min(edge, 1.0) * 0.006);
  vec3 c = vec3(texture2D(tDiffuse, at - off).r, texture2D(tDiffuse, at).g, texture2D(tDiffuse, at + off).b);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.12);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.14);
  c += mix(vec3(0.006, -0.004, 0.030), vec3(0.03, 0.016, -0.02), smoothstep(0.12, 0.85, l));
  c *= 1.0 - dot(d, d) * 0.4;
  if (uWarm > 0.0) {
    // What is warm is white, and everything else is a cold grey street. The glass is not very good, and neither is the line.
    float grit = fract(sin(dot(floor(vUv * vec2(640.0 * uWide, 640.0)) + floor(uTime * 24.0) * 7.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float cold = pow(clamp(l, 0.0, 1.0), 0.85) * 0.5 + 0.05;
    float hot = smoothstep(0.74, 0.97, l);
    float rows = 0.965 + 0.035 * sin(vUv.y * 900.0);
    float k = (cold + hot * 0.62 + grit * 0.055) * rows * (1.0 - dot(d, d) * 0.9);
    c = mix(c, vec3(0.93, 0.98, 1.0) * k, uWarm);
  }
  gl_FragColor = vec4(mix(c, uTint, uFlash), 1.0);
}`,
};
