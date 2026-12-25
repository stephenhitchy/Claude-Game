import { BUTTON, type Input } from './movement.ts';
import { type Home, Homing } from './homes.ts';
import type { RoundSnapshot } from './round.ts';

/**
 * How a bot waits outside a club: at its place, mostly, with the occasional
 * trip to shove somebody and look innocent. Only used by `npm run bots` and
 * `npm run film`.
 */
export class Loiterer {
  private left: number;
  private to: readonly [number, number] | null = null;
  private readonly homing = new Homing(0);

  constructor(
    private readonly slot: number,
    private readonly home: Home,
    private readonly random: () => number = Math.random,
  ) {
    this.left = 6 + random() * 16;
  }

  think(snap: Pick<RoundSnapshot, 'p' | 'q'>, dt: number): Input {
    const still: Input = { x: 0, y: 0, dash: false };
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!me) return still;
    const at = { x: me[1] / 100, y: me[2] / 100, stun: me[8] > 0, dead: snap.q?.find((r) => r[0] === this.slot)?.[9] ?? 0 };
    if (at.dead > 0) return still;
    this.left -= dt;
    let near: { d: number; a: number } | null = null;
    for (const r of snap.p) {
      if (r[0] === this.slot) continue;
      const [dx, dy] = [r[1] / 100 - at.x, r[2] / 100 - at.y];
      const d = Math.hypot(dx, dy);
      if (!near || d < near.d) near = { d, a: Math.atan2(dy, dx) };
    }
    if (this.to) {
      const [dx, dy] = [this.to[0] - at.x, this.to[1] - at.y];
      const d = Math.hypot(dx, dy);
      if (near && near.d < 1.15) {
        // Here is somebody. Say hello.
        this.to = null;
        this.left = 8 + this.random() * 16;
        return { ...still, aim: near.a, buttons: this.random() < 0.6 ? BUTTON.attack : BUTTON.taunt };
      }
      if (d > 0.3 && this.left > 0) return { x: (dx / d) * 0.8, y: (dy / d) * 0.8, dash: false, aim: Math.atan2(dy, dx) };
      this.to = null;
      this.left = 5 + this.random() * 12;
      return still;
    }
    if (this.left <= 0) {
      this.left = 3;
      if (this.random() < 0.3) return { ...still, buttons: BUTTON.taunt };
      const other = snap.p[Math.floor(this.random() * snap.p.length)]!;
      this.to = other[0] === this.slot ? [1.8 + this.random() * 3, 3 + this.random() * 1.8] : [other[1] / 100, other[2] / 100];
      return still;
    }
    return this.homing.steer(still, at, this.home);
  }
}
