import { AdditiveBlending, BoxGeometry, CylinderGeometry, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RingGeometry, type Scene, Shape, ShapeGeometry, Vector3 } from 'three';
import type { WorldView } from '../net/game.ts';
import { marks, vents } from '../gigs.ts';
import type { Fx } from './fx.ts';
import { toyMaterial } from './toy.ts';

const STREAKS = 72;
const MARKS = 90;
const { sin, max, min } = Math;

/**
 * The moving parts that are not things: what the claw and the wrecking ball
 * hang from, the ring that says whose turn it is, wind coming up through a
 * grating, and arrows on anything that carries you off.
 */
export class Rigs {
  private readonly cable: Mesh;
  private readonly chain: Mesh;
  private readonly ring: InstancedMesh;
  private readonly wind: InstancedMesh;
  private readonly arrows: InstancedMesh;
  private readonly foam: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly at = new Vector3();
  private readonly s = new Vector3();
  private time = 0;

  constructor(scene: Scene, private readonly fx: Fx) {
    const steel = toyMaterial({ rim: 0.2 });
    steel.color.set('#39406b');
    const line = (r: number) => {
      const m = new Mesh(new CylinderGeometry(r, r, 1, 8, 1, true).translate(0, 0.5, 0), new MeshBasicMaterial({ color: '#39406b', fog: false }));
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    this.cable = line(0.035);
    this.chain = line(0.075);
    const many = (g: InstancedMesh['geometry'], m: InstancedMesh['material'], n: number, order: number) => {
      const i = new InstancedMesh(g, m, n);
      i.count = 0;
      i.frustumCulled = false;
      i.renderOrder = order;
      scene.add(i);
      return i;
    };
    this.ring = many(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ff4f9a', transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }), 2, 3);
    this.wind = many(new BoxGeometry(0.045, 0.9, 0.045), new MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.34, depthWrite: false, blending: AdditiveBlending, fog: false }), STREAKS, 6);
    const chev = new Shape();
    for (const [i, [x, y]] of ([[-0.18, -0.3], [0, -0.3], [0.24, 0], [0, 0.3], [-0.18, 0.3], [0.06, 0]] as const).entries()) i ? chev.lineTo(x, y) : chev.moveTo(x, y);
    this.arrows = many(new ShapeGeometry(chev).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffcb45', side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), MARKS, 1);
    this.foam = many(new BoxGeometry(0.62, 0.012, 0.075), new MeshBasicMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.55, depthWrite: false }), MARKS, 1);
  }

  update(world: WorldView, dt: number, calm: boolean): void {
    this.time += dt;
    const tick = world.tick ?? 0;
    const map = world.map;
    const claw = world.things?.find((t) => t.kind === 'claw');
    const ball = world.things?.find((t) => t.kind === 'ball');
    this.cable.visible = !!claw;
    if (claw) {
      // Straight up, and out of the picture. Nobody has ever asked.
      this.cable.position.set(claw.x, claw.z + 0.6, claw.y);
      this.cable.scale.y = 14;
    }
    const pin = map?.gigs?.ball;
    this.chain.visible = !!ball && !!pin;
    if (ball && pin) {
      const top = this.s.set(pin.x, pin.rope + 1.1, pin.y);
      this.at.set(ball.x, ball.z + 0.95, ball.y);
      top.sub(this.at);
      const long = top.length();
      this.chain.position.copy(this.at);
      this.chain.quaternion.setFromUnitVectors(this.up, top.normalize());
      // Past the pin, to a crane that is out of shot.
      this.chain.scale.set(1, long + 8, 1);
    }
    // Under the claw, while it is making up its mind and until it has.
    let n = 0;
    if (claw && claw.a > 1.5) {
      const floor = world.floorAt?.(claw.x, claw.y, claw.z) ?? 0;
      const beat = calm ? 0 : sin(this.time * 14) * 0.08;
      for (const r of [0.95 + beat, 0.45 - beat]) this.ring.setMatrixAt(n++, this.m.makeScale(r, 1, r).setPosition(claw.x, floor + 0.05, claw.y));
    }
    this.show(this.ring, n);

    n = 0;
    if (map) for (const { p, on, soon } of vents(map, tick)) {
      const { w, d } = p.size!;
      const top = (p.z ?? 0) + p.size!.h;
      if (!on && soon < 1.1 && !calm && Math.random() < dt * 22) this.fx.smoke(p.x + (Math.random() - 0.5) * w, p.y + (Math.random() - 0.5) * d, top + 0.1, '#8f97c8', 0.22);
      if (!on) continue;
      const each = min(16, Math.floor(STREAKS / 4));
      for (let i = 0; i < each && n < STREAKS; i++) {
        const k = (((this.time * 1.9 + i * 0.317) % 1) + 1) % 1;
        const h = p.gust!.up + 1;
        this.at.set(p.x + (((i * 7) % each) / each - 0.5) * w * 0.9, top + k * h, p.y + (((i * 11) % each) / each - 0.5) * d * 0.9);
        this.s.set(1, 0.5 + sin(k * Math.PI) * 1.2, 1);
        this.wind.setMatrixAt(n++, this.m.compose(this.at, this.q.identity(), this.s));
      }
      if (!calm && Math.random() < dt * 30) this.fx.emit('puff', p.x + (Math.random() - 0.5) * w, p.y + (Math.random() - 0.5) * d, top + 0.2, { color: '#c5d3ff', vz: 7, g: 0, size: 0.3, life: 0.7 });
    }
    this.show(this.wind, n);

    let [a, f] = [0, 0];
    if (map) for (const q of marks(map, calm ? 0 : tick, MARKS)) {
      this.at.set(q.x, q.z + (q.water ? 0.02 : 0.018), q.y);
      this.q.setFromAxisAngle(this.up, -q.a);
      const k = max(0.01, q.k);
      this.s.set(q.water ? k : 0.7 + 0.3 * k, 1, q.water ? 1 : k);
      this.m.compose(this.at, this.q, this.s);
      if (q.water) this.foam.setMatrixAt(f++, this.m);
      else this.arrows.setMatrixAt(a++, this.m);
    }
    this.show(this.arrows, a);
    this.show(this.foam, f);
  }
  private show(i: InstancedMesh, n: number): void {
    i.count = n;
    i.visible = n > 0;
    if (n) i.instanceMatrix.needsUpdate = true;
  }
}
