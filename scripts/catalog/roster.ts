import { WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';

/**
 * What the owner wants to become of each item (27 December 2026). His words and the reasons are in WEAPON_ROSTER.md.
 * Documents only: nothing in the game reads this, and every item still works as it did.
 */
export type Plan = 'Always there' | 'Priority' | 'Optional, by map' | 'To be redesigned' | 'To be part of maps' | 'Retired';
export const ROSTER: Record<WeaponId, { plan: Plan; note: string }> = {
  wing: { plan: 'Always there', note: 'What you have when you have nothing. It stays' },
  magnum: { plan: 'Priority', note: 'Keep' },
  sniper: { plan: 'Priority', note: 'Keep' },
  aurum: { plan: 'Priority', note: 'Keep' },
  maul: { plan: 'Priority', note: 'Keep' },
  lance: { plan: 'Priority', note: 'Keep' },
  graviton: { plan: 'Priority', note: 'Keep' },
  bow: { plan: 'Priority', note: 'Keep' },
  comet: { plan: 'Priority', note: 'Keep' },
  piston: { plan: 'Priority', note: 'Keep' },
  bat: { plan: 'Priority', note: 'Keep' },
  pan: { plan: 'Priority', note: 'Keep' },
  plunger: { plan: 'Priority', note: 'Keep, ropes and all. In time, the look of a heavy industrial launcher' },
  label: { plan: 'Priority', note: 'Keep. A strong candidate for being found only in Dead Letter' },
  gunship: { plan: 'Optional, by map', note: 'Keep. Not in the first Dead Letter tests' },
  zerohour: { plan: 'Optional, by map', note: 'Keep. Not in the first Dead Letter tests' },
  aegis: { plan: 'To be redesigned', note: 'Into a personal shield battery. As it is, it is in the first Dead Letter tests' },
  duck: { plan: 'To be redesigned', note: 'Into **Huntsman**, a mechanical explosive that finds its own way to people' },
  drink: { plan: 'To be redesigned', note: 'Into **Overdrive**, a strong experimental stimulant' },
  umbrella: { plan: 'To be redesigned', note: 'Into a tactical riot shield' },
  veil: { plan: 'To be redesigned', note: 'Into an electronic camouflage module' },
  hive: { plan: 'To be redesigned', note: 'Into an aggressive swarm of very small drones' },
  chair: { plan: 'To be part of maps', note: 'Something to find where chairs are, and not something on a platform' },
  trolley: { plan: 'To be part of maps', note: 'Something to find where carts are, and not something on a platform' },
  eyes: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  balloons: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  disco: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  goose: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  button: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  mic: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
  soda: { plan: 'Retired', note: 'No more work of any kind. Code and assets stay' },
};
/** Ideas he has called off. The ids stay kept, so that nothing else is ever given one. */
export const CANCELLED: ReadonlySet<string> = new Set(['banana', 'soap', 'chicken', 'tornado', 'camera', 'swap', 'hole', 'abduct', 'refund', 'mother', 'gamble']);

/** What may turn up in the first Dead Letter greybox: the thirteen he wants most, and the shield as it is today. */
export const GREYBOX: readonly WeaponId[] = WEAPON_IDS.filter((id) => ROSTER[id].plan === 'Priority' || id === 'aegis');
/** The same thing, the way the game's own item switches want it: `rules.off`, or the switches in the room. */
export const GREYBOX_OFF: readonly WeaponId[] = WEAPON_IDS.filter((id) => id !== 'wing' && !GREYBOX.includes(id));
