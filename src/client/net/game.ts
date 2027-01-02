import { MAPS, roomFor, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { TICK_DT } from '../../shared/constants.ts';
import type { Snapshot } from '../../shared/protocol.ts';
import { weapon, weaponCode, weaponFromCode, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import type { Solid } from '../../shared/sim/arena.ts';
import { PAD } from '../../shared/sim/chaos/pads.ts';
import { pew } from '../../shared/sim/chaos/rides.ts';
import { reachFor, TAKE } from '../../shared/sim/chaos/reach.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { opaque, outside, topOf, wallAt } from '../../shared/sim/ground.ts';
import { aloft, beneath, BUTTON, CLASSIC_ENV, CLING, fizzed, fizzWay, GRAVITY, height, HIGH, makeBody, stepBody, unpackAir, HOPS, SPENT, WINGS, type Body, type Input, type MoveEnv } from '../../shared/sim/movement.ts';
import { CHEST, type Pull } from '../../shared/sim/rope.ts';
import { ANCHOR_KINDS, FLAG_AWAY, FLAG_DASHED, FLAG_SAFE, STATUS, type CombatRow, type LootRow, type PrizeRow, type ShowRow, type VanRow, type PlayerRow, type RopeEnd, type RopeRow, type RoundEvent, type SnackRow, type TaxiRow, type ZoneRow, type MatchRow, type StatRow } from '../../shared/sim/round.ts';
import { type ShowView, showView } from '../shows.ts';
import { ServerClock } from './clock.ts';
import { ThingStore, type ThingView } from './things.ts';

export interface OwlView {
  slot: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  dash: boolean;
  stun: boolean;
  safe: boolean;
  away: boolean;
  score: number;
  /** 0-1, how much of the dash cooldown is left. */
  cool: number;
  /** Mayhem only below. In Classic: on the ground, unarmed, no health. */
  combat: boolean;
  z: number;
  hp: number | null;
  /** Seconds until respawn; 0 when alive. */
  dead: number;
  weapon: WeaponId | null;
  charges: number;
  giant: boolean;
  item: WeaponId | null;
  itemCharges: number;
  aim: number;
  taunting: boolean;
  ticking: boolean;
  /** The id of whatever is over its head. */
  carry?: number;
  /** The id of whatever it is in, or on. */
  aboard?: number;
  /** Sitting in it, and not standing on the roof. */
  seated?: boolean;
  /** Behind an umbrella. */
  sheltered?: boolean;
  /** Looking down something, pulling something back, or holding a button until it goes off. */
  aiming?: boolean;
  reloadTicks?: number;
  /** Not there. Their hat is. */
  unseen?: boolean;
  /** On the telephone to a helicopter. */
  calling?: boolean;
  /** They rang the bell, and it is their ten seconds. */
  tolling?: boolean;
  /** What is round them, and goes before they do. */
  guard?: number;
  /** Wearing a return label, and with one stuck on them by somebody else. */
  labelled?: boolean;
  tagged?: boolean;
  /** Holding on to a bottle with the cap off. */
  fizzing?: boolean;
  /** Going up, on somebody else's balloons. */
  floating?: boolean;
  dancing?: boolean;
  /** Enormous, for now. */
  big?: boolean;
  /** The height of whatever is underneath. Off the ground means higher than this, not higher than the road. */
  ground?: number;
  /** Wings out, on the way down. */
  gliding?: boolean;
  /** Hanging on to something: which, doubled, plus one, or two if it is going back. */
  ride?: number;
  /** Seconds of that left in them. */
  wind?: number;
  /** On the way down on purpose, belly first. */
  flopping?: boolean;
  /** Left the ground on its own two feet. */
  hopping?: boolean;
  /** Upward speed, tiles a second. */
  vz?: number;
  /** Has used its panic flap since it last stood on anything. */
  flapped?: boolean;
  /** Dashing with nothing underneath: along, out of the way of something. */
  sidestep?: boolean;
}
/** What E would take from here, for the words on the screen. */
export interface Offer {
  thing: number;
  id: WeaponId;
  uses: number;
  giant: boolean;
  /** What would be put down for it, if anything. */
  instead: WeaponId | null;
  /** Seconds before it is gone, or null if it is going nowhere. */
  left: number | null;
}
/** Something to eat, or where there will be in `wait` seconds. */
export interface SnackView {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
  wait: number;
}
export const snacks = (rows: readonly SnackRow[], since: number): SnackView[] => rows.map(([id, kind, x, y, z, wait]) => ({ id, kind, x: x / 100, y: y / 100, z: z / 100, wait: wait > 0 ? Math.max(0.05, (wait - since) / 1000) : 0 }));

/** How far off whatever is underneath it an owl is drawn. */
export const lifted = (o: Pick<OwlView, 'z' | 'ground'>): number => Math.max(0, o.z - (o.ground ?? 0));

/** What a combat row says about somebody besides where they are and how they feel. */
export const stateOf = (r: CombatRow): Pick<OwlView, 'carry' | 'aboard' | 'sheltered' | 'labelled' | 'tagged' | 'fizzing' | 'floating' | 'dancing' | 'big' | 'gliding' | 'ride' | 'wind' | 'flopping' | 'hopping' | 'vz' | 'flapped' | 'aiming' | 'reloadTicks' | 'unseen' | 'calling' | 'tolling' | 'guard'> => ({
  reloadTicks: r[14] ?? 0,
  aiming: (r[8] & STATUS.aiming) !== 0, unseen: (r[8] & STATUS.unseen) !== 0, calling: (r[8] & STATUS.calling) !== 0, tolling: (r[8] & STATUS.tolling) !== 0, guard: r[13] ?? 0,
  carry: r[10] ?? -1, aboard: r[12] ?? -1, sheltered: (r[8] & STATUS.sheltered) !== 0, labelled: (r[8] & STATUS.labelled) !== 0, tagged: (r[8] & STATUS.tagged) !== 0, fizzing: (r[8] & STATUS.fizzing) !== 0, floating: (r[8] & STATUS.floating) !== 0, dancing: (r[8] & STATUS.dancing) !== 0, big: (r[8] & STATUS.big) !== 0,
  ride: ((r[11] ?? 0) >> 15) & 31,
  gliding: ((r[11] ?? 0) & WINGS) !== 0 || (((r[11] ?? 0) >> 15) & 31) > 0, wind: (((r[11] ?? 0) >> 6) & 63) * TICK_DT, flopping: (r[8] & STATUS.flopping) !== 0,
  hopping: ((r[11] ?? 0) & HOPS) !== 0, vz: r[2] / 100, flapped: ((r[11] ?? 0) & SPENT) !== 0,
});
/**
 * Things overhead go where the owl under them is drawn, not where the server
 * last said, or your own would trail behind you.
 */
export function carryAlong(owls: readonly OwlView[], things: ThingView[] | null): void {
  if (!things) return;
  for (const o of owls) {
    if (o.carry === undefined || o.carry < 0 || o.dead > 0) continue;
    const t = things.find((q) => q.id === o.carry);
    if (t) Object.assign(t, { x: o.x, y: o.y, z: o.z + (o.big ? 2.2 : 1.5), vx: 0, vy: 0, a: 0, thrown: false });
  }
}
/** Whoever is in something is where that is drawn, and not where the two of them were last said to be. A frame apart, at ten tiles a second, is somebody running alongside. */
export function sit(owls: readonly OwlView[], things: ThingView[] | null): void {
  for (const o of owls) o.seated = false;
  if (!things) return;
  for (const t of things) {
    const crew = owls.filter((o) => o.aboard === t.id);
    if (!crew.length) continue;
    const { seat } = thingSpec(t.kind);
    if (!seat) {
      for (const o of crew) o.ground = o.z = t.z + thingSpec(t.kind).height;
      continue;
    }
    const [cx, cy] = [Math.cos(t.a), Math.sin(t.a)];
    const far = (o: OwlView) => (o.x - t.x) * cx + (o.y - t.y) * cy;
    crew.sort((p, q) => far(p) - far(q) || p.slot - q.slot).forEach((o, i) => {
      const along = pew(i, crew.length);
      Object.assign(o, { x: t.x + cx * along, y: t.y + cy * along, z: t.z + seat.up, a: t.a, seated: true });
      o.ground = o.z;
    });
  }
}
/** A rope as drawn. An end on somebody goes where they are drawn, not where the server last had them. */
export interface RopeView {
  id: number;
  by: number;
  /** 0 the first is flying, 1 the second is, 2 tied, 3 somebody is climbing up it. */
  state: number;
  left: number;
  rest: number;
  taut: number;
  a: { x: number; y: number; z: number; owl: number };
  b: { x: number; y: number; z: number; owl: number };
}
/** Ropes between two updates. `ahead` is how many seconds later moving floors are drawn than everything else is, and `drift` how far past the last update that is. */
export function ropeViews(rows: readonly RopeRow[], old: readonly RopeRow[], f: number, owls: readonly OwlView[], ahead: number, drift = 0): RopeView[] {
  return rows.map((r) => {
    const was = old.find((q) => q[0] === r[0] && q[2] === r[2]) ?? r;
    const side = (p: RopeEnd, q: RopeEnd) => {
      const o = ANCHOR_KINDS[q[0]] === 'owl' ? owls.find((v) => v.slot === q[1]) : undefined;
      if (o) return { x: o.x, y: o.y, z: o.z + CHEST, owl: o.slot };
      const on = ANCHOR_KINDS[q[0]] === 'floor' ? ahead + drift : drift;
      const at = (n: 2 | 3 | 4) => (p[n] + (q[n] - p[n]) * f) / 100 + (q[(n + 3) as 5 | 6 | 7] / 100) * on;
      return { x: at(2), y: at(3), z: at(4), owl: -1 };
    };
    return { id: r[0], by: r[1], state: r[2], left: r[3] / 1000, rest: r[4] / 100, taut: (was[5] + (r[5] - was[5]) * f) / 100, a: side(was[6], r[6]), b: side(was[7], r[7]) };
  });
}
export interface WorldView {
  /** Mayhem only. Classic has always been played on the corner. */
  map?: StreetMap;
  owls: OwlView[];
  loot: LootRow[];
  food?: readonly SnackView[];
  /** Where the items are, whether or not there is one. */
  pads?: PadView[];
  taxi: TaxiRow | null;
  /** Null in Classic, which has fixed scenery. */
  things: ThingView[] | null;
  zones: readonly ZoneRow[];
  gravity: number;
  /** The ring, while there is one. Left out of small test worlds. */
  prize?: PrizeRow | null;
  /** The cash van, while it is about. */
  van?: VanRow | null;
  /** Whatever is happening to everybody. */
  show?: ShowView | null;
  /** Everything that is tied to something. */
  ropes?: readonly RopeView[];
  /** The round's clock as drawn, for things that run on time. */
  tick?: number;
  /** The height of whatever somebody at this height would come down on here. */
  floorAt?: (x: number, y: number, z: number) => number;
  /** Is there something in the way of a body with its feet at z? */
  wallAt?: (x: number, y: number, z: number) => boolean;
  /** Is this place inside something you could not see through? */
  solidAt?: (x: number, y: number, z: number) => boolean;
}

const TICK_MS = TICK_DT * 1000;
const SNAP_BEYOND = 2.5;
const BROLLY_CODE = weaponCode('umbrella');
/** Hundredths of a tile between two updates. A home run is about 240. */
const FARTHEST = 420;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/**
 * Turns snapshots into something smooth to draw.
 *
 * Your own owl is predicted: inputs apply at once using the server's movement
 * code, then get replayed on top of each correction. Everyone else is drawn
 * slightly in the past, blended between two known snapshots.
 */
export class GameClient {
  readonly clock = new ServerClock();
  slot: number | null = null;
  round = -1;
  loot: LootRow[] = [];
  /** Rows from the newest snapshot, for the scoreboard. */
  latest: PlayerRow[] = [];
  prize: PrizeRow | null = null;
  van: VanRow | null = null;
  combat: CombatRow[] = [];
  zones: ZoneRow[] = [];
  food: SnackRow[] = [];
  private foodAt = 0;
  private pads: readonly number[] = [];
  private padsAt = 0;
  private padsOf: readonly number[] = [];
  /** The big event that is on, and when that was true. */
  show: ShowRow | null = null;
  private showAt = 0;
  /** [slot, eliminations, deaths] */
  tallies: Array<[number, number, number]> = [];
  /** Free-for-all: what it takes to win, and everybody's numbers. */
  match: MatchRow | null = null;
  stats: StatRow[] = [];
  readonly things = new ThingStore();
  /** Which street this is. The room says so before the first look at it. */
  map: StreetMap = MAPS.corner;
  /** Set by the app: may this device move an owl right now? */
  playing = false;
  readInput: () => Input = () => ({ x: 0, y: 0, dash: false });
  sendInput: (s: number, i: Input) => void = () => {};
  onEvents: (e: RoundEvent[]) => void = () => {};

  /** `taped` plays snapshots back at exactly the time they are asked for, instead of guessing how late they are. */
  constructor(private readonly taped = false) {
    if (taped) this.renderLag = 0;
  }

  private buf: Snapshot[] = [];
  private seq = 0;
  private pending: Array<{ s: number; i: Input }> = [];
  private body: Body | null = null;
  private prev: Body | null = null;
  /** Where you were last drawn, and whether something else was doing the driving. */
  private drawn: { x: number; y: number; z: number } | null = null;
  private taken = false;
  /** What your thumbs are doing, for things that should be up before the server says so. */
  private pressed = 0;
  private errX = 0;
  private errY = 0;
  private errZ = 0;
  /** The round tick `body` has been predicted to. Moving floors are wherever they will be by then. */
  private tick = 0;
  private acc = 0;
  private late = 60;
  private lateDev = 20;
  private renderLag = 140;
  private mayhem = false;
  private env: MoveEnv = CLASSIC_ENV;
  private gravity = 1;
  /** Events wait here until the picture has caught up with them. */
  private queue: Array<{ n: number; e: RoundEvent[] }> = [];
  private swingCool = 0;
  private swingFull = 1;
  private swungAt = -1e9;
  /** Which input attack was last pressed on, and which one E last swapped a weapon on, and what for. */
  private firedOn = -1;
  private swap = { on: -1, at: -1e9, from: 0 };

  /** Forget the round, e.g. on a new connection. Sequence numbers restart too. */
  reset(): void {
    this.buf = [];
    this.pending = [];
    this.body = this.prev = null;
    this.loot = [];
    this.latest = [];
    this.prize = this.van = this.show = null;
    this.combat = [];
    this.zones = [];
    this.food = [];
    this.pads = this.padsOf = [];
    this.tallies = [];
    this.match = null;
    this.stats = [];
    this.queue = [];
    this.mayhem = false;
    this.env = CLASSIC_ENV;
    this.gravity = 1;
    this.swingCool = 0;
    this.firedOn = -1;
    this.swap = { on: -1, at: -1e9, from: 0 };
    this.things.reset(this.map);
    this.round = -1;
    this.seq = 0;
    this.errX = this.errY = this.errZ = 0;
    this.acc = 0;
    this.tick = 0;
    this.drawn = null;
    this.taken = false;
    this.pressed = 0;
  }

  onSnapshot(s: Snapshot, now = Date.now()): void {
    if (s.r < this.round) return;
    if (s.r > this.round) {
      const clean = s.r;
      this.reset();
      this.round = clean;
    }
    const newest = this.buf.at(-1);
    if (newest && s.k < newest.k) return;
    this.buf.push(s);
    if (this.buf.length > 40) this.buf.shift();
    if (s.l) this.loot = s.l;
    this.latest = s.p;
    this.prize = s.w ?? null;
    this.van = s.v ?? null;
    this.show = s.h ?? null;
    this.showAt = s.n;
    if (s.q) {
      this.mayhem = true;
      this.combat = s.q;
      this.gravity = s.g ?? 1;
      if (s.z) this.zones = s.z;
      if (s.f) [this.food, this.foodAt] = [s.f, s.n];
      if (s.pd) [this.pads, this.padsAt, this.padsOf] = [s.pd, s.n, waits(s.pd, this.pads, this.padsOf)];
      if (s.kd) this.tallies = s.kd;
      if (s.ln) this.things.line = { shift: s.ln[0], at: s.ln[1], dir: s.ln[2] < 0 ? -1 : 1 };
      if (s.m) this.match = s.m;
      if (s.st) this.stats = s.st;
      if (s.o || s.gone || s.full) this.things.apply(s.o ?? [], s.gone ?? [], s.n, !!s.full, s.k);
      this.env = { solids: this.things.solids, gravity: GRAVITY * this.gravity, open: true, flap: !s.nf, ...(s.ar ? { airdash: true } : {}), size: this.map, ...(this.map.gigs?.rides ? { rides: this.map.gigs.rides } : {}) };
    }

    // Learn how late snapshots tend to arrive, and draw others that far back.
    const late = this.clock.now(now) - s.n;
    this.lateDev += (Math.abs(late - this.late) - this.lateDev) * 0.08;
    this.late += (late - this.late) * 0.08;

    this.reconcile(s);
    if (s.e) this.hear(s.e, s.n);
  }

  /** Your own business is shown at once; everyone else's when it is drawn. */
  private hear(events: RoundEvent[], n: number): void {
    if (!this.mayhem) return this.onEvents(events);
    const now: RoundEvent[] = [];
    const later: RoundEvent[] = [];
    for (const e of events) {
      if (e.k === 'swing' && e.p === this.slot && performance.now() - this.swungAt < 700) continue; // already played
      const mine = 'p' in e && e.p === this.slot;
      const byMe = (e.k === 'hit' || e.k === 'kill') && e.by === this.slot;
      (mine || (byMe && e.k === 'hit') ? now : later).push(e);
    }
    if (now.length) this.onEvents(now);
    if (later.length) this.queue.push({ n, e: later });
  }

  private reconcile(s: Snapshot): void {
    const row = this.slot === null ? undefined : s.p.find((r) => r[0] === this.slot);
    if (!row) {
      this.body = null;
      return;
    }
    const truth = toBody(row, s.q?.find((r) => r[0] === this.slot));
    this.tick = s.k;
    truth.floor = this.mayhem ? beneath(this.at(s.k), truth.x, truth.y, truth.z).z : 0;
    if (this.isDead) {
      this.pending = [];
      this.body = truth;
      this.prev = { ...truth };
      this.errX = this.errY = this.errZ = 0;
      return;
    }
    const ack = s.a?.find((a) => a[0] === this.slot)?.[1] ?? -1;
    this.pending = this.pending.filter((p) => p.s > ack);
    if (this.aboard >= 0) {
      // Something with wheels has you. It is drawn where the server had it, and so are you.
      this.taken = true;
      this.body = truth;
      this.prev = { ...truth };
      this.errX = this.errY = this.errZ = 0;
      return;
    }
    for (const p of this.pending) this.walk(truth, p.i, ++this.tick);
    if (this.taken) {
      // Out of it, and back in charge of your own feet: a moment ahead of where you were being drawn.
      this.taken = false;
      const d = this.drawn;
      const near = d && Math.hypot(d.x - truth.x, d.y - truth.y, d.z - truth.z) < SNAP_BEYOND * 1.4;
      [this.errX, this.errY, this.errZ] = near ? [d.x - truth.x, d.y - truth.y, d.z - truth.z] : [0, 0, 0];
      this.prev = { ...truth };
    } else if (this.body) {
      // Glide to the corrected spot instead of jumping, unless it is far away.
      const dx = this.body.x - truth.x;
      const dy = this.body.y - truth.y;
      const dz = this.body.z - truth.z;
      const jump = Math.hypot(dx + this.errX, dy + this.errY, dz + this.errZ) > SNAP_BEYOND;
      this.errX = jump ? 0 : this.errX + dx;
      this.errY = jump ? 0 : this.errY + dy;
      this.errZ = jump ? 0 : this.errZ + dz;
      if (this.prev && !jump) {
        this.prev.x -= dx;
        this.prev.y -= dy;
        this.prev.z -= dz;
      } else this.prev = { ...truth };
    } else this.prev = { ...truth };
    this.body = truth;
  }

  /** The street at a tick: what stands still, and wherever the rest of it will be. */
  private at(tick: number): MoveEnv {
    if (!this.mayhem) return this.env;
    const pulls = this.pulls(tick);
    const code = this.combat.find((r) => r[0] === this.slot)?.[4] ?? 0;
    this.env.brolly = code === BROLLY_CODE;
    this.env.steady = weapon(weaponFromCode(code) ?? 'wing').steady;
    if (!this.map.tall) return { ...this.env, tick, ...(pulls ? { pulls } : {}) };
    return { ...this.env, tick, ...(pulls ? { pulls } : {}), solids: [...this.things.solids, ...this.things.moving(tick)] };
  }

  /** One tick of your own feet, or of whatever you are holding on to. */
  private walk(b: Body, i: Input, tick: number): void {
    // Your feet are not taking calls while you are.
    if (this.calling) i = { ...i, x: 0, y: 0, dash: false, buttons: (i.buttons ?? 0) & ~(BUTTON.jump | BUTTON.alt) };
    const left = this.fizz(tick);
    if (left > 0) fizzed(b, fizzWay(i.aim ?? this.aim, tick, this.slot ?? 0), left, this.env.gravity, TICK_DT);
    stepBody(b, i, TICK_DT, this.at(tick));
  }
  /** Seconds left in the bottle at a tick, going by when the server first mentioned it. */
  private fizz(tick: number): number {
    const has = (s: Snapshot) => ((s.q?.find((r) => r[0] === this.slot)?.[8] ?? 0) & STATUS.fizzing) !== 0;
    let from = -1;
    for (let i = this.buf.length - 1; i >= 0 && has(this.buf[i]!); i--) from = this.buf[i]!.k;
    return from < 0 ? 0 : CLING.seconds - (tick - from) * TICK_DT;
  }
  private get calling(): boolean {
    return ((this.combat.find((r) => r[0] === this.slot)?.[8] ?? 0) & STATUS.calling) !== 0;
  }
  private get aboard(): number {
    return this.combat.find((r) => r[0] === this.slot)?.[12] ?? -1;
  }
  private get isDead(): boolean {
    return (this.combat.find((r) => r[0] === this.slot)?.[9] ?? 0) > 0;
  }

  /** Advance prediction. Call every animation frame. */
  update(dtMs: number, now = Date.now()): void {
    if (!this.taped) this.renderLag += (clamp(this.late + this.lateDev * 2.5 + 72, 90, 450) - this.renderLag) * Math.min(1, dtMs / 400);
    const k = Math.exp(-dtMs / 90);
    this.errX *= k;
    this.errY *= k;
    this.errZ *= k;
    const shown = this.clock.now(now) - this.renderLag;
    while (this.queue.length && this.queue[0]!.n <= shown) this.onEvents(this.queue.shift()!.e);
    if (!this.playing || !this.body) {
      this.acc = 0;
      return;
    }
    this.acc = Math.min(this.acc + dtMs, TICK_MS * 6);
    while (this.acc >= TICK_MS) {
      this.acc -= TICK_MS;
      const i = this.readInput();
      if (this.mayhem) i.lag = Math.round(this.renderLag + this.clock.rtt / 2);
      // No mouse, and no way to go: the way they face, on both ends of the wire.
      if (this.env.airdash && i.dash) i.aim ??= this.body.a;
      const s = this.seq++;
      const fresh = (i.buttons ?? 0) & ~this.pressed;
      if (fresh & BUTTON.attack) this.firedOn = s;
      if (this.env.airdash && fresh & BUTTON.interact) this.reached(s, now);
      this.pending.push({ s, i });
      if (this.pending.length > 90) this.pending.shift();
      this.prev = { ...this.body };
      if (this.mayhem) this.predictSwing(i);
      this.tick++;
      this.pressed = i.buttons ?? 0;
      if (this.mayhem && this.aboard >= 0) this.body.held = (this.pressed & BUTTON.jump) !== 0;
      else if (!this.isDead) this.walk(this.body, i, this.tick);
      this.sendInput(s, i);
    }
  }

  /** The same question the server is about to ask itself, of the same street (reach.ts). Null if there is nothing, or this is not free-for-all. */
  offer(now = Date.now()): Offer | null {
    const b = this.body;
    const q = this.combat.find((r) => r[0] === this.slot);
    if (!this.env.airdash || !b || !q || q[9] > 0 || b.stun > 0 || q[8] & STATUS.calling) return null;
    const code = (n: number, charges: number, giant = false) => { const id = weaponFromCode(n); return id && { id, charges, giant }; };
    const hand = code(q[4], q[5], (q[8] & STATUS.giant) !== 0);
    const solids = this.at(this.tick).solids;
    const near = solids.filter((s) => outside(s, b.x, b.y) < TAKE.arm + 1);
    const { best } = reachFor(this.things.arms(this.clock.now(now)), { x: b.x, y: b.y, z: b.z, hand, item: code(Math.floor(q[6] / 10), q[6] % 10) }, true, () => near, (t) => ({ free: t.still, charges: t.uses, giant: t.giant, loose: t.left }));
    if (!best) return null;
    const id = thingSpec(best.kind).weapon!;
    return { thing: best.id, id, uses: best.uses, giant: best.giant, left: best.left, instead: weapon(id).slot === 'item' ? weaponFromCode(Math.floor(q[6] / 10)) : (hand?.id ?? null) };
  }
  /** E. If it is about to swap what is in your wings, the attack button stops being about the old one now and not in a round trip's time. */
  private reached(s: number, now: number): void {
    const o = this.offer(now);
    if (o?.instead && weapon(o.id).slot !== 'item') this.swap = { on: s, at: performance.now(), from: weaponCode(o.instead) };
  }
  /** Holding attack down since before a swap, which the new one takes no notice of. */
  private get stale(): boolean {
    return (this.pressed & BUTTON.attack) !== 0 && this.firedOn < this.swap.on;
  }

  /** Start your own swing on the click. The server still decides what it hits. */
  private predictSwing(i: Input): void {
    this.swingCool = Math.max(0, this.swingCool - TICK_DT);
    this.aim = i.aim ?? this.aim;
    const q = this.combat.find((r) => r[0] === this.slot);
    // Between one weapon and the next there is nothing to swing.
    if (this.firedOn < this.swap.on || (q && q[4] === this.swap.from && performance.now() - this.swap.at < 400)) return;
    // Wings full, or in the air with nothing in them: that click is a throw or a flop, and the server's to call.
    if (!q || q[9] > 0 || q[10] >= 0 || (!q[4] && !this.env.airdash && height(this.body!) > HIGH) || q[8] & STATUS.flopping || this.swingCool > 0 || this.body!.stun > 0 || !((i.buttons ?? 0) & BUTTON.attack)) return;
    const w = weapon(weaponFromCode(q[4]) ?? 'wing');
    // These go off when the button has been held for long enough, or when it is let go, and the server is the one counting.
    if (w.primary === 'charge' || w.primary === 'draw' || q[8] & STATUS.calling || q[14] || (w.primary === 'punt' && (i.buttons ?? 0) & BUTTON.alt)) return;
    this.swingCool = this.swingFull = w.windup + w.cooldown;
    this.swungAt = performance.now();
    this.onEvents([{ k: 'swing', p: this.slot!, w: weaponCode(w.id as WeaponId), a: Math.round(this.aim * 100) }]);
  }
  private aim = 0;

  view(now = Date.now()): WorldView {
    const t = this.clock.now(now) - this.renderLag;
    let a = this.buf[0];
    let b = a;
    for (const s of this.buf) {
      if (s.n <= t) a = s;
      if (s.n >= t) {
        b = s;
        break;
      }
      b = s;
    }
    const mine = this.playing && this.body ? this.tick - 1 + this.acc / TICK_MS : null;
    const then = a && b && b.n > a.n ? a.k + (b.k - a.k) * clamp((t - a.n) / (b.n - a.n), 0, 1) : (b?.k ?? 0);
    // Your own feet are in the present, so the floor under them has to be as well.
    const present = mine ?? then;
    const world = { map: this.mayhem ? this.map : MAPS.corner, loot: this.loot, food: snacks(this.food, t - this.foodAt), pads: this.mayhem ? platforms(this.map, this.pads, this.padsOf, t - this.padsAt, this.env.airdash) : [], things: this.mayhem ? this.things.view(t, present) : null, zones: this.zones, gravity: this.gravity, prize: this.prize, van: this.van, show: showView(this.show, t - this.showAt), tick: present, floorAt: (x: number, y: number, z: number) => (this.mayhem ? beneath({ solids: this.floors, size: this.map, open: true }, x, y, z).z : 0), wallAt: (x: number, y: number, z: number) => wallAt(this.floors, x, y, z), solidAt: (x: number, y: number, z: number) => opaque(this.floors, x, y, z) };
    if (!a || !b) return { ...world, owls: [], taxi: null };
    const f = b.n > a.n ? clamp((t - a.n) / (b.n - a.n), 0, 1) : 1;
    const owls = b.p.map((r) =>
      this.owlView(a!.p.find((q) => q[0] === r[0]) ?? r, r, f, a!.q?.find((q) => q[0] === r[0]), b!.q?.find((q) => q[0] === r[0])),
    );
    if (this.mayhem) this.ground(owls, then, present);
    carryAlong(owls, world.things);
    sit(owls, world.things);
    const me = owls.find((o) => o.slot === this.slot);
    if (me && (me.aboard ?? -1) >= 0) this.drawn = { x: me.x, y: me.y, z: me.z };
    let taxi: TaxiRow | null = b.c ?? a.c ?? null;
    if (a.c && b.c && a.c[1] === b.c[1]) taxi = [b.c[0], b.c[1], b.c[2], a.c[3] + (b.c[3] - a.c[3]) * f];
    return { ...world, owls, taxi, ...(b.ro || a.ro ? { ropes: ropeViews(b.ro ?? [], a.ro ?? [], f, owls, (present - then) * TICK_DT) } : {}) };
  }

  /** What your own body is being pulled by, at a tick the server has not got to yet. */
  private pulls(tick: number): Pull[] | undefined {
    const last = this.buf.at(-1);
    if (!last?.ro) return undefined;
    const out: Pull[] = [];
    const late = Math.max(0, Math.min(8, tick - 1 - last.k)) * TICK_DT;
    for (const r of last.ro) {
      if (r[2] < 2) continue;
      for (const [mine, other] of [[r[6], r[7]], [r[7], r[6]]] as const) {
        if (ANCHOR_KINDS[mine[0]] !== 'owl' || mine[1] !== this.slot) continue;
        const [vx, vy, vz] = [other[5] / 100, other[6] / 100, other[7] / 100];
        out.push({ x: other[2] / 100 + vx * late, y: other[3] / 100 + vy * late, z: other[4] / 100 + vz * late, vx, vy, vz, rest: r[4] / 100, share: mine[8] / 100, ...(r[2] === 3 ? { climb: true } : {}) });
      }
    }
    return out.length ? out : undefined;
  }

  /** Everything there is to stand on, as last drawn. */
  private floors: readonly Solid[] = [];
  /** Tell every owl what it is standing on, and keep the ones on moving floors on them. */
  private ground(owls: OwlView[], then: number, now: number): void {
    const [was, is] = this.map.tall ? [this.things.moving(then), this.things.moving(now)] : [[], []];
    this.floors = this.map.tall ? [...this.things.solids, ...is] : this.things.solids;
    stand(owls, was.length ? [...this.things.solids, ...was] : this.things.solids, this.slot, this.map);
    if (was.length && then !== now) for (const o of owls) if (o.slot !== this.slot) ride(o, was, is);
    const me = owls.find((o) => o.slot === this.slot);
    if (me) me.ground = (me.aboard ?? -1) >= 0 ? me.z : this.body ? this.body.floor : beneath({ solids: this.floors, size: this.map, open: true }, me.x, me.y, me.z).z;
  }

  private owlView(p: PlayerRow, q: PlayerRow, f: number, c0?: CombatRow, c1?: CombatRow): OwlView {
    const flags = q[10];
    // Nobody goes that far that fast by themselves. Down a drain or out of a pipe is a cut, not a sprint across town.
    if (Math.hypot(q[1] - p[1], q[2] - p[2]) > FARTHEST) f = f < 0.5 ? 0 : 1;
    const angle = lerpAngle(p[5] / 100, q[5] / 100, f);
    // Coming back to life is a cut, not a slide across the street.
    if (c0 && c1 && (c0[9] > 0) !== (c1[9] > 0)) p = q;
    const v: OwlView = {
      slot: q[0],
      x: (p[1] + (q[1] - p[1]) * f) / 100,
      y: (p[2] + (q[2] - p[2]) * f) / 100,
      vx: q[3] / 100,
      vy: q[4] / 100,
      a: angle,
      dash: q[6] > 0,
      stun: q[8] > 0,
      safe: (flags & FLAG_SAFE) !== 0,
      away: (flags & FLAG_AWAY) !== 0,
      score: q[9],
      cool: q[7] / 1800,
      sidestep: q[6] > 0 && (flags & FLAG_DASHED) !== 0,
      combat: !!c1,
      z: c1 ? ((c0 ?? c1)[1] + (c1[1] - (c0 ?? c1)[1]) * f) / 100 : 0,
      hp: c1 ? c1[3] : null,
      dead: c1 ? c1[9] / 1000 : 0,
      weapon: c1 ? weaponFromCode(c1[4]) : null,
      charges: c1?.[5] ?? 0,
      giant: !!c1 && (c1[8] & STATUS.giant) !== 0,
      item: c1 ? weaponFromCode(Math.floor(c1[6] / 10)) : null,
      itemCharges: c1 ? c1[6] % 10 : 0,
      aim: c1 && c0 ? lerpAngle(c0[7] / 100, c1[7] / 100, f) : angle,
      taunting: !!c1 && (c1[8] & STATUS.taunting) !== 0,
      ticking: !!c1 && (c1[8] & STATUS.ticking) !== 0,
      ...(c1 ? stateOf(c1) : {}),
    };
    if (q[0] === this.slot && (v.aboard ?? -1) >= 0) {
      // A passenger, even when it is you. The only thing that is yours is which way you are looking.
      if (this.playing) v.aim = this.aim;
      this.drawn = { x: v.x, y: v.y, z: v.z };
    } else if (q[0] === this.slot && this.body && this.prev) {
      const m = this.playing ? this.acc / TICK_MS : 1;
      const now = this.body;
      v.x = this.prev.x + (now.x - this.prev.x) * m + this.errX;
      v.y = this.prev.y + (now.y - this.prev.y) * m + this.errY;
      v.vx = now.vx;
      v.vy = now.vy;
      v.a = now.a;
      v.dash = now.dash > 0;
      v.stun = now.stun > 0;
      // Up here it is another dash, and there is one of them.
      v.cool = this.env.airdash && aloft(now) ? (now.dashed ? 1 : 0) : now.cool / 1.8;
      v.sidestep = now.dash > 0 && now.dashed;
      const mine = this.combat.find((r) => r[0] === this.slot);
      if (mine) {
        v.z = this.prev.z + (now.z - this.prev.z) * m + this.errZ;
        v.hp = mine[3];
        v.dead = mine[9] / 1000;
        v.weapon = weaponFromCode(mine[4]);
        v.charges = mine[5];
        v.item = weaponFromCode(Math.floor(mine[6] / 10));
        v.itemCharges = mine[6] % 10;
        Object.assign(v, stateOf(mine), { gliding: now.wings || now.ride > 0, ride: now.ride, wind: now.glide * TICK_DT, hopping: now.hop, vz: now.vz, flapped: now.spent });
        if (this.playing) v.aim = this.aim;
        if (this.playing && v.weapon) v.aiming = now.stun <= 0 && !this.stale && (this.pressed & (weapon(v.weapon).steady ?? 0)) !== 0;
        if (this.playing && v.weapon === 'umbrella') v.sheltered = (this.pressed & BUTTON.alt) !== 0 && now.stun <= 0 && this.swingCool <= 0;
      }
      v.score = this.latest.find((r) => r[0] === this.slot)?.[9] ?? v.score;
    }
    return v;
  }

  /** How much of the wait before your next swing is still to come, 1 to 0. */
  get recovery(): number {
    return clamp(this.swingCool / this.swingFull, 0, 1);
  }
  /** For tests: how far the drawn owl sits from the predicted truth. */
  get correction(): number {
    return Math.hypot(this.errX, this.errY);
  }
}

/** How long each wait was when it started. What is still waiting keeps the number it had. */
export const waits = (now: readonly number[], was: readonly number[], of: readonly number[]): number[] => now.map((n, i) => (n <= 0 ? 0 : (was[i] ?? 0) > 0 && (of[i] ?? 0) >= n ? of[i]! : n));
/** A platform, and how long until there is something on it: of how many seconds altogether, so that the wait can be drawn. */
export interface PadView {
  x: number;
  y: number;
  /** Of the floor it stands on. */
  z: number;
  good: boolean;
  wait: number;
  of: number;
  /** Count it down in seconds, where everybody can see. */
  counts?: boolean;
}
/** `rows` is what was last said about them, `since` ago. No rows at all means nobody is minding them. */
export const platforms = (map: StreetMap, rows: readonly number[], longest: readonly number[], since: number, arcade = false): PadView[] =>
  map.pads.map(([x, y, z = 0], i) => ({ x, y, z, good: i === 0, wait: Math.max(0, (rows[i] ?? 0) - since) / 1000, of: rows.length ? (longest[i] ?? 0) / 1000 : 0, ...(arcade && roomFor(map.id) ? { counts: true } : {}) }));
/** The last so many seconds of a wait, when a platform says that it is worth turning round for. */
export const SOON = 3;
/** One light for each second that is left, and which of them are still lit. Long waits share them out, so that there is always room. */
export const countdown = (p: Pick<PadView, 'wait' | 'of'>, most = 30): { lights: number; lit: number; soon: boolean } => {
  const each = Math.max(1, Math.ceil(p.of / most));
  return { lights: Math.max(1, Math.round(p.of / each)), lit: Math.ceil(p.wait / each), soon: p.wait > 0 && p.wait <= SOON };
};
/** Is this thing the one that is waiting on this platform? */
export const resting = (p: Pick<PadView, 'x' | 'y' | 'z'>, t: Pick<ThingView, 'kind' | 'x' | 'y' | 'z' | 'fuse' | 'thrown'>): boolean =>
  Math.abs(t.x - p.x) < 0.04 && Math.abs(t.y - p.y) < 0.04 && Math.abs(t.z - p.z - PAD.item.h) < 0.06 && !!thingSpec(t.kind).weapon && t.fuse <= 0 && !t.thrown;

/** What each of them is standing on, or over. */
export function stand(owls: readonly OwlView[], solids: readonly Solid[], except: number | null = null, size?: { w: number; d: number }): void {
  for (const o of owls) if ((o.aboard ?? -1) >= 0) o.ground = o.z;
  else if (o.slot !== except) o.ground = beneath({ solids, open: !!size, ...(size ? { size } : {}) }, o.x, o.y, o.z + 0.05).z;
}
/** Everybody else is drawn a moment ago. Moving floors are drawn now. Whoever is on one goes with it. */
function ride(o: OwlView, was: readonly Solid[], is: readonly Solid[]): void {
  const i = was.findIndex((s) => outside(s, o.x, o.y) < 0.1 && Math.abs(topOf(s, o.x, o.y) - o.z) < 0.1);
  if (i < 0) return;
  const [a, b] = [was[i]!, is[i]!];
  o.x += b.x - a.x;
  o.y += b.y - a.y;
  o.z += (b.z ?? 0) - (a.z ?? 0);
  o.ground = o.z;
}

function toBody(r: PlayerRow, q?: CombatRow): Body {
  const b = makeBody(r[1] / 100, r[2] / 100, r[5] / 100);
  b.vx = r[3] / 100;
  b.vy = r[4] / 100;
  b.dash = r[6] / 1000;
  b.cool = r[7] / 1000;
  b.stun = r[8] / 1000;
  if (q) {
    b.z = q[1] / 100;
    b.vz = q[2] / 100;
    unpackAir(b, q[11]);
    b.dashed = (r[10] & FLAG_DASHED) !== 0;
  }
  return b;
}

function lerpAngle(a: number, b: number, f: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * f;
}
