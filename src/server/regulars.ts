import { TICK_DT } from '../shared/constants.ts';
import type { Look } from '../shared/looks.ts';
import { Bot, type Lying } from '../shared/sim/bot.ts';
import { Hangout } from '../shared/sim/hangout.ts';
import { homeOf } from '../shared/sim/homes.ts';
import { Loiterer } from '../shared/sim/loiter.ts';
import { PAD } from '../shared/sim/chaos/pads.ts';
import { type Toy, toysOf } from '../shared/sim/chaos/toys.ts';
import { FreeForAll } from '../shared/sim/ffa/round.ts';
import { Hunter } from '../shared/sim/ffa/hunter.ts';
import { Mayhem } from '../shared/sim/mayhem.ts';
import { sees } from '../shared/sim/sight.ts';
import type { Input } from '../shared/sim/movement.ts';
import type { Nav } from '../shared/sim/nav.ts';
import type { Round, RoundSnapshot } from '../shared/sim/round.ts';

/**
 * The regulars. Owls who are always outside The Roost, so nobody has to
 * practise on an empty street. The host asks for them, they are always ready,
 * and one leaves whenever a real person wants the place.
 *
 * Colours are only a preference. People choose first.
 */
export const REGULARS: ReadonlyArray<{ name: string; look: Look }> = [
  { name: 'Dizzy', look: { bird: 'pablo', color: 'amber', hat: 'none' } },
  { name: 'Mabel', look: { bird: 'mochi', color: 'sky', hat: 'none' } },
  { name: 'Turbo', look: { bird: 'vex', color: 'lime', hat: 'shades' } },
  { name: 'Pickles', look: { bird: 'kevin', color: 'tomato', hat: 'none' } },
  { name: 'Sal', look: { bird: 'tony', color: 'mint', hat: 'none' } },
  { name: 'Gus', look: { bird: 'greg', color: 'slate', hat: 'beanie' } },
  { name: 'Waffles', look: { bird: 'win98', color: 'violet', hat: 'party' } },
];
/** Reactions a bit worse than a person's. They have been here a while. */
const TIPSY = 1.5;

/** What one of them would see if it had a screen. It gets nothing a player does not. */
export interface Sight {
  snap: RoundSnapshot;
  loot: NonNullable<RoundSnapshot['l']>;
  gear: readonly Lying[];
  ways: Nav | null;
  toys: readonly Toy[];
}
export function sightOf(round: Round, snap: RoundSnapshot, loot: Sight['loot']): Sight {
  const played = round instanceof Mayhem || round instanceof FreeForAll;
  const gear = played ? [...round.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const) : [];
  return { snap, loot, gear, ways: played ? round.world.ways : null, toys: played ? toysOf(round.world.map) : [] };
}

export class Regular {
  private bot: Bot | null = null;
  private idler: Loiterer | null = null;

  /** A new street, or a new night on the old one. */
  settle(slot: number, round: Round, everybody: ReadonlyArray<{ slot: number; look: Look }>): void {
    const waiting = round instanceof Hangout;
    this.idler = waiting ? new Loiterer(slot, homeOf(slot, everybody)) : null;
    if (round instanceof FreeForAll) {
      // It is told what is behind what, and nothing else that is not on a screen.
      const { world } = round;
      const about = (x: number, y: number) => world.underfoot(x, y);
      const hunter = (this.bot = new Hunter(slot, (a, b) => sees(about, a, b), Math.random, TIPSY));
      hunter.pads = world.map.pads.map(([x, y, z = 0]) => [x, y, z + PAD.item.h] as const);
    } else this.bot = waiting ? null : new Bot(slot, Math.random, undefined, TIPSY);
  }
  think(see: Sight): Input | null {
    if (this.idler) return this.idler.think(see.snap, TICK_DT);
    return this.bot?.think(see.snap, see.loot, TICK_DT, see.gear, see.ways, see.toys) ?? null;
  }
}
