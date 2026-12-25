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
    return o.live ? this.film(canvas, look, o, px) : this.still(canvas, look, o, px);
  }

  /** Stills come out of the album. A face is photographed once, a little too big, and shrunk to fit wherever it is wanted. */
  private still(canvas: HTMLCanvasElement, look: Look, o: Sitting, px: number): () => void {
    const size = px <= 128 ? 128 : px <= 256 ? 256 : px;
    const page = [look.bird, look.color, look.hat, size, o.face, !!o.asleep, !!o.happy, o.mood ?? ''].join();
    const put = (from: HTMLCanvasElement) => {
      const c = canvas.getContext('2d')!;
      c.imageSmoothingQuality = 'high';
      c.clearRect(0, 0, px, px);
      c.drawImage(from, 0, 0, px, px);
    };
    const old = this.album.get(page);
    if (old) {
      put(old);
      return () => {};
    }
    const waiting = this.queue.get(page) ?? { wants: new Set<(from: HTMLCanvasElement) => void>(), shoot: () => this.photograph(look, o, size) };
    waiting.wants.add(put);
    this.queue.set(page, waiting);
    this.next();
    return () => void waiting.wants.delete(put);
  }
  /** One sitter at a time, with a gap for the game to draw in. Eight at once is a stutter exactly when the round starts. */
  private next(): void {
    if (this.busy || !this.queue.size) return;
    this.busy = true;
    setTimeout(() => {
      this.busy = false;
      const [page, job] = this.queue.entries().next().value!;
      this.queue.delete(page);
      if (job.wants.size) {
        const done = job.shoot();
        if (this.album.size > 160) this.album.clear();
        this.album.set(page, done);
        for (const put of job.wants) put(done);
      }
      this.next();
    }, 40);
  }
  private readonly queue = new Map<string, { wants: Set<(from: HTMLCanvasElement) => void>; shoot: () => HTMLCanvasElement }>();
  private busy = false;

  /** Where to point the camera: heads fill the frame, whole birds keep their real proportions, so Two Guys stays suspiciously tall. */
  private frame(look: Look, tall: number, face: boolean): [cy: number, half: number] {
    const hat = look.hat === 'none' ? 0 : 0.3;
    const [at, near] = CLOSE[look.bird] ?? [0.8, 0.4];
    return face ? [tall * at + hat * 0.35, near + hat * 0.4] : [(tall + hat) / 2, (tall + hat) / 2 + 0.1];
  }
  private photograph(look: Look, o: Sitting, px: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const actor = new Actor(this.lib, look, 3, this.prop);
    const [cy, half] = this.frame(look, actor.persona.tall, o.face);
    const view = still(!!o.asleep);
    const around = { threat: null, other: null, leading: false, won: !!o.happy, calm: true };
    // Give the sitter a moment to settle into the pose.
    for (let i = 0; i < 25; i++) actor.update(1 / 30, view, around, 0.22);
    if (o.asleep) actor.toy.toy.uFade.value = 1;
    if (o.mood) {
      const m: Motion = { t: 1, dt: 0.03, state: 'idle', age: 0, mood: o.mood, run: 0, step: 0, push: 0, side: 0, swing: 0, ouch: 0, leading: false, act: '', actT: 0, actK: 0, calm: true };
      const beak = o.mood === 'ouch' || o.mood === 'scared' ? 0.8 : 0;
      for (let i = 0; i < 24; i++) {
        actor.face(0.001, m, { gaze: { x: 0, y: 0 }, beak }, null);
        actor.rig.settle(1 / 30, 20);
      }
    }
    this.shoot(actor, canvas.getContext('2d')!, px, cy, half);
    actor.dispose();
    return canvas;
  }
  /** The one on the title screen who turns, blinks and waits for you to pick a hat. */
  private film(canvas: HTMLCanvasElement, look: Look, o: Sitting, px: number): () => void {
    const c = canvas.getContext('2d')!;
    const actor = new Actor(this.lib, look, 3, this.prop);
    const [cy, half] = this.frame(look, actor.persona.tall, o.face);
    const view = still(!!o.asleep);
    const around = { threat: null, other: null, leading: false, won: !!o.happy, calm: false };
    let raf = 0;
    let last = 0;
    let t = 0;
    for (let i = 0; i < 24; i++) actor.update(1 / 30, view, around, 0.22);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      t += dt;
      actor.update(dt, view, around, Math.sin(t * 0.8) * 0.5);
      if (o.asleep) actor.toy.toy.uFade.value = 1;
      this.shoot(actor, c, px, cy, half);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      actor.dispose();
    };
  }
}
export const openPortraits = async (): Promise<Portraits> => new Portraits(await loadLibrary());
