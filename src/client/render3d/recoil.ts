import type { Feel } from './feel.ts';
import { Spring, wander } from './spring.ts';

/**
 * What a weapon does to the picture. A kick goes one way and comes back; shaking goes every way and dies down; and holding
 * something back pulls the camera away from you, so that there is somewhere to go when it is let go.
 *
 * None of it moves where you are aiming. The aim is `gaze.ts`, and this is added on afterwards.
 */
export class Recoil {
  private readonly up = new Spring(4, 0.7);
  private readonly side = new Spring(4, 0.7);
  private readonly roll = new Spring(4, 0.7);
  private readonly wide = new Spring(4, 0.75);
  private readonly back = new Spring(3, 0.8);
  private trauma = 0;
  private speed = 12;
  private time = 0;
  private held = 0;
  private want = 0;
  private brace: Feel['brace'] = { back: 0, tight: 0, shake: 0 };
  private turn = 1;

  /** You did that. `k` is how much of it you get. */
  fire(v: Feel['view'], k = 1): void {
    for (const s of [this.up, this.side, this.roll, this.wide, this.back]) s.tune(v.hz, v.ring);
    this.turn = -this.turn;
    const deg = (Math.PI / 180) * k;
    this.up.kick(v.up * deg * (0.85 + Math.random() * 0.3));
    this.side.kick(v.side * deg * this.turn * (0.5 + Math.random()));
    this.roll.kick(v.roll * deg * this.turn);
    this.wide.kick(v.wide * deg);
    this.back.kick(v.back * k);
    this.jar(v.shake * k, v.speed);
  }
  /** Something else did. `left` is which side it came from, next to where you are looking: -1 to 1. */
  blast(k: number, left: number): void {
    this.back.tune(2.4, 0.7);
    this.back.kick(0.3 * k);
    this.side.tune(2.6, 0.6);
    this.side.kick(-left * k * 0.05);
    this.roll.tune(2.6, 0.55);
    this.roll.kick(left * k * 0.045);
    this.wide.tune(2.4, 0.7);
    this.wide.kick(k * 0.07);
    this.jar(k * 0.9, 9);
  }
  /** Shaking. It adds up, but not past what anybody can look at. */
  jar(k: number, speed = 12): void {
    if (k > this.trauma * 0.6) this.speed = speed;
    this.trauma = Math.min(1, Math.max(this.trauma, k) + Math.min(this.trauma, k) * 0.25);
  }
  /** It is being held back, this much of the way: 0 to 1. */
  hold(k: number, brace: Feel['brace']): void {
    if (k > 0) this.brace = brace;
    this.want = k;
  }
  step(dt: number, shake: number, calm: boolean): { up: number; side: number; roll: number; wide: number; back: number } {
    this.time += dt;
    this.held += (this.want - this.held) * (1 - Math.exp(-dt * (this.want < this.held ? 14 : 7)));
    this.trauma = Math.max(0, this.trauma - dt * (1.15 + this.trauma * 0.9));
    const [up, side, roll, wide, back] = [this.up.step(dt), this.side.step(dt), this.roll.step(dt), this.wide.step(dt), this.back.step(dt)];
    if (calm) return { up: 0, side: 0, roll: 0, wide: 0, back: 0 };
    const h = this.held * this.held;
    const j = (this.trauma * this.trauma + h * this.brace.shake * 0.35) * shake;
    const [t, s] = [this.time, this.speed * 0.45];
    // The kick is feedback and stays. How much shaking goes with it is up to whoever is watching.
    const k = 0.35 + 0.65 * shake;
    return {
      up: up * k + wander(t * s, 1) * j * 0.03,
      side: side * k + wander(t * s, 2) * j * 0.034,
      roll: roll * k + wander(t * s * 0.8, 3) * j * 0.03,
      wide: wide * k - h * this.brace.tight * (Math.PI / 180),
      back: back * k + h * this.brace.back,
    };
  }
  clear(): void {
    for (const s of [this.up, this.side, this.roll, this.wide, this.back]) s.still();
    this.trauma = this.held = this.want = 0;
  }
}
