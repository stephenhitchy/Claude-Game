import { AdditiveBlending, type BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, type Scene, Vector3 } from 'three';
import { JET, pressure, tipUp } from '../../shared/sim/chaos/washer.ts';
import type { RopeView, WorldView } from '../net/game.ts';
import type { Signals } from '../signals.ts';
import type { Fx } from './fx.ts';
import type { ToyMaterial } from './toy.ts';

const { sin, cos, max, min, hypot, random, PI } = Math;
/** One each. */
const MOST = 8;
const LINKS = 12;
const UP = new Vector3(0, 1, 0);
const SLACK = new Color('#fff1dc');
const TIGHT = new Color('#ff5a3c');
/** The cup is this far up the model, and this much bigger than life. */
const CUP = 0.92;
const BIG = 1.4;
/** Wide, and not long: with two of them on a short rope there has to be some rope. */
const SHORT = 0.72;
/** Seconds a cup spends going flat against something and coming back, and a jet spends in the air. */
const SQUASH = 0.34;
const SPURT = 0.24;

/**
 * Two plungers and what is between them. The rope hangs when it is slack, straightens as it is pulled, goes red and
 * hums when it is about to be somebody's problem. All of it is drawn from where the two ends are.
 */
export class Ropes {
  private readonly links: InstancedMesh;
  private readonly cups: Mesh[] = [];
  private readonly jets: Array<{ mesh: Mesh; t: number }> = [];
  private readonly guide: Mesh;
  private readonly bead: Mesh;
  private readonly since = new Map<string, number>();
  private time = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly d = new Vector3();
  private readonly s = new Vector3();
  private readonly tint = new Color();

  constructor(scene: Scene, private readonly signals: Signals, private readonly fx: Fx, cup: BufferGeometry, toy: ToyMaterial) {
    this.links = new InstancedMesh(new CylinderGeometry(0.045, 0.045, 1, 6).translate(0, 0.5, 0), new MeshBasicMaterial(), MOST * LINKS);
    this.links.instanceMatrix.setUsage(DynamicDrawUsage);
    this.links.frustumCulled = false;
    this.links.count = 0;
    scene.add(this.links);
    for (let i = 0; i < MOST * 2; i++) {
      const c = new Mesh(cup, toy);
      c.visible = false;
      c.castShadow = true;
      this.cups.push(c);
      scene.add(c);
    }
    const beam = new CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0);
    for (let i = 0; i < 4; i++) {
      const mesh = new Mesh(beam, new MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0, depthWrite: false, fog: false }));
      mesh.visible = false;
      this.jets.push({ mesh, t: SPURT });
      scene.add(mesh);
    }
    this.guide = new Mesh(beam, new MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.4, depthWrite: false, fog: false, blending: AdditiveBlending }));
    this.bead = new Mesh(new CylinderGeometry(0.16, 0.16, 0.03, 16), this.guide.material);
    this.guide.visible = this.bead.visible = false;
    scene.add(this.guide, this.bead);
  }

  clear(): void {
    this.links.count = 0;
    for (const c of this.cups) c.visible = false;
    for (const j of this.jets) [j.t, j.mesh.visible] = [SPURT, false];
    this.guide.visible = this.bead.visible = false;
    this.since.clear();
  }

  update(dt: number, world: WorldView, me: number | null, calm: boolean): void {
    this.time += dt;
    const ropes = (world.ropes ?? []).slice(0, MOST);
    let n = 0;
    ropes.forEach((r, i) => (n = this.draw(r, i, n, dt, calm)));
    this.links.count = n;
    this.links.instanceMatrix.needsUpdate = true;
    if (this.links.instanceColor) this.links.instanceColor.needsUpdate = true;
    for (let i = ropes.length * 2; i < this.cups.length; i++) this.cups[i]!.visible = false;
    for (const key of this.since.keys()) if (!ropes.some((r) => key.startsWith(`${r.id}:`))) this.since.delete(key);
    this.water(dt, calm);
    this.aim(world, me);
  }

  private draw(r: RopeView, i: number, n: number, dt: number, calm: boolean): number {
    this.a.set(r.a.x, r.a.z, r.a.y);
    this.b.set(r.b.x, r.b.z, r.b.y);
    const long = this.a.distanceTo(this.b);
    const slack = max(0, r.rest - long);
    // It hangs by what is left over, and hums sideways when there is nothing left at all.
    const sag = min(1.1, slack * 0.42) * (r.state === 2 ? 1 : 0.3);
    const hum = calm || r.taut < 0.55 ? 0 : (r.taut - 0.45) * 0.09;
    this.tint.copy(SLACK).lerp(TIGHT, r.taut ** 2);
    const at = (k: number, out: Vector3) => {
      out.lerpVectors(this.a, this.b, k);
      out.y = max(0.05, out.y - sag * 4 * k * (1 - k));
      if (hum) {
        const w = sin(k * PI) * sin(this.time * 71 + k * 19) * hum;
        out.x += w;
        out.z -= w;
      }
      return out;
    };
    const [p, q] = [new Vector3(), new Vector3()];
    if (long > 0.12) for (let j = 0; j < LINKS; j++) {
      at(j / LINKS, p);
      at((j + 1) / LINKS, q);
      this.d.subVectors(q, p);
      const len = this.d.length();
      if (len < 1e-4) continue;
      this.q.setFromUnitVectors(UP, this.d.divideScalar(len));
      // Thinner the farther it is pulled.
      const thick = 1.25 - 0.5 * r.taut;
      this.links.setMatrixAt(n, this.m.compose(p, this.q, this.s.set(thick, len * 1.04, thick)));
      this.links.setColorAt(n, this.tint);
      n++;
    }
    this.cup(this.cups[i * 2]!, `${r.id}:a`, at(0, p), at(0.12, q), r.state >= 1, dt);
    this.cup(this.cups[i * 2 + 1]!, `${r.id}:b`, at(1, p), at(0.88, q), r.state >= 2, dt);
    return n;
  }
  /** Rubber end on whatever it is, handle back along the rope. */
  private cup(c: Mesh, key: string, at: Vector3, back: Vector3, stuck: boolean, dt: number): void {
    c.visible = true;
    this.d.subVectors(at, back);
    if (this.d.lengthSq() < 1e-6) this.d.set(0, -1, 0);
    c.quaternion.setFromUnitVectors(UP, this.d.normalize());
    const t = stuck ? (this.since.get(key) ?? 0) + dt : 0;
    if (stuck) this.since.set(key, t);
    // Flat, and then not, and then a bit flat again.
    const k = stuck && t < SQUASH ? Math.exp(-t * 9) * cos(t * 44) : 0;
    c.scale.set(BIG * (1 + 0.55 * k), SHORT * (1 - 0.5 * k), BIG * (1 + 0.55 * k));
    c.position.copy(at).addScaledVector(this.d, 0.12 - CUP * c.scale.y);
  }

  /** What came out. */
  private water(dt: number, calm: boolean): void {
    for (const j of this.signals.jets.splice(0)) {
      const slot = this.jets.reduce((a, b) => (b.t > a.t ? b : a));
      slot.t = 0;
      this.a.set(j.x, j.z, j.y);
      this.b.set(j.tx, j.tz, j.ty);
      this.lay(slot.mesh, this.a, this.b, 0.07 + 0.07 * j.n);
      const d = this.a.distanceTo(this.b);
      const many = calm ? 0.35 : 1;
      for (let k = 0; k < d * 2.2 * many; k++) {
        const u = random();
        this.fx.drops(j.x + (j.tx - j.x) * u, j.y + (j.ty - j.y) * u, j.z + (j.tz - j.z) * u, 1, 1.4, '#c9f1ff');
      }
      this.fx.drops(j.tx, j.ty, max(0.1, j.tz), Math.round((5 + 12 * j.n) * many), 3 + 3 * j.n);
      this.fx.ring(j.tx, j.ty, 0.5 + 0.7 * j.n, '#bfeaff', 0.32);
    }
    for (const j of this.jets) {
      j.t += dt;
      const left = 1 - j.t / SPURT;
      j.mesh.visible = left > 0;
      (j.mesh.material as MeshBasicMaterial).opacity = max(0, left) * 0.95;
    }
  }
  private lay(mesh: Mesh, from: Vector3, to: Vector3, thick: number): void {
    this.d.subVectors(to, from);
    const len = max(0.01, this.d.length());
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(UP, this.d.divideScalar(len));
    mesh.scale.set(thick, len, thick);
  }
  /** A line for whoever is holding the handle, and nobody else. */
  private aim(world: WorldView, me: number | null): void {
    const held = me === null ? undefined : this.signals.pumps.get(me);
    const o = held === undefined ? undefined : world.owls.find((q) => q.slot === me && q.dead <= 0);
    this.guide.visible = this.bead.visible = !!o;
    if (!o) return;
    const k = pressure(held!);
    const [dx, dy] = [cos(o.aim), sin(o.aim)];
    const z = o.z + 0.62;
    const up = tipUp({ x: o.x, y: o.y, z, aim: o.aim }, world.owls.filter((q) => q !== o && q.dead <= 0));
    let d = 0.6;
    for (; d < JET.range; d += 0.3) {
      const [x, y, h] = [o.x + dx * d, o.y + dy * d, z + up * d];
      if (world.owls.some((q) => q !== o && q.dead <= 0 && hypot(q.x - x, q.y - y) < 0.5 && h > q.z - 0.2 && h < q.z + 1.3)) break;
      if (d > 0.9 && world.wallAt?.(x, y, h - 0.62)) break;
      if (world.floorAt && h < world.floorAt(x, y, h)) break;
    }
    this.a.set(o.x + dx * 0.55, z, o.y + dy * 0.55);
    this.b.set(o.x + dx * d, z + up * d, o.y + dy * d);
    this.lay(this.guide, this.a, this.b, 0.02 + 0.022 * k);
    this.bead.position.copy(this.b);
    const mat = this.guide.material as MeshBasicMaterial;
    mat.opacity = held! < JET.least ? 0.15 : 0.35 + 0.5 * k + (k >= 1 ? 0.15 * sin(this.time * 40) : 0);
    mat.color.set(k >= 1 ? '#ffffff' : '#9fe6ff');
  }
}
