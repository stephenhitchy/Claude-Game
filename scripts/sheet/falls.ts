import { AmbientLight, BoxGeometry, Color, DirectionalLight, Mesh, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import { Demise, filmFor } from '../../src/client/render3d/demise.ts';
import { Fx } from '../../src/client/render3d/fx.ts';
import { loadLibrary } from '../../src/client/render3d/library.ts';
import { Night } from '../../src/client/render3d/light.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import type { BirdId } from '../../src/shared/looks.ts';

/** One owl, knocked out by each weapon in turn, from the side: a strip a row. The wall is there to be hit. */
interface Ask {
  what: string[];
  who: BirdId[];
  at: number[];
  cell: number;
  seed: number;
  wall: number;
}
async function falls(q: Ask): Promise<string> {
  const lib = await loadLibrary();
  const rows = q.what.flatMap((w) => q.who.map((b) => [w, b] as const));
  const [w, h] = [Math.round(q.cell * 1.5), q.cell];
  const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  gl.setSize(q.at.length * w, rows.length * h);
  gl.toneMapping = NeutralToneMapping;
  gl.setScissorTest(true);
  const dt = 1 / 60;
  rows.forEach(([what, bird], row) => {
    const scene = new Scene();
    scene.background = new Color('#2b2a63');
    const night = new Night(scene, gl, 'high');
    night.follow(3, 0, 9);
    const lamp = new DirectionalLight('#ffd7a8', 1.6);
    lamp.position.set(6, 5, 8);
    const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#4a4585', roughness: 0.95 }));
    floor.receiveShadow = true;
    const wall = new Mesh(new BoxGeometry(0.4, 3, 6), new MeshStandardMaterial({ color: '#6a5fb0', roughness: 0.9 }));
    wall.position.set(q.wall + 0.2, 1.5, 0);
    scene.add(lamp, new AmbientLight('#b9b4e6', 0.55), floor, wall);
    const fx = new Fx(scene, lib);
    const d = new Demise({
      lib, look: { bird, color: 'rose', hat: 'none' }, prop: toyMaterial(), fx, parent: scene, film: filmFor('timber', bird, q.seed, what), x: 0, y: 0, z: 0, dx: 1, dy: 0, yaw: -Math.PI / 2, seed: q.seed + row, calm: false,
      glass: () => ({ x: 0, y: 0, z: 9, k: 1, w: 1, h: 1 }), ground: { floor: () => 0, solid: (x, y) => x > q.wall && y < 3 },
    });
    let t = 0;
    q.at.forEach((at, col) => {
      for (; t < at - 1e-6; t += dt) {
        fx.step(dt, false);
        d.step(dt);
      }
      const c = new PerspectiveCamera(30, w / h, 0.1, 60);
      const x = Math.max(0, Math.min(q.wall - 0.5, d.actor.root.position.x)) * 0.55 + 0.9;
      c.position.set(x - 0.6, 2.4, 9.4);
      c.lookAt(x, 1.35, 0);
      scene.updateMatrixWorld(true);
      gl.setViewport(col * w, (rows.length - 1 - row) * h, w, h);
      gl.setScissor(col * w, (rows.length - 1 - row) * h, w, h);
      gl.render(scene, c);
    });
  });
  return gl.domElement.toDataURL('image/jpeg', 0.86);
}
Object.assign(window, { falls });
