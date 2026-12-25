import { ARENA } from './arena.ts';
import { VAN, VAN_PHASE } from './chaos/van.ts';
import { weaponFromCode, type WeaponId } from './chaos/weapons.ts';
import { BUTTON, type Input } from './movement.ts';
import type { RoundSnapshot } from './round.ts';

/**
 * A simple owl brain that sees only what a player's screen shows. Used by the
 * title-screen demo, the load test, `npm run bots` and the regulars that a host
 * can invite (server/regulars.ts).
 */
export class Bot {
  private stuckFor = 0;
  private lastX = 0;
  private lastY = 0;
  private detour = 0;
  /** Standing in a ring on purpose, not stuck. */
  private holding = false;
  constructor(
    private readonly slot: number,
    private readonly random: () => number = Math.random,
    /** Limits which loot interests this bot, e.g. to keep the demo on screen. */
    private readonly likes: (x: number, y: number) => boolean = () => true,
    /** 1 is as sharp as it gets. More is slower between swings and worse at aiming. */
    private readonly tipsy = 1,
  ) {}

  /** `gear` is where weapons are lying, in tiles. Only Mayhem has any. */
  think(snap: RoundSnapshot, loot: NonNullable<RoundSnapshot['l']>, dt: number, gear: ReadonlyArray<readonly [number, number]> = []): Input {
    const input = this.forage(snap, loot, dt, gear);
    return snap.q ? this.rob(this.fight(input, snap), snap) : input;
  }

  /** Nobody to hit, and a van full of money right there. */
  private rob(input: Input, snap: RoundSnapshot): Input {
    const van = this.van(snap);
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!van || !me || this.cool > 0 || Math.hypot(van[0] - me[1] / 100, van[1] - me[2] / 100) > 1.1) return input;
    this.cool = 7 + Math.floor(this.random() * 9);
    return { ...input, aim: Math.atan2(snap.v![2] / 100 - me[2] / 100, van[0] - me[1] / 100), buttons: BUTTON.attack };
  }
  /** The nearest part of the van while it is stuck, if this bot is the type. */
  private van(snap: RoundSnapshot): readonly [number, number] | null {
    const v = snap.v;
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!v || !me || v[0] !== VAN_PHASE.stopped || (this.slot * 3 + Math.round(v[1])) % 10 > 6) return null;
    const [x, y] = [v[1] / 100, v[2] / 100];
    return [Math.max(x - VAN.w / 2, Math.min(me[1] / 100, x + VAN.w / 2)), Math.max(y - VAN.d / 2, Math.min(me[2] / 100, y + VAN.d / 2))];
  }

  private cool = 0;
  /** Swing at whoever is close, throw ducks at whoever is not. */
  private fight(input: Input, snap: RoundSnapshot): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    const my = snap.q!.find((r) => r[0] === this.slot);
    if (!me || !my || my[9] > 0) return { x: 0, y: 0, dash: false };
    this.cool--;
    let near = Infinity;
    let aim = Math.atan2(input.y, input.x);
    for (const r of snap.p) {
      const q = snap.q!.find((c) => c[0] === r[0]);
      if (r[0] === this.slot || r[10] !== 0 || !q || q[9] > 0) continue;
      const dx = (r[1] - me[1]) / 100;
      const dy = (r[2] - me[2]) / 100;
      const d = Math.hypot(dx, dy);
      if (d < near) {
        near = d;
        // Lead the target, badly.
        aim = Math.atan2(dy + (r[4] / 100) * d * 0.05, dx + (r[3] / 100) * d * 0.05) + (this.random() - 0.5) * 0.35 * this.tipsy;
      }
    }
    const w = weaponFromCode(my[4]);
    let buttons = 0;
    if (this.cool <= 0) {
      const full = (my[10] ?? -1) >= 0;
      if (full ? near < 7.5 : my[1] > 110 ? near < 3.6 : this.tempted(w, near)) buttons |= BUTTON.attack;
      // Nothing to hand. Something will be.
      else if (!full && !w && this.random() < 0.05) buttons |= BUTTON.interact;
      else if ((w === 'pan' || w === 'duck') && near > 3 && near < 7 && this.random() < 0.06) buttons |= BUTTON.alt;
      if (my[6] > 0 && this.random() < 0.05) buttons |= BUTTON.item;
      if (this.random() < 0.002) buttons |= BUTTON.taunt;
      if (buttons) this.cool = Math.round((6 + Math.floor(this.random() * 14)) * this.tipsy);
    }
    return { ...input, dash: input.dash && this.random() < 0.3, aim, buttons };
  }

  /** Is anybody the right distance away for this? */
  private tempted(w: WeaponId | null, near: number): boolean {
    switch (w) {
      case 'duck':
      case 'soda':
        return near > 2.5 && near < 8;
      case 'disco':
        return near > 1.5 && near < 6;
      case 'plunger':
        return near > 2 && near < 7.5;
      case 'mic':
        return near < 4.4;
      case 'eyes':
        return near < 9 && this.random() < 0.12;
      case 'bat':
        return near < 2;
      default:
        return near < 1.7;
    }
  }

  private forage(snap: RoundSnapshot, loot: NonNullable<RoundSnapshot['l']>, dt: number, gear: ReadonlyArray<readonly [number, number]>): Input {
    const me = snap.p.find((r) => r[0] === this.slot);
    if (!me) return { x: 0, y: 0, dash: false };
    const [mx, my2] = [me[1] / 100, me[2] / 100];

    let tx = ARENA.w / 3;
    let ty = 3.6;
    let best = Infinity;
    for (const l of loot) {
      const [x, y] = [l[1] / 100, l[2] / 100];
      if (!this.likes(x, y)) continue;
      const d = Math.hypot(x - mx, y - my2) / l[3];
      if (d < best) [best, tx, ty] = [d, x, y];
    }
    const my = snap.q?.find((r) => r[0] === this.slot);
    if (my && !my[4]) {
      for (const [x, y] of gear) {
        const d = Math.hypot(x - mx, y - my2) * 0.6;
        if (this.likes(x, y) && d < best) [best, tx, ty] = [d, x, y];
      }
    }
    // Most of them cannot resist a ring. The rest know what happens to owls in rings.
    this.holding = false;
    const prize = snap.w;
    if (prize && (prize[0] * 7 + this.slot * 3) % 10 < 7) {
      const [x, y] = [prize[1] / 100, prize[2] / 100];
      const d = Math.hypot(x - mx, y - my2);
      if (this.likes(x, y) && d / prize[3] < best) {
        [best, tx, ty] = [d / prize[3], x, y];
        this.holding = d < 0.9;
      }
    }
    const van = this.van(snap);
    if (van) {
      const d = Math.hypot(van[0] - mx, van[1] - my2);
      if (this.likes(van[0], van[1]) && d / 6 < best) {
        [best, tx, ty] = [d / 6, van[0], van[1]];
        this.holding = d < 0.75;
      }
    }
    // Now and then, someone rich and close is more tempting than loot on the ground.
    let dash = false;
    for (const r of snap.p) {
      if (r[0] === this.slot || r[9] < 2 || r[10] !== 0) continue;
      const d = Math.hypot(r[1] / 100 - mx, r[2] / 100 - my2);
      if (d < 1.9 && me[7] === 0 && this.random() < 0.25) {
        [tx, ty] = [r[1] / 100, r[2] / 100];
        dash = true;
      }
    }

    const moved = Math.hypot(mx - this.lastX, my2 - this.lastY);
    [this.lastX, this.lastY] = [mx, my2];
    this.stuckFor = moved < 0.05 && !this.holding ? this.stuckFor + dt : 0;
    if (this.stuckFor > 0.25) {
      this.detour = (0.6 + this.random() * 0.5) * (this.random() < 0.5 ? -1 : 1);
      this.stuckFor = 0;
    }
    let a = Math.atan2(ty - my2, tx - mx);
    if (Math.abs(this.detour) > 0.05) {
      a += Math.sign(this.detour) * 1.4;
      this.detour -= Math.sign(this.detour) * dt;
    }
    const pace = this.holding ? 0.25 : 1;
    return { x: Math.cos(a) * pace, y: Math.sin(a) * pace, dash };
  }
}
