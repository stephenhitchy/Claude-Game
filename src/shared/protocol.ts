import { z } from 'zod';
import { BIRD_IDS, COLOR_IDS, HAT_IDS, type Look } from './looks.ts';
import { ROUND_SECONDS, type RoundSeconds, MAX_PLAYERS } from './constants.ts';
import { CHAOS_IDS, CHAOS_RANGES, type ChaosId, type ChaosSettings } from './sim/chaos/settings.ts';
import { HUMOR_IDS, type HumorId } from './sim/chaos/humor.ts';
import { SUPPLY_IDS, type SupplyId } from './sim/chaos/supply.ts';
import { WEAPON_IDS, type WeaponId } from './sim/chaos/weapons.ts';
import { MAP_CHOICES, type MapChoice, type MapId } from './sim/chaos/maps.ts';
import { type KillLimit, HITS_FFA, type HitsFfa, LIMITS_FFA, type MatchSeconds, MINUTES_FFA } from './sim/ffa/rules.ts';
import { SHELF_IDS, type ShelfId, TRIAL_IDS, type TrialId } from './sim/ffa/trials.ts';
import type { Certificate, Highlight, RoundSnapshot, SlotAward, SlotScore } from './sim/round.ts';

/** What a room can play. Rules for each live in `src/server/modes.ts`. */
export const MODE_IDS = ['ffa', 'mayhem', 'classic'] as const;
export type ModeId = (typeof MODE_IDS)[number];

/* ---------- client to server: every message is validated on arrival ---------- */

const look = z.strictObject({ color: z.enum(COLOR_IDS), hat: z.enum(HAT_IDS), bird: z.enum(BIRD_IDS) });
const name = z.string().max(80);
const code = z.string().max(16);
const token = z.string().min(16).max(64);
const id = z.string().min(1).max(32);
const v = z.number().int();
const unit = z.number().min(-1).max(1);
const within = (k: keyof ChaosSettings) => z.number().min(CHAOS_RANGES[k].min).max(CHAOS_RANGES[k].max).optional();
/** Host adjustments on top of a chaos preset. Out-of-range values are refused. */
const tweaks = z.strictObject({
  gravity: within('gravity'), knockback: within('knockback'), projectileSpeed: within('projectileSpeed'), ricochets: within('ricochets'),
  toughness: within('toughness'), blastRadius: within('blastRadius'), weirdness: within('weirdness'), malfunction: within('malfunction'),
  selfDamage: within('selfDamage'), rareDeaths: within('rareDeaths'), events: within('events'),
});

export const ClientMessage = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('create'), v, name, look }),
  /** `token` lets a returning player reclaim their owl instead of joining twice. */
  z.strictObject({ t: z.literal('join'), v, code, name, look, token: token.optional() }),
  z.strictObject({ t: z.literal('resume'), v, code, token }),
  z.strictObject({ t: z.literal('watch'), v, code }),
  z.strictObject({ t: z.literal('peek'), v, code }),
  z.strictObject({ t: z.literal('profile'), name, look }),
  z.strictObject({ t: z.literal('ready'), ready: z.boolean() }),
  z.strictObject({
    t: z.literal('settings'), roundSeconds: z.literal([...ROUND_SECONDS]).optional(), mode: z.enum(MODE_IDS).optional(),
    map: z.enum(MAP_CHOICES).optional(), chaos: z.enum(CHAOS_IDS).optional(), tweaks: tweaks.optional(), humor: z.enum(HUMOR_IDS).optional(), flap: z.boolean().optional(), supply: z.enum(SUPPLY_IDS).optional(),
    off: z.array(z.enum(WEAPON_IDS as [WeaponId, ...WeaponId[]])).max(WEAPON_IDS.length).optional(),
    limit: z.literal([...LIMITS_FFA]).optional(), match: z.literal([...MINUTES_FFA]).optional(), hits: z.literal([...HITS_FFA]).optional(), trial: z.enum(TRIAL_IDS).optional(), shelves: z.enum(SHELF_IDS).optional(),
  }),
  /** How many of the regulars the host would like. */
  z.strictObject({ t: z.literal('regulars'), n: z.number().int().min(0).max(MAX_PLAYERS - 1) }),
  z.strictObject({ t: z.literal('start') }),
  z.strictObject({ t: z.literal('lobby') }),
  z.strictObject({ t: z.literal('host'), id }),
  z.strictObject({ t: z.literal('kick'), id }),
  z.strictObject({ t: z.literal('leave') }),
  /**
   * What is being held down, and nothing else: direction, dash, aim angle (a), buttons (b)
   * and how far behind this screen runs in ms (l). There is no way to send a position,
   * a hit or a score.
   */
  z.strictObject({
    t: z.literal('input'), s: z.number().int().min(0).max(2 ** 31), x: unit, y: unit, d: z.literal([0, 1]),
    a: z.number().min(-7).max(7).optional(), b: z.number().int().min(0).max(127).optional(), l: z.number().int().min(0).max(2000).optional(),
  }),
  z.strictObject({ t: z.literal('ping'), c: z.number() }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

/* ---------- server to client ---------- */

export type Phase = 'lobby' | 'countdown' | 'playing' | 'results';

export interface PlayerView {
  id: string;
  slot: number;
  name: string;
  look: Look;
  ready: boolean;
  online: boolean;
  wins: number;
  /** Nobody is holding the controls. */
  regular?: true;
}
export interface ResultRow extends SlotScore {
  id: string;
  name: string;
  look: Look;
  place: number;
}
export interface AwardRow extends SlotAward {
  id: string;
  name: string;
}
export interface RoundResults {
  rows: ResultRow[];
  awards: AwardRow[];
  winners: string[];
  mode: ModeId;
  /** The night's most notable deaths, by slot. Empty in Classic. */
  certificates: Certificate[];
  /** Three awards with a film each, in the order they are shown. Empty in Classic. */
  highlights: Highlight[];
}
export interface RoomSettings {
  roundSeconds: RoundSeconds;
  mode: ModeId;
  /** Not in Classic. */
  map: MapChoice;
  chaos: ChaosId;
  tweaks: Partial<ChaosSettings>;
  humor: HumorId;
  /** Panic Flap: jump again in the air, once. */
  flap: boolean;
  /** How soon a platform fills up again. Not how good it is. */
  supply: SupplyId;
  /** Items that are switched off. What is not in here is on, and so is whatever is added after this was written. */
  off: WeaponId[];
  /** Free-for-all only: first to this many, and the longest it can go on, in seconds. */
  limit: KillLimit;
  match: MatchSeconds;
  /** And how hard everything hits. 1 is as it is in every other mode. */
  hits: HitsFfa;
  /** Numbers being tried out, on Free-for-all only. 'none' is the game as it is, and is where every room starts. */
  trial: TrialId;
  /** The same, for how many platforms there are on Dead Letter and how soon they fill. 'usual' is where every room starts. */
  shelves: ShelfId;
}
export interface RoomView {
  code: string;
  phase: Phase;
  hostId: string | null;
  players: PlayerView[];
  watchers: number;
  round: number;
  settings: RoomSettings;
  /** The street outside right now, or the one the round is on. */
  map: MapId;
  /** With the spare platforms out. What the round was started with, whatever the host has picked since. */
  spare?: true;
  /** Server clock, ms. Clients convert using their measured offset. */
  startsAt: number | null;
  endsAt: number | null;
  results: RoundResults | null;
}

export type ErrorCode =
  | 'no_room'
  | 'room_full'
  | 'gone'
  | 'kicked'
  | 'version'
  | 'busy'
  | 'slow_down'
  | 'bad_message'
  | 'not_ready';

export type Snapshot = RoundSnapshot & {
  t: 'snap';
  /** Round number, so a late packet from the last round is ignored. */
  r: number;
  k: number;
  /** Server clock when taken, ms. */
  n: number;
  /** [slot, last input sequence applied] */
  a?: Array<[number, number]>;
  full?: 1;
};

export type ServerMessage =
  | { t: 'welcome'; you: string | null; token: string | null; room: RoomView; now: number }
  | { t: 'room'; room: RoomView }
  | { t: 'peek'; code: string; players: number; full: boolean; host: string | null }
  | { t: 'error'; code: ErrorCode; msg: string }
  | { t: 'pong'; c: number; now: number }
  | { t: 'bye'; why: 'kicked' | 'replaced' | 'left' | 'restart' }
  | Snapshot;
