import { TICK_DT, TICK_HZ } from '../../constants.ts';
import { ARENA, type Solid } from '../arena.ts';
import { floorBetween, footing, Nearby, outside, OWL_HEIGHT, REACH, standable, topOf, wallAt } from '../ground.ts';
import { aloft, blowing, BODY_RADIUS, BUTTON, charging, gone, GRAVITY, height, HIGH, LIP, makeBody, middle, NO_INPUT, packAir, resolveStatics, running, sideways, stepBody, type Body, type Input, type MoveEnv } from '../movement.ts';
import { makeRng, type Rng } from '../rng.ts';
import {
  FLAG_AWAY, FLAG_DASHED, FLAG_SAFE, STATUS, THING_STATE, ZONE_KINDS,
  type CombatRow, type PlayerRow, type RoundEvent, type RoundSnapshot, type ThingRow, type ZoneKind, type ZoneRow,
} from '../round.ts';
import { CauseLog, NOBODY, type CauseKind } from './causes.ts';
import { ODDITIES, pickOddity } from './oddities.ts';
import { LIMITS, type ChaosSettings, type CombatRules } from './settings.ts';
import { Doorman } from './doorman.ts';
import { Mascot } from './mascot.ts';
import { CashVan, VAN } from './van.ts';
import { MAPS, type Spot, type StreetMap } from './maps.ts';
import { PAD } from './pads.ts';
import { Nav } from '../nav.ts';
import { type Line, lineAt, asIs, blastOf, blocks, FIRST_LOOSE_ID, ROOTED, footprint, kindCode, movers, thingSpec, WALL_HEIGHT, type Placed, type ThingKind, type ThingSpec } from './things.ts';
import { Block } from './block.ts';
import { Brolly } from './brolly.ts';
import { Geese } from './goose.ts';
import { Grip } from './grip.ts';
import { Guns } from './guns.ts';
import { Legends } from './legends.ts';
import { Post } from './post.ts';
import { Machines } from './gigs.ts';
import { Rides } from './rides.ts';
import { Shows } from './shows.ts';
import { Supply } from './supply.ts';
import { Tethers } from './tether.ts';
import { Washer } from './washer.ts';
import { BIG, Tricks } from './tricks.ts';
import { reachFor, type Standing, TAKE } from './reach.ts';
import { AURUM, serious, weapon, weaponCode, type DamageKind, type Mutation, type Rarity, type WeaponId, type WeaponSpec } from './weapons.ts';

const DT = TICK_DT;
const OWL_MASS = 2;
/** How long the way down is, in seconds, once there is no way back. */
const PLUNGE = 2.6;
/** The most that being knocked off a roof costs. Being up there has to be worth something to whoever is not. */
const ROOF_FALL = 60;
/** How much further you go for being nearly finished, sideways and upward. Fresh owls are heavier. */
const SPENT = { knock: 0.75, lift: 0.4 };
/** Wings on the floor this close above a thing's top count as standing on it. */
const RESTS = 0.12;
const c100 = (n: number) => Math.round(n * 100);
const secs = (s: number) => Math.round(s * TICK_HZ);
/** Seconds between picking something up and it doing anything. */
const FITTING = 0.15;

export interface Held {
  id: WeaponId;
  charges: number;
  mut: Mutation;
  /** Server tick. Only the holder can finish a reload. Dropping a magazine preserves its rounds, never this timer. */
  reloadAt?: number;
}

export interface FighterStats {
  dealt: number;
  taken: number;
  kills: number;
  deaths: number;
  assists: number;
  selfHarm: number;
  suicides: number;
  property: number;
  swings: number;
  hits: number;
  airTicks: number;
  topSpeed: number;
  streak: number;
  bestStreak: number;
  bumps: number;
  bumped: number;
  taxis: number;
  blasts: number;
  taunts: number;
  presses: number;
  slips: number;
  /** Hoot Loot shaken out of the cash van. */
  robbed: number;
  /** Met by the duck, and introduced to it by you. */
  ducked: number;
  bowled: number;
  /** Bits of the street thrown, landings on purpose, songs danced to, trips through the sewer, and noise complaints. */
  hurled: number;
  flops: number;
  danced: number;
  sewers: number;
  complaints: number;
  /** Health found lying about and put away. */
  eaten: number;
  /** Tiles on the end of a rope that somebody else was in charge of, and the highest up on one. */
  dragged: number;
  hoisted: number;
  /** People who went while they were on a rope of yours and it was not you who hit them, and the oddest thing you have tied anybody to. */
  roped: number;
  oddest: { rank: number; what: string };
  /** Damage and kills against each other slot. */
  against: Map<number, { damage: number; kills: number }>;
}

export interface Fighter {
  slot: number;
  body: Body;
  hp: number;
  away: boolean;
  /** Seconds until respawn; 0 when alive. */
  dead: number;
  /** Seconds since they left the map, on the way down. 0 when there is something under them, or could be. */
  plunge: number;
  safe: number;
  /** Seconds during which stuns barely work, so nobody gets juggled forever. */
  grit: number;
  hand: Held | null;
  item: Held | null;
  cool: number;
  itemCool: number;
  swing: { left: number; alt: boolean } | null;
  press: number;
  aim: number;
  lag: number;
  buttons: number;
  taunt: number;
  /** Set by some questionable outcomes: seconds until this owl goes off. */
  ticking: number;
  tickingCause: number;
  /** The event that last threw this owl, while it is still out of control. */
  thrown: number;
  thrownFrom: { x: number; y: number; tick: number };
  airTicks: number;
  /** Damage since the last respawn. */
  lifeDamage: number;
  bornAt: number;
  decision: string;
  /** Who hurt this owl lately, for assists and for pushes into traffic. */
  recent: Map<number, { damage: number; tick: number }>;
  /** Kills suffered per attacker, with the time of the last one. */
  grudge: Map<number, { times: number; tick: number }>;
  lastHurt: Map<string, number>;
  trail: Array<{ x: number; y: number }>;
  /** What is over their head: a thing's id, or -1. */
  carry: number;
  /** Free-for-all: the tick they last took something, whether attack was pressed while there was still a wait to sit out, and whether it has been down since before a swap. */
  took: number;
  eager: boolean;
  stale: boolean;
  /** Seconds left of balloons, of a song, of being sick of songs, and of being enormous. */
  float: number;
  dance: number;
  sweaty: number;
  big: number;
  /** The cause of the belly flop in progress, or -1. */
  flop: number;
  /** What they are in or on, or -1; whereabouts on it; since when; and whether it was their idea. */
  aboard: number;
  seat: { x: number; y: number };
  boarded: number;
  caught: boolean;
  /** Seconds an umbrella has been up, and whether the wind has it. */
  shelter: number;
  caughtWind: boolean;
  /** The jump button, as the rope last saw it. */
  hookHeld: boolean;
  /** Seconds left of a label on them, and of one that somebody else has put there; whose; and what has just been sent back, and until when. */
  label: number;
  tag: number;
  tagBy: number;
  signedFor: string;
  signedUntil: number;
  /** Seconds a scope has been up, seconds of drawing or charging, how hot it is, and what the vacuum has. */
  ads: number;
  draw: number;
  bloom: number;
  grip: number;
  /** What is round them and goes first; seconds of not being there, and of being there all the same; and the helicopter they are talking to. */
  guard: number;
  unseen: number;
  glimpse: number;
  air: number;
  /** Seconds left of holding on to a bottle, and whose idea that was. */
  fizz: number;
  fizzing: number;
  /** Seconds of pumping so far. 0 is nobody's hand on the handle, less is waiting for them to let go of the button. */
  pump: number;
  clashed: number;
  /** The highest it has been since its feet were last on something, and when it may flop again. */
  peak: number;
  /** How high up it was standing, the last time it was standing. */
  stood: number;
  flopRest: number;
  stats: FighterStats;
}

export interface Thing {
  id: number;
  kind: ThingKind;
  spec: ThingSpec;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  a: number;
  hp: number;
  fixed: boolean;
  broken: boolean;
  cause: number;
  ttl: number;
  /** Seconds until it goes off; 0 when it is not going to. */
  fuse: number;
  /** Thrown weapons fly level for this long and count ricochets. */
  flight: number;
  /** Up or down while it flies, when it was thrown at another floor. */
  slant: number;
  bounces: number;
  /** The thrower cannot be hit until this runs out or it has bounced. */
  grace: number;
  graceSlot: number;
  charges: number;
  mut: Mutation;
  drive: { lane: number; dir: 1 | -1; jolt: number } | null;
  /** Waddling ducks and raccoons walk by themselves. */
  legs: number;
  loot: number;
  cool: number;
  /** Radians a second, for what is on castors. */
  spin: number;
  /** Whose wings it is in, or -1. */
  held: number;
  /** Whose vacuum cleaner it is on the end of, or -1. */
  hover: number;
  float: number;
  /** Seconds it can still see, and whose idea that was. */
  alive: number;
  master: number;
  /** Seconds of fizz left. */
  rocket: number;
  burn: number;
  scorch: number;
  live: boolean;
  jolt: number;
  alarm: number;
  offended: number;
  /** Nothing more falls out of it before this tick. */
  emptied: number;
  /** What a delivery is a delivery of. */
  inside: { id: WeaponId; mut: Mutation } | null;
  dirty: boolean;
  tireLost: boolean;
  /** Terrain, and anything else the map gave a size of its own. */
  placed: Placed | null;
  /** What is under it, and which arrangement of the street that was true for. */
  floor: number;
  rest: number;
  /** Which platform it is waiting on, or -1. Nothing but a pair of wings moves it from there. */
  pad: number;
  /** The tick it is gone at, for what was put down or died with in free-for-all, and nothing puts that off. -1 is everything else. */
  until: number;
}
/** Its footprint, if it has corners, and how tall it is. */
export const rectOf = (t: Thing): { w: number; d: number } | undefined => t.placed?.size ?? t.spec.rect;
export const tallOf = (t: Thing): number => t.placed?.size?.h ?? t.spec.height;

export interface Zone {
  id: number;
  kind: ZoneKind;
  x: number;
  y: number;
  r: number;
  /** The height of the floor it is on. */
  z: number;
  ttl: number;
  cause: number;
  live: boolean;
}

export interface Blow {
  /** Direct contact only. Capture the prop before it breaks or changes hands. */
  prop?: ThingKind;
  amount: number;
  kind: DamageKind;
  cause: number;
  dx: number;
  dy: number;
  knock: number;
  lift: number;
  stun: number;
  crit?: boolean;
  /** Same key within a third of a second is the same hit. */
  key: string;
}

export interface Death {
  victim: Fighter;
  by: number;
  assists: number[];
  cause: number;
  what: string;
  kind: DamageKind;
  speed: number;
}

/** What the mode on top wants to know about. */
export interface WorldHooks {
  hurt(f: Fighter, amount: number, by: number, blow: Blow): void;
  died(d: Death): void;
  /** A raccoon took something. Returns how much it got away with. */
  stolen(f: Fighter): number;
  spill(x: number, y: number, n: number, by: number, z?: number): void;
  /** Something edible has come out of something, n times. */
  food(x: number, y: number, z: number, n: number): void;
  /** Somebody is going a long way on the end of a rope. */
  towed?(slot: number, by: number, what: 'towed' | 'walked' | 'biscuit'): void;
  /** A floor went, or came back. Anything lying on it should look down. */
  moved?(): void;
  /** Where this one should appear, the first time or after that. Nothing, and the street decides, as it always has. */
  place?(slot: number, first: boolean): Spot | null;
  /** Who answers for a knock-out, and who helped. Nothing, and it is whoever acted last. `edge` is a fall with no floor at the end of it. */
  answer?(f: Fighter, how: { cause: number; kind: DamageKind; edge: boolean }): Answer | null;
}
export interface Answer {
  /** A slot, or -1 for nobody. The victim's own slot is their own doing. */
  by: number;
  assists: number[];
}

/** Is this the solid that piece of the map makes? */
const isAt = (s: Solid, p: Placed): boolean => Math.abs((s.kind === 'rect' ? s.x + s.w / 2 : s.x) - p.x) + Math.abs((s.kind === 'rect' ? s.y + s.d / 2 : s.y) - p.y) + Math.abs((s.z ?? 0) - (p.z ?? 0)) < 0.001;
interface Blast {
  x: number;
  y: number;
  z: number;
  r: number;
  power: number;
  cause: number;
  what: ThingKind | 'owl' | 'gas';
}

const newStats = (): FighterStats => ({
  dealt: 0, taken: 0, kills: 0, deaths: 0, assists: 0, selfHarm: 0, suicides: 0, property: 0, swings: 0, hits: 0, airTicks: 0,
  topSpeed: 0, streak: 0, bestStreak: 0, bumps: 0, bumped: 0, taxis: 0, blasts: 0, taunts: 0, presses: 0, slips: 0, robbed: 0, ducked: 0, bowled: 0,
  hurled: 0, flops: 0, danced: 0, sewers: 0, complaints: 0, eaten: 0, dragged: 0, hoisted: 0, roped: 0, oddest: { rank: 0, what: '' }, against: new Map(),
});

/**
 * One set of physical rules for owls, weapons, vehicles and street furniture.
 * Nothing in here knows about loot, and no pair of objects has its own code:
 * mass, speed and toughness decide, and every event records its cause.
 */
/** The way about each street before anything has happened to it. The same for everybody, every night. */
const WAYS = new WeakMap<StreetMap, Nav>();
/** The same, once whatever was going to come down has. Worked out at the start, because nobody wants to wait for it in the middle. */
const AFTER = new WeakMap<StreetMap, Nav>();

export class ChaosWorld {
  tick = 0;
  readonly rng: Rng;
  readonly fighters = new Map<number, Fighter>();
  readonly things = new Map<number, Thing>();
  readonly causes = new CauseLog();
  zones: Zone[] = [];
  events: RoundEvent[] = [];
  /** Gravity multiplier from questionable outcomes, and how long it lasts. */
  floaty = { scale: 1, left: 0 };
  magnet: { slot: number; left: number; cause: number } | null = null;
  taxi: { lane: number; dir: 1 | -1; left: number; cause: number } | null = null;
  taxiIn = 6;
  taxiRush = 0;
  rushCause = NOBODY;

  readonly doorman = new Doorman(this);
  readonly van = new CashVan(this);
  readonly mascot = new Mascot(this);
  readonly tricks = new Tricks(this);
  readonly block = new Block(this);
  readonly supply = new Supply(this);
  readonly tethers = new Tethers(this);
  readonly washer = new Washer(this);
  readonly rides = new Rides(this);
  readonly brolly = new Brolly(this);
  readonly post = new Post(this);
  readonly geese = new Geese(this);
  readonly guns = new Guns(this);
  readonly grip = new Grip(this);
  readonly legends = new Legends(this);
  /** What only this street has. */
  readonly machines: Machines;
  /** The big ones: geese and worse. */
  readonly shows: Shows;
  /** Everything that stands still and is in the way, or underfoot. */
  private still: Solid[] = [];
  /** The same, and wherever the moving floors have got to. */
  solids: readonly Solid[] = [];
  private nearby = new Nearby([]);
  /** Floors that go somewhere, where they are now. */
  private moving: Solid[] = [];
  /** Only the floors: what stops a swing, a bang or a song from reaching the next storey. */
  private slabs: Solid[] = [];
  /** Those of them that do not come and go. */
  private floors: Solid[] = [];
  private readonly moves: boolean;
  /** The one line of belts here that things ride round on, if there is one, and which way it is going. */
  private readonly lined: string | undefined;
  line: Line | null = null;
  private lineDirty = false;
  private readonly pits: boolean;
  /** Something here is on a slant. */
  readonly sloped: boolean;
  /** Some of the floors here do something to whatever is on them. */
  private readonly flows: boolean;
  /** Counts every time the street is rearranged, so nothing has to look down more often than it needs to. */
  layoutTick = 0;
  private nav: Nav | null = null;
  private navAfter: Nav | null = null;
  /** Something big has come down, and the map is a different shape from here on. */
  shifted = false;
  private navFor: Solid[] = [];
  /** Tells the mode about somebody on a rope. */
  towed(slot: number, by: number, what: 'towed' | 'walked' | 'biscuit'): void {
    this.hooks.towed?.(slot, by, what);
  }
  private readonly env: MoveEnv;
  private gone: number[] = [];
  private zonesDirty = true;
  private talliesDirty = true;
  private nextThing = FIRST_LOOSE_ID;
  private nextZone = 1;
  private blasts: Blast[] = [];
  private hits = 0;
  private eventIn: number;

  constructor(
    seed: number,
    readonly chaos: ChaosSettings,
    readonly rules: CombatRules,
    private readonly hooks: WorldHooks,
    readonly map: StreetMap = MAPS.corner,
  ) {
    this.rng = makeRng(seed);
    this.env = { solids: [], gravity: GRAVITY, open: true, size: map, ...(map.gigs?.rides ? { rides: map.gigs.rides } : {}) };
    this.moves = map.layout.some((p) => p.path) || !!map.gigs?.cargo;
    this.lined = map.layout.find((p) => p.path?.line)?.path!.line;
    this.pits = map.layout.some((p) => p.pit);
    this.sloped = map.layout.some((p) => p.slope);
    this.flows = map.layout.some((p) => p.path || p.belt || p.spring || p.gust);
    this.env.onSpring = (v) => this.bounced(v);
    map.layout.forEach((p, id) => {
      this.place(id, p.kind, p.x, p.y, p.z ?? 0, p.fixed, p);
      if (p.gives?.on === 'fallen') Object.assign(this.things.get(id)!, { broken: true, dirty: true });
    });
    this.rebuildSolids();
    this.eventIn = this.nextEvent();
    this.machines = new Machines(this);
    this.shows = new Shows(this, seed);
  }

  /* ---------- people ---------- */

  private get spawns(): ReadonlyArray<Spot> {
    return this.rules.spawns ?? this.map.spawns;
  }
  addFighter(slot: number): void {
    const old = this.fighters.get(slot);
    if (old) {
      old.away = false;
      return;
    }
    const [x, y, z = 0] = this.hooks.place?.(slot, true) ?? this.spawns[slot % this.spawns.length]!;
    this.fighters.set(slot, {
      slot, body: { ...makeBody(x, y, Math.atan2(this.map.d / 2 - y, this.map.w / 2 - x)), z, floor: z }, hp: this.rules.health, away: false, dead: 0, plunge: 0,
      safe: this.rules.spawnShield, grit: 0, hand: null, item: null, cool: 0, itemCool: 0, swing: null, press: 0, aim: 0, lag: 0,
      buttons: 0, taunt: 0, ticking: 0, tickingCause: NOBODY, thrown: NOBODY, thrownFrom: { x, y, tick: 0 }, airTicks: 0, lifeDamage: 0,
      bornAt: this.tick, decision: 'showing up', recent: new Map(), grudge: new Map(), lastHurt: new Map(), trail: [],
      carry: -1, took: -99, eager: false, stale: false, float: 0, dance: 0, sweaty: 0, big: 0, flop: NOBODY, pump: 0, clashed: -99, aboard: -1, seat: { x: 0, y: 0 }, boarded: -99, caught: false, shelter: 0, caughtWind: false, label: 0, tag: 0, tagBy: NOBODY, signedFor: '', signedUntil: 0, ads: 0, draw: 0, bloom: 0, grip: -1, guard: 0, unseen: 0, glimpse: 0, air: -1, hookHeld: false, fizz: 0, fizzing: NOBODY, peak: z, stood: z, flopRest: 0, stats: newStats(),
    });
  }
  removeFighter(slot: number): void {
    const f = this.fighters.get(slot);
    if (!f) return;
    this.dropHeld(f);
    this.tricks.release(f);
    this.rides.out(f);
    this.fighters.delete(slot);
  }
  setAway(slot: number, away: boolean): void {
    const f = this.fighters.get(slot);
    if (!f) return;
    f.away = away;
    f.swing = null;
    f.press = 0;
    f.pump = f.shelter = f.fizz = 0;
    if (away) {
      this.tricks.release(f);
      this.rides.out(f);
    }
    if (!away) f.safe = Math.max(f.safe, this.rules.spawnShield);
  }
  /** Can take part right now: hit, be hit, pick things up. */
  active(f: Fighter): boolean {
    return !f.away && f.dead <= 0 && f.plunge === 0;
  }
  living(): Fighter[] {
    return [...this.fighters.values()].filter((f) => this.active(f));
  }

  /* ---------- the tick ---------- */

  get gravity(): number {
    return GRAVITY * this.chaos.gravity * this.floaty.scale;
  }

  step(inputs: ReadonlyMap<number, Input>): void {
    this.tick++;
    this.hits = 0;
    this.floaty.left = Math.max(0, this.floaty.left - DT);
    if (this.floaty.left <= 0) this.floaty.scale = 1;
    this.env.gravity = this.gravity;
    this.env.tick = this.tick;
    this.env.flap = this.rules.flap !== false;
    this.env.airdash = !!this.rules.arcade;
    if (this.lined) this.runLine();
    if (this.moves) this.solids = [...this.still, ...(this.moving = this.movingNow())];

    this.tethers.step();
    for (const f of this.fighters.values()) this.stepFighter(f, f.away ? NO_INPUT : (inputs.get(f.slot) ?? NO_INPUT));
    this.collideFighters();
    this.post.step();
    this.legends.step();
    this.stepTaxi();
    this.van.step();
    this.mascot.step();
    if (this.magnet) this.stepMagnet();
    this.doorman.step();
    this.machines.step();
    this.shows.step();
    for (const t of [...this.things.values()]) this.stepThing(t);
    this.rides.settle();
    this.stepZones();
    this.tricks.groove();
    this.block.step();
    this.flushBlasts();
    this.capSpeeds();
    this.supply.step();
    this.streetEvents();
  }

  private stepFighter(f: Fighter, input: Input): void {
    if (f.dead > 0) {
      f.dead = Math.max(0, f.dead - DT);
      f.buttons = input.buttons ?? 0;
      if (f.dead <= 0) this.respawn(f);
      return;
    }
    if (f.hand?.reloadAt !== undefined && this.tick >= f.hand.reloadAt) {
      f.hand.charges = AURUM.magazine;
      delete f.hand.reloadAt;
    }
    f.safe = Math.max(0, f.safe - DT);
    f.grit = Math.max(0, f.grit - DT);
    f.cool = Math.max(0, f.cool - DT);
    f.itemCool = Math.max(0, f.itemCool - DT);
    f.flopRest = Math.max(0, f.flopRest - DT);
    f.taunt = Math.max(0, f.taunt - DT);
    f.lag = Math.max(0, Math.min(250, input.lag ?? 0));

    const b = f.body;
    // On the telephone. What they are doing, somebody else is doing.
    if (f.air >= 0 && this.legends.report(f, input)) {
      f.buttons = input.buttons ?? 0;
      input = { ...input, x: 0, y: 0, dash: false, buttons: f.buttons & ~(BUTTON.jump | BUTTON.alt) };
    }
    if (f.aboard >= 0) {
      this.tricks.propel(f);
      if (this.rides.step(f, input)) return this.passenger(f, input);
    }
    this.tricks.before(f, input);
    const wasUp = aloft(b);
    const fall = b.vz;
    if (wasUp) f.peak = Math.max(f.peak, b.z);
    const flung = b.stun > 0 || (wasUp && f.thrown !== NOBODY);
    const dashing = b.dash > 0;
    this.env.onImpact = flung ? (speed, nx, ny) => this.slam(f, speed, nx, ny) : undefined;
    // Diving is a dash with nothing under it. Not in free-for-all, where it is still a dash.
    const dive = !this.rules.arcade && input.dash && wasUp && b.stun <= 0 && f.flop === NOBODY;
    this.surround(b);
    this.env.pulls = this.tethers.pullsOn(f.slot);
    this.env.brolly = f.hand?.id === 'umbrella';
    this.env.steady = f.hand ? weapon(f.hand.id).steady : undefined;
    stepBody(b, f.press > 0 ? { ...input, dash: false } : input, DT, this.env);
    this.env.onImpact = undefined;
    if (this.burst) {
      const { nx, ny, v } = this.burst;
      const back = b.vx * nx + b.vy * ny + v * 0.85;
      b.vx -= nx * back;
      b.vy -= ny * back;
      this.burst = null;
    }
    if (f.dead > 0) return;
    if (dive && !f.away && f.carry < 0 && aloft(b)) this.tricks.flop(f);
    if (!dashing && b.dash > 0) f.decision = 'dashing without looking';
    f.aim = Number.isFinite(input.aim) ? input.aim! : b.a;
    this.remember(f);
    // Touching down counts, even if there is a bounce in it.
    if (b.z > b.floor + 0.015) {
      f.peak = Math.max(f.peak, b.z);
      f.airTicks++;
      f.stats.airTicks++;
      if (f.thrown !== NOBODY && b.z > 0.5) this.hitHanging(f);
      if (f.dead > 0) return;
    } else {
      if (f.flop !== NOBODY) {
        this.tricks.splash(f, f.peak - b.z);
        this.machines.splash(f, -fall * 1.3);
      }
      else if (wasUp && !f.away) this.pavement(f, -fall, f.thrown === NOBODY ? 0 : f.stood - b.z);
      if (f.dead > 0) return;
      f.peak = f.stood = b.z;
      f.airTicks = 0;
      if (b.stun <= 0) f.thrown = NOBODY;
    }
    if (gone(b)) return this.overboard(f);

    this.count(f);
    if (!f.away) this.actions(f, input.buttons ?? 0);
    this.slipCheck(f);
  }
  /** Somebody who is in something. They go where it goes, and can still hit people on the way past. */
  private passenger(f: Fighter, input: Input): void {
    f.aim = Number.isFinite(input.aim) ? input.aim! : f.body.a;
    f.sweaty = Math.max(0, f.sweaty - DT);
    f.dance = Math.max(0, f.dance - DT);
    this.remember(f);
    this.count(f);
    if (!f.away) this.actions(f, input.buttons ?? 0);
  }
  private remember(f: Fighter): void {
    f.trail.push({ x: f.body.x, y: f.body.y });
    if (f.trail.length > 9) f.trail.shift();
  }
  /** Some questionable outcomes go off in the end. */
  private count(f: Fighter): void {
    if (f.ticking <= 0) return;
    f.ticking -= DT;
    if (f.ticking > 0) return;
    f.ticking = 0;
    this.addBlast(f.body.x, f.body.y, 2.9, 80, f.tickingCause, 'owl', f.body.z);
  }

  private actions(f: Fighter, buttons: number): void {
    if (f.air >= 0) return;
    const pressed = buttons & ~f.buttons;
    f.buttons = buttons;
    if (f.body.stun > 0) {
      f.press = 0;
      this.unhand(f);
      if (f.carry >= 0) this.tricks.release(f);
      return;
    }
    // E first. Whatever else is pressed at the same moment is meant for what they are about to be holding.
    const asked = !!this.rules.arcade && (pressed & BUTTON.interact) !== 0 && this.grab(f, true);
    if (this.rules.arcade) buttons = this.trigger(f, buttons, pressed);
    if (f.carry >= 0 && this.tricks.carried(f)) {
      if (buttons & BUTTON.attack && f.cool <= 0) this.tricks.hurl(f);
      else if (pressed & BUTTON.interact) this.tricks.release(f);
      return;
    }
    const refill = this.rules.arcade && f.hand?.id === 'aurum' && (pressed & BUTTON.reload);
    if (refill && !f.swing) this.reload(f.hand!);
    if (f.hand?.reloadAt !== undefined) buttons &= ~BUTTON.attack;
    // With something in hand you swing it, wherever you are. With nothing, you have yourself.
    if (!this.rules.arcade && !f.hand && height(f.body) > HIGH && f.cool <= 0 && f.flop === NOBODY && pressed & BUTTON.attack && this.tricks.flop(f)) return;
    if (f.flop !== NOBODY) return this.washer.drop(f);
    if (this.brolly.work(f, buttons) || this.washer.work(f, buttons, pressed) || this.guns.work(f, buttons, pressed) || this.grip.work(f, buttons, pressed)) return;
    if (f.swing) {
      f.swing.left -= DT;
      if (f.swing.left <= 0) {
        const alt = f.swing.alt;
        f.swing = null;
        this.act(f, alt);
        // R during the one-tick rifle windup still counts. Finish that shot first.
        if (refill && f.hand?.id === 'aurum') this.reload(f.hand);
      }
    } else if (f.cool <= 0 && f.press <= 0) {
      const w = this.wielded(f);
      const alt = (pressed & BUTTON.alt) !== 0 && w.secondary !== null && w.secondary !== 'pump' && w.secondary !== 'shelter' && w.secondary !== 'scope' && w.secondary !== 'suck';
      // One left is not enough rope. It is enough water.
      const short = !this.rules.arcade && f.hand !== null && f.hand.charges < (w.costs ?? 1);
      if (alt || (buttons & BUTTON.attack && !short && w.primary !== 'charge' && w.primary !== 'draw')) {
        f.swing = { left: alt ? 0.08 : w.windup, alt };
        f.cool = w.windup + w.cooldown;
        f.safe = 0;
        f.taunt = 0;
        this.emit({ k: 'swing', p: f.slot, w: weaponCode(w.id as WeaponId), a: c100(f.aim) });
      }
    }
    if (f.press > 0) {
      f.press -= DT;
      if (f.press <= 0) this.pressButton(f);
    } else if (pressed & BUTTON.item && f.item && f.itemCool <= 0 && !f.swing) {
      f.press = weapon(f.item.id).windup;
      f.itemCool = weapon(f.item.id).cooldown + f.press;
      f.safe = 0;
      this.emit({ k: 'swing', p: f.slot, w: weaponCode(f.item.id), a: c100(f.aim) });
    }
    if (pressed & BUTTON.taunt && f.taunt <= 0) {
      f.taunt = 1.4;
      f.stats.taunts++;
      f.decision = 'taunting in the middle of a fight';
      this.emit({ k: 'taunt', p: f.slot });
    }
    const reached = (pressed & BUTTON.interact) !== 0;
    if (asked) return;
    if (this.rules.arcade ? this.grab(f, false) : this.pickup(f, reached)) return;
    if (!reached) return;
    // With nothing here to pick up, there may be something to get into.
    if (f.aboard < 0 && !this.rides.hail(f)) this.tricks.lift(f);
  }

  wielded(f: Fighter): WeaponSpec {
    return weapon(f.hand?.id ?? 'wing');
  }

  private act(f: Fighter, alt: boolean): void {
    const w = this.wielded(f);
    if (alt) {
      switch (w.secondary) {
        case 'self':
          if (this.tricks.ascend(f)) this.useUp(f);
          return;
        case 'cling':
          return this.tricks.cling(f);
        case 'shove':
          return this.rides.shove(f, w);
        case 'sit':
          return this.rides.launch(f, w);
        case 'sic':
          return this.geese.free(f, w, true);
        case 'address':
          if (this.post.address(f, w)) this.useUp(f);
          return;
        default:
          return this.toss(f, w.secondary === 'waddle');
      }
    }
    if (w.primary === 'ride') this.rides.launch(f, w);
    else if (w.primary === 'shoot') this.guns.shoot(f, w);
    else if (w.primary === 'slam') this.legends.slam(f, w);
    else if (w.primary === 'punt') this.grip.punt(f, w);
    else if (w.primary === 'roll') this.rides.shove(f, w);
    else if (w.primary === 'free') this.geese.free(f, w, false);
    else if (w.primary === 'sign') {
      this.post.sign(f);
      this.useUp(f);
    }
    else if (w.primary === 'lob') this.toss(f, false);
    else if (w.primary === 'stick') {
      if (this.tricks.stick(f, w)) this.useUp(f);
    } else if (w.primary === 'tether') {
      this.tethers.fire(f, w);
      this.useUp(f, w.costs);
    } else if (w.primary === 'blare') {
      if (this.tricks.blare(f, w)) this.useUp(f);
    } else this.melee(f, w);
  }

  /* ---------- weapons ---------- */

  /** Is (x, y) inside the swing, now or where the attacker saw it? */
  inArc(f: Fighter, x: number, y: number, r: number, range: number, arc: number): boolean {
    const dx = x - f.body.x;
    const dy = y - f.body.y;
    const d = Math.hypot(dx, dy);
    if (d > range + r) return false;
    if (d < 0.5) return true;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - f.aim), Math.cos(Math.atan2(dy, dx) - f.aim)));
    return off < arc / 2 + Math.asin(Math.min(1, r / d)) * 0.8;
  }

  private melee(f: Fighter, w: WeaponSpec): void {
    const giant = (f.hand?.mut === 'giant' ? 1.4 : 1) * (f.big > 0 ? BIG.scale : 1);
    const range = w.range * giant;
    const act = this.causes.add('swing', w.id, f.slot, NOBODY, this.tick);
    f.stats.swings++;
    if (w.id !== 'wing') f.decision = `swinging ${w.a} in public`;
    const back = Math.min(f.trail.length - 1, Math.round(f.lag / 1000 / DT));
    let landed = false;
    this.machines.swiped(f, range, w.damage, act, w.id === 'pan');
    this.rides.recoil(f, f.aim, w.knockback * 0.25);
    for (const t of this.fighters.values()) {
      if (t === f || (t.aboard >= 0 && t.aboard === f.aboard) || !this.active(t) || Math.abs(t.body.z - f.body.z) > 1.7 || !this.reaches(f, t.body)) continue;
      const seen = t.trail[t.trail.length - 1 - back] ?? t.body;
      if (!this.inArc(f, t.body.x, t.body.y, BODY_RADIUS, range, w.arc) && !this.inArc(f, seen.x, seen.y, BODY_RADIUS, range, w.arc)) continue;
      if (this.tricks.clash(f, t)) return;
      const d = Math.hypot(t.body.x - f.body.x, t.body.y - f.body.y) || 1;
      const dx = Math.cos(f.aim) * 0.65 + ((t.body.x - f.body.x) / d) * 0.35;
      const dy = Math.sin(f.aim) * 0.65 + ((t.body.y - f.body.y) / d) * 0.35;
      // Skill, not luck: hitting someone airborne or from behind hits harder.
      const behind = Math.cos(t.body.a - Math.atan2(dy, dx)) > 0.7;
      const crit = w.id !== 'wing' && (height(t.body) > 0.25 || behind);
      const did = this.hurt(t, {
        amount: (w.id === 'wing' ? this.rules.wing ?? w.damage : this.guns.worth(w)) * giant * (crit ? 1.4 : 1), kind: w.kind, cause: this.causes.add('hit', w.id, NOBODY, act, this.tick, 'owl', t.slot),
        dx, dy, knock: w.knockback * giant * (crit ? 1.25 : 1), lift: w.lift, stun: w.stun, crit, key: `m${f.slot}`,
      });
      if (did) landed = true;
      else if (t.shelter > 0 && this.brolly.covers(t, dx, dy)) {
        // It stopped. The arm it was on the end of did not.
        f.body.vx -= dx * 5;
        f.body.vy -= dy * 5;
        f.cool = Math.max(f.cool, w.cooldown + 0.15);
      }
    }
    for (const t of [...this.things.values()]) {
      // A platform is something you stand on, and what is on it stays there until somebody picks it up.
      if (t.pad >= 0 || (t.fixed && t.spec.slab && t.spec.hp === Infinity && Math.abs(t.z + tallOf(t) - f.body.z) < LIP)) continue;
      if (t.held >= 0 || t.id === f.aboard || (t.spec.slab ? t.z - f.body.z > 1.3 : t.z - f.body.z > 2.6 || !this.reaches(f, t)) || t.z + tallOf(t) < f.body.z - 0.1 || (t.broken && !t.spec.stands) || !this.inArcThing(f, t, range, w.arc)) continue;
      if (this.causes.spent(t.cause)) continue;
      const cause = this.causes.add('hit', w.id, NOBODY, act, this.tick, t.kind);
      if (t.live) this.block.zap(f, t);
      // It was somebody else's idea a moment ago. It is yours now.
      if (t.alive > 0) t.master = f.slot;
      if (t.fixed) {
        this.clank(t, w.shove);
        // Four times the owl, and nothing holding a building up was designed for that.
        this.punish(t, w.damage * giant * 0.85 * (f.big > 0 && (t.spec.slab || this.map.layout[t.id]?.leg) ? 2.4 : 1), cause);
      } else {
        if (t.drive) this.derail(t, cause);
        const v = (w.shove * giant) / Math.sqrt(t.spec.mass);
        const flying = t.z > t.floor + 0.35;
        const down = t.vz;
        t.vx = Math.cos(f.aim) * v;
        t.vy = Math.sin(f.aim) * v;
        t.vz = 1.5 + Math.min(9, w.lift * 0.6) / Math.sqrt(t.spec.mass);
        // Something already in the air goes to whoever you are pointing at, whichever floor they are on.
        if (flying && t.spec.mass < 9) t.vz = this.tricks.pitch(f, v) ?? t.vz;
        // Swung upwards, at something on its way down: back where it came from, whatever it weighs.
        if (flying && w.upward && down < -1) t.vz = Math.max(t.vz, Math.min(14, -down * 0.8 + 4));
        // Knocking a projectile away makes it yours. That is the point.
        t.cause = cause;
        t.graceSlot = f.slot;
        t.grace = 0.35;
        if (t.spec.weapon && t.flight > 0) t.flight = 0.8;
        this.rides.struck(t);
        if (t.kind === 'honker') this.geese.slapped(t, f);
        t.legs = t.kind === 'raccoon' ? t.legs : 0;
        t.dirty = true;
        this.clank(t, w.shove);
        this.punish(t, w.damage * 0.6, cause);
      }
      landed = true;
    }
    if (landed) {
      f.stats.hits++;
      this.useUp(f);
    }
  }

  inArcThing(f: Fighter, t: Thing, range: number, arc: number): boolean {
    const rect = rectOf(t);
    if (rect && t.fixed) {
      const { w, d } = rect;
      const x = Math.max(t.x - w / 2, Math.min(f.body.x + Math.cos(f.aim) * range * 0.6, t.x + w / 2));
      const y = Math.max(t.y - d / 2, Math.min(f.body.y + Math.sin(f.aim) * range * 0.6, t.y + d / 2));
      return this.inArc(f, x, y, 0.1, range, arc);
    }
    return this.inArc(f, t.x, t.y, t.spec.radius, range, arc);
  }

  private reload(h: Held): void {
    if (h.charges < AURUM.magazine && h.reloadAt === undefined) h.reloadAt = this.tick + secs(AURUM.reload);
  }

  useUp(f: Fighter, n = 1): void {
    if (!f.hand) return;
    if (this.rules.arcade) {
      if (f.hand.id === 'aurum') {
        f.hand.charges = Math.max(0, f.hand.charges - n);
        if (!f.hand.charges) this.reload(f.hand);
      }
      return;
    }
    if ((f.hand.charges -= n) > 0) return;
    this.emit({ k: 'fx', id: 'snap', x: c100(f.body.x), y: c100(f.body.y) });
    f.hand = null;
  }

  /** Throw what is in hand, or set a duck down to walk. */
  private toss(f: Fighter, walk: boolean): void {
    if (!f.hand) return;
    const w = weapon(f.hand.id);
    const kind = f.hand.id as ThingKind;
    const n = f.hand.mut === 'triplets' ? 3 : 1;
    f.stats.swings++;
    f.decision = walk ? 'trusting a rubber duck' : `throwing ${w.a} indoors, spiritually`;
    for (let i = 0; i < n; i++) {
      const a = f.aim + (i - (n - 1) / 2) * 0.32;
      const cause = this.causes.add(walk ? 'drop' : 'throw', w.id, f.slot, NOBODY, this.tick);
      const t = this.spawn(kind, f.body.x + Math.cos(a) * 0.62, f.body.y + Math.sin(a) * 0.62, f.body.z + (walk ? 0 : 0.6), cause);
      if (!t) break;
      const v = walk ? 1.5 : w.throwSpeed * this.chaos.projectileSpeed;
      t.vx = Math.cos(a) * v + (walk ? 0 : f.body.vx * 0.25);
      t.vy = Math.sin(a) * v + (walk ? 0 : f.body.vy * 0.25);
      t.a = a;
      t.mut = f.hand.mut === 'giant' ? 'giant' : 'none';
      t.graceSlot = f.slot;
      t.grace = 0.3;
      if (w.id === 'comet' || w.id === 'hive') {
        t.fuse = w.id === 'comet' ? 6 : 0;
        t.flight = 6;
        t.vz = this.guns.slope(f, a, 16) * v + (w.id === 'comet' ? 2.6 : 3.4);
      } else if (w.id === 'soda') {
        t.rocket = 3;
        t.flight = 0.3;
        t.grace = 0.5;
      } else if (w.id === 'disco') {
        t.fuse = 1.05;
        t.vz = this.tricks.pitch(f, v) ?? 4.2;
      } else if (w.primary === 'lob') {
        t.fuse = walk ? 3 : 2.1;
        t.legs = walk ? 1 : 0;
        t.vz = walk ? 0 : (this.tricks.pitch(f, v) ?? 4.6);
      } else {
        t.flight = 1.5;
        t.slant = this.tricks.pitch(f, v, 0) ?? 0;
        t.bounces = this.chaos.ricochets;
        // A thrown FFA bat or pan is a live projectile, never a second pickup.
        t.charges = this.rules.arcade || i > 0 ? 0 : f.hand.charges - 1;
        t.ttl = this.supply.waits(f.hand.id);
      }
      this.emit({ k: 'toss', p: f.slot, w: weaponCode(w.id as WeaponId), id: t.id });
    }
    if (w.primary === 'lob') this.useUp(f);
    else if (!this.rules.arcade) f.hand = null;
  }

  private pressButton(f: Fighter): void {
    f.press = 0;
    if (!f.item) return;
    if (this.tricks.use(f, f.item.id) || this.legends.use(f, f.item.id)) {
      if (--f.item.charges <= 0) f.item = null;
      return;
    }
    f.stats.presses++;
    f.decision = 'pressing the button';
    const cause = this.causes.add('press', 'button', f.slot, NOBODY, this.tick);
    if (--f.item.charges <= 0) f.item = null;
    this.odd(pickOddity(this.rng, this.chaos, true, this.rules.off), f.slot, cause);
  }
  odd(id: keyof typeof ODDITIES, slot: number, cause: number): void {
    this.emit({ k: 'odd', id, p: slot });
    ODDITIES[id].run(this, slot, cause);
  }

  /** Lets go of whatever the buttons were in the middle of. */
  private unhand(f: Fighter): void {
    f.swing = null;
    f.eager = false;
    this.washer.drop(f);
    this.brolly.drop(f);
    this.guns.drop(f);
    this.grip.drop(f);
  }
  /**
   * What the attack button means. A press while there is still a wait to sit out (getting hold of something, letting a charge
   * go, the one after a shot) is kept until it is over, for as long as they keep holding it down: the wait is as long as it was,
   * and the press is not lost. One from before a swap was for the last weapon, and does nothing with this one until they let go.
   */
  private trigger(f: Fighter, buttons: number, pressed: number): number {
    const held = (buttons & BUTTON.attack) !== 0;
    if (!held || pressed & BUTTON.attack) f.stale = false;
    if (!held) f.eager = false;
    else if (f.cool > 0 && pressed & BUTTON.attack) f.eager = true;
    return f.stale ? buttons & ~BUTTON.attack : buttons;
  }
  private readonly standing = (t: Thing): Standing => ({
    free: t.held < 0 && t.hover < 0 && t.fuse <= 0 && t.flight <= 0 && Math.hypot(t.vx, t.vy) <= TAKE.still, charges: t.charges, giant: t.mut === 'giant',
    loose: t.until < 0 ? null : (t.until - this.tick) * DT,
  });
  private readonly beside = (x: number, y: number): readonly Solid[] => this.about(x, y);
  /** What E would take from here, and what the screen is saying it would. */
  inReach(f: Fighter, asked = true): { best: Thing | null; yet: boolean } {
    const of = (h: Held | null) => h && { id: h.id, charges: h.charges, giant: h.mut === 'giant' };
    return reachFor(this.things.values(), { x: f.body.x, y: f.body.y, z: f.body.z, hand: of(f.hand), item: of(f.item) }, asked, this.beside, this.standing);
  }
  /** E, or walking over one with nothing in that wing. Whether that is all the press was for. */
  private grab(f: Fighter, asked: boolean): boolean {
    // The same press, twice. It does not pick up the dustbin either.
    if (asked && this.tick - f.took < secs(TAKE.again)) return true;
    if (!asked && (height(f.body) > 0.3 || (f.hand && f.item))) return false;
    const { best, yet } = this.inReach(f, asked);
    if (!best) return asked && yet;
    const id = best.spec.weapon!;
    const next: Held = { id, charges: best.charges, mut: best.mut };
    const item = weapon(id).slot === 'item';
    const last = item ? f.item : f.hand;
    if (f.carry >= 0) this.tricks.release(f);
    // It leaves the street before the old one arrives, so there is always room for the old one.
    this.remove(best);
    if (last) this.setDown(last, f.body, best);
    if (item) {
      f.item = next;
      f.press = 0;
    } else {
      this.unhand(f);
      f.hand = next;
      if (next.id === 'aurum' && !next.charges) this.reload(next);
      f.cool = Math.max(f.cool, FITTING);
      // Still holding the button down from the last one.
      f.stale = !!last && (f.buttons & BUTTON.attack) !== 0;
    }
    f.took = this.tick;
    f.decision = `picking up ${weapon(id).a}`;
    this.emit({ k: 'take', p: f.slot, w: weaponCode(id) });
    return true;
  }
  /**
   * What somebody was holding, where they were when they stopped. It does not bounce off anywhere, and it is there for four
   * seconds whoever is standing next to it. `or` is where the other one was, if there is no floor under this one.
   */
  private setDown(h: Held, b: { x: number; y: number; z: number }, or: { x: number; y: number; z: number } | null, aside = 0): void {
    let at = { x: b.x, y: b.y, z: b.z };
    if (or) {
      // Hanging over an edge, it goes back from it until it is not. A slope is a floor, and so is the foot of a step.
      const firm = (x: number, y: number): typeof at | null => {
        const z = this.floorAt(x, y, b.z + 0.1);
        if (b.z - z > TAKE.up || this.sunk({ x, y, z })) return null;
        return [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].every(([dx, dy]) => this.floorAt(x + dx!, y + dy!, b.z + 0.1) > z - 0.13) ? { x, y, z } : null;
      };
      let found: typeof at | null = null;
      for (let k = 0; k < 1 && !found; k += 0.125) found = firm(b.x + (or.x - b.x) * k, b.y + (or.y - b.y) * k);
      at = found ?? { x: or.x, y: or.y, z: or.z };
    }
    const { x, y, z } = at;
    if (aside && wallAt(this.about(x + aside, y), x + aside, y, z, 0.15)) aside = 0;
    const t = this.spawn(h.id as ThingKind, x + aside, y, z, NOBODY, true)!;
    Object.assign(t, { charges: h.charges, mut: h.mut, ttl: Infinity, until: this.tick + secs(TAKE.lasts), floor: this.floorAt(x + aside, y, z + 0.1) });
  }
  private pickup(f: Fighter, swap: boolean): boolean {
    if (height(f.body) > 0.3) return false;
    let best: Thing | null = null;
    let near = 0.95;
    for (const t of this.things.values()) {
      if (!t.spec.weapon || t.held >= 0 || t.fuse > 0 || t.flight > 0 || Math.abs(t.z - f.body.z) > 0.5 || Math.hypot(t.vx, t.vy) > 3) continue;
      const item = weapon(t.spec.weapon).slot === 'item';
      if (!swap && (item ? f.item : f.hand)) continue;
      const d = Math.hypot(t.x - f.body.x, t.y - f.body.y);
      if (d < near) [near, best] = [d, t];
    }
    if (!best) return false;
    const w = best.spec.weapon!;
    const held: Held = { id: w, charges: best.charges, mut: best.mut };
    if (weapon(w).slot === 'item') {
      if (f.item) this.dropGear(f, f.item);
      f.item = held;
    } else {
      if (f.hand) this.dropGear(f, f.hand);
      f.hand = held;
      f.swing = null;
      f.cool = Math.max(f.cool, FITTING);
    }
    f.decision = `picking up ${weapon(w).a}`;
    this.remove(best);
    this.emit({ k: 'take', p: f.slot, w: weaponCode(w) });
    return true;
  }
  private dropGear(f: Fighter, h: Held): void {
    const a = this.rng() * Math.PI * 2;
    const t = this.spawn(h.id as ThingKind, f.body.x, f.body.y, f.body.z + 0.4, NOBODY);
    if (!t) return;
    t.vx = Math.cos(a) * 3.4;
    t.vy = Math.sin(a) * 3.4;
    t.vz = 3;
    t.charges = h.charges;
    t.mut = h.mut;
    t.ttl = this.supply.waits(h.id);
  }
  private dropHeld(f: Fighter): void {
    if (this.rules.arcade) {
      // Side by side, so that both of them can be seen.
      const both = f.hand && f.item ? 0.3 : 0;
      if (f.hand) this.setDown(f.hand, f.body, null, -both);
      if (f.item) this.setDown(f.item, f.body, null, both);
      f.hand = f.item = null;
      return;
    }
    if (f.hand) this.dropGear(f, f.hand);
    if (f.item) this.dropGear(f, f.item);
    f.hand = f.item = null;
  }

  /* ---------- hurting ---------- */

  hurt(t: Fighter, h: Blow): number {
    if (!this.active(t) || t.safe > 0 || this.hits >= LIMITS.hitsPerTick) return 0;
    if (this.tick - (t.lastHurt.get(h.key) ?? -99) < 10) return 0;
    t.lastHurt.set(h.key, this.tick);
    if (t.lastHurt.size > 40) t.lastHurt.delete(t.lastHurt.keys().next().value!);
    if (t.shelter > 0 && this.brolly.takes(t, h)) return 0;
    if (this.post.takes(t, h)) return 0;
    // A proper hit has them out of whatever they were in. Anything less, they hold on.
    if (t.aboard >= 0 && (h.knock >= 8 || h.lift >= 8)) this.rides.out(t);
    const held = t.aboard >= 0;
    this.hits++;

    const by = this.creditFor(t, h.cause);
    let amount = h.amount * this.rules.damage;
    if (by === t.slot) amount *= this.chaos.selfDamage;
    // Picking on the same owl over and over stops paying.
    const g = by >= 0 && this.rules.grudges !== false ? t.grudge.get(by) : undefined;
    if (g && g.times >= 2 && by !== t.slot && this.tick - g.tick < secs(25)) amount *= 0.6;
    // There is a great deal of them to get through.
    const vast = t.big > 0;
    if (vast) amount *= 0.65;
    amount = Math.max(1, Math.round(amount));
    // The bubble goes first, and takes some of the shove with it.
    const soaked = Math.min(t.guard, amount);
    if (soaked > 0) {
      t.guard -= soaked;
      h = { ...h, knock: h.knock * 0.72, lift: h.lift * 0.8, stun: h.stun * 0.6 };
      if (t.guard <= 0) this.guns.tell('pop', t, t.body, undefined, undefined, 'aegis');
    }
    if (t.unseen > 0) t.glimpse = Math.max(t.glimpse, 0.55);

    // Nearly finished owls leave the ground as if they had been waiting for an excuse.
    const spent = 1 - Math.max(0, t.hp - (amount - soaked)) / this.rules.health;
    const kb = this.chaos.knockback * (vast ? 0.35 : 1) * (1 + SPENT.knock * spent);
    const up = Math.sqrt(this.chaos.knockback * (vast ? 0.35 : 1)) * (1 + SPENT.lift * spent);
    t.dance = 0;
    const len = Math.hypot(h.dx, h.dy) || 1;
    const b = t.body;
    if (h.knock > 0 && !held) {
      const v = Math.min(LIMITS.speed, h.knock * kb);
      b.vx = (h.dx / len) * v;
      b.vy = (h.dy / len) * v;
      b.dash = 0;
      t.flop = NOBODY;
      t.thrown = h.cause;
      t.thrownFrom = { x: b.x, y: b.y, tick: this.tick };
      t.stats.topSpeed = Math.max(t.stats.topSpeed, v);
      const mover = by >= 0 && by !== t.slot ? this.fighters.get(by) : undefined;
      if (mover) mover.stats.topSpeed = Math.max(mover.stats.topSpeed, v);
    }
    if ((h.knock > 0 || h.lift > 0) && !held) {
      b.hop = false;
      if (h.knock > 6 || h.lift > 6) b.glide = Math.min(b.glide, 14);
    }
    if (h.lift > 0 && !held) b.vz = Math.max(b.vz, Math.min(LIMITS.launch, h.lift * up));
    if (h.stun > 0) {
      b.stun = Math.max(b.stun, t.grit > 0 ? h.stun * 0.25 : h.stun);
      t.grit = Math.max(t.grit, h.stun + 1);
      t.swing = null;
      t.press = 0;
    }

    const real = Math.min(amount - soaked, t.hp) + soaked;
    t.hp -= amount - soaked;
    t.lifeDamage += amount;
    t.stats.taken += real;
    if (by === t.slot) t.stats.selfHarm += real;
    else if (by >= 0) {
      const a = this.fighters.get(by);
      if (a) {
        a.stats.dealt += real;
        this.against(a, t.slot).damage += real;
      }
      const r = t.recent.get(by);
      t.recent.set(by, { damage: (r?.damage ?? 0) + real, tick: this.tick });
    }
    this.causes.incident(h.cause)?.hurt.add(t.slot);
    const how = this.causes.get(h.cause)?.what;
    this.emit({
      k: 'hit', p: t.slot, by, d: amount, m: h.kind, x: c100(b.x), y: c100(b.y), z: c100(b.z), a: c100(Math.atan2(h.dy, h.dx)),
      f: c100(h.knock * kb), ...(h.prop ? { t: kindCode(h.prop) } : {}), ...(h.crit ? { c: 1 as const } : {}), ...(soaked > 0 ? { g: Math.round(soaked) } : {}), ...(serious(how) ? { w: weaponCode(how as WeaponId) } : {}),
    });
    this.hooks.hurt(t, amount, by, h);
    if (t.hp <= 0) this.kill(t, { cause: h.cause, kind: h.kind, speed: h.knock * kb });
    return amount;
  }

  private against(f: Fighter, slot: number) {
    let a = f.stats.against.get(slot);
    if (!a) f.stats.against.set(slot, (a = { damage: 0, kills: 0 }));
    return a;
  }

  /**
   * Who answers for this? Whoever last acted in the chain; failing that,
   * whoever shoved the victim into it a moment ago.
   */
  private creditFor(t: Fighter, cause: number, within = 3): number {
    const by = this.causes.credit(cause);
    // Off the edge it is whoever hit them last, even if they then did the rest themselves.
    if (by !== NOBODY && !(by === t.slot && within === Infinity)) return by;
    let best = by;
    let when = this.tick - within * TICK_HZ;
    for (const [slot, r] of t.recent) if (slot !== t.slot && r.tick > when) [best, when] = [slot, r.tick];
    return best;
  }

  private kill(t: Fighter, how: { cause: number; kind: DamageKind; speed: number }, within = 3): void {
    if (t.dead > 0) return;
    const answer = this.hooks.answer?.(t, { cause: how.cause, kind: how.kind, edge: within === Infinity });
    const by = answer ? answer.by : this.creditFor(t, how.cause, within);
    const helpers = new Set(answer ? answer.assists : this.causes.hands(how.cause));
    if (!answer) for (const [slot, r] of t.recent) if (this.tick - r.tick < secs(6) && r.damage >= 10) helpers.add(slot);
    helpers.delete(by);
    helpers.delete(t.slot);
    const assists = [...helpers].filter((s) => this.fighters.has(s));

    t.hp = 0;
    t.dead = this.rules.respawn;
    t.stats.deaths++;
    this.talliesDirty = true;
    t.stats.streak = 0;
    const killer = by >= 0 && by !== t.slot ? this.fighters.get(by) : undefined;
    if (killer) {
      killer.stats.kills++;
      killer.stats.streak++;
      killer.stats.bestStreak = Math.max(killer.stats.bestStreak, killer.stats.streak);
      this.against(killer, t.slot).kills++;
      const g = t.grudge.get(by);
      t.grudge.set(by, { times: g && this.tick - g.tick < secs(25) ? g.times + 1 : 1, tick: this.tick });
    } else if (by === t.slot) t.stats.suicides++;
    for (const s of assists) this.fighters.get(s)!.stats.assists++;
    const what = this.causes.get(how.cause)?.what ?? 'nothing';
    if (what === 'taxi') t.stats.taxis++;
    this.causes.incident(how.cause)?.victims.add(t.slot);
    this.dropHeld(t);
    this.tricks.release(t);
    this.rides.out(t);
    t.float = t.dance = t.big = t.shelter = t.fizz = 0;
    t.guard = t.unseen = t.glimpse = 0;
    this.guns.drop(t);
    this.grip.drop(t);
    if (t.air >= 0) this.legends.hang(t);
    t.flop = NOBODY;
    t.pump = 0;
    t.swing = null;
    t.press = 0;
    t.ticking = 0;
    t.peak = t.stood = t.body.z;
    this.hooks.died({ victim: t, by, assists, cause: how.cause, what, kind: how.kind, speed: how.speed });
  }

  private respawn(f: Fighter): void {
    // The safest corner wins: far from owls, live ducks and hazards. Unless the mode has somewhere in mind.
    const told = this.hooks.place?.(f.slot, false);
    let best: Spot = told ?? this.spawns[0]!;
    let bestScore = -Infinity;
    if (!told) for (const p of this.spawns) {
      // The roof it was on may not be there any more.
      if (!standable(this.about(p[0], p[1]), p[0], p[1], p[2] ?? 0, BODY_RADIUS, this.map)) continue;
      let score = 7 + this.rng() * 1.5;
      for (const o of this.living()) if (o !== f) score = Math.min(score, Math.hypot(o.body.x - p[0], o.body.y - p[1]));
      for (const t of this.things.values()) if (t.fuse > 0) score = Math.min(score, Math.hypot(t.x - p[0], t.y - p[1]) - 1.5);
      for (const z of this.zones) score = Math.min(score, Math.hypot(z.x - p[0], z.y - p[1]) - z.r);
      if (score > bestScore) [best, bestScore] = [p, score];
    }
    const z = this.floorAt(best[0], best[1], best[2] ?? 0);
    f.body = { ...makeBody(best[0], best[1], Math.atan2(this.map.d / 2 - best[1], this.map.w / 2 - best[0])), z, floor: z };
    f.peak = f.stood = z;
    f.plunge = f.flopRest = 0;
    f.hp = this.rules.health;
    f.safe = this.rules.spawnShield;
    f.grit = f.cool = f.itemCool = f.ticking = 0;
    f.thrown = NOBODY;
    f.carry = f.aboard = -1;
    f.sweaty = f.shelter = f.fizz = 0;
    f.airTicks = f.lifeDamage = 0;
    f.bornAt = this.tick;
    f.decision = 'coming back for more';
    f.recent.clear();
    f.lastHurt.clear();
    f.trail = [];
    this.emit({ k: 'back', p: f.slot });
  }

  /**
   * Off the end of the street, and past the point where wings are any use. They go down for as long as it takes to think
   * about it, and then that is the end of them, however well they were. Whoever hit them last did it, however long ago.
   */
  private overboard(f: Fighter): void {
    const b = f.body;
    if (f.plunge === 0) {
      const [x, y] = [Math.min(b.x, this.map.w), Math.min(b.y, this.map.d)];
      this.emit({ k: 'fx', id: 'over', x: c100(x), y: c100(y), z: 0, p: f.slot });
      f.decision = 'looking down';
      f.swing = null;
      f.press = f.float = f.dance = f.ticking = f.fizz = 0;
      f.flop = NOBODY;
      this.washer.drop(f);
      this.brolly.drop(f);
      this.tricks.release(f);
    }
    f.plunge += DT;
    if (f.plunge < PLUNGE) return;
    const cause = this.causes.add('crash', b.x > this.map.w || b.y > this.map.d ? 'edge' : 'pit', NOBODY, f.thrown, this.tick);
    const by = this.creditFor(f, cause, Infinity);
    const left = Math.max(1, Math.round(f.hp));
    f.stats.taken += left;
    const a = by >= 0 && by !== f.slot ? this.fighters.get(by) : undefined;
    if (a) {
      a.stats.dealt += left;
      this.against(a, f.slot).damage += left;
    }
    this.kill(f, { cause, kind: 'edge', speed: Math.hypot(b.vx, b.vy) }, Infinity);
    // The fall comes out of the ten seconds. Nobody is made to wait twice.
    f.dead = Math.max(1, f.dead - PLUNGE);
  }

  /** The wall that somebody has just left through, and how fast. */
  private burst: { nx: number; ny: number; v: number } | null = null;
  /** A flying owl met a wall or something bolted down. */
  private slam(f: Fighter, speed: number, nx: number, ny: number): void {
    if (speed < 4.5 || f.away) return;
    const cause = this.causes.add('crash', 'wall', NOBODY, f.thrown, this.tick);
    const b = f.body;
    // Anything bolted down right there takes the owl's momentum too.
    for (const t of this.things.values()) {
      if (!t.fixed || t.broken || !this.near(t, b.x, b.y, BODY_RADIUS + 0.25) || t.z > b.z + OWL_HEIGHT + 0.3 || t.z + tallOf(t) < b.z - 0.1) continue;
      const up = !t.broken;
      this.punish(t, 1.5 * Math.sqrt(OWL_MASS) * speed, this.causes.add('hit', 'owl', NOBODY, f.thrown, this.tick, t.kind, f.slot));
      // Plasterboard and windows are no reason to stop.
      if (up && t.broken && t.kind === 'gate' && (t.placed?.look === 'stud' || t.placed?.look === 'glass')) this.burst = { nx, ny, v: speed };
    }
    if (speed > 8) {
      this.hurt(f, { amount: Math.min(30, (speed - 7) * 2), kind: 'wall', cause, dx: nx, dy: ny, knock: 0, lift: 0, stun: 0.25, key: 'wall' });
    }
    this.emit({ k: 'clank', t: -1, x: c100(b.x), y: c100(b.y), z: c100(b.z), f: c100(speed) });
  }
  /** Signs hang above walking height, so only flying owls find them. */
  private hitHanging(f: Fighter): void {
    const b = f.body;
    for (const t of this.things.values()) {
      if (t.kind !== 'sign' || !t.fixed || b.z > t.z + t.spec.height || b.z + OWL_HEIGHT < t.z) continue;
      const d = Math.hypot(b.x - t.x, b.y - t.y);
      if (d > t.spec.radius + BODY_RADIUS) continue;
      const speed = Math.hypot(b.vx, b.vy, b.vz);
      this.clank(t, speed);
      this.punish(t, 1.5 * Math.sqrt(OWL_MASS) * speed, this.causes.add('hit', 'owl', NOBODY, f.thrown, this.tick, t.kind, f.slot));
      const cause = this.causes.add('crash', 'sign', NOBODY, f.thrown, this.tick);
      b.vz = Math.min(b.vz, 0);
      b.vx *= 0.35;
      b.vy *= 0.35;
      this.hurt(f, { amount: Math.min(22, speed * 1.6), kind: 'wall', cause, dx: 0, dy: 0, knock: 0, lift: 0, stun: 0.3, key: `s${t.id}` });
      return;
    }
  }
  /** Coming down hard, or coming down off something: `down` is how much lower this is than where they were when somebody hit them. */
  private pavement(f: Fighter, speed: number, down: number): void {
    // Water is kinder than the road, except to everybody else in it.
    if (this.machines.splash(f, speed)) return;
    const amount = Math.max(speed > 15 ? Math.min(20, (speed - 14) * 1.7) : 0, down > 1 ? Math.min(ROOF_FALL, down * 14) : 0);
    if (amount <= 0) return;
    const cause = this.causes.add('crash', 'pavement', NOBODY, f.thrown, this.tick);
    this.hurt(f, { amount, kind: 'wall', cause, dx: 0, dy: 0, knock: 0, lift: 0, stun: 0.2, key: 'floor' });
  }

  private collideFighters(): void {
    const list = this.living();
    const reach = BODY_RADIUS * 2;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        // Whoever is in something is where it is, and what it does to people is its own business.
        if (Math.abs(a.body.z - b.body.z) >= OWL_HEIGHT || a.dead > 0 || b.dead > 0 || a.aboard >= 0 || b.aboard >= 0) continue;
        let dx = b.body.x - a.body.x;
        let dy = b.body.y - a.body.y;
        const d = Math.hypot(dx, dy);
        if (d >= reach) continue;
        if (d < 1e-6) [dx, dy] = [1, 0];
        const nx = dx / (d || 1);
        const ny = dy / (d || 1);
        const push = (reach - d) / 2;
        a.body.x -= nx * push;
        a.body.y -= ny * push;
        b.body.x += nx * push;
        b.body.y += ny * push;
        for (const { body } of [a, b]) {
          this.surround(body);
          resolveStatics(body, this.env);
        }
        this.shoulder(a, b, nx, ny);
        this.shoulder(b, a, -nx, -ny);
      }
    }
  }
  /** Dashing bumps, as in Classic, and flung owls take others with them. */
  private shoulder(a: Fighter, b: Fighter, nx: number, ny: number): void {
    const into = (a.body.vx - b.body.vx) * nx + (a.body.vy - b.body.vy) * ny;
    if (charging(a.body) || a.fizz > 0) {
      const cause = a.fizz > 0 ? this.causes.add('hit', 'soda', NOBODY, a.fizzing, this.tick, 'owl', b.slot) : this.causes.add('dash', 'shoulder', a.slot, NOBODY, this.tick);
      if (!this.hurt(b, { amount: 7, kind: 'slap', cause, dx: nx, dy: ny, knock: 9.5, lift: 3, stun: 0.3, key: `b${a.slot}` })) return;
      a.body.dash = 0;
      a.body.vx *= 0.25;
      a.body.vy *= 0.25;
      a.stats.bumps++;
      b.stats.bumped++;
    } else if (a.thrown !== NOBODY && into > 7 && a.body.stun > 0) {
      const cause = this.causes.add('hit', 'owl', NOBODY, a.thrown, this.tick, 'owl', a.slot);
      this.hurt(b, { amount: Math.min(30, into * 1.7), kind: 'object', cause, dx: nx, dy: ny, knock: into * 0.75, lift: 2.5, stun: 0.35, key: `o${a.slot}` });
      a.body.vx *= 0.4;
      a.body.vy *= 0.4;
    }
  }

  private slipCheck(f: Fighter): void {
    const b = f.body;
    if (aloft(b) || b.stun > 0 || f.safe > 0 || f.away || Math.hypot(b.vx, b.vy) < 3.2) return;
    for (const t of this.things.values()) {
      if (t.kind !== 'peel' || Math.abs(t.z - b.z) > 0.2 || Math.hypot(t.x - b.x, t.y - b.y) > 0.55) continue;
      const cause = this.causes.add('slip', 'peel', NOBODY, t.cause, this.tick, 'owl', f.slot);
      const v = Math.min(15, Math.hypot(b.vx, b.vy) * 1.5 + 3) * Math.sqrt(this.chaos.knockback);
      const a = Math.atan2(b.vy, b.vx) + (this.rng() - 0.5) * 0.5;
      b.vx = Math.cos(a) * v;
      b.vy = Math.sin(a) * v;
      b.vz = 5;
      b.stun = 0.75;
      b.dash = 0;
      f.thrown = cause;
      f.thrownFrom = { x: b.x, y: b.y, tick: this.tick };
      f.swing = null;
      f.stats.slips++;
      f.decision = 'running near a banana peel';
      this.emit({ k: 'slip', p: f.slot });
      this.remove(t);
      return;
    }
  }

  /* ---------- things ---------- */

  private place(id: number, kind: ThingKind, x: number, y: number, z: number, fixed: boolean, placed: Placed | null = null): Thing {
    const spec = thingSpec(kind);
    const t: Thing = {
      id, kind, spec, x, y, z, vx: 0, vy: 0, vz: 0, a: 0, hp: spec.hp * this.chaos.toughness, fixed, broken: false, cause: NOBODY,
      // What was here when we got here stays here.
      ttl: placed ? Infinity : (spec.ttl ?? Infinity), fuse: 0, flight: 0, slant: 0, bounces: 0, grace: 0, graceSlot: -1, charges: spec.weapon ? weapon(spec.weapon).charges : 0,
      mut: 'none', drive: null, legs: 0, loot: 0, cool: 0, spin: 0, held: -1, hover: -1, float: 0, alive: 0, master: -1, rocket: 0, burn: 0, scorch: NOBODY, live: false, jolt: NOBODY,
      alarm: 0, offended: NOBODY, emptied: 0, inside: null, dirty: false, tireLost: false, placed: placed?.size ? placed : null, floor: 0, rest: -1, pad: -1, until: -1,
    };
    this.things.set(id, t);
    return t;
  }

  /** New object in the street, or null when the street is full. `must` is somebody's own, and there is always room for that: it is not a new one. */
  spawn(kind: ThingKind, x: number, y: number, z: number, cause: number, must = false): Thing | null {
    if (this.things.size >= this.map.layout.length + LIMITS.extras) {
      // Make room by tidying away the oldest bit of litter.
      const old = [...this.things.values()].find((t) => t.id >= FIRST_LOOSE_ID && t.held < 0 && (t.kind === 'can' || t.kind === 'peel' || t.kind === 'tire' || t.kind === 'boot'));
      if (!old && !must) return null;
      if (old) this.remove(old);
    }
    const r = thingSpec(kind).radius;
    const t = this.place(this.nextThing++, kind, Math.max(r, x), Math.max(r, y), Math.max(0, z), false);
    t.cause = cause;
    t.a = this.rng() * Math.PI * 2;
    t.dirty = true;
    return t;
  }
  /**
   * Put one broken, moved or missing piece of the street back, if nobody is in
   * the way. Rounds never do this: what you break in a round stays broken.
   */
  tidy(only: (p: Placed) => boolean = () => true, near = 1.2): boolean {
    for (const [id, p] of this.map.layout.entries()) {
      if (!only(p)) continue;
      if (p.gives?.on === 'fallen') continue;
      const t = this.things.get(id);
      if (t && !t.broken && !t.tireLost && Math.hypot(t.x - p.x, t.y - p.y) < 0.6 && Math.abs(t.z - (p.z ?? 0)) < 0.1) {
        t.hp = t.spec.hp * this.chaos.toughness;
        continue;
      }
      if (t && (Math.hypot(t.vx, t.vy) > 0.05 || t.z > (p.z ?? 0) + 0.1 || t.held >= 0 || t.alive > 0)) continue;
      // Legs before what stands on them, and floors before furniture.
      if (p.stands && this.map.layout.some((q, i) => q.leg === p.stands && (this.things.get(i)?.broken ?? true))) continue;
      if (!p.size && p.z && this.floorAt(p.x, p.y, p.z + 0.1) < p.z - 0.1) continue;
      const size = p.size ?? t?.spec.rect;
      const room = size ? Math.hypot(size.w, size.d) / 2 : (t?.spec.radius ?? 0.5);
      if (this.living().some((f) => Math.hypot(f.body.x - p.x, f.body.y - p.y) < room + near)) continue;
      this.place(id, p.kind, p.x, p.y, p.z ?? 0, p.fixed, p).dirty = true;
      this.gone = this.gone.filter((g) => g !== id);
      this.rebuildSolids();
      return true;
    }
    return false;
  }
  remove(t: Thing): void {
    this.rides.empty(t);
    if (this.things.delete(t.id)) this.gone.push(t.id);
    if (t.fixed) this.rebuildSolids();
  }
  rebuildSolids(): void {
    const up = [...this.things.values()].filter((t) => t.fixed && blocks(t.placed ?? t, t.broken));
    const mark = (t: Thing) => footprint(t.placed ? { ...asIs(t.placed, t.broken), x: t.x, y: t.y, z: t.z } : t);
    this.still = up.map(mark);
    // The same objects, not copies: `open` asks whether what it is standing on is one of these.
    this.slabs = this.still.filter((_s, i) => up[i]!.spec.slab);
    this.floors = this.still.filter((_s, i) => up[i]!.spec.slab && up[i]!.kind !== 'gate');
    this.nearby = new Nearby(this.still);
    if (this.moves) this.moving = this.movingNow();
    this.solids = [...this.still, ...this.moving];
    // Somebody may be in the middle of going through the thing that just broke.
    if (this.mid) this.surround(this.mid);
    this.layoutTick++;
    this.hooks.moved?.();
  }

  private movingNow(): Solid[] {
    const load = this.machines?.cargo?.solid();
    return [...movers(this.map.layout, this.tick, this.line), ...(load ? [load] : [])];
  }
  /** Somebody has sent the belts the other way, or they have remembered which way they go. What is on them goes with them. */
  private runLine(): void {
    const dir = this.machines.works.gone(this.lined!) ? -1 : 1;
    const { line, tick } = this;
    if (line ? line.dir === dir : dir === 1) return;
    // As of the last tick, which was the last one that went the old way.
    this.line = { dir, at: tick - 1, shift: line ? lineAt(line, tick - 1) : 0 };
    this.lineDirty = true;
  }

  /** What somebody at this height would be standing on here. Leave the height out for whatever rain would hit. */
  /** What there is to walk into, stand on or hit your head on round here. */
  private about(x: number, y: number): readonly Solid[] {
    const still = this.nearby.about(x, y);
    const moving = this.moving.filter((s) => outside(s, x, y) < REACH);
    return moving.length ? [...still, ...moving] : still;
  }
  /** The same, for whoever else needs to know what something is resting on. */
  underfoot(x: number, y: number): readonly Solid[] {
    return this.about(x, y);
  }
  /** Whoever is about to move only needs to know about the walls they could reach. */
  private surround(b: { x: number; y: number; z: number }): void {
    this.mid = b;
    this.env.solids = this.about(b.x, b.y);
  }
  private mid: { x: number; y: number; z: number } | null = null;
  floorAt(x: number, y: number, z = Infinity): number {
    return footing(this.about(x, y), x, y, z, 0.05).z;
  }
  /** What the sky would hit that somebody could then walk about on: a roof, but not the top of a lamp. */
  private open(x: number, y: number, r: number): number | null {
    const { z, on } = footing(this.about(x, y), x, y, Infinity, 0);
    if (on && !this.slabs.includes(on)) return null;
    return standable(this.about(x, y), x, y, z, r, this.map) ? z : null;
  }
  /** Only the floors, for anybody asking whether two things are on the same one. */
  get floorsNow(): readonly Solid[] {
    return this.slabs;
  }
  /** Nothing you could stand on is between an owl and that. */
  reaches(f: Fighter, to: { x: number; y: number; z: number }): boolean {
    return !floorBetween(this.slabs, f.body.x, f.body.y, f.body.z + 0.55, to.x, to.y, to.z + 0.55);
  }
  /** How to get about, for owls who cannot see the street. Only streets with stairs need it. */
  get ways(): Nav | null {
    if (!this.map.tall) return null;
    if (this.tick === 0 && !AFTER.has(this.map) && this.map.layout.some((p) => p.gives?.on === 'fallen')) AFTER.set(this.map, new Nav(this.walked(true), this.map.layout, this.map));
    if (this.shifted && this.nav && this.nav !== this.navAfter) {
      this.nav = this.navAfter = AFTER.get(this.map) ?? new Nav(this.walked(true), this.map.layout, this.map);
      this.navFor = this.floors;
    }
    // Working it out takes a moment, so it is done once for each street, and again only round a floor that has gone.
    // A lamp more or less can be walked round.
    if (!this.nav) {
      this.nav = WAYS.get(this.map) ?? new Nav(this.walked(), this.map.layout, this.map);
      if (this.tick === 0) WAYS.set(this.map, this.nav);
    } else if (this.navFor.length !== this.floors.length) {
      const gone = this.navFor.filter((s) => !this.floors.some((o) => o.x === s.x && o.y === s.y && (o.z ?? 0) === (s.z ?? 0)));
      this.nav = new Nav(this.walked(), this.map.layout, this.map, { nav: this.nav, gone });
    } else return this.nav;
    this.navFor = this.floors;
    return this.nav;
  }
  /** The street as somebody planning a walk should think of it: doors open, and floors that come back never gone. */
  private walked(after = this.shifted): Solid[] {
    const gates = this.map.layout.filter((p) => p.gives);
    if (!gates.length) return this.still;
    const there = (p: Placed) => (p.gives!.on === 'fallen' ? after : p.gives!.on !== 'near' && !(after && p.gives!.lasts === Infinity));
    return [...this.still.filter((s) => !gates.some((p) => isAt(s, p))), ...gates.filter(there).map((p) => footprint(p))];
  }

  /** Room for something of this size, among whatever is still standing. */
  clear(x: number, y: number, r: number, z = 0): boolean {
    return standable(this.about(x, y), x, y, z, r, this.map);
  }

  /** How far out it counts when things touch. Most things are kinder than they look. */
  private girth(t: Thing, most: number): number {
    return t.kind === 'statue' ? t.spec.radius : Math.min(t.spec.radius, most);
  }
  near(t: Thing, x: number, y: number, r: number): boolean {
    const rect = rectOf(t);
    if (t.fixed && rect) {
      const { w, d } = rect;
      return Math.hypot(x - Math.max(t.x - w / 2, Math.min(x, t.x + w / 2)), y - Math.max(t.y - d / 2, Math.min(y, t.y + d / 2))) < r;
    }
    return Math.hypot(x - t.x, y - t.y) < r + t.spec.radius;
  }

  private stepThing(t: Thing): void {
    if (!this.things.has(t.id)) return;
    if (this.rules.arcade && t.flight <= 0 && !t.charges && t.spec.weapon && weapon(t.spec.weapon).secondary === 'throw') return this.retire(t);
    if (t.alarm > 0) this.block.wail(t);
    if (t.held >= 0) this.tricks.ride(t);
    if (t.kind === 'chopper') return;
    if (t.kind === 'bees') return this.legends.buzz(t);
    if (t.fuse > 0) {
      const beat = Math.floor(t.fuse * 3);
      t.fuse -= DT;
      if (t.kind === 'duck' && Math.floor(t.fuse * 3) !== beat) this.emit({ k: 'squeak', id: t.id, x: c100(t.x), y: c100(t.y) });
      if (t.fuse <= 0) return this.detonate(t);
    }
    // By the clock, whoever is standing over it. Unless somebody has set it off since.
    if (t.until >= 0 && this.tick >= t.until && t.fuse <= 0 && t.flight <= 0) return this.retire(t);
    if (t.fixed || t.kind === 'van' || t.held >= 0 || t.pad >= 0) return;
    if (t.hover >= 0) return this.grip.hover(t);
    if (t.kind === 'arrow' || ((t.kind === 'comet' || t.kind === 'hive') && t.graceSlot >= 0 && (t.fuse > 0 || t.flight > 0))) {
      this.guns.fly(t);
      if (t.kind !== 'arrow' || !this.things.has(t.id) || t.flight > 0) return;
      if ((t.ttl -= DT) <= 0) this.remove(t);
      return;
    }
    this.look(t);
    t.grace = Math.max(0, t.grace - DT);
    t.cool = Math.max(0, t.cool - DT);
    if (t.drive) return this.driveTaxi(t);
    if (Number.isFinite(t.ttl)) {
      t.ttl -= DT;
      // A weapon is not taken away from under somebody's nose. It goes when they have gone, or a few seconds later.
      const wanted = t.ttl <= 0 && t.spec.weapon && t.ttl > -6 && this.living().some((f) => !f.away && Math.hypot(f.body.x - t.x, f.body.y - t.y, (f.body.z - t.z) * 2) < 3.2);
      if (t.ttl <= 0 && !wanted) return this.retire(t);
    }
    if (t.rocket > 0) {
      this.tricks.fizz(t);
      if (!this.things.has(t.id)) return;
    }
    if (t.alive > 0) this.tricks.prowl(t);
    else if (t.kind === 'raccoon') this.scurry(t);
    else if (t.kind === 'honker') this.geese.step(t);
    else if (t.kind === 'pigeon') this.shamble(t);
    else if (t.legs > 0) this.waddle(t);

    if (this.sloped || t.spec.wheels) this.rides.roll(t);
    if (this.flows && this.carry(t)) return;
    let speed = Math.hypot(t.vx, t.vy);
    if (speed < 0.05 && t.z <= t.floor && t.vz <= 0 && t.float <= 0 && t.alive <= 0) {
      t.z = t.floor;
      if (t.vx || t.vy) t.dirty = true;
      t.vx = t.vy = 0;
      this.tricks.settle(t);
      if (!t.fixed) this.touchOwls(t);
      return;
    }
    if (speed > LIMITS.speed) {
      t.vx *= LIMITS.speed / speed;
      t.vy *= LIMITS.speed / speed;
      speed = LIMITS.speed;
    }
    t.dirty = true;
    if (t.float > 0) {
      t.float -= DT;
      t.vz = Math.max(-1.5, Math.min(3.8, (t.floor + 4.7 - t.z) * 2.2));
      if (t.float <= 0) this.emit({ k: 'fx', id: 'pop', x: c100(t.x), y: c100(t.y) });
    } else if (t.flight > 0) {
      t.flight -= DT;
      t.vz = t.slant;
      if (t.flight <= 0) t.bounces = 0;
    } else t.vz = Math.max(t.kind === 'parcel' && t.z > t.floor + 0.6 ? -3.6 : -LIMITS.speed, t.vz - this.gravity * DT);
    const steps = Math.min(8, Math.max(1, Math.ceil((Math.hypot(speed, t.vz) * DT) / 0.24)));
    for (let i = 0; i < steps; i++) {
      t.x += (t.vx * DT) / steps;
      t.y += (t.vy * DT) / steps;
      const from = t.z;
      t.z += (t.vz * DT) / steps;
      t.floor = this.under(t, from);
      if (t.z <= t.floor && !this.overEdge(t)) this.land(t);
      if (!this.things.has(t.id)) return;
      this.hitWalls(t);
      if (this.hitThings(t)) return;
      this.touchOwls(t);
      if (!this.things.has(t.id)) return;
    }
    // Spin follows speed, so a slow roll looks slow.
    if (!ROOTED.has(t.kind) && t.rocket <= 0 && !t.spec.wheels) t.a += (t.vx - t.vy) * DT * (t.spec.radius < 0.5 ? 1.6 : 0.5);
    if (t.z <= t.floor && !this.overEdge(t)) {
      const wet = this.zones.some((z) => z.kind === 'puddle' && Math.abs(z.z - t.z) < 0.4 && Math.hypot(z.x - t.x, z.y - t.y) < z.r);
      const v = Math.hypot(t.vx, t.vy);
      const next = Math.max(0, v - t.spec.drag * (wet ? 0.35 : 1) * DT);
      if (v > 0) {
        t.vx *= next / v;
        t.vy *= next / v;
      }
    }
    if (this.overEdge(t) && (t.z < -4 || t.x > this.map.w + 8 || t.y > this.map.d + 8)) this.remove(t);
  }

  /** Belts, currents, trampolines and draughts work on furniture as well. Returns true if it is no longer here. */
  private carry(t: Thing): boolean {
    if (t.z > t.floor + 5) return false;
    const { on, z } = footing(this.about(t.x, t.y), t.x, t.y, t.z + 0.06, 0.04, RESTS);
    if (!on) return false;
    if (on.kind === 'rect' && on.gust && sideways(on.gust)) {
      if (!blowing(on.gust, this.tick)) return false;
      t.x += (on.gust.x ?? 0) * DT;
      t.y += (on.gust.y ?? 0) * DT;
      t.dirty = true;
      this.hitWalls(t);
      return !this.things.has(t.id);
    }
    if (on.kind === 'rect' && on.gust && t.spec.mass < 5 && t.z < z + on.gust.up * 0.7 && blowing(on.gust, this.tick)) {
      t.vz = Math.max(t.vz, 8.5 / Math.max(1, Math.sqrt(t.spec.mass)));
      t.dirty = true;
      return false;
    }
    if (on.turns && running(on, this.tick) && t.z <= z + 0.05 && t.vz <= 0) {
      const [cx, cy] = middle(on);
      const [s, c, dx, dy] = [Math.sin(on.turns * DT), Math.cos(on.turns * DT), t.x - cx, t.y - cy];
      Object.assign(t, { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c, dirty: true });
      this.hitWalls(t);
      return !this.things.has(t.id);
    }
    if (on.kind !== 'rect') return false;
    if (!on.vel || !running(on, this.tick) || t.z > z + 0.05 || t.vz > 0) return false;
    t.x += on.vel.x * DT;
    t.y += on.vel.y * DT;
    t.dirty = true;
    this.hitWalls(t);
    return !this.things.has(t.id);
  }
  /** A floor threw somebody back up. It is somebody's turn to hear about it. */
  private bounced(v: number): void {
    const b = this.mid;
    if (b) this.emit({ k: 'fx', id: v > 9 ? 'boing' : 'boink', x: c100(b.x), y: c100(b.y), z: c100(b.z) });
  }

  /** What a loose thing would land on from this height. The really big ones roll over furniture instead of parking on it. */
  private under(t: Thing, z: number): number {
    return footing(t.spec.mass > 24 ? this.slabs : this.about(t.x, t.y), t.x, t.y, z, 0.04, RESTS).z;
  }
  /** The street has changed under it, or never stops changing. Find out what it is standing on. */
  private look(t: Thing): void {
    if (t.rest === this.layoutTick && !this.moves) return;
    t.rest = this.layoutTick;
    const was = t.floor;
    t.floor = this.under(t, t.z + 0.06);
    // A lift takes its passengers with it.
    if (Math.abs(t.z - was) < 0.02 && t.vz <= 0 && t.floor !== t.z && Math.abs(t.floor - t.z) < 0.2) {
      t.z = t.floor;
      t.dirty = true;
    }
  }
  /** Whatever this tick added up to, nothing leaves it faster than the limit. */
  private capSpeeds(): void {
    for (const t of this.things.values()) {
      const v = Math.hypot(t.vx, t.vy);
      if (v > LIMITS.speed) {
        t.vx *= LIMITS.speed / v;
        t.vy *= LIMITS.speed / v;
      }
      t.vz = Math.max(-LIMITS.speed, Math.min(LIMITS.speed, t.vz));
    }
  }
  /** Standing on a hole. Nobody does for long. */
  private sunk(b: { x: number; y: number; z: number }): boolean {
    if (!this.pits || b.z > 0.05) return false;
    return !!footing(this.about(b.x, b.y), b.x, b.y, 0.02, 0).on?.pit;
  }
  private overEdge(t: Thing): boolean {
    return t.x > this.map.w + 0.3 || t.y > this.map.d + 0.3;
  }

  private land(t: Thing): void {
    t.z = t.floor;
    if (t.kind === 'egg') return this.detonate(t);
    if (this.sunk(t)) {
      this.emit({ k: 'fx', id: 'gulp', x: c100(t.x), y: c100(t.y) });
      return this.remove(t);
    }
    if (t.vz < -3) {
      this.clank(t, -t.vz);
      const hard = -t.vz;
      this.rides.landed(t, hard);
      const on = this.flows ? footing(this.about(t.x, t.y), t.x, t.y, t.z + 0.06, 0.04, RESTS).on : null;
      if (on?.spring) {
        t.vz = Math.min(15, Math.max(on.spring * 0.6, hard * 0.85));
        this.emit({ k: 'fx', id: 'boink', x: c100(t.x), y: c100(t.y), z: c100(t.z) });
        return;
      }
      t.vz = hard > 2.5 ? hard * t.spec.bounce * 0.6 : 0;
      t.vx *= 0.8;
      t.vy *= 0.8;
      if (hard > 9) this.punish(t, Math.sqrt(t.spec.mass) * hard * 0.9, t.cause);
    } else t.vz = 0;
    if (t.spec.weapon && weapon(t.spec.weapon).primary === 'swing') {
      t.flight = 0;
      t.bounces = 0;
      if (t.charges <= 0) this.retire(t);
    }
  }

  /** Thrown weapons spend a ricochet and keep their speed; everything else thuds. */
  private rebound(t: Thing, nx: number, ny: number, into: number, off: string): void {
    const live = t.bounces > 0;
    t.slant = 0;
    const e = live ? 0.97 : t.spec.bounce;
    const [vx, vy] = [t.vx, t.vy];
    t.vx += (1 + e) * into * nx;
    t.vy += (1 + e) * into * ny;
    if (into > 1.5) this.clank(t, into);
    if (live) {
      t.bounces--;
      t.flight = Math.max(t.flight, 0.55);
      t.grace = 0;
      t.cause = this.causes.add('bounce', off, NOBODY, t.cause, this.tick);
    } else if (t.flight > 0) t.flight = 0;
    this.rides.crash(t, into, vx, vy, off);
  }

  private hitWalls(t: Thing): void {
    const r = this.girth(t, 0.6);
    const big = t.kind === 'statue';
    if (t.x < r && t.vx < 0) {
      t.x = r;
      if (t.z < WALL_HEIGHT) this.rebound(t, 1, 0, -t.vx, 'wall');
      else t.vx = Math.abs(t.vx) * 0.5;
    }
    if (t.y < r && t.vy < 0) {
      t.y = r;
      if (t.z < WALL_HEIGHT) this.rebound(t, 0, 1, -t.vy, 'wall');
      else t.vy = Math.abs(t.vy) * 0.5;
    }
    // The railing stops things that roll; anything airborne leaves the block.
    if ((t.z < 0.35 || big) && t.z >= 0) {
      const road = !big && t.y > ARENA.road.y0 && t.y < ARENA.road.y1;
      if (t.x > this.map.w - r && t.x < this.map.w + 0.3 && t.vx > 0 && !road) {
        t.x = this.map.w - r;
        this.rebound(t, -1, 0, t.vx, 'railing');
      }
      if (t.y > this.map.d - r && t.y < this.map.d + 0.3 && t.vy > 0) {
        t.y = this.map.d - r;
        this.rebound(t, 0, -1, t.vy, 'railing');
      }
    }
  }

  /** Out of the way of something else. Beside the wall of the block there is nowhere else to go, and not through it. */
  private shift(t: Thing, x: number, y: number): void {
    if (x >= 0 || t.x < 0) t.x = x;
    if (y >= 0 || t.y < 0) t.y = y;
  }
  /** Returns true when `t` no longer exists. */
  private hitThings(t: Thing): boolean {
    if (t.kind === 'peel') return false;
    for (const o of [...this.things.values()]) {
      if (o === t || o.held >= 0 || (o.pad >= 0 && t.spec.wheels) || !this.things.has(o.id) || (o.broken && !o.spec.stands)) continue;
      const top = o.placed ? topOf(footprint({ ...o.placed, x: o.x, y: o.y, z: o.z }), t.x, t.y) : o.z + o.spec.height;
      if (t.z > top - (o.fixed ? RESTS : 0) || o.z > t.z + t.spec.height) continue;
      // Some things you go round. Some go over you.
      const over = t.kind === 'statue' && o.spec.mass < t.spec.mass * 0.4;
      if (over && o.broken) continue;
      if (!this.near(o, t.x, t.y, this.girth(t, 0.7))) continue;
      if (o.kind === 'peel') {
        if (t.kind === 'taxi') this.remove(o);
        continue;
      }
      let px = o.x;
      let py = o.y;
      const box = rectOf(o);
      if (o.fixed && box) {
        px = Math.max(o.x - box.w / 2, Math.min(t.x, o.x + box.w / 2));
        py = Math.max(o.y - box.d / 2, Math.min(t.y, o.y + box.d / 2));
      }
      let nx = t.x - px;
      let ny = t.y - py;
      let d = Math.hypot(nx, ny);
      if (d < 1e-4) {
        nx = -t.vx || 1;
        ny = -t.vy;
        d = Math.hypot(nx, ny);
      }
      nx /= d;
      ny /= d;
      const into = -((t.vx - o.vx) * nx + (t.vy - o.vy) * ny);
      if (into <= 0.2) continue;
      const root = Math.sqrt(t.spec.mass);
      const spent = this.causes.spent(t.cause);
      const cause = this.causes.add('hit', t.kind, NOBODY, t.cause, this.tick, o.kind);
      if (o.fixed) {
        const reach = this.girth(t, 0.7) + (box ? 0 : o.spec.radius);
        this.shift(t, px + nx * (reach + 0.01), py + ny * (reach + 0.01));
        if (!spent) this.punish(o, 1.5 * root * into, cause);
        if (o.broken && (!o.spec.stands || over)) {
          // Smashed clean through it.
          t.vx *= over ? 0.86 : 0.6;
          t.vy *= over ? 0.86 : 0.6;
          if (into > 1.5) this.clank(t, into);
        } else this.rebound(t, nx, ny, into, o.kind);
        this.punish(t, root * into * 0.7, cause);
      } else {
        const e = Math.max(t.spec.bounce, o.spec.bounce) * 0.8;
        const j = ((1 + e) * into) / (1 / t.spec.mass + 1 / o.spec.mass);
        const [tx, ty, ox, oy] = [t.vx, t.vy, o.vx, o.vy];
        t.vx += (j / t.spec.mass) * nx;
        t.vy += (j / t.spec.mass) * ny;
        if (o.drive) {
          o.drive.jolt += t.spec.mass * into;
          if (o.drive.jolt > 14) this.derail(o, cause);
        } else {
          o.vx -= (j / o.spec.mass) * nx;
          o.vy -= (j / o.spec.mass) * ny;
          if (into > 6) o.vz = Math.max(o.vz, Math.min(6, (j / o.spec.mass) * 0.3));
          o.cause = cause;
        }
        o.dirty = true;
        const overlap = t.spec.radius + o.spec.radius - Math.hypot(t.x - o.x, t.y - o.y);
        if (overlap > 0) this.shift(t, t.x + nx * overlap, t.y + ny * overlap);
        if (into > 1.5) this.clank(t, into);
        if (t.bounces > 0) {
          t.bounces--;
          t.grace = 0;
        }
        if (!spent) {
          this.punish(o, 1.2 * root * into, cause);
          this.punish(t, 0.8 * Math.sqrt(o.spec.mass) * into, cause);
        }
        // How much of a stop that was depends on what it was.
        this.rides.crash(t, j / t.spec.mass / (1 + e), tx, ty, o.kind);
        if (this.things.has(o.id) && !o.drive) this.rides.crash(o, j / o.spec.mass / (1 + e), ox, oy, t.kind);
      }
      if (!this.things.has(t.id)) return true;
    }
    return false;
  }

  /** Is this on its way from a Graviton Caster, and is anybody trying something with that? */
  private launched(t: Thing): boolean {
    if (!this.rules.tuning?.thrown) return false;
    for (let c = this.causes.get(t.cause); c; c = c.parent === NOBODY ? undefined : this.causes.get(c.parent)) if (c.what === 'graviton') return true;
    return false;
  }
  /** How much more a thing does for having been launched and weighing what it does. */
  private flung(t: Thing): number {
    const k = this.rules.tuning?.thrown;
    return k && this.launched(t) ? 1 + Math.max(0, t.spec.mass - k.from) * k.per : 1;
  }
  /** Contact between a loose thing and any owl. */
  private touchOwls(t: Thing): void {
    if (t.kind === 'peel') return;
    const tv = Math.hypot(t.vx, t.vy);
    for (const f of this.fighters.values()) {
      if (!this.active(f) || f.aboard === t.id || (t.grace > 0 && t.graceSlot === f.slot)) continue;
      if ((t.spec.seat || t.float > 0) && this.rides.lands(t, f)) continue;
      const b = f.body;
      const r = this.girth(t, 0.8) + BODY_RADIUS;
      const dx = b.x - t.x;
      const dy = b.y - t.y;
      const d = Math.hypot(dx, dy);
      if (d > r || t.z > b.z + OWL_HEIGHT || t.z + t.spec.height <= b.z + 0.02) continue;
      if (t.spec.weapon && t.fuse <= 0 && t.flight <= 0 && tv < 3) continue; // a pickup, not an obstacle
      const nx = d > 1e-4 ? dx / d : 1;
      const ny = d > 1e-4 ? dy / d : 0;
      if (f.shelter > 0 && this.brolly.sends(f, t)) return;
      const flung = b.stun > 0 && f.thrown !== NOBODY;
      const falling = t.vz < -4.5 && t.z > b.floor + 0.15 && t.spec.mass > 2;
      const side = (t.vx - b.vx) * nx + (t.vy - b.vy) * ny;
      const v = falling ? Math.max(side, -t.vz) : side;
      if (v <= 0.05) {
        if (tv < 1.5 && !flung && t.spec.mass < 8) this.nudge(t, -nx, -ny, r - d);
        continue;
      }
      if (t.spec.wheels && this.rides.scoop(t, f, tv, nx, ny)) return;
      const m = t.spec.mass;
      const w = t.spec.weapon && t.flight > 0 ? weapon(t.spec.weapon) : null;
      const amount = this.flung(t) * (w ? w.thrown * Math.min(1.3, tv / w.throwSpeed) * (t.mut === 'giant' ? 1.3 : 1) : t.spec.hurt * Math.sqrt(m) * Math.max(0, v - (falling ? 2 : 4)) * 1.75);
      const j = (1.35 * v) / (1 / m + 1 / OWL_MASS);
      const knock = w ? Math.max(12, w.knockback * 0.95) : Math.min(25, (j / OWL_MASS) * 1.35);
      if ((tv > 4 || flung || falling) && amount >= 3) {
        const parent = this.causes.get(t.cause) ? t.cause : f.thrown;
        const cause = this.causes.add('hit', t.kind, NOBODY, parent, this.tick, 'owl', f.slot);
        const was = t.cause;
        this.hurt(f, {
          prop: t.kind, amount: Math.min(this.launched(t) ? this.rules.tuning!.thrown!.most : 130, amount), kind: w ? w.kind : falling && m > 3 ? 'crush' : t.kind === 'taxi' ? 'vehicle' : 'object', cause,
          dx: nx, dy: ny, knock, lift: w ? Math.min(9, w.lift) : falling ? Math.min(5, knock * 0.3) : Math.min(12, knock * 0.55), stun: w ? w.stun * 0.8 : Math.min(0.6, 0.15 + knock * 0.03), key: `t${t.id}`,
        });
        // Not here, or on its way back to where it came from.
        if (!this.things.has(t.id) || t.cause !== was) return;
        if (falling) t.vz *= -0.2;
        else {
          t.vx -= (j / m) * nx * 0.9;
          t.vy -= (j / m) * ny * 0.9;
        }
        if (t.bounces > 0) {
          t.bounces--;
          t.cause = this.causes.add('bounce', 'owl', NOBODY, t.cause, this.tick);
          t.grace = 0;
        }
        t.dirty = true;
        this.punish(t, Math.sqrt(OWL_MASS) * v * 0.8, cause);
        if (!this.things.has(t.id)) return;
      } else {
        // The owl ran into it: a kick, or a flying owl clearing a table.
        const jk = (1.5 * v) / (1 / m + 1 / (OWL_MASS * (charging(b) ? 1.6 : 1)));
        t.vx -= (jk / m) * nx;
        t.vy -= (jk / m) * ny;
        if (v > 6) t.vz = Math.max(t.vz, 2.2);
        const moving = tv > 2 && this.causes.get(t.cause);
        // Walking into something that is after you does not make it your idea.
        if (t.alive <= 0 && t.kind !== 'honker') t.cause = flung ? this.causes.add('hit', 'owl', NOBODY, f.thrown, this.tick, t.kind, f.slot) : this.causes.add('kick', t.kind, f.slot, moving ? t.cause : NOBODY, this.tick);
        t.dirty = true;
        if (v > 3) this.clank(t, v);
        if (v > 8) this.punish(t, v * 1.6, t.cause);
        if (!this.things.has(t.id)) return;
      }
      this.nudge(t, -nx, -ny, r - d);
    }
  }
  private nudge(t: Thing, nx: number, ny: number, by: number): void {
    if (by <= 0) return;
    t.x += nx * by;
    t.y += ny * by;
    t.dirty = true;
  }

  punish(t: Thing, dmg: number, cause: number): void {
    if (t.kind === 'bouncer') return this.doorman.annoy(dmg, cause);
    if (t.spec.machine) return this.machines.press(t, dmg, cause);
    if (t.kind === 'van') return this.van.hit(dmg, cause);
    if (t.kind === 'statue') return this.mascot.hit(dmg, cause);
    if (dmg >= 7 && !t.broken) {
      if (t.spec.holds) this.block.shake(t, cause);
      if (t.spec.alarm && dmg >= 12) this.block.offend(t, cause);
    }
    if (!Number.isFinite(t.hp) || t.broken || this.causes.spent(cause)) return;
    if (t.kind === 'sign' && t.fixed) {
      if (dmg < 6) return;
      // Hanging things do not break first. They come down.
      t.fixed = false;
      t.cause = this.causes.add('break', 'sign', NOBODY, cause, this.tick);
      t.ttl = t.spec.ttl ?? 9;
      t.dirty = true;
      this.bill(t, cause);
      this.emit({ k: 'break', id: t.id, t: kindCode(t.kind), x: c100(t.x), y: c100(t.y), z: c100(t.z), a: 0 });
      return;
    }
    const before = t.hp;
    t.hp -= dmg;
    const half = (t.spec.hp * this.chaos.toughness) / 2;
    if (before > half && t.hp <= half) t.dirty = true;
    if (t.hp <= 0) this.smash(t, cause);
  }

  /** Money, on the ground, for whoever is quickest. */
  spill(x: number, y: number, n: number, by: number, z = 0): void {
    this.hooks.spill(x, y, n, by, z);
  }
  codeOf(t: Thing): number {
    return kindCode(t.kind);
  }
  bill(t: Thing, cause: number): void {
    const inc = this.causes.incident(cause);
    if (inc) inc.property += t.spec.value;
    const f = this.fighters.get(this.causes.credit(cause));
    if (f) f.stats.property += t.spec.value;
  }

  private smash(t: Thing, cause: number): void {
    t.broken = true;
    t.dirty = true;
    const node = this.causes.add('break', t.kind, NOBODY, cause, this.tick);
    this.bill(t, cause);
    this.emit({ k: 'break', id: t.id, t: kindCode(t.kind), x: c100(t.x), y: c100(t.y), z: c100(t.z), a: c100(Math.atan2(t.vy, t.vx)) });
    const { rng } = this;
    switch (t.spec.onBreak) {
      case 'garbage': {
        for (let i = 0; i < 2; i++) this.fling('peel', t, node, 4.5, 4);
        this.fling('can', t, node, 6, 4);
        if (rng() < 0.22 + this.chaos.weirdness * 0.6) this.release(t.x, t.y, node);
        break;
      }
      case 'geyser':
        this.addZone('geyser', t.x, t.y, 0.8, 9, node, t.z);
        this.addZone('puddle', t.x, t.y, 1.9, 24, node, t.z);
        break;
      case 'cans': {
        // They come out of the front, which faces away from the nearest wall.
        const face = t.y < 1 ? Math.PI / 2 : t.x < 1 ? 0 : rng() * Math.PI * 2;
        for (let i = 0; i < 7; i++) {
          const a = face + (i / 6 - 0.5) * 2.3 + (rng() - 0.5) * 0.2;
          const can = this.spawn('can', t.x + Math.cos(face) * 0.75, t.y + Math.sin(face) * 0.75, t.z + 0.9, node);
          if (!can) break;
          const v = (13 + rng() * 6) * this.chaos.projectileSpeed;
          can.vx = Math.cos(a) * v;
          can.vy = Math.sin(a) * v;
          can.vz = 1 + rng() * 2.5;
        }
        this.hooks.food(t.x + Math.cos(face) * 1.2, t.y + Math.sin(face) * 1.2, t.z, 1);
        break;
      }
      case 'wreck':
        t.cause = node;
        t.fuse = 0.9;
        break;
      case 'sparks':
        this.addZone('sparks', t.x, t.y, 1.05, 11, node, t.z);
        break;
      case 'food':
        for (let i = 0; i < 3; i++) this.fling('can', t, node, 7, 4);
        this.hooks.spill(t.x, t.y, 2, NOBODY, t.z);
        this.hooks.food(t.x, t.y, t.z, 2);
        break;
      case 'gear': {
        const w = t.inside && this.supply.unpack(t.inside.id, t.inside.mut, t.x, t.y, t.z + 0.3);
        if (w) w.vz = 5;
        t.inside = null;
        break;
      }
      case 'feathers':
        this.hooks.spill(t.x, t.y, Math.max(1, t.loot), NOBODY, t.z);
        t.loot = 0;
        break;
      case 'parcel':
        this.unwrap(t, node);
        break;
      case 'glass':
        this.block.noise(t.x, t.y, 1.2, node);
        break;
      case 'collapse':
        this.collapse(t, node);
        break;
      default:
    }
    if (t.fixed) this.rebuildSolids();
    else if (t.spec.onBreak !== 'wreck') this.remove(t);
    this.sag(t, node);
  }

  /** Three things nobody should have, a pizza, and a great deal of money. */
  private unwrap(t: Thing, cause: number): void {
    const all = (r?: Rarity) => this.supply.choices.filter((id) => !r || weapon(id).rarity === r);
    const pick = (r: Rarity) => {
      // The best of what is switched on, if none of the best is.
      const list = all(r).length ? all(r) : all();
      return list[Math.floor(this.rng() * list.length)];
    };
    for (const [i, r] of (['legendary', 'legendary', 'epic'] as const).entries()) {
      const id = pick(r);
      const w = id && this.supply.unpack(id, 'none', t.x, t.y, t.z + 0.8);
      if (!w) continue;
      const a = (i / 3) * Math.PI * 2 + this.rng();
      Object.assign(w, { vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, vz: 8, cause, dirty: true });
    }
    this.hooks.spill(t.x, t.y, 14, NOBODY, t.z);
    this.hooks.food(t.x, t.y, t.z, 2);
    this.emit({ k: 'fx', id: 'party', x: c100(t.x), y: c100(t.y), z: c100(t.z) });
  }

  /** It was holding something up. With half the legs gone, so is that. */
  private sag(t: Thing, cause: number): void {
    const name = this.map.layout[t.id]?.leg;
    if (!name) return;
    const legs = this.map.layout.flatMap((p, id) => (p.leg === name ? [this.things.get(id)] : []));
    if (legs.filter((l) => l && l.fixed && !l.broken).length * 2 > legs.length) return;
    this.map.layout.forEach((p, id) => {
      const up = p.stands === name ? this.things.get(id) : undefined;
      if (up && !up.broken) this.smash(up, cause);
    });
  }
  /** A floor stops being one. What was on it finds out, and so does whatever was under it. */
  private collapse(t: Thing, cause: number): void {
    const box = rectOf(t) ?? { w: 1, d: 1 };
    const over = (x: number, y: number) => Math.abs(x - t.x) < box.w / 2 + 0.2 && Math.abs(y - t.y) < box.d / 2 + 0.2;
    const top = t.z + tallOf(t);
    this.rebuildSolids();
    for (const f of this.living()) {
      if (!over(f.body.x, f.body.y) || Math.abs(f.body.z - top) > 0.4) continue;
      f.thrown = cause;
      f.decision = 'standing on something somebody else was hitting';
      f.body.hop = false;
      f.body.stun = Math.max(f.body.stun, 0.25);
    }
    for (const o of [...this.things.values()]) if (o !== t && o.fixed && !o.spec.slab && o.z > 0.3 && over(o.x, o.y) && Math.abs(o.z - top) < 0.2) this.tricks.uproot(o, cause);
    const n = Math.min(8, Math.round((box.w * box.d) / 1.2));
    for (let i = 0; i < n; i++) {
      const plank = this.spawn('plank', t.x + (this.rng() - 0.5) * box.w * 0.85, t.y + (this.rng() - 0.5) * box.d * 0.85, t.z, cause);
      if (!plank) break;
      Object.assign(plank, { vx: (this.rng() - 0.5) * 3, vy: (this.rng() - 0.5) * 3, vz: this.rng() * 1.5 });
    }
    this.block.noise(t.x, t.y, 3, cause);
  }

  fling(kind: ThingKind, from: { x: number; y: number; z?: number }, cause: number, speed: number, up: number): Thing | null {
    const a = this.rng() * Math.PI * 2;
    const t = this.spawn(kind, from.x + Math.cos(a) * 0.4, from.y + Math.sin(a) * 0.4, (from.z ?? 0) + 0.6, cause);
    if (!t) return null;
    const v = speed * (0.7 + this.rng() * 0.6);
    t.vx = Math.cos(a) * v;
    t.vy = Math.sin(a) * v;
    t.vz = up;
    return t;
  }
  release(x: number, y: number, cause: number): void {
    const r = this.fling('raccoon', { x, y }, cause, 4, 4);
    if (r) r.legs = 1;
  }

  /** Tidied away, not destroyed. */
  private retire(t: Thing): void {
    if (this.rides.crew(t).length) return void (t.ttl = 3);
    if (t.loot > 0) this.hooks.spill(t.x, t.y, t.loot, NOBODY, t.z);
    this.emit({ k: 'fx', id: 'poof', x: c100(t.x), y: c100(t.y) });
    this.remove(t);
  }

  private detonate(t: Thing): void {
    t.fuse = 0;
    if (t.kind === 'egg') {
      this.addBlast(t.x, t.y, 1.95, 44, t.cause, 'egg', t.z);
      this.emit({ k: 'fx', id: 'yolk', x: c100(t.x), y: c100(t.y), z: c100(t.z) });
      return this.remove(t);
    }
    if (t.kind === 'duck') {
      const w = weapon('duck');
      const big = t.mut === 'giant' ? 1.35 : 1;
      this.addBlast(t.x, t.y, blastOf('duck', t.mut === 'giant'), w.damage * big, t.cause, 'duck', t.z);
      this.remove(t);
      return;
    }
    if (t.kind === 'comet') return this.guns.bang(t);
    if (t.kind === 'disco') {
      this.tricks.party(t.x, t.y, weapon('disco').range * (t.mut === 'giant' ? 1.35 : 1), t.cause, t.floor);
      this.remove(t);
      return;
    }
    if (t.kind === 'barrel') {
      this.addBlast(t.x, t.y, blastOf('barrel', false), 72, t.cause, 'barrel', t.z);
      this.addZone('fire', t.x, t.y, 1, 4, t.cause, t.floor);
      return this.remove(t);
    }
    // Cars and taxis: a bigger bang, a fire, and tires with places to be.
    this.addBlast(t.x, t.y, blastOf(t.kind, false), 78, t.cause, t.kind, t.z);
    this.addZone('fire', t.x, t.y, 1.2, 6, t.cause, t.z);
    for (let i = 0; i < 2; i++) this.fling('tire', t, t.cause, 12, 5);
    if (!t.fixed) this.remove(t);
  }

  addBlast(x: number, y: number, r: number, power: number, cause: number, what: Blast['what'], z = 0): void {
    if (this.causes.spent(cause)) {
      this.emit({ k: 'fx', id: 'fizzle', x: c100(x), y: c100(y) });
      return;
    }
    if (this.blasts.length < 24) this.blasts.push({ x, y, z, r: r * this.chaos.blastRadius, power, cause, what });
  }

  private flushBlasts(): void {
    for (const b of this.blasts.splice(0, LIMITS.blastsPerTick)) {
      const node = this.causes.add('blast', b.what, NOBODY, b.cause, this.tick);
      this.mascot.shake(b.x, b.y, b.power, node);
      this.block.noise(b.x, b.y, 3, node);
      this.machines.banged(b.x, b.y, b.z, b.r, node, b.power);
      if (b.z < 1) this.block.jolt(b.x, b.y, b.r * 0.7, node);
      this.emit({ k: 'boom', x: c100(b.x), y: c100(b.y), ...(b.z > 0.05 ? { z: c100(b.z) } : {}), r: c100(b.r), t: b.what === 'owl' ? -1 : kindCode(b.what === 'gas' ? 'barrel' : b.what) });
      this.tethers.blown(b.x, b.y, b.z, b.r, b.power);
      const w = weapon('duck');
      const starter = this.fighters.get(this.causes.credit(b.cause));
      let caught = false;
      for (const f of this.living()) {
        const dx = f.body.x - b.x;
        const dy = f.body.y - b.y;
        const d = Math.hypot(dx, dy, (f.body.z - b.z) * 0.6);
        if (d > b.r + 0.4 || floorBetween(this.slabs, b.x, b.y, b.z + 0.3, f.body.x, f.body.y, f.body.z + 0.5)) continue;
        const k = 1 - (d / (b.r + 0.4)) * 0.62;
        const did = this.hurt(f, { amount: b.power * k, kind: 'blast', cause: node, dx: dx || 0.01, dy, knock: w.knockback * k, lift: w.lift * k, stun: w.stun, key: `x${node}` });
        if (did && f !== starter) caught = true;
      }
      if (starter) {
        starter.stats.blasts++;
        if (caught) starter.stats.hits++;
      }
      for (const t of [...this.things.values()]) {
        if (t.held >= 0 || !this.near(t, b.x, b.y, b.r) || t.z > b.z + b.r || t.z + tallOf(t) < b.z - b.r * 0.6) continue;
        const dx = t.x - b.x;
        const dy = t.y - b.y;
        const d = Math.hypot(dx, dy) || 0.01;
        // Floors have a size of their own, so it is the nearest part of one that counts.
        const far = t.placed ? outside(footprint({ ...t.placed, x: t.x, y: t.y }), b.x, b.y) : d;
        const k = Math.max(0.25, 1 - (far / (b.r + t.spec.radius)) * 0.65);
        if (t.drive) this.derail(t, node, dx / d, dy / d);
        if (t.kind === 'taxi' && !t.tireLost) {
          t.tireLost = true;
          const tire = this.spawn('tire', t.x + (dx / d) * 0.9, t.y + (dy / d) * 0.9, 0.3, node);
          if (tire) {
            const a = Math.atan2(dy, dx) + (this.rng() - 0.5) * 1.2;
            tire.vx = Math.cos(a) * 15 * k + t.vx * 0.3;
            tire.vy = Math.sin(a) * 15 * k;
            tire.vz = 3;
          }
        }
        if (t.kind === 'statue') this.mascot.launch((dx / d) * 6.5 * k, (dy / d) * 6.5 * k, node);
        if (!t.fixed) {
          const v = (w.shove * k) / Math.sqrt(t.spec.mass);
          t.vx += (dx / d) * v;
          t.vy += (dy / d) * v;
          t.vz = Math.max(t.vz, 9.5 * k * Math.min(1, 2 / t.spec.mass + 0.35));
          t.cause = node;
          t.flight = 0;
          t.grace = 0;
          t.dirty = true;
          // Ducks take each other's explosions personally.
          t.float = 0;
          if (t.kind === 'duck') t.fuse = t.fuse > 0 ? Math.min(t.fuse, 0.2) : 0.25;
        }
        this.punish(t, b.power * k * 0.85, node);
      }
      for (const z of this.zones) if (z.kind === 'fire' && Math.hypot(z.x - b.x, z.y - b.y) < b.r) z.ttl = Math.max(z.ttl, 3);
    }
  }

  /* ---------- traffic ---------- */

  private stepTaxi(): void {
    if (this.map.shut) return;
    if (this.taxi) {
      this.taxi.left -= DT;
      if (this.taxi.left > 0) return;
      const { lane, dir, cause } = this.taxi;
      this.taxi = null;
      const t = this.spawn('taxi', 1, ARENA.lanes[lane]!, 0, cause);
      if (!t) return;
      t.x = dir === 1 ? -7 : this.map.w + 6;
      t.ttl = Infinity;
      t.drive = { lane, dir, jolt: 0 };
      t.vx = dir * 13;
      t.a = dir === 1 ? 0 : Math.PI;
      return;
    }
    this.taxiIn -= DT;
    if (this.taxiIn > 0) return;
    const rush = this.taxiRush > 0;
    if (rush) this.taxiRush--;
    const lane = this.rng() < 0.5 ? 0 : 1;
    const dir = lane === 0 ? 1 : -1;
    this.taxi = { lane, dir, left: rush ? 0.9 : 1.5, cause: rush ? this.rushCause : NOBODY };
    this.taxiIn = rush ? 0.5 : (5 + this.rng() * 5) / (1 + this.chaos.events * 0.12);
    this.emit({ k: 'horn', lane, dir });
  }

  /** Stopped in the road, was it. */
  private rearEnd(t: Thing, van: Thing): void {
    const dir = t.drive!.dir;
    const cause = this.causes.add('crash', 'taxi', NOBODY, t.cause, this.tick, 'van');
    this.clank(van, 16);
    this.punish(van, 90, cause);
    this.derail(t, cause, -dir);
    t.vx = -dir * 5;
    // It has a second or so to be somewhere else. So do you.
    this.punish(t, 400, cause);
  }

  private driveTaxi(t: Thing): void {
    const drive = t.drive!;
    t.dirty = true;
    t.vx = drive.dir * 13;
    t.vy = 0;
    t.x += t.vx * DT;
    if (drive.dir === 1 ? t.x > this.map.w + 5 : t.x < -7) return this.remove(t);
    const HL = 1.25;
    const HW = 0.66;
    for (const f of this.living()) {
      const b = f.body;
      if (b.z > 1.2) continue;
      const cx = Math.max(t.x - HL, Math.min(b.x, t.x + HL));
      const cy = Math.max(t.y - HW, Math.min(b.y, t.y + HW));
      if (Math.hypot(b.x - cx, b.y - cy) >= BODY_RADIUS) continue;
      const parent = this.causes.get(t.cause) ? t.cause : f.thrown;
      const cause = this.causes.add('crash', 'taxi', NOBODY, parent, this.tick);
      if (f.thrown === NOBODY) f.decision = 'standing in the road';
      this.hurt(f, {
        amount: 100, kind: 'vehicle', cause, dx: drive.dir * 0.75, dy: b.y >= t.y ? 0.8 : -0.8, knock: 20, lift: 12, stun: 0.7, key: `t${t.id}`,
      });
    }
    const van = this.van.thing;
    if (van && Math.abs(van.x - t.x) < HL + VAN.w / 2 && Math.abs(van.y - t.y) < HW + VAN.d / 2) return this.rearEnd(t, van);
    const duck = this.mascot.thing;
    if (duck?.fixed && Math.abs(duck.x - t.x) < HL + 0.9 && Math.abs(duck.y - t.y) < HW + 0.9) {
      // The duck wins. The duck also leaves.
      const cause = this.causes.add('crash', 'taxi', NOBODY, t.cause, this.tick, 'statue');
      this.mascot.launch(drive.dir * 10, (duck.y >= t.y ? 1 : -1) * (2 + this.rng() * 3), cause);
      this.clank(duck, 16);
      this.derail(t, cause, -drive.dir);
      return this.punish(t, 400, cause);
    }
    for (const o of [...this.things.values()]) {
      if (o === t || o.z > 1.2 || o.fixed || o.kind === 'van') continue;
      const cx = Math.max(t.x - HL, Math.min(o.x, t.x + HL));
      const cy = Math.max(t.y - HW, Math.min(o.y, t.y + HW));
      if (Math.hypot(o.x - cx, o.y - cy) >= o.spec.radius) continue;
      const cause = this.causes.add('crash', 'taxi', NOBODY, this.causes.get(o.cause) ? o.cause : t.cause, this.tick, o.kind);
      if (o.kind === 'peel') {
        this.remove(o);
        return this.derail(t, this.causes.add('slip', 'peel', NOBODY, o.cause, this.tick, 'taxi'));
      }
      const v = 17 / Math.max(1, Math.sqrt(o.spec.mass) * 0.8);
      o.vx = drive.dir * v;
      o.vy = (o.y >= t.y ? 1 : -1) * v * (0.35 + this.rng() * 0.4);
      o.vz = 4;
      o.cause = cause;
      o.dirty = true;
      this.clank(o, 13);
      this.punish(o, 30, cause);
      drive.jolt += o.spec.mass * 6;
      // Heavy enough, and the taxi stops being a taxi.
      if (drive.jolt > 14) return this.derail(t, cause);
    }
  }

  /** The driver has lost interest. From here on it is just mass and speed. */
  derail(t: Thing, cause: number, dx = 0, dy = this.rng() < 0.5 ? 1 : -1): void {
    if (!t.drive) return;
    t.drive = null;
    t.cause = cause;
    t.ttl = t.spec.ttl ?? 6;
    t.vx += dx * 4;
    t.vy += dy * (4 + this.rng() * 3);
    t.x = Math.max(-1, Math.min(this.map.w - 0.2, t.x));
    this.emit({ k: 'fx', id: 'skid', x: c100(t.x), y: c100(t.y) });
  }

  /* ---------- small animals ---------- */

  closest(x: number, y: number, want: (f: Fighter) => boolean = () => true): Fighter | null {
    let best: Fighter | null = null;
    let near = Infinity;
    for (const f of this.living()) {
      if (f.safe > 0 || !want(f)) continue;
      const d = Math.hypot(f.body.x - x, f.body.y - y);
      if (d < near) [near, best] = [d, f];
    }
    return best;
  }
  private walk(t: Thing, to: { x: number; y: number }, speed: number): void {
    const a = Math.atan2(to.y - t.y, to.x - t.x);
    t.vx += (Math.cos(a) * speed - t.vx) * 0.2;
    t.vy += (Math.sin(a) * speed - t.vy) * 0.2;
    t.dirty = true;
  }
  private scurry(t: Thing): void {
    if (t.z > t.floor + 0.05) return;
    const f = this.closest(t.x, t.y, (o) => Math.abs(o.body.z - t.z) < 1.6);
    if (!f) return;
    this.walk(t, f.body, 5);
    if (this.rng() < 0.06) t.vz = 3;
    if (t.cool > 0 || Math.hypot(f.body.x - t.x, f.body.y - t.y) > 0.95 || Math.abs(f.body.z - t.z) > 0.6) return;
    t.cool = 1.1;
    const cause = this.causes.add('bite', 'raccoon', NOBODY, t.cause, this.tick);
    this.hurt(f, { amount: 11, kind: 'bite', cause, dx: f.body.x - t.x, dy: f.body.y - t.y, knock: 3, lift: 2, stun: 0, key: `r${t.id}` });
    t.loot += this.hooks.stolen(f);
  }
  /** Dead, but not in a hurry about it. */
  private shamble(t: Thing): void {
    if (t.z > t.floor + 0.05) return;
    const big = t.mut === 'giant' ? 1.6 : 1;
    const f = this.closest(t.x, t.y, (o) => o.body.z - t.z < 2.6);
    if (!f) return;
    // One foot drags.
    const lurch = 0.55 + 0.9 * Math.max(0, Math.sin(this.tick * 0.2 + t.id * 2));
    this.walk(t, f.body, (big > 1 ? 2.3 : 2.9) * lurch);
    t.a = Math.atan2(f.body.y - t.y, f.body.x - t.x);
    const up = f.body.z - t.z;
    if (up > 0.5 && this.rng() < 0.05) t.vz = 8;
    if (t.cool > 0 || Math.hypot(f.body.x - t.x, f.body.y - t.y) > 0.75 * big + 0.2 || Math.abs(up) > 0.8) return;
    t.cool = 1.15;
    const cause = this.causes.add('bite', 'pigeon', NOBODY, t.cause, this.tick);
    this.hurt(f, { amount: big > 1 ? 26 : 12, kind: 'bite', cause, dx: f.body.x - t.x, dy: f.body.y - t.y, knock: 5 * big, lift: 4 * big, stun: big > 1 ? 0.3 : 0, key: `p${t.id}` });
  }
  /** It was fine until the light got to it. */
  crumble(t: Thing): void {
    t.loot = 0;
    this.emit({ k: 'fx', id: 'crumble', x: c100(t.x), y: c100(t.y), z: c100(t.z) });
    this.remove(t);
  }
  private waddle(t: Thing): void {
    const f = this.closest(t.x, t.y);
    if (f && t.z <= t.floor + 0.05) this.walk(t, f.body, 2.7);
  }

  private stepMagnet(): void {
    const m = this.magnet!;
    m.left -= DT;
    const f = this.fighters.get(m.slot);
    if (m.left <= 0 || !f || !this.active(f)) {
      this.magnet = null;
      return;
    }
    for (const t of this.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.spec.mass > 12 || t.kind === 'peel') continue;
      const dx = f.body.x - t.x;
      const dy = f.body.y - t.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = 34 / Math.sqrt(t.spec.mass);
      t.vx += (dx / d) * pull * DT;
      t.vy += (dy / d) * pull * DT;
      if (t.z < 0.6) t.vz = Math.max(t.vz, 2);
      t.cause = m.cause;
      t.grace = 0;
      t.dirty = true;
    }
  }

  /* ---------- hazards ---------- */

  addZone(kind: ZoneKind, x: number, y: number, r: number, ttl: number, cause: number, z = 0): void {
    // The oldest makes room, unless it is a hole. Holes do not heal.
    if (this.zones.length >= LIMITS.zones) this.zones.splice(Math.max(0, this.zones.findIndex((z) => z.kind !== 'hole')), 1);
    this.zones.push({ id: this.nextZone++, kind, x, y, z: z > 0.05 ? this.floorAt(x, y, z + 0.3) : 0, r, ttl, cause, live: kind === 'sparks' });
    this.zonesDirty = true;
  }

  zonesChanged(): void {
    this.zonesDirty = true;
  }
  private stepZones(): void {
    for (const z of this.zones) z.ttl -= DT;
    if (this.zones.some((z) => z.ttl <= 0)) {
      this.zones = this.zones.filter((z) => z.ttl > 0);
      this.zonesDirty = true;
    }
    if (this.tick % 5 === 0) this.mixZones();
    for (const z of this.zones) {
      if (z.kind === 'party' || z.kind === 'hole' || z.kind === 'gas') continue;
      for (const f of this.living()) {
        const b = f.body;
        if (Math.abs(b.z - z.z) > 0.35 || Math.hypot(b.x - z.x, b.y - z.y) > z.r + 0.15) continue;
        const word = z.kind === 'puddle' ? 'live puddle' : z.kind;
        if (z.kind === 'geyser') {
          const cause = this.causes.add('spray', 'hydrant', NOBODY, z.cause, this.tick, 'owl', f.slot);
          const a = this.rng() * Math.PI * 2;
          if (this.hurt(f, { amount: 5, kind: 'object', cause, dx: Math.cos(a), dy: Math.sin(a), knock: 6.5, lift: 15, stun: 0.55, key: `z${z.id}` })) {
            this.emit({ k: 'spray', x: c100(z.x), y: c100(z.y) });
          }
        } else if (z.kind === 'sparks' || (z.kind === 'puddle' && z.live)) {
          const cause = this.causes.add('shock', word, NOBODY, z.cause, this.tick);
          if (this.hurt(f, { amount: 15, kind: 'shock', cause, dx: 0, dy: 0, knock: 0, lift: 3.4, stun: 0.3, key: 'shock' })) this.emit({ k: 'zap', p: f.slot });
        } else if (z.kind === 'fire') {
          const cause = this.causes.add('burn', 'fire', NOBODY, z.cause, this.tick);
          this.hurt(f, { amount: 11, kind: 'burn', cause, dx: b.x - z.x, dy: b.y - z.y, knock: 5, lift: 3, stun: 0, key: 'burn' });
        }
      }
      if (z.kind !== 'geyser' && z.kind !== 'fire') continue;
      for (const t of this.things.values()) {
        if (t.fixed || t.drive || t.held >= 0 || Math.abs(t.z - z.z) > 0.3 || Math.hypot(t.x - z.x, t.y - z.y) > z.r + 0.1) continue;
        if (z.kind === 'geyser' && t.spec.mass < 9) {
          const a = this.rng() * Math.PI * 2;
          t.vz = 11 / Math.max(1, Math.sqrt(t.spec.mass) * 0.7);
          t.vx += Math.cos(a) * 5;
          t.vy += Math.sin(a) * 5;
          t.cause = this.causes.add('spray', 'hydrant', NOBODY, z.cause, this.tick, t.kind);
          t.dirty = true;
        } else if (z.kind === 'fire' && t.kind === 'duck' && !(t.fuse > 0 && t.fuse < 0.2)) {
          t.cause = this.causes.add('burn', 'fire', NOBODY, this.causes.get(t.cause) ? t.cause : z.cause, this.tick);
          t.fuse = 0.15;
        }
      }
    }
  }

  /** Water puts out fire and carries current. */
  private mixZones(): void {
    const touch = (a: Zone, b: Zone) => Math.abs(a.z - b.z) < 0.5 && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.1;
    for (const p of this.zones) {
      if (p.kind !== 'puddle') continue;
      const spark = this.zones.find((z) => z !== p && z.live && touch(p, z));
      if (!!spark !== p.live) {
        p.live = !!spark;
        // Whoever broke the lamp owns what the water does next.
        if (spark) p.cause = this.causes.add('shock', 'sparks', NOBODY, spark.cause, this.tick);
        this.zonesDirty = true;
      }
      for (const z of this.zones) {
        if (z.kind !== 'fire' || !touch(p, z) || z.ttl <= 0) continue;
        z.ttl = 0;
        this.emit({ k: 'fx', id: 'steam', x: c100(z.x), y: c100(z.y) });
      }
    }
  }

  /* ---------- supply ---------- */

  /** Where somebody is standing in a ring waiting to win something. Nothing else is to turn up in it. */
  ring: { x: number; y: number; r: number } | null = null;
  freeSpot(r: number, away = 2): [number, number, number] | null {
    let best: [number, number, number] | null = null;
    let bestScore = -1;
    for (let i = 0; i < 16; i++) {
      const x = 0.8 + this.rng() * (this.map.w - 1.6);
      const y = 0.8 + this.rng() * (this.map.d - 1.6);
      const z = this.open(x, y, r);
      if (z === null) continue;
      if (this.ring && Math.hypot(this.ring.x - x, this.ring.y - y) < this.ring.r + r) continue;
      if ([...this.map.pads, ...this.map.food].some(([px, py, pz = 0]) => Math.abs(pz - z) < 1 && Math.hypot(px - x, py - y) < PAD.item.r + r)) continue;
      let near = away;
      for (const f of this.living()) near = Math.min(near, Math.hypot(f.body.x - x, f.body.y - y));
      for (const t of this.things.values()) if (!t.fixed) near = Math.min(near, Math.hypot(t.x - x, t.y - y) + 0.6);
      if (near > bestScore) [bestScore, best] = [near, [x, y, z]];
      if (near >= away) break;
    }
    return best;
  }

  private nextEvent(): number {
    return this.chaos.events > 0 ? (60 / this.chaos.events) * (0.6 + this.rng() * 0.8) : Infinity;
  }
  private streetEvents(): void {
    this.eventIn -= DT;
    if (this.eventIn > 0) return;
    this.eventIn = this.nextEvent();
    this.odd(pickOddity(this.rng, this.chaos, false, this.rules.off), NOBODY, this.causes.add('event', 'fate', NOBODY, NOBODY, this.tick));
  }

  /* ---------- telling people ---------- */

  emit(e: RoundEvent): void {
    // Noise is the first thing to go when a lot is happening.
    const noise = e.k === 'clank' || e.k === 'squeak' || e.k === 'fx';
    if (this.events.length < (noise ? LIMITS.eventsPerSnapshot * 0.6 : LIMITS.eventsPerSnapshot * 3)) this.events.push(e);
  }
  clank(t: Thing, force: number): void {
    if (force > 2.5) this.emit({ k: 'clank', t: kindCode(t.kind), x: c100(t.x), y: c100(t.y), z: c100(t.z), f: c100(Math.min(30, force)) });
  }
  note(kind: CauseKind, what: string, by: number, parent: number, to = '', owl: number = NOBODY): number {
    return this.causes.add(kind, what, by, parent, this.tick, to, owl);
  }

  snapshot(full: boolean, score: (slot: number) => number): RoundSnapshot {
    const p: PlayerRow[] = [];
    const q: CombatRow[] = [];
    for (const f of this.fighters.values()) {
      const b = f.body;
      p.push([
        f.slot, c100(b.x), c100(b.y), c100(b.vx), c100(b.vy), c100(b.a), Math.round(b.dash * 1000), Math.round(b.cool * 1000), Math.round(b.stun * 1000),
        score(f.slot), (f.safe > 0 ? FLAG_SAFE : 0) | (f.away ? FLAG_AWAY : 0) | (b.dashed ? FLAG_DASHED : 0),
      ]);
      const status =
        (f.ticking > 0 ? STATUS.ticking : 0) | (f.taunt > 0 ? STATUS.taunting : 0) | (f.grit > 0 ? STATUS.grit : 0) |
        (f.swing || f.press > 0 ? STATUS.swinging : 0) | (f.hand?.mut === 'giant' ? STATUS.giant : 0) | (f.hand?.mut === 'triplets' ? STATUS.triplets : 0) |
        (f.shelter > 0 ? STATUS.sheltered : 0) | (f.fizz > 0 ? STATUS.fizzing : 0) | (f.label > 0 ? STATUS.labelled : 0) | (f.tag > 0 ? STATUS.tagged : 0) |
        (f.ads > 0 || f.draw > 0 ? STATUS.aiming : 0) | (f.unseen > 0 && f.glimpse <= 0 ? STATUS.unseen : 0) | (f.air >= 0 ? STATUS.calling : 0) | (this.legends.last?.by === f.slot ? STATUS.tolling : 0) |
        (f.flop !== NOBODY ? STATUS.flopping : 0) | (f.float > 0 ? STATUS.floating : 0) | (f.dance > 0 ? STATUS.dancing : 0) | (f.big > 0 ? STATUS.big : 0);
      const n = f.hand?.charges ?? 0;
      q.push([
        f.slot, c100(b.z), c100(b.vz), Math.max(0, Math.round(f.hp)), weaponCode(f.hand?.id), Number.isFinite(n) ? n : 0, f.item ? weaponCode(f.item.id) * 10 + f.item.charges : 0,
        c100(f.aim), status, Math.round(f.dead * 1000), f.carry, packAir(b), ...(f.hand?.reloadAt !== undefined
          ? ([f.aboard, Math.ceil(f.guard), f.hand.reloadAt - this.tick] as const)
          : f.guard > 0 ? ([f.aboard, Math.ceil(f.guard)] as const) : f.aboard >= 0 ? ([f.aboard] as const) : ([] as const)),
      ]);
    }
    const snap: RoundSnapshot = { p, q };
    const rows: ThingRow[] = [];
    for (const t of this.things.values()) {
      if (!full && !t.dirty) continue;
      rows.push(this.row(t));
      if (!full) t.dirty = false;
    }
    rows.push(...this.machines.rows(full));
    if (rows.length) snap.o = rows;
    if (full) {
      // Which of the street's original contents are no longer there.
      const missing = this.map.layout.map((_, id) => id).filter((id) => !this.things.has(id));
      if (missing.length) snap.gone = missing;
    } else if (this.gone.length) {
      snap.gone = this.gone;
      this.gone = [];
    }
    if (full || this.zonesDirty) {
      snap.z = this.zones.map((z): ZoneRow => [z.id, ZONE_KINDS.indexOf(z.kind), c100(z.x), c100(z.y), c100(z.r), z.live ? 1 : 0, c100(z.z)]);
      if (!full) this.zonesDirty = false;
    }
    if (full || this.talliesDirty) {
      snap.kd = [...this.fighters.values()].map((f) => [f.slot, f.stats.kills, f.stats.deaths]);
      if (!full) this.talliesDirty = false;
    }
    if (this.line && (full || this.lineDirty)) {
      snap.ln = [this.line.shift, this.line.at, this.line.dir];
      if (!full) this.lineDirty = false;
    }
    const g = this.chaos.gravity * this.floaty.scale;
    if (this.tethers.ties.length || this.tethers.shots.length) snap.ro = this.tethers.rows();
    if (g !== 1) snap.g = Math.round(g * 100) / 100;
    if (this.rules.flap === false) snap.nf = 1;
    if (this.rules.arcade) snap.ar = 1;
    const van = this.van.thing;
    const show = this.shows.row();
    if (show) snap.h = show;
    if (van) snap.v = [this.van.phase, c100(van.x), c100(van.y), Math.round(this.van.full * 100)];
    if (this.taxi) snap.c = [1, this.taxi.lane, this.taxi.dir, 0];
    if (!full && this.events.length) {
      snap.e = this.events;
      this.events = [];
    }
    return snap;
  }
  private row(t: Thing): ThingRow {
    const state =
      (t.broken ? THING_STATE.broken : 0) | (t.fixed ? THING_STATE.fixed : 0) | (t.flight > 0 ? THING_STATE.thrown : 0) |
      (t.hp <= (t.spec.hp * (t.kind === 'van' ? 1 : this.chaos.toughness)) / 2 ? THING_STATE.dented : 0) | (t.mut === 'giant' ? THING_STATE.giant : 0) |
      (t.burn > 0 ? THING_STATE.burning : 0) | (t.live ? THING_STATE.live : 0) | (t.float > 0 ? THING_STATE.floating : 0) | (t.alive > 0 ? THING_STATE.alive : 0) | (t.alarm > 0 ? THING_STATE.alarm : 0) | (t.kind === 'honker' ? this.geese.sign(t) << 10 : t.hover >= 0 ? (t.hover + 1) << 10 : t.kind === 'chopper' ? (t.master + 1) << 10 : 0);
    // The taxi's angle is the way it is heading; everything else spins.
    const a = t.kind === 'taxi' && (t.vx || t.vy) ? Math.atan2(t.vy, t.vx) : t.a % (Math.PI * 200);
    const row: ThingRow = [t.id, kindCode(t.kind), c100(t.x), c100(t.y), c100(t.z), c100(a), state, Math.max(0, Math.round(t.fuse * 1000))];
    if (this.rules.arcade && t.spec.weapon) row.push(Number.isFinite(t.charges) ? t.charges : 0, ...(t.until >= 0 ? [Math.max(0, Math.round((t.until - this.tick) * DT * 1000))] : []));
    return row;
  }
}
