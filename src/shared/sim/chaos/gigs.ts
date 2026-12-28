import { TICK_DT } from '../../constants.ts';
import { OWL_HEIGHT } from '../ground.ts';
import type { ThingRow } from '../round.ts';
import { NOBODY } from './causes.ts';
import type { Spot } from './maps.ts';
import { along, kindCode, type Path } from './things.ts';
import { Cargo, type Load } from './cargo.ts';
import { type Building, Works } from './works.ts';
import type { ChaosWorld, Fighter, Thing } from './world.ts';

const { sin, cos, hypot, max, min, atan2, abs } = Math;
const DT = TICK_DT;
const c100 = (n: number) => Math.round(n * 100);

/**
 * What each street does that no other street does. A map says it has one of
 * these by saying where it is; a street without one never hears of it. They
 * obey the same rules as everything else: they have causes, they can be
 * started by anybody, and whoever did that is responsible for the rest.
 */
export interface Gigs extends Building {
  /** The arcade's claw: the part of the street it can reach, and where it hangs about. */
  claw?: { x0: number; y0: number; x1: number; y1: number; home: Spot };
  /** A wrecking ball: where it hangs from, how long the chain is, and which way it swings. */
  ball?: { x: number; y: number; rope: number; way: 'x' | 'y' };
  /** Where the bass can be felt, and how far. */
  bass?: { x: number; y: number; r: number };
  /** Water deep enough to stand in: where, and how high it comes. */
  water?: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number; top: number }>;
  /** Everything in the water past this goes over the end, and comes out of a pipe. */
  weir?: { x: number; to: readonly [x: number, y: number, z: number] };
  /** Has right of way over anybody in the water: its middle, its size, how high the deck is, and where it goes. */
  barge?: { x: number; y: number; w: number; d: number; top: number; path: Path };
  /** A floor that rings a bell before it goes up. */
  bridge?: { x: number; y: number; z: number; path: Path };
  /** Things on rails, by where they are in the layout. They go round, and they have never once stopped. */
  carts?: readonly number[];
  /** The ceiling, and how far round a bang some of it comes down. */
  cavein?: { r: number; high: number };
  /** Plants that eat. Where the middle of each mouth is comes from the layout. */
  flytrap?: { reach: number };
  /** Hangs over the middle of a room until somebody pulls the bell. */
  chandelier?: { x: number; y: number; z: number; r: number };
  /** Hangs from a crane until somebody pulls its name (cargo.ts). */
  cargo?: Load;
  /** Where somebody waits for a lift, and where it lets them out. The lift itself is in the layout. For anybody working out a route. */
  lifts?: ReadonlyArray<{ at: readonly [x: number, y: number, z: number]; to: readonly [x: number, y: number, z: number] }>;
  /** The furniture is not empty. Seconds between ideas. */
  poltergeist?: { every: readonly [number, number] };
  /** A big wheel, for drawing. What you stand on is in the layout. */
  wheel?: { x: number; y: number; z: number; r: number; n: number; pace: number };
  /** Where the valet throws cars from, and how hard. */
  valet?: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
}
/** Below the first loose thing and above the last of any street's own. */
export const CLAW_ID = 290;
export const BALL_ID = 291;
export const CHANDELIER_ID = 292;

/** Seconds between the claw's ideas, and how long it lets you wonder whose turn it is. */
const CLAW = { rest: [13, 21], eye: 1.35, lock: 0.32, high: 4.3, down: 13, up: 7, along: 6.5, reach: 0.95, hold: 1.7 } as const;
const BALL = { r: 0.8, calm: 0.43, wild: 0.62, fade: 0.02 } as const;
const REEL = 1.5;
/** What the machine can say, as sent. */
export const SPUN = { nothing: 0, coins: 1, jackpot: 2, ducks: 3, fridge: 4 } as const;
const WUB = 0.75;
const VALET = 1.1;
/** Something electric went in: how long until everybody knows, how long it lasts, and how long the hotel takes to find the fuse. */
const LIVE = { warn: 0.7, lasts: 2.4, rest: 8, every: 11 } as const;
/** Coming down this fast is a splash, and this much faster is a cannonball. */
const SPLASH = { from: 10, more: 8, r: 1.9 } as const;

const DIG = 0.35;
/** The chandelier: how long the chain creaks, how fast it comes, how long it lies there, and how fast it is wound back up. */
const FALL = { creak: 0.85, down: 17, lie: 3.2, up: 0.9 } as const;
/** How long a plant chews, how long before it is hungry again, and how hard it spits. */
const CHEW = { chew: 1.15, rest: 3.6, away: 13, up: 12.5 } as const;
/** How long a thing hangs in the air being haunted, and how hard it is thrown. */
const HAUNT = { lift: 1.25, high: 1.7, speed: 15 } as const;

interface Press {
  left: number;
  rest: number;
  cause: number;
}

/** What there is to set off, if nobody else will. */
const WILD: ReadonlySet<string> = new Set(['lever', 'bell', 'cabinet', 'slots', 'speaker', 'ticket', 'ore']);

export class Machines {
  claw: { x: number; y: number; z: number; mood: 'rest' | 'eye' | 'down' | 'up' | 'along' | 'home'; t: number; cause: number; owl: number; thing: number; to: Spot } | null = null;
  ball: { x: number; y: number; z: number; v: number; swing: number; phase: number; cause: number; tick: number; bumped: Map<number, number> } | null = null;
  readonly pools: Array<{ warn: number; live: number; rest: number; cause: number }>;
  private readonly pressed = new Map<number, Press>();
  chandelier: { x: number; y: number; z: number; v: number; mood: 'up' | 'creak' | 'down' | 'lie' | 'wind'; t: number; cause: number } | null = null;
  readonly traps: Array<{ id: number; x: number; y: number; z: number; mood: 'open' | 'chew' | 'rest'; t: number; owl: number; thing: number; cause: number }> = [];
  private haunt: { t: number; thing: number; owl: number } | null = null;
  private readonly bonked = new Map<number, number>();
  private seen = { claw: '', ball: '', chandelier: '' };
  /** Doors, levers, passages and whatever is rolling down the corridor. */
  readonly works: Works;
  readonly cargo: Cargo | null;
  /** Outside, while everybody waits, it only comes if somebody puts a coin in. */
  asleep = false;
  /** Towards the end of the night everything goes off by itself, one thing after another. */
  wild = false;
  private wildIn = 0;
  private lately: number[] = [];
  goWild(): void {
    this.wild = true;
    this.wildIn = 1.4;
    this.say('wild', 0, { x: this.world.map.w / 2, y: this.world.map.d / 2 });
  }
  private stepWild(): void {
    if (!this.wild || (this.wildIn -= DT) > 0) return;
    const { world } = this;
    this.wildIn = 1.2 + world.rng() * 1.3;
    const all = [...world.things.values()].filter((t) => WILD.has(t.kind) && !t.broken && !this.lately.includes(t.id));
    const cause = world.note('event', 'wild', NOBODY, NOBODY);
    if (this.ball && world.rng() < 0.3) return this.shove(0.14, cause);
    const t = all[Math.floor(world.rng() * all.length)];
    if (!t) return void (this.lately = []);
    this.lately = [...this.lately, t.id].slice(-3);
    this.press(t, 10, cause);
  }

  constructor(private readonly world: ChaosWorld) {
    this.works = new Works(world);
    this.cargo = world.map.gigs?.cargo ? new Cargo(world, world.map.gigs.cargo) : null;
    const { claw, ball, water, chandelier, poltergeist, flytrap } = world.map.gigs ?? {};
    if (chandelier) this.chandelier = { x: chandelier.x, y: chandelier.y, z: chandelier.z, v: 0, mood: 'up', t: 0, cause: NOBODY };
    if (poltergeist) this.haunt = { t: poltergeist.every[0], thing: NOBODY, owl: NOBODY };
    if (flytrap) world.map.layout.forEach((p, id) => p.kind === 'flytrap' && this.traps.push({ id, x: p.x, y: p.y, z: p.z ?? 0, mood: 'open', t: 0, owl: NOBODY, thing: NOBODY, cause: NOBODY }));
    this.pools = (water ?? []).map(() => ({ warn: 0, live: 0, rest: 0, cause: NOBODY }));
    if (claw) this.claw = { x: claw.home[0], y: claw.home[1], z: CLAW.high, mood: 'rest', t: 8, cause: NOBODY, owl: NOBODY, thing: NOBODY, to: [0, 0] };
    if (ball) this.ball = { ...ballAt(ball, 0), v: 0, swing: BALL.calm, phase: 0, cause: NOBODY, tick: -999, bumped: new Map() };
  }

  step(): void {
    this.stepClaw();
    this.stepBall();
    this.stepWater();
    this.stepWeir();
    this.stepBridge();
    this.stepBarge();
    this.stepCarts();
    this.stepChandelier();
    this.stepTraps();
    this.stepHaunt();
    this.works.step();
    this.cargo?.step();
    this.stepWild();
    for (const [id, p] of this.pressed) {
      const t = this.world.things.get(id);
      p.rest -= DT;
      if (p.left > 0 && (p.left -= DT) <= 0 && t) this.go(t, p.cause);
      if (p.rest <= 0 && p.left <= 0) this.pressed.delete(id);
    }
  }
  private say(id: string, s: number, at: { x: number; y: number; z?: number }, more: { n?: number; p?: number } = {}): void {
    this.world.emit({ k: 'gig', id, s, x: c100(at.x), y: c100(at.y), z: c100(at.z ?? 0), ...more });
  }

  /* ---------- water ---------- */

  /** Which water this is in, or -1. */
  private inWater(b: { x: number; y: number; z: number }): number {
    return this.world.map.gigs?.water?.findIndex((w) => b.x > w.x0 && b.x < w.x1 && b.y > w.y0 && b.y < w.y1 && b.z < w.top) ?? -1;
  }
  /** Somebody landed in it. True if there was water to land in, which is better than the alternative. */
  splash(f: Fighter, speed: number): boolean {
    const i = this.inWater(f.body);
    if (i < 0) return false;
    const { world } = this;
    const { x, y } = f.body;
    const k = min(1, max(0, (speed - SPLASH.from) / SPLASH.more));
    if (speed < SPLASH.from) return true;
    const top = world.map.gigs!.water![i]!.top;
    this.say('splash', k > 0.35 ? 1 : 0, { x, y, z: top }, { n: c100(k), p: f.slot });
    const r = SPLASH.r * (1 + k);
    const cause = world.note('dash', 'cannonball', f.slot, f.thrown);
    for (const o of world.living()) {
      const [dx, dy] = [o.body.x - x, o.body.y - y];
      const d = hypot(dx, dy);
      if (o === f || d > r || abs(o.body.z - f.body.z) > 1.6) continue;
      world.hurt(o, { amount: 3 + 6 * k, kind: 'object', cause: world.note('hit', 'cannonball', NOBODY, cause, 'owl', o.slot), dx: dx || 0.01, dy, knock: 5 + 5 * k, lift: 6 + 7 * k, stun: 0.25, key: 'splash' });
    }
    for (const t of world.things.values()) {
      const d = hypot(t.x - x, t.y - y);
      if (t.fixed || t.drive || t.held >= 0 || d > r || abs(t.z - f.body.z) > 1.6) continue;
      const v = (5 + 5 * k) / Math.sqrt(max(1, t.spec.mass));
      Object.assign(t, { vx: ((t.x - x) / (d || 1)) * v, vy: ((t.y - y) / (d || 1)) * v, vz: v, cause, dirty: true });
    }
    return true;
  }
  /** Water conducts. A lamp, a vending machine, a toaster: it is not particular. */
  private stepWater(): void {
    const { world } = this;
    this.pools.forEach((p, i) => {
      const w = world.map.gigs!.water![i]!;
      const mid = { x: (w.x0 + w.x1) / 2, y: (w.y0 + w.y1) / 2, z: w.top };
      p.rest = max(0, p.rest - DT);
      if (p.warn > 0) {
        if ((p.warn -= DT) > 0) return;
        p.live = LIVE.lasts;
        this.say('pool', 1, mid, { n: i });
      }
      if (p.live > 0) {
        p.live -= DT;
        if (world.tick % LIVE.every === 0) for (const f of world.living()) {
          if (this.inWater(f.body) !== i) continue;
          const [dx, dy] = [f.body.x - mid.x, f.body.y - mid.y];
          // Out, by the shortest way, which is up.
          if (world.hurt(f, { amount: 15, kind: 'shock', cause: world.note('shock', 'pool', NOBODY, p.cause, 'owl', f.slot), dx: dx || 0.01, dy, knock: 7, lift: 13, stun: 0.4, key: 'pool' })) world.emit({ k: 'zap', p: f.slot });
        }
        if (p.live > 0) return;
        p.rest = LIVE.rest;
        this.say('pool', 0, mid, { n: i });
        return;
      }
      if (p.rest > 0 || world.tick % 5) return;
      const near = (x: number, y: number, r: number) => hypot(max(w.x0 - x, 0, x - w.x1), max(w.y0 - y, 0, y - w.y1)) < r;
      const spark = world.zones.find((z) => z.live && z.z < w.top + 0.7 && near(z.x, z.y, z.r));
      const dropped = spark ? null : [...world.things.values()].find((t) => !t.fixed && t.held < 0 && (t.live || t.spec.onBreak === 'sparks') && this.inWater(t) === i);
      if (!spark && !dropped) return;
      p.warn = LIVE.warn;
      p.cause = world.note('shock', dropped?.kind ?? 'sparks', NOBODY, (spark ?? dropped)!.cause);
      this.say('pool', 2, spark ?? dropped!, { n: i });
    });
  }
  /** Over the end, down the drain, round the back and out of the pipe. */
  private stepWeir(): void {
    const { world } = this;
    const at = world.map.gigs?.weir;
    if (!at) return;
    const [x, y, z] = at.to;
    const out = () => ({ x, y: y + (world.rng() - 0.5) * 0.3, z, vx: 9 + world.rng() * 3, vy: (world.rng() - 0.5) * 5, vz: 5.5 });
    for (const f of world.living()) {
      const b = f.body;
      if (b.x < at.x || this.inWater(b) < 0) continue;
      world.emit({ k: 'fx', id: 'gulp', x: c100(b.x), y: c100(b.y) });
      const cause = world.note('spray', 'weir', NOBODY, f.thrown, 'owl', f.slot);
      Object.assign(b, { ...out(), dash: 0, floor: 0, hop: false });
      f.trail = [];
      f.decision = 'going with the flow';
      world.hurt(f, { amount: 8, kind: 'object', cause, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0.5, key: 'weir' });
      Object.assign(b, { vx: 10, vz: 6 });
      this.say('weir', 0, { x, y, z }, { p: f.slot });
    }
    for (const t of world.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.x < at.x || t.spec.mass > 5 || this.inWater(t) < 0) continue;
      Object.assign(t, { ...out(), floor: 0, cool: 0.4, dirty: true });
      this.say('weir', 1, { x, y, z });
    }
  }
  /** It is eleven tonnes and it has seen you. It cannot stop. */
  private stepBarge(): void {
    const { world } = this;
    const at = world.map.gigs?.barge;
    if (!at) return;
    const was = along(at.path, world.tick - 1);
    const is = along(at.path, world.tick);
    if (!was.vx && is.vx) this.say('barge', 0, { x: at.x + is.x, y: at.y, z: at.top });
    if (abs(is.vx) < 0.7) return;
    const front = at.x + is.x + Math.sign(is.vx) * (at.w / 2 + 0.25);
    for (const f of world.living()) {
      const b = f.body;
      if (b.z > at.top - 0.25 || abs(b.x - front) > 0.55 || abs(b.y - at.y) > at.d / 2 + 0.3) continue;
      const cause = world.note('hit', 'barge', NOBODY, f.thrown, 'owl', f.slot);
      if (world.hurt(f, { amount: 18 + abs(is.vx) * 7, kind: 'vehicle', cause, dx: Math.sign(is.vx), dy: (b.y - at.y) * 0.6, knock: 11, lift: 14, stun: 0.6, key: 'barge' })) this.say('barge', 1, { x: b.x, y: b.y, z: at.top }, { p: f.slot });
    }
  }
  private stepBridge(): void {
    const at = this.world.map.gigs?.bridge;
    if (!at) return;
    const { tick } = this.world;
    // The bell goes a second before the bridge does.
    if (along(at.path, tick + 30).vz > 0 && along(at.path, tick + 29).vz <= 0) this.say('bridge', 0, at);
  }

  /* ---------- machines you hit ---------- */

  /** Something hit one of them. They were built for it. */
  press(t: Thing, dmg: number, cause: number): void {
    if (t.kind === 'gate' || t.kind === 'lever' || t.kind === 'armor') return this.works.struck(t, dmg, cause);
    if (dmg < 4 || this.pressed.has(t.id)) return;
    const { world } = this;
    const mine = world.note('press', t.kind, NOBODY, cause);
    switch (t.kind) {
      case 'cabinet':
        // Somebody has put a coin in.
        if (!this.claw || this.claw.mood !== 'rest') return;
        this.claw.t = 0;
        this.claw.cause = mine;
        this.pressed.set(t.id, { left: 0, rest: 4, cause: mine });
        this.say('coin', 0, t);
        return;
      case 'slots':
        this.pressed.set(t.id, { left: REEL, rest: REEL + 3.5, cause: mine });
        this.say('slots', 0, t);
        return;
      case 'speaker':
        for (const o of world.things.values()) if (o.kind === 'speaker') this.pressed.set(o.id, { left: o === t ? WUB : 0, rest: WUB + 5, cause: mine });
        this.say('bass', 0, t);
        return;
      case 'ore':
        this.pressed.set(t.id, { left: DIG, rest: DIG + 1.5, cause: mine });
        this.say('ore', 0, t);
        return;
      case 'bell':
        if (this.chandelier?.mood !== 'up') return;
        this.release(mine);
        this.say('bell', 0, t);
        return;
      case 'ticket':
        this.pressed.set(t.id, { left: VALET, rest: VALET + 5, cause: mine });
        this.say('valet', 0, t);
        return;
      default:
    }
  }
  private go(t: Thing, cause: number): void {
    if (t.kind === 'slots') this.payOut(t, cause);
    else if (t.kind === 'speaker') this.drop(t, cause);
    else if (t.kind === 'ticket') this.fetchCar(t, cause);
    else if (t.kind === 'ore') this.dig(t, cause);
  }

  /** Nobody has ever left the Lucky Duck better off, but some have left it faster. */
  private payOut(t: Thing, cause: number): void {
    const { world } = this;
    const roll = world.rng();
    const [n, what] = roll < 0.26 ? [SPUN.nothing, ''] : roll < 0.6 ? [SPUN.coins, ''] : roll < 0.72 ? [SPUN.jackpot, ''] : roll < 0.9 ? [SPUN.ducks, 'duck'] : [SPUN.fridge, 'fridge'];
    this.say('slots', 1, t, { n });
    const front = { x: t.x, y: t.y + 0.9 };
    if (n === SPUN.coins) world.spill(front.x, front.y, 4, NOBODY);
    if (n === SPUN.jackpot) world.spill(front.x, front.y, 14, NOBODY);
    const won = world.note('break', 'slots', NOBODY, cause);
    if (what === 'duck' && world.supply.allows('duck')) for (let i = 0; i < 3; i++) {
      const d = world.spawn('duck', front.x, front.y, 1.1, won);
      if (!d) break;
      const a = Math.PI / 2 + (i - 1) * 0.85 + (world.rng() - 0.5) * 0.3;
      Object.assign(d, { vx: cos(a) * 7, vy: sin(a) * 7, vz: 6.5, fuse: 1.7 + i * 0.3 });
    }
    if (what === 'fridge') {
      const d = world.spawn('fridge', front.x, front.y, 0.5, won);
      const at = world.closest(t.x, t.y)?.body ?? front;
      const a = atan2(max(0.4, at.y - t.y), at.x - t.x);
      if (d) Object.assign(d, { vx: cos(a) * 13, vy: sin(a) * 13, vz: 4 });
    }
  }

  /** The bass. Everybody on the floor leaves it. */
  private drop(t: Thing, cause: number): void {
    const { world } = this;
    const at = world.map.gigs?.bass;
    if (!at) return;
    this.say('bass', 1, at, { n: c100(at.r) });
    world.block.noise(at.x, at.y, 5, cause);
    const node = world.note('hit', 'bass', NOBODY, cause);
    for (const f of world.living()) {
      const [dx, dy] = [f.body.x - t.x, f.body.y - t.y];
      if (hypot(f.body.x - at.x, f.body.y - at.y) > at.r || f.body.z > 3) continue;
      world.hurt(f, { amount: 14, kind: 'blast', cause: node, dx: dx || 0.01, dy, knock: 7, lift: 15, stun: 0.45, key: 'bass' });
    }
    for (const o of world.things.values()) {
      if (o.held >= 0 || o.spec.slab || o.kind === 'speaker' || hypot(o.x - at.x, o.y - at.y) > at.r + 2) continue;
      if (o.fixed) {
        // Glass, bulbs and anything else that was only just hanging on.
        if (o.kind === 'window' || o.kind === 'lamp') world.punish(o, 16, node);
        continue;
      }
      o.vz = max(o.vz, 9 / Math.sqrt(max(1, o.spec.mass)));
      o.cause = node;
      o.dirty = true;
    }
  }

  /** You asked for a car. Nobody said how you would get it. */
  private fetchCar(t: Thing, cause: number): void {
    const { world } = this;
    const from = world.map.gigs?.valet;
    if (!from) return;
    this.say('valet', 1, from, { n: 0 });
    const car = world.spawn('taxi', from.x, from.y, from.z, world.note('drop', 'valet', NOBODY, cause));
    if (!car) return;
    const wide = (world.rng() - 0.5) * 5;
    Object.assign(car, { vx: from.vx, vy: from.vy + wide, vz: from.vz, a: atan2(from.vy + wide, from.vx), cool: 0.3 });
    void t;
  }

  /* ---------- the mine ---------- */

  /** Nobody is driving. It is on rails, it is downhill all the way round, and nobody has ever explained that. */
  private stepCarts(): void {
    const { world } = this;
    for (const id of world.map.gigs?.carts ?? []) {
      const p = world.map.layout[id]!;
      const m = along(p.path!, world.tick);
      const v = hypot(m.vx, m.vy);
      const [x, y, lo, hi] = [p.x + m.x, p.y + m.y, p.z ?? 0, (p.z ?? 0) + p.size!.h];
      const ahead = (o: { x: number; y: number }, r: number) => abs(o.x - x) < p.size!.w / 2 + r && abs(o.y - y) < p.size!.d / 2 + r && (o.x - x) * m.vx + (o.y - y) * m.vy > 0;
      for (const f of world.living()) {
        const b = f.body;
        if (b.z > hi - 0.2 || b.z < lo - 0.9 || !ahead(b, 0.5) || world.tick - (this.bonked.get(f.slot) ?? -99) < 20) continue;
        this.bonked.set(f.slot, world.tick);
        const cause = world.note('hit', 'cart', NOBODY, f.thrown, 'owl', f.slot);
        // Off to the side as much as along, or it would only be there again.
        const side = Math.sign((b.x - x) * -m.vy + (b.y - y) * m.vx) || 1;
        if (world.hurt(f, { amount: 14 + v * 3.2, kind: 'vehicle', cause, dx: m.vx - side * m.vy * 0.7, dy: m.vy + side * m.vx * 0.7, knock: 8 + v * 0.8, lift: 13, stun: 0.55, key: 'cart' })) this.say('cart', 0, { x: b.x, y: b.y, z: b.z }, { p: f.slot });
      }
      for (const t of world.things.values()) {
        if (t.fixed || t.held >= 0 || t.cool > 0 || t.z > hi - 0.1 || t.spec.slab || !ahead(t, 0.25)) continue;
        Object.assign(t, { vx: m.vx * 1.6 + (world.rng() - 0.5) * 4, vy: m.vy * 1.6 + (world.rng() - 0.5) * 4, vz: 6, cool: 0.35, dirty: true });
        world.punish(t, 9 + v * 2, world.note('hit', 'cart', NOBODY, t.cause, t.kind));
      }
    }
  }
  /** There is gold in it, in the sense that there is anything in it. */
  private dig(t: Thing, cause: number): void {
    const { world } = this;
    const roll = world.rng();
    const front = { x: t.x, y: t.y + 0.95 };
    const n = roll < 0.12 ? 9 : roll < 0.78 ? 2 : 0;
    this.say('ore', n > 5 ? 2 : n ? 1 : 3, t);
    if (n) return world.spill(front.x, front.y, n, NOBODY, t.z);
    this.crumble(t.x, t.y + 1, world.note('break', 'ore', NOBODY, cause), 2.2, 2);
  }
  /** It was holding up better before you came. */
  private crumble(x: number, y: number, cause: number, r: number, n: number): void {
    const { world } = this;
    const at = world.map.gigs?.cavein;
    if (!at) return;
    for (let i = 0; i < n; i++) {
      const [a, d] = [world.rng() * Math.PI * 2, Math.sqrt(world.rng()) * r];
      const [px, py] = [min(world.map.w - 0.5, max(0.5, x + cos(a) * d)), min(world.map.d - 0.5, max(0.5, y + sin(a) * d))];
      const t = world.spawn('rock', px, py, at.high + i * 1.1, cause);
      if (t) Object.assign(t, { vz: -2, dirty: true });
    }
    this.say('cavein', 0, { x, y, z: world.floorAt(x, y, 9) }, { n: c100(r) });
  }

  /* ---------- the house ---------- */

  private release(cause: number): void {
    const c = this.chandelier!;
    Object.assign(c, { mood: 'creak', t: FALL.creak, cause });
    this.say('chandelier', 0, { x: c.x, y: c.y, z: 0 }, { n: c100(this.world.map.gigs!.chandelier!.r) });
  }
  private stepChandelier(): void {
    const { world, chandelier: c } = this;
    const at = world.map.gigs?.chandelier;
    if (!c || !at) return;
    if (c.mood === 'creak') {
      if ((c.t -= DT) <= 0) [c.mood, c.v] = ['down', 3];
    } else if (c.mood === 'down') {
      c.v = min(FALL.down, c.v + 40 * DT);
      c.z -= c.v * DT;
      const floor = world.floorAt(c.x, c.y, 2);
      if (c.z > floor) return;
      Object.assign(c, { z: floor, mood: 'lie', t: FALL.lie });
      this.say('chandelier', 1, { x: c.x, y: c.y, z: floor });
      world.block.noise(c.x, c.y, 5, c.cause);
      for (const f of world.living()) {
        const [dx, dy] = [f.body.x - c.x, f.body.y - c.y];
        const d = hypot(dx, dy);
        if (d > at.r + 1.5 || f.body.z > floor + 2) continue;
        const cause = world.note('hit', 'chandelier', NOBODY, c.cause, 'owl', f.slot);
        const under = d < at.r;
        world.hurt(f, { amount: under ? 85 : 16, kind: under ? 'crush' : 'blast', cause, dx: dx || 0.01, dy, knock: under ? 6 : 10, lift: under ? 8 : 12, stun: 0.7, key: 'chandelier' });
      }
      for (const t of [...world.things.values()]) if (t.held < 0 && !t.spec.slab && hypot(t.x - c.x, t.y - c.y) < at.r + 0.4 && t.z < floor + 1.5) {
        if (!t.fixed) Object.assign(t, { vz: 7, vx: (t.x - c.x) * 4, vy: (t.y - c.y) * 4, dirty: true });
        world.punish(t, 60, c.cause);
      }
    } else if (c.mood === 'lie') {
      if ((c.t -= DT) <= 0) c.mood = 'wind';
    } else if (c.mood === 'wind') {
      c.z = min(at.z, c.z + FALL.up * DT);
      if (c.z >= at.z) Object.assign(c, { mood: 'up', cause: NOBODY });
    }
  }
  /** Somebody who used to live here picks something up and thinks of you. */
  private stepHaunt(): void {
    const { world, haunt: h } = this;
    const at = world.map.gigs?.poltergeist;
    if (!h || !at) return;
    h.t -= DT * (h.thing === NOBODY && this.works.dark ? 3.4 : 1);
    if (h.thing === NOBODY) {
      if (h.t > 0) return;
      h.t = this.asleep ? 20 : at.every[0] + world.rng() * (at.every[1] - at.every[0]);
      const prey = this.prey(() => true);
      if (!prey) return;
      const near = [...world.things.values()].filter((t) => !t.fixed && !t.drive && t.held < 0 && t.spec.mass < 20 && t.z <= t.floor + 0.05 && t.fuse <= 0 && !t.spec.slab && hypot(t.x - prey.body.x, t.y - prey.body.y) < 8 && hypot(t.x - prey.body.x, t.y - prey.body.y) > 1.5);
      const t = near[Math.floor(world.rng() * near.length)];
      if (!t) return void (h.t = 2);
      Object.assign(h, { thing: t.id, owl: prey.slot, t: HAUNT.lift });
      this.say('ghost', 0, t, { p: prey.slot, n: t.id });
      return;
    }
    const t = world.things.get(h.thing);
    const prey = world.fighters.get(h.owl);
    if (!t || t.held >= 0 || t.fixed) return void (h.thing = NOBODY);
    if (h.t > 0) {
      Object.assign(t, { vx: 0, vy: 0, vz: max(0, (t.floor + HAUNT.high - t.z) * 3.2) + world.gravity * DT, dirty: true });
      return;
    }
    h.thing = NOBODY;
    h.t = at.every[0] + world.rng() * (at.every[1] - at.every[0]);
    if (!prey || !world.active(prey)) return;
    const [dx, dy] = [prey.body.x + prey.body.vx * 0.25 - t.x, prey.body.y + prey.body.vy * 0.25 - t.y];
    const d = hypot(dx, dy) || 1;
    const cause = world.note('throw', 'ghost', NOBODY, NOBODY);
    Object.assign(t, { vx: (dx / d) * HAUNT.speed, vy: (dy / d) * HAUNT.speed, vz: 2.2 + (prey.body.z - t.z) * 1.2, cause, cool: 0.1, dirty: true });
    this.say('ghost', 1, t, { n: t.id });
  }

  /* ---------- the forest ---------- */

  /** It cannot see. It can tell that you are warm. */
  private stepTraps(): void {
    const { world } = this;
    const at = world.map.gigs?.flytrap;
    if (!at) return;
    for (const m of this.traps) {
      m.t -= DT;
      const near = (o: { x: number; y: number; z: number }) => hypot(o.x - m.x, o.y - m.y) < at.reach && o.z > m.z - 0.3 && o.z < m.z + 1.9;
      if (m.mood === 'rest') {
        if (m.t <= 0) m.mood = 'open';
        continue;
      }
      if (m.mood === 'open') {
        const f = world.living().find((o) => o.safe <= 0 && near(o.body));
        const t = f ? null : [...world.things.values()].find((o) => !o.fixed && !o.drive && o.held < 0 && o.spec.mass < 4 && o.cool <= 0 && o.kind !== 'rock' && hypot(o.vx, o.vy) > 3 && near(o));
        if (!f && !t) continue;
        const cause = world.note('hit', 'flytrap', NOBODY, f?.thrown ?? t!.cause, f ? 'owl' : t!.kind, f?.slot);
        Object.assign(m, { mood: 'chew', t: CHEW.chew, owl: f?.slot ?? NOBODY, thing: t?.id ?? NOBODY, cause });
        if (f) world.hurt(f, { amount: 16, kind: 'crush', cause, dx: 0, dy: 0, knock: 0, lift: 0, stun: 0.4, key: 'flytrap' });
        this.say('flytrap', 0, m, { p: m.owl, n: m.id });
      }
      const f = world.fighters.get(m.owl);
      const held = f && world.active(f) ? f : null;
      const t = world.things.get(m.thing);
      if (held) {
        Object.assign(held.body, { x: m.x, y: m.y, z: m.z + 0.35, vx: 0, vy: 0, vz: 0.01, dash: 0, hop: false });
        held.body.stun = max(held.body.stun, 0.12);
        held.trail = [];
      }
      if (t && t.held < 0) Object.assign(t, { x: m.x, y: m.y, z: m.z + 0.5, vx: 0, vy: 0, vz: 0, dirty: true });
      if (m.t > 0) continue;
      // Not to its taste. It aims for the middle, or for whoever looks as if they might taste better.
      const to = t ? world.closest(m.x, m.y)?.body : { x: world.map.w / 2, y: world.map.d / 2 };
      const a = to ? atan2(to.y - m.y, to.x - m.x) + (held ? (world.rng() - 0.5) * 1.6 : 0) : world.rng() * 6.28;
      if (held) {
        held.thrown = m.cause;
        held.stood = 1;
        Object.assign(held.body, { x: m.x + cos(a) * 1.2, y: m.y + sin(a) * 1.2, z: m.z + 1, vx: cos(a) * CHEW.away, vy: sin(a) * CHEW.away, vz: CHEW.up });
        held.body.stun = max(held.body.stun, 0.6);
        held.decision = 'being a meal';
      }
      if (t && t.held < 0) Object.assign(t, { x: m.x + cos(a) * 1.1, y: m.y + sin(a) * 1.1, z: m.z + 0.9, vx: cos(a) * 14, vy: sin(a) * 14, vz: 3.5, cause: m.cause, cool: 0.4, dirty: true });
      this.say('flytrap', 1, m, { p: m.owl, n: m.id });
      Object.assign(m, { mood: 'rest', t: CHEW.rest, owl: NOBODY, thing: NOBODY });
    }
  }

  /* ---------- the claw ---------- */

  private stepClaw(): void {
    const { world, claw: c } = this;
    const room = world.map.gigs?.claw;
    if (!c || !room) return;
    c.t -= DT;
    const inside = (x: number, y: number) => x > room.x0 && x < room.x1 && y > room.y0 && y < room.y1;
    const go = (x: number, y: number, v: number) => {
      const d = hypot(x - c.x, y - c.y);
      const k = d > 1e-6 ? min(1, (v * DT) / d) : 1;
      c.x += (x - c.x) * k;
      c.y += (y - c.y) * k;
      return d < 0.12;
    };
    switch (c.mood) {
      case 'rest': {
        if (c.t > 0) return;
        const prey = this.prey(inside);
        if (!prey) {
          c.t = this.asleep ? Infinity : 1.5;
          return;
        }
        c.mood = 'eye';
        c.t = CLAW.eye;
        c.owl = prey.slot;
        this.say('claw', 0, prey.body, { p: prey.slot });
        return;
      }
      case 'eye': {
        // It follows you, and then it stops following you. That is the moment to be somewhere else.
        const prey = world.fighters.get(c.owl);
        if (c.t > CLAW.lock && prey && world.active(prey)) go(min(room.x1, max(room.x0, prey.body.x)), min(room.y1, max(room.y0, prey.body.y)), 8.5);
        if (c.t > 0) return;
        c.mood = 'down';
        c.owl = NOBODY;
        return;
      }
      case 'down': {
        c.z -= CLAW.down * DT;
        const floor = world.floorAt(c.x, c.y, c.z + 1) + 0.75;
        const catching = world.living().filter((f) => f.safe <= 0 && hypot(f.body.x - c.x, f.body.y - c.y) < CLAW.reach && f.body.z + OWL_HEIGHT > c.z - 0.5).sort((a, b) => hypot(a.body.x - c.x, a.body.y - c.y) - hypot(b.body.x - c.x, b.body.y - c.y))[0];
        if (catching) this.grab(catching);
        else if (c.z <= floor) {
          // Nobody. It takes the bin instead, so as not to look stupid.
          const t = [...world.things.values()].find((o) => !o.fixed && !o.drive && o.held < 0 && o.spec.mass < 5 && abs(o.z - c.z) < 1.4 && hypot(o.x - c.x, o.y - c.y) < CLAW.reach + 0.3);
          c.thing = t?.id ?? NOBODY;
          this.say('claw', t ? 1 : 3, c);
          c.mood = 'up';
        }
        return;
      }
      case 'up': {
        c.z = min(CLAW.high, c.z + CLAW.up * DT);
        this.carry();
        if (c.z < CLAW.high) return;
        c.mood = c.owl >= 0 || c.thing >= 0 ? 'along' : 'home';
        c.t = CLAW.hold + 1.5;
        c.to = this.somewhere(room);
        return;
      }
      case 'along': {
        const there = go(c.to[0], c.to[1], CLAW.along);
        this.carry();
        if (there || c.t <= 0) this.letGo();
        return;
      }
      case 'home':
        if (!go(room.home[0], room.home[1], 5)) return;
        c.mood = 'rest';
        c.cause = NOBODY;
        c.t = this.asleep ? Infinity : CLAW.rest[0] + world.rng() * (CLAW.rest[1] - CLAW.rest[0]);
    }
  }
  private prey(inside: (x: number, y: number) => boolean): Fighter | null {
    const all = this.world.living().filter((f) => f.safe <= 0 && inside(f.body.x, f.body.y));
    return all[Math.floor(this.world.rng() * all.length)] ?? null;
  }
  private grab(f: Fighter): void {
    const { world } = this;
    const c = this.claw!;
    c.owl = f.slot;
    c.mood = 'up';
    const cause = world.note('hit', 'claw', NOBODY, c.cause, 'owl', f.slot);
    c.cause = cause;
    world.hurt(f, { amount: 14, kind: 'crush', cause, dx: 0, dy: 0, knock: 0, lift: 0, stun: 0.3, key: 'claw' });
    this.say('claw', 1, c, { p: f.slot });
  }
  /** Whatever it has goes where it goes. */
  private carry(): void {
    const { world } = this;
    const c = this.claw!;
    const f = world.fighters.get(c.owl);
    if (f && world.active(f)) {
      Object.assign(f.body, { x: c.x, y: c.y, z: max(0, c.z - OWL_HEIGHT - 0.35), vx: 0, vy: 0, vz: 0.01, dash: 0, hop: false });
      f.body.stun = max(f.body.stun, 0.12);
      f.trail = [];
    } else c.owl = NOBODY;
    const t = world.things.get(c.thing);
    if (t && t.held < 0 && !t.fixed) Object.assign(t, { x: c.x, y: c.y, z: max(0, c.z - t.spec.height - 0.4), vx: 0, vy: 0, vz: 0, dirty: true });
    else c.thing = NOBODY;
  }
  /** Prizes are to be collected from the chute. There is no chute. */
  private somewhere(room: { x1: number; y0: number; y1: number }): Spot {
    const { rng, map } = this.world;
    const holes = map.holes.filter(([x]) => x < room.x1 + 4);
    const all: Spot[] = [[2 + rng() * 8, rng() < 0.5 ? 6.1 : 7.9], [2.9, 2.1], ...holes, [3 + rng() * 6, map.d + 0.9]];
    return all[Math.floor(rng() * all.length)]!;
  }
  letGo(): void {
    const { world } = this;
    const c = this.claw!;
    const f = world.fighters.get(c.owl);
    if (f) {
      // From up there, so it hurts like it.
      f.thrown = c.cause;
      f.stood = 2.4;
      f.body.stun = max(f.body.stun, 0.55);
      f.body.vz = -1;
      f.decision = 'standing under an arcade machine';
    }
    const t = world.things.get(c.thing);
    if (t) Object.assign(t, { cause: c.cause, vz: -1, dirty: true });
    if (f || t) this.say('claw', 2, c, { p: c.owl });
    c.owl = c.thing = NOBODY;
    c.mood = c.z < CLAW.high ? 'up' : 'home';
  }

  /* ---------- the wrecking ball ---------- */

  private stepBall(): void {
    const { world, ball: b } = this;
    const at = world.map.gigs?.ball;
    if (!b || !at) return;
    // In the lobby it hangs there until somebody cannot leave it alone.
    b.swing = max(this.asleep ? 0 : BALL.calm, b.swing - BALL.fade * (this.asleep ? 4 : 1) * DT);
    b.phase += Math.sqrt(world.gravity / at.rope) * DT;
    const was = { x: b.x, y: b.y };
    Object.assign(b, ballAt(at, b.swing * sin(b.phase)));
    const [vx, vy] = [(b.x - was.x) / DT, (b.y - was.y) / DT];
    b.v = hypot(vx, vy);
    if (b.v < 1.6) return;
    // Still somebody's fault, for a while.
    const blame = world.tick - b.tick < 240 ? b.cause : NOBODY;
    for (const f of world.living()) {
      if (world.tick - (b.bumped.get(f.slot) ?? -99) < 22) continue;
      const [dx, dy, dz] = [f.body.x - b.x, f.body.y - b.y, f.body.z + 0.55 - b.z];
      if (hypot(dx, dy, dz) > BALL.r + 0.5) continue;
      b.bumped.set(f.slot, world.tick);
      const cause = world.note('hit', 'ball', NOBODY, blame, 'owl', f.slot);
      world.hurt(f, { amount: 9 + b.v * 4, kind: 'crush', cause, dx: vx + dx * 1.5, dy: vy + dy * 1.5, knock: 6 + b.v * 2.1, lift: 6 + b.v * 0.9, stun: 0.6, key: 'ball' });
      this.say('ball', 1, b, { p: f.slot });
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.cool > 0 || t.spec.slab || t.z > b.z + BALL.r || t.z + t.spec.height < b.z - BALL.r || !world.near(t, b.x, b.y, BALL.r)) continue;
      const cause = world.note('hit', 'ball', NOBODY, blame, t.kind);
      if (t.drive) world.derail(t, cause, vx / b.v, vy / b.v);
      else if (!t.fixed) Object.assign(t, { vx: vx * 1.9, vy: vy * 1.9, vz: 4, cause, cool: 0.3, dirty: true });
      if (t.fixed && t.broken) continue;
      world.punish(t, 5 + b.v * 5, cause);
    }
  }

  /* ---------- hitting them back ---------- */

  /** Somebody swung at the air near one. A ball that has been hit swings harder, and it remembers who did it. */
  swiped(f: Fighter, range: number, dmg: number, cause: number, metal = false): void {
    this.works.swiped(f, metal, cause);
    const reach = (p: { x: number; y: number; z: number }, r: number) => abs(p.z - f.body.z - 0.8) < 2.2 && this.world.inArc(f, p.x, p.y, r, range + 0.3, 1.9);
    if (this.ball && reach(this.ball, BALL.r)) this.shove(0.05 + dmg * 0.002, cause);
    // Hit the claw and it drops what it has. People will thank you, or the opposite.
    if (this.claw && (this.claw.owl >= 0 || this.claw.thing >= 0) && this.claw.owl !== f.slot && reach({ ...this.claw, z: this.claw.z - 0.8 }, 0.9)) this.letGo();
  }
  banged(x: number, y: number, z: number, r: number, cause: number, power = 40): void {
    this.works.banged(x, y, z, r, power, cause);
    if (this.ball && hypot(this.ball.x - x, this.ball.y - y, (this.ball.z - z) * 0.6) < r + BALL.r) this.shove(0.16, cause);
    if (this.claw && this.claw.owl >= 0 && hypot(this.claw.x - x, this.claw.y - y, (this.claw.z - z) * 0.6) < r) this.letGo();
    // Chains do not like bangs, and neither does a mine.
    if (this.chandelier?.mood === 'up' && hypot(this.chandelier.x - x, this.chandelier.y - y) < r + 1) this.release(cause);
    const cave = this.world.map.gigs?.cavein;
    if (cave && this.world.tick - this.fell > 24) {
      this.fell = this.world.tick;
      this.crumble(x, y, cause, cave.r, 4);
    }
  }
  /** One held note, at whatever is hanging about. Chains, claws and the insides of mountains all have a frequency. */
  sung(f: Fighter, range: number, arc: number, cause: number): void {
    const { world } = this;
    const heard = (p: { x: number; y: number; z: number }, r: number) => abs(p.z - f.body.z) < 6 && world.inArc(f, p.x, p.y, r, range, arc);
    if (this.chandelier?.mood === 'up' && heard(this.chandelier, 1)) this.release(cause);
    if (this.ball && heard(this.ball, BALL.r)) this.shove(0.12, cause);
    if (this.claw && this.claw.owl >= 0 && this.claw.owl !== f.slot && heard(this.claw, 0.9)) this.letGo();
    const cave = world.map.gigs?.cavein;
    if (!cave || world.tick - this.fell <= 24) return;
    this.fell = world.tick;
    this.crumble(f.body.x + Math.cos(f.aim) * range * 0.7, f.body.y + Math.sin(f.aim) * range * 0.7, cause, cave.r * 0.7, 3);
  }
  private fell = -99;
  private shove(by: number, cause: number): void {
    const b = this.ball!;
    b.swing = min(BALL.wild, b.swing + by);
    b.cause = cause;
    b.tick = this.world.tick;
    this.say('ball', 0, b);
  }

  /** The two that move, as rows like anything else that moves. Nothing to say while they hang still. */
  rows(full: boolean): ThingRow[] {
    const out: ThingRow[] = [];
    const add = (key: 'claw' | 'ball' | 'chandelier', id: number, p: { x: number; y: number; z: number }, a: number) => {
      const row: ThingRow = [id, kindCode(key), c100(p.x), c100(p.y), c100(p.z), c100(a), 0, 0];
      const text = row.join();
      if (full || text !== this.seen[key]) out.push(row);
      if (!full) this.seen[key] = text;
    };
    // Shut round something, or open and hoping.
    if (this.claw) add('claw', CLAW_ID, this.claw, this.claw.owl >= 0 || this.claw.thing >= 0 ? 1 : this.claw.mood === 'eye' || this.claw.mood === 'down' ? 2 : 0);
    if (this.ball) add('ball', BALL_ID, this.ball, 0);
    if (this.chandelier) add('chandelier', CHANDELIER_ID, this.chandelier, this.chandelier.mood === 'creak' ? 1 : 0);
    out.push(...this.works.rows(full));
    if (this.cargo) out.push(...this.cargo.rows(full));
    return out;
  }
}
/** Where the middle of it is when the chain is at this angle. It clears the ground by a little less than an owl. */
function ballAt(at: NonNullable<Gigs['ball']>, a: number): { x: number; y: number; z: number } {
  const off = at.rope * sin(a);
  return { x: at.x + (at.way === 'x' ? off : 0), y: at.y + (at.way === 'y' ? off : 0), z: at.rope * (1 - cos(a)) + BALL.r + 0.3 };
}
