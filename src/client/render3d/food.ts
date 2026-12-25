import { AdditiveBlending, Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, Object3D, type PlaneGeometry, RingGeometry, type Scene } from 'three';
import { SNACKS } from '../../shared/sim/chaos/food.ts';
import type { WorldView } from '../net/game.ts';
import type { Fx } from './fx.ts';
import { lean, throwShadow } from './lean.ts';
import type { Library } from './library.ts';
import { toyMaterial } from './toy.ts';

/** The colour of being well, everywhere in this game: the bar, the ring on the road and the light over it. */
const WELL = new Color('#6ff2cf');
const LATER = new Color('#33427c');
const MOST = 24;

/**
 * Pizza, and where there will be pizza. A place that is out of it shows a dim
 * plate with a ring growing to meet the rim, so the wait can be seen coming.
 */
export class Food {
  private readonly meals: InstancedMesh[];
  private readonly rims: InstancedMesh;
  private readonly fills: InstancedMesh;
  private readonly beams: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly o = new Object3D();
  private time = 0;

  constructor(scene: Scene, lib: Library, private readonly fx: Fx, shaft: PlaneGeometry) {
    const dish = toyMaterial({ rim: 0.7 });
    dish.toy.uGlow.value = 1;
    this.meals = SNACKS.map(({ id }) => {
      const full = lib.props.get(id)!;
      const mesh = new InstancedMesh(lean(full, 0.024, true), dish, MOST);
      mesh.castShadow = true;
      throwShadow(mesh, lean(full, 0.07));
      return mesh;
    });
    const paint = (inner: number, opacity: number) => new InstancedMesh(new RingGeometry(inner, 1, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -5 }), MOST);
    this.rims = paint(0.86, 0.85);
    this.fills = paint(0.8, 0.6);
    this.beams = new InstancedMesh(shaft, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }), MOST);
    for (const i of [...this.meals, this.rims, this.fills, this.beams]) {
      i.frustumCulled = false;
      i.count = 0;
      scene.add(i);
    }
  }

  update(dt: number, world: WorldView | null, calm: boolean): void {
    this.time += dt;
    const { o, m, time } = this;
    const n = this.meals.map(() => 0);
    let [r, f, b] = [0, 0, 0];
    for (const s of world?.food ?? []) {
      if (r >= MOST) break;
      const big = s.kind === 1;
      const wide = big ? 1 : 0.62;
      const here = s.wait <= 0;
      this.rims.setMatrixAt(r, m.makeScale(wide, 1, wide).setPosition(s.x, s.z + 0.03, s.y));
      this.rims.setColorAt(r++, here ? WELL : LATER);
      if (!here) {
        const k = wide * Math.max(0.06, 1 - s.wait / SNACKS[s.kind]!.back);
        this.fills.setMatrixAt(f, m.makeScale(k, 1, k).setPosition(s.x, s.z + 0.034, s.y));
        this.fills.setColorAt(f++, WELL);
        continue;
      }
      const turn = calm ? Math.PI / 4 : big ? time * 0.7 : Math.PI / 4 + Math.sin(time * 1.7 + s.id) * 0.7;
      o.position.set(s.x, s.z + (big ? 0.5 : 0.62) + (calm ? 0 : Math.sin(time * 2.4 + s.id) * 0.06), s.y);
      o.rotation.set(big ? 0.42 : 0, turn, 0, 'YXZ');
      o.scale.setScalar(big ? 1.15 : 1.05);
      o.updateMatrix();
      this.meals[s.kind]!.setMatrixAt(n[s.kind]!++, o.matrix);
      const tall = big ? 1.2 : 0.62;
      this.beams.setMatrixAt(b, m.makeScale(wide * 1.1, tall, wide * 1.1).setPosition(s.x, s.z + 0.03, s.y));
      this.beams.setColorAt(b++, WELL);
      if (!calm && Math.random() < dt * (big ? 9 : 3.5)) this.fx.emit('spark', s.x + (Math.random() - 0.5) * wide, s.y + (Math.random() - 0.5) * wide, s.z + 0.2, { vz: 1.1, g: 0, life: 0.7, size: 0.05, color: '#9ff7de' });
    }
    this.meals.forEach((mesh, i) => (mesh.count = n[i]!));
    this.rims.count = r;
    this.fills.count = f;
    this.beams.count = b;
    for (const i of [...this.meals, this.rims, this.fills, this.beams]) {
      i.instanceMatrix.needsUpdate = true;
      if (i.instanceColor) i.instanceColor.needsUpdate = true;
    }
  }
}
