import type { WeaponId } from '../chaos/weapons.ts';
import { type CombatRules, HEALTH, RESPAWN } from '../chaos/settings.ts';

/**
 * Free-for-all, in numbers. Nothing in this folder knows about loot, rings or vans, and nothing outside it needs to know
 * about this. What each number is for, and what happened when it was something else, is in FREE_FOR_ALL.md.
 */
export const FFA = {
  health: HEALTH,
  /** Seconds out. */
  respawn: 3,
  /** Seconds of protection on arrival. Attacking ends it. */
  shield: 2,
  /** Seconds past the whistle that tied leaders get to settle it. After that they share it. */
  overtime: 60,
} as const;
export const LIMITS_FFA = [10, 15, 20, 25, 30] as const;
export type KillLimit = (typeof LIMITS_FFA)[number];
export const MINUTES_FFA = [180, 240, 300, 360, 480] as const;
export type MatchSeconds = (typeof MINUTES_FFA)[number];
/** How hard everything hits. 1.25 against 300 is nearly the same match as 1 against 240 (a cross still gives back 100), and no health bar has to be told. */
export const HITS_FFA = [1, 1.25, 1.5] as const;
export type HitsFfa = (typeof HITS_FFA)[number];
export const FFA_DEFAULT: { limit: KillLimit; seconds: MatchSeconds; hits: HitsFfa } = { limit: 20, seconds: 360, hits: 1 };

/**
 * What there is to pick up goes by how many are picking. Two people in a building stocked for eight are never short of
 * anything, and never get anywhere: whatever one of them does, the other one eats. `refill` is seconds before a platform
 * has something else on it, and `heal` is how many times longer than usual the pizza takes.
 */
export const crowd = (n: number): { refill: number; heal: number } => ({ refill: Math.max(9, 22 - 1.5 * n), heal: Math.max(1, Math.min(4, 8 / Math.max(1, n))) });

/** `wing` and `ammo` are the two things that are not as they are in Mayhem. FREE_FOR_ALL.md says why. */
export const FFA_RULES: CombatRules = { health: FFA.health, respawn: FFA.respawn, spawnShield: FFA.shield, damage: 1, grudges: false, wing: 12, ammo: 1.6, arcade: true };
/** Everybody at once is ten points for one button. Not here, until somebody has thought about it. */
export const FFA_OFF: readonly WeaponId[] = ['zerohour'];

/** How long somebody is out for, for whoever has to fill the time. */
export const outFor = (mode: string): number => (mode === 'ffa' ? FFA.respawn : RESPAWN);
