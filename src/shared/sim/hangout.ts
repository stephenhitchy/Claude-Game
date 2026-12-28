import { TICK_DT, TICK_HZ } from '../constants.ts';
import type { MapId } from './chaos/maps.ts';
import { CHAOS, MAYHEM_RULES } from './chaos/settings.ts';
import { DOORSTEP } from './homes.ts';
import { Mayhem } from './mayhem.ts';
import { busy, type Input } from './movement.ts';
import type { WeaponId } from './chaos/weapons.ts';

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
  /** People who are always here. Their fidgeting keeps nobody awake. */
  regulars: ReadonlySet<number> = new Set();

  constructor(o: { slots: number[]; seed: number; map?: MapId; flap?: boolean; off?: readonly WeaponId[]; arcade?: boolean }) {
    super({ seconds: Infinity, map: o.map, slots: o.slots, seed: o.seed, chaos: { ...CHAOS.party.settings, events: 0, weirdness: 0 }, humor: 'clean', rules: { ...MAYHEM_RULES, respawn: 1.6, spawns: DOORSTEP, weapons: 3, supply: 'generous', luck: 0.3, flap: o.flap, off: o.off, ...(o.arcade ? { arcade: true } : {}) } });
    this.world.machines.asleep = true;
    if (this.world.machines.claw) this.world.machines.claw.t = Infinity;
    if (this.world.machines.ball) this.world.machines.ball.swing = 0;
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
    this.quiet = [...inputs].some(([slot, i]) => !this.regulars.has(slot) && busy(i)) ? 0 : this.quiet + 1;
    for (const f of this.world.fighters.values()) if (f.dead <= 0) f.hp = this.world.rules.health;
    if ((this.sweepIn -= TICK_DT) > 0) return;
    this.sweepIn = SWEEP;
    this.world.tidy();
  }

  protected override tickLoot(): void {}
  protected override spawnLoot(): void {}
  /** The machines out here are empty. */
  protected override scatter(): void {}
}
