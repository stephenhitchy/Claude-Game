import { TICK_DT } from '../../constants.ts';
import type { Ride, Solid } from '../arena.ts';
import { outside, OWL_HEIGHT, topOf } from '../ground.ts';
import { aloft, blowing, charging, height } from '../movement.ts';
import type { ThingRow } from '../round.ts';
import { NOBODY } from './causes.ts';
import { Scrap, type Scrapyard } from './scrap.ts';
import { footprint, type Gives, kindCode, type Placed } from './things.ts';
import type { ChaosWorld, Fighter, Thing } from './world.ts';

const { sin, cos, hypot, max, min, atan2, abs } = Math;
const DT = TICK_DT;
const PI2 = Math.PI * 2;
const c100 = (n: number) => Math.round(n * 100);

/**
 * What a building does to the people in it. Doors, trapdoors, walls that turn
 * out not to be, ways through that are on no plan, and the levers that set
 * things off from the other side of the room. A map says what it has; nothing
 * here knows which map it is in. As ever, whoever started it owns it.
 */
export interface Building extends Scrapyard {
  /** In here, out there. `v` is how fast you are going when you get there. */
  passages?: readonly Passage[];
  /** Rolls when its name is pulled, along these points, and goes wherever the last one is. */
  boulder?: { name: string; what?: string; way: ReadonlyArray<readonly [x: number, y: number, z: number]>; pace: number };
  /** Goes off when its name is pulled. */
  charges?: ReadonlyArray<{ name: string; x: number; y: number; z: number; r: number; power: number }>;
  /** Where it seeps out, and seconds between breaths. It is drawn to a light, and it should not be. */
  gas?: { from: ReadonlyArray<readonly [x: number, y: number, z?: number]>; every: number; lasts: number; r: number };
  /** Every so often, all the lights. The clock decides, so nobody has to be told. */
  midnight?: { every: number; lasts: number; from: number };
  /** Everybody near it dances, whoever pulled it included. */
  recital?: { name: string; x: number; y: number; z: number; r: number };
  /** Pulls a name every so often, all by itself. */
  clock?: ReadonlyArray<{ name: string; every: number; from: number }>;
  /** A clock on a wall, telling everybody how long there is until midnight. */
  dial?: { x: number; y: number; z: number; r: number };
  /** Long things that go round, and do not look where they are going. */
  spinners?: readonly Spinner[];
  /** Round, lit, and very pleased to see you. */
  bumpers?: ReadonlyArray<{ x: number; y: number; z: number; r: number }>;
  /** Vines, wires. */
  rides?: readonly Ride[];
}
/** Where it is comes from the clock, so everybody sees the same one and nobody has to be told. */
export interface Spinner {
  x: number;
  y: number;
  /** The height of the bottom of the arm. You can jump it, or crawl under it. */
  z: number;
  r: number;
  arms: number;
  /** Radians a second, and how much more than that now and then. */
  pace: number;
  boost?: number;
  every?: number;
  lasts?: number;
  from?: number;
  look: 'rotor' | 'jib' | 'signpost' | 'mill' | 'arm' | 'radar' | 'flipper' | 'brush' | 'teeth';
}
export const SPINNER = { thick: 0.35, tall: 0.45, slow: 2.2 } as const;
/** Which way the first arm points at this tick, and how fast it is going. */
export function spun(s: Spinner, tick: number): { a: number; v: number } {
  const t = tick * TICK_DT + (s.from ?? 0);
  const { boost = 0, every = 0, lasts = 0 } = s;
  if (!boost || !every) return { a: s.pace * t, v: s.pace };
  const [n, k] = [Math.floor(t / every), t % every];
  // Up to speed and back down again, not all at once.
  const w = PI2 / lasts;
  const extra = (u: number) => (boost * (u - sin(w * u) / w)) / 2;
  return { a: s.pace * t + n * extra(lasts) + extra(min(lasts, k)), v: s.pace + (k < lasts ? (boost * (1 - cos(w * k))) / 2 : 0) };
}
export interface Passage {
  at: readonly [x: number, y: number, z: number];
  r: number;
  to: readonly [x: number, y: number, z: number];
  v: readonly [x: number, y: number, z: number];
  look: 'portrait' | 'hollow' | 'chute' | 'fire' | 'mirror' | 'hatch' | 'loo' | 'engine' | 'cannon' | 'tomb' | 'magic' | 'phone' | 'ejector';
  /** Only while this gate is open: its place in the layout. */
  behind?: string;
}
export const BOULDER_ID = 293;

/** A door opens at this distance, and shuts this long after the last of you. */
const DOOR = { near: 1.05, keep: 1.25, rest: 0.45, slam: 6.6, dmg: 12 } as const;
const ARMOR = { reach: 2.1, arc: 1.25, raise: 0.5, rest: 3.8, dmg: 34 } as const;
const ROLL = { rumble: 0.75, r: 0.95, dmg: 46, rest: 11, gain: 9 } as const;
const GAS = { drift: 0.55, taste: 1.1 } as const;

/** What a gate says it is, to anybody listening. */
const VOICES: Partial<Record<NonNullable<Placed['look']>, string>> = { door: 'door', shelf: 'shelf', scrap: 'shelf', rotten: 'floor', crack: 'crack', glass: 'glass', stud: 'plaster', lock: 'works', target: 'target', vault: 'vault' };
export const voice = (p: Placed): string => (p.gives?.slow ? 'stack' : p.gives?.rises || p.gives?.lasts === Infinity ? 'moving' : p.opens ? 'works' : VOICES[p.look ?? 'door'] ?? 'crack');

interface Gate {
  id: number;
  p: Placed;
  g: Gives;
  s: Solid;
  mood: 'shut' | 'going' | 'gone';
  t: number;
  hp: number;
  cause: number;
  /** Seconds until it lands, for something that takes a while about it. */
  down: number;
}
interface Suit {
  id: number;
  x: number;
  y: number;
  z: number;
  a: number;
  mood: 'still' | 'raise' | 'rest';
  t: number;
  cause: number;
}

export class Works {
  private readonly gates: Gate[] = [];
  private readonly plates: Array<{ id: number; name: string; s: Solid; rest: number }> = [];
  private readonly suits: Suit[] = [];
  private readonly passed = new Map<number, number>();
  private readonly thingPassed = new Map<number, number>();
  boulder: { mood: 'wait' | 'rumble' | 'roll' | 'rest'; t: number; leg: number; far: number; rolled: number; v: number; x: number; y: number; z: number; cause: number; hit: Set<number> } | null = null;
  private readonly gales: Array<{ id: number; p: Placed }> = [];
  /** Something that comes down, something that picks things up, and something on a chain. */
  readonly scrap: Scrap;
  private gasIn: number;
  private seen = '';
  private readonly idle: boolean;

  constructor(private readonly world: ChaosWorld) {
    const { layout, gigs } = world.map;
    layout.forEach((p, id) => {
      if (p.gives) this.gates.push({ id, p, g: p.gives, s: footprint(p), mood: p.gives.on === 'fallen' ? 'gone' : 'shut', t: p.gives.on === 'fallen' ? Infinity : 0, hp: p.gives.hp ?? 30, cause: NOBODY, down: 0 });
      if (p.pulls && p.size) this.plates.push({ id, name: p.pulls, s: footprint(p), rest: 0 });
      if (p.gust && p.gust.every > 0 && (p.gust.x || p.gust.y)) this.gales.push({ id, p });
      if (p.kind === 'armor') this.suits.push({ id, x: p.x, y: p.y, z: p.z ?? 0, a: p.turn ?? 0, mood: 'still', t: 0, cause: NOBODY });
    });
    const way = gigs?.boulder?.way;
    if (way) this.boulder = { mood: 'wait', t: 0, leg: 0, far: 0, rolled: 0, v: 0, x: way[0]![0], y: way[0]![1], z: way[0]![2], cause: NOBODY, hit: new Set() };
    this.gasIn = (gigs?.gas?.every ?? 0) * 0.55;
    this.scrap = new Scrap(world);
    this.idle = !this.scrap.any && !this.gates.length && !this.plates.length && !this.suits.length && !way && !gigs?.passages && !gigs?.gas && !gigs?.midnight && !gigs?.spinners && !gigs?.bumpers && !this.gales.length;
  }

  step(): void {
    if (this.idle) return;
    for (const g of this.gates) this.stepGate(g);
    this.stepPlates();
    for (const s of this.suits) this.stepSuit(s);
    this.stepBoulder();
    this.stepPassages();
    this.stepGas();
    this.scrap.step();
    for (const c of this.world.map.gigs?.clock ?? []) if ((this.world.tick + Math.round(c.from / DT)) % Math.round(c.every / DT) === 0) this.pull(c.name, NOBODY);
    for (const s of this.world.map.gigs?.spinners ?? []) this.sweep(s);
    if (this.world.map.gigs?.bumpers) this.bump(this.world.map.gigs.bumpers);
    for (const { id, p } of this.gales) if (blowing(p.gust!, this.world.tick) && !blowing(p.gust!, this.world.tick - 1)) this.say('gale', p.look === 'flags' ? 0 : 1, { x: p.x - Math.sign(p.gust!.x ?? 0) * p.size!.w * 0.45, y: p.y - Math.sign(p.gust!.y ?? 0) * p.size!.d * 0.45, z: p.z ?? 0 }, { n: id });
    const m = this.world.map.gigs?.midnight;
    if (m && blowing(m, this.world.tick) && !blowing(m, this.world.tick - 1)) this.say('midnight', 0, { x: this.world.map.w / 2, y: this.world.map.d / 2, z: 2 });
  }
  /** The lights are out. Some of the residents prefer it. */
  get dark(): boolean {
    const m = this.world.map.gigs?.midnight;
    return !!m && blowing(m, this.world.tick);
  }
  private say(id: string, s: number, at: { x: number; y: number; z?: number }, more: { n?: number; p?: number } = {}): void {
    this.world.emit({ k: 'gig', id, s, x: c100(at.x), y: c100(at.y), z: c100(at.z ?? 0), ...more });
  }
  private on(s: Solid, f: Fighter): boolean {
    const b = f.body;
    return !aloft(b) && outside(s, b.x, b.y) === 0 && abs(topOf(s, b.x, b.y) - b.z) < 0.06;
  }
  /** Level with it: neither over it nor under it. */
  private beside(s: Solid, b: { x: number; y: number; z: number }, r: number): boolean {
    return outside(s, b.x, b.y) < r && b.z < topOf(s, b.x, b.y) - 0.1 && b.z + OWL_HEIGHT > (s.z ?? 0) + 0.05;
  }

  /** Is anything of this name open at the moment? */
  gone(name: string): boolean {
    return this.gates.some((g) => g.g.name === name && g.mood === 'gone');
  }
  /** What somebody did to the floor they are standing on, while it is still doing it: a belt turned round, a turntable sped up. */
  turned(f: Fighter): number {
    for (const g of this.gates) if (g.mood === 'gone' && g.p.opens && this.on(g.s, f)) return g.cause;
    return NOBODY;
  }

  /* ---------- things that are not always there ---------- */

  private stepGate(g: Gate): void {
    const { world } = this;
    g.t -= DT;
    if (g.mood === 'shut') {
      if (g.g.on === 'near') {
        const f = world.living().find((o) => this.beside(g.s, o.body, DOOR.near));
        if (f) this.open(g, world.note('press', 'door', f.slot, f.thrown), f);
      } else if (g.g.on === 'stood') {
        const f = world.living().find((o) => this.on(g.s, o));
        if (f) this.warn(g, world.note('break', 'floor', NOBODY, f.thrown));
      } else if (g.p.look === 'stud') {
        // Straight through it, if you mean it.
        const f = world.living().find((o) => charging(o.body) && this.beside(g.s, o.body, 0.5));
        if (f) this.open(g, world.note('dash', 'wall', f.slot, f.thrown), f);
      }
      return;
    }
    if (g.mood === 'going') {
      if (g.t <= 0) this.open(g, g.cause);
      return;
    }
    if (g.down > 0 && (g.down -= DT) <= 0) this.fall(g, g.cause);
    if (g.g.on === 'near' && world.living().some((o) => this.beside(g.s, o.body, DOOR.keep))) g.t = max(g.t, DOOR.rest);
    if (g.t > 0) return;
    // Up through the floor, and everybody on it goes up with it.
    if (g.g.rises) {
      const top = topOf(g.s, g.p.x, g.p.y);
      for (const o of world.living()) if (this.inside(g.s, o.body, 0.3)) Object.assign(o.body, { z: top + 0.05, vz: 6, hop: true });
      for (const o of world.things.values()) if (!o.fixed && o.held < 0 && this.inside(g.s, o, 0.2)) Object.assign(o, { z: top + 0.05, vz: 4, dirty: true });
    } else if (world.living().some((o) => this.inside(g.s, o.body, 0.45)) || [...world.things.values()].some((t) => !t.fixed && t.held < 0 && this.inside(g.s, t, 0.3))) return void (g.t = 0.3);
    const t = world.things.get(g.id);
    if (!t) return;
    Object.assign(g, { mood: 'shut', hp: g.g.hp ?? 30, cause: NOBODY });
    t.broken = false;
    t.dirty = true;
    world.rebuildSolids();
    if (g.g.on === 'fallen') world.shifted = true;
    this.say(voice(g.p), 2, g.p, { n: g.id });
  }
  private inside(s: Solid, b: { x: number; y: number; z: number }, r: number): boolean {
    return outside(s, b.x, b.y) < r && b.z < topOf(s, b.x, b.y) - 0.02 && b.z + OWL_HEIGHT > (s.z ?? 0);
  }
  private warn(g: Gate, cause: number): void {
    if (g.mood !== 'shut') return;
    g.cause = cause;
    if (!g.g.after) return this.open(g, cause);
    Object.assign(g, { mood: 'going', t: g.g.after });
    this.say(voice(g.p), 0, g.p, { n: g.id });
  }
  private open(g: Gate, cause: number, by?: Fighter): void {
    const { world } = this;
    const t = world.things.get(g.id);
    if (!t) return;
    const top = topOf(g.s, g.p.x, g.p.y);
    Object.assign(g, { mood: 'gone', t: g.g.lasts, cause });
    t.broken = true;
    t.dirty = true;
    world.rebuildSolids();
    this.say(voice(g.p), 1, g.p, { n: g.id, ...(by ? { p: by.slot } : {}) });
    if (!g.p.opens) for (const f of world.living()) {
      const b = f.body;
      // It was a floor, and somebody was using it.
      if (outside(g.s, b.x, b.y) < 0.15 && abs(b.z - top) < 0.12 && f !== by) {
        f.thrown = cause;
        f.decision = 'standing on something that had plans';
        b.hop = false;
        b.stun = max(b.stun, 0.2);
      }
    }
    // Whatever was waiting for this to go. Something that takes its time about falling says so when it lands.
    if (g.g.lasts === Infinity && !g.g.slow) for (const o of this.gates) if (o.g.on === 'fallen' && o.g.name === g.g.name) o.t = Math.min(o.t, 0.5);
    if (by) this.slam(g, by, cause);
    if (g.g.slow) g.down = g.g.slow;
    else if (g.g.topples) this.fall(g, cause);
  }
  /** Anybody who comes through a door at a run hits whoever was about to use it. */
  private slam(g: Gate, by: Fighter, cause: number): void {
    const v = hypot(by.body.vx, by.body.vy);
    if (v < DOOR.slam) return;
    for (const f of this.world.living()) {
      const [dx, dy] = [f.body.x - by.body.x, f.body.y - by.body.y];
      if (f === by || !this.beside(g.s, f.body, 1.2) || dx * by.body.vx + dy * by.body.vy < 0) continue;
      if (this.world.hurt(f, { amount: DOOR.dmg, kind: 'object', cause: this.world.note('hit', 'door', by.slot, cause, 'owl', f.slot), dx: by.body.vx / v, dy: by.body.vy / v, knock: 9, lift: 6, stun: 0.35, key: 'door' })) this.say('slam', 0, f.body, { p: f.slot });
    }
  }
  /** Down it comes, and whatever it lands on may have one just like it. */
  private fall(g: Gate, cause: number): void {
    const { world } = this;
    const [tx, ty] = g.g.topples!;
    const { w, d } = g.p.size!;
    const [x0, x1] = [g.p.x - w / 2 + min(0, tx), g.p.x + w / 2 + max(0, tx)];
    const [y0, y1] = [g.p.y - d / 2 + min(0, ty), g.p.y + d / 2 + max(0, ty)];
    const z = g.p.z ?? 0;
    for (const f of world.living()) {
      const b = f.body;
      if (b.x < x0 - 0.2 || b.x > x1 + 0.2 || b.y < y0 - 0.2 || b.y > y1 + 0.2 || b.z > z + g.p.size!.h || b.z < z - 0.5) continue;
      world.hurt(f, { amount: g.g.hurts ?? 58, kind: 'crush', cause: world.note('hit', 'shelf', NOBODY, cause, 'owl', f.slot), dx: tx || 0.01, dy: ty, knock: 5, lift: 7, stun: 0.7, key: 'shelf' });
    }
    for (const t of [...world.things.values()]) if (!t.spec.slab && t.held < 0 && t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1 && abs(t.z - z) < 1) world.punish(t, 30, cause);
    for (const o of this.gates) if (o !== g && o.g.topples && o.mood === 'shut' && o.p.x > x0 - o.p.size!.w / 2 && o.p.x < x1 + o.p.size!.w / 2 && o.p.y > y0 - o.p.size!.d / 2 && o.p.y < y1 + o.p.size!.d / 2 && abs((o.p.z ?? 0) - z) < 1) {
      Object.assign(o, { mood: 'going', t: 0.22, cause });
      this.say(voice(o.p), 0, o.p, { n: o.id });
    }
    this.say(g.g.slow ? 'landslide' : 'topple', 0, { x: g.p.x + tx / 2, y: g.p.y + ty / 2, z }, { n: g.id });
    // It is somewhere else now, and it is staying there.
    for (const o of this.gates) if (o.g.on === 'fallen' && o.g.name === g.g.name) o.t = 0;
    world.block.noise(g.p.x, g.p.y, 3, cause);
  }

  /** Somebody hit part of the building. */
  struck(t: Thing, dmg: number, cause: number): void {
    const { world } = this;
    if (t.placed?.pulls || t.kind === 'lever') return this.lever(t, cause);
    const suit = t.kind === 'armor' && this.suits.find((s) => s.id === t.id);
    if (suit) return suit.mood === 'still' ? this.raise(suit, cause) : undefined;
    const g = this.gates.find((o) => o.id === t.id);
    if (!g || g.mood !== 'shut' || g.g.on !== 'hit') return;
    g.hp -= dmg;
    this.say(voice(g.p), 3, g.p, { n: g.id });
    if (g.hp > 0) return;
    this.warn(g, world.note('break', g.g.topples ? 'shelf' : 'wall', NOBODY, cause));
  }
  /** Bangs open things. */
  banged(x: number, y: number, z: number, r: number, power: number, cause: number): void {
    for (const g of this.gates) if (g.mood === 'shut' && g.g.on === 'hit' && outside(g.s, x, y) < r && abs((g.p.z ?? 0) + 0.6 - z) < 2.2) this.struck(this.world.things.get(g.id)!, power, cause);
    for (const zone of this.world.zones) if (zone.kind === 'gas' && zone.ttl > 0.2 && hypot(zone.x - x, zone.y - y) < zone.r + r) this.light(zone, cause);
  }

  /* ---------- what sets them off ---------- */

  private readonly rested = new Map<number, number>();
  private lever(t: Thing, cause: number): void {
    const { world } = this;
    const name = world.map.layout[t.id]?.pulls;
    if (!name || world.tick < (this.rested.get(t.id) ?? 0)) return;
    this.rested.set(t.id, world.tick + 45);
    this.say('lever', 0, t, { n: t.id });
    this.pull(name, cause);
    if (name === 'horn') {
      this.say('horn', 0, t);
      world.block.noise(t.x, t.y, 6, cause);
    }
  }
  private stepPlates(): void {
    const { world } = this;
    for (const p of this.plates) {
      if ((p.rest = max(0, p.rest - DT)) > 0) continue;
      const f = world.living().find((o) => this.on(p.s, o));
      if (!f) continue;
      p.rest = 3;
      this.say('plate', 0, f.body, { n: p.id, p: f.slot });
      this.pull(p.name, world.note('press', 'plate', f.slot, f.thrown));
    }
  }
  /** Everything that answers to this. */
  pull(name: string, cause: number): void {
    const { world } = this;
    const { boulder, charges, recital } = world.map.gigs ?? {};
    for (const g of this.gates) if (g.g.name === name) this.warn(g, cause);
    // Several walls at once is one piece of news.
    const all = this.gates.filter((g) => g.g.name === name && g.mood === 'going' && g.g.lasts === Infinity && !g.g.slow);
    if (all.length) this.say('house', 0, { x: all.reduce((n, g) => n + g.p.x, 0) / all.length, y: all.reduce((n, g) => n + g.p.y, 0) / all.length, z: 1.6 });
    if (boulder?.name === name && this.boulder?.mood === 'wait') {
      Object.assign(this.boulder, { mood: 'rumble', t: ROLL.rumble, cause: world.note('press', boulder.what ?? 'boulder', NOBODY, cause) });
      this.say('boulder', 0, this.boulder);
    }
    this.scrap.pull(name, cause);
    world.machines.cargo?.pull(name, cause);
    // It was always coming. Now it is coming now.
    if (name === 'taxi' && !world.map.shut) world.taxiIn = min(world.taxiIn, 0.4);
    for (const c of charges ?? []) if (c.name === name) world.addBlast(c.x, c.y, c.r, c.power, cause, 'barrel', c.z);
    if (recital?.name === name) {
      this.say('recital', 0, recital);
      world.tricks.party(recital.x, recital.y, recital.r, cause, recital.z);
    }
  }

  /* ---------- ways through ---------- */

  private stepPassages(): void {
    const { world } = this;
    const all = world.map.gigs?.passages;
    if (!all) return;
    const open = (p: Passage) => !p.behind || this.gates.some((g) => g.g.name === p.behind && g.mood === 'gone');
    for (const f of world.living()) {
      const b = f.body;
      if (world.tick < (this.passed.get(f.slot) ?? 0) || b.ride) continue;
      const p = all.find((q) => hypot(b.x - q.at[0], b.y - q.at[1]) < q.r && b.z > q.at[2] - 0.4 && b.z < q.at[2] + 1.4 && open(q));
      if (!p) continue;
      this.passed.set(f.slot, world.tick + 40);
      this.say('passage', 0, { x: p.at[0], y: p.at[1], z: p.at[2] }, { p: f.slot, n: all.indexOf(p) });
      const [x, y, z] = p.to;
      Object.assign(b, { x, y, z: z + 0.05, vx: p.v[0], vy: p.v[1], vz: p.v[2] || 2.5, dash: 0, floor: z, hop: b.stun <= 0 });
      f.trail = [];
      f.stood = z;
      f.decision = 'using a door that is not on the plans';
      this.say('passage', 1, { x, y, z }, { p: f.slot, n: all.indexOf(p) });
    }
    if (world.tick % 2) return;
    for (const t of world.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.spec.mass > 6 || hypot(t.vx, t.vy) < 1.5 || world.tick < (this.thingPassed.get(t.id) ?? 0)) continue;
      const p = all.find((q) => hypot(t.x - q.at[0], t.y - q.at[1]) < q.r && t.z > q.at[2] - 0.4 && t.z < q.at[2] + 1.6 && open(q));
      if (!p) continue;
      this.thingPassed.set(t.id, world.tick + 40);
      const v = max(9, hypot(t.vx, t.vy));
      const n = hypot(p.v[0], p.v[1]) || 1;
      Object.assign(t, { x: p.to[0], y: p.to[1], z: p.to[2] + 0.5, vx: (p.v[0] / n) * v, vy: (p.v[1] / n) * v, vz: 2.5, floor: p.to[2], dirty: true });
      this.say('passage', 1, { x: p.to[0], y: p.to[1], z: p.to[2] }, { n: all.indexOf(p) });
    }
  }

  /* ---------- empty suits ---------- */

  private raise(s: Suit, cause: number): void {
    Object.assign(s, { mood: 'raise', t: ARMOR.raise, cause: this.world.note('press', 'armor', NOBODY, cause) });
    this.say('armor', 0, s, { n: s.id });
  }
  private stepSuit(s: Suit): void {
    const { world } = this;
    s.t -= DT;
    const inReach = (o: { x: number; y: number; z: number }, r: number) => {
      const [dx, dy] = [o.x - s.x, o.y - s.y];
      return hypot(dx, dy) < r && abs(o.z - s.z) < 1.7 && abs(atan2(sin(atan2(dy, dx) - s.a), cos(atan2(dy, dx) - s.a))) < ARMOR.arc;
    };
    if (s.mood === 'rest') {
      if (s.t <= 0) s.mood = 'still';
      return;
    }
    if (s.mood === 'still') {
      const f = world.living().find((o) => o.safe <= 0 && inReach(o.body, ARMOR.reach - 0.35));
      if (f) this.raise(s, f.thrown);
      return;
    }
    if (s.t > 0) return;
    Object.assign(s, { mood: 'rest', t: ARMOR.rest });
    this.say('armor', 1, s, { n: s.id });
    for (const f of world.living()) {
      if (!inReach(f.body, ARMOR.reach)) continue;
      const a = s.a + 0.7;
      world.hurt(f, { amount: ARMOR.dmg, kind: 'crack', cause: world.note('hit', 'armor', NOBODY, s.cause, 'owl', f.slot), dx: cos(a), dy: sin(a), knock: 15, lift: 10, stun: 0.55, key: 'armor' });
    }
    for (const t of [...world.things.values()]) if (!t.fixed && !t.drive && t.held < 0 && inReach(t, ARMOR.reach)) {
      const v = 16 / Math.sqrt(max(1, t.spec.mass));
      Object.assign(t, { vx: cos(s.a + 0.7) * v, vy: sin(s.a + 0.7) * v, vz: 5, cause: s.cause, cool: 0.2, dirty: true });
    }
  }

  /* ---------- the boulder ---------- */

  private stepBoulder(): void {
    const { world, boulder: b } = this;
    const at = world.map.gigs?.boulder;
    if (!b || !at) return;
    b.t -= DT;
    const { way } = at;
    if (b.mood === 'wait') return;
    if (b.mood === 'rumble') {
      if (b.t > 0) return;
      Object.assign(b, { mood: 'roll', leg: 0, far: 0, v: 2 });
      b.hit.clear();
      return;
    }
    if (b.mood === 'rest') {
      if (b.t > 0) return;
      const [x, y, z] = way[0]!;
      Object.assign(b, { mood: 'wait', x, y, z, leg: 0, far: 0, cause: NOBODY });
      this.say('boulder', 3, b);
      return;
    }
    b.v = min(at.pace, b.v + ROLL.gain * DT);
    b.far += b.v * DT;
    b.rolled += b.v * DT;
    let [p, q] = [way[b.leg]!, way[b.leg + 1]!];
    let long = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    while (b.far >= long) {
      b.far -= long;
      b.leg++;
      if (b.leg + 1 >= way.length) {
        const [x, y, z] = way.at(-1)!;
        Object.assign(b, { mood: 'rest', t: ROLL.rest, x, y, z });
        this.say('boulder', 2, b);
        return;
      }
      [p, q] = [way[b.leg]!, way[b.leg + 1]!];
      long = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    }
    const k = b.far / long;
    Object.assign(b, { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, z: p[2] + (q[2] - p[2]) * k });
    const [ux, uy] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
    for (const f of world.living()) {
      if (b.hit.has(f.slot) || hypot(f.body.x - b.x, f.body.y - b.y) > ROLL.r + 0.4 || f.body.z > b.z + ROLL.r * 2 - 0.2 || f.body.z < b.z - 0.7) continue;
      b.hit.add(f.slot);
      const side = Math.sign((f.body.x - b.x) * -uy + (f.body.y - b.y) * ux) || 1;
      world.hurt(f, { amount: ROLL.dmg, kind: 'crush', cause: world.note('hit', at.what ?? 'boulder', NOBODY, b.cause, 'owl', f.slot), dx: ux * 1.4 - uy * side, dy: uy * 1.4 + ux * side, knock: 15, lift: 12, stun: 0.7, key: 'boulder' });
      this.say('boulder', 1, f.body, { p: f.slot });
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.cool > 0 || t.spec.slab || t.spec.machine || abs(t.z - b.z) > 1.5 || !world.near(t, b.x, b.y, ROLL.r)) continue;
      if (!t.fixed) Object.assign(t, { vx: ux * 14, vy: uy * 14, vz: 6, cause: b.cause, cool: 0.4, dirty: true });
      world.punish(t, 60, b.cause);
    }
    // Rock beats door.
    for (const g of this.gates) if (g.mood === 'shut' && outside(g.s, b.x, b.y) < ROLL.r && abs((g.p.z ?? 0) - b.z) < 1.4 && g.g.on !== 'stood') this.open(g, b.cause);
  }

  /* ---------- things that go round ---------- */

  private readonly swept = new Map<number, number>();
  private sweep(s: Spinner): void {
    const { world } = this;
    const { a, v } = spun(s, world.tick);
    if (abs(v) < SPINNER.slow) return;
    /** How far round the nearest arm is from this, in tiles, if it is near enough to matter. */
    const hits = (o: { x: number; y: number; z: number }, tall: number, r: number): number => {
      const [dx, dy] = [o.x - s.x, o.y - s.y];
      const d = hypot(dx, dy);
      if (d > s.r + r * 0.6 || d < 0.35 || o.z > s.z + SPINNER.tall || o.z + tall < s.z) return 0;
      const apart = PI2 / s.arms;
      const off = ((((atan2(dy, dx) - a) % apart) + apart * 1.5) % apart) - apart / 2;
      return abs(off) * d < r + SPINNER.thick ? d : 0;
    };
    for (const f of world.living()) {
      if (world.tick < (this.swept.get(f.slot) ?? 0)) continue;
      const d = hits(f.body, OWL_HEIGHT * 0.9, 0.35);
      if (!d) continue;
      this.swept.set(f.slot, world.tick + 20);
      const tip = min(14, abs(v) * d);
      const [ux, uy] = [(f.body.x - s.x) / d, (f.body.y - s.y) / d];
      const way = Math.sign(v);
      if (world.hurt(f, { amount: 8 + tip * 2.4, kind: 'crack', cause: world.note('hit', s.look, NOBODY, f.thrown, 'owl', f.slot), dx: -uy * way + ux * 0.45, dy: ux * way + uy * 0.45, knock: 7 + tip * 0.95, lift: 7 + tip * 0.35, stun: 0.45, key: 'spinner' })) this.say('spinner', 0, f.body, { p: f.slot });
    }
    if (world.tick % 2) return;
    for (const t of world.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.cool > 0 || t.spec.slab) continue;
      const d = hits(t, 0.8, min(0.6, t.spec.radius));
      if (!d) continue;
      const k = (min(14, abs(v) * d) + 5) / Math.sqrt(max(1, t.spec.mass));
      const way = Math.sign(v);
      Object.assign(t, { vx: (-(t.y - s.y) / d) * way * k, vy: ((t.x - s.x) / d) * way * k, vz: 5, cool: 0.3, dirty: true });
    }
  }

  /** Ding. */
  private readonly dinged = new Map<number, number>();
  private bump(all: NonNullable<Building['bumpers']>): void {
    const { world } = this;
    for (const f of world.living()) {
      const b = f.body;
      if (world.tick < (this.dinged.get(f.slot) ?? 0)) continue;
      const i = all.findIndex((o) => b.z < o.z + 0.7 && b.z > o.z - 0.6 && hypot(b.x - o.x, b.y - o.y) < o.r + 0.5);
      if (i < 0) continue;
      const o = all[i]!;
      const d = hypot(b.x - o.x, b.y - o.y) || 1;
      this.dinged.set(f.slot, world.tick + 8);
      world.hurt(f, { amount: 3, kind: 'object', cause: world.note('bounce', 'bumper', NOBODY, f.thrown, 'owl', f.slot), dx: (b.x - o.x) / d, dy: (b.y - o.y) / d, knock: 13, lift: 5, stun: 0.22, key: 'bumper' });
      this.say('bumper', 0, { x: o.x, y: o.y, z: o.z + 0.7 }, { p: f.slot, n: i });
      if (world.rng() < 0.35) world.spill(o.x + ((b.x - o.x) / d) * (o.r + 0.6), o.y + ((b.y - o.y) / d) * (o.r + 0.6), 1, NOBODY, o.z);
    }
    for (const t of world.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.cool > 0 || t.spec.slab || t.z > 0.9) continue;
      const o = all.find((q) => hypot(t.x - q.x, t.y - q.y) < q.r + t.spec.radius + 0.08);
      if (!o) continue;
      const d = hypot(t.x - o.x, t.y - o.y) || 1;
      const k = 13 / Math.sqrt(max(1, t.spec.mass));
      Object.assign(t, { vx: ((t.x - o.x) / d) * k, vy: ((t.y - o.y) / d) * k, vz: 3, cool: 0.2, dirty: true });
      this.say('bumper', 1, { x: o.x, y: o.y, z: o.z + 0.7 }, { n: all.indexOf(o) });
    }
  }

  /* ---------- the air in here ---------- */

  private stepGas(): void {
    const { world } = this;
    const at = world.map.gigs?.gas;
    if (!at) return;
    if ((this.gasIn -= DT) <= 0) {
      this.gasIn = at.every * (0.8 + world.rng() * 0.4);
      const [x, y, z = 0] = at.from[Math.floor(world.rng() * at.from.length)]!;
      world.addZone('gas', x, y, at.r, at.lasts, world.note('event', 'gas', NOBODY, NOBODY), z);
      this.say('gas', 0, { x, y, z });
    }
    if (world.tick % 3) return;
    for (const g of world.zones) {
      if (g.kind !== 'gas' || g.ttl <= 0.2) continue;
      const far = (o: { x: number; y: number; z: number }) => (abs(o.z - g.z) > 1.6 ? Infinity : hypot(o.x - g.x, o.y - g.y));
      const flame = world.zones.find((z) => (z.kind === 'fire' || z.live) && far(z) < g.r + z.r - 0.2) ?? [...world.things.values()].find((t) => (t.burn > 0 || t.live || (t.fuse > 0 && t.kind !== 'gate')) && far(t) < g.r);
      if (flame) {
        this.light(g, flame.cause);
        continue;
      }
      // Towards the nearest lamp. It has always been towards the nearest lamp.
      let [near, lamp]: [number, Thing | null] = [Infinity, null];
      for (const t of world.things.values()) if (t.kind === 'lamp' && !t.broken && t.fixed && far(t) < near) [near, lamp] = [far(t), t];
      if (!lamp) continue;
      if (near < GAS.taste) {
        this.light(g, world.note('press', 'lamp', NOBODY, g.cause));
        continue;
      }
      g.x += ((lamp.x - g.x) / near) * GAS.drift * DT * 3;
      g.y += ((lamp.y - g.y) / near) * GAS.drift * DT * 3;
      if (world.tick % 9 === 0) world.zonesChanged();
    }
  }
  private light(g: { x: number; y: number; z: number; r: number; ttl: number; cause: number }, cause: number): void {
    g.ttl = 0.1;
    this.say('gas', 1, g);
    this.world.addBlast(g.x, g.y, g.r + 0.8, 58, this.world.note('blast', 'gas', NOBODY, cause === NOBODY ? g.cause : cause), 'gas', g.z);
  }
  /** Metal on stone, in the wrong air. */
  swiped(f: Fighter, metal: boolean, cause: number): void {
    this.scrap.poked(f, 1.5);
    if (!metal) return;
    for (const g of this.world.zones) if (g.kind === 'gas' && g.ttl > 0.2 && hypot(g.x - f.body.x, g.y - f.body.y) < g.r && abs(g.z - f.body.z) < 1.2 && height(f.body) < 1.5) this.light(g, cause);
  }

  /** Only while it is somewhere other than where it lives. */
  rows(full: boolean): ThingRow[] {
    const b = this.boulder;
    const out = this.scrap.rows(full);
    if (!b) return out;
    const row: ThingRow = [BOULDER_ID, kindCode('boulder'), c100(b.x), c100(b.y), c100(b.z), c100(b.rolled % 1000), b.mood === 'rest' ? 1 : 0, 0];
    const text = row.join();
    if (!full && text === this.seen) return out;
    if (!full) this.seen = text;
    return [...out, row];
  }
}
