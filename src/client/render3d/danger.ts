import { AdditiveBlending, type Blending, type BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, RingGeometry, CircleGeometry, NormalBlending, type Scene } from 'three';
import type { Fuse } from './clarity.ts';

const MOST = 6;
const [WARM, HOT] = [new Color('#ff8a1f'), new Color('#ff2b3d')];

/**
 * How far away is far enough. Anything with a lit fuse gets its blast painted
 * on the road, and a second ring closing in on it: when it
 * gets there, you should not be.
 */
export class Danger {
  private readonly floor: InstancedMesh;
  private readonly edge: InstancedMesh;
  private readonly clock: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly c = new Color();
  private readonly tint = new Color();
  /** The longest each fuse has been seen to have left. */
  private readonly full = new Map<number, number>();
  private time = 0;

  constructor(scene: Scene) {
    const paint = (opacity: number, order: number, blending: Blending) => new MeshBasicMaterial({ blending, transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3 - order, polygonOffsetUnits: -5 - order });
    const lay = (g: BufferGeometry, opacity: number, order: number, blending: Blending = NormalBlending) => {
      const i = new InstancedMesh(g.rotateX(-Math.PI / 2), paint(opacity, order, blending), MOST);
      i.setColorAt(0, WARM);
      i.count = 0;
      i.frustumCulled = false;
      i.renderOrder = order;
      scene.add(i);
      return i;
    };
    this.floor = lay(new CircleGeometry(1, 56), 1, 1, AdditiveBlending);
    this.edge = lay(new RingGeometry(0.955, 1, 72), 0.95, 2);
    this.clock = lay(new RingGeometry(0.94, 1, 72), 0.6, 2);
  }

  /** `me` is where you are: a blast you are standing in is lit up, the rest are only drawn. */
  update(list: readonly Fuse[], me: { x: number; y: number } | null, dt: number, calm: boolean): void {
    this.time += dt;
    const seen = new Set(list.map((f) => f.id));
    for (const id of this.full.keys()) if (!seen.has(id)) this.full.delete(id);
    list.slice(0, MOST).forEach((f, i) => {
      const full = Math.max(f.left, this.full.get(f.id) ?? 0.9);
      this.full.set(f.id, full);
      const inside = !me || Math.hypot(me.x - f.x, me.y - f.y) < f.r + 0.2;
      const urge = 1 - Math.min(1, f.left / 1.2);
      const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.time * (9 + urge * 22));
      this.c.copy(WARM).lerp(HOT, urge).multiplyScalar(0.8 + beat * (0.3 + urge * 0.5));
      for (const [mesh, r, y] of [[this.floor, f.r, 0.03], [this.edge, f.r, 0.034], [this.clock, Math.max(0.05, f.r * (f.left / full)), 0.036]] as const) {
        mesh.setMatrixAt(i, this.m.makeScale(r, 1, r).setPosition(f.x, f.z + y, f.y));
        mesh.setColorAt(i, mesh === this.floor ? this.tint.copy(this.c).multiplyScalar(inside ? 0.26 : 0.07) : this.c);
      }
    });
    for (const m of [this.floor, this.edge, this.clock]) {
      m.count = Math.min(MOST, list.length);
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}
