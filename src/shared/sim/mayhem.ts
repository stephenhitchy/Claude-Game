import { TICK_DT, TICK_HZ } from '../constants.ts';
import { isFree } from './arena.ts';
import { chooseAwards, type Sheet } from './chaos/awards.ts';
import { certify, mostNotable } from './chaos/certificates.ts';
import { NOBODY } from './chaos/causes.ts';
import { pickDeath } from './chaos/deaths.ts';
import { Larder } from './chaos/food.ts';
import { Highlights } from './chaos/highlights.ts';
import { MAPS, type MapId, type Spot, type StreetMap } from './chaos/maps.ts';
import { PAD } from './chaos/pads.ts';
import { Announcer, type HumorId, type Tag } from './chaos/humor.ts';
import { CHAOS, LIMITS, MAYHEM_RULES, type ChaosSettings, type CombatRules } from './chaos/settings.ts';
import { VAN_PHASE } from './chaos/van.ts';
import { ChaosWorld, type Blow, type Death, type Fighter } from './chaos/world.ts';
import { GRAB_RADIUS, LAST_CALL_SECONDS } from './lastSlice.ts';
import { height, type Input } from './movement.ts';
import { DIAMOND, FEATHER, LANDING, Prize, RING } from './prize.ts';
import { makeRng, type Rng } from './rng.ts';
import type { Certificate, Highlight, LootRow, Round, RoundSnapshot, SlotAward, SlotScore } from './round.ts';

/** Seconds before the first ring, and between one being won and the next. */
const FIRST_PRIZE = 11;
const PRIZE_GAP = 13;
/** Not worth the drive with less than this on the clock. */
const VAN_NEEDS = 16;
/** The van is less patient than a ring: seconds between one being won and it turning up. */
const VAN_GAP = 8;
/** About one coin in this many is a chip worth three. */
const CHIP_ODDS = 14;
/** Money is good for you, a little. Food is what you want. */
const HEAL_PER_COIN = 3;
const LOOT_CAP = 44;
/** Heavy enough to be furniture, whether or not it is bolted down. */
const BULKY = 5;
/** How long before the end the machines stop waiting to be asked. */
const WILD_SECONDS = 20;
const secs = (s: number) => Math.round(s * TICK_HZ);

interface Loot {
  id: number;
  x: number;
  y: number;
  /** The height of what it is lying on. */
  z: number;
  v: number;
  wait: number;
  /** Who lost it and who knocked it loose, so stealing can be counted. */
  from: number;
  by: number;
}
interface Tally {
  score: number;
  lost: number;
  stolen: number;
  captures: number;
  bestLead: number;
  worstGap: number;
  struck: number;
  dignity: number;
  lastKiller: number;
  lastDeath: number;
}

export interface MayhemOptions {
  seconds: number;
  slots: number[];
  seed: number;
  chaos?: ChaosSettings;
  humor?: HumorId;
  rules?: CombatRules;
  map?: MapId;
  area?: { x: number; y: number; w: number; d: number };
}

/**
 * Fowl Play with weapons. Same goal as Classic: hold the most Hoot Loot when time
 * runs out. This class owns the loot, scoring and the announcer. Everything
 * physical belongs to ChaosWorld, which has never heard of money.
 */
export class Mayhem implements Round {
  tickCount = 0;
  readonly world: ChaosWorld;
  private readonly totalTicks: number;
  private readonly rng: Rng;
  private readonly announcer: Announcer;
  /** Looks and jokes draw from their own stream, so they cannot change play. */
  private readonly flair: Rng;
  private readonly humor: HumorId;
  private readonly chaos: ChaosSettings;
  private readonly map: StreetMap;
  private readonly area: { x: number; y: number; w: number; d: number };
  private readonly tally = new Map<number, Tally>();
  private readonly deaths: Certificate[] = [];
  private readonly films = new Highlights();
  private readonly larder: Larder;
  private reel: Highlight[] | null = null;
  private loot: Loot[] = [];
  private nextLoot = 1;
  private lootDirty = true;
  private spawnIn = 0;
  private prizeIn = FIRST_PRIZE;
  private prize: Prize | null = null;
  /** Rings and vans take turns being the thing everybody runs towards. */
  private vanNext: boolean | null = null;
  private finale = false;
  private lastCall = false;
  private headlineAt = -999;

  constructor(o: MayhemOptions) {
    this.totalTicks = Math.round(o.seconds * TICK_HZ);
    this.chaos = o.chaos ?? CHAOS.party.settings;
    this.humor = o.humor ?? 'unfiltered';
    const map = MAPS[o.map ?? 'corner'];
    this.map = map;
    this.area = o.area ?? { x: 0.8, y: 0.8, w: map.w - 1.6, d: map.d - 1.6 };
    this.rng = makeRng(o.seed ^ 0x51ce);
    this.flair = makeRng(o.seed ^ 0xf1a1);
    this.announcer = new Announcer(this.flair, this.humor);
    this.world = new ChaosWorld(o.seed, this.chaos, o.rules ?? MAYHEM_RULES, {
      hurt: (f, amount, by, blow) => this.onHurt(f, amount, by, blow),
      died: (d) => this.onDeath(d),
      stolen: (f) => {
        const t = this.tally.get(f.slot);
        if (!t || t.score < 1) return 0;
        t.score--;
        t.lost++;
        return 1;
      },
      spill: (x, y, n, by, z) => this.scatter(x, y, n, NOBODY, by, z),
      food: (x, y, z, n) => this.feed(x, y, z, n),
      moved: () => this.settle(),
      towed: (slot, by, what) => this.remark(slot, by, what),
    }, map);
    this.world.shows.plan(o.seconds, this.chaos.shows);
    const on = ([x, y, z = 0]: Spot): Spot => [x, y, z + PAD.health.h];
    this.larder = new Larder(map.food.map(on), map.feast && on(map.feast));
    for (const s of o.slots) this.addPlayer(s);
    for (let i = 0; i < 6; i++) this.spawnLoot(1);
  }

  get over(): boolean {
    return this.tickCount >= this.totalTicks;
  }
  addPlayer(slot: number): void {
    this.world.addFighter(slot);
    if (!this.tally.has(slot)) {
      this.tally.set(slot, { score: 0, lost: 0, stolen: 0, captures: 0, bestLead: 0, worstGap: 0, struck: 0, dignity: 100, lastKiller: NOBODY, lastDeath: -9999 });
    }
  }
  removePlayer(slot: number): void {
    const f = this.world.fighters.get(slot);
    const t = this.tally.get(slot);
    if (!f || !t) return;
    this.scatter(f.body.x, f.body.y, t.score, slot, NOBODY, f.body.z);
    this.world.removeFighter(slot);
    this.tally.delete(slot);
    this.films.forget(slot);
  }
  setAway(slot: number, away: boolean): void {
    this.world.setAway(slot, away);
  }

  tick(inputs: ReadonlyMap<number, Input>): void {
    if (this.over) return;
    this.tickCount++;
    this.world.step(inputs);
    this.tickLoot((this.totalTicks - this.tickCount) * TICK_DT);
    this.tickFood();
    this.trackLeads();
  }

  /* ---------- loot ---------- */

  private onHurt(f: Fighter, amount: number, by: number, blow: Blow): void {
    const t = this.tally.get(f.slot);
    if (!t) return;
    // Only what there was left to take, the same as the total.
    this.films.hurt(this.tickCount, by, f.slot, Math.min(amount, amount + f.hp));
    const what = this.world.causes.get(blow.cause)?.what;
    if (what && !['wing', 'shoulder', 'wall', 'pavement', 'fire', 'sparks', 'live puddle'].includes(what) && blow.key.startsWith('t')) t.struck++;
    if (what === 'statue') {
      f.stats.ducked++;
      const bowler = this.world.fighters.get(by);
      if (bowler && bowler !== f) bowler.stats.bowled++;
    }
    const shoved = blow.key.startsWith('b');
    this.lose(f, amount >= 45 ? 2 : amount >= 12 || shoved ? 1 : 0, by);
  }

  private lose(f: Fighter, n: number, by: number): number {
    const t = this.tally.get(f.slot);
    const lost = Math.min(n, t?.score ?? 0);
    if (!t || lost <= 0) return 0;
    t.score -= lost;
    t.lost += lost;
    this.scatter(f.body.x, f.body.y, lost, f.slot, by, f.body.z);
    return lost;
  }

  /** What was lying on a floor that is not there any more is lying on the next one down. */
  private settle(): void {
    for (const l of this.loot ?? []) {
      const z = this.world.floorAt(l.x, l.y, l.z);
      if (z === l.z) continue;
      l.z = z;
      this.lootDirty = true;
    }
  }

  protected scatter(x: number, y: number, n: number, from: number, by: number, up = 0): void {
    // A big pile lands as fewer, richer pickups so the street stays readable.
    const pieces = Math.min(n, 8);
    for (let i = 0; i < pieces; i++) {
      const v = Math.floor(n / pieces) + (i < n % pieces ? 1 : 0);
      let px = Math.max(0.6, Math.min(this.map.w - 0.6, x));
      let py = Math.max(0.6, Math.min(this.map.d - 0.6, y));
      for (let tries = 0; tries < 8; tries++) {
        const a = this.rng() * Math.PI * 2;
        const r = 0.9 + this.rng() * 1.5;
        const z = this.world.floorAt(px + Math.cos(a) * r, py + Math.sin(a) * r, up);
        if (!isFree(px + Math.cos(a) * r, py + Math.sin(a) * r, 0.35, this.map.solids, this.map) || !this.world.clear(px + Math.cos(a) * r, py + Math.sin(a) * r, 0.35, z)) continue;
        px += Math.cos(a) * r;
        py += Math.sin(a) * r;
        break;
      }
      this.addLoot({ x: px, y: py, z: this.world.floorAt(px, py, up), v, wait: 0.45, from, by });
    }
  }
  private addLoot(l: Omit<Loot, 'id'>): void {
    if (this.loot.length >= LOOT_CAP) this.loot.shift();
    this.loot.push({ ...l, id: this.nextLoot++ });
    this.lootDirty = true;
  }

  protected tickLoot(left: number): void {
    // The last of the evening. Nobody has to touch anything.
    if (left <= WILD_SECONDS && !this.world.machines.wild && this.world.chaos.shows > 0) this.world.machines.goWild();
    if (!this.lastCall && left <= LAST_CALL_SECONDS) {
      this.lastCall = true;
      this.world.emit({ k: 'lastcall' });
    }
    this.tickPrize(left);
    this.spawnIn -= TICK_DT;
    if (this.spawnIn <= 0) {
      this.spawnIn = this.lastCall ? 0.4 : 0.85;
      if (this.loot.length < Math.min(20, 5 + this.world.fighters.size * 2)) this.spawnLoot(this.rng() < 1 / CHIP_ODDS ? 3 : 1);
    }
    for (const l of this.loot) l.wait = Math.max(0, l.wait - TICK_DT);
    const list = [...this.world.fighters.values()];
    for (let i = 0; i < list.length; i++) {
      const f = list[(i + this.tickCount) % list.length]!;
      if (!this.world.active(f) || f.body.stun > 0) continue;
      const t = this.tally.get(f.slot)!;
      for (let j = this.loot.length - 1; j >= 0; j--) {
        const l = this.loot[j]!;
        if (l.wait > 0 || Math.abs(l.z - f.body.z) > 0.7 || Math.hypot(l.x - f.body.x, l.y - f.body.y) > GRAB_RADIUS) continue;
        t.score += l.v;
        if (l.by === f.slot && l.from !== f.slot) t.stolen += l.v;
        f.hp = Math.min(this.world.rules.health, f.hp + HEAL_PER_COIN * l.v);
        this.loot.splice(j, 1);
        this.lootDirty = true;
        this.world.emit({ k: 'grab', p: f.slot, id: l.id, v: l.v });
      }
    }
  }
  /** Lands somewhere near, and somewhere a person could get to it. */
  private feed(x: number, y: number, up: number, n: number): void {
    for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 10; tries++) {
        const a = this.rng() * Math.PI * 2;
        const r = tries * 0.16 + i * 0.7;
        const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
        const z = this.world.floorAt(px, py, up + 0.1);
        if (!isFree(px, py, 0.35, this.map.solids, this.map) || !this.world.clear(px, py, 0.35, z)) continue;
        this.larder.spill(px, py, z);
        break;
      }
    }
  }
  protected tickFood(): void {
    const eaters = [...this.world.fighters.values()].filter((f) => this.world.active(f) && f.body.stun <= 0);
    for (const { slot, heal, snack } of this.larder.tick(eaters, this.world.rules.health, (x, y, z) => this.world.floorAt(x, y, z))) {
      const f = this.world.fighters.get(slot)!;
      f.hp = Math.min(this.world.rules.health, f.hp + heal);
      f.stats.eaten += heal;
      this.world.emit({ k: 'ate', p: slot, d: Math.round(heal), s: snack.kind, x: Math.round(snack.x * 100), y: Math.round(snack.y * 100), z: Math.round(snack.z * 100) });
    }
  }
  /** A diamond now and then, and a golden feather that lands exactly at last call. */
  private tickPrize(left: number): void {
    if (!this.finale && left <= LAST_CALL_SECONDS + LANDING) {
      this.finale = true;
      // Somebody was already fighting over a ring? The stakes just went up.
      this.drop(FEATHER, this.prize ?? undefined);
    }
    const { van } = this.world;
    if (van.news) {
      this.world.emit({ k: 'say', line: this.announcer.headline(({ here: 'vanHere', cracked: 'vanCracked', gone: 'vanGone' } as const)[van.news]) });
      van.news = null;
    }
    const { mascot } = this.world;
    if (mascot.news) {
      this.world.emit({ k: 'say', line: this.announcer.headline(mascot.news === 'fell' ? 'duckFell' : 'duckLean') });
      mascot.news = null;
    }
    const p = this.prize;
    if (!p) {
      // One at a time. Two good reasons to be somewhere is one too many.
      if (van.thing && van.phase !== VAN_PHASE.leaving) return;
      this.prizeIn -= TICK_DT;
      if (this.prizeIn > 0 || this.finale) return;
      // Nobody should be able to plan their evening round it.
      this.vanNext ??= this.rng() < 0.5;
      if (this.vanNext && left >= VAN_NEEDS && !this.map.shut) {
        const { w } = this.map;
        van.call(this.rng() < 0.5 ? 0 : 1, w * 0.36 + this.rng() * w * 0.3);
        this.prizeIn = VAN_GAP;
      } else this.drop(DIAMOND);
      this.vanNext = !this.vanNext;
      return;
    }
    const inside: number[] = [];
    for (const f of this.world.fighters.values()) {
      if (this.world.active(f) && f.body.stun <= 0 && f.safe <= 0 && Math.abs(f.body.z - p.z) <= 0.8 && Math.hypot(f.body.x - p.x, f.body.y - p.y) <= RING) inside.push(f.slot);
    }
    let winner = p.tick(inside, TICK_DT);
    // Time is up. It belongs to whoever has the ring, however little of it they filled.
    if (winner === null && left <= 0 && p.landing <= 0 && p.holder >= 0) winner = p.holder;
    if (winner === null) return;
    const [f, t] = [this.world.fighters.get(winner), this.tally.get(winner)];
    if (f && t) {
      t.score += p.v;
      t.captures++;
      f.hp = Math.min(this.world.rules.health, f.hp + HEAL_PER_COIN * p.v);
      this.world.emit({ k: 'capture', id: p.id, p: winner, v: p.v, x: Math.round(p.x * 100), y: Math.round(p.y * 100) });
    }
    this.prize = null;
    this.world.ring = null;
    this.prizeIn = this.vanNext ? VAN_GAP : PRIZE_GAP;
  }
  private drop(v: number, at?: { x: number; y: number; z: number }): void {
    const spots: Array<{ x: number; y: number; z: number; score: number }> = [];
    for (let i = 0; i < 40 && !at; i++) {
      const m = RING + 0.35;
      const x = Math.max(m, this.area.x) + this.rng() * (this.area.w - m);
      const y = Math.max(m, this.area.y) + this.rng() * (this.area.d - m);
      if (x > this.map.w - m || y > this.map.d - m || !isFree(x, y, 1, this.map.solids, this.map)) continue;
      // Not on top of a drain. They open.
      if (this.map.holes.some(([hx, hy]) => Math.hypot(hx - x, hy - y) < 1.1)) continue;
      // Level all the way round, and open to the sky it is about to arrive from.
      const z = this.map.tall ? this.level(x, y) : 0;
      if (z === null) continue;
      // Nobody should be standing on it already, and nobody should be miles away.
      const far = [...this.world.fighters.values()].map((f) => Math.hypot(f.body.x - x, f.body.y - y));
      // Furniture in the ring is cover at best and a bug at worst.
      let clutter = 0;
      for (const t of this.world.things.values()) if (!t.broken && (t.fixed || t.spec.mass >= BULKY) && !t.spec.slab && (Math.abs(t.z - z) < 1 || (!t.fixed && t.z > z)) && Math.hypot(t.x - x, t.y - y) < RING + 0.4 + t.spec.radius) clutter++;
      // Two reasons to stand in one place is one too many. Rather that than a parcel in the middle of it, though.
      for (const [px, py, pz = 0] of [...this.map.pads, ...this.map.food]) if (Math.abs(pz - z) < 1 && Math.hypot(px - x, py - y) < RING + PAD.item.r) clutter += 0.6;
      const score = Math.min(4, ...far) - Math.max(0, Math.max(0, ...far) - 9) * 0.25 - clutter * 5 + 30;
      spots.push({ x, y, z, score });
    }
    // The best of them that anybody can get to. There are roofs with nothing on them but a view.
    const { ways } = this.world;
    const [hx, hy, hz = 0] = this.map.spawns[0]!;
    const spot = at ?? spots.sort((a, b) => b.score - a.score).slice(0, 8).find((s) => !ways || ways.far([hx, hy, hz], [s.x, s.y, s.z]) < Infinity);
    if (!spot) return;
    this.prize = new Prize(this.nextLoot++, spot.x, spot.y, v, spot.z);
    this.world.ring = { x: spot.x, y: spot.y, r: RING };
    this.world.emit({ k: 'prize', id: this.prize.id, v, x: Math.round(spot.x * 100), y: Math.round(spot.y * 100) });
  }
  /** The floor under a whole ring, if it is all one floor. */
  private level(x: number, y: number): number | null {
    const z = this.world.floorAt(x, y);
    const { ways } = this.world;
    for (let i = 0; i < 8; i++) if (ways?.hole(x + Math.cos((i * Math.PI) / 4) * RING, y + Math.sin((i * Math.PI) / 4) * RING, z)) return null;
    for (let i = 0; i < 8; i++) if (Math.abs(this.world.floorAt(x + Math.cos((i * Math.PI) / 4) * RING, y + Math.sin((i * Math.PI) / 4) * RING) - z) > 0.05) return null;
    return z;
  }
  protected spawnLoot(v: number): void {
    let best: [number, number, number] | null = null;
    let bestScore = -1;
    for (let i = 0; i < 24; i++) {
      const x = this.area.x + this.rng() * this.area.w;
      const y = this.area.y + this.rng() * this.area.d;
      if (!isFree(x, y, 0.45, this.map.solids, this.map)) continue;
      const z = this.floorFor(x, y);
      if (z === null) continue;
      let near = 4;
      for (const f of this.world.fighters.values()) near = Math.min(near, Math.hypot(f.body.x - x, f.body.y - y));
      for (const l of this.loot) near = Math.min(near, Math.hypot(l.x - x, l.y - y) * 1.5);
      if (near > bestScore) [bestScore, best] = [near, [x, y, z]];
      if (near >= 4) break;
    }
    if (best) this.addLoot({ x: best[0], y: best[1], z: best[2], v, wait: 0, from: NOBODY, by: NOBODY });
  }
  /** Somewhere to put a coin here: on the ground, or on any floor over it that somebody can get to. */
  private floorFor(x: number, y: number): number | null {
    const { world } = this;
    if (!this.map.tall) return world.clear(x, y, 0.45) ? 0 : null;
    const z = this.rng() < 0.6 ? world.floorAt(x, y) : world.floorAt(x, y, 0);
    return world.clear(x, y, 0.45, z) && (world.ways?.nearest(x, y, z) ?? -1) >= 0 ? z : null;
  }

  private trackLeads(): void {
    if (this.tally.size < 2) return;
    const scores = [...this.tally.values()].map((t) => t.score).sort((a, b) => b - a);
    for (const t of this.tally.values()) {
      t.worstGap = Math.max(t.worstGap, scores[0]! - t.score);
      if (t.score === scores[0]) t.bestLead = Math.max(t.bestLead, t.score - scores[1]!);
    }
  }

  /* ---------- deaths ---------- */

  private onDeath(d: Death): void {
    const { world, announcer } = this;
    const f = d.victim;
    const t = this.tally.get(f.slot)!;
    const score = t.score;
    const self = d.by === f.slot;
    const killer = d.by >= 0 && !self ? world.fighters.get(d.by) : undefined;
    const incident = world.causes.incident(d.cause);
    const chain = world.causes.depth(d.cause);
    const starter = world.causes.starter(d.cause);
    const cert = certify(d, world, announcer);
    this.lose(f, Math.ceil(score / 2), d.by);

    const tags: Tag[] = [];
    // What was on the other end of the rope is a better story than what they hit at the end of it.
    const rope = world.tethers.story(f.slot);
    if (rope && rope.by !== f.slot && rope.by === d.by) {
      const direct = d.what === 'jet' || d.what === 'plunger';
      if (killer && !direct) killer.stats.roped++;
      if (rope.to === 'dog') tags.push('biscuit');
      else if (!direct && (d.what === rope.to || ['taxi', 'van', 'cart', 'boulder', 'ball'].includes(d.what))) tags.push('outsourced');
      else if (!direct && rope.high) tags.push('dangled');
      else if (!direct && rope.owl) tags.push('leashed');
    }
    if (starter === f.slot && chain >= 3) tags.push('loop');
    if ((incident?.victims.size ?? 0) >= 3) tags.push('multi');
    if (chain >= 5) tags.push('chainLong');
    if (self) {
      if (d.what === 'duck') tags.push('selfDuck');
      if (d.what === 'owl' || f.decision.includes('button')) tags.push('selfButton');
      if (d.what === 'pan') tags.push('selfPan');
      if (d.what === 'wall' || d.what === 'edge' || d.what === 'basket' || d.what === 'swivel') tags.push('selfCrash');
      tags.push('self');
    }
    const story: Tag[] = [];
    if (killer) {
      if (this.tally.get(killer.slot)?.lastKiller === f.slot && world.tick - this.tally.get(killer.slot)!.lastDeath < secs(25)) story.push('revenge');
      if ((f.grudge.get(d.by)?.times ?? 0) >= 3) story.push('repeat');
      if (killer.stats.streak >= 4) story.push('streak');
      if (Math.hypot(killer.body.x - f.body.x, killer.body.y - f.body.y) > 9) story.push('longshot');
      if (score === 0 && this.tickCount > secs(12)) story.push('broke');
    }
    if (d.speed > 18) story.push('overkill');
    if (score >= 4 && score === t.bestLead + Math.max(0, ...[...this.tally].filter(([s]) => s !== f.slot).map(([, o]) => o.score))) story.push('leader');
    if (world.tick - f.bornAt < secs(4.5) && t.lastDeath > 0) story.push('quick');
    if (d.by === NOBODY) story.push(world.causes.chain(d.cause)[0]?.kind === 'event' ? 'act' : 'betrayedByPhysics');
    const by: Record<string, Tag> = {
      bouncer: 'door', fridge: 'fridge', taxi: 'taxi', van: 'van', statue: 'statue', sign: 'sign', can: 'can', tire: 'tire', raccoon: 'raccoon', peel: 'peel', hydrant: 'hydrant', fire: 'fire', edge: 'edge',
      boot: 'neighbour', pot: 'neighbour', toaster: 'neighbour', piano: 'piano', crate: 'crate', lid: 'lid', cart: 'cart', pit: 'pit', flytrap: 'flytrap', chandelier: 'chandelier', ghost: 'ghost', rock: 'rock', barrel: 'barrel', boulder: 'boulder', discoball: 'discoball', tumbleweed: 'tumbleweed', dice: 'dice', rotor: 'spinner', jib: 'spinner', signpost: 'spinner', mill: 'spinner', arm: 'spinner', radar: 'spinner', flipper: 'spinner', brush: 'spinner', teeth: 'shredder', press: 'press', dog: 'dog', magnet: 'magnet', armor: 'armor', gas: 'gas', shelf: 'shelf', door: 'slammed', floor: 'pit', hole: 'hole', flop: 'flop', soda: 'soda', mic: 'mic', disco: 'dance', balloons: 'floated', plunger: 'plunger', umbrella: 'umbrella', basket: 'trolley', trolley: 'trolley', loo: 'loo', claw: 'claw', ball: 'ball', bass: 'bass', weir: 'weir', barge: 'barge', pool: 'pool', cannonball: 'splash', egg: 'egg', laser: 'laser', pigeon: 'pigeon', slipper: 'slipper', parcel: 'crate',
      swivel: 'chair', chair: 'chair', label: 'label', goose: 'goose', honker: 'goose', maul: 'maul', lance: 'lance', comet: 'comet', sniper: 'sniper', gunship: 'gunship', zerohour: 'zerohour', bow: 'bow', magnum: 'magnum', graviton: 'graviton', aurum: 'aurum', piston: 'piston', hive: 'hive', jet: 'jet', pavement: 'pavement', wall: 'wall', duck: 'duck', pan: 'pan', bat: 'bat', wing: 'wing', sparks: 'shock', 'live puddle': 'shock',
    };
    // Bitten by something that has no business biting.
    const awake = world.causes.get(d.cause)?.kind === 'bite' && d.what !== 'raccoon' && d.what !== 'goose' && d.what !== 'hive';
    const thing: Tag = awake ? 'alive' : (by[d.what] ?? 'thing');
    // The object and the story take turns, so the feed is not all one joke.
    tags.push(...(this.flair() < 0.55 ? [thing, ...story] : [...story, thing]));

    const anim = pickDeath({ kind: d.kind, what: d.what, self, speed: d.speed, chain, airborne: height(f.body) > 0.4 }, this.flair, this.chaos.rareDeaths);
    const c = (n: number) => Math.round(n * 100);
    // The edge did not do that by itself.
    const sent = d.what === 'edge' || d.what === 'pit' ? world.causes.chain(d.cause).slice(0, -1).findLast((q) => q.kind !== 'event')?.what : undefined;
    world.emit({
      k: 'kill', p: f.slot, by: d.by, what: d.what, ...(sent ? { via: sent } : {}), n: chain, anim: anim.id, seed: Math.floor(this.flair() * 1e6), x: c(f.body.x), y: c(f.body.y), z: c(f.body.z),
      a: c(Math.atan2(f.body.vy, f.body.vx)), f: c(d.speed), line: announcer.comment(tags, { killer: !!killer }),
    });
    if (killer) {
      t.lastKiller = d.by;
    }
    t.lastDeath = world.tick;
    t.dignity = Math.min(t.dignity, cert.dignity);
    this.films.died(this.tickCount, d.by, cert, d.what);
    if (this.deaths.length < LIMITS.deathRecords) this.deaths.push(cert);
  }

  /** Somebody is on their way somewhere, and it was not their idea. Not every time: it is a crowded street. */
  private remark(slot: number, by: number, what: 'towed' | 'walked' | 'biscuit'): void {
    if (this.world.tick - this.headlineAt < secs(6)) return;
    this.headlineAt = this.world.tick;
    const line = this.announcer.comment([what], { killer: false });
    this.world.emit({ k: 'say', line, v: slot, o: by });
  }

  /* ---------- reporting ---------- */

  snapshot(full: boolean): RoundSnapshot {
    const snap = this.world.snapshot(full, (slot) => this.tally.get(slot)?.score ?? 0);
    if (full || this.lootDirty) {
      snap.l = this.loot.map((l): LootRow => (l.z > 0.05 ? [l.id, Math.round(l.x * 100), Math.round(l.y * 100), l.v, Math.round(l.z * 100)] : [l.id, Math.round(l.x * 100), Math.round(l.y * 100), l.v]));
      if (!full) this.lootDirty = false;
    }
    const pads = this.world.supply.rows(full);
    if (pads) snap.pd = pads;
    const food = this.larder.rows(full);
    if (food) snap.f = food;
    if (this.prize) snap.w = this.prize.row();
    return snap;
  }

  /** Three awards and their points, handed out once, the first time anybody asks after the clock has stopped. */
  highlights(): Highlight[] {
    if (!this.over) return [];
    if (!this.reel) {
      const sums = [...this.tally].map(([slot, t]) => {
        const { dealt, kills, deaths } = this.world.fighters.get(slot)!.stats;
        return { slot, score: t.score, dealt, kills, deaths };
      });
      this.reel = this.films.pick(sums, this.tickCount);
      for (const h of this.reel) this.tally.get(h.slot)!.score += h.bonus;
    }
    return this.reel;
  }

  scores(): SlotScore[] {
    const extra = new Map<number, number>();
    for (const h of this.highlights()) extra.set(h.slot, (extra.get(h.slot) ?? 0) + h.bonus);
    return [...this.tally]
      .map(([slot, t]) => {
        const s = this.world.fighters.get(slot)!.stats;
        return {
          slot, score: t.score, bumps: s.bumps, bumped: s.bumped, taxis: s.taxis,
          kills: s.kills, deaths: s.deaths, damage: Math.round(s.dealt), property: s.property,
          ...(extra.has(slot) ? { bonus: extra.get(slot)! } : {}),
        };
      })
      .sort((a, b) => b.score - a.score || a.slot - b.slot);
  }

  sheets(): Sheet[] {
    this.highlights();
    const top = Math.max(0, ...[...this.tally.values()].map((t) => t.score));
    return [...this.tally].map(([slot, t]) => ({
      ...this.world.fighters.get(slot)!.stats, slot, score: t.score, won: top > 0 && t.score === top, slicesLost: t.lost, slicesStolen: t.stolen, captures: t.captures,
      bestLead: t.bestLead, worstGap: t.worstGap, struck: t.struck, dignity: t.dignity,
    }));
  }
  awards(): SlotAward[] {
    return chooseAwards(this.sheets(), this.humor, this.announcer);
  }
  certificates(): Certificate[] {
    return mostNotable(this.deaths);
  }
}
