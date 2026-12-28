import type { Solid } from '../arena.ts';
import { bottomOf, outside, topOf } from '../ground.ts';
import { type ThingKind, thingSpec } from './things.ts';
import { weapon, type WeaponId } from './weapons.ts';

/**
 * What there is to take, and which one of them a wing goes to. The server asks when somebody presses E and the screen asks
 * every frame, so that what it says and what happens cannot be two different things. Free-for-all only: Mayhem picks things up
 * the way it always has (`pickup` in world.ts).
 */
export const TAKE = {
  /** With E: this far, and half as wide again as the thing itself. As far as a wing goes for anything else. */
  arm: 1.15,
  /** Without it, for somebody with nothing in that wing who walks over one. */
  near: 0.95,
  /** Up or down, with E and without. */
  up: 1, step: 0.5,
  /** Seconds that something put down, or let go of by dying, is there for. The last one of them it spends fading. */
  lasts: 4, fades: 1,
  /** Seconds before anybody can have it. Two taps are a tap, and whoever was too late for the good one does not get the old one instead. */
  settles: 0.3,
  /** Seconds before the same owl's E means anything again. */
  again: 0.35,
  /** Faster than this and it is still arriving. */
  still: 3,
} as const;

/** One of whatever is lying about. */
interface Lying {
  kind: ThingKind;
  x: number;
  y: number;
  z: number;
}
/** What has to be true of it as well. `loose` is how many seconds it has left, or null if nobody is counting. */
export interface Standing {
  /** Nobody has it, it is not going anywhere, and it is not about to go off. */
  free: boolean;
  charges: number;
  giant: boolean;
  loose: number | null;
}
export interface Hand {
  id: WeaponId;
  charges: number;
  giant: boolean;
}
export interface Taker extends Omit<Lying, 'kind'> {
  hand: Hand | null;
  item: Hand | null;
}

/** Walls, floors and windows between a wing and what it is reaching for. Not lamp posts, and not what the thing is lying on. */
export function clear(about: (x: number, y: number) => readonly Solid[], a: Omit<Lying, 'kind'>, b: Omit<Lying, 'kind'>): boolean {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z + 0.3 - (a.z + 0.55)];
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.1));
  for (let i = 1; i < n; i++) {
    const [x, y, z] = [a.x + (dx * i) / n, a.y + (dy * i) / n, a.z + 0.55 + (dz * i) / n];
    for (const s of about(x, y)) {
      if (s.pit || (s.kind === 'circle' ? s.r <= 0.7 : Math.max(s.w, s.d) <= 1.1)) continue;
      if (outside(s, x, y) <= 0 && bottomOf(s) < z && topOf(s, x, y) > z) return false;
    }
  }
  return true;
}

/**
 * The nearest one that can be had, or null. `yet` is when there is only something that has just been put down: E is for that,
 * and not for the dustbin next to it. `asked` is somebody pressing E, who may have their wings full. Without it, only something
 * for a wing that has nothing in it.
 */
export function reachFor<T extends Lying>(things: Iterable<T>, me: Taker, asked: boolean, about: (x: number, y: number) => readonly Solid[], of: (t: T) => Standing): { best: T | null; yet: boolean } {
  let best: T | null = null;
  let near = Infinity;
  let yet = false;
  for (const t of things) {
    const spec = thingSpec(t.kind);
    if (!spec.weapon || Math.abs(t.z - me.z) > (asked ? TAKE.up : TAKE.step)) continue;
    const mine = weapon(spec.weapon).slot === 'item' ? me.item : me.hand;
    if (!asked && mine) continue;
    let d = Math.hypot(t.x - me.x, t.y - me.y);
    if (d >= (asked ? TAKE.arm + spec.radius * 0.5 : TAKE.near)) continue;
    const it = of(t);
    if (!it.free || (it.charges <= 0 && weapon(spec.weapon).secondary === 'throw')) continue;
    // No better than the one they have got. Only if there is nothing else.
    if (mine && mine.id === spec.weapon && it.charges <= mine.charges && it.giant === mine.giant) d += 10;
    if (d >= near || !clear(about, me, t)) continue;
    if (it.loose !== null && it.loose > TAKE.lasts - TAKE.settles) {
      yet = true;
      continue;
    }
    [near, best] = [d, t];
  }
  return { best, yet };
}
