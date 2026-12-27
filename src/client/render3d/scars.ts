import { CanvasTexture, Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, type Scene, ShaderMaterial, Vector3 } from 'three';

/**
 * What a fight leaves on the ground: burns, cracks, chips and long furrows. They stay until the round is over, so that by
 * the end the street remembers all of it. One thing to draw however many there are, and when there is no room left the
 * oldest goes. Some of them are still hot.
 */
export type Scar = 'burn' | 'crack' | 'chip' | 'furrow';
const CELL: Record<Scar, number> = { burn: 0, crack: 1, chip: 2, furrow: 3 };
export const SCARS = 190;
const UP = new Vector3(0, 1, 0);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Four pictures on one sheet. */
function sheet(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const cell = (i: number, fn: () => void) => {
    g.save();
    g.beginPath();
    g.rect((i % 2) * 256, Math.floor(i / 2) * 256, 256, 256);
    g.clip();
    g.translate((i % 2) * 256 + 128, Math.floor(i / 2) * 256 + 128);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = '#fff';
    fn();
    g.restore();
  };
  const blot = (x: number, y: number, r: number, k: number, squash = 1) => {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
    q.addColorStop(0, `rgba(255,255,255,${k})`);
    q.addColorStop(0.55, `rgba(255,255,255,${k * 0.62})`);
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.save();
    g.translate(x, y);
    g.scale(1, squash);
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.restore();
  };
  const branch = (x: number, y: number, a: number, len: number, w: number) => {
    for (let d = 0; d < len; d += 8) {
      a += rand(-0.5, 0.5);
      const [nx, ny] = [x + Math.cos(a) * 8, y + Math.sin(a) * 8];
      if (Math.hypot(nx, ny) > 120) return;
      g.lineWidth = Math.max(0.8, w * (1 - d / len));
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      [x, y] = [nx, ny];
      if (w > 1.8 && Math.random() < 0.24) branch(x, y, a + (Math.random() < 0.5 ? 0.85 : -0.85), len * 0.42, w * 0.55);
    }
  };
  // Darkest in the middle, and thrown outward at the edge.
  cell(0, () => {
    blot(0, 0, 100, 0.95);
    for (let i = 0; i < 46; i++) {
      const a = rand(0, 6.28);
      const r = rand(46, 100);
      blot(Math.cos(a) * r, Math.sin(a) * r, rand(5, 24), rand(0.2, 0.55));
    }
    for (let i = 0; i < 26; i++) {
      const a = rand(0, 6.28);
      g.globalAlpha = rand(0.12, 0.4);
      g.lineWidth = rand(2, 8);
      g.beginPath();
      g.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
      g.lineTo(Math.cos(a) * rand(92, 122), Math.sin(a) * rand(92, 122));
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  cell(1, () => {
    blot(0, 0, 40, 0.8);
    for (let i = 0; i < 10; i++) branch(Math.cos(i * 0.628) * 12, Math.sin(i * 0.628) * 12, i * 0.628 + rand(-0.25, 0.25), rand(62, 116), rand(3.4, 6.4));
    // Rings of it, where whole slabs have dropped.
    g.globalAlpha = 0.5;
    for (const r of [44, 78]) for (let i = 0; i < 7; i++) {
      const a = rand(0, 6.28);
      g.lineWidth = rand(1.2, 2.6);
      g.beginPath();
      g.arc(0, 0, r + rand(-6, 6), a, a + rand(0.25, 0.7));
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  cell(2, () => {
    blot(0, 0, 44, 1);
    blot(0, 0, 92, 0.28);
    for (let i = 0; i < 6; i++) branch(0, 0, i * 1.05 + rand(-0.3, 0.3), rand(40, 86), 3.2);
  });
  // Along its own length: burnt down the middle and torn at both edges.
  cell(3, () => {
    for (let x = -124; x < 124; x += 5) blot(x, rand(-5, 5), rand(18, 30), 0.34, 1);
    for (let i = 0; i < 60; i++) blot(rand(-122, 122), rand(-44, 44), rand(4, 13), rand(0.12, 0.4));
    g.globalAlpha = 0.9;
    for (let i = 0; i < 3; i++) {
      let y = rand(-10, 10);
      g.lineWidth = rand(1.6, 3.6);
      g.beginPath();
      g.moveTo(-126, y);
      for (let x = -118; x <= 126; x += 9) g.lineTo(x, (y = Math.max(-16, Math.min(16, y + rand(-6, 6)))));
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  return new CanvasTexture(c);
}

interface One {
  t: number;
  hot: number;
  cool: number;
  dark: number;
  /** What it settles down to, once it is old news. */
  keep: number;
  x: number;
  y: number;
  r: number;
  kind: Scar;
}
export class Scars {
  private readonly mesh: InstancedMesh;
  private readonly look: InstancedBufferAttribute;
  private readonly heat: InstancedBufferAttribute;
  private readonly all: Array<One | null> = Array.from({ length: SCARS }, () => null);
  private at = 0;
  private stirring = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly c = new Color();

  constructor(scene: Scene) {
    const geo = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.look = new InstancedBufferAttribute(new Float32Array(SCARS * 2), 2).setUsage(DynamicDrawUsage);
    this.heat = new InstancedBufferAttribute(new Float32Array(SCARS * 3), 3).setUsage(DynamicDrawUsage);
    geo.setAttribute('aLook', this.look);
    geo.setAttribute('aHeat', this.heat);
    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5,
      // Dark and glowing in one go: what it hides, and then what it gives off.
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: { uMap: { value: sheet() } },
      vertexShader: `attribute vec2 aLook; attribute vec3 aHeat; varying vec2 vUv; varying vec2 vLook; varying vec3 vHeat;
void main() { vUv = uv; vLook = aLook; vHeat = aHeat; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec2 vLook; varying vec3 vHeat;
void main() {
  if (vLook.y < 0.004) discard;
  vec2 cell = vec2(mod(vLook.x, 2.0), 1.0 - floor(vLook.x / 2.0));
  float a = texture2D(uMap, (cell + clamp(vUv, 0.01, 0.99)) * 0.5).a;
  float k = a * vLook.y;
  // Only the deepest of it stays hot.
  gl_FragColor = vec4(vec3(0.012, 0.008, 0.026) * k + vHeat * smoothstep(0.42, 0.95, a), k);
}`,
    });
    this.mesh = new InstancedMesh(geo, mat, SCARS);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }
  /** `long` stretches it, `turn` points it. `hot` is a colour, if it is still glowing, for `cool` seconds. */
  add(kind: Scar, x: number, y: number, z: number, r: number, o: { dark?: number; keep?: number; long?: number; turn?: number; hot?: string; cool?: number; heat?: number } = {}): void {
    const dark = o.dark ?? 0.8;
    // Burning the same spot twice does not make it blacker than black.
    let i = kind === 'furrow' ? -1 : this.all.findIndex((q) => q?.kind === kind && Math.hypot(q.x - x, q.y - y) < Math.min(q.r, r) * 0.6);
    if (i < 0) i = this.at++ % SCARS;
    else if (this.all[i]!.r > r) r = this.all[i]!.r;
    this.all[i] = { t: 0, hot: o.hot ? 1 : 0, cool: o.cool ?? 1.6, dark, keep: o.keep ?? 0.62, x, y, r, kind };
    const turn = o.turn ?? rand(0, 6.28);
    this.m.compose(this.p.set(x, z + 0.012 + (i % 17) * 0.0007, y), this.q.setFromAxisAngle(UP, -turn), this.s.set(r * (o.long ?? rand(0.92, 1.12)), 1, r * rand(0.88, 1.08)));
    this.mesh.setMatrixAt(i, this.m);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.look.setXY(i, CELL[kind], dark);
    this.c.set(o.hot ?? '#000000').multiplyScalar(o.hot ? (o.heat ?? 1) * 2.4 : 0);
    this.heat.setXYZ(i, this.c.r, this.c.g, this.c.b);
    this.look.needsUpdate = this.heat.needsUpdate = true;
    this.mesh.count = Math.max(this.mesh.count, i + 1);
    this.stirring = 12;
  }
  step(dt: number): void {
    // Once they have all cooled down there is nothing to do.
    if ((this.stirring -= dt) < 0) return;
    for (let i = 0; i < this.mesh.count; i++) {
      const q = this.all[i];
      if (!q) continue;
      q.t += dt;
      this.look.setY(i, q.dark * Math.max(q.keep, 1 - Math.max(0, q.t - 2) * 0.09));
      if (q.hot <= 0) continue;
      const now = Math.max(0, 1 - q.t / q.cool) ** 1.6;
      const k = now / q.hot;
      this.heat.setXYZ(i, this.heat.getX(i) * k, this.heat.getY(i) * k, this.heat.getZ(i) * k);
      q.hot = now;
      if (now < 0.004) {
        q.hot = 0;
        this.heat.setXYZ(i, 0, 0, 0);
      }
    }
    this.look.needsUpdate = this.heat.needsUpdate = true;
  }
  get count(): number {
    return this.all.filter(Boolean).length;
  }
  clear(): void {
    this.all.fill(null);
    this.mesh.count = 0;
    this.at = 0;
    this.stirring = 0;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.mesh.dispose();
  }
}
