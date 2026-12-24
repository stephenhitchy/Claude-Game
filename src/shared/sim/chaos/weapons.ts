/**
 * Every weapon is data. Shared behaviours (`swing`, `lob`, `press`) read these
 * numbers, so a new melee weapon usually needs an entry here and a drawing.
 */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'mythical';
export type DamageKind =
  | 'slap' | 'clang' | 'crack' | 'blast' | 'vehicle' | 'object' | 'crush' | 'shock' | 'burn' | 'wall' | 'edge' | 'bite';

export interface WeaponSpec {
  id: string;
  name: string;
  /** With its article, for sentences: "a frying pan". */
  a: string;
  description: string;
  counterplay: string;
  rarity: Rarity;
  /** Questionable Decisions are marked on the street before anyone picks them up. */
  category: 'standard' | 'questionable';
  /** Weapons go in the hand (left click). Items are used with Q. */
  slot: 'weapon' | 'item';
  primary: 'swing' | 'lob' | 'press';
  secondary: 'throw' | 'waddle' | null;
  damage: number;
  /** Direct hit when thrown. */
  thrown: number;
  kind: DamageKind;
  /** Tiles per second given to an owl, and upward speed. */
  knockback: number;
  lift: number;
  stun: number;
  /** Force on props: their speed is this over the root of their mass. */
  shove: number;
  range: number;
  /** Swing width, radians. */
  arc: number;
  /** Seconds between the click and the hit. The wind-up is the warning. */
  windup: number;
  cooldown: number;
  charges: number;
  throwSpeed: number;
  /** Relative chance of appearing. */
  weight: number;
  modes: readonly string[];
}

const FISTS_ARC = 1.5;
export const WEAPONS = {
  wing: {
    id: 'wing', name: 'Wing', a: 'a bare wing',
    description: 'What you have when you have nothing.',
    counterplay: 'Anything at all.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: null,
    damage: 9, thrown: 0, kind: 'slap', knockback: 5.5, lift: 0, stun: 0.12, shove: 7,
    range: 1.15, arc: FISTS_ARC, windup: 0.05, cooldown: 0.38, charges: Infinity, throwSpeed: 0, weight: 0, modes: ['mayhem'],
  },
  pan: {
    id: 'pan', name: 'Frying Pan', a: 'a frying pan',
    description: 'Quick and loud. Thrown, it ricochets, and it does not remember whose side it is on.',
    counterplay: 'Short reach. Bat it back, or stand behind something.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: 'throw',
    damage: 26, thrown: 30, kind: 'clang', knockback: 8, lift: 2.5, stun: 0.4, shove: 13,
    range: 1.45, arc: 1.7, windup: 0.1, cooldown: 0.55, charges: 8, throwSpeed: 15, weight: 10, modes: ['mayhem'],
  },
  bat: {
    id: 'bat', name: 'Baseball Bat', a: 'a baseball bat',
    description: 'A slow swing that sends owls, ducks and vending machines somewhere else.',
    counterplay: 'The wind-up is huge. Dash through it.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: 'throw',
    damage: 24, thrown: 18, kind: 'crack', knockback: 14, lift: 7.5, stun: 0.65, shove: 24,
    range: 1.75, arc: 1.9, windup: 0.27, cooldown: 0.95, charges: 7, throwSpeed: 12, weight: 9, modes: ['mayhem'],
  },
  duck: {
    id: 'duck', name: 'Explosive Rubber Duck', a: 'a rubber duck',
    description: 'Throw it, or set it down and let it waddle to the nearest owl. That may be you.',
    counterplay: 'It squeaks for two seconds. Kick it, bat it, or leave.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'lob', secondary: 'waddle',
    damage: 74, thrown: 3, kind: 'blast', knockback: 13, lift: 9, stun: 0.6, shove: 22,
    range: 2.7, arc: 0, windup: 0.08, cooldown: 0.7, charges: 2, throwSpeed: 9.5, weight: 7, modes: ['mayhem'],
  },
  button: {
    id: 'button', name: 'Mystery Button', a: 'a mystery button',
    description: 'Something happens. Nobody can say what, including the manufacturer.',
    counterplay: 'Watch who is holding it. Then watch the sky.',
    rarity: 'rare', category: 'questionable', slot: 'item', primary: 'press', secondary: null,
    damage: 0, thrown: 0, kind: 'object', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 0, arc: 0, windup: 0.45, cooldown: 1.2, charges: 2, throwSpeed: 0, weight: 0, modes: ['mayhem'],
  },
} as const satisfies Record<string, WeaponSpec>;

export type WeaponId = keyof typeof WEAPONS;
/** Order is the wire format: append, never reorder without a protocol bump. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const weapon = (id: WeaponId): WeaponSpec => WEAPONS[id];
export const weaponCode = (id: WeaponId | null | undefined): number => (id ? WEAPON_IDS.indexOf(id) + 1 : 0);
export const weaponFromCode = (n: number): WeaponId | null => WEAPON_IDS[n - 1] ?? null;

/** Mutations turn up more often as weirdness rises. */
export const MUTATIONS = ['none', 'giant', 'triplets'] as const;
export type Mutation = (typeof MUTATIONS)[number];
