import { TICK_DT, TICK_HZ } from '../../constants.ts';
import { chooseAwards, type Sheet } from '../chaos/awards.ts';
import { certify, mostNotable } from '../chaos/certificates.ts';
import { NOBODY } from '../chaos/causes.ts';
import { pickDeath } from '../chaos/deaths.ts';
import { Larder } from '../chaos/food.ts';
import { Highlights } from '../chaos/highlights.ts';
import { Announcer, type HumorId } from '../chaos/humor.ts';
import { type MapId, type Spot, type StreetMap, streetOf } from '../chaos/maps.ts';
import { PAD } from '../chaos/pads.ts';
import { CHAOS, LIMITS, type ChaosSettings, type CombatRules } from '../chaos/settings.ts';
import { GOOD } from '../chaos/supply.ts';
import { WEAPONS } from '../chaos/weapons.ts';
import { ChaosWorld, type Answer, type Blow, type Death, type Fighter } from '../chaos/world.ts';
import { aloft, height, type Input } from '../movement.ts';
import { makeRng, type Rng } from '../rng.ts';
import type { Certificate, Highlight, MatchRow, Round, RoundSnapshot, SlotAward, SlotScore, StatRow } from '../round.ts';
import { type Act, Ledger, type Ruling } from './blame.ts';
import { Places } from './places.ts';
import { crowd, FFA, FFA_DEFAULT, FFA_OFF, FFA_RULES } from './rules.ts';
import { type Shelf, type ShelfId, shelvesAt } from './trials.ts';

const secs = (s: number) => Math.round(s * TICK_HZ);
/** Seconds between one look at the scoreboard's small numbers and the next. */
const STATS_EVERY = secs(0.5);
/** How long somebody has to be on their feet and in charge of them for a shove to be over. */
const STEADY = secs(0.6);
/** What being carried off by a belt that somebody has turned round is worth: about a slap's worth of sending. */
const CARRIED = 5;
const RESTOCK = secs(4);

interface Tally {
  score: number;
  /** Eliminations by way of the building: a fall, a machine, something thrown. */
  world: number;
  bestLead: number;
  worstGap: number;
  struck: number;
  dignity: number;
}
export interface FreeForAllOptions {
  /** The most it can last, before any sudden death. */
  seconds?: number;
  /** First to this many. */
  limit?: number;
  slots: number[];
  seed: number;
  chaos?: ChaosSettings;
  humor?: HumorId;
  rules?: Partial<CombatRules>;
  map?: MapId;
  /** The supply trial: how many platforms, and how soon they fill. */
  shelves?: ShelfId;
}

/** No events nobody asked for, and nothing that goes wrong by itself. What a match throws at you, somebody threw. */
export const calm = (c: ChaosSettings): ChaosSettings => ({ ...c, events: 0, shows: 0, malfunction: 0 });

/**
 * Everybody against everybody. One point for an elimination however it was arranged, one off for doing it to yourself,
 * first to the limit or most when time runs out. The street, the weapons and the physics are ChaosWorld's, the same as
 * in Mayhem, which this shares nothing else with: there is no loot here to count, no ring and no van, and nothing is
 * ticking over in case there might be.
 */
export class FreeForAll implements Round {
  tickCount = 0;
  readonly world: ChaosWorld;
  readonly limit: number;
  readonly totalTicks: number;
  /** Time is up, or the limit is reached, and there is still more than one of them. */
  sudden = false;
  /** How the last few points were decided, for tests and for anybody asking. */
  readonly rulings: Array<Ruling & { victim: number; what: string; tick: number }> = [];
  private readonly rng: Rng;
  /** Looks and jokes draw from their own stream, so they cannot change play. */
  private readonly flair: Rng;
  private readonly announcer: Announcer;
  private readonly humor: HumorId;
  private readonly chaos: ChaosSettings;
  private readonly map: StreetMap;
  private readonly shelf: Shelf;
  private readonly tally = new Map<number, Tally>();
  private readonly ledger = new Ledger();
  private readonly places: Places;
  private starts = new Map<number, Spot>();
  private readonly onFeet = new Map<number, number>();
  private readonly certs: Certificate[] = [];
  private readonly films = new Highlights();
  private readonly larder: Larder;
  private reel: Highlight[] | null = null;
  private matchDirty = true;
  private seenStats = '';
  private statsAt = -999;

  constructor(o: FreeForAllOptions) {
    this.limit = o.limit ?? FFA_DEFAULT.limit;
    this.totalTicks = Math.round((o.seconds ?? FFA_DEFAULT.seconds) * TICK_HZ);
    this.chaos = calm(o.chaos ?? CHAOS.party.settings);
    this.humor = o.humor ?? 'unfiltered';
    this.shelf = shelvesAt(o.map ?? 'corner', o.shelves ?? 'usual');
    this.map = streetOf(o.map ?? 'corner', this.shelf.spare);
    this.rng = makeRng(o.seed ^ 0x51ce);
    this.flair = makeRng(o.seed ^ 0xf1a1);
    this.announcer = new Announcer(this.flair, this.humor);
    this.places = new Places(() => this.world, o.rules?.spawns ?? this.map.spawns, makeRng(o.seed ^ 0x9a7e));
    this.world = new ChaosWorld(o.seed, this.chaos, { ...FFA_RULES, ...o.rules, off: [...FFA_OFF, ...(o.rules?.off ?? [])] }, {
      hurt: (f, amount, by, blow) => this.onHurt(f, amount, by, blow),
      died: (d) => this.onDeath(d),
      // Nobody is carrying anything worth stealing.
      stolen: () => 0,
      spill: () => {},
      food: (x, y, z, n) => this.feed(x, y, z, n),
      place: (slot, first) => (first ? this.starts.get(slot) ?? this.places.again(slot) : this.places.again(slot)),
      answer: (f, how) => this.answer(f, how),
    }, this.map);
    const on = ([x, y, z = 0]: Spot): Spot => [x, y, z + PAD.health.h];
    this.larder = new Larder(this.map.food.map(on), this.map.feast && on(this.map.feast));
    this.told = o.rules?.refill !== undefined;
    this.starts = this.places.opening(o.slots);
    for (const s of o.slots) this.addPlayer(s);
    // Anybody who comes in later comes in like anybody who has just been out.
    this.starts.clear();
  }

  /** The spare platforms are out, and screens have to be told. */
  get spare(): boolean {
    return this.shelf.spare;
  }

  /* ---------- who is in it, and when it is over ---------- */

  addPlayer(slot: number): void {
    this.world.addFighter(slot);
    if (!this.tally.has(slot)) this.tally.set(slot, { score: 0, world: 0, bestLead: 0, worstGap: 0, struck: 0, dignity: 100 });
    this.stock();
  }
  removePlayer(slot: number): void {
    this.world.removeFighter(slot);
    this.tally.delete(slot);
    this.films.forget(slot);
    this.ledger.forget(slot);
    this.stock();
  }
  /** As much of everything as there are people for. */
  private stock(): void {
    const { refill, heal } = crowd(this.tally.size);
    if (!this.told && (this.world.rules.supply ?? 'balanced') === 'balanced') Object.assign(this.world.rules, { refill: this.shelf.quick ?? refill, gold: refill * GOOD.wait });
    if (this.larder) this.larder.slow = heal;
  }
  /** Somebody has said how fast the platforms fill, so nobody else gets to. */
  private readonly told: boolean;
  setAway(slot: number, away: boolean): void {
    this.world.setAway(slot, away);
  }
  /** Whoever is winning. More than one of them, and it is not over. */
  get leaders(): number[] {
    const top = Math.max(-Infinity, ...[...this.tally.values()].map((t) => t.score));
    return [...this.tally].filter(([, t]) => t.score === top).map(([s]) => s);
  }
  private get top(): number {
    return Math.max(0, ...[...this.tally.values()].map((t) => t.score));
  }
  get over(): boolean {
    const late = this.tickCount >= this.totalTicks;
    if (!late && this.top < this.limit) return false;
    if (this.tally.size < 2 || this.leaders.length === 1) return true;
    return this.tickCount >= this.totalTicks + secs(FFA.overtime);
  }

  tick(inputs: ReadonlyMap<number, Input>): void {
    if (this.over) return;
    this.tickCount++;
    this.world.step(inputs);
    this.watchFeet();
    this.tickFood();
    this.trackLeads();
    // Six minutes is long enough to run out of bins. One thing at a time goes back where it came from, once there is nobody near enough to see it do that.
    if (this.tickCount % RESTOCK === 0) this.world.tidy((p) => !p.size, 7);
    if (!this.sudden && !this.over && (this.tickCount >= this.totalTicks || this.top >= this.limit)) this.sudden = this.matchDirty = true;
  }

  /* ---------- who did what to whom ---------- */

  private onHurt(f: Fighter, amount: number, by: number, blow: Blow): void {
    const { world } = this;
    // Only what there was left to take, the same as the total.
    const real = Math.min(amount, amount + f.hp);
    this.films.hurt(this.tickCount, by, f.slot, real);
    const what = world.causes.get(blow.cause)?.what ?? '';
    this.ledger.note(f.slot, { by, what, hurt: real, push: Math.min(LIMITS.speed, Math.hypot(blow.knock, blow.lift * 0.5) * this.chaos.knockback), tick: world.tick, world: !this.byHand(blow, what) });
    this.onFeet.delete(f.slot);
    const t = this.tally.get(f.slot);
    if (t && blow.key.startsWith('t') && !['wing', 'shoulder', 'wall', 'pavement', 'fire', 'sparks'].includes(what)) t.struck++;
  }
  /** A weapon, used the way it says on the tin, and not something it set off. */
  private byHand(blow: Blow, what: string): boolean {
    return what in WEAPONS && !blow.key.startsWith('t') && blow.kind !== 'wall';
  }
  /** Who is in charge of their own feet, and who is being taken somewhere by a floor that somebody has interfered with. */
  private watchFeet(): void {
    const { world } = this;
    for (const f of world.fighters.values()) {
      if (!world.active(f)) continue;
      if (aloft(f.body) || f.body.stun > 0 || f.thrown !== NOBODY) {
        this.onFeet.delete(f.slot);
        continue;
      }
      const cause = world.machines.works.turned(f);
      const by = cause === NOBODY ? NOBODY : world.causes.credit(cause);
      if (by !== NOBODY && by !== f.slot) {
        this.onFeet.delete(f.slot);
        this.ledger.note(f.slot, { by, what: world.causes.get(cause)?.what ?? 'belt', hurt: 0, push: CARRIED, tick: world.tick, world: true });
        continue;
      }
      const since = this.onFeet.get(f.slot) ?? world.tick;
      this.onFeet.set(f.slot, since);
      if (world.tick - since >= STEADY) this.ledger.steady(f.slot, world.tick);
    }
  }
  private last: Ruling | null = null;
  private answer(f: Fighter, how: { cause: number; kind: Blow['kind']; edge: boolean }): Answer {
    const { causes, tick } = this.world;
    const c = causes.get(how.cause);
    const by = causes.credit(how.cause);
    this.last = this.ledger.rule(f.slot, { tick, by, hands: causes.hands(how.cause), what: c?.what ?? 'nothing', edge: how.edge, hurt: this.ledger.last(f.slot, tick, by) });
    return this.last;
  }

  private onDeath(d: Death): void {
    const { world } = this;
    const f = d.victim;
    const mine = this.tally.get(f.slot)!;
    const ruling = this.last ?? { by: d.by, assists: d.assists, why: 'chain' as const, via: d.what };
    this.last = null;
    this.rulings.push({ ...ruling, victim: f.slot, what: d.what, tick: world.tick });
    if (this.rulings.length > 60) this.rulings.shift();
    const self = d.by === f.slot;
    const theirs = d.by >= 0 && !self ? this.tally.get(d.by) : undefined;
    if (theirs) {
      theirs.score++;
      if (d.kind === 'edge' || d.kind === 'wall' || !(d.what in WEAPONS) || ruling.why !== 'chain') theirs.world++;
    } else if (self) mine.score--;

    const cert = certify(d, world, this.announcer);
    if (/loot/i.test(cert.remark)) cert.remark = 'Case closed for lunch.';
    const chain = world.causes.depth(d.cause);
    const anim = pickDeath({ kind: d.kind, what: d.what, self, speed: d.speed, chain, airborne: height(f.body) > 0.4 }, this.flair, this.chaos.rareDeaths);
    const c = (n: number) => Math.round(n * 100);
    const off = d.what === 'edge' || d.what === 'pit';
    const via = off || ruling.why === 'weight' ? ruling.via : '';
    world.emit({
      k: 'kill', p: f.slot, by: d.by, what: d.what, ...(via && via !== d.what ? { via } : {}), n: chain, anim: anim.id, seed: Math.floor(this.flair() * 1e6), x: c(f.body.x), y: c(f.body.y), z: c(f.body.z),
      a: c(Math.atan2(f.body.vy, f.body.vx)), f: c(d.speed), ...(ruling.assists.length ? { with: ruling.assists } : {}),
    });
    mine.dignity = Math.min(mine.dignity, cert.dignity);
    this.films.died(this.tickCount, d.by, cert, d.what);
    if (this.certs.length < LIMITS.deathRecords) this.certs.push(cert);
    this.places.died(f);
    this.ledger.forget(f.slot);
    this.onFeet.delete(f.slot);
  }

  private trackLeads(): void {
    if (this.tally.size < 2) return;
    const scores = [...this.tally.values()].map((t) => t.score).sort((a, b) => b - a);
    for (const t of this.tally.values()) {
      t.worstGap = Math.max(t.worstGap, scores[0]! - t.score);
      if (t.score === scores[0]) t.bestLead = Math.max(t.bestLead, t.score - scores[1]!);
    }
  }

  /* ---------- something to eat ---------- */

  private feed(x: number, y: number, up: number, n: number): void {
    for (let i = 0; i < n; i++) for (let tries = 0; tries < 10; tries++) {
      const a = this.rng() * Math.PI * 2;
      const r = tries * 0.16 + i * 0.7;
      const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
      const z = this.world.floorAt(px, py, up + 0.1);
      if (!this.world.clear(px, py, 0.35, z)) continue;
      this.larder.spill(px, py, z);
      break;
    }
  }
  private tickFood(): void {
    const { world } = this;
    const eaters = [...world.fighters.values()].filter((f) => world.active(f) && f.body.stun <= 0);
    for (const { slot, heal, snack } of this.larder.tick(eaters, world.rules.health, (x, y, z) => world.floorAt(x, y, z))) {
      const f = world.fighters.get(slot)!;
      f.hp = Math.min(world.rules.health, f.hp + heal);
      f.stats.eaten += heal;
      world.emit({ k: 'ate', p: slot, d: Math.round(heal), s: snack.kind, x: Math.round(snack.x * 100), y: Math.round(snack.y * 100), z: Math.round(snack.z * 100) });
    }
  }

  /* ---------- reporting ---------- */

  private accuracy(slot: number): number {
    const { swings, hits } = this.world.fighters.get(slot)!.stats;
    return swings ? Math.min(100, Math.round((hits / swings) * 100)) : -1;
  }
  private stats(): StatRow[] {
    return [...this.tally].map(([slot, t]) => {
      const s = this.world.fighters.get(slot)!.stats;
      return [slot, s.kills, s.deaths, s.assists, Math.round(s.dealt), t.world, this.accuracy(slot), s.streak, s.bestStreak];
    });
  }
  snapshot(full: boolean): RoundSnapshot {
    const snap = this.world.snapshot(full, (slot) => this.tally.get(slot)?.score ?? 0);
    const pads = this.world.supply.rows(full);
    if (pads) snap.pd = pads;
    const food = this.larder.rows(full);
    if (food) snap.f = food;
    if (full || this.matchDirty) {
      snap.m = [this.limit, this.sudden ? 1 : 0] satisfies MatchRow;
      if (!full) this.matchDirty = false;
    }
    if (full || this.tickCount - this.statsAt >= STATS_EVERY || this.over) {
      const rows = this.stats();
      const now = JSON.stringify(rows);
      if (full || now !== this.seenStats) snap.st = rows;
      if (!full) [this.seenStats, this.statsAt] = [now, this.tickCount];
    }
    return snap;
  }

  /** Three films, and no points for them: the count is the count. */
  highlights(): Highlight[] {
    if (!this.over) return [];
    if (!this.reel) {
      const sums = [...this.tally].map(([slot, t]) => {
        const { dealt, kills, deaths } = this.world.fighters.get(slot)!.stats;
        return { slot, score: t.score, dealt, kills, deaths };
      });
      this.reel = this.films.pick(sums, this.tickCount).map((h) => ({ ...h, bonus: 0 }));
    }
    return this.reel;
  }
  scores(): SlotScore[] {
    return [...this.tally]
      .map(([slot, t]) => {
        const s = this.world.fighters.get(slot)!.stats;
        return {
          slot, score: t.score, bumps: s.bumps, bumped: s.bumped, taxis: s.taxis, kills: s.kills, deaths: s.deaths, damage: Math.round(s.dealt), property: s.property,
          assists: s.assists, world: t.world, accuracy: this.accuracy(slot), streak: s.bestStreak,
        };
      })
      .sort((a, b) => b.score - a.score || a.deaths - b.deaths || a.slot - b.slot);
  }
  private sheets(): Sheet[] {
    const { top } = this;
    return [...this.tally].map(([slot, t]) => ({
      ...this.world.fighters.get(slot)!.stats, slot, score: t.score, won: top > 0 && t.score === top, slicesLost: 0, slicesStolen: 0, captures: 0,
      bestLead: t.bestLead, worstGap: t.worstGap, struck: t.struck, dignity: t.dignity,
    }));
  }
  awards(): SlotAward[] {
    return chooseAwards(this.sheets(), this.humor, this.announcer).map((a) => ({ ...a, line: a.line.replace('No loot, no eliminations', 'No eliminations') }));
  }
  certificates(): Certificate[] {
    return mostNotable(this.certs);
  }
  /** Seconds until the whistle, for anybody on this side of the wire. */
  get left(): number {
    return Math.max(0, (this.totalTicks - this.tickCount) * TICK_DT);
  }
}
export type { Act };
