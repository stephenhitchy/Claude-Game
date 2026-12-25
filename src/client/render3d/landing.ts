import { Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, RingGeometry, type Scene } from 'three';
import { landing } from '../landing.ts';
import type { WorldView } from '../net/game.ts';

const MOST = 9;
const [YOURS, THREAT] = [new Color('#ffffff'), new Color('#ff5a3d')];

/**
 * Where the people in the air are about to be. Yours is always drawn; anybody
 * else's only when they mean it, or when they are going to land very hard.
 */
export class Landings {
  private readonly rings: InstancedMesh;
  private readonly m = new Matrix4();
  private time = 0;

  constructor(scene: Scene) {
    const g = new RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
    this.rings = new InstancedMesh(g, new MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -7 }), MOST);
    this.rings.setColorAt(0, YOURS);
    this.rings.count = 0;
    this.rings.frustumCulled = false;
    this.rings.renderOrder = 3;
    scene.add(this.rings);
  }

  update(world: WorldView, mine: number, dt: number, calm: boolean): void {
    this.time += dt;
    let n = 0;
    for (const o of world.owls) {
      if (n >= MOST || o.dead > 0) break;
      const to = landing(o, world);
      if (!to || (o.slot !== mine && !o.flopping && to.speed < 13)) continue;
      const r = o.flopping ? 1.5 : o.slot === mine ? 0.46 : 0.8;
      // Closes in as they do.
      const k = r * (1 + Math.min(1, to.t) * 0.7) * (calm ? 1 : 1 + 0.05 * Math.sin(this.time * 18));
      this.rings.setMatrixAt(n, this.m.makeScale(k, 1, k).setPosition(to.x, to.z + 0.04, to.y));
      this.rings.setColorAt(n++, o.slot === mine ? YOURS : THREAT);
    }
    this.rings.count = n;
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.instanceColor!.needsUpdate = true;
  }
}
