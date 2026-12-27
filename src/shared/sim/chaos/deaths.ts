import type { Rng } from '../rng.ts';
import { serious, type DamageKind } from './weapons.ts';

/** How often a way to go comes up. Weapons have tiers of their own. */
type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'mythical';

/** Percent. Change these to taste; they do not need to add up to 100. */
export const DEATH_RARITY: Record<Rarity, number> = { common: 70, uncommon: 20, rare: 8, legendary: 1.9, mythical: 0.1 };
const ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'legendary', 'mythical'];

/** What the picker knows about a death. */
export interface DeathScene {
  kind: DamageKind;
  what: string;
  self: boolean;
  speed: number;
  chain: number;
  airborne: boolean;
}
export interface DeathAnim {
  id: string;
  rarity: Rarity;
  weight: number;
  /** Damage kinds it suits. Omitted means any. */
  fits?: readonly DamageKind[];
  when?(s: DeathScene): boolean;
}

/**
 * Drawings live in the client (`render/deaths.ts`), one per id. This list only
 * decides which one plays, so every screen shows the same end. None of them
 * can delay a respawn: the body on the ground is a separate little film.
 */
export const DEATHS: readonly DeathAnim[] = [
  { id: 'pancake', rarity: 'common', weight: 10, fits: ['vehicle'] },
  { id: 'accordion', rarity: 'common', weight: 10, fits: ['crush'] },
  { id: 'accordion', rarity: 'common', weight: 3, fits: ['object'], when: (s) => s.speed > 9 },
  { id: 'blinkers', rarity: 'common', weight: 10, fits: ['blast'] },
  { id: 'horizon', rarity: 'common', weight: 10, fits: ['crack'] },
  { id: 'timber', rarity: 'common', weight: 10, fits: ['clang', 'slap', 'bite', 'object'] },
  { id: 'corkscrew', rarity: 'common', weight: 8, fits: ['clang', 'slap', 'object', 'bite'] },
  { id: 'splat', rarity: 'common', weight: 10, fits: ['wall'] },
  { id: 'skeleton', rarity: 'common', weight: 10, fits: ['shock'] },
  { id: 'toast', rarity: 'common', weight: 10, fits: ['burn'] },
  { id: 'cliff', rarity: 'common', weight: 10, fits: ['edge'] },

  { id: 'regret', rarity: 'uncommon', weight: 14, fits: ['blast'], when: (s) => s.self },
  { id: 'toast', rarity: 'uncommon', weight: 6, fits: ['blast'] },
  { id: 'horizon', rarity: 'uncommon', weight: 6, when: (s) => s.speed > 15 },
  { id: 'deflate', rarity: 'uncommon', weight: 7, fits: ['clang', 'crack', 'slap', 'object', 'bite', 'wall', 'edge'] },
  { id: 'soul', rarity: 'uncommon', weight: 5, fits: ['clang', 'crack', 'object', 'slap', 'bite', 'wall', 'shock', 'vehicle', 'crush'] },

  { id: 'lens', rarity: 'rare', weight: 9, when: (s) => s.speed > 9 && s.kind !== 'edge' },
  { id: 'rotisserie', rarity: 'rare', weight: 8, fits: ['blast', 'burn', 'shock'] },
  { id: 'chalk', rarity: 'rare', weight: 6 },

  { id: 'abduction', rarity: 'legendary', weight: 6 },
  { id: 'constellation', rarity: 'mythical', weight: 1 },
];

export function pickDeath(scene: DeathScene, rng: Rng, rareness = 1): DeathAnim {
  // Down, or a long way off. The rest of these are for the rest of the street.
  if (serious(scene.what)) return DEATHS.find((d) => d.id === (scene.speed > 13 || scene.kind === 'blast' ? 'horizon' : 'timber'))!;
  const fits = (d: DeathAnim) => (!d.fits || d.fits.includes(scene.kind)) && (!d.when || d.when(scene));
  const odds = (r: Rarity) => DEATH_RARITY[r] * (r === 'common' ? 1 : rareness);
  let roll = rng() * ORDER.reduce((n, r) => n + odds(r), 0);
  let i = ORDER.findIndex((r) => (roll -= odds(r)) < 0);
  if (i < 0) i = 0;
  // Nothing that rare suits this death, so settle for something less special.
  for (; i >= 0; i--) {
    const pool = DEATHS.filter((d) => d.rarity === ORDER[i] && fits(d));
    if (!pool.length) continue;
    let w = rng() * pool.reduce((n, d) => n + d.weight, 0);
    return pool.find((d) => (w -= d.weight) < 0) ?? pool[0]!;
  }
  return DEATHS.find((d) => d.id === 'timber')!;
}
