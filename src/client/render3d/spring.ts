/**
 * A weight on a spring. Everything that recoils in this game is one of these: a kick is a shove, and what happens next is physics.
 * `hz` is how fast it comes back. `ring` is how much it overshoots: 1 not at all, 0.3 several times.
 */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    public hz = 6,
    public ring = 0.6,
  ) {}
  /** Shoved so that, left alone, it gets about this far. */
  kick(far: number): void {
    this.v += far * this.hz * Math.PI * 2 * (1 + this.ring * 1.15);
  }
  tune(hz: number, ring: number): void {
    this.hz = hz;
    this.ring = ring;
  }
  step(dt: number, to = 0): number {
    const w = this.hz * Math.PI * 2;
    // Small steps, or a slow frame turns a spring into a catapult.
    const n = Math.max(1, Math.ceil(dt * w * 6));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (-(this.x - to) * w * w - 2 * this.ring * w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  still(): void {
    this.x = this.v = 0;
  }
}

/** Smooth, never repeating, and between -1 and 1. Two of these at different speeds is a hand that is trembling. */
export function wander(t: number, seed: number): number {
  return 0.5 * Math.sin(t * 6.283 + seed * 1.7) + 0.3 * Math.sin(t * 6.283 * 1.93 + seed * 4.1) + 0.2 * Math.sin(t * 6.283 * 3.11 + seed * 9.3);
}
/** Slow, and then all at once. */
export const heave = (k: number, p = 3): number => Math.max(0, Math.min(1, k)) ** p;
/** All at once, and then slow. */
export const settle = (k: number, p = 3): number => 1 - (1 - Math.max(0, Math.min(1, k))) ** p;
export const smooth = (k: number): number => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};
/** How far `x` has got between `a` and `b`, 0 to 1. */
export const part = (x: number, a: number, b: number): number => Math.max(0, Math.min(1, (x - a) / (b - a)));
