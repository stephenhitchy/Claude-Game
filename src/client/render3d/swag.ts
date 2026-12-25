import { type BufferGeometry, Group, Mesh } from 'three';
import type { Persona } from './personas.ts';
import type { ToyMaterial } from './toy.ts';

/** Below this nobody needs a bag. */
const POCKETS = 3;
/** How big the bag is for so much Hoot Loot: quick at first, then only impressive. */
export const swagSize = (score: number): number => (score < POCKETS ? 0 : 0.42 + 0.74 * Math.min(1, Math.sqrt((score - POCKETS) / 34)));

interface Swing {
  run: number;
  step: number;
  /** Acceleration, forward and to the left. */
  push: number;
  side: number;
  /** In the air, or in the middle of something undignified. */
  wild: boolean;
  t: number;
  calm: boolean;
}

/**
 * What you are worth, on your back, where everybody can see it. It swells with
 * every coin, sags when you are robbed, and swings about like the bad idea it is.
 */
export class SwagBag {
  readonly hold = new Group();
  private size = 0;
  private grow = 0;
  private readonly x = { a: 0, v: 0 };
  private readonly z = { a: 0, v: 0 };
  private readonly back: number;

  constructor(geo: BufferGeometry, toy: ToyMaterial, bird: Pick<Persona, 'tall' | 'thick'>) {
    const m = new Mesh(geo, toy);
    m.castShadow = m.receiveShadow = true;
    this.hold.add(m);
    this.hold.visible = false;
    this.back = bird.thick;
    // Small birds get the same money in a smaller bag, or it would be carrying them.
    this.fit = 0.72 + 0.28 * Math.min(1, bird.tall / 1.7);
    this.shoulder = bird.tall * 0.64;
  }
  private readonly fit: number;
  private readonly shoulder: number;

  update(dt: number, score: number, s: Swing): void {
    const want = swagSize(score) * this.fit;
    this.grow += ((want - this.size) * 190 - this.grow * 12) * dt;
    this.size = Math.max(0, this.size + this.grow * dt);
    this.hold.visible = this.size > 0.06;
    if (!this.hold.visible) return;
    const { x, z, size } = this;
    // A pendulum with a grudge: it keeps going when you stop.
    const flail = s.wild && !s.calm ? 1 : 0;
    const restX = 0.12 + 0.34 * s.run + flail * 0.9 * Math.sin(s.t * 17);
    const restZ = 0.2 * s.run * Math.sin(s.step) + flail * 0.7 * Math.cos(s.t * 14);
    const k = s.calm ? 0.25 : 1;
    x.v += ((restX - x.a) * 80 - x.v * 7 + s.push * 0.5 * k) * dt;
    z.v += ((restZ - z.a) * 80 - z.v * 7 - s.side * 0.45 * k) * dt;
    x.a = Math.max(-0.5, Math.min(1.5, x.a + x.v * dt));
    z.a = Math.max(-1, Math.min(1, z.a + z.v * dt));
    const bounce = s.calm ? 0 : Math.abs(Math.sin(s.step)) * 0.05 * s.run;
    this.hold.position.set(0, this.shoulder + bounce, -(this.back * 0.86 + 0.26 * size));
    this.hold.rotation.set(x.a, 0, z.a);
    // Fatter while it is swelling, longer while it is being emptied.
    const q = Math.max(-0.35, Math.min(0.35, this.grow * 0.05));
    this.hold.scale.set(size * (1 + q), size * (1 - q * 0.6), size * (1 + q));
  }
}
