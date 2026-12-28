import { TICK_DT } from '../../constants.ts';
import type { RectSolid, Solid } from '../arena.ts';
import { bottomOf, floorBetween, outside, topOf } from '../ground.ts';
import { aloft, charging, middle, running } from '../movement.ts';
import { CHEST, type Pull, SNAPS, STRETCH, tug } from '../rope.ts';
import { ANCHOR_KINDS, SNAP_WHYS, type RopeEnd, type RopeRow } from '../round.ts';
import { LOAD_ID, LOAD_SIZE } from './cargo.ts';
import { NOBODY } from './causes.ts';
import { BALL_ID, CHANDELIER_ID, CLAW_ID } from './gigs.ts';
import { DOG_ID, MAGNET_ID } from './scrap.ts';
import { carried, footprint, ROOTED } from './things.ts';
import { weapon, weaponCode, type WeaponSpec } from './weapons.ts';
import { BOULDER_ID, SPINNER, spun } from './works.ts';
import { tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const { hypot, cos, sin, min, max, abs, atan2, round, PI } = Math;
const DT = TICK_DT;
type Kind = (typeof ANCHOR_KINDS)[number];
type Why = (typeof SNAP_WHYS)[number];

/**
 * Something a plunger is stuck to. What `id` and the offset mean depends on the kind: a slot, a thing, a piece of the map
 * that moves, one that turns, an arm that goes round, a machine that is not a thing, or just a place.
 */
interface Anchor {
  kind: Kind;
  id: number;
  x: number;
  y: number;
  z: number;
}
/** Where one is, how fast, and what it weighs. Infinity is anything a rope has no say in. */
interface Grip {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mass: number;
  owl: Fighter | null;
  thing: Thing | null;
}
interface End {
  at: Anchor;
  was: { x: number; y: number; z: number } | null;
  now: Grip | null;
  dashing: boolean;
}
interface Tie {
  id: number;
  by: number;
  cause: number;
  left: number;
  rest: number;
  /** 1 is when somebody has worked it loose. */
  strain: number;
  taut: number;
  /** Tiles somebody has gone on the end of it, and whether anybody has remarked on it. */
  far: number;
  told: boolean;
  a: End;
  b: End;
  /** A grapple: tiles a second it winds in, how short it gets, and whether there is somewhere to stand at the other end. */
  reel?: { by: number; least: number; ledge: boolean; still: number };
}
/** One that is still in the air. `to` is what the second of the pair has its eye on. */
interface Shot {
  id: number;
  by: number;
  cause: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  left: number;
  first: End | null;
  to: Anchor | null;
  /** This one is for whoever fired it. */
  mine?: boolean;
}

/** An owl weighs this, for ropes. Everything else is in things.ts. */
const OWL = 5;
/** How far the second one looks, how fast it goes, and how long the rope between them may be. */
const SEARCH = 7;
const SECOND = 30;
const ROPE = { slack: 0.8, least: 2.6, most: 4.6 } as const;
/** Nobody is on the end of more than this many, and nobody is caught again for a while after getting loose. */
const EACH = 2;
const LOOSE = 1.6;
/** Seconds they last, by what is on the ends. Long enough to go wrong. */
const LASTS = { owls: 6, wall: 4, loose: 5, vehicle: 5, machine: 6, things: 8 } as const;
/** What a second plunger would rather be stuck to. Speed, weight, nearness and a bit of luck are added to it. */
const LIKES = { drive: 100, rolls: 90, van: 95, vehicle: 82, owl: 75, dog: 72, machine: 58, floor: 55, loose: 40, fixed: 28, wall: 18, ground: 6 } as const;
/**
 * The grapple: how far it goes, how high up it can be pointed, how fast it winds you in, and for how long. Something over your head it winds in
 * only so far, and then you are on a swing.
 */
export const HOOK = { range: 11, high: 5.5, reel: 12.5, least: 0.7, swing: 1.9, lasts: 2.2, hangs: 4.5 } as const;
const VEHICLES: ReadonlySet<string> = new Set(['cart', 'hull', 'container', 'gondola', 'float']);

/** How much of the difference this one makes up. By weight, except between two owls: both of them have legs, and half each was not enough to shift anybody who was standing still. */
const part = (me: Pick<Grip, 'mass'> & { owl?: Fighter | null }, o: Grip): number => (o.mass === Infinity ? 1 : me.mass === Infinity ? 0 : me.owl && o.owl && me.mass === o.mass ? 0.8 : o.mass / (o.mass + me.mass));
const end = (at: Anchor): End => ({ at, was: null, now: null, dashing: false });
/** How odd it is to be tied to one of these. */
const ODD: Record<string, number> = { dog: 6, boulder: 6, statue: 5, bouncer: 5, chandelier: 5, claw: 4, ball: 4, magnet: 4, rotor: 4, mill: 4, radar: 4, van: 3, piano: 3, fridge: 3, raccoon: 3, taxi: 2, cart: 2 };
const same = (a: Anchor, b: Anchor): boolean => a.kind === b.kind && a.kind !== 'spot' && a.id === b.id;

/**
 * Two plungers and one rope. Nothing in here knows what a taxi is: a rope pulls on whatever is at each end of it, in
 * proportion to what they weigh, and what they do about it is up to them.
 */
export class Tethers {
  ties: Tie[] = [];
  shots: Shot[] = [];
  /** What every owl on a rope is pulled by, this tick. */
  private pulls = new Map<number, Pull[]>();
  private readonly loose = new Map<number, number>();
  private next = 1;
  constructor(private readonly world: ChaosWorld) {}

  pullsOn(slot: number): readonly Pull[] | undefined {
    return this.pulls.get(slot);
  }
  tied(slot: number): Tie | undefined {
    return this.ties.find((t) => t.a.now?.owl?.slot === slot || t.b.now?.owl?.slot === slot);
  }

  /** Left click. */
  fire(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const v = w.throwSpeed * world.chaos.projectileSpeed;
    f.stats.swings++;
    f.decision = 'tying things to other things';
    this.shots = this.shots.filter((s) => s.by !== f.slot);
    this.shots.push({
      id: this.next++, by: f.slot, cause: world.note('throw', w.id, f.slot, NOBODY), x: f.body.x + cos(f.aim) * 0.6, y: f.body.y + sin(f.aim) * 0.6, z: f.body.z + 0.6,
      vx: cos(f.aim) * v, vy: sin(f.aim) * v, vz: world.tricks.pitch(f, v, 0) ?? 0, left: w.range, first: null, to: null,
    });
  }

  /** A tap on the other button: one plunger, and the rope is round you. */
  hook(f: Fighter): void {
    const { world } = this;
    if (!f.hand) return;
    const w = weapon('plunger');
    const v = w.throwSpeed * world.chaos.projectileSpeed;
    const up = this.climb(f);
    f.stats.swings++;
    f.decision = 'climbing things with a plunger';
    this.shots = this.shots.filter((s) => s.by !== f.slot);
    for (const t of this.ties) if (t.reel && t.by === f.slot) this.snap(t, 'again');
    const s: Shot = {
      id: this.next++, by: f.slot, cause: world.note('swing', 'plunger', f.slot, NOBODY), x: f.body.x + cos(f.aim) * 0.5, y: f.body.y + sin(f.aim) * 0.5, z: f.body.z + 0.6,
      vx: cos(f.aim) * v, vy: sin(f.aim) * v, vz: up * v, left: HOOK.range * hypot(1, up), first: null, to: null, mine: true,
    };
    this.shots.push(s);
    world.emit({ k: 'act', s: 'hook', w: weaponCode('plunger'), p: f.slot, ...this.c(s) });
    world.useUp(f);
  }
  /** How steeply to point it, for each tile along: at the top edge of the first wall that way, or whatever is hanging about, or whoever is up there. */
  private climb(f: Fighter): number {
    const { world } = this;
    const from = f.body.z + 0.6;
    const [dx, dy] = [cos(f.aim), sin(f.aim)];
    let best = { d: HOOK.range as number, up: 0 };
    const offer = (d: number, z: number) => {
      if (d > 0.6 && d < best.d && abs(z - from) < HOOK.high) best = { d, up: (z - from) / d };
    };
    for (const r of this.rigs()) {
      const [x, y] = [r.x - f.body.x, r.y - f.body.y];
      const d = hypot(x, y);
      if (d > 0.6 && (x * dx + y * dy) / d > 0.955) offer(d, r.z + r.up);
    }
    for (const o of world.living()) {
      const [x, y] = [o.body.x - f.body.x, o.body.y - f.body.y];
      const d = hypot(x, y);
      if (o !== f && d > 0.8 && (x * dx + y * dy) / d > 0.975 && abs(o.body.z - f.body.z) > 0.7) offer(d, o.body.z + CHEST);
    }
    const over = world.solids.filter((q) => !q.pit && outside(q, f.body.x, f.body.y) === 0);
    for (let d = 0.5; d < best.d; d += 0.15) {
      const [x, y] = [f.body.x + dx * d, f.body.y + dy * d];
      if (x < 0.1 || y < 0.1 || x > world.map.w || y > world.map.d) break;
      let [lip, wall]: [number, number] = [-Infinity, -Infinity];
      for (const q of world.solids) {
        // Not the ceiling. That is over you already.
        if (q.pit || outside(q, x, y) !== 0 || over.includes(q)) continue;
        const [low, top] = [bottomOf(q), topOf(q, x, y)];
        if (top <= from - 0.1) continue;
        if (low <= from + 0.35) wall = max(wall, top);
        if (top - from < HOOK.high) lip = max(lip, max(low + 0.04, top - 0.1));
      }
      if (lip > -Infinity) offer(d, lip);
      if (lip > -Infinity || wall > -Infinity) break;
    }
    return best.up;
  }
  /** It has stuck to something. In you go. */
  private climbOn(s: Shot, at: Anchor, by: Fighter): void {
    const { world } = this;
    this.shots = this.shots.filter((o) => o !== s);
    const [a, b] = [end({ kind: 'owl', id: by.slot, x: 0, y: 0, z: CHEST }), end(at)];
    const [p, q] = [this.grip(a), this.grip(b)];
    const o = at.kind === 'owl' ? world.fighters.get(at.id) : undefined;
    if (!p || !q || (o && !this.catchable(o))) return this.miss(s);
    if (o) this.slapped(o, s, 6);
    if (o && o.dead > 0) return;
    const d = hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    // Is there a floor on top of what it is stuck to? Then that is where this is going. Otherwise it is a swing.
    const top = world.floorAt(q.x + s.vx * 0.012, q.y + s.vy * 0.012, q.z + 0.5);
    const ledge = q.mass === Infinity && at.kind !== 'rig' && at.kind !== 'arm' && top > by.body.z + 0.5 && abs(top - q.z) < 0.7;
    const hangs = !ledge && q.mass === Infinity && q.z > by.body.z + 1.6;
    this.ties.push({ id: s.id, by: by.slot, cause: s.cause, left: hangs ? HOOK.hangs : HOOK.lasts, rest: d, strain: 0, taut: 0, far: 0, told: true, a, b, reel: { by: HOOK.reel, least: hangs ? HOOK.swing : HOOK.least, ledge, still: 0 } });
    by.stats.hits++;
    world.emit({ k: 'stuck', p: by.slot, n: 1, o: o?.slot ?? -1, ...this.c(q) });
    world.emit({ k: 'act', s: 'reel', w: weaponCode('plunger'), p: by.slot, ...this.c(q), n: round(d * 100) });
  }
  /** One tick of being wound in. True once there is nothing left to wind. */
  private wind(t: Tie, a: Grip, b: Grip, d: number): boolean {
    const { world } = this;
    const r = t.reel!;
    const f = a.owl;
    if (!f) return true;
    t.rest = max(r.least, t.rest - r.by * DT);
    const jump = f.body.held && !f.hookHeld;
    f.hookHeld = f.body.held;
    const near = d < r.least + 0.55;
    r.still = near ? r.still + DT : 0;
    const swinging = r.least === HOOK.swing;
    if (jump && t.left < (swinging ? HOOK.hangs : HOOK.lasts) - 0.1) {
      // Off, with whatever it was worth.
      Object.assign(f.body, { vz: max(f.body.vz, 0) * 0.5 + 7.5, hop: true, spent: false, buffer: 0 });
      this.snap(t, 'let go');
      return true;
    }
    if (!near || swinging) return false;
    // There. Up over the edge of it, if it has one.
    if (r.ledge) {
      // Not until there is only a hop left in it.
      if (b.z - f.body.z > 0.75 && r.still < 0.5) return false;
      const [dx, dy] = [b.x - f.body.x, b.y - f.body.y];
      const far = hypot(dx, dy) || 1;
      const v = max(3.4, min(5, hypot(f.body.vx, f.body.vy)));
      Object.assign(f.body, { vx: (dx / far) * v, vy: (dy / far) * v, vz: Math.sqrt(2 * 22 * max(0.3, b.z + 0.45 - f.body.z)), hop: true, spent: false });
    } else if (r.still < 0.12) return false;
    world.emit({ k: 'act', s: 'arrive', w: weaponCode('plunger'), p: f.slot, ...this.c(b) });
    this.snap(t, 'let go');
    return true;
  }

  step(): void {
    this.pulls.clear();
    for (const s of [...this.shots]) this.fly(s);
    for (const t of [...this.ties]) this.hold(t);
  }

  /* ---------- in the air ---------- */

  private fly(s: Shot): void {
    const { world } = this;
    const by = world.fighters.get(s.by);
    if (s.first && s.to) {
      const [from, to] = [this.grip(s.first), this.look(s.to)];
      if (!from) return this.miss(s);
      const at = to ?? { x: s.x, y: s.y, z: world.floorAt(s.x, s.y, s.z) };
      const [dx, dy, dz] = [at.x - s.x, at.y - s.y, at.z - s.z];
      const d = hypot(dx, dy, dz) || 1e-6;
      const go = SECOND * DT;
      if (d > go) return void Object.assign(s, { x: s.x + (dx / d) * go, y: s.y + (dy / d) * go, z: s.z + (dz / d) * go, vx: (dx / d) * SECOND, vy: (dy / d) * SECOND, vz: (dz / d) * SECOND });
      return this.join(s, s.first, to ? s.to : { kind: 'spot', id: 0, ...at });
    }
    const v = hypot(s.vx, s.vy, s.vz);
    const n = Math.ceil((v * DT) / 0.2);
    for (let i = 0; i < n; i++) {
      s.x += (s.vx * DT) / n;
      s.y += (s.vy * DT) / n;
      s.z += (s.vz * DT) / n;
      s.left -= (v * DT) / n;
      if (s.x < 0.1 || s.y < 0.1 || s.x > world.map.w - 0.1 || s.y > world.map.d - 0.1) return this.miss(s);
      let at = this.touch(s.x, s.y, s.z, s.by);
      // On its way up somewhere, it does not stop for a chair.
      if (at && s.mine && s.vz > 3 && at.kind === 'thing' && !world.things.get(at.id)!.fixed && world.things.get(at.id)!.spec.mass < 6) at = null;
      if (at && s.mine) return by && world.active(by) ? this.climbOn(s, at, by) : this.miss(s);
      if (at) return this.land(s, at, by);
      if (s.left <= 0) return this.miss(s);
    }
  }
  private miss(s: Shot): void {
    this.shots = this.shots.filter((o) => o !== s);
    this.say(s.by, s, 'missed');
  }
  /** The first of them has stuck to something. The second goes and looks for a friend. */
  private land(s: Shot, at: Anchor, by: Fighter | undefined): void {
    const { world } = this;
    const o = at.kind === 'owl' ? world.fighters.get(at.id) : undefined;
    if (o && (!this.catchable(o) || world.brolly.stops(o, s.vx, s.vy))) return this.miss(s);
    s.first = end(at);
    s.to = this.choose(at, s);
    if (!s.to) return this.miss(s);
    if (by) by.stats.hits++;
    world.emit({ k: 'stuck', p: s.by, n: 1, o: o?.slot ?? -1, ...this.c(s) });
    if (o) this.slapped(o, s, 8);
    const t = at.kind === 'thing' ? world.things.get(at.id) : undefined;
    // He did not care for that.
    if (t?.kind === 'bouncer') world.punish(t, 30, s.cause);
  }
  private slapped(o: Fighter, s: Shot, amount: number): void {
    const { world } = this;
    const cause = world.note('hit', 'plunger', NOBODY, s.cause, 'owl', o.slot);
    world.hurt(o, { amount, kind: 'object', cause, dx: s.vx || 0.01, dy: s.vy, knock: 0, lift: 0, stun: 0.12, key: `p${s.id}` });
  }
  private join(s: Shot, a: End, at: Anchor): void {
    const { world } = this;
    this.shots = this.shots.filter((o) => o !== s);
    const o = at.kind === 'owl' ? world.fighters.get(at.id) : undefined;
    if (o && !this.catchable(o)) return this.miss(s);
    if (o) this.slapped(o, s, 4);
    // Whoever has just been finished off by a plunger is not going to be on the end of one.
    if (o && o.dead > 0) return this.miss(s);
    for (const t of this.ties) if (t.by === s.by && !t.reel) this.snap(t, 'again');
    const b = end(at);
    const [p, q] = [this.grip(a), this.grip(b)];
    if (!p || !q) return this.miss(s);
    const d = hypot(p.x - q.x, p.y - q.y, p.z - q.z);
    this.ties.push({ id: s.id, by: s.by, cause: world.note('hit', 'plunger', NOBODY, s.cause, p.owl || q.owl ? 'owl' : (q.thing?.kind ?? p.thing?.kind ?? ''), (q.owl ?? p.owl)?.slot ?? NOBODY), left: this.lasts(a, b), rest: max(ROPE.least, min(ROPE.most, d * ROPE.slack)), strain: 0, taut: 0, far: 0, told: false, a, b });
    this.credit(s.by, a, b);
    world.emit({ k: 'stuck', p: s.by, n: 2, o: o?.slot ?? -1, ...this.c(q) });
  }
  private lasts(a: End, b: End): number {
    const owls = Number(!!a.now?.owl) + Number(!!b.now?.owl);
    if (owls === 2) return LASTS.owls;
    if (!owls) return LASTS.things;
    const o = a.now?.owl ? b : a;
    if (o.at.kind === 'arm' || o.at.kind === 'turn' || o.at.kind === 'rig') return LASTS.machine;
    if (o.at.kind === 'floor' || o.now?.thing?.drive || o.now?.thing?.kind === 'van') return LASTS.vehicle;
    return Number.isFinite(o.now!.mass) ? LASTS.loose : LASTS.wall;
  }
  private catchable(o: Fighter): boolean {
    return this.world.active(o) && o.safe <= 0 && (this.loose.get(o.slot) ?? 0) <= this.world.tick && this.ties.filter((t) => t.a.now?.owl === o || t.b.now?.owl === o).length < EACH;
  }

  /** What is at this point in the air, if it is anything. */
  private touch(x: number, y: number, z: number, by: number): Anchor | null {
    const { world } = this;
    for (const o of world.living()) if (o.slot !== by && hypot(o.body.x - x, o.body.y - y) < 0.6 && z > o.body.z - 0.3 && z < o.body.z + 1.35) return { kind: 'owl', id: o.slot, x: 0, y: 0, z: CHEST };
    const box = world.machines.cargo?.solid();
    if (box && outside(box, x, y) < 0.08 && z >= bottomOf(box) - 0.1 && z <= topOf(box, x, y) + 0.15) return { kind: 'rig', id: LOAD_ID, x: x - (box.x + box.w / 2), y: y - (box.y + box.d / 2), z: z - bottomOf(box) };
    for (const r of this.rigs()) if (hypot(r.x - x, r.y - y) < r.r && abs(r.z + r.up - z) < r.r + 0.35) return { kind: 'rig', id: r.id, x: 0, y: 0, z: r.up };
    for (const [i, s] of (world.map.gigs?.spinners ?? []).entries()) {
      const d = hypot(x - s.x, y - s.y);
      if (d > s.r || d < 0.3 || abs(z - s.z - SPINNER.tall / 2) > 0.55) continue;
      const apart = (2 * PI) / s.arms;
      const n = (atan2(y - s.y, x - s.x) - spun(s, world.tick).a) / apart;
      if (abs(n - round(n)) * apart * d < SPINNER.thick + 0.15) return { kind: 'arm', id: i, x: d, y: round(n) * apart, z: s.z + SPINNER.tall / 2 };
    }
    for (const t of world.things.values()) {
      if (!this.sticky(t) || !world.near(t, x, y, 0.12) || z < t.z - 0.1 || z > t.z + tallOf(t) + (t.fixed ? 0.05 : 0.4)) continue;
      return this.on(t, x, y, z);
    }
    for (const [i, p] of world.map.layout.entries()) {
      if (!p.path) continue;
      const m = carried(p.path, world.tick, world.line);
      const s = footprint({ ...p, x: p.x + m.x, y: p.y + m.y, z: (p.z ?? 0) + m.z });
      if (outside(s, x, y) < 0.08 && z >= bottomOf(s) - 0.1 && z <= topOf(s, x, y) + 0.15) return { kind: 'floor', id: i, x: x - p.x - m.x, y: y - p.y - m.y, z: z - (p.z ?? 0) - m.z };
    }
    if (this.solid(x, y, z)) return this.place(x, y, z);
    const floor = world.floorAt(x, y, z + 0.2);
    return z <= floor + 0.03 ? this.place(x, y, floor) : null;
  }
  /** Somewhere on the street, which may be going round. */
  private place(x: number, y: number, z: number): Anchor {
    const turning = this.world.map.layout.findIndex((p) => p.turns && outside(footprint(p), x, y) === 0 && abs(topOf(footprint(p), x, y) - z) < 0.4);
    return turning >= 0 ? { kind: 'turn', id: turning, x, y, z } : { kind: 'spot', id: 0, x, y, z };
  }
  private solid(x: number, y: number, z: number): Solid | undefined {
    return this.world.solids.find((s) => !s.pit && outside(s, x, y) === 0 && bottomOf(s) <= z && topOf(s, x, y) >= z);
  }
  private on(t: Thing, x: number, y: number, z: number): Anchor {
    // On something loose it is wherever it is, in the middle. On something with corners it is where it hit.
    return t.fixed || t.drive || t.kind === 'van' ? { kind: 'thing', id: t.id, x: x - t.x, y: y - t.y, z: z - t.z } : { kind: 'thing', id: t.id, x: 0, y: 0, z: min(0.6, tallOf(t) * 0.6) };
  }
  private sticky(t: Thing): boolean {
    return t.held < 0 && !t.placed?.path && !t.spec.slab && !t.spec.weapon && !['window', 'peel', 'can', 'pit', 'sign', 'parcel'].includes(t.kind) && (!t.broken || !!t.spec.stands) && (t.fixed || t.drive !== null || t.spec.mass >= 0.7);
  }
  /** Machines that are not things: where they are, how big, and how far up to stick to them. */
  private rigs(): Array<{ id: number; x: number; y: number; z: number; r: number; up: number; likes: number }> {
    const { claw, ball, chandelier, cargo, works } = this.world.machines;
    const { dog, magnet } = works.scrap;
    const { boulder } = works;
    const out = [];
    if (ball) out.push({ id: BALL_ID, ...ball, r: 0.85, up: 0, likes: LIKES.machine });
    if (claw) out.push({ id: CLAW_ID, ...claw, r: 0.7, up: 0, likes: LIKES.machine });
    if (chandelier) out.push({ id: CHANDELIER_ID, ...chandelier, r: 1.1, up: 0.3, likes: LIKES.machine });
    if (boulder && (boulder.mood === 'roll' || boulder.mood === 'rumble')) out.push({ id: BOULDER_ID, ...boulder, r: 0.95, up: 0.95, likes: LIKES.rolls });
    if (cargo) out.push({ id: LOAD_ID, x: cargo.at.x, y: cargo.at.y, z: cargo.z, r: 0, up: LOAD_SIZE.h * 0.8, likes: LIKES.machine });
    if (dog) out.push({ id: DOG_ID, ...dog, r: 0.6, up: 0.55, likes: LIKES.dog });
    if (magnet) out.push({ id: MAGNET_ID, ...magnet, r: 1, up: 0, likes: LIKES.machine });
    return out;
  }

  /** Where one is now, with nothing remembered. */
  private look(a: Anchor): { x: number; y: number; z: number } | null {
    const { world } = this;
    switch (a.kind) {
      case 'spot':
      case 'turn':
        return a;
      case 'owl': {
        const o = world.fighters.get(a.id);
        return o && world.active(o) ? { x: o.body.x, y: o.body.y, z: o.body.z + a.z } : null;
      }
      case 'thing': {
        const t = world.things.get(a.id);
        return t && (!t.broken || t.spec.stands) ? { x: t.x + a.x, y: t.y + a.y, z: t.z + a.z } : null;
      }
      case 'floor': {
        const p = world.map.layout[a.id]!;
        const m = carried(p.path!, world.tick, world.line);
        return { x: p.x + m.x + a.x, y: p.y + m.y + a.y, z: (p.z ?? 0) + m.z + a.z };
      }
      case 'arm': {
        const s = world.map.gigs!.spinners![a.id]!;
        const at = spun(s, world.tick).a + a.y;
        return { x: s.x + cos(at) * a.x, y: s.y + sin(at) * a.x, z: a.z };
      }
      case 'rig': {
        const r = this.rigs().find((q) => q.id === a.id);
        return r ? { x: r.x + a.x, y: r.y + a.y, z: r.z + a.z } : null;
      }
    }
  }
  /** The same, with how fast it is going and what it weighs. Asked once a tick. */
  private grip(e: End): Grip | null {
    const { world } = this;
    const { at } = e;
    if (at.kind === 'turn') {
      // Round it goes, a tick at a time.
      const s = footprint(world.map.layout[at.id]!) as RectSolid;
      if (s.turns && running(s, world.tick)) {
        const [cx, cy] = middle(s);
        const [sn, c, dx, dy] = [sin(s.turns * DT), cos(s.turns * DT), at.x - cx, at.y - cy];
        [at.x, at.y] = [cx + dx * c - dy * sn, cy + dx * sn + dy * c];
      }
    }
    const p = this.look(at);
    if (!p) return (e.now = null);
    const owl = at.kind === 'owl' ? world.fighters.get(at.id)! : null;
    const thing = at.kind === 'thing' ? world.things.get(at.id)! : null;
    const holder = thing && thing.held >= 0 ? (world.fighters.get(thing.held) ?? null) : null;
    const was = e.was ?? p;
    const far = hypot(p.x - was.x, p.y - was.y, p.z - was.z);
    // Too far for a tick is a different place, not a speed.
    const v = far > 1.4 ? 0 : 1 / DT;
    e.was = { x: p.x, y: p.y, z: p.z };
    const heavy = (o: Fighter) => OWL * (o.big > 0 ? 6 : 1);
    return (e.now = {
      x: p.x, y: p.y, z: p.z,
      vx: owl ? owl.body.vx : (p.x - was.x) * v, vy: owl ? owl.body.vy : (p.y - was.y) * v, vz: owl ? owl.body.vz : (p.z - was.z) * v,
      mass: owl ? heavy(owl) : holder ? heavy(holder) + thing!.spec.mass : thing && !thing.fixed && !thing.drive && thing.kind !== 'van' ? thing.spec.mass : Infinity,
      owl: owl ?? holder, thing,
    });
  }

  /* ---------- the second one ---------- */

  /** What would be funniest. The same seed always thinks so too. */
  private choose(first: Anchor, s: Shot): Anchor | null {
    const { world } = this;
    const a = this.look(first)!;
    const me = this.grip(end({ ...first }))!;
    const fixed = me.mass === Infinity;
    /** Tied to something that is going somewhere, anybody will do. */
    const going = fixed && this.speed(first) > 1.5;
    let best: Anchor | null = null;
    let most = -Infinity;
    /** Somebody, and what they are sitting in, are one thing as far as a rope is concerned. */
    const together = (p: Anchor, q: Anchor) => p.kind === 'owl' && q.kind === 'thing' && world.fighters.get(p.id)?.aboard === q.id;
    const offer = (at: Anchor, likes: number, mass: number, speed: number) => {
      // Two things that cannot move is a washing line.
      if (together(at, first) || together(first, at)) return;
      if (same(at, first) || (fixed && mass === Infinity)) return;
      const p = this.look(at);
      if (!p) return;
      const d = hypot(p.x - a.x, p.y - a.y);
      const up = abs(p.z - a.z);
      if (d > SEARCH || d + up < 0.7 || up > 4.5) return;
      const score = likes + min(30, speed * 3) + (mass === Infinity ? 0 : min(12, mass)) + (going && at.kind === 'owl' ? 60 : 0) - d * 5 - up * 5 + world.rng() * 14;
      if (score > most && this.clear(a, p)) [most, best] = [score, at];
    };
    for (const o of world.living()) if (o.slot !== s.by && this.catchable(o)) offer({ kind: 'owl', id: o.slot, x: 0, y: 0, z: CHEST }, LIKES.owl, OWL, hypot(o.body.vx, o.body.vy) * 0.4);
    const box = world.machines.cargo?.solid();
    for (const r of this.rigs()) {
      // It has corners, so it is held by the nearest side of it and not by the middle.
      const [x, y] = r.id === LOAD_ID && box ? this.edge(box, r, a) : [r.x, r.y];
      offer({ kind: 'rig', id: r.id, x: x - r.x, y: y - r.y, z: r.up }, r.likes, Infinity, 2);
    }
    for (const [i, q] of (world.map.gigs?.spinners ?? []).entries()) {
      const v = spun(q, world.tick).v;
      const apart = (2 * PI) / q.arms;
      const n = round((atan2(a.y - q.y, a.x - q.x) - spun(q, world.tick).a) / apart);
      if (abs(v) > 0.3) offer({ kind: 'arm', id: i, x: q.r * 0.85, y: n * apart, z: q.z + SPINNER.tall / 2 }, LIKES.machine, Infinity, abs(v) * q.r * 0.5);
    }
    for (const t of world.things.values()) {
      if (!this.sticky(t) || abs(t.x - a.x) > SEARCH + 2 || abs(t.y - a.y) > SEARCH + 2) continue;
      const [x, y] = this.edge(t.placed ?? t.fixed ? (footprint(t.placed ? { ...t.placed, x: t.x, y: t.y } : { ...t, size: undefined } as never) as Solid) : null, t, a);
      const loose = !t.fixed && !t.drive && t.kind !== 'van';
      offer(this.on(t, x, y, t.z + min(0.7, tallOf(t) * 0.7)), t.drive ? LIKES.drive : t.kind === 'van' ? LIKES.van : loose ? LIKES.loose : LIKES.fixed, loose ? t.spec.mass : Infinity, hypot(t.vx, t.vy));
    }
    for (const [i, p] of world.map.layout.entries()) {
      if (!p.path && !p.turns) continue;
      const m = p.path ? carried(p.path, world.tick, world.line) : { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
      const q = footprint({ ...p, x: p.x + m.x, y: p.y + m.y, z: (p.z ?? 0) + m.z });
      const [x, y] = this.edge(q, q.kind === 'rect' ? { x: q.x + q.w / 2, y: q.y + q.d / 2 } : q, a);
      const z = topOf(q, x, y);
      if (p.path) offer({ kind: 'floor', id: i, x: x - p.x - m.x, y: y - p.y - m.y, z: z - (p.z ?? 0) - m.z }, VEHICLES.has(p.look ?? '') ? LIKES.vehicle : LIKES.floor, Infinity, hypot(m.vx, m.vy, m.vz));
      else offer({ kind: 'turn', id: i, x, y, z }, LIKES.floor, Infinity, 2);
    }
    if (best || fixed) return best;
    // Nobody about. The nearest wall, then, and failing that the floor on the far side of them.
    const from = atan2(s.vy, s.vx);
    for (let i = 0; i < 8; i++) {
      const at = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (PI / 4);
      for (let d = 0.8; d < SEARCH - 1; d += 0.25) {
        const [x, y] = [a.x + cos(at) * d, a.y + sin(at) * d];
        if (!this.solid(x, y, a.z)) continue;
        offer(this.place(x, y, a.z), LIKES.wall, Infinity, 0);
        break;
      }
    }
    if (best) return best;
    const [x, y] = [max(0.4, min(world.map.w - 0.4, a.x + cos(from) * 2.6)), max(0.4, min(world.map.d - 0.4, a.y + sin(from) * 2.6))];
    const z = world.floorAt(x, y, a.z);
    return z > -1 ? this.place(x, y, z) : null;
  }
  private speed(a: Anchor): number {
    const { world } = this;
    if (a.kind === 'floor') {
      const m = carried(world.map.layout[a.id]!.path!, world.tick, world.line);
      return hypot(m.vx, m.vy, m.vz);
    }
    const t = a.kind === 'thing' ? world.things.get(a.id) : undefined;
    if (t) return hypot(t.vx, t.vy);
    return a.kind === 'arm' || a.kind === 'rig' || a.kind === 'turn' ? 2 : 0;
  }
  /** The part of it nearest to somebody. */
  private edge(s: Solid | null, mid: { x: number; y: number }, to: { x: number; y: number }): [number, number] {
    if (!s || s.kind === 'circle') return [mid.x, mid.y];
    return [max(s.x + 0.1, min(s.x + s.w - 0.1, to.x)), max(s.y + 0.1, min(s.y + s.d - 0.1, to.y))];
  }
  /** Not through a wall, and not through a floor. What it starts and ends on does not count. */
  private clear(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
    const { world } = this;
    if (floorBetween(world.floorsNow, a.x, a.y, a.z, b.x, b.y, b.z)) return false;
    const d = hypot(b.x - a.x, b.y - a.y);
    for (let k = 0.6; k < d - 0.6; k += 0.3) {
      const u = k / d;
      if (this.solid(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, max(a.z + (b.z - a.z) * u, 0.3))) return false;
    }
    return true;
  }

  /* ---------- tied ---------- */

  private hold(t: Tie): void {
    const { world } = this;
    if ((t.left -= DT) <= 0) return this.snap(t, 'time');
    const [a, b] = [this.grip(t.a), this.grip(t.b)];
    if (!a || !b) return this.snap(t, (a ? t.b : t.a).at.kind === 'owl' ? 'gone' : 'broke');
    for (const e of [t.a, t.b]) if (e.at.kind === 'spot' && world.layoutTick !== this.checked.get(t.id) && !this.stands(e.at)) return this.snap(t, 'broke');
    this.checked.set(t.id, world.layoutTick);
    const d = hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const over = d - t.rest;
    if (t.reel ? this.wind(t, a, b, d) : false) return;
    if (over > SNAPS) return this.snap(t, 'pulled');
    t.taut = max(0, min(1, over / STRETCH));
    for (const [e, g, o] of [[t.a, a, b], [t.b, b, a]] as const) {
      const f = g.owl;
      const share = part(g, o);
      const pull: Pull = { x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, rest: t.rest, share, ...(t.reel?.ledge && f ? { climb: true } : {}) };
      if (f) {
        const dash = charging(f.body);
        // Run it tight, and then throw yourself at it. Once hurts it. Twice and it is off.
        if (dash && !e.dashing && over > -0.7 && t.by !== f.slot) t.strain += 0.5;
        e.dashing = dash;
        const list = this.pulls.get(f.slot);
        if (list) list.push(pull);
        else this.pulls.set(f.slot, [pull]);
        if (t.by !== f.slot) f.recent.set(t.by, { damage: f.recent.get(t.by)?.damage ?? 0, tick: world.tick });
        if (over > 0) {
          const v = hypot(o.vx, o.vy, o.vz);
          const went = v > 1 ? min(v, hypot(f.body.vx, f.body.vy, f.body.vz)) * DT : 0;
          f.stats.dragged += went;
          t.far += went;
          if (!t.told && t.far > (o.owl ? 5 : 7)) {
            t.told = true;
            world.towed(f.slot, t.by, e === t.a && t.b.at.id === DOG_ID || e === t.b && t.a.at.id === DOG_ID ? 'biscuit' : o.owl ? 'walked' : 'towed');
          }
          f.stats.hoisted = max(f.stats.hoisted, f.body.z);
          if (aloft(f.body) && t.by !== f.slot) f.thrown = t.cause;
        }
      } else if (g.thing) this.dragThing(g.thing, e, pull, t, over, o);
    }
    if (t.strain >= 1) this.snap(t, 'cut');
  }
  private readonly checked = new Map<number, number>();
  private stands(p: Anchor): boolean {
    const near = this.world.solids.some((s) => !s.pit && outside(s, p.x, p.y) < 0.3 && bottomOf(s) - 0.3 <= p.z && topOf(s, p.x, p.y) + 0.3 >= p.z);
    return near || abs(this.world.floorAt(p.x, p.y, p.z + 0.3) - p.z) < 0.35;
  }
  private dragThing(t: Thing, e: End, pull: Pull, tie: Tie, over: number, o: Grip): void {
    if (over <= 0) return;
    const { world } = this;
    if (t.fixed) {
      // Bolted down, until something with an engine disagrees.
      if (ROOTED.has(t.kind) && t.spec.mass <= 30 && over > STRETCH * 0.7 && o.mass === Infinity && hypot(o.vx, o.vy) > 2) {
        world.tricks.uproot(t, tie.cause);
        Object.assign(e.at, { x: 0, y: 0, z: min(0.6, tallOf(t) * 0.6) });
      }
      return;
    }
    if (t.drive || t.kind === 'van') return;
    tug(t, pull, e.at.z, DT, t.z <= t.floor + 0.02);
    if (t.z < t.floor) t.z = t.floor;
    t.cause = tie.cause;
    t.dirty = true;
    if (Number.isFinite(t.ttl)) t.ttl = max(t.ttl, tie.left + 1);
  }

  /** A bang near any part of the rope is the end of it. */
  blown(x: number, y: number, z: number, r: number, power: number): void {
    if (power < 30) return;
    for (const t of [...this.ties]) {
      const [a, b] = [t.a.now, t.b.now];
      if (a && b && [0, 0.25, 0.5, 0.75, 1].some((k) => hypot(a.x + (b.x - a.x) * k - x, a.y + (b.y - a.y) * k - y, a.z + (b.z - a.z) * k - z) < r * 0.8)) this.snap(t, 'blown');
    }
  }
  private snap(t: Tie, why: Why): void {
    const { world } = this;
    if (!this.ties.includes(t)) return;
    this.ties = this.ties.filter((o) => o !== t);
    this.checked.delete(t.id);
    const at = t.a.now ?? t.b.now ?? t.a.was ?? { x: 0, y: 0, z: 0 };
    if (t.reel) return this.say(t.by, at, why);
    for (const e of [t.a, t.b]) if (e.now?.owl) this.loose.set(e.now.owl.slot, world.tick + LOOSE / DT);
    this.say(t.by, at, why);
  }
  /** The rope somebody is on, or was a moment ago, as far as a coroner is concerned. */
  story(slot: number): { by: number; to: string; owl: boolean; high: boolean } | null {
    const t = this.ties.find((q) => !q.reel && (q.a.now?.owl?.slot === slot || q.b.now?.owl?.slot === slot));
    if (!t) return null;
    const o = t.a.now?.owl?.slot === slot ? t.b : t.a;
    return { by: t.by, to: this.called(o), owl: !!o.now?.owl, high: (this.world.fighters.get(slot)?.body.z ?? 0) > 2.2 };
  }
  /** What that would be in a sentence, by the names causes go by. */
  private called(e: End): string {
    const { at } = e;
    if (at.kind === 'rig') return at.id === DOG_ID ? 'dog' : at.id === BALL_ID ? 'ball' : at.id === CLAW_ID ? 'claw' : at.id === CHANDELIER_ID ? 'chandelier' : at.id === MAGNET_ID ? 'magnet' : at.id === LOAD_ID ? 'load' : 'boulder';
    if (at.kind === 'thing') return this.world.things.get(at.id)?.kind ?? 'wall';
    if (at.kind === 'arm') return this.world.map.gigs?.spinners?.[at.id]?.look ?? 'arm';
    return at.kind === 'owl' ? 'owl' : at.kind === 'floor' ? 'cart' : 'wall';
  }
  private credit(by: number, a: End, b: End): void {
    const f = this.world.fighters.get(by);
    if (!f || (!a.now?.owl && !b.now?.owl)) return;
    const what = this.called(a.now?.owl ? b : a);
    const rank = ODD[what] ?? 0;
    if (rank > f.stats.oddest.rank) f.stats.oddest = { rank, what };
  }
  /** Somebody has left, for good or for a while. */
  forget(slot: number): void {
    for (const t of [...this.ties]) if (t.a.now?.owl?.slot === slot || t.b.now?.owl?.slot === slot) this.snap(t, 'gone');
    this.shots = this.shots.filter((s) => s.by !== slot);
  }

  /* ---------- telling people ---------- */

  private c(p: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
    return { x: round(p.x * 100), y: round(p.y * 100), z: round(p.z * 100) };
  }
  private say(by: number, at: { x: number; y: number; z: number }, why: Why): void {
    this.world.emit({ k: 'snap', p: by, ...this.c(at), why: SNAP_WHYS.indexOf(why) });
  }
  rows(): RopeRow[] {
    const c = (n: number) => round(n * 100);
    const ends = (e: End, o: Grip | null): RopeEnd => {
      const g = e.now ?? { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mass: Infinity };
      const share = o ? part(g, o) : 1;
      return [ANCHOR_KINDS.indexOf(e.at.kind), e.at.id, c(g.x), c(g.y), c(g.z), c(g.vx), c(g.vy), c(g.vz), round(share * 100)];
    };
    const flying = (s: Shot, back = 0): RopeEnd => [0, 0, c(s.x - s.vx * back), c(s.y - s.vy * back), c(s.z - s.vz * back), c(s.vx), c(s.vy), c(s.vz), 0];
    return [
      ...this.ties.map((t): RopeRow => [t.id, t.by, t.reel?.ledge ? 3 : 2, round(t.left * 1000), c(t.rest), round(t.taut * 100), ends(t.a, t.b.now), ends(t.b, t.a.now)]),
      ...this.shots.map((s): RopeRow => [s.id, s.by, s.first ? 1 : 0, 0, 200, 0, s.first ? ends(s.first, null) : flying(s), s.first ? flying(s) : flying(s, 0.03)]),
    ];
  }
}
