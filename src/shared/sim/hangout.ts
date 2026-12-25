import { TICK_DT, TICK_HZ } from '../constants.ts';
import { CHAOS, MAYHEM_RULES } from './chaos/settings.ts';
import { Mayhem } from './mayhem.ts';
import type { Input } from './movement.ts';

/** On the pavement outside The Roost, off the road. Close enough to talk, far enough to swing. */
export const DOORSTEP: ReadonlyArray<readonly [number, number]> = [
  [2.9, 2.8], [1.8, 3.6], [4.3, 2.2], [3, 3.95], [4.3, 3.4], [1.8, 2.4], [4.5, 4.6], [2.2, 4.8],
];
/** With nobody touching anything for this long, the street stops until somebody does. */
const NAP_AFTER = 120 * TICK_HZ;
/** Seconds between things being put back where they belong. */
const SWEEP = 3.5;

/**
 * The lobby. It is the same street with the same physics as a round, so
 * waiting is also practice, but there is no loot, no clock and no score, and
 * getting hurt never adds up. Anything broken is quietly put back.
 */
export class Hangout extends Mayhem {
  private quiet = 0;
  private sweepIn = SWEEP;

  constructor(o: { slots: number[]; seed: number }) {
    super({ seconds: Infinity, slots: o.slots, seed: o.seed, chaos: { ...CHAOS.party.settings, events: 0 }, humor: 'clean', rules: { ...MAYHEM_RULES, respawn: 1.6, spawns: DOORSTEP } });
  }

  /** Nothing is happening and nobody is asking for anything. */
  get napping(): boolean {
    return this.quiet >= NAP_AFTER && !this.world.taxi;
  }
  wake(): void {
    this.quiet = 0;
  }
  override addPlayer(slot: number): void {
    super.addPlayer(slot);
    this.wake();
  }

  override tick(inputs: ReadonlyMap<number, Input>): void {
    super.tick(inputs);
    this.quiet = [...inputs.values()].some(busy) ? 0 : this.quiet + 1;
    for (const f of this.world.fighters.values()) if (f.dead <= 0) f.hp = this.world.rules.health;
    if ((this.sweepIn -= TICK_DT) > 0) return;
    this.sweepIn = SWEEP;
    this.world.tidy();
  }

  protected override tickLoot(): void {}
  protected override spawnLoot(): void {}
}

/** Somebody is actually doing something, as opposed to standing there being an owl. */
export const busy = (i: Input): boolean => i.x !== 0 || i.y !== 0 || i.dash || !!i.buttons;
