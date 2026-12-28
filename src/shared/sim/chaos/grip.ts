import { TICK_DT } from '../../constants.ts';
import { BUTTON, BODY_RADIUS } from '../movement.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { kindCode, ROOTED } from './things.ts';
import { weapon, weaponCode, type WeaponSpec } from './weapons.ts';
import { tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const { hypot, atan2, cos, sin, max, min, abs, round } = Math;
const DT = TICK_DT;

export const GRIP = {
  /** How far it reaches, how wide, and the heaviest it will hold and send on its way. */
  reach: 9.5, wide: 0.42, holds: 20, punts: 34,
  /** Pulling: tiles a second, less for what is heavy. Things that are planted have to be asked for this long. */
  pull: 15, roots: 0.4,
  /** Where it floats. */
  ahead: 1.25, up: 0.62,
  /** Out again: for something light, less for every bit of weight, and never slower than this. */
  out: 27, heavy: 1.05, least: 15,
} as const;

/** The Vacuum, on reverse. One button has things, and the other has had enough of them. */
export class Grip {
  private readonly tug = new Map<number, number>();
  constructor(private readonly world: ChaosWorld) {}

  /** True while it is doing something with the buttons. */
  work(f: Fighter, buttons: number, pressed: number): boolean {
    const { world } = this;
    if (f.hand?.id !== 'graviton') {
      this.drop(f);
      return false;
    }
    const w = weapon('graviton') as WeaponSpec;
    const t = f.grip >= 0 ? world.things.get(f.grip) : undefined;
    if (f.grip >= 0 && (!t || t.hover !== f.slot || t.held >= 0 || t.broken)) this.drop(f);
    else if (t) {
      if (pressed & BUTTON.attack && f.cool <= 0) this.fling(f, t, w);
      else if (pressed & BUTTON.alt) this.drop(f);
      return true;
    }
    if (!(buttons & BUTTON.alt) || f.cool > 0) {
      this.tug.delete(f.slot);
      return false;
    }
    f.safe = 0;
    const q = this.find(f);
    if (!q) return false;
    f.decision = `pulling in ${q.spec.a}`;
    if (q.fixed) {
      const for_ = (this.tug.get(f.slot) ?? 0) + DT;
      this.tug.set(f.slot, for_);
      if (for_ < GRIP.roots) return true;
      world.tricks.uproot(q, world.note('swing', 'graviton', f.slot, NOBODY));
      if (!world.things.has(q.id) || q.fixed) return true;
    }
    if (q.drive) world.derail(q, world.note('swing', 'graviton', f.slot, NOBODY));
    const [dx, dy, dz] = [f.body.x - q.x, f.body.y - q.y, f.body.z + GRIP.up - q.z];
    const d = hypot(dx, dy) || 0.01;
    if (d < GRIP.ahead + q.spec.radius + 0.7) {
      f.grip = q.id;
      Object.assign(q, { hover: f.slot, flight: 0, float: 0, legs: 0, rocket: 0, dirty: true, grace: 0.3, graceSlot: f.slot, cause: world.note('swing', 'graviton', f.slot, q.cause, q.kind) });
      world.guns.unstick(q);
      this.tell('grip', f, q);
      return true;
    }
    const v = GRIP.pull / (1 + q.spec.mass * 0.05);
    Object.assign(q, { vx: (dx / d) * v, vy: (dy / d) * v, vz: max(1.4, min(9, dz * 4 + 1.2)), flight: 0, graceSlot: f.slot, grace: 0.25, dirty: true, cause: world.note('swing', 'graviton', f.slot, NOBODY, q.kind) });
    if (world.tick % 9 === 0) this.tell('suck', f, q);
    return true;
  }
  /** What it is pointed at, nearest to the middle first. */
  private find(f: Fighter): Thing | null {
    const { world } = this;
    let [best, near]: [Thing | null, number] = [null, Infinity];
    for (const t of world.things.values()) {
      if (t.held >= 0 || t.pad >= 0 || t.broken || t.hover >= 0 || t.id === f.aboard || t.spec.mass > GRIP.holds || t.spec.slab || t.spec.machine || t.kind === 'bees' || t.kind === 'arrow' || t.kind === 'bouncer') continue;
      if (t.spec.weapon && t.fuse <= 0 && t.flight <= 0) continue;
      const [dx, dy] = [t.x - f.body.x, t.y - f.body.y];
      const d = hypot(dx, dy);
      const off = abs(atan2(sin(atan2(dy, dx) - f.aim), cos(atan2(dy, dx) - f.aim)));
      if (d > GRIP.reach || off > max(0.13, (GRIP.wide + t.spec.radius) / max(0.5, d)) || abs(t.z - f.body.z) > 4 || !world.reaches(f, t)) continue;
      // What is loose comes before what is planted, and what is coming at you before both.
      const score = d + off * 6 + (t.fixed || ROOTED.has(t.kind) ? 4 : 0) - (hypot(t.vx, t.vy) > 6 ? 3 : 0);
      if (score < near) [best, near] = [t, score];
    }
    return best;
  }

  /** One tick of floating in front of somebody. */
  hover(t: Thing): void {
    const { world } = this;
    const f = world.fighters.get(t.hover);
    if (!f || !world.active(f) || f.grip !== t.id || f.hand?.id !== 'graviton') {
      if (f?.grip === t.id) f.grip = -1;
      t.hover = -1;
      return;
    }
    const out = GRIP.ahead + t.spec.radius;
    // Not through the wall. It stays on this side, and closer.
    const wall = world.guns.cast({ x: f.body.x, y: f.body.y, z: f.body.z + 0.7, a: f.aim, up: 0, range: out + t.spec.radius, skip: f.slot, thing: t.id }).find((h) => h.wall);
    const d = wall ? max(0.35, wall.d - t.spec.radius) : out;
    const at = { x: f.body.x + cos(f.aim) * d, y: f.body.y + sin(f.aim) * d, z: f.body.z + GRIP.up + sin(world.tick * 0.16 + t.id) * 0.06 - min(0.3, tallOf(t) * 0.2) };
    const [x, y] = [t.x, t.y];
    t.x += (at.x - t.x) * 0.42;
    t.y += (at.y - t.y) * 0.42;
    t.z += (max(at.z, world.floorAt(at.x, at.y, f.body.z + 0.6)) - t.z) * 0.42;
    Object.assign(t, { vx: (t.x - x) / DT, vy: (t.y - y) / DT, vz: 0, floor: world.floorAt(t.x, t.y, t.z + 0.3), dirty: true, grace: 0.2, graceSlot: f.slot });
    t.a += DT * 1.3;
    if (Number.isFinite(t.ttl)) t.ttl = max(t.ttl, 2);
  }
  private fling(f: Fighter, t: Thing, w: WeaponSpec): void {
    const { world } = this;
    f.grip = t.hover = -1;
    f.cool = w.cooldown;
    f.safe = 0;
    f.stats.swings++;
    f.decision = `launching ${t.spec.a}`;
    const v = max(GRIP.least, GRIP.out - t.spec.mass * GRIP.heavy) * world.chaos.projectileSpeed;
    const up = world.guns.slope(f, f.aim, 18);
    Object.assign(t, {
      vx: cos(f.aim) * v, vy: sin(f.aim) * v, vz: up * v + 1.6 + min(2, t.spec.mass * 0.15), flight: 0, bounces: 0, cause: world.note('throw', t.kind, f.slot, t.cause), grace: 0.35, graceSlot: f.slot, dirty: true,
    });
    world.rides.struck(t);
    if (t.kind === 'honker') world.geese.slapped(t, f);
    this.tell('fling', f, t, kindCode(t.kind));
    if (f.aboard >= 0) world.rides.recoil(f, f.aim, 14);
    else {
      f.body.vx -= cos(f.aim) * 2.5;
      f.body.vy -= sin(f.aim) * 2.5;
    }
    world.useUp(f);
  }
  /** Nothing in it, and somebody in front of it: they get the draught. */
  punt(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const act = world.note('swing', w.id, f.slot, NOBODY);
    let did = false;
    f.stats.swings++;
    for (const o of world.living()) {
      if (o === f || abs(o.body.z - f.body.z) > 1.7 || !world.reaches(f, o.body) || !world.inArc(f, o.body.x, o.body.y, BODY_RADIUS, w.range, w.arc)) continue;
      did = world.hurt(o, { amount: world.guns.worth(w), kind: w.kind, cause: world.note('hit', w.id, NOBODY, act, 'owl', o.slot), dx: cos(f.aim), dy: sin(f.aim), knock: w.knockback, lift: w.lift, stun: w.stun, key: `m${f.slot}` }) > 0 || did;
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.pad >= 0 || t.id === f.aboard || t.spec.slab || abs(t.z - f.body.z) > 2 || t.broken || !world.inArcThing(f, t, w.range, w.arc)) continue;
      if (t.fixed && t.spec.mass <= GRIP.punts && !t.spec.machine) world.tricks.uproot(t, act);
      if (!world.things.has(t.id)) continue;
      did = world.guns.knock(t, 30, w.shove, f.aim, act, w.id, f) || did;
    }
    world.machines.swiped(f, w.range, w.damage, act, false);
    world.rides.recoil(f, f.aim, 13);
    this.tell('punch', f, { x: f.body.x + cos(f.aim) * w.range, y: f.body.y + sin(f.aim) * w.range, z: f.body.z + 0.6 });
    if (!did) return;
    f.stats.hits++;
    world.useUp(f);
  }
  drop(f: Fighter): void {
    this.tug.delete(f.slot);
    if (f.grip < 0) return;
    const t = this.world.things.get(f.grip);
    f.grip = -1;
    if (t?.hover === f.slot) Object.assign(t, { hover: -1, vx: cos(f.aim) * 1.5, vy: sin(f.aim) * 1.5, vz: 1, dirty: true });
  }
  private tell(s: ActId, f: Fighter, at: { x: number; y: number; z: number }, n?: number): void {
    this.world.emit({ k: 'act', s, w: weaponCode('graviton'), p: f.slot, x: round(at.x * 100), y: round(at.y * 100), z: round(at.z * 100), ...(n === undefined ? {} : { n }) });
  }
}
