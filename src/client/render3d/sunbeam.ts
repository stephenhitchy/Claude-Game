import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, type Group, Mesh, MeshBasicMaterial, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { WorldView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import { part, smooth } from './spring.ts';
import type { Warp } from './warp.ts';

const { cos, sin, min, max, hypot, atan2 } = Math;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
type Bolt = (a: Vector3, b: Vector3, wide: number, color: string, life: number, k?: number) => void;

/** A shaft of light with something going on inside it. `uCore` is the white part, and the rest is what it is doing to the air. */
const shaft = (core: boolean): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 1 }, uLong: { value: 10 }, uBreak: { value: 0 }, uA: { value: new Color(core ? '#fffdf2' : '#ff8a1e') }, uB: { value: new Color(core ? '#ffe9a8' : '#ffd35a') } },
    vertexShader: `varying float vFace; varying vec2 vAt;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * vec3(position.x, 0.0, position.z));
  vFace = abs(dot(n, normalize(-p.xyz)));
  vAt = vec2(atan(position.z, position.x), uv.y);
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `uniform float uT, uK, uLong, uBreak; uniform vec3 uA, uB; varying float vFace; varying vec2 vAt;
float hash(float n) { return fract(sin(n) * 43758.5453); }
float wave(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  float along = vAt.y * uLong;
  // Ropes of it, wound round and tearing past.
  float rope = wave(along * 1.7 - uT * 34.0 + sin(vAt.x + along * 0.9 - uT * 9.0) * 1.5) * 0.6 + wave(along * 5.0 - uT * 61.0 + vAt.x * 1.3) * 0.4;
  float body = pow(max(vFace, 0.0), ${core ? '0.8' : '1.7'});
  float k = body * (${core ? '0.85 + 0.15 * rope' : '0.25 + 0.95 * rope * rope'});
  // Going out in pieces, as anything does.
  k *= smoothstep(uBreak - 0.12, uBreak + 0.12, wave(along * 1.3 + 7.0) * 0.8 + 0.2);
  k *= smoothstep(0.0, 0.01, vAt.y);
  gl_FragColor = vec4(mix(uA, uB, rope) * k * uK, k);
}`,
  });
interface Ray {
  core: Mesh;
  sheath: Mesh;
  hoops: Mesh[];
  a: Vector3;
  b: Vector3;
  t: number;
  long: number;
  due: number;
}
interface Charge {
  orb: Mesh;
  halo: Mesh;
  k: number;
  pull: number;
  seen: boolean;
}
const LASTS = 1.5;

/** The Sunlance: a second and a half of something getting ready, one frame of daylight, and a street that will remember it. */
export class Sunbeam {
  private readonly rays: Ray[] = [];
  private readonly charges = new Map<number, Charge>();
  /** Muzzles that are still too hot to touch. */
  private readonly cooling = new Map<number, number>();
  private next = 0;
  private time = 0;
  private readonly v = new Vector3();
  private readonly q = new Quaternion();
  private readonly ball = new SphereGeometry(1, 16, 12);
  constructor(
    private readonly root: Group,
    private readonly fx: Fx,
    private readonly warp: Warp,
    private readonly bolt: Bolt,
  ) {
    const tube = new CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0);
    const hoop = new TorusGeometry(1, 0.045, 6, 34);
    for (let i = 0; i < 2; i++) {
      const [core, sheath] = [new Mesh(tube, shaft(true)), new Mesh(tube, shaft(false))];
      const hoops = Array.from({ length: 5 }, () => new Mesh(hoop, new MeshBasicMaterial({ color: '#ffd98a', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false })));
      for (const m of [core, sheath, ...hoops]) {
        m.visible = false;
        m.frustumCulled = false;
        m.renderOrder = 7;
        root.add(m);
      }
      this.rays.push({ core, sheath, hoops, a: new Vector3(), b: new Vector3(), t: 9, long: 1, due: 0 });
    }
  }

  /** It is filling. `at` is the mouth of it, `d` the way it points, and `k` how full. Call every frame. */
  charge(slot: number, at: Vector3, d: Vector3, k: number, dt: number, mine: boolean, calm: boolean): void {
    const { fx } = this;
    let c = this.charges.get(slot);
    if (!c) {
      const glow = (color: string) => new Mesh(this.ball, new MeshBasicMaterial({ color, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
      c = { orb: glow('#fff6dc'), halo: glow('#ff9a2e'), k: 0, pull: 0, seen: true };
      c.orb.renderOrder = c.halo.renderOrder = 7;
      this.root.add(c.orb, c.halo);
      this.charges.set(slot, c);
    }
    c.seen = true;
    c.k = k;
    /** The last moment: everything goes in, nothing comes out. */
    const tense = smooth(part(k, 0.93, 1));
    const [some, more, most] = [smooth(part(k, 0, 0.3)), smooth(part(k, 0.3, 0.7)), smooth(part(k, 0.7, 0.95))];
    const beat = 1 + 0.12 * sin(this.time * (14 + 30 * k)) * (1 - tense);
    const size = (0.025 + 0.05 * some + 0.06 * more + 0.05 * most) * (1 - 0.55 * tense) * beat;
    c.orb.position.copy(at);
    c.halo.position.copy(at);
    c.orb.scale.setScalar(size);
    c.halo.scale.setScalar(size * (2.3 - 0.8 * tense));
    (c.orb.material as MeshBasicMaterial).color.set('#fff6dc').multiplyScalar(1 + 1.6 * most + 3 * tense);
    (c.halo.material as MeshBasicMaterial).opacity = 0.35 + 0.25 * more;
    fx.flares.glow(`lance${slot}`, at.x + d.x * 0.3, at.z + d.z * 0.3, at.y + 0.05, '#ffae4a', (0.1 + 0.34 * more + 0.6 * most) * (1 - 0.6 * tense) * beat, 3.5 + 7 * k);
    if (calm) return;
    // In from all round, and the fuller it is the further round it spirals first.
    const rate = (16 + 60 * more + 110 * most) * (1 - tense);
    for (let n = dt * rate; n > 0; n--) {
      if (n < 1 && Math.random() > n) break;
      const r = rand(0.35, 0.6) + 0.55 * k * Math.random();
      const a = rand(0, 6.28);
      const life = rand(0.2, 0.36);
      // Across the barrel, and a little ahead of it.
      const [sx, sz] = [-d.z, d.x];
      const [cx, cy] = [cos(a) * r, sin(a) * r];
      const fwd = rand(-0.1, 0.55);
      const spin = (2.2 + 3.4 * k) * r;
      const [tx, ty] = [-sin(a) * spin, cos(a) * spin];
      fx.emit('spark', at.x + sx * cx + d.x * fwd, at.z + sz * cx + d.z * fwd, at.y + cy, { vx: (-sx * cx - d.x * fwd) / life + sx * tx * 0.5, vy: (-sz * cx - d.z * fwd) / life + sz * tx * 0.5, vz: -cy / life + ty * 0.5, g: 0, drag: 0, life, size: rand(0.022, 0.05) * (1 + 0.5 * most), grow: -0.7, color: '#fff0c0', to: '#ffa02e' });
    }
    // It starts to leak.
    if (Math.random() < dt * (more * 9 + most * 22) * (1 - tense)) {
      const back = rand(0.1, 0.95);
      const s = Math.random() < 0.5 ? 1 : -1;
      const p = new Vector3(at.x - d.x * back, at.y + 0.11 * s, at.z - d.z * back);
      this.bolt(p, new Vector3(p.x + rand(-0.32, 0.32), p.y + s * rand(0.1, 0.4), p.z + rand(-0.32, 0.32)), 0.018 + 0.014 * most, Math.random() < 0.6 ? '#ffc46a' : '#fff2cf', 0.09);
    }
    // Loose dirt goes toward it across the floor, and so does the light.
    if (Math.random() < dt * 26 * most * (1 - tense)) {
      const a = rand(0, 6.28);
      const r = rand(0.9, 1.7);
      fx.emit('puff', at.x + cos(a) * r, at.z + sin(a) * r, fx.low + 0.08, { vx: -cos(a) * r * 2.2, vy: -sin(a) * r * 2.2, vz: rand(0.6, 1.5), g: 0, drag: 0, life: 0.42, size: rand(0.03, 0.07), grow: -0.7, color: '#d8c0a0' });
    }
    if (mine && k > 0.45 && (c.pull -= dt) < 0) {
      c.pull = 0.3 - 0.12 * most;
      this.warp.push(at.x + d.x * 0.2, at.z + d.z * 0.2, at.y, 0.9 + 0.8 * most, -0.35 - 0.7 * most, 0.3);
    }
  }

  /** There it goes. */
  fire(slot: number, a: Vector3, b: Vector3, mine: boolean, calm: boolean, world: WorldView | null): void {
    const { fx } = this;
    this.drop(slot);
    this.cooling.set(slot, 0);
    const r = this.rays[this.next++ % this.rays.length]!;
    r.a.copy(a);
    r.b.copy(b);
    r.long = max(0.5, a.distanceTo(b));
    r.t = r.due = 0;
    const [dx, dy] = [(b.x - a.x) / r.long, (b.z - a.z) / r.long];
    const turn = atan2(dy, dx);
    this.q.setFromUnitVectors(UP, this.v.set(dx, (b.y - a.y) / r.long, dy).normalize());
    for (const m of [r.core, r.sheath]) {
      m.position.copy(a);
      m.quaternion.copy(this.q);
      m.visible = true;
      (m.material as ShaderMaterial).uniforms.uLong!.value = r.long;
    }
    this.q.setFromUnitVectors(AHEAD, this.v);
    r.hoops.forEach((h, i) => {
      h.position.lerpVectors(a, b, min(0.9, ((i + 0.35) * 1.7) / r.long));
      h.quaternion.copy(this.q);
    });
    const g = fx.flares;
    g.flash(a.x + dx * 2.6, a.z + dy * 2.6, a.y + 0.3, '#ffc070', 1.5, 10, 0.4);
    g.flash(a.x + (dx * r.long) / 2, a.z + (dy * r.long) / 2, a.y + 0.5, '#ffb04a', 1.7, 12, 0.42);
    g.flash(b.x - dx * 0.4, b.z - dy * 0.4, b.y + 0.3, '#ffa03a', 2.2, 11, 0.6);
    if (mine) this.warp.push(a.x, a.z, a.y, 4.5, 1.25, 0.5);
    this.warp.push(b.x, b.z, b.y, 3.2, 0.7, 0.45);
    this.warp.burn([a.x + dx * 0.4, a.z + dy * 0.4, a.y], [b.x, b.z, b.y], 1, 1.7);
    // Everything along it is shoved aside, and what it went over is burnt.
    const step = 0.85;
    for (let d = 0.7; d < r.long; d += step) {
      const [x, y] = [a.x + dx * d, a.z + dy * d];
      const floor = world?.floorAt?.(x, y, a.y) ?? fx.low;
      if (Math.floor(d / 2.4) !== Math.floor((d - step) / 2.4)) fx.blasts.push({ x, y, r: 0.75 });
      if (a.y - floor > 1.9 || floor < -0.2) continue;
      fx.low = floor;
      if (Math.floor(d / 1.5) !== Math.floor((d - step) / 1.5)) fx.scars.add('furrow', x, y, floor, 0.92, { turn, long: 1.05, dark: 0.92, keep: 0.72, hot: '#ff7a1a', cool: rand(2.4, 3.6), heat: 1.1 });
      if (calm) continue;
      for (const s of [-1, 1, Math.random() < 0.5 ? 1 : -1]) {
        const v = rand(1.6, 6);
        const j = rand(-0.42, 0.42);
        fx.puffAt(x + dx * j - dy * 0.2 * s, y + dy * j + dx * 0.2 * s, floor + 0.08, -dy * v * s + dx * rand(0, 3), dx * v * s + dy * rand(0, 3), rand(0.1, 1.3), rand(0.05, 0.17), rand(0.25, 0.65));
      }
      for (let i = 0; i < 2; i++) fx.emit('spark', x, y, a.y + rand(-0.1, 0.1), { vx: dx * rand(2, 9) + rand(-1.4, 1.4), vy: dy * rand(2, 9) + rand(-1.4, 1.4), vz: rand(-0.5, 2.6), g: rand(1, 7), drag: 1.4, bounce: 0.3, life: rand(0.35, 1), size: rand(0.03, 0.07), color: '#fff0c0', to: '#ff6a1c' });
    }
    // Where it stopped, if anything stopped it.
    fx.sparks(b.x, b.z, b.y, calm ? 8 : 30, '#ffc46a', 9);
    fx.ring(b.x, b.z, 2.2, '#ffc46a', 0.34, b.y);
    if (!calm) for (let i = 0; i < 9; i++) fx.puffAt(b.x, b.z, b.y, -dx * rand(1, 5) + rand(-3, 3), -dy * rand(1, 5) + rand(-3, 3), rand(0, 2.6), rand(0.2, 0.42), rand(0.6, 1.2), rand(0.7, 1.15));
  }

  /** How hot the end of it still is, 0 to 1. */
  heat(slot: number): number {
    const t = this.cooling.get(slot);
    return t === undefined ? 0 : max(0, 1 - t / 1.6);
  }

  step(dt: number, muzzle: (slot: number) => Vector3 | null, calm: boolean): void {
    this.time += dt;
    for (const [slot, c] of this.charges) {
      if (!c.seen) this.drop(slot);
      c.seen = false;
    }
    for (const [slot, t] of this.cooling) {
      const at = muzzle(slot);
      if (t > 1.6 || !at) {
        this.cooling.delete(slot);
        continue;
      }
      this.cooling.set(slot, t + dt);
      // Steam off it until it is safe to put down.
      const k = 1 - t / 1.6;
      this.fx.flares.glow(`vent${slot}`, at.x, at.z, at.y, '#ff7a2a', 0.45 * k * k, 3);
      if (!calm && Math.random() < dt * 34 * k) this.fx.wisp(at.x + rand(-0.06, 0.06), at.z + rand(-0.06, 0.06), at.y + 0.06, 0.03 + 0.05 * k, 0.45 + 0.4 * k);
    }
    for (const r of this.rays) {
      if (!r.core.visible) continue;
      r.t += dt;
      if (r.t >= LASTS) {
        for (const m of [r.core, r.sheath, ...r.hoops]) m.visible = false;
        continue;
      }
      // Too big for a moment, then only as big as it needs to be, then a hot wire with gaps in it.
      const { t } = r;
      const swell = t < 0.05 ? 0.55 + t * 9 : 1 + 0.35 * max(0, 1 - (t - 0.05) / 0.12);
      const shut = smooth(part(t, 0.12, 0.42));
      const tail = part(t, 0.42, LASTS);
      const core = (0.11 * swell * (1 - shut) + 0.017 * shut) * (1 - 0.6 * tail);
      const wide = (0.4 * swell * (1 - shut) + 0.05 * shut) * (1 - 0.5 * tail);
      r.core.scale.set(core, r.long, core);
      r.sheath.scale.set(wide, r.long, wide);
      for (const [m, k] of [[r.core, 2.6 - 1.5 * shut], [r.sheath, 1.5 - 0.75 * shut]] as const) {
        const u = (m.material as ShaderMaterial).uniforms;
        u.uT!.value = this.time;
        u.uK!.value = k * (1 - tail) ** 1.3 * (0.6 + 0.4 * this.fx.flares.gentle);
        u.uBreak!.value = -0.2 + 1.15 * smooth(tail);
      }
      (r.core.material as ShaderMaterial).uniforms.uB!.value.set('#ffe9a8').lerp(EMBER, shut);
      (r.core.material as ShaderMaterial).uniforms.uA!.value.set('#fffdf2').lerp(EMBER, shut * 0.8);
      r.hoops.forEach((h, i) => {
        const k = (t - i * 0.028) / 0.34;
        h.visible = k > 0 && k < 1;
        if (!h.visible) return;
        const s = 0.2 + (1.15 - i * 0.12) * (1 - (1 - k) ** 3);
        h.scale.set(s, s, 1 + k);
        (h.material as MeshBasicMaterial).opacity = (1 - k) ** 1.6 * 0.85;
      });
      // Embers, for as long as there is any of it left.
      if (!calm && (r.due -= dt) < 0) {
        r.due = 0.03 + 0.06 * tail;
        this.v.lerpVectors(r.a, r.b, Math.random());
        this.fx.emit('spark', this.v.x, this.v.z, this.v.y, { vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), vz: rand(-0.1, 0.9), g: -0.4, drag: 0.8, life: rand(0.5, 1.2), size: rand(0.02, 0.045), color: '#ffce7a', to: '#ff4a14' });
      }
    }
  }
  /** Whoever is nearest to one that has just been fired, for anything that wants to know how loud it was. */
  static near(a: Vector3, b: Vector3, x: number, y: number): number {
    const [dx, dy] = [b.x - a.x, b.z - a.z];
    const t = max(0, min(1, ((x - a.x) * dx + (y - a.z) * dy) / max(0.01, dx * dx + dy * dy)));
    return hypot(x - a.x - dx * t, y - a.z - dy * t);
  }
  private drop(slot: number): void {
    const c = this.charges.get(slot);
    if (!c) return;
    this.root.remove(c.orb, c.halo);
    (c.orb.material as MeshBasicMaterial).dispose();
    (c.halo.material as MeshBasicMaterial).dispose();
    this.charges.delete(slot);
  }
  clear(): void {
    for (const slot of [...this.charges.keys()]) this.drop(slot);
    this.cooling.clear();
    for (const r of this.rays) for (const m of [r.core, r.sheath, ...r.hoops]) m.visible = false;
  }
}
const EMBER = new Color('#ff7a22');
