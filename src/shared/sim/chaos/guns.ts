import { TICK_DT, TICK_HZ } from '../../constants.ts';
import { BODY_RADIUS, BUTTON, height } from '../movement.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { bottomOf, outside, topOf } from '../ground.ts';
import { kindCode } from './things.ts';
import { weapon, weaponCode, type WeaponId, type WeaponSpec } from './weapons.ts';
import { tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const { hypot, atan2, cos, sin, max, min, abs, round, sqrt } = Math;
const DT = TICK_DT;

export const GUNS = {
  /** What it leaves from, above the feet, and what it hopes to arrive at. */
  muzzle: 0.72, chest: 0.66,
  /** How far off a floor somebody has to be before it is pointed at them, and how far to the side they may be for that. */
  tilt: 0.45, wide: 0.075,
  /** Fast enough to be a surprise, for a arrow that was hardly drawn and for one that was. */
  arrow: { slow: 11, fast: 29, gravity: 0.34, stays: 6, most: 14, weak: 0.28 },
  comet: { sticks: 1.7, gravity: 0.7, near: 0.62, extra: 55 },
  hive: { gravity: 0.8 },
  /** Bloom goes with time, not with hits. */
  calms: 0.42,
} as const;

export interface Hit {
  d: number;
  owl?: Fighter;
  thing?: Thing;
  /** The floor, the side of a building, or whatever a thing was standing in for. */
  wall?: boolean;
  x: number;
  y: number;
  z: number;
}
interface Ray {
  x: number;
  y: number;
  z: number;
  a: number;
  up: number;
  range: number;
  fat?: number;
  skip: number;
  thing?: number;
  back?: number;
}
/** What a flying thing is stuck to: an owl, a thing, or the spot it is on. */
interface Glue {
  owl: number;
  thing: number;
  dx: number;
  dy: number;
  dz: number;
}

/** Everything that goes a long way very quickly. */
export class Guns {
  private readonly glue = new Map<number, Glue>();
  private shots = 0;
  constructor(private readonly world: ChaosWorld) {}

  /* ---------- finding out what it hits ---------- */

  /** Everything on the way, nearest first, up to and including the first wall. */
  cast(r: Ray): Hit[] {
    const { world } = this;
    const [dx, dy] = [cos(r.a), sin(r.a)];
    const out: Hit[] = [];
    let end = r.range;
    let stop: Hit | null = null;
    const at = (d: number) => ({ x: r.x + dx * d, y: r.y + dy * d, z: r.z + r.up * d });
    for (let d = 0.12; d < r.range; d += 0.14) {
      const p = at(d);
      const beyond = p.x < 0 || p.y < 0 || p.z < 0.02;
      if (!beyond && (p.x > world.map.w + 6 || p.y > world.map.d + 6)) break;
      if (!beyond && !world.underfoot(p.x, p.y).some((s) => !s.pit && outside(s, p.x, p.y) === 0 && bottomOf(s) < p.z && topOf(s, p.x, p.y) > p.z)) continue;
      end = d;
      stop = { d, ...p, wall: true };
      break;
    }
    /** How far along something is, if it is in the way at all. */
    const along = (x: number, y: number, z: number, tall: number, wide: number): number => {
      const [ox, oy] = [x - r.x, y - r.y];
      const d = ox * dx + oy * dy;
      const off = abs(ox * dy - oy * dx);
      const w = wide + (r.fat ?? 0);
      if (off > w || d < -0.1) return -1;
      const near = max(0.02, d - sqrt(max(0, w * w - off * off)));
      const h = r.z + r.up * near;
      return near <= end + (r.fat ?? 0) && h > z - 0.1 - (r.fat ?? 0) && h < z + tall + (r.fat ?? 0) ? near : -1;
    };
    for (const f of world.living()) {
      if (f.slot === r.skip) continue;
      const tall = f.big > 0 ? 2.4 : 1.3;
      const seen = r.back ? f.trail[f.trail.length - 1 - min(f.trail.length - 1, r.back)] : undefined;
      let d = along(f.body.x, f.body.y, f.body.z, tall, BODY_RADIUS * (f.big > 0 ? 1.7 : 1.05));
      if (d < 0 && seen) d = along(seen.x, seen.y, f.body.z, tall, BODY_RADIUS);
      if (d >= 0) out.push({ d, ...at(d), owl: f });
    }
    for (const t of world.things.values()) {
      if (t.id === r.thing || t.held >= 0 || t.pad >= 0 || t.fixed || t.broken || t.kind === 'bees' || t.kind === 'arrow' || (t.spec.weapon && t.fuse <= 0 && t.flight <= 0 && t.hover < 0)) continue;
      const d = along(t.x, t.y, t.z, tallOf(t), t.spec.radius);
      if (d >= 0) out.push({ d, ...at(d), thing: t });
    }
    if (stop) {
      // A lamp is a wall as far as walking goes. It is still a lamp.
      const p = stop;
      const on = [...world.things.values()].find((t) => t.fixed && !t.spec.slab && !t.broken && t.held < 0 && world.near(t, p.x, p.y, 0.16) && p.z > t.z - 0.1 && p.z < t.z + tallOf(t) + 0.1);
      const slab = on ?? [...world.things.values()].find((t) => t.fixed && t.spec.slab && !t.broken && t.spec.hp !== Infinity && world.near(t, p.x, p.y, 0.16) && p.z > t.z - 0.1 && p.z < t.z + tallOf(t) + 0.1);
      out.push(slab ? { ...p, thing: slab } : p);
    }
    return out.sort((a, b) => a.d - b.d);
  }

  /** Up or down, for each tile along: at whoever is that way and on another level. Everybody else is straight ahead. */
  slope(f: Fighter, a: number, range: number): number {
    const { world } = this;
    const from = f.body.z + GUNS.muzzle;
    let [best, up] = [Infinity, 0];
    const offer = (x: number, y: number, z: number, wide: number, bias = 0) => {
      const [dx, dy] = [x - f.body.x, y - f.body.y];
      const d = hypot(dx, dy);
      if (d < 0.7 || d > range) return;
      const off = abs(atan2(sin(atan2(dy, dx) - a), cos(atan2(dy, dx) - a)));
      if (off > max(GUNS.wide, wide / d)) return;
      const score = off * 6 + d * 0.04 + bias;
      if (score < best) [best, up] = [score, (z - from) / d];
    };
    for (const o of world.living()) if (o !== f) offer(o.body.x, o.body.y, o.body.z + GUNS.chest, 0.75);
    // Nobody that way. Then whatever is: a duck, for preference, before it gets here.
    if (best === Infinity) for (const t of world.things.values()) {
      if (t.fixed || t.broken || t.held >= 0 || t.pad >= 0 || t.id === f.aboard || t.kind === 'bees' || t.kind === 'chopper' || t.kind === 'arrow' || (t.spec.weapon && t.fuse <= 0 && t.flight <= 0)) continue;
      const up = t.z > t.floor + 0.6;
      offer(t.x, t.y, t.z + tallOf(t) / 2, up ? 0.7 : t.spec.radius + 0.12, up ? 0 : 1);
    }
    return max(-2.2, min(2.2, up));
  }
  private ray(f: Fighter, a: number, range: number, fat = 0): Ray {
    return {
      x: f.body.x + cos(a) * 0.3, y: f.body.y + sin(a) * 0.3, z: f.body.z + GUNS.muzzle, a, up: this.slope(f, a, range), range, fat, skip: f.slot,
      ...(f.aboard >= 0 ? { thing: f.aboard } : {}), back: round((f.lag / 1000) * TICK_HZ),
    };
  }

  /* ---------- buttons that are held ---------- */

  /** A scope, a charge, a bow. True while that is all they are doing. */
  work(f: Fighter, buttons: number, pressed: number): boolean {
    f.bloom = max(0, f.bloom - DT / GUNS.calms);
    const w = f.hand ? weapon(f.hand.id) as WeaponSpec : null;
    const gun = w?.gun;
    if (!w || !gun) {
      f.ads = f.draw = 0;
      return false;
    }
    if (w.secondary === 'scope') {
      const was = f.ads;
      f.ads = buttons & BUTTON.alt ? f.ads + DT : 0;
      if (!was && f.ads) this.tell('scope', f, f.body);
      return false;
    }
    if (w.primary !== 'charge' && w.primary !== 'draw') return false;
    const held = (buttons & BUTTON.attack) !== 0;
    if (f.cool > 0 && f.draw <= 0) return false;
    if (held) {
      // Held from before does not count, or it would go off again by itself.
      if (f.draw <= 0 && !(pressed & BUTTON.attack) && !f.eager && w.primary === 'charge') return false;
      f.eager = false;
      if (f.draw <= 0) {
        this.tell(w.primary === 'charge' ? 'charge' : 'draw', f, f.body, round(w.windup * 100));
        f.safe = f.taunt = 0;
      }
      f.draw += DT;
      if (w.primary === 'charge' && f.draw >= w.windup) {
        f.draw = 0;
        f.cool = w.cooldown;
        this.beam(f, w);
      }
      return true;
    }
    if (f.draw <= 0) return false;
    const k = min(1, f.draw / w.windup);
    f.draw = 0;
    if (w.primary === 'charge') {
      this.tell('lapse', f, f.body);
      f.cool = 0.25;
      return true;
    }
    f.cool = w.cooldown;
    this.loose(f, w, k);
    return true;
  }
  drop(f: Fighter): void {
    f.ads = f.draw = 0;
  }

  /* ---------- what they do ---------- */

  /** Once, in a straight line. */
  shoot(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const gun = w.gun!;
    const steady = w.secondary === 'scope' && f.ads >= (gun.settle ?? 0);
    const spread = steady ? (gun.steady ?? 0) + f.bloom * (gun.bloom ?? 0) * 0.4 : gun.spread + f.bloom * (gun.bloom ?? 0);
    const a = f.aim + (world.rng() + world.rng() - 1) * spread;
    f.stats.swings++;
    f.decision = `firing ${w.a}`;
    const act = world.note('throw', w.id, f.slot, NOBODY);
    const hits = this.cast(this.ray(f, a, w.range, gun.fat));
    let through = gun.pierce ?? 0;
    let end: Hit = { d: w.range, x: f.body.x + cos(a) * w.range, y: f.body.y + sin(a) * w.range, z: f.body.z + GUNS.muzzle };
    let who: Fighter | undefined;
    let landed = false;
    const power = (steady ? gun.scoped ?? 1 : 1) * (f.hand?.mut === 'giant' ? 1.3 : 1);
    for (const h of hits) {
      end = h;
      if (h.owl) {
        who ??= h.owl;
        if (this.strike(h.owl, w, power, a, act)) landed = true;
      } else if (h.thing) landed = this.knock(h.thing, this.worth(w) * power, w.shove, a, act, w.id, f) || landed;
      if (h.wall || through-- <= 0) break;
    }
    if (landed) f.stats.hits++;
    f.bloom = min(1, f.bloom + (gun.heats ?? 0));
    this.tell(gun.fat ? 'punch' : 'shot', f, end, round(a * 100), who?.slot);
    world.block.noise(f.body.x, f.body.y, gun.loud ?? 2, act);
    // A wall does not move. You do.
    const wall = gun.fat && end.wall && end.d < w.range * 0.8 ? 1 - end.d / w.range : 0;
    this.kick(f, a, gun.kick + wall * 15, wall ? 7 * wall + 2.5 : 0);
    world.useUp(f);
  }
  /** Everything that way, all at once. */
  private beam(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const a = f.aim;
    const act = world.note('throw', w.id, f.slot, NOBODY);
    f.stats.swings++;
    f.decision = 'firing a sunlance';
    const hits = this.cast(this.ray(f, a, w.range, w.gun!.fat));
    let end = { x: f.body.x + cos(a) * w.range, y: f.body.y + sin(a) * w.range, z: f.body.z + GUNS.muzzle };
    let landed = false;
    let first: Fighter | undefined;
    for (const h of hits) {
      if (h.owl) {
        first ??= h.owl;
        if (this.strike(h.owl, w, 1, a, act)) landed = true;
      } else if (h.thing) this.knock(h.thing, this.worth(w), w.shove, a, act, w.id, f);
      if (h.wall) end = h;
    }
    if (landed) f.stats.hits++;
    this.tell('beam', f, end, round(a * 100), first?.slot);
    world.block.noise(f.body.x, f.body.y, 6, act);
    this.kick(f, a, w.gun!.kick, 0);
    world.useUp(f);
  }
  private loose(f: Fighter, w: WeaponSpec, k: number): void {
    const { world } = this;
    const { arrow } = GUNS;
    const n = f.hand?.mut === 'triplets' ? 3 : 1;
    f.stats.swings++;
    f.decision = 'drawing a bow';
    const old = [...world.things.values()].filter((t) => t.kind === 'arrow');
    for (const t of old.slice(0, max(0, old.length + n - arrow.most))) world.remove(t);
    for (let i = 0; i < n; i++) {
      const a = f.aim + (i - (n - 1) / 2) * 0.16;
      const v = (arrow.slow + (arrow.fast - arrow.slow) * k * k) * world.chaos.projectileSpeed;
      const range = 22;
      const t = world.spawn('arrow', f.body.x + cos(a) * 0.4, f.body.y + sin(a) * 0.4, f.body.z + GUNS.muzzle, world.note('throw', w.id, f.slot, NOBODY));
      if (!t) return;
      const up = this.slope(f, a, range);
      // Held up a little, for how far it has to go. Short draws drop short, and that is what they are for.
      const near = this.nearest(f, a, range);
      const lob = 0.5 * world.gravity * arrow.gravity * ((near ?? 7) / v);
      Object.assign(t, { a, vx: cos(a) * v, vy: sin(a) * v, vz: up * v + min(5, lob), grace: 0.25, graceSlot: f.slot, scorch: k, flight: 3 });
    }
    this.tell('loose', f, f.body, round(k * 100));
    world.useUp(f);
  }
  private nearest(f: Fighter, a: number, range: number): number | null {
    let best: number | null = null;
    for (const o of this.world.living()) {
      const [dx, dy] = [o.body.x - f.body.x, o.body.y - f.body.y];
      const d = hypot(dx, dy);
      if (o !== f && d < (best ?? range) && cos(atan2(dy, dx) - a) > 0.985) best = d;
    }
    return best;
  }

  /** What a hit with that takes off, here. */
  worth(w: WeaponSpec): number {
    return this.world.rules.tuning?.damage?.[w.id as WeaponId] ?? w.damage;
  }

  /** On an owl. */
  private strike(o: Fighter, w: WeaponSpec, power: number, a: number, act: number): boolean {
    const { world } = this;
    const [dx, dy] = [cos(a), sin(a)];
    const crit = !!w.gun?.crits && height(o.body) > 0.35;
    // Several a second would be a leash. They lean on you instead.
    const light = w.knockback < 4;
    const did = world.hurt(o, {
      amount: this.worth(w) * power * (crit ? world.rules.tuning?.airborne?.[w.id as WeaponId] ?? 1.35 : 1), kind: w.kind, cause: world.note('hit', w.id, NOBODY, act, 'owl', o.slot), dx, dy, knock: light ? 0 : w.knockback * (crit ? 1.2 : 1), lift: w.lift, stun: w.stun, crit,
      key: `s${this.shots++}`,
    });
    if (did && light && o.dead <= 0 && o.aboard < 0) {
      o.body.vx += dx * w.knockback * world.chaos.knockback;
      o.body.vy += dy * w.knockback * world.chaos.knockback;
    }
    return did > 0;
  }
  /** On anything else. True if it minded. */
  knock(t: Thing, dmg: number, shove: number, a: number, act: number, by: string, f?: Fighter): boolean {
    const { world } = this;
    if (world.causes.spent(t.cause)) return false;
    const cause = world.note('hit', by, NOBODY, act, t.kind);
    if (t.alive > 0 && f) t.master = f.slot;
    if (t.spec.alarm) world.block.offend(t, cause);
    if (t.kind === 'duck' || t.kind === 'comet') t.fuse = min(t.fuse || 0.05, 0.05);
    if (t.spec.onBreak === 'glass' || t.placed?.look === 'glass') world.punish(t, 99, cause);
    else if (t.fixed) world.punish(t, dmg * 0.8, cause);
    else {
      if (t.drive) world.derail(t, cause, cos(a), sin(a));
      const v = shove / sqrt(t.spec.mass);
      Object.assign(t, { vx: t.vx * 0.4 + cos(a) * v, vy: t.vy * 0.4 + sin(a) * v, vz: max(t.vz, min(4, 4 / t.spec.mass)), cause, graceSlot: f?.slot ?? NOBODY, grace: 0.3, dirty: true });
      world.rides.struck(t, 0.7);
      if (t.kind === 'honker' && f) world.geese.slapped(t, f);
      world.clank(t, shove);
      world.punish(t, dmg * 0.6, cause);
    }
    return true;
  }
  /** Every action. */
  private kick(f: Fighter, a: number, v: number, up: number): void {
    if (f.aboard >= 0) return this.world.rides.recoil(f, a, v * 1.6);
    f.body.vx -= cos(a) * v;
    f.body.vy -= sin(a) * v;
    if (up > 0) f.body.vz = max(f.body.vz, up);
  }

  /* ---------- pencils, buns and hives ---------- */

  /** What has been let go of, one tick. These go through nothing, however fast they are. */
  fly(t: Thing): void {
    const { world } = this;
    t.dirty = true;
    const g = this.glue.get(t.id);
    if (g) return this.hold(t, g);
    if (t.kind === 'arrow' && t.flight <= 0) return this.ride(t);
    t.grace = max(0, t.grace - DT);
    const fall = t.kind === 'arrow' ? GUNS.arrow.gravity : t.kind === 'comet' ? GUNS.comet.gravity : GUNS.hive.gravity;
    t.vz -= world.gravity * fall * DT;
    const v = hypot(t.vx, t.vy);
    const far = max(0.02, v * DT);
    // Through a fire on the way is a different sort of arrow.
    if (t.kind === 'arrow' && t.burn <= 0 && world.zones.some((z) => z.kind === 'fire' && abs(z.z - t.z) < 1.3 && hypot(z.x - t.x, z.y - t.y) < z.r)) t.burn = 9;
    const hit = this.cast({ x: t.x, y: t.y, z: t.z, a: atan2(t.vy, t.vx), up: t.vz * DT / far, range: far + 0.16, fat: t.kind === 'arrow' ? 0.06 : 0.16, skip: t.grace > 0 ? t.graceSlot : NOBODY, thing: t.id })[0];
    if (!hit) {
      t.x += t.vx * DT;
      t.y += t.vy * DT;
      t.z += t.vz * DT;
      t.a = atan2(t.vy, t.vx);
      if (t.z < -4 || t.x > world.map.w + 5 || t.y > world.map.d + 5) world.remove(t);
      return;
    }
    Object.assign(t, { x: hit.x, y: hit.y, z: max(0.02, hit.z) });
    if (t.kind === 'arrow') return this.prick(t, hit);
    if (t.kind === 'hive') return world.legends.burst(t);
    // The charge. It sticks.
    const owl = hit.owl;
    if (owl && owl.shelter > 0 && world.brolly.sends(owl, t)) return;
    const on = owl ? owl.body : hit.thing && !hit.thing.fixed ? hit.thing : null;
    this.glue.set(t.id, { owl: owl?.slot ?? NOBODY, thing: hit.thing && !hit.thing.fixed ? hit.thing.id : -1, dx: on ? (t.x - on.x) * 0.8 : 0, dy: on ? (t.y - on.y) * 0.8 : 0, dz: on ? max(0.35, min(1, t.z - on.z)) : 0 });
    Object.assign(t, { vx: 0, vy: 0, vz: 0, flight: 0, fuse: GUNS.comet.sticks });
    if (owl) world.causes.incident(t.cause)?.hurt.add(owl.slot);
    this.tell('stuck', null, t, round(GUNS.comet.sticks * 100), owl?.slot, 'comet', t.graceSlot);
  }
  /** Stuck in a part of the building that goes somewhere: a parcel, a lift, whatever is on the end of the crane. It goes too. */
  private ride(t: Thing): void {
    for (const q of this.world.solids) {
      if (q.kind !== 'rect' || !q.vel || q.pit || !(q.vel.x || q.vel.y || q.vel.z) || outside(q, t.x, t.y) > 0.3 || t.z < bottomOf(q) - 0.3 || t.z > topOf(q, t.x, t.y) + 0.4) continue;
      t.x += q.vel.x * DT;
      t.y += q.vel.y * DT;
      t.z += q.vel.z * DT;
      break;
    }
    t.dirty = true;
  }
  private hold(t: Thing, g: Glue): void {
    const { world } = this;
    const f = g.owl >= 0 ? world.fighters.get(g.owl) : undefined;
    const q = g.thing >= 0 ? world.things.get(g.thing) : undefined;
    const on = f ? (world.active(f) ? f.body : null) : g.thing >= 0 ? q ?? null : t;
    if (!on) {
      // They are not using it any more.
      this.glue.delete(t.id);
      t.vz = 2;
      return;
    }
    if (on !== t) Object.assign(t, { x: on.x + g.dx, y: on.y + g.dy, z: on.z + g.dz });
    else this.ride(t);
    // Icing. It comes off in water.
    if (world.zones.some((z) => (z.kind === 'puddle' || z.kind === 'geyser') && abs(z.z - on.z) < 0.6 && hypot(z.x - on.x, z.y - on.y) < z.r)) {
      this.tell('lapse', null, t, undefined, f?.slot, 'comet', t.graceSlot);
      this.glue.delete(t.id);
      world.remove(t);
    }
  }
  /** Whoever it was stuck to gets rather more of it. */
  bang(t: Thing): void {
    const { world } = this;
    const g = this.glue.get(t.id);
    const big = t.mut === 'giant' ? 1.3 : 1;
    const w = weapon('comet');
    const f = g && g.owl >= 0 ? world.fighters.get(g.owl) : undefined;
    this.glue.delete(t.id);
    if (f && world.active(f)) world.hurt(f, { amount: (world.rules.tuning?.stuck ?? GUNS.comet.extra) * big, kind: 'blast', cause: world.note('blast', 'comet', NOBODY, t.cause, 'owl', f.slot), dx: cos(f.aim), dy: sin(f.aim), knock: 3, lift: 3, stun: 0, key: `b${t.id}` });
    world.addBlast(t.x, t.y, w.range * big, this.worth(w) * big, t.cause, 'comet', t.z);
    world.remove(t);
  }
  private prick(t: Thing, hit: Hit): void {
    const { world } = this;
    const { arrow } = GUNS;
    const w = weapon('bow');
    const k = arrow.weak + (1 - arrow.weak) * t.scorch * t.scorch;
    const a = atan2(t.vy, t.vx);
    const by = world.fighters.get(t.graceSlot);
    if (hit.owl) {
      const o = hit.owl;
      if (o.shelter > 0 && world.brolly.sends(o, t)) return;
      const full = t.scorch >= 1;
      const did = world.hurt(o, { amount: this.worth(w) * k * (full ? 1.15 : 1), kind: w.kind, cause: world.note('hit', 'bow', NOBODY, t.cause, 'owl', o.slot), dx: cos(a), dy: sin(a), knock: w.knockback * k, lift: w.lift * k, stun: w.stun * k, crit: full, key: `p${t.id}` });
      if (did && by) by.stats.hits++;
      if (did && t.burn > 0) world.addZone('fire', o.body.x, o.body.y, 0.7, 2.4, t.cause, o.body.z);
      return world.remove(t);
    }
    if (hit.thing) {
      this.knock(hit.thing, w.damage * k, w.shove * k, a, t.cause, 'bow', by);
      if (hit.thing.fixed === false || !world.things.has(hit.thing.id) || hit.thing.broken) return world.remove(t);
    }
    if (t.burn > 0) world.addZone('fire', t.x - cos(a) * 0.4, t.y - sin(a) * 0.4, 0.7, 3.5, t.cause, t.z);
    // Into the wall, and there it stays, looking pleased.
    Object.assign(t, { vx: 0, vy: 0, vz: 0, flight: 0, ttl: arrow.stays, a });
    world.emit({ k: 'clank', t: kindCode('arrow'), x: round(t.x * 100), y: round(t.y * 100), z: round(t.z * 100), f: 700 });
  }
  /** Let go of, by whoever or whatever it was on. */
  unstick(t: Thing): void {
    this.glue.delete(t.id);
  }
  stuckTo(t: Thing): Glue | undefined {
    return this.glue.get(t.id);
  }

  tell(s: ActId, f: Fighter | null, at: { x: number; y: number; z: number }, n?: number, o?: number, id?: WeaponId, p?: number): void {
    this.world.emit({
      k: 'act', s, w: weaponCode(id ?? f?.hand?.id ?? 'wing'), p: f?.slot ?? p ?? NOBODY, x: round(at.x * 100), y: round(at.y * 100), z: round(at.z * 100), ...(n === undefined ? {} : { n }), ...(o === undefined || o < 0 ? {} : { o }),
    });
  }
}
