import type { Input } from './movement.ts';

/**
 * The contract between a room and whatever is being played in it. Rooms know
 * nothing about loot. Later modes and minigames implement this and register
 * in `src/server/modes.ts`.
 *
 * Players are identified by slot (0-7) so snapshots stay small.
 */
export interface Round {
  /** Drop a player in, including mid-round. Safe to call twice. */
  addPlayer(slot: number): void;
  removePlayer(slot: number): void;
  /** Disconnected players stay in the round but cannot act or be hit. */
  setAway(slot: number, away: boolean): void;
  /** Advance one fixed tick using at most one input per player. */
  tick(inputs: ReadonlyMap<number, Input>): void;
  readonly over: boolean;
  readonly tickCount: number;
  /** State since the last call. `full` includes everything a late joiner needs. */
  snapshot(full: boolean): RoundSnapshot;
  scores(): SlotScore[];
  awards(): SlotAward[];
  /** The night's most notable deaths. Only modes with dying have these. */
  certificates?(): Certificate[];
  /** Who did the most of what, and when to look. Only once it is over. They are worth points, so ask before `scores`, or after: it is the same. */
  highlights?(): Highlight[];
}

/** [slot, x, y, vx, vy, angle, dashMs, coolMs, stunMs, score, flags]; distances and angle are x100. */
export type PlayerRow = [number, number, number, number, number, number, number, number, number, number, number];
export const FLAG_SAFE = 1;
export const FLAG_AWAY = 2;
/** Free-for-all: has dashed in the air since they last stood on anything. */
export const FLAG_DASHED = 4;
/** [id, x, y, value, height if not on the ground]; positions are x100. */
export type LootRow = [id: number, x: number, y: number, v: number, z?: number];
/** [id, kind, x, y, height, ms until there is one]; x, y and height are x100. Kinds are in food.ts; ids from 100 are not places, only somebody's lunch. */
export type SnackRow = [id: number, kind: number, x: number, y: number, z: number, wait: number];
/** [phase, lane, direction, x]; phase 1 = horn, 2 = driving. x is x100. */
export type TaxiRow = [number, number, number, number];

/** [slot, z, vz, health, weapon, charges, item, aim, status, respawnMs, id of the thing overhead or -1, what its feet are up to]; z, vz and aim are x100. The last is packAir in movement.ts. */
/** A thirteenth, for whoever is in or on something that goes somewhere: its id. */
/** Fourteenth is guard. Fifteenth is the remaining server ticks during a rifle reload. */
export type CombatRow = [number, number, number, number, number, number, number, number, number, number, number, number, number?, number?, number?];
export const STATUS = { ticking: 1, taunting: 2, grit: 4, swinging: 8, giant: 16, triplets: 32, floating: 64, dancing: 128, big: 256, flopping: 512, sheltered: 1024, fizzing: 2048, labelled: 4096, tagged: 8192, aiming: 16384, unseen: 32768, calling: 65536, tolling: 131072 } as const;
/**
 * [id, kind, x, y, z, angle, state, fuseMs]; distances and angle are x100. In free-for-all a weapon says two more things about
 * itself: how many goes are left in it, and, if it was put down or died with, how many milliseconds it has left.
 */
export type ThingRow = [id: number, kind: number, x: number, y: number, z: number, a: number, state: number, fuse: number, uses?: number, left?: number];
export const THING_STATE = { broken: 1, fixed: 2, thrown: 4, dented: 8, giant: 16, burning: 32, live: 64, floating: 128, alive: 256, alarm: 512 } as const;
/** [id, kind, x, y, radius, live, height]; x100. */
export type ZoneRow = [id: number, kind: number, x: number, y: number, r: number, live: number, z?: number];
export const ZONE_KINDS = ['geyser', 'puddle', 'sparks', 'fire', 'party', 'hole', 'gas'] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

/** [id, x, y, value, holder or -1, progress 0-100, state, ms until it lands, height if not on the ground]; x, y and height are x100. States are in prize.ts. */
export type PrizeRow = [id: number, x: number, y: number, v: number, holder: number, progress: number, state: number, landing: number, z?: number];

/**
 * Something is happening to everybody: which (chaos/shows.ts), 0 coming, 1 on or 2 between two goes, ms left of that, where, which way,
 * how many goes it has had, and ms since it began this one. Places and angles are x100.
 */
export type ShowRow = [kind: number, stage: number, ms: number, x: number, y: number, a: number, n: number, on: number];

export type RoundEvent =
  | { k: 'grab'; p: number; id: number; v: number }
  | { k: 'bump'; by: number; p: number; lost: number }
  | { k: 'taxi'; p: number; lost: number }
  | { k: 'horn'; lane: number; dir: number }
  | { k: 'pie' }
  | { k: 'lastcall' }
  // Something worth holding a ring for is on its way, and somebody held it.
  | { k: 'prize'; id: number; v: number; x: number; y: number }
  | { k: 'capture'; id: number; p: number; v: number; x: number; y: number }
  // Mayhem. x, y and z are x100; a is an angle x100; w is a weapon code; t is a thing code.
  | { k: 'swing'; p: number; w: number; a: number }
  | { k: 'toss'; p: number; w: number; id: number }
  | { k: 'hit'; p: number; by: number; d: number; m: string; x: number; y: number; z: number; a: number; f: number; c?: 1; t?: number; g?: number; w?: number }
  | { k: 'clank'; t: number; x: number; y: number; z: number; f: number }
  | { k: 'boom'; x: number; y: number; z?: number; r: number; t: number }
  | { k: 'break'; id: number; t: number; x: number; y: number; z: number; a: number }
  | { k: 'spray'; x: number; y: number }
  | { k: 'zap'; p: number }
  | { k: 'slip'; p: number }
  | { k: 'take'; p: number; w: number }
  | { k: 'squeak'; id: number; x: number; y: number }
  | { k: 'odd'; id: string; p: number }
  // The bouncer: s is 0 for the wind-up and 1 for the throw; p is who it is mostly about, or -1.
  | { k: 'door'; s: 0 | 1; p: number }
  /** The cash van: coming, stopped, cracked open, leaving. */
  | { k: 'van'; s: number; x: number; y: number }
  /** The duck on the casino: creaking, leaning, falling, down. */
  | { k: 'duck'; s: number; x: number; y: number }
  /** A delivery: weapon w lands here in ms. */
  | { k: 'drop'; w: number; x: number; y: number; z?: number; ms: number }
  /** A plunger has landed: whose, the first or the second, and on whom if it was somebody. */
  | { k: 'stuck'; p: number; n: 1 | 2; o: number; x: number; y: number; z: number }
  /** And let go. `why` is its place in SNAP_WHYS. */
  | { k: 'snap'; p: number; x: number; y: number; z: number; why: number }
  /** Somebody is pumping a handle (1), has thought better of it (0), or lets it go: from, to, and how full it was in percent. */
  | { k: 'pump'; p: number; s: 0 | 1 }
  | { k: 'jet'; p: number; x: number; y: number; z: number; tx: number; ty: number; tz: number; n: number }
  /** One held note, from p. */
  | { k: 'blare'; p: number; a: number }
  /** Something a weapon does besides hitting people: which weapon, which part of it, how much of it, and who else it was about. ACTS, below. */
  | { k: 'act'; s: ActId; w: number; p: number; x: number; y: number; z: number; n?: number; o?: number }
  /** The neighbours: s is 0 when a light goes on and 1 when something leaves the window. */
  | { k: 'window'; s: 0 | 1; x: number; y: number }
  /** Somebody feels better, by d. */
  | { k: 'ate'; p: number; d: number; s: number; x: number; y: number; z: number }
  | { k: 'taunt'; p: number }
  | { k: 'back'; p: number }
  /** `p` is whoever it is about, when it is about somebody. */
  | { k: 'fx'; id: string; x: number; y: number; z?: number; p?: number }
  /** Something only this street does: which, how far it has got, where, and to whom. See chaos/gigs.ts. */
  | { k: 'gig'; id: string; s: number; x: number; y: number; z: number; n?: number; p?: number }
  /** One of the big ones: s is 0 announced, 1 begun, 2 each time it does what it does, 3 over. */
  | { k: 'show'; id: string; s: number; x: number; y: number; z: number; n: number }
  | KillEvent
  | { k: 'say'; line: string; v?: number; o?: number };

export interface KillEvent {
  k: 'kill';
  p: number;
  /** Who gets the credit: a slot, or -1 when nobody does. */
  by: number;
  /** What finally did it: a thing, weapon or hazard id. */
  what: string;
  /** For somebody who went over the edge: what sent them, if anything did. */
  via?: string;
  /** Links in the chain that led here. */
  n: number;
  anim: string;
  /** Seed for small variations, the same on every screen. */
  seed: number;
  x: number;
  y: number;
  z: number;
  a: number;
  f: number;
  /** {v} victim, {k} killer, {w} the thing. Filled in on the client. */
  line?: string;
  /** Free-for-all: whoever helped. */
  with?: number[];
}

export interface Certificate {
  slot: number;
  /** Plain-words cause: "a can of soda". */
  cause: string;
  /** -1 for nobody. */
  by: number;
  /** Who set the whole chain off, when that is a different story. */
  starter: number;
  /** The chain in order, in words. */
  factors: string[];
  chain: number;
  distance: number;
  air: number;
  damage: number;
  property: number;
  /** Everyone hurt in the same incident. */
  hurt: number;
  preventable: string;
  dignity: number;
  decision: string;
  remark: string;
  /** Round tick, so a future replay can find it. */
  tick: number;
}

/** One end of a rope: what it is on (an ANCHOR_KINDS code and an id), where, how fast that is going, and how much of any argument it loses, in percent. */
export type RopeEnd = [kind: number, id: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, share: number];
/** [id, whose, 0 one flying 1 the other flying 2 tied 3 being climbed, ms left, tiles x100, how tight 0-100, ...both ends] */
export type RopeRow = [id: number, by: number, state: number, left: number, rest: number, taut: number, a: RopeEnd, b: RopeEnd];
export const ANCHOR_KINDS = ['spot', 'owl', 'thing', 'floor', 'turn', 'arm', 'rig'] as const;
export const SNAP_WHYS = ['time', 'broke', 'pulled', 'blown', 'cut', 'gone', 'again', 'missed', 'let go'] as const;

/**
 * The parts of a weapon that somebody should be able to hear and see. One list for all of them, so that a new weapon needs no new kind of
 * event. Umbrella: open, shut, block, send, catch, broke. Cart: board, shove, scoop, kick, crash, bail, roll. Plunger: hook, reel, arrive. Soda: cling.
 * Chair: the cart's, and spin. Label: sign, tag, return, post, lapse. Goose: arrive, mind, breath, honk, nip, leave.
 * What each one means, and when, is in AUDIO_EVENTS.md.
 */
export const ACTS = ['open', 'shut', 'block', 'send', 'catch', 'broke', 'board', 'shove', 'scoop', 'kick', 'crash', 'bail', 'hook', 'reel', 'arrive', 'cling', 'roll', 'spin', 'sign', 'tag', 'return', 'post', 'lapse', 'mind', 'honk', 'nip', 'leave', 'breath',
  'shot', 'scope', 'charge', 'beam', 'draw', 'loose', 'stuck', 'punch', 'slam', 'suck', 'grip', 'fling', 'gulp', 'pop', 'vanish', 'seen', 'swarm', 'sting', 'air', 'toll', 'last'] as const;
export type ActId = (typeof ACTS)[number];

/** Free-for-all: [first to this many, 1 once it has gone to sudden death]. */
export type MatchRow = [limit: number, sudden: 0 | 1];
/** Free-for-all, for the scoreboard. Accuracy is a percentage, or -1 for somebody who has not swung at anything yet. */
export type StatRow = [slot: number, kills: number, deaths: number, assists: number, damage: number, world: number, accuracy: number, streak: number, best: number];

/** [phase, x, y, percent of the money still inside] */
export type VanRow = [number, number, number, number];

export interface RoundSnapshot {
  p: PlayerRow[];
  /** Present only when the loot changed, or in a full snapshot. */
  l?: LootRow[];
  c?: TaxiRow;
  e?: RoundEvent[];
  /** Mayhem only, from here down. */
  q?: CombatRow[];
  /** Things that changed since the last snapshot, or all of them in a full one. */
  o?: ThingRow[];
  /** Ids of things that are gone. */
  gone?: number[];
  z?: ZoneRow[];
  /** The ring everybody wants, in every snapshot while there is one. */
  w?: PrizeRow;
  /** The cash van, in every snapshot while it is about. */
  v?: VanRow;
  /** Whatever is happening to everybody, in every snapshot while it is. */
  h?: ShowRow;
  /** Everything that is tied to something, or on its way to be, in every snapshot while it is. */
  ro?: RopeRow[];
  /** No panic flaps tonight. Said every time, like gravity, so nobody has to remember. */
  nf?: 1;
  /** Free-for-all's hands and feet (`arcade` in settings.ts). Said every time, for the same reason. */
  ar?: 1;
  /** Food, when any of it comes, goes or falls. */
  f?: SnackRow[];
  /** Milliseconds until there is something on each platform, in the order the map lists them, when that has changed. 0 is now. */
  pd?: number[];
  /** A line of belts has been turned round, or back: how many ticks ahead of the clock it was, at which tick, and which way it goes now. */
  ln?: [shift: number, at: number, dir: number];
  /** Gravity multiplier when it is not 1. */
  g?: number;
  /** [slot, eliminations, deaths], sent when they change. */
  kd?: Array<[number, number, number]>;
  /** Free-for-all only: what it takes to win, when that changes, and everybody's numbers, at most twice a second. */
  m?: MatchRow;
  st?: StatRow[];
}

export interface SlotScore {
  slot: number;
  score: number;
  bumps: number;
  bumped: number;
  taxis: number;
  kills?: number;
  deaths?: number;
  damage?: number;
  property?: number;
  /** How much of the score came from highlights. */
  bonus?: number;
  /** Free-for-all: helping, eliminations by way of the building, percent on target or -1, and the longest run. */
  assists?: number;
  world?: number;
  accuracy?: number;
  streak?: number;
}
export type HighlightId = 'deaths' | 'damage' | 'kills';
/** One award with a film of it. Ticks, not pictures: every browser has already seen the round. */
export interface Highlight {
  id: HighlightId;
  slot: number;
  value: number;
  /** Points, already in the score. */
  bonus: number;
  /** The tick it happens, and the ticks to show. */
  at: number;
  from: number;
  to: number;
  /** Who else is in it, or -1. */
  other: number;
  /** One line about it, with {0}-{7} for names. */
  line: string;
}
export interface SlotAward {
  slot: number;
  title: string;
  line: string;
}
