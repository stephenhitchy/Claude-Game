import { type MapId, roomFor } from '../chaos/maps.ts';
import type { CombatRules, Stock, Tuning } from '../chaos/settings.ts';
import { WEAPON_IDS, type WeaponId } from '../chaos/weapons.ts';

/**
 * Things being tried, and nothing else. A trial is picked by a host, on purpose, or by `npm run lab`. With none picked, which
 * is how every room starts, not one number in the game is different. Why each of these is what it is, and what happened, is
 * in COMBAT_C1.md.
 */

/** The owner's fourteen for Dead Letter's greybox, and the bare wing, which is always there (WEAPON_ROSTER.md, pull request 33). */
export const ROSTER: readonly WeaponId[] = ['magnum', 'sniper', 'aurum', 'maul', 'lance', 'graviton', 'bow', 'comet', 'piston', 'bat', 'pan', 'plunger', 'label', 'aegis'];
/** The same, as the item switches put it: everything that is off. */
export const ROSTER_OFF: readonly WeaponId[] = WEAPON_IDS.filter((id) => id !== 'wing' && !ROSTER.includes(id));

/** The ones people should be afraid of. */
export const POWER: readonly WeaponId[] = ['lance', 'sniper', 'maul'];

/** Harder hits from what ought to hit hard, and nothing else touched. */
const HEAVY: Tuning = {
  damage: { lance: 225, magnum: 75 },
  airborne: { sniper: 1.5 },
  maul: { direct: 120, plunge: 210 },
  stuck: 105,
  thrown: { from: 1, per: 0.22, most: 230 },
};

export const TRIAL_IDS = ['none', 'heavy', 'well'] as const;
export type TrialId = (typeof TRIAL_IDS)[number];
export interface Trial {
  name: string;
  blurb: string;
  tuning?: Tuning;
  stock?: Stock;
}
export const TRIALS: Record<TrialId, Trial> = {
  none: { name: 'As they are', blurb: 'Every weapon as it has always been.' },
  heavy: { name: 'Heavy', blurb: 'The frightening ones are more frightening. Nothing else is any different.', tuning: HEAVY },
  well: { name: 'Heavy, from the Well', blurb: 'Heavy, and the Sunlance, Longwatch and Thunder Maul only turn up on the gold platform in the middle.', tuning: HEAVY, stock: { premium: POWER, ordinary: ROSTER.filter((id) => !POWER.includes(id)) } },
};
/** The fourteen, and whatever this trial changes. For films and tests: a room goes by its own switches. */
export const trialRules = (id: TrialId): Partial<CombatRules> => {
  const { tuning, stock } = TRIALS[id];
  return { off: ROSTER_OFF, ...(tuning ? { tuning } : {}), ...(stock ? { stock } : {}) };
};

/**
 * How many platforms, and how soon they fill again. Dead Letter only, and only with Balanced supply, because that is the one
 * this is measured against. The gold one keeps its own time in all four. What each did is in COMBAT_C2.md, under C2B.
 */
export const SHELF_IDS = ['usual', 'quick', 'more', 'both'] as const;
export type ShelfId = (typeof SHELF_IDS)[number];
export interface Shelf {
  name: string;
  blurb: string;
  /** The two spare platforms are out. */
  spare: boolean;
  /** Seconds for an ordinary one, however many people there are. Without it, it goes by how many there are, as always. */
  quick?: number;
}
export const SHELVES: Record<ShelfId, Shelf> = {
  usual: { name: 'As they are', blurb: 'Five platforms and the gold one. With four of you, a platform fills again after 16 seconds.', spare: false },
  quick: { name: 'Quicker', blurb: 'The same places, filled again after 9 seconds. The gold one takes as long as ever.', spare: false, quick: 9 },
  more: { name: 'Two more', blurb: 'One more in the workshop and one in customs. They all fill as fast as they always did.', spare: true },
  both: { name: 'Two more, and quicker', blurb: 'The workshop, customs, and 9 seconds. The gold one takes as long as ever.', spare: true, quick: 9 },
};
/** What a room gets for having asked. Nothing at all anywhere that has no spare platforms. */
export const shelvesAt = (map: MapId, id: ShelfId): Shelf => SHELVES[roomFor(map) ? id : 'usual'];

/**
 * Everything the owner asked to have on for a match with friends, in one press: Dead Letter, the fourteen, first to ten in six
 * minutes, the trial that COMBAT_C1.md recommends and the platforms that COMBAT_C2.md does. It is a set of ordinary room settings, and any of them can be changed after.
 */
export const PLAYTEST = {
  mode: 'ffa', map: 'deadletter', chaos: 'party', tweaks: {}, flap: true, supply: 'balanced', off: [...ROSTER_OFF], limit: 10, match: 360, hits: 1, trial: 'well', shelves: 'more',
} as const satisfies { trial: TrialId; shelves: ShelfId } & Record<string, unknown>;
