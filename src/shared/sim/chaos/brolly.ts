import { TICK_DT } from '../../constants.ts';
import { aloft, BUTTON } from '../movement.ts';
import { NOBODY } from './causes.ts';
import type { ActId } from '../round.ts';
import { kindCode } from './things.ts';
import { type DamageKind, weapon, weaponCode } from './weapons.ts';
import type { Blow, ChaosWorld, Fighter, Thing } from './world.ts';

const { atan2, sin, cos, abs, hypot, min, max, round } = Math;
const DT = TICK_DT;

export const BROLLY = {
  /** Seconds before it is open enough to matter, and how much of the way round counts as the front, each side. */
  opens: 0.08, front: 1.25,
  /** Up to this heavy, things are sent back where they came from. Heavier, it is you that moves. */
  light: 3.2,
  /** Damage that costs one rib, and the least that turns the whole thing inside out. */
  rib: 24, smash: 80,
  /** How much of a shove still gets to you, and how much of a bang's lift. The wind has it now. */
  push: 0.42, lift: 0.85,
} as const;
/** What it keeps off: anything that arrives. Not what you are standing in, and not the ground. */
const KEEPS: ReadonlySet<DamageKind> = new Set<DamageKind>(['slap', 'clang', 'crack', 'blast', 'vehicle', 'object', 'crush', 'bite']);

/**
 * An umbrella, held open. It does not care what is coming, only from where and how hard: light things go back, heavy ones push, and every
 * one of them costs it a rib or two. What it does to the way you fall is in movement.ts, so that your own screen knows as well.
 */
export class Brolly {
  constructor(private readonly world: ChaosWorld) {}

  /** One tick of somebody who might be holding one up. True while it is all they are doing. */
  work(f: Fighter, buttons: number): boolean {
    const able = f.hand && weapon(f.hand.id).secondary === 'shelter' && f.body.stun <= 0 && f.carry < 0 && f.dance <= 0;
    if (!able || !(buttons & BUTTON.alt) || f.swing || f.press > 0) {
      this.drop(f);
      return false;
    }
    if (f.shelter <= 0) {
      if (f.cool > 0) return false;
      f.decision = 'being careful';
      f.taunt = 0;
      this.tell('open', f);
    }
    f.shelter += DT;
    const falling = aloft(f.body) && f.body.vz < 0 && f.body.z - f.body.floor > 0.8;
    if (falling && !f.caughtWind) this.tell('catch', f);
    f.caughtWind = falling;
    return true;
  }
  drop(f: Fighter): void {
    if (f.shelter <= 0) return;
    f.shelter = 0;
    f.caughtWind = false;
    f.cool = max(f.cool, 0.1);
    this.tell('shut', f);
  }

  /** Is it between them and something going this way? */
  covers(f: Fighter, dx: number, dy: number): boolean {
    if (f.shelter < BROLLY.opens || !f.hand) return false;
    const off = atan2(-dy, -dx) - f.aim;
    return abs(atan2(sin(off), cos(off))) < BROLLY.front;
  }

  /** Something is about to hurt them. True if it is not. */
  takes(f: Fighter, h: Blow): boolean {
    const { world } = this;
    if (f.shelter < BROLLY.opens || !f.hand) return false;
    // A song hits like a wall, but it arrives from somewhere.
    if (!KEEPS.has(h.kind) && !(h.kind === 'wall' && world.causes.get(h.cause)?.what === 'mic')) return false;
    // From above is what it was made for.
    if (h.kind !== 'crush' && !this.covers(f, h.dx, h.dy)) return false;
    const smashed = h.amount >= BROLLY.smash;
    const left = this.wear(f, smashed ? Infinity : max(1, round(h.amount / BROLLY.rib)), h.amount);
    const b = f.body;
    const len = hypot(h.dx, h.dy) || 1;
    if (smashed) {
      // It did its best. Half of it still arrives.
      h.amount *= 0.5;
      h.knock *= 0.7;
      return false;
    }
    const v = min(10, h.knock * BROLLY.push * world.chaos.knockback * (left ? 1 : 1.5));
    b.vx += (h.dx / len) * v;
    b.vy += (h.dy / len) * v;
    if (h.kind === 'blast' && h.lift > 5) {
      // It was a very good umbrella for this.
      b.vz = max(b.vz, h.lift * BROLLY.lift);
      b.hop = true;
    }
    return true;
  }
  /** Something light, on its way in. True if it is now on its way out, and yours. */
  sends(f: Fighter, t: Thing): boolean {
    const { world } = this;
    const v = hypot(t.vx, t.vy);
    const falling = t.vz < -3 && t.z > f.body.z + 0.5;
    if (f.shelter < BROLLY.opens || t.spec.mass > BROLLY.light || t.held >= 0 || (v < 3 && !falling)) return false;
    if (!falling && !this.covers(f, t.vx, t.vy)) return false;
    const out = min(24, max(9, v * 0.95));
    t.vx = cos(f.aim) * out;
    t.vy = sin(f.aim) * out;
    t.vz = world.tricks.pitch(f, out) ?? (falling ? 5.5 : 2.4);
    if (t.flight > 0) t.flight = max(t.flight, 0.7);
    t.cause = world.note('bounce', 'umbrella', f.slot, world.causes.get(t.cause) ? t.cause : NOBODY, t.kind);
    Object.assign(t, { grace: 0.4, graceSlot: f.slot, dirty: true });
    f.decision = 'sending things back';
    this.tell('send', f, round(out * 100), kindCode(t.kind));
    this.wear(f, t.spec.mass > 0.5 ? 1 : 0, 0);
    return true;
  }
  /** Somebody's plunger, or a jet of water. It stops there. */
  stops(f: Fighter, dx: number, dy: number, cost = 1): boolean {
    if (!this.covers(f, dx, dy)) return false;
    this.wear(f, cost, 8);
    return true;
  }
  /** Returns whether there is any umbrella left. */
  private wear(f: Fighter, ribs: number, hard: number): boolean {
    const h = f.hand!;
    if (hard > 0) this.tell('block', f, round(hard));
    if (this.world.rules.arcade) return true;
    h.charges -= ribs;
    if (h.charges > 0) return true;
    f.hand = null;
    f.shelter = 0;
    f.cool = max(f.cool, 0.4);
    f.decision = 'holding what was an umbrella';
    this.tell('broke', f);
    return false;
  }
  private tell(s: ActId, f: Fighter, n?: number, o?: number): void {
    const { x, y, z } = f.body;
    this.world.emit({ k: 'act', s, w: weaponCode('umbrella'), p: f.slot, x: round(x * 100), y: round(y * 100), z: round(z * 100), ...(n === undefined ? {} : { n }), ...(o === undefined ? {} : { o }) });
  }
}
