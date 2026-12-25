import { AmbientLight, DirectionalLight, NeutralToneMapping, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import type { BirdId, Look } from '../../shared/looks.ts';
import type { OwlView } from '../net/game.ts';
import type { Mood } from '../render/owl.ts';
import { Actor } from './actor.ts';
import { type Library, loadLibrary } from './library.ts';
import { nightSky } from './light.ts';
import type { Motion } from './personas.ts';
import { type ToyMaterial, toyMaterial } from './toy.ts';

/**
 * Small pictures of the characters for menus, lists and certificates. One
 * hidden WebGL canvas takes them all and copies each into an ordinary one, so
 * a lobby of eight does not open eight graphics contexts.
 */
export interface Sitting {
  size: number;
  live: boolean;
  asleep?: boolean;
  happy?: boolean;
  /** Held for the picture. */
  mood?: Mood;
  /** Head only, for anything small. */
  face: boolean;
}
const still = (asleep: boolean): OwlView => ({
  slot: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: asleep, score: 0, cool: 0, combat: false, z: 0, hp: null, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false,
});

/** Where the face is, as a share of the height, and how much to leave round it. Everyone else is about average. */
const CLOSE: Partial<Record<BirdId, readonly [number, number]>> = { mochi: [0.52, 0.62], tony: [0.83, 0.42], vex: [0.93, 0.48], kevin: [0.86, 0.48], win98: [0.86, 0.5], pablo: [0.79, 0.52] };

export class Portraits {
  private readonly gl: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  private readonly prop: ToyMaterial;
  /** Finished stills. The same eight faces are wanted all evening. */
  private readonly album = new Map<string, HTMLCanvasElement>();

  constructor(private readonly lib: Library) {
    this.gl = new WebGLRenderer({ alpha: true, antialias: true });
    this.gl.setPixelRatio(1);
    this.gl.toneMapping = NeutralToneMapping;
    this.scene.environment = nightSky(this.gl);
    this.scene.environmentIntensity = 0.7;
    const key = new DirectionalLight('#fff1dc', 2.6);
    key.position.set(-3, 5, 6);
    const back = new DirectionalLight('#8fa4ff', 2);
    back.position.set(4, 4, -5);
    this.scene.add(key, back, new AmbientLight('#b9b4e6', 0.9));
    this.prop = toyMaterial({ rim: 0.4 });
  }

  private shoot(actor: Actor, c: CanvasRenderingContext2D, px: number, cy: number, half: number): void {
    const { camera, gl, scene } = this;
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    camera.updateProjectionMatrix();
    camera.position.set(0, cy + 1.6, 9);
    camera.lookAt(0, cy, 0);
    scene.add(actor.root);
    gl.setSize(px, px, false);
    gl.render(scene, camera);
    scene.remove(actor.root);
    c.clearRect(0, 0, px, px);
    c.drawImage(gl.domElement, 0, 0);
  }

  /** Draw into `canvas` until the returned function is called. */
  show(canvas: HTMLCanvasElement, look: Look, o: Sitting): () => void {
    const px = Math.round(o.size * Math.min(devicePixelRatio || 1, 3));
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    const page = o.live ? '' : [look.bird, look.color, look.hat, px, o.face, o.asleep, o.happy, o.mood].join();
    const old = this.album.get(page);
    if (old) {
      c.drawImage(old, 0, 0);
      return () => {};
    }
    const actor = new Actor(this.lib, look, 3, this.prop);
    const view = still(!!o.asleep);
    const around = { threat: null, other: null, leading: false, won: !!o.happy, calm: !o.live };
    const { tall } = actor.persona;
    const hat = look.hat === 'none' ? 0 : 0.3;
    // Heads fill the frame. Whole birds keep their real proportions, so Two Guys stays suspiciously tall.
    const [at, near] = CLOSE[look.bird] ?? [0.8, 0.4];
    const [cy, half] = o.face ? [tall * at + hat * 0.35, near + hat * 0.4] : [(tall + hat) / 2, (tall + hat) / 2 + 0.1];
    let raf = 0;
    let last = 0;
    let t = 0;
    const paint = (dt: number) => {
      t += dt;
      actor.update(dt, view, around, o.live ? Math.sin(t * 0.8) * 0.5 : 0.22);
      if (o.asleep) actor.toy.toy.uFade.value = 1;
      this.shoot(actor, c, px, cy, half);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      paint(Math.min(0.05, last ? (now - last) / 1000 : 0.016));
      last = now;
    };
    // Give a still sitter a moment to settle into the pose.
    for (let i = 0; i < 24; i++) actor.update(1 / 30, view, around, 0.22);
    if (o.mood) {
      const m: Motion = { t: 1, dt: 0.03, state: 'idle', age: 0, mood: o.mood, run: 0, step: 0, push: 0, side: 0, swing: 0, ouch: 0, leading: false, act: '', actT: 0, actK: 0, calm: true };
      const beak = o.mood === 'ouch' || o.mood === 'scared' ? 0.8 : 0;
      paint(1 / 30);
      for (let i = 0; i < 24; i++) {
        actor.face(0.001, m, { gaze: { x: 0, y: 0 }, beak }, null);
        actor.rig.settle(1 / 30, 20);
      }
      this.shoot(actor, c, px, cy, half);
    } else if (o.live) raf = requestAnimationFrame(loop);
    else paint(1 / 30);
    if (page) {
      const copy = document.createElement('canvas');
      copy.width = copy.height = px;
      copy.getContext('2d')!.drawImage(canvas, 0, 0);
      if (this.album.size > 160) this.album.clear();
      this.album.set(page, copy);
    }
    return () => {
      cancelAnimationFrame(raf);
      actor.dispose();
    };
  }
}
export const openPortraits = async (): Promise<Portraits> => new Portraits(await loadLibrary());
