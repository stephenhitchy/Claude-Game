import type { SupplyId } from './supply.ts';
import type { WeaponId } from './weapons.ts';

/**
 * How silly a round is allowed to get. The host picks a preset and may adjust
 * single values. Every number here changes the simulation, so it travels with
 * the room and is validated on the server.
 */
export interface ChaosSettings {
  gravity: number;
  knockback: number;
  projectileSpeed: number;
  /** How many surfaces a thrown weapon bounces off before it gives up. */
  ricochets: number;
  /** How much punishment props take before they break. */
  toughness: number;
  blastRadius: number;
  /** 0-1: better deliveries, more Questionable Decisions, more mutated weapons. */
  weirdness: number;
  /** 0-1: how often a questionable weapon turns on its owner. */
  malfunction: number;
  /** Damage you do to yourself. Stands in for friendly fire until teams exist. */
  selfDamage: number;
  /** Multiplies the odds of uncommon and rarer death animations. */
  rareDeaths: number;
  /** Things that happen to the whole street, per minute. */
  events: number;
  /** The big ones, in a two-minute round. See shows.ts. */
  shows: number;
}

export const CHAOS_IDS = ['competitive', 'party', 'chaos', 'wth'] as const;
export type ChaosId = (typeof CHAOS_IDS)[number];

export const CHAOS: Record<ChaosId, { name: string; blurb: string; settings: ChaosSettings }> = {
  competitive: {
    name: 'Competitive',
    blurb: 'Predictable fights. No surprises.',
    settings: { gravity: 1, knockback: 1, projectileSpeed: 1, ricochets: 2, toughness: 1.3, blastRadius: 0.9, weirdness: 0, malfunction: 0, selfDamage: 1, rareDeaths: 1, events: 0, shows: 0 },
  },
  party: {
    name: 'Party',
    blurb: 'Fair, but the street has opinions.',
    settings: { gravity: 1, knockback: 1.15, projectileSpeed: 1, ricochets: 3, toughness: 1, blastRadius: 1, weirdness: 0.14, malfunction: 0.08, selfDamage: 1, rareDeaths: 1, events: 1, shows: 2 },
  },
  chaos: {
    name: 'Absolute Chaos',
    blurb: 'Everything breaks. Everyone flies.',
    settings: { gravity: 0.85, knockback: 1.5, projectileSpeed: 1.2, ricochets: 5, toughness: 0.7, blastRadius: 1.3, weirdness: 0.28, malfunction: 0.16, selfDamage: 1, rareDeaths: 2.5, events: 3, shows: 3 },
  },
  wth: {
    name: 'What The Hell',
    blurb: 'Physics has left the building.',
    settings: { gravity: 0.55, knockback: 2.1, projectileSpeed: 1.4, ricochets: 8, toughness: 0.45, blastRadius: 1.6, weirdness: 0.5, malfunction: 0.3, selfDamage: 1, rareDeaths: 6, events: 6, shows: 4 },
  },
};

/** Ranges for the host's sliders, and the limits the server enforces. */
export const CHAOS_RANGES: Record<keyof ChaosSettings, { name: string; min: number; max: number; step: number }> = {
  gravity: { name: 'Gravity', min: 0.3, max: 2, step: 0.05 },
  knockback: { name: 'Knockback', min: 0.5, max: 2.5, step: 0.05 },
  projectileSpeed: { name: 'Throw speed', min: 0.6, max: 1.6, step: 0.05 },
  ricochets: { name: 'Ricochets', min: 0, max: 10, step: 1 },
  toughness: { name: 'Prop toughness', min: 0.3, max: 2, step: 0.05 },
  blastRadius: { name: 'Blast size', min: 0.5, max: 1.8, step: 0.05 },
  weirdness: { name: 'Weird weapons', min: 0, max: 1, step: 0.02 },
  malfunction: { name: 'Malfunctions', min: 0, max: 0.6, step: 0.02 },
  selfDamage: { name: 'Self damage', min: 0, max: 2, step: 0.1 },
  rareDeaths: { name: 'Rare deaths', min: 0, max: 10, step: 0.5 },
  events: { name: 'Street events a minute', min: 0, max: 10, step: 1 },
  shows: { name: 'Big events a round', min: 0, max: 5, step: 1 },
};
export const CHAOS_KEYS = Object.keys(CHAOS_RANGES) as Array<keyof ChaosSettings>;

/** Hard ceilings. No setting can raise these, so no reaction can run forever. */
export const LIMITS = {
  /** Things that can turn up during a round, on top of whatever the street starts with. */
  extras: 38,
  zones: 14,
  /** Tiles per second, for anything. */
  speed: 30,
  /** Upward speed for an owl. Ten tiles, if nothing is in the way. */
  launch: 21,
  /** Links in one chain. Past this, objects still move but stop causing more. */
  chainDepth: 12,
  blastsPerTick: 4,
  hitsPerTick: 24,
  causes: 512,
  deathRecords: 80,
  eventsPerSnapshot: 48,
} as const;

/** What a fresh owl has. Plenty: being knocked out costs ten seconds, so it should take some doing. */
export const HEALTH = 300;
/** Seconds out, all of them spent watching how it happened. */
export const RESPAWN = 10;

/**
 * What some weapons are worth, in place of what weapons.ts says. **For trying things.** Nothing in the game sets it unless
 * a host has picked a trial (ffa/trials.ts), and with nothing set every number is the one it always was.
 */
export interface Tuning {
  /** What one hit takes off, before anything else is done to it. */
  damage?: Partial<Record<WeaponId, number>>;
  /** A gun that hits harder when they are off the ground: how much harder. */
  airborne?: Partial<Record<WeaponId, number>>;
  /** The Thunder Maul, right underneath it, and the same from above. It is worth what it was everywhere else. */
  maul?: { direct: number; plunge: number };
  /** The Comet Charge, on top of the blast, for whoever is wearing it. */
  stuck?: number;
  /** What a Graviton Caster throws: more for every bit of weight over `from`, and the most there is. */
  thrown?: { from: number; per: number; most: number };
  /** How many times as many goes at it, in place of the `ammo` that everything else gets. */
  ammo?: Partial<Record<WeaponId, number>>;
}
/** What platforms may hand out, if not anything that is switched on. */
export interface Stock {
  /** The good platform, and all the others. */
  premium?: readonly WeaponId[];
  ordinary?: readonly WeaponId[];
  /** The most of one of these there may be, on platforms and in people's wings together. */
  atOnce?: Partial<Record<WeaponId, number>>;
}

/** Health and dying. Modes can hand the world different rules. */
export interface CombatRules {
  health: number;
  /** Seconds between dying and being back on the street. */
  respawn: number;
  /** Seconds of protection after respawning. Attacking ends it early. */
  spawnShield: number;
  damage: number;
  /** Where people appear, if not all over the street. */
  spawns?: ReadonlyArray<readonly [x: number, y: number, z?: number]>;
  /** The most weapons lying about at once, if not decided by the crowd. */
  weapons?: number;
  /** How good the deliveries are, 0 to 0.5, if not decided by `weirdness`. */
  luck?: number;
  /** How many weapons arrive, and how often. Balanced, unless told otherwise. */
  supply?: SupplyId;
  /** What the host has switched off. It does not turn up from anywhere. */
  off?: readonly WeaponId[];
  /** A second jump in the air. On, unless told otherwise. */
  flap?: boolean;
  /**
   * How free-for-all is played: E takes weapons and swaps them, always the one the screen says it will, and what is put down or
   * died with lies where it fell for four seconds (reach.ts); and Shift in the air goes along, once, instead of down (movement.ts).
   * Everywhere else is as it was.
   */
  arcade?: boolean;
  /** What a slap from a bare wing takes off, if not the usual. */
  wing?: number;
  /** Seconds before a platform has something else on it, if not what `supply` says. */
  refill?: number;
  /** The same for the gold one, if that is not to go by the others. */
  gold?: number;
  /** How much more there is in what comes off a platform, for anything with more than a couple of goes in it. */
  ammo?: number;
  /** Knocking the same owl out over and over does less and less. On, unless told otherwise. */
  grudges?: boolean;
  /** Trials only. See above. */
  tuning?: Tuning;
  stock?: Stock;
}
export const MAYHEM_RULES: CombatRules = { health: HEALTH, respawn: RESPAWN, spawnShield: 2.2, damage: 1 };
