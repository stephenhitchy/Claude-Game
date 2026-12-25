import { TICK_DT, TICK_HZ } from '../constants.ts';
import { ARENA, isFree } from './arena.ts';
import { BODY_RADIUS, makeBody, NO_INPUT, resolveStatics, stepBody, type Body, type Input } from './movement.ts';
import { makeRng, type Rng } from './rng.ts';
import {
  FLAG_AWAY,
  FLAG_SAFE,
  type LootRow,
  type PlayerRow,
  type Round,
  type RoundEvent,
  type RoundSnapshot,
  type SlotAward,
  type SlotScore,
  type TaxiRow,
} from './round.ts';

/**
 * Fowl Play, Classic rules: there is loot in the street. Hold the most when the
 * clock runs out. Dash into someone to make them drop one. Mind the taxi.
 */
export const LAST_CALL_SECONDS = 10;
export const GRAB_RADIUS = 0.75;
const PIE_VALUE = 3;
const FIRST_PIE_AT = 14;
const PIE_EVERY = 18;
const KNOCKBACK = 10;
const BUMP_STUN = 0.35;
const TAXI_STUN = 0.65;
const SAFE_TIME = 1.3;
export const TAXI = { halfLength: 1.25, halfWidth: 0.7, speed: 13, warn: 1.5, margin: 7 } as const;

interface Owl {
  slot: number;
  body: Body;
  score: number;
  safe: number;
  away: boolean;
  bumps: number;
  bumped: number;
  taxis: number;
  /** Largest lead this owl has held over everyone else. */
  bestLead: number;
}
interface Loot {
  id: number;
  x: number;
  y: number;
  v: number;
  /** Seconds before it can be picked up, so a dropped slice can scatter. */
  wait: number;
}
interface Taxi {
  phase: 1 | 2;
  lane: number;
  dir: 1 | -1;
  x: number;
  t: number;
}

const c100 = (n: number) => Math.round(n * 100);
const ms = (n: number) => Math.round(n * 1000);

export class LastSlice implements Round {
  tickCount = 0;
  private readonly totalTicks: number;
  private readonly rng: Rng;
  private readonly owls = new Map<number, Owl>();
  private loot: Loot[] = [];
  private nextLootId = 1;
  private lootDirty = true;
  private spawnIn = 0;
  private pieIn = FIRST_PIE_AT;
  private taxi: Taxi | null = null;
  private taxiIn = 7;
  private lastCall = false;
  private events: RoundEvent[] = [];

  /** Where slices may appear. The title screen narrows this to what it shows. */
  private readonly area: { x: number; y: number; w: number; d: number };

  constructor(opts: { seconds: number; slots: number[]; seed: number; area?: { x: number; y: number; w: number; d: number } }) {
    this.area = opts.area ?? { x: 0.8, y: 0.8, w: ARENA.w - 1.6, d: ARENA.d - 1.6 };
    this.totalTicks = Math.round(opts.seconds * TICK_HZ);
    this.rng = makeRng(opts.seed);
    for (const s of opts.slots) this.addPlayer(s);
    for (let i = 0; i < 6; i++) this.spawnLoot(1);
  }

  get over(): boolean {
    return this.tickCount >= this.totalTicks;
  }

  addPlayer(slot: number): void {
    const existing = this.owls.get(slot);
    if (existing) {
      existing.away = false;
      return;
    }
    const [x, y] = ARENA.spawns[slot % ARENA.spawns.length]!;
    const a = Math.atan2(ARENA.d / 2 - y, ARENA.w / 2 - x);
    this.owls.set(slot, {
      slot,
      body: makeBody(x, y, a),
      score: 0,
      safe: SAFE_TIME,
      away: false,
      bumps: 0,
      bumped: 0,
      taxis: 0,
      bestLead: 0,
    });
  }

  removePlayer(slot: number): void {
    const o = this.owls.get(slot);
    if (!o) return;
    this.drop(o, o.score);
    this.owls.delete(slot);
  }

  setAway(slot: number, away: boolean): void {
    const o = this.owls.get(slot);
    if (!o) return;
    o.away = away;
    if (!away) o.safe = Math.max(o.safe, SAFE_TIME);
  }

  tick(inputs: ReadonlyMap<number, Input>): void {
    if (this.over) return;
    this.tickCount++;
    const left = (this.totalTicks - this.tickCount) * TICK_DT;

    for (const o of this.owls.values()) {
      stepBody(o.body, o.away ? NO_INPUT : (inputs.get(o.slot) ?? NO_INPUT), TICK_DT);
      o.safe = Math.max(0, o.safe - TICK_DT);
    }
    this.collideOwls();
    this.tickTaxi();
    this.tickLoot(left);
    this.trackLeads();
  }

  private collideOwls(): void {
    const list = [...this.owls.values()].filter((o) => !o.away);
    const reach = BODY_RADIUS * 2;
    const hits: Array<[Owl, Owl, number, number]> = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        let dx = b.body.x - a.body.x;
        let dy = b.body.y - a.body.y;
        let d = Math.hypot(dx, dy);
        if (d >= reach) continue;
        if (d < 1e-6) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const nx = dx / d;
        const ny = dy / d;
        const push = (reach - Math.min(d, reach)) / 2;
        a.body.x -= nx * push;
        a.body.y -= ny * push;
        b.body.x += nx * push;
        b.body.y += ny * push;
        resolveStatics(a.body);
        resolveStatics(b.body);
        if (a.body.dash > 0 && b.safe <= 0) hits.push([a, b, nx, ny]);
        if (b.body.dash > 0 && a.safe <= 0) hits.push([b, a, -nx, -ny]);
      }
    }
    for (const [by, hit, nx, ny] of hits) {
      if (hit.safe > 0) continue;
      const lost = this.knock(hit, nx, ny, BUMP_STUN, 1);
      by.bumps++;
      hit.bumped++;
      by.body.dash = 0;
      by.body.vx *= 0.25;
      by.body.vy *= 0.25;
      this.events.push({ k: 'bump', by: by.slot, p: hit.slot, lost });
    }
  }

  private knock(o: Owl, nx: number, ny: number, stun: number, drops: number): number {
    o.body.vx = nx * KNOCKBACK;
    o.body.vy = ny * KNOCKBACK;
    o.body.dash = 0;
    o.body.stun = stun;
    o.safe = SAFE_TIME;
    return this.drop(o, drops);
  }

  /** Scatter up to n of an owl's slices on the ground nearby. */
  private drop(o: Owl, n: number): number {
    const lost = Math.min(n, o.score);
    o.score -= lost;
    for (let i = 0; i < lost; i++) {
      let x = o.body.x;
      let y = o.body.y;
      for (let tries = 0; tries < 8; tries++) {
        const a = this.rng() * Math.PI * 2;
        const r = 1 + this.rng() * 1.1;
        const px = o.body.x + Math.cos(a) * r;
        const py = o.body.y + Math.sin(a) * r;
        if (isFree(px, py, 0.35)) {
          x = px;
          y = py;
          break;
        }
      }
      this.loot.push({ id: this.nextLootId++, x, y, v: 1, wait: 0.45 });
    }
    if (lost > 0) this.lootDirty = true;
    return lost;
  }

  private tickTaxi(): void {
    if (!this.taxi) {
      this.taxiIn -= TICK_DT;
      if (this.taxiIn > 0) return;
      const lane = this.rng() < 0.5 ? 0 : 1;
      const dir = lane === 0 ? 1 : -1;
      this.taxi = { phase: 1, lane, dir, x: dir === 1 ? -TAXI.margin : ARENA.w + TAXI.margin, t: TAXI.warn };
      this.events.push({ k: 'horn', lane, dir });
      return;
    }
    const t = this.taxi;
    if (t.phase === 1) {
      t.t -= TICK_DT;
      if (t.t <= 0) t.phase = 2;
      return;
    }
    t.x += t.dir * TAXI.speed * TICK_DT;
    const y = ARENA.lanes[t.lane]!;
    for (const o of this.owls.values()) {
      if (o.away || o.safe > 0) continue;
      const cx = Math.max(t.x - TAXI.halfLength, Math.min(o.body.x, t.x + TAXI.halfLength));
      const cy = Math.max(y - TAXI.halfWidth, Math.min(o.body.y, y + TAXI.halfWidth));
      if (Math.hypot(o.body.x - cx, o.body.y - cy) >= BODY_RADIUS) continue;
      // Throw them clear of the lane, toward whichever side they were on.
      const side = o.body.y >= y ? 1 : -1;
      const lost = this.knock(o, t.dir * 0.55, side * 1.05, TAXI_STUN, 3);
      o.taxis++;
      this.events.push({ k: 'taxi', p: o.slot, lost });
    }
    if (t.dir === 1 ? t.x > ARENA.w + TAXI.margin : t.x < -TAXI.margin) {
      this.taxi = null;
      this.taxiIn = 5 + this.rng() * 5;
    }
  }

  private tickLoot(left: number): void {
    if (!this.lastCall && left <= LAST_CALL_SECONDS) {
      this.lastCall = true;
      this.events.push({ k: 'lastcall' });
      this.spawnPie();
    }
    this.pieIn -= TICK_DT;
    if (this.pieIn <= 0 && !this.lastCall) {
      this.pieIn = PIE_EVERY;
      this.spawnPie();
    }
    this.spawnIn -= TICK_DT;
    const cap = Math.min(20, 5 + this.owls.size * 2);
    if (this.spawnIn <= 0) {
      this.spawnIn = this.lastCall ? 0.4 : 0.85;
      if (this.loot.length < cap) this.spawnLoot(1);
    }

    for (const l of this.loot) l.wait = Math.max(0, l.wait - TICK_DT);
    // Start from a different owl each tick so no slot wins every tie.
    const list = [...this.owls.values()];
    for (let i = 0; i < list.length; i++) {
      const o = list[(i + this.tickCount) % list.length]!;
      if (o.away || o.body.stun > 0) continue;
      for (let j = this.loot.length - 1; j >= 0; j--) {
        const l = this.loot[j]!;
        if (l.wait > 0 || Math.hypot(l.x - o.body.x, l.y - o.body.y) > GRAB_RADIUS) continue;
        o.score += l.v;
        this.loot.splice(j, 1);
        this.lootDirty = true;
        this.events.push({ k: 'grab', p: o.slot, id: l.id, v: l.v });
      }
    }
  }

  private spawnPie(): void {
    this.spawnLoot(PIE_VALUE);
    this.events.push({ k: 'pie' });
  }

  private spawnLoot(v: number): void {
    let best: [number, number] | null = null;
    let bestScore = -1;
    // Try a few spots and keep the one farthest from every owl.
    for (let i = 0; i < 24; i++) {
      const x = this.area.x + this.rng() * this.area.w;
      const y = this.area.y + this.rng() * this.area.d;
      if (!isFree(x, y, 0.45)) continue;
      let near = 4;
      for (const o of this.owls.values()) near = Math.min(near, Math.hypot(o.body.x - x, o.body.y - y));
      for (const l of this.loot) near = Math.min(near, Math.hypot(l.x - x, l.y - y) * 1.5);
      if (near > bestScore) {
        bestScore = near;
        best = [x, y];
      }
      if (near >= 4) break;
    }
    if (!best) return;
    this.loot.push({ id: this.nextLootId++, x: best[0], y: best[1], v, wait: 0 });
    this.lootDirty = true;
  }

  private trackLeads(): void {
    if (this.owls.size < 2) return;
    let first: Owl | null = null;
    let second = -1;
    for (const o of this.owls.values()) {
      if (!first || o.score > first.score) {
        second = first ? first.score : second;
        first = o;
      } else second = Math.max(second, o.score);
    }
    if (first) first.bestLead = Math.max(first.bestLead, first.score - second);
  }

  snapshot(full: boolean): RoundSnapshot {
    const p: PlayerRow[] = [];
    for (const o of this.owls.values()) {
      const b = o.body;
      p.push([
        o.slot,
        c100(b.x),
        c100(b.y),
        c100(b.vx),
        c100(b.vy),
        c100(b.a),
        ms(b.dash),
        ms(b.cool),
        ms(b.stun),
        o.score,
        (o.safe > 0 ? FLAG_SAFE : 0) | (o.away ? FLAG_AWAY : 0),
      ]);
    }
    const snap: RoundSnapshot = { p };
    if (full || this.lootDirty) {
      snap.l = this.loot.map((l): LootRow => [l.id, c100(l.x), c100(l.y), l.v]);
      if (!full) this.lootDirty = false;
    }
    if (this.taxi) snap.c = [this.taxi.phase, this.taxi.lane, this.taxi.dir, c100(this.taxi.x)] satisfies TaxiRow;
    if (!full && this.events.length) {
      snap.e = this.events;
      this.events = [];
    }
    return snap;
  }

  scores(): SlotScore[] {
    return [...this.owls.values()]
      .map(({ slot, score, bumps, bumped, taxis }) => ({ slot, score, bumps, bumped, taxis }))
      .sort((a, b) => b.score - a.score || a.slot - b.slot);
  }

  awards(): SlotAward[] {
    const list = [...this.owls.values()];
    if (list.length < 2) return [];
    const top = Math.max(...list.map((o) => o.score));
    const out: SlotAward[] = [];
    const most = (key: 'bumps' | 'bumped' | 'taxis', min: number) => {
      const best = Math.max(...list.map((o) => o[key]));
      const who = list.filter((o) => o[key] === best);
      return best >= min && who.length === 1 ? who[0]! : null;
    };
    const choke = list.filter((o) => o.score < top && o.bestLead >= 3).sort((a, b) => b.bestLead - a.bestLead)[0];
    if (choke) {
      out.push({ slot: choke.slot, title: 'Generational Choke', line: `Was up by ${choke.bestLead}. Was.` });
    }
    const menace = most('bumps', 2);
    if (menace) {
      out.push({ slot: menace.slot, title: 'Certified Menace', line: `${menace.bumps} bumps, zero apologies.` });
    }
    const roof = most('taxis', 1);
    if (roof) {
      out.push({
        slot: roof.slot,
        title: 'Hood Ornament',
        line: roof.taxis === 1 ? 'Hailed a taxi with their face.' : `Hailed ${roof.taxis} taxis with their face.`,
      });
    }
    const victim = most('bumped', 2);
    if (victim) {
      out.push({ slot: victim.slot, title: 'Professional Victim', line: `Got bumped ${victim.bumped} times.` });
    }
    const empty = list.find((o) => o.score === 0);
    if (empty && top > 0) {
      out.push({ slot: empty.slot, title: 'Participation Trophy', line: 'Ended the night with no pizza at all.' });
    }
    // One award each: three people get a laugh instead of one person getting three.
    return out.filter((a, i) => out.findIndex((b) => b.slot === a.slot) === i).slice(0, 3);
  }
}
