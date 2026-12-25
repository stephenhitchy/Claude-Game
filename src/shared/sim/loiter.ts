import { BUTTON, type Input } from './movement.ts';
import type { RoundSnapshot } from './round.ts';

/**
 * How a bot waits outside a club: stand about, wander over to somebody, shove
 * them, look innocent. Only used by `npm run bots` and `npm run film`.
 */
export class Loiterer {
  private left = 0;
  private to: readonly [number, number] | null = null;
  private aim = 0;

  constructor(
    private readonly slot: number,
    private readonly random: () => number = Math.random,
  ) {
    this.left = 1 + random() * 4;
  }

  think(snap: Pick<RoundSnapshot, 'p' | 'q'>, dt: number): Input {
    const still: Input = { x: 0, y: 0, dash: false, aim: this.aim };
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!me || (snap.q?.find((r) => r[0] === this.slot)?.[9] ?? 0) > 0) return still;
    const [x, y] = [me[1] / 100, me[2] / 100];
    let near: { d: number; a: number } | null = null;
    for (const r of snap.p) {
      if (r[0] === this.slot) continue;
      const [dx, dy] = [r[1] / 100 - x, r[2] / 100 - y];
      const d = Math.hypot(dx, dy);
      if (!near || d < near.d) near = { d, a: Math.atan2(dy, dx) };
    }
    this.left -= dt;
    if (this.to) {
      const [dx, dy] = [this.to[0] - x, this.to[1] - y];
      const d = Math.hypot(dx, dy);
      if (d > 0.35 && this.left > 0) {
        this.aim = Math.atan2(dy, dx);
        return { x: (dx / d) * 0.72, y: (dy / d) * 0.72, dash: d > 4 && this.random() < 0.01, aim: this.aim };
      }
      this.to = null;
      this.left = 1.5 + this.random() * 5;
      return still;
    }
    if (near) this.aim = near.a;
    if (this.left > 0) return still;
    this.left = 0.8 + this.random() * 4;
    const roll = this.random();
    if (near && near.d < 1.5 && roll < 0.16) return { ...still, aim: near.a, buttons: BUTTON.attack };
    if (roll < 0.34) return { ...still, buttons: BUTTON.taunt };
    this.to = [1.6 + this.random() * 3.4, 1.3 + this.random() * 3.7];
    this.left = 6;
    return still;
  }
}
