import { TICK_DT, TICK_HZ } from '../../constants.ts';
import type { ShowRow } from '../round.ts';
import { makeRng, type Rng } from '../rng.ts';
import { NOBODY } from './causes.ts';
import type { ChaosWorld, Fighter, Thing } from './world.ts';

const { sin, cos, hypot, max, min, abs, PI } = Math;
const DT = TICK_DT;
const c100 = (n: number) => Math.round(n * 100);

/**
 * The big ones. Once or twice a round, at a time nobody can count on, something
 * happens to everybody at once, on any map. Each says so first, says where, and
 * can be got out of the way of. After that it is the usual rules: whatever falls
 * can be batted away, whoever does that owns it, and a roof is a roof.
 */
export const SHOW_IDS = ['geese', 'laser', 'pigeons', 'parcel', 'slipper'] as const;
export type ShowId = (typeof SHOW_IDS)[number];
export const SHOWS: Record<ShowId, { title: string; /** What to do about it, for under the clock. */ aim: string; warn: number; lasts: number; weight: number }> = {
  geese: { title: 'Goose air strike', aim: 'Geese. Get off the line', warn: 3, lasts: 0, weight: 10 },
  laser: { title: 'Somebody has aimed the laser show', aim: 'It cannot see through a roof', warn: 2.8, lasts: 9, weight: 10 },
  pigeons: { title: 'Zombie pigeons', aim: 'Zombie pigeons. They carry change', warn: 2.4, lasts: 22, weight: 10 },
  parcel: { title: 'Care package', aim: 'Break the care package open', warn: 3, lasts: 38, weight: 9 },
  slipper: { title: 'You woke his mother', aim: 'Keep moving', warn: 2.4, lasts: 0, weight: 10 },
};
export const showOf = (row: ShowRow): ShowId => SHOW_IDS[row[0]]!;

/** Five of them, in a V, twice. */
export const FLOCK = { n: 5, high: 9.5, speed: 15, wide: 1.55, back: 1.15, apart: 5.2, passes: 2, again: 1.9 } as const;
/** From this far one side of the middle to this far the other. */
export const reachOf = (map: { w: number; d: number }): number => hypot(map.w, map.d) / 2 + 7;
/** Where goose `i` is, `t` seconds into a pass over x, y at angle a. */
export function gooseAt(map: { w: number; d: number }, x: number, y: number, a: number, i: number, t: number): { x: number; y: number } {
  const off = i - (FLOCK.n - 1) / 2;
  const s = -reachOf(map) + FLOCK.speed * t - abs(off) * FLOCK.back;
  return { x: x + cos(a) * s - sin(a) * off * FLOCK.wide, y: y + sin(a) * s + cos(a) * off * FLOCK.wide };
}
export const LASER = { r: 1.15, speed: 3.3, hit: 13 } as const;
export const SLIPPER = { stomps: 5, track: 1.5, lock: 0.38, down: 0.45, long: 2.5, wide: 1.25, far: 5 } as const;
const FLOCK_OF_THE_DEAD = { most: 11, total: 18, every: 0.6 } as const;

interface Show {
  id: ShowId;
  /** 0 on its way, 1 happening. */
  stage: 0 | 1;
  /** Seconds left in this stage. */
  t: number;
  /** Seconds since it started happening. */
  on: number;
  x: number;
  y: number;
  a: number;
  n: number;
  cause: number;
  /** Whatever this one needs to remember. */
  owl: number;
  thing: number;
  next: number;
  dropped: Set<string>;
}

export class Shows {
  now: Show | null = null;
  /** When, in ticks, and what. */
  readonly bill: Array<{ at: number; id: ShowId }> = [];
  private readonly rng: Rng;

  constructor(private readonly world: ChaosWorld, seed: number) {
    // A stream of its own, so that what falls out of the sky does not change what falls out of a vending machine.
    this.rng = makeRng(seed ^ 0x5e0b);
  }

  /** Decide, before anybody arrives, what kind of night it is going to be. */
  plan(seconds: number, shows: number): void {
    const n = min(SHOW_IDS.length, Math.round((shows * min(180, seconds)) / 120 + 0.001) || (shows > 0 ? 1 : 0));
    const left = [...SHOW_IDS];
    this.bill.length = 0;
    // Never in the first moments, and never so late that nobody lives to talk about it.
    const [from, to] = [0.16, 0.82];
    for (let i = 0; i < n; i++) {
      let roll = this.rng() * left.reduce((k, id) => k + SHOWS[id].weight, 0);
      const id = left.find((q) => (roll -= SHOWS[q].weight) < 0) ?? left[0]!;
      left.splice(left.indexOf(id), 1);
      this.bill.push({ at: Math.round(seconds * TICK_HZ * (from + ((i + 0.1 + this.rng() * 0.8) / n) * (to - from))), id });
    }
  }

  /** Whoever is winning, about half the time. It is hard not to notice them. */
  private somebody(): Fighter | null {
    const all = this.world.living().filter((f) => f.safe <= 0);
    return all[Math.floor(this.rng() * all.length)] ?? this.world.living()[0] ?? null;
  }
  private inside(x: number, y: number, by = 0.8): { x: number; y: number } {
    const { map } = this.world;
    return { x: max(by, min(map.w - by, x)), y: max(by, min(map.d - by, y)) };
  }
  private say(s: number, at: { x: number; y: number; z?: number }, n = 0): void {
    this.world.emit({ k: 'show', id: this.now!.id, s, x: c100(at.x), y: c100(at.y), z: c100(at.z ?? 0), n });
  }

  start(id: ShowId, blame: number = NOBODY): void {
    if (this.now) return;
    const { world } = this;
    const f = this.somebody();
    const at = this.inside(f?.body.x ?? world.map.w / 2, f?.body.y ?? world.map.d / 2, 1.2);
    this.now = {
      id, stage: 0, t: SHOWS[id].warn, on: 0, ...at, a: this.rng() * PI * 2, n: 0, cause: world.note('event', id, NOBODY, blame), owl: f?.slot ?? NOBODY, thing: NOBODY, next: 0, dropped: new Set(),
    };
    if (id === 'parcel') {
      const spot = world.freeSpot(1.1, 4);
      if (spot) [this.now.x, this.now.y] = spot;
    }
    this.say(0, this.now);
  }

  step(): void {
    const { world } = this;
    if (!this.now) {
      const due = this.bill[0];
      if (!due || world.tick < due.at) return;
      this.bill.shift();
      this.start(due.id);
      return;
    }
    const s = this.now;
    s.t -= DT;
    if (s.stage === 0) {
      if (s.t > 0) return;
      s.stage = 1;
      s.t = SHOWS[s.id].lasts;
      this.say(1, s);
      if (s.id === 'geese') this.pass(s);
      if (s.id === 'slipper') this.sight(s);
      if (s.id === 'parcel') this.deliver(s);
      return;
    }
    s.on += DT;
    switch (s.id) {
      case 'geese':
        return this.stepGeese(s);
      case 'laser':
        return this.stepLaser(s);
      case 'pigeons':
        return this.stepPigeons(s);
      case 'parcel':
        return this.stepParcel(s);
      case 'slipper':
        return this.stepSlipper(s);
    }
  }
  private end(): void {
    const s = this.now!;
    this.say(3, s);
    this.now = null;
  }

  /* ---------- geese ---------- */

  private pass(s: Show): void {
    s.t = (reachOf(this.world.map) * 2) / FLOCK.speed + 0.8;
    s.on = 0;
    s.dropped.clear();
  }
  private stepGeese(s: Show): void {
    const { world } = this;
    const { map } = world;
    // Between passes they are turning round, somewhere over the next street, and complaining about it.
    if (s.next > 0) {
      s.next -= DT;
      if (s.next <= 0) this.pass(s);
      return;
    }
    for (let i = 0; i < FLOCK.n; i++) {
      const g = gooseAt(map, s.x, s.y, s.a, i, s.on);
      // It keeps going forwards on the way down, so it is let go early.
      const [lx, ly] = [g.x + cos(s.a) * 4.2, g.y + sin(s.a) * 4.2];
      if (lx < 0.4 || ly < 0.4 || lx > map.w - 0.4 || ly > map.d - 0.4) continue;
      const k = Math.floor((FLOCK.speed * s.on + (i % 2) * FLOCK.apart * 0.5) / FLOCK.apart);
      const key = `${i} ${k}`;
      if (s.dropped.has(key)) continue;
      s.dropped.add(key);
      const e = world.spawn('egg', max(0.5, g.x), max(0.5, g.y), FLOCK.high, s.cause);
      if (e) Object.assign(e, { vx: cos(s.a) * 4.7, vy: sin(s.a) * 4.7, vz: -1, dirty: true });
    }
    if (s.t > 0) return;
    if (++s.n >= FLOCK.passes) return this.end();
    const f = this.somebody();
    if (f) Object.assign(s, this.inside(f.body.x, f.body.y));
    s.a += PI / 2 + (this.rng() - 0.5) * 0.9;
    s.next = FLOCK.again;
    this.say(2, s, s.n);
  }

  /* ---------- the laser ---------- */

  private stepLaser(s: Show): void {
    const { world } = this;
    if (s.t <= 0) return this.end();
    // Whoever is nearest, and it is only slightly slower than they are.
    const f = world.closest(s.x, s.y);
    if (f) {
      const [dx, dy] = [f.body.x - s.x, f.body.y - s.y];
      const d = hypot(dx, dy);
      const v = min(d, LASER.speed * (0.7 + 0.5 * min(1, s.on / 5)) * DT);
      if (d > 0.05) Object.assign(s, this.inside(s.x + (dx / d) * v, s.y + (dy / d) * v, 0.3));
    }
    if (world.tick % 5) return;
    for (const o of world.living()) {
      const [dx, dy] = [o.body.x - s.x, o.body.y - s.y];
      if (hypot(dx, dy) > LASER.r + 0.3 || this.covered(o.body)) continue;
      const cause = world.note('burn', 'laser', NOBODY, s.cause, 'owl', o.slot);
      world.hurt(o, { amount: LASER.hit, kind: 'burn', cause, dx: dx || 0.01, dy, knock: 8, lift: 12.5, stun: 0.25, key: 'laser' });
    }
    const top = world.floorAt(s.x, s.y, 99);
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.spec.slab || t.kind === 'van' || !world.near(t, s.x, s.y, LASER.r) || t.z < top - 0.6) continue;
      if (!t.fixed && !t.drive) Object.assign(t, { vz: max(t.vz, 5 / Math.sqrt(max(1, t.spec.mass))), cause: s.cause, dirty: true });
      world.block.ignite(t, s.cause);
      world.punish(t, 9, world.note('burn', 'laser', NOBODY, s.cause, t.kind));
    }
    if (world.tick % 20 === 0) world.addZone('fire', s.x, s.y, 0.65, 2.4, s.cause, top);
  }
  /** Is there anything between this and the sky? */
  private covered(b: { x: number; y: number; z: number }): boolean {
    return this.world.floorAt(b.x, b.y, 99) > b.z + 1;
  }

  /* ---------- pigeons ---------- */

  private flock(): Thing[] {
    return [...this.world.things.values()].filter((t) => t.kind === 'pigeon');
  }
  private stepPigeons(s: Show): void {
    const { world, rng } = this;
    s.next -= DT;
    const about = this.flock();
    if (s.next <= 0 && s.n < FLOCK_OF_THE_DEAD.total && about.length < FLOCK_OF_THE_DEAD.most && s.t > 4) {
      s.next = FLOCK_OF_THE_DEAD.every;
      // Up out of the drains, mostly. The rest were under the paving all along.
      const holes = world.map.holes;
      const hole = rng() < 0.6 && holes.length ? holes[Math.floor(rng() * holes.length)]! : null;
      const spot = hole ? [hole[0], hole[1], hole[2] ?? 0] as const : world.freeSpot(0.4, 3);
      if (spot) {
        // The tenth one is somebody's fault.
        const big = s.n === 9;
        const t = world.spawn('pigeon', spot[0], spot[1], spot[2] + 0.05, s.cause);
        if (t) {
          const a = rng() * PI * 2;
          if (big) Object.assign(t, { mut: 'giant', hp: t.hp * 7 });
          Object.assign(t, { legs: 1, vx: cos(a) * 3, vy: sin(a) * 3, vz: 8, loot: big ? 9 : rng() < 0.6 ? 1 : 2, dirty: true });
          s.n++;
          this.say(2, { x: t.x, y: t.y, z: t.z }, big ? 1 : 0);
        }
      }
    }
    if (s.t > 0 && !(s.n >= FLOCK_OF_THE_DEAD.total && !about.length)) return;
    // Somebody has opened the curtains.
    for (const t of about) world.crumble(t);
    this.end();
  }

  /* ---------- the care package ---------- */

  private deliver(s: Show): void {
    const { world } = this;
    const t = world.spawn('parcel', s.x, s.y, world.floorAt(s.x, s.y, 99) + 14, s.cause);
    if (t) s.thing = t.id;
  }
  private stepParcel(s: Show): void {
    const { world } = this;
    const t = world.things.get(s.thing);
    if (!t) return this.end();
    // A bat sends it a couple of tiles, and it is too good to lose over the side.
    const at = this.inside(t.x, t.y, 1);
    if (at.x !== t.x) Object.assign(t, { x: at.x, vx: (Math.sign(at.x - t.x) * abs(t.vx)) / 2, dirty: true });
    if (at.y !== t.y) Object.assign(t, { y: at.y, vy: (Math.sign(at.y - t.y) * abs(t.vy)) / 2, dirty: true });
    Object.assign(s, at);
    // Nobody wanted it. It opens itself, out of embarrassment.
    if (s.t <= 0) world.punish(t, 9999, s.cause);
  }

  /* ---------- the slipper ---------- */

  private sight(s: Show): void {
    const f = this.somebody();
    s.owl = f?.slot ?? NOBODY;
    if (f) Object.assign(s, this.inside(f.body.x, f.body.y));
    s.a = this.rng() * PI * 2;
    s.t = SLIPPER.track + SLIPPER.lock;
    s.next = 0;
  }
  private stepSlipper(s: Show): void {
    const { world } = this;
    if (s.next > 0) {
      // It is down. It is thinking about what you have done.
      s.next -= DT;
      if (s.next > 0) return;
      if (++s.n >= SLIPPER.stomps) return this.end();
      return this.sight(s);
    }
    const f = world.fighters.get(s.owl);
    if (s.t > SLIPPER.lock && f && world.active(f)) {
      const to = this.inside(f.body.x + f.body.vx * 0.12, f.body.y + f.body.vy * 0.12);
      s.x += (to.x - s.x) * min(1, DT * 7);
      s.y += (to.y - s.y) * min(1, DT * 7);
    }
    if (s.t > 0) return;
    s.next = SLIPPER.down;
    this.slam(s);
  }
  private slam(s: Show): void {
    const { world } = this;
    const z = world.floorAt(s.x, s.y, 99);
    this.say(2, { x: s.x, y: s.y, z }, c100(s.a));
    world.block.noise(s.x, s.y, 2, s.cause);
    if (z < 1) world.block.jolt(s.x, s.y, 2.4, s.cause);
    world.mascot.shake(s.x, s.y, 60, s.cause);
    /** How far under the sole a place is: 1 is the edge of it. */
    const under = (x: number, y: number, r: number) => {
      const [dx, dy] = [x - s.x, y - s.y];
      return hypot((dx * cos(s.a) + dy * sin(s.a)) / (SLIPPER.long + r), (dy * cos(s.a) - dx * sin(s.a)) / (SLIPPER.wide + r));
    };
    for (const o of world.living()) {
      const [dx, dy] = [o.body.x - s.x, o.body.y - s.y];
      const d = hypot(dx, dy);
      if (d > SLIPPER.far || abs(o.body.z - z) > 1.7 || o.body.z < z - 0.6) continue;
      const cause = world.note('hit', 'slipper', NOBODY, s.cause, 'owl', o.slot);
      if (under(o.body.x, o.body.y, 0.25) < 1) world.hurt(o, { amount: 78, kind: 'crush', cause, dx: dx || 0.01, dy, knock: 5, lift: 7, stun: 0.9, key: 'slipper' });
      else {
        const k = 1 - d / (SLIPPER.far + 1.2);
        world.hurt(o, { amount: 6 + 10 * k, kind: 'blast', cause, dx, dy, knock: 6 + 9 * k, lift: 9 + 9 * k, stun: 0.45, key: 'slipper' });
      }
    }
    for (const t of [...world.things.values()]) {
      const d = hypot(t.x - s.x, t.y - s.y);
      if (t.held >= 0 || t.spec.slab || d > SLIPPER.far || abs(t.z - z) > 1.7) continue;
      const cause = world.note('hit', 'slipper', NOBODY, s.cause, t.kind);
      if (!t.fixed && t.kind !== 'van') Object.assign(t, { vz: max(t.vz, (13 * (1 - d / (SLIPPER.far + 2))) / Math.sqrt(max(1, t.spec.mass * 0.6))), cause, dirty: true });
      if (under(t.x, t.y, t.spec.radius * 0.6) < 1) world.punish(t, 70, cause);
    }
  }

  /** One row while there is anything to say, in every snapshot. */
  row(): ShowRow | null {
    const s = this.now;
    if (!s) return null;
    const waiting = s.next > 0 && (s.id === 'geese' || s.id === 'slipper');
    return [SHOW_IDS.indexOf(s.id), waiting ? 2 : s.stage, Math.round(max(0, waiting ? s.next : s.t) * 1000), c100(s.x), c100(s.y), c100(s.a % (PI * 2)), s.n, Math.round(s.on * 1000)];
  }
}
