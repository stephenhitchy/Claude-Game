import { TICK_DT, TICK_HZ } from '../../constants.ts';
import { aloft, BODY_RADIUS, boost, CLING, fizzed, fizzWay, height, type Input } from '../movement.ts';
import { floorBetween } from '../ground.ts';
import { NOBODY } from './causes.ts';
import { ROOTED } from './things.ts';
import { weapon, weaponCode, type WeaponId, type WeaponSpec } from './weapons.ts';
import { rectOf, tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const DT = TICK_DT;
const { cos, sin, hypot, max, min, atan2, sqrt } = Math;
const c100 = (n: number) => Math.round(n * 100);

/** Heavier than this needs an energy drink. */
const LIFT = 2.4;
const LIFT_BIG = 42;
const ARMS = 1.15;
/** How high things are carried, and how far off the floor things float. */
const OVERHEAD = 1.5;
const CEILING = { owl: 3.1, thing: 4.7 };
export const FLOAT = { owl: 3.2, thing: 3.8 };
export const BIG = { seconds: 7, scale: 1.45 };
const WATCHING = 9;
const FLOP = 2.1;
/** Fallen this far, a belly flop starts to matter. This much farther, it matters as much as it ever will. */
const FLOP_FROM = 0.7;
const FLOP_FULL = 2.6;
/** Seconds before the same owl can do that again, and how long one that missed stays down. */
const FLOP_REST = 1.3;
/** Ticks before the same two can do that again. Once is funny. For ever is a draw. */
const STALEMATE = 75;
/** One bar of the song. */
export const BEAT = 0.5;
const DANCE = 1.6;
const SWEATY = 4;

/**
 * Everything an owl can do to the street besides hitting it. No trick knows
 * what it is being done to. Balloons lift whatever they are tied to; what a car
 * does when it comes down again is up to the car.
 */
export class Tricks {
  constructor(private readonly world: ChaosWorld) {}

  /* ---------- picking things up ---------- */

  /** Can this be ripped out of the ground? */
  private rooted(t: Thing): boolean {
    return t.fixed && !t.broken && ROOTED.has(t.kind);
  }
  uproot(t: Thing, cause: number): void {
    const { world } = this;
    if (t.drive) world.derail(t, cause);
    if (t.kind === 'sign' && t.fixed) return world.punish(t, 99, cause);
    t.cause = cause;
    t.dirty = true;
    if (!t.fixed) return;
    t.fixed = false;
    t.a = 0;
    world.rebuildSolids();
    world.clank(t, 12);
  }
  /** Something that used to be bolted down has stopped moving. It lives here now. */
  settle(t: Thing): void {
    if (t.fixed || t.broken || !ROOTED.has(t.kind) || t.alive > 0 || t.float > 0 || t.held >= 0) return;
    const { map } = this.world;
    if (t.x > map.w || t.y > map.d) return;
    t.fixed = true;
    t.a = 0;
    t.dirty = true;
    this.world.rebuildSolids();
  }

  lift(f: Fighter): boolean {
    const { world } = this;
    let best: Thing | null = null;
    let near = ARMS + (f.big > 0 ? 0.6 : 0);
    const strong = f.big > 0 ? LIFT_BIG : LIFT;
    for (const t of world.things.values()) {
      if (t.held >= 0 || t.drive || Math.abs(t.z - f.body.z) > 1 || t.spec.slab || t.spec.mass > strong || t.flight > 0 || t.kind === 'statue' || t.kind === 'van' || t.kind === 'bouncer') continue;
      // A weapon is for using, and there is a button for that. It is this one, and it has already been asked (`grab` in world.ts).
      if (world.rules.arcade && t.spec.weapon) continue;
      if (t.fixed && !(f.big > 0 && this.rooted(t))) continue;
      if (t.broken && t.fixed) continue;
      const box = rectOf(t);
      const half = t.fixed && box ? max(box.w, box.d) / 2 : t.spec.radius * 0.5;
      const d = hypot(t.x - f.body.x, t.y - f.body.y) - half;
      if (d < near && world.reaches(f, t)) [near, best] = [d, t];
    }
    if (!best) return false;
    this.uproot(best, world.note('kick', best.kind, f.slot, world.causes.get(best.cause) ? best.cause : NOBODY));
    this.take(f, best);
    f.decision = `carrying ${best.spec.a} about`;
    return true;
  }
  private take(f: Fighter, t: Thing): void {
    f.carry = t.id;
    f.swing = null;
    t.held = f.slot;
    t.alive = 0;
    t.vx = t.vy = t.vz = 0;
    t.dirty = true;
    t.cool = 1.3;
    f.cool = max(f.cool, 0.2);
  }
  carried(f: Fighter): Thing | null {
    if (f.carry < 0) return null;
    const t = this.world.things.get(f.carry);
    if (t && t.held === f.slot) return t;
    f.carry = -1;
    return null;
  }
  /** Let go, without meaning anything by it. */
  release(f: Fighter): void {
    const t = this.carried(f);
    f.carry = -1;
    if (!t) return;
    t.held = -1;
    t.vx = f.body.vx * 0.5;
    t.vy = f.body.vy * 0.5;
    t.vz = 1.5;
    t.grace = 0.3;
    t.graceSlot = f.slot;
    t.dirty = true;
  }
  hurl(f: Fighter): void {
    const { world } = this;
    const t = this.carried(f);
    if (!t) return;
    f.carry = -1;
    const m = t.spec.mass;
    const v = min(24, min(21, 15.5 / m ** 0.32) * (f.big > 0 ? 3 : 1)) * world.chaos.projectileSpeed;
    t.held = -1;
    t.x = f.body.x + cos(f.aim) * 0.6;
    t.y = f.body.y + sin(f.aim) * 0.6;
    t.z = f.body.z + 1;
    t.vx = cos(f.aim) * v + f.body.vx * 0.25;
    t.vy = sin(f.aim) * v + f.body.vy * 0.25;
    t.vz = this.pitch(f, v, undefined, 1) ?? 2.6;
    t.grace = 0.35;
    t.graceSlot = f.slot;
    t.cause = world.note('throw', t.kind, f.slot, world.causes.get(t.cause) && t.fuse > 0 ? t.cause : NOBODY);
    t.dirty = true;
    f.cool = 0.45;
    f.safe = 0;
    f.stats.hurled++;
    f.decision = `throwing ${t.spec.a} at somebody`;
    world.emit({ k: 'toss', p: f.slot, w: 0, id: t.id });
  }

  /**
   * How hard up or down to throw, when the nearest person that way is on another
   * floor. Nobody can point a mouse at a height, so this points for them.
   */
  pitch(f: Fighter, v: number, g = this.world.gravity, from = 0.6): number | null {
    const { world } = this;
    let near = 9;
    let up: number | null = null;
    for (const o of world.living()) {
      if (o === f) continue;
      const [dx, dy, dz] = [o.body.x - f.body.x, o.body.y - f.body.y, o.body.z - f.body.z];
      const d = hypot(dx, dy);
      if (d >= near || Math.abs(dz) < 0.7 || cos(atan2(dy, dx) - f.aim) < 0.94) continue;
      near = d;
      // It leaves from in front of them, `from` above their feet, and should arrive at a chest.
      const t = max(0.1, (d - 0.6) / max(4, v));
      up = max(-16, min(12, (dz + 0.5 - from + 0.5 * g * t * t) / t));
    }
    return up;
  }

  /** A thing over somebody's head, for one tick. */
  ride(t: Thing): void {
    const { world } = this;
    const f = world.fighters.get(t.held);
    if (!f || !world.active(f) || f.carry !== t.id) {
      t.held = -1;
      t.dirty = true;
      return;
    }
    t.x = f.body.x;
    t.y = f.body.y;
    t.z = f.body.z + OVERHEAD * (f.big > 0 ? BIG.scale : 1);
    t.vx = t.vy = t.vz = 0;
    t.dirty = true;
    t.cool = max(0, t.cool - DT);
    if (t.kind === 'raccoon' && t.cool <= 0) {
      // It has thought about it.
      const cause = world.note('bite', 'raccoon', NOBODY, t.cause);
      this.release(f);
      world.hurt(f, { amount: 14, kind: 'bite', cause, dx: 0.1, dy: 0, knock: 2, lift: 4, stun: 0.3, key: `r${t.id}` });
    }
  }

  /* ---------- weapons ---------- */

  /** Whatever is in front of `f`, best first: somebody, then something. */
  inFront(f: Fighter, w: WeaponSpec, alive: boolean): { owl: Fighter | null; thing: Thing | null } {
    const { world } = this;
    let owl: Fighter | null = null;
    let thing: Thing | null = null;
    let [no, nt] = [Infinity, Infinity];
    if (!alive) for (const o of world.living()) {
      if (o === f || o.safe > 0 || Math.abs(o.body.z - f.body.z) > 1.7 || !world.inArc(f, o.body.x, o.body.y, BODY_RADIUS, w.range, w.arc) || !world.reaches(f, o.body)) continue;
      const d = hypot(o.body.x - f.body.x, o.body.y - f.body.y);
      if (d < no) [no, owl] = [d, o];
    }
    for (const t of world.things.values()) {
      if (t.held >= 0 || t.broken || t.spec.slab || t.z - f.body.z > 2.6 || t.z + tallOf(t) < f.body.z - 0.3 || t.spec.weapon || t.kind === 'window' || t.kind === 'peel' || t.kind === 'raccoon' || t.alive > 0) continue;
      if (t.fixed ? !this.rooted(t) && t.kind !== 'sign' && t.kind !== 'bouncer' : t.kind === 'statue' || t.kind === 'van') continue;
      if (!world.inArcThing(f, t, w.range, w.arc)) continue;
      const d = hypot(t.x - f.body.x, t.y - f.body.y);
      if (d < nt) [nt, thing] = [d, t];
    }
    return { owl, thing };
  }

  /** Put something on whatever is in front. Returns whether anything was. */
  stick(f: Fighter, w: WeaponSpec): boolean {
    const { world } = this;
    const { owl, thing } = this.inFront(f, w, w.id === 'eyes');
    const act = world.note('swing', w.id, f.slot, NOBODY);
    f.stats.swings++;
    if (!owl && !thing) return false;
    f.stats.hits++;
    if (thing?.kind === 'bouncer' && !owl) {
      // He is not a party person.
      world.punish(thing, 30, act);
      return true;
    }
    if (w.id === 'eyes') this.wake(thing!, f.slot, act);
    else if (owl) this.floatOwl(owl, act, w);
    else this.floatThing(thing!, act, f.aim);
    f.decision = w.id === 'eyes' ? `putting eyes on ${thing!.spec.a}` : 'tying balloons to things';
    return true;
  }

  private floatOwl(o: Fighter, act: number, w: WeaponSpec): void {
    const { world } = this;
    // Tied to somebody in a shopping cart, they are tied to a shopping cart.
    const on = world.rides.of(o);
    if (on) return this.floatThing(on, act, o.aim, 0);
    const cause = world.note('hit', 'balloons', NOBODY, act, 'owl', o.slot);
    if (!world.hurt(o, { amount: w.damage, kind: w.kind, cause, dx: 1, dy: 0, knock: 0, lift: 6, stun: 0, key: `f${o.slot}` })) return;
    if (o.dead > 0) return;
    this.release(o);
    world.emit({ k: 'fx', id: 'balloons', p: o.slot, x: c100(o.body.x), y: c100(o.body.y), z: c100(o.body.z) });
    o.float = FLOAT.owl;
    o.body.hop = false;
    o.thrown = cause;
  }
  floatThing(t: Thing, act: number, aim: number, drift = 1.1): void {
    const cause = this.world.note('hit', 'balloons', NOBODY, act, t.kind);
    // Whoever is standing on it is coming too.
    const top = t.z + tallOf(t);
    const on = t.fixed && t.spec.mass >= 5 ? this.world.living().filter((f) => f.aboard < 0 && Math.abs(f.body.z - top) < 0.2 && !aloft(f.body) && this.world.near(t, f.body.x, f.body.y, 0.15)) : [];
    this.uproot(t, cause);
    this.world.emit({ k: 'fx', id: 'balloons', x: c100(t.x), y: c100(t.y), z: c100(t.z) });
    t.float = FLOAT.thing;
    // Whichever way the wind was blowing, which is the way you were facing. Something already going somewhere is still going there.
    if (hypot(t.vx, t.vy) < 1.5) {
      t.vx = cos(aim) * drift;
      t.vy = sin(aim) * drift;
    }
    for (const f of on) this.world.rides.board(f, t);
  }
  /** Tied to yourself, or to what you are in, or to the car you are standing on. */
  ascend(f: Fighter): boolean {
    const { world } = this;
    const act = world.note('swing', 'balloons', f.slot, NOBODY);
    f.stats.swings++;
    f.decision = 'leaving by balloon';
    const t = world.rides.of(f) ?? world.rides.under(f);
    if (t) {
      this.floatThing(t, act, f.aim, 0.6);
      return true;
    }
    if (f.float > 0) return false;
    f.float = FLOAT.owl;
    // On purpose, so still in charge, and not over the railing.
    f.body.hop = true;
    world.emit({ k: 'fx', id: 'balloons', p: f.slot, x: c100(f.body.x), y: c100(f.body.y), z: c100(f.body.z) });
    return true;
  }

  /** The cap is off, and you have not let go. */
  cling(f: Fighter): void {
    const { world } = this;
    f.fizz = CLING.seconds;
    f.fizzing = world.note('dash', 'soda', f.slot, NOBODY);
    f.stats.swings++;
    f.decision = 'holding on to a bottle';
    f.body.dash = 0;
    if (f.aboard < 0) f.body.vz = max(f.body.vz, CLING.up);
    f.body.hop = true;
    world.emit({ k: 'act', s: 'cling', w: weaponCode('soda'), p: f.slot, x: c100(f.body.x), y: c100(f.body.y), z: c100(f.body.z) });
    world.useUp(f);
  }
  /** One tick of that. Pushes whatever they are in, if they are in something. */
  propel(f: Fighter): void {
    if (f.fizz <= 0) return;
    const { world } = this;
    const b = f.body;
    f.fizz = max(0, f.fizz - DT);
    if (b.stun > 0) f.fizz = 0;
    const a = fizzWay(f.aim, world.tick, f.slot);
    const t = world.rides.of(f);
    if (t) {
      t.vx += cos(a) * CLING.push * DT;
      t.vy += sin(a) * CLING.push * DT;
      t.cause = world.causes.get(t.cause) ? t.cause : f.fizzing;
      t.dirty = true;
    } else fizzed(b, a, f.fizz, world.gravity, DT);
    if (Math.floor(f.fizz * 14) !== Math.floor((f.fizz + DT) * 14)) world.emit({ k: 'spray', x: c100(b.x - cos(a) * 0.4), y: c100(b.y - sin(a) * 0.4) });
    if (f.fizz <= 0) world.addZone('puddle', b.x, b.y, 0.9, 7, f.fizzing, b.floor);
  }

  /** It has eyes. Nothing good follows. */
  wake(t: Thing, owner: number, act: number): void {
    this.uproot(t, act);
    this.world.emit({ k: 'fx', id: 'eyes', p: owner, x: c100(t.x), y: c100(t.y), z: c100(t.z) });
    t.alive = WATCHING;
    t.master = owner;
    t.cool = 0.5;
    if (Number.isFinite(t.ttl)) t.ttl = max(t.ttl, WATCHING + 3);
    // It has something to live for now.
    t.hp = max(t.hp, 110);
  }
  /** One tick in the life of a vending machine. */
  prowl(t: Thing): void {
    const { world } = this;
    t.alive -= DT;
    t.dirty = true;
    t.graceSlot = t.master;
    t.grace = 0.2;
    if (t.alive <= 0) {
      t.alive = 0;
      return;
    }
    const f = world.closest(t.x, t.y, (o) => o.slot !== t.master);
    if (t.z > t.floor + 0.05 || !f) return;
    const m = t.spec.mass;
    const speed = m > 8 ? 4.4 : 5.6;
    const a = atan2(f.body.y - t.y, f.body.x - t.x);
    t.vx = cos(a) * speed;
    t.vy = sin(a) * speed;
    const up = f.body.z - t.z;
    if (t.spec.wheels) {
      // Wheels do not hop. They come round again, and take people with them.
      const now = atan2(t.vy, t.vx);
      const v = max(3, min(8.5, hypot(t.vx, t.vy) + 9 * DT));
      const go = hypot(t.vx, t.vy) < 1 ? a : now + max(-2.6 * DT, min(2.6 * DT, atan2(sin(a - now), cos(a - now))));
      t.vx = cos(go) * v;
      t.vy = sin(go) * v;
      return;
    }
    // They have no legs. They manage. Upstairs takes more managing.
    t.vz = up > 0.6 ? 8.6 : m > 8 ? 4 : 5;
    const reach = min(t.spec.radius, 1.1) + BODY_RADIUS + 0.45;
    if (t.cool > 0 || hypot(f.body.x - t.x, f.body.y - t.y) > reach || Math.abs(f.body.z - t.z) > 1.3) return;
    t.cool = 0.95;
    const cause = world.note('bite', t.kind, NOBODY, t.cause);
    // Whatever it was before it had eyes, it still is.
    const live = t.spec.onBreak === 'sparks';
    const wet = t.spec.onBreak === 'geyser';
    if (world.hurt(f, { amount: min(32, 13 + m * 0.45), kind: live ? 'shock' : m > 8 ? 'crush' : 'bite', cause, dx: cos(a), dy: sin(a), knock: 14, lift: wet ? 15 : 9, stun: 0.4, key: `e${t.id}` })) {
      if (live) world.emit({ k: 'zap', p: f.slot });
      if (wet) {
        world.emit({ k: 'spray', x: c100(t.x), y: c100(t.y) });
        world.addZone('puddle', t.x, t.y, 1.1, 8, cause, t.floor);
      }
      if (t.spec.alarm) world.block.offend(t, cause);
    }
    if (t.spec.holds) world.block.shake(t, cause);
  }

  /** One held note. */
  blare(f: Fighter, w: WeaponSpec): boolean {
    const { world } = this;
    const act = world.note('swing', w.id, f.slot, NOBODY);
    f.stats.swings++;
    f.decision = 'singing in public';
    world.emit({ k: 'blare', p: f.slot, a: c100(f.aim) });
    world.block.noise(f.body.x, f.body.y, 5, act);
    const [dx, dy] = [cos(f.aim), sin(f.aim)];
    let heard = false;
    for (const o of world.living()) {
      if (o === f || Math.abs(o.body.z - f.body.z) > 3.4 || !world.reaches(f, o.body) || !world.inArc(f, o.body.x, o.body.y, BODY_RADIUS, w.range, w.arc)) continue;
      const k = 1 - 0.6 * min(1, hypot(o.body.x - f.body.x, o.body.y - f.body.y) / w.range);
      const cause = world.note('hit', w.id, NOBODY, act, 'owl', o.slot);
      if (world.hurt(o, { amount: w.damage, kind: 'wall', cause, dx, dy, knock: w.knockback * k, lift: w.lift * k, stun: w.stun, key: `v${f.slot}` })) heard = true;
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.id === f.aboard || t.z > f.body.z + 3.4 || t.z + tallOf(t) < f.body.z - 1 || !world.inArcThing(f, t, w.range, w.arc)) continue;
      const cause = world.note('hit', w.id, NOBODY, act, t.kind);
      // Glass, wherever the map has put it, and anything that was already nervous.
      if (t.spec.alarm) world.block.offend(t, cause);
      if (t.spec.onBreak === 'glass' || t.placed?.look === 'glass') world.punish(t, 99, cause);
      else if (t.fixed) world.punish(t, 9, cause);
      else {
        if (t.drive) world.derail(t, cause, dx, dy);
        const v = w.shove / sqrt(t.spec.mass);
        t.vx += dx * v;
        t.vy += dy * v;
        t.vz = max(t.vz, 4);
        t.cause = cause;
        t.graceSlot = f.slot;
        t.grace = 0.4;
        t.dirty = true;
      }
    }
    // Fire goes where it is told, like everybody else.
    for (const z of world.zones) {
      if (z.kind !== 'fire' || Math.abs(z.z - f.body.z) > 1 || !world.inArc(f, z.x, z.y, z.r, w.range, w.arc)) continue;
      z.x = max(0.5, min(world.map.w - 0.5, z.x + dx * 2.6));
      z.y = max(0.5, min(world.map.d - 0.5, z.y + dy * 2.6));
      z.cause = world.note('hit', w.id, NOBODY, act);
      world.zonesChanged();
    }
    world.machines.sung(f, w.range, w.arc, act);
    // It is a very long note. On wheels, it is transport.
    world.rides.recoil(f, f.aim, 22);
    if (heard) f.stats.hits++;
    return true;
  }

  /** The cap is off. It has no plan. */
  fizz(t: Thing): void {
    const { world } = this;
    t.rocket -= DT;
    t.flight = max(t.flight, 0.2);
    if (t.rocket <= 0) {
      t.flight = 0;
      const cause = t.cause;
      world.emit({ k: 'spray', x: c100(t.x), y: c100(t.y) });
      world.addZone('puddle', t.x, t.y, 1.2, 9, cause, t.z);
      for (const f of world.living()) {
        const d = hypot(f.body.x - t.x, f.body.y - t.y, f.body.z - t.z);
        if (d > weapon('soda').range) continue;
        world.hurt(f, { amount: 8, kind: 'object', cause: world.note('spray', 'soda', NOBODY, cause, 'owl', f.slot), dx: f.body.x - t.x || 0.01, dy: f.body.y - t.y, knock: 12, lift: 13, stun: 0.4, key: `z${t.id}` });
      }
      world.remove(t);
      return;
    }
    const a = atan2(t.vy, t.vx) + (world.rng() - 0.5) * 0.95;
    const v = min(17, hypot(t.vx, t.vy) + 14 * DT + 0.2);
    t.vx = cos(a) * v;
    t.vy = sin(a) * v;
    t.a = a;
    t.bounces = max(t.bounces, 2);
    if (t.z > t.floor + 0.7) t.z -= 2 * DT;
    if (Math.floor(t.rocket * 10) % 5 === 0 && world.rng() < 0.4) world.emit({ k: 'spray', x: c100(t.x), y: c100(t.y) });
  }

  /* ---------- the dance floor ---------- */

  party(x: number, y: number, r: number, cause: number, z = 0): void {
    this.world.emit({ k: 'fx', id: 'disco', x: c100(x), y: c100(y), z: c100(z) });
    this.world.addZone('party', x, y, r * this.world.chaos.blastRadius, 3.6, cause, z);
  }
  /** Is this the tick the beat lands on? Everybody everywhere hears the same one. */
  private get beat(): boolean {
    return this.world.tick % Math.round(BEAT * TICK_HZ) === 0;
  }
  /** On this dance floor? It lies on whatever is there, so on a hill it is a hill. */
  private onIt(z: { x: number; y: number; z: number }, o: { x: number; y: number; z: number }, floor: number): boolean {
    const off = Math.abs(o.z - z.z);
    if (off <= 0.4) return true;
    return this.world.sloped && o.z - floor < 0.3 && off <= 0.4 + hypot(o.x - z.x, o.y - z.y) * 0.75 && !floorBetween(this.world.floorsNow, z.x, z.y, max(z.z, o.z) + 0.5, o.x, o.y, max(z.z, o.z) + 0.5);
  }
  groove(): void {
    const { world, beat } = this;
    for (const z of world.zones) {
      if (z.kind !== 'party') continue;
      for (const f of world.living()) {
        if (f.safe > 0 || f.sweaty > 0 || !this.onIt(z, f.body, f.body.floor) || hypot(f.body.x - z.x, f.body.y - z.y) > z.r) continue;
        f.dance = DANCE;
        f.sweaty = SWEATY;
        f.swing = null;
        f.press = 0;
        f.stats.danced++;
        f.thrown = world.note('hit', 'disco', NOBODY, z.cause, 'owl', f.slot);
        f.decision = 'dancing';
        this.release(f);
      }
      if (!beat) continue;
      for (const t of world.things.values()) {
        if (t.fixed || t.drive || t.held >= 0 || !this.onIt(z, t, t.floor) || t.kind === 'van' || t.kind === 'statue' || hypot(t.x - z.x, t.y - z.y) > z.r) continue;
        const a = world.rng() * Math.PI * 2;
        t.vz = 4.6 / max(1, sqrt(t.spec.mass) * 0.5);
        t.vx += cos(a) * 2.2;
        t.vy += sin(a) * 2.2;
        t.cause = z.cause;
        t.dirty = true;
      }
    }
  }

  /* ---------- being an owl about it ---------- */

  /** Before the legs get a say. Returns the input that is left. */
  before(f: Fighter, input: Input): Input {
    const { world } = this;
    const b = f.body;
    this.propel(f);
    f.sweaty = max(0, f.sweaty - DT);
    if (f.dance > 0) {
      f.dance -= DT;
      b.stun = max(b.stun, 0.07);
      b.a += (Math.floor(world.tick / Math.round(BEAT * TICK_HZ)) % 2 ? 1 : -1) * 7 * DT;
      if (this.beat && !aloft(b)) {
        b.vz = 4;
        b.vx = (world.rng() - 0.5) * 5;
        b.vy = (world.rng() - 0.5) * 5;
      }
      if (f.dance <= 0) f.dance = 0;
    }
    if (f.float > 0) {
      f.float -= DT;
      // stepBody takes gravity off again, so the balloons put it back first.
      b.vz = max(-1.5, min(4.2, (b.floor + CEILING.owl - b.z) * 2.4)) + world.gravity * DT;
      if (b.stun <= 0) {
        b.vx = b.vx * 0.96 + (Number.isFinite(input.x) ? input.x : 0) * 9 * DT;
        b.vy = b.vy * 0.96 + (Number.isFinite(input.y) ? input.y : 0) * 9 * DT;
      }
      if (f.float <= 0) this.pop(f);
    }
    if (f.big > 0) this.stomp(f, input);
    return input;
  }
  private pop(f: Fighter): void {
    f.float = 0;
    this.world.emit({ k: 'fx', id: 'pop', x: c100(f.body.x), y: c100(f.body.y) });
  }

  /** Being enormous: small furniture is a suggestion. */
  private stomp(f: Fighter, input: Input): void {
    const { world } = this;
    const b = f.body;
    f.big -= DT;
    if (f.big <= 0) {
      // All at once, as it says on the can.
      f.big = 0;
      b.stun = max(b.stun, 0.75);
      b.vz = max(b.vz, 3);
      boost(b);
      const t = this.carried(f);
      if (t && t.spec.mass > LIFT) {
        // It is still over your head. You are not under it any more. You are, actually.
        this.release(f);
        t.grace = 0;
        t.vx = t.vy = 0;
        t.vz = -5;
      }
      world.emit({ k: 'fx', id: 'shrink', x: c100(b.x), y: c100(b.y) });
      return;
    }
    // Pushing counts. The lamp has already stopped the rest of you.
    if (height(b) > 0.2 || !(hypot(input.x, input.y) > 0.5) || world.tick % 6 !== 0) return;
    const cause = world.note('kick', 'drink', f.slot, NOBODY);
    for (const t of [...world.things.values()]) {
      if (!t.fixed || t.broken || t.z > b.z + 1 || t.z + tallOf(t) < b.z + 0.1 || !Number.isFinite(t.hp) || !world.near(t, b.x, b.y, BODY_RADIUS + 0.35)) continue;
      world.punish(t, 40, cause);
      world.clank(t, 14);
    }
  }
  grow(f: Fighter): void {
    // Nobody that size is in a shopping cart.
    this.world.rides.out(f);
    f.big = BIG.seconds;
    f.hp = min(this.world.rules.health, f.hp + 120);
    f.dance = f.float = 0;
    f.decision = 'drinking something that expired in March';
    this.world.emit({ k: 'fx', id: 'grow', x: c100(f.body.x), y: c100(f.body.y) });
  }

  /** In the air and in charge of it: come down on somebody. Returns whether there was room to. */
  flop(f: Fighter): boolean {
    const b = f.body;
    if (f.flopRest > 0 || height(b) < 0.6) return false;
    if (f.float > 0) this.pop(f);
    f.flop = this.world.note('dash', 'flop', f.slot, NOBODY);
    f.peak = max(f.peak, b.z);
    b.vz = -15;
    b.vx = b.vx * 0.3 + cos(f.aim) * 5.5;
    b.vy = b.vy * 0.3 + sin(f.aim) * 5.5;
    // On purpose, so no bouncing off afterwards, and not over the railing.
    b.hop = true;
    b.wings = false;
    f.cool = 0.6;
    f.safe = 0;
    f.thrown = NOBODY;
    f.decision = 'landing on people on purpose';
    return true;
  }
  /** Down. Belly first. How far it fell is the whole of it: off a kerb it is embarrassing, off a roof it is an event. */
  splash(f: Fighter, fell: number): void {
    const { world } = this;
    const b = f.body;
    const cause = f.flop;
    const big = f.big > 0 ? 1.5 : 1;
    const from = max(0, min(1, (fell - FLOP_FROM) / FLOP_FULL));
    const force = (0.22 + 0.98 * from) * big;
    const reach = FLOP * (0.6 + 0.5 * from) * big;
    f.flop = NOBODY;
    f.stats.flops++;
    b.vx = b.vy = 0;
    b.vz = 0;
    world.emit({ k: 'fx', id: from > 0.45 ? 'flop' : 'plop', x: c100(b.x), y: c100(b.y), ...(b.z > 0.05 ? { z: c100(b.z) } : {}) });
    let landed = false;
    for (const o of world.living()) {
      if (o === f || Math.abs(o.body.z - b.z) > 1) continue;
      const [dx, dy] = [o.body.x - b.x, o.body.y - b.y];
      const d = hypot(dx, dy);
      if (d > reach) continue;
      const near = 1 - 0.55 * (d / reach);
      if (world.hurt(o, { amount: min(46, 32 * near * force), kind: 'crush', cause: world.note('hit', 'flop', NOBODY, cause, 'owl', o.slot), dx: dx || 0.01, dy, knock: 4 + 8 * near * force, lift: 3 + 9 * near * force, stun: 0.2 + 0.2 * from, key: `p${f.slot}` })) landed = true;
    }
    // Missing is its own punishment.
    b.stun = max(b.stun, landed ? 0.22 : 0.34 + 0.3 * from);
    f.flopRest = FLOP_REST;
    for (const t of [...world.things.values()]) {
      // What it landed on counts, however far down that goes.
      const under = Math.abs(t.z + tallOf(t) - b.z) < 0.15;
      if (t.held >= 0 || (!under && Math.abs(t.z - b.z) > 1) || !world.near(t, b.x, b.y, reach * 0.8)) continue;
      if (t.fixed) world.punish(t, (t.spec.slab ? 42 : 18) * force, cause);
      else if (t.kind !== 'van' && t.kind !== 'statue') {
        const d = hypot(t.x - b.x, t.y - b.y) || 1;
        t.vx += ((t.x - b.x) / d) * ((9 * force) / sqrt(t.spec.mass));
        t.vy += ((t.y - b.y) / d) * ((9 * force) / sqrt(t.spec.mass));
        t.vz = max(t.vz, (6 * force) / max(1, sqrt(t.spec.mass) * 0.6));
        t.cause = cause;
        t.dirty = true;
      }
    }
  }

  /**
   * Two swings meet in the middle. Nobody is hurt, everybody is surprised, and
   * sometimes one of the weapons goes to live with somebody else.
   */
  clash(f: Fighter, t: Fighter): boolean {
    const { world } = this;
    // Both on their way through. Catch somebody still winding up and you simply win.
    if (!t.swing || t.swing.alt || t.swing.left > 0.1 || world.tick - max(f.clashed, t.clashed) < STALEMATE) return false;
    const mine = world.wielded(f);
    const theirs = world.wielded(t);
    if (mine.primary !== 'swing' || theirs.primary !== 'swing') return false;
    if (cos(f.aim - t.aim) > -0.6) return false;
    const d = hypot(t.body.x - f.body.x, t.body.y - f.body.y) || 1;
    const [nx, ny] = [(t.body.x - f.body.x) / d, (t.body.y - f.body.y) / d];
    const cause = world.note('swing', mine.id, f.slot, NOBODY);
    for (const [o, k] of [[t, 1], [f, -1]] as const) {
      o.body.vx = nx * 10 * k;
      o.body.vy = ny * 10 * k;
      o.body.stun = max(o.body.stun, 0.28);
      o.thrown = cause;
      o.swing = null;
      o.cool = max(o.cool, 0.4);
      o.clashed = world.tick;
    }
    world.emit({ k: 'fx', id: 'clash', x: c100((f.body.x + t.body.x) / 2), y: c100((f.body.y + t.body.y) / 2) });
    if (world.rules.arcade) return true;
    const loser = world.rng() < 0.5 ? f : t;
    if (loser.hand && world.rng() < 0.4) {
      const h = loser.hand;
      loser.hand = null;
      const g = world.spawn(h.id as Thing['kind'], loser.body.x, loser.body.y, loser.body.z + 1, cause);
      if (g) {
        const a = world.rng() * Math.PI * 2;
        Object.assign(g, { vx: cos(a) * 11, vy: sin(a) * 11, flight: 0.7, bounces: world.chaos.ricochets, charges: h.charges, mut: h.mut, grace: 0.4, graceSlot: loser.slot });
      }
    }
    return true;
  }

  /** What an item does when it is not a button. */
  use(f: Fighter, id: WeaponId): boolean {
    if (id !== 'drink') return false;
    this.grow(f);
    return true;
  }
}
