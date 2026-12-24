import { ARENA } from './arena.ts';
import type { Input } from './movement.ts';
import type { RoundSnapshot } from './round.ts';

/**
 * A simple owl brain that sees only what a player's screen shows. Used by the
 * title-screen demo, the load test and `npm run bots`. It never runs on the
 * server and is not a computer opponent mode.
 */
export class Bot {
  private stuckFor = 0;
  private lastX = 0;
  private lastY = 0;
  private detour = 0;
  constructor(
    private readonly slot: number,
    private readonly random: () => number = Math.random,
    /** Limits which slices interest this bot, e.g. to keep the demo on screen. */
    private readonly likes: (x: number, y: number) => boolean = () => true,
  ) {}

  think(snap: RoundSnapshot, loot: NonNullable<RoundSnapshot['l']>, dt: number): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!me) return { x: 0, y: 0, dash: false };
    const [mx, my] = [me[1] / 100, me[2] / 100];

    let tx = ARENA.w / 3;
    let ty = 3.6;
    let best = Infinity;
    for (const l of loot) {
      const [x, y] = [l[1] / 100, l[2] / 100];
      if (!this.likes(x, y)) continue;
      const d = Math.hypot(x - mx, y - my) / l[3];
      if (d < best) [best, tx, ty] = [d, x, y];
    }
    // Now and then, someone rich and close is more tempting than pizza.
    let dash = false;
    for (const r of snap.p) {
      if (r[0] === this.slot || r[9] < 2 || r[10] !== 0) continue;
      const d = Math.hypot(r[1] / 100 - mx, r[2] / 100 - my);
      if (d < 1.9 && me[7] === 0 && this.random() < 0.25) {
        [tx, ty] = [r[1] / 100, r[2] / 100];
        dash = true;
      }
    }

    const moved = Math.hypot(mx - this.lastX, my - this.lastY);
    [this.lastX, this.lastY] = [mx, my];
    this.stuckFor = moved < 0.05 ? this.stuckFor + dt : 0;
    if (this.stuckFor > 0.25) {
      this.detour = (0.6 + this.random() * 0.5) * (this.random() < 0.5 ? -1 : 1);
      this.stuckFor = 0;
    }
    let a = Math.atan2(ty - my, tx - mx);
    if (Math.abs(this.detour) > 0.05) {
      a += Math.sign(this.detour) * 1.4;
      this.detour -= Math.sign(this.detour) * dt;
    }
    return { x: Math.cos(a), y: Math.sin(a), dash };
  }
}
