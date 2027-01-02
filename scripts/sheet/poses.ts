import { AmbientLight, Color, DirectionalLight, Mesh, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import type { OwlView } from '../../src/client/net/game.ts';
import { Actor } from '../../src/client/render3d/actor.ts';
import { loadLibrary } from '../../src/client/render3d/library.ts';
import { Night } from '../../src/client/render3d/light.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import type { BirdId } from '../../src/shared/looks.ts';
import { weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';

/** One weapon in every pair of wings: waiting, running, aiming, and then a strip of what happens when it goes off. */
interface Ask {
  item: WeaponId;
  /** Which side to look from, in degrees round. 0 is in front of them. */
  from: number;
  who: BirdId[];
  /** Seconds after it goes off. */
  at: number[];
  cell: number;
}
const owl = (more: Partial<OwlView> = {}): OwlView => ({
  slot: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 300, dead: 0, weapon: null, charges: 6, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, ...more,
});
const AROUND = { threat: null, other: null, leading: false, won: false, calm: false };
async function poses(q: Ask): Promise<string> {
  const lib = await loadLibrary();
  const spec = weapon(q.item);
  const swung = spec.primary === 'slam' || spec.primary === 'swing';
  const thrown = spec.primary === 'lob';
  const at = q.at.length ? q.at : thrown ? [spec.windup * 0.6, spec.windup, ...[0.03, 0.07, 0.16, 0.3, 0.5, 0.75].map((t) => spec.windup + t)] : swung ? [0.1, 0.24, 0.32, 0.37, 0.41, 0.6, 0.95] : [0.02, 0.07, 0.14, 0.26, 0.42, 0.7];
  const cols = 3 + at.length;
  const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  gl.setSize(cols * q.cell, q.who.length * q.cell);
  gl.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  scene.background = new Color('#2b2a63');
  const night = new Night(scene, gl, 'high');
  night.follow(0, 0, 5);
  const lamp = new DirectionalLight('#ffd7a8', 1.6);
  lamp.position.set(6, 5, 8);
  const floor = new Mesh(new PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#4a4585', roughness: 0.95 }));
  floor.receiveShadow = true;
  scene.add(lamp, new AmbientLight('#b9b4e6', 0.55), floor);
  gl.setScissorTest(true);
  const dt = 1 / 60;
  q.who.forEach((bird, row) => {
    const a = new Actor(lib, { bird, color: 'rose', hat: 'none' }, 2, toyMaterial());
    scene.add(a.root);
    let x = 0;
    const go = (s: number, more: Partial<OwlView>, speed = 0) => {
      for (let t = 0; t < s - 1e-6; t += dt) {
        x += speed * dt;
        a.update(dt, owl({ weapon: q.item, x, vx: speed, ...more }), AROUND);
      }
    };
    const shot = (col: number) => {
      a.root.updateMatrixWorld(true);
      const c = new PerspectiveCamera(26, 1, 0.1, 50);
      const r = (q.from * Math.PI) / 180;
      c.position.set(x + Math.cos(r) * 4.6, 1.75, Math.sin(r) * 4.6);
      c.lookAt(x + 0.2, 0.95, 0);
      gl.setViewport(col * q.cell, (q.who.length - 1 - row) * q.cell, q.cell, q.cell);
      gl.setScissor(col * q.cell, (q.who.length - 1 - row) * q.cell, q.cell, q.cell);
      gl.render(scene, c);
    };
    go(1.2, {});
    shot(0);
    go(0.62, {}, 5.2);
    shot(1);
    go(0.8, {});
    const held = spec.primary === 'charge' || spec.primary === 'draw' ? spec.windup : 0.5;
    if (q.item === 'graviton') a.pulling = 1;
    if (!swung && !thrown) go(held, { aiming: true });
    shot(2);
    a.fired(q.item);
    a.brain.onSwing(q.item);
    a.pulling = 0;
    let t = 0;
    at.forEach((s, i) => {
      if (thrown && t < spec.windup + 1e-6 && s > spec.windup + 1e-6) a.released();
      go(s - t, {});
      t = s;
      shot(3 + i);
    });
    a.dispose();
  });
  return gl.domElement.toDataURL('image/jpeg', 0.88);
}
Object.assign(window, { poses });
