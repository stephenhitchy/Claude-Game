import { TICK_DT } from '../../constants.ts';
import { aloft, BODY_RADIUS, BUTTON, DASH_COOLDOWN, type Input, RUN_SPEED } from '../movement.ts';
import { footing } from '../ground.ts';
import { tug } from '../rope.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { ROOTED, type ThingKind } from './things.ts';
import { weapon, weaponCode, type WeaponSpec } from './weapons.ts';
import { rectOf, tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const { hypot, cos, sin, atan2, min, max, abs } = Math;
const DT = TICK_DT;
const wrap = (a: number) => atan2(sin(a), cos(a));

/** Getting in, getting it going, and what it can and cannot do after that. Tiles and seconds. There is no brake. */
export const RIDE = {
  /** Off you go, off it goes, and with a kick at the floor. */
  launch: 9.6, shove: 13, kick: 5,
  /** Ticks between one rattle and the next, for whoever does the sound. */
  rattle: 12,
  /** As fast as it gets, and as fast as somebody pushing with one foot can start it. */
  top: 16, scoot: 4.4, push: 9,
  /** Radians a second it turns: when it is hardly moving, and flat out. */
  turn: [4.2, 1.9],
  /** Steering in the air, for as long as there is some. */
  air: 9,
  /** Met something at this speed, and whoever was in it carries on without it. */
  crash: 5.8,
  /** Waist high, and only high enough up to here. */
  railing: 9.5,
  /** Fast enough to pick somebody up in passing. */
  scoops: 4.6,
  /** Ticks before somebody who did not ask to be in it can get out. */
  caught: 11,
  /** Ticks before the same person can be picked up again. Once is shopping. */
  again: 60,
  /** On castors: sent off, sat down in, one push with a foot, as fast as feet can keep it, how hard they push, and as fast as it goes. */
  chair: { shove: 12.5, launch: 5.5, kick: 7, scoot: 4.9, push: 13, top: 14 },
  /** Radians a second for somebody who has just been sat down, and for a chair that has been hit; how quickly that wears off. */
  spin: 15, slapped: 11, dizzy: 0.95,
} as const;
/** How far forward the `i`th of `n` sits, in tiles. The driver is at the back, the shopping at the front. */
export const pew = (i: number, n: number): number => (n < 2 ? -0.02 : 0.74 * i - 0.34);
/** Heavy enough to stand on while it is on its way up. */
const RAFT = 5;
/** What an item turns into once it is on the floor. */
const ROLLING: Partial<Record<string, ThingKind>> = { trolley: 'basket', chair: 'swivel' };
const called = (t: Thing) => (t.spec.castors ? 'an office chair' : 'a shopping cart');
/** Slopes pull this hard on things that roll. */
const HILL = 12;
/** Loose, and with less drag than this, it goes downhill by itself. */
const ROLLS = 5.1;

/**
 * Being in or on something that goes somewhere. Nothing in here knows what a shopping cart is. Anything with a `seat` can be sat in, anything
 * heavy with balloons on it can be stood on, and whatever happens to it then (ropes, taxis, slopes, bats, more balloons) happens to
 * whoever is in it, because all they do is go where it goes.
 */
export class Rides {
  constructor(private readonly world: ChaosWorld) {}

  /** What they are in, if it is still there. */
  of(f: Fighter): Thing | null {
    if (f.aboard < 0) return null;
    const t = this.world.things.get(f.aboard);
    if (!t) f.aboard = -1;
    return t ?? null;
  }
  /** Whoever is in it, in the order they got in. The first one is steering. */
  crew(t: Thing): Fighter[] {
    const out: Fighter[] = [];
    for (const f of this.world.fighters.values()) if (f.aboard === t.id) out.push(f);
    return out.length > 1 ? out.sort((a, b) => a.boarded - b.boarded || a.slot - b.slot) : out;
  }
  private seat(t: Thing): { up: number; room: number } | null {
    if (t.broken || t.fixed) return null;
    const { seat } = t.spec;
    if (seat) return { up: seat.up, room: seat.room + (t.mut === 'giant' ? 1 : 0) };
    return t.float > 0 && t.spec.mass >= RAFT && !t.spec.weapon ? { up: tallOf(t), room: 4 } : null;
  }
  /** How far up in it they are. A raft that has run out of balloons is still under them until it lands. */
  private up(t: Thing): number {
    return t.spec.seat?.up ?? tallOf(t);
  }

  /** Where that puts them. Half a car may be inside a building. Nobody on it is. */
  private where(f: Fighter, t: Thing): { x: number; y: number; z: number } {
    return { x: max(BODY_RADIUS, t.x + f.seat.x), y: max(BODY_RADIUS, t.y + f.seat.y), z: t.z + this.up(t) };
  }

  /** In. Returns whether there was room. */
  board(f: Fighter, t: Thing, caught = false): boolean {
    const { world } = this;
    const s = this.seat(t);
    if (!s || f.aboard >= 0 || f.dead > 0 || f.plunge > 0 || (t.spec.seat && f.big > 0) || this.crew(t).length >= s.room) return false;
    world.tricks.release(f);
    world.washer.drop(f);
    const b = f.body;
    f.aboard = t.id;
    f.boarded = world.tick;
    f.caught = caught;
    f.flop = NOBODY;
    f.swing = null;
    // On a raft you are wherever you were standing. In a seat you are in the seat.
    f.seat = t.spec.seat ? { x: 0, y: 0 } : { x: b.x - t.x, y: b.y - t.y };
    Object.assign(b, { dash: 0, hop: false, wings: false, vz: 0, coyote: 0, buffer: 0 });
    if (Number.isFinite(t.ttl)) t.ttl = max(t.ttl, 10);
    return true;
  }
  /** Out, with whatever speed it had. */
  out(f: Fighter): Thing | null {
    const t = this.of(f);
    if (!t) return null;
    f.aboard = -1;
    const b = f.body;
    Object.assign(b, { ...this.where(f, t), vx: t.vx, vy: t.vy, vz: max(0, t.vz) });
    b.floor = this.world.floorAt(b.x, b.y, b.z);
    f.peak = f.stood = b.z;
    // Neither of them is in the other's way for a moment.
    if (t.grace < 0.45) Object.assign(t, { grace: 0.45, graceSlot: f.slot });
    return t;
  }
  /** It is not going to be there in a moment. */
  empty(t: Thing): void {
    for (const f of this.crew(t)) this.out(f);
  }

  /** E, next to one: get in, and push off if it was not going anywhere. */
  hail(f: Fighter): boolean {
    const { world } = this;
    let [near, best]: [number, Thing | null] = [1.15, null];
    for (const t of world.things.values()) {
      if (!t.spec.seat || t.held >= 0 || abs(t.z - f.body.z) > 0.9) continue;
      const d = hypot(t.x - f.body.x, t.y - f.body.y);
      if (d < near && world.reaches(f, t)) [near, best] = [d, t];
    }
    if (!best || !this.board(f, best)) return false;
    const cause = world.note('dash', best.kind, f.slot, world.causes.get(best.cause) && hypot(best.vx, best.vy) > 2 ? best.cause : NOBODY);
    best.cause = cause;
    if (hypot(best.vx, best.vy) < 3) this.go(best, f.aim, best.spec.castors ? RIDE.chair.scoot : RIDE.scoot);
    f.decision = `getting into ${called(best)}`;
    this.tell('board', f, best);
    return true;
  }
  private go(t: Thing, a: number, v: number): void {
    // Counted on from the way it was facing, so that nobody sees it go the long way round. Castors do not care which way anything is facing.
    Object.assign(t, { vx: cos(a) * v, vy: sin(a) * v, a: t.spec.castors ? t.a : t.a + wrap(a - t.a), dirty: true });
  }

  /** Left click with one in your wings: down on the road, in, and away. */
  launch(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const cause = world.note('dash', w.id, f.slot, NOBODY);
    const all = this.unfold(f, w, cause, f.hand?.mut ?? 'none');
    if (!all.length) return;
    const v = (all[0]!.spec.castors ? RIDE.chair.launch : RIDE.launch) * world.chaos.projectileSpeed;
    all.forEach((t, i) => this.go(t, f.aim, v - i * 0.6));
    f.stats.swings++;
    if (!world.rules.arcade) {
      f.hand = null;
      f.cool = 0.12;
    }
    f.decision = all[0]!.spec.castors ? 'sitting down on the job' : 'getting into a shopping cart';
    this.board(f, all[0]!);
    this.tell('board', f, all[0]!, Math.round(v * 100));
  }
  /** Right click: off it goes, by itself, to pick somebody up. */
  shove(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const cause = world.note('throw', w.id, f.slot, NOBODY);
    const all = this.unfold(f, w, cause, f.hand?.mut ?? 'none');
    if (!all.length) return;
    const v = (all[0]!.spec.castors ? RIDE.chair.shove : RIDE.shove) * world.chaos.projectileSpeed;
    all.forEach((t, i) => {
      this.go(t, f.aim + (i - (all.length - 1) / 2) * 0.24, v);
      Object.assign(t, { grace: 0.6, graceSlot: f.slot });
    });
    f.stats.swings++;
    if (!world.rules.arcade) f.hand = null;
    f.decision = all[0]!.spec.castors ? 'calling a meeting' : 'returning a shopping cart';
    this.tell('shove', f, all[0]!, Math.round(v * 100));
  }
  /** One of them, or a big one, or three in a row. */
  private unfold(f: Fighter, w: WeaponSpec, cause: number, mut: Thing['mut']): Thing[] {
    const { world } = this;
    const out: Thing[] = [];
    const n = mut === 'triplets' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.15;
      const t = world.spawn(ROLLING[w.id] ?? 'basket', f.body.x + cos(f.aim) * 0.35 - sin(f.aim) * side, f.body.y + sin(f.aim) * 0.35 + cos(f.aim) * side, f.body.z, cause);
      if (!t) break;
      t.mut = mut === 'giant' ? 'giant' : 'none';
      t.a = f.aim;
      out.push(t);
    }
    return out;
  }

  /** One tick of somebody who is in something. False if they are not, or have just stopped being. */
  step(f: Fighter, input: Input): boolean {
    const t = this.of(f);
    if (!t) return false;
    const { world } = this;
    const b = f.body;
    const buttons = input.buttons ?? 0;
    const jump = (buttons & BUTTON.jump) !== 0;
    const fresh = jump && !b.held;
    b.held = jump;
    b.cool = max(0, b.cool - DT);
    b.stun = max(0, b.stun - DT);
    // It has come down, and is furniture again. They are standing on it.
    if (t.fixed || t.broken) {
      this.out(f);
      return false;
    }
    if (fresh && b.stun <= 0 && world.tick - f.boarded > (f.caught ? RIDE.caught : 5)) {
      this.out(f);
      Object.assign(b, { vz: 8.2, hop: true, held: true, spent: false });
      f.thrown = NOBODY;
      this.tell('bail', f, t);
      return false;
    }
    // Whoever has hold of them has hold of it.
    for (const p of world.tethers.pullsOn(f.slot) ?? []) {
      tug(t, p, this.up(t), DT, t.z <= t.floor + 0.02);
      t.dirty = true;
    }
    if (Number.isFinite(t.ttl)) t.ttl = max(t.ttl, 5);
    const [ix, iy] = [Number.isFinite(input.x) ? input.x : 0, Number.isFinite(input.y) ? input.y : 0];
    const m = hypot(ix, iy);
    if (!t.spec.seat) this.pace(f, t, ix, iy, m);
    else if (t.held < 0 && t.alive <= 0 && b.stun <= 0 && f.dance <= 0 && this.crew(t)[0] === f) this.steer(f, t, input, ix, iy, m);
    return f.aboard >= 0;
  }
  /** Walking about on the roof of a car that is four metres up. */
  private pace(f: Fighter, t: Thing, ix: number, iy: number, m: number): void {
    if (f.body.stun > 0 || m < 0.15) return;
    const k = (RUN_SPEED * 0.8 * DT) / max(1, m);
    f.seat.x += ix * k;
    f.seat.y += iy * k;
    f.body.a = atan2(iy, ix);
    const box = rectOf(t);
    const over = box ? abs(f.seat.x) > box.w / 2 + 0.3 || abs(f.seat.y) > box.d / 2 + 0.3 : hypot(f.seat.x, f.seat.y) > t.spec.radius + 0.3;
    if (!over) return;
    this.out(f);
    Object.assign(f.body, { vx: t.vx + (ix / m) * RUN_SPEED, vy: t.vy + (iy / m) * RUN_SPEED, hop: true, spent: false });
  }
  private steer(f: Fighter, t: Thing, input: Input, ix: number, iy: number, m: number): void {
    const v = hypot(t.vx, t.vy);
    const want = atan2(iy, ix);
    if (t.z > t.floor + 0.08) {
      if (m > 0.15) {
        t.vx += cos(want) * RIDE.air * DT;
        t.vy += sin(want) * RIDE.air * DT;
      }
      return;
    }
    if (t.spec.castors) return this.swivel(f, t, input, want, v, m);
    if (input.dash && f.body.cool <= 0) {
      // One foot out of the side, hard.
      f.body.cool = DASH_COOLDOWN;
      const a = v > 0.6 ? atan2(t.vy, t.vx) : m > 0.15 ? want : t.a;
      const to = min(RIDE.top, v + RIDE.kick);
      this.go(t, a, to);
      f.decision = 'going faster';
      this.tell('kick', f, t, Math.round(to * 100));
      return;
    }
    // Holding an umbrella up is the nearest thing it has to a brake.
    if (f.shelter > 0 && v > 0.5) {
      const k = max(0, v - 7.5 * DT) / v;
      t.vx *= k;
      t.vy *= k;
    }
    if (m < 0.15) return;
    if (v < 0.6) return this.go(t, want, v + RIDE.push * DT);
    const now = atan2(t.vy, t.vx);
    const [slow, fast] = RIDE.turn;
    const most = (slow + (fast - slow) * min(1, v / RIDE.top)) * DT;
    const a = now + max(-most, min(most, wrap(want - now)));
    this.go(t, a, v < RIDE.scoot ? min(RIDE.scoot, v + RIDE.push * DT) : v);
  }

  /** Castors. Any way you like, a push at a time, and it never quite stops when you meant it to. */
  private swivel(f: Fighter, t: Thing, input: Input, want: number, v: number, m: number): void {
    const { chair } = RIDE;
    // Whoever is not being spun looks where they are looking.
    if (abs(t.spin) < 2.5) t.a += max(-9 * DT, min(9 * DT, wrap(f.aim - t.a)));
    if (input.dash && f.body.cool <= 0) {
      f.body.cool = DASH_COOLDOWN;
      const a = m > 0.15 ? want : f.aim;
      const [x, y] = [t.vx + cos(a) * chair.kick, t.vy + sin(a) * chair.kick];
      const to = min(chair.top, hypot(x, y));
      this.go(t, atan2(y, x), to);
      f.decision = 'pushing off';
      this.tell('kick', f, t, Math.round(to * 100));
      return;
    }
    if (f.shelter > 0 && v > 0.5) {
      const k = max(0, v - 7.5 * DT) / v;
      t.vx *= k;
      t.vy *= k;
    }
    if (m < 0.15) return;
    // Feet only help up to a point. After that they only change its mind about where.
    const [x, y] = [t.vx + cos(want) * chair.push * DT, t.vy + sin(want) * chair.push * DT];
    const to = hypot(x, y);
    const k = to > max(chair.scoot, v) ? max(chair.scoot, v) / to : 1;
    Object.assign(t, { vx: x * k, vy: y * k, dirty: true });
  }
  /** Something has hit it. If it turns, it turns. */
  struck(t: Thing, hard = 1): void {
    if (!t.spec.castors) return;
    t.spin = (this.world.rng() < 0.5 ? -1 : 1) * RIDE.slapped * hard;
    this.say('spin', this.crew(t)[0]?.slot ?? -1, t, Math.round(abs(t.spin) * 100));
  }

  /** After everything has moved: whoever is in something is where it is. */
  settle(): void {
    const { world } = this;
    for (const f of world.fighters.values()) {
      const t = this.of(f);
      if (!t) continue;
      // Off the end of the street, or down a hole. They would rather not go with it.
      if (t.x > world.map.w + 0.3 || t.y > world.map.d + 0.3) {
        this.out(f);
        if (f.thrown === NOBODY) f.thrown = t.cause;
        continue;
      }
      const b = f.body;
      if (t.spec.seat) {
        const n = this.crew(t);
        const i = n.indexOf(f);
        const along = pew(i, n.length);
        f.seat = { x: cos(t.a) * along, y: sin(t.a) * along };
        if (f.dance <= 0) b.a = t.a;
      }
      Object.assign(b, { ...this.where(f, t), vx: t.vx, vy: t.vy, vz: 0 });
      b.floor = b.z;
      f.peak = f.stood = b.z;
    }
  }

  /** Wheels, and slopes, for one loose thing. */
  roll(t: Thing): void {
    const down = t.z <= t.floor + 0.05 && t.float <= 0 && t.vz <= 0.01;
    if (down && t.spec.wheels && (this.world.tick + t.id) % RIDE.rattle === 0 && hypot(t.vx, t.vy) > 2) this.say('roll', this.crew(t)[0]?.slot ?? -1, t, Math.round(hypot(t.vx, t.vy) * 100));
    if (down && this.world.sloped && (t.spec.wheels || (t.spec.drag < ROLLS && (!t.spec.weapon || t.fuse > 0)))) {
      const { on } = footing(this.world.underfoot(t.x, t.y), t.x, t.y, t.z + 0.06, 0.04, 0.12);
      if (on?.kind === 'rect' && on.slope) {
        const [ax, ay] = [-on.slope.x * HILL, -on.slope.y * HILL];
        // Whatever is lying still stays put unless the hill has a better argument than the road.
        if (hypot(ax, ay) > t.spec.drag * 1.05 || hypot(t.vx, t.vy) > 0.4) {
          t.vx += ax * DT;
          t.vy += ay * DT;
          t.dirty = true;
        }
      }
    }
    if (!t.spec.wheels) return;
    const v = hypot(t.vx, t.vy);
    const top = t.spec.castors ? RIDE.chair.top : RIDE.top;
    if (v > top && down) {
      t.vx *= top / v;
      t.vy *= top / v;
    }
    if (t.spec.castors) {
      if (!t.spin) return;
      t.a += t.spin * DT;
      t.spin *= Math.exp(-RIDE.dizzy * DT);
      if (abs(t.spin) < 0.6) t.spin = 0;
      t.dirty = true;
      return;
    }
    if (v > 0.4) t.a += max(-11 * DT, min(11 * DT, wrap(atan2(t.vy, t.vx) - t.a)));
  }
  /** Whatever somebody does while they are on wheels pushes them the other way. */
  recoil(f: Fighter, a: number, hard: number): void {
    const t = this.of(f);
    if (!t?.spec.wheels) return;
    t.vx -= (cos(a) * hard) / Math.sqrt(t.spec.mass);
    t.vy -= (sin(a) * hard) / Math.sqrt(t.spec.mass);
    t.dirty = true;
  }

  /** It has met somebody from the front. They are shopping now. */
  scoop(t: Thing, f: Fighter, v: number, nx: number, ny: number): boolean {
    const { world } = this;
    if (!t.spec.wheels || !t.spec.seat || v < RIDE.scoops || f.aboard >= 0 || world.tick - f.boarded < RIDE.again || (nx * t.vx + ny * t.vy) / v < 0.45) return false;
    const s = this.seat(t);
    if (!s || f.big > 0 || this.crew(t).length >= s.room) return false;
    const w = weapon(t.spec.was ?? 'trolley');
    const cause = world.note('hit', t.kind, NOBODY, t.cause, 'owl', f.slot);
    const did = world.hurt(f, { amount: w.damage + min(10, (v - RIDE.scoops) * 1.1), kind: w.kind, cause, dx: nx, dy: ny, knock: 0, lift: 0, stun: 0.2, key: `t${t.id}` });
    // Refused at the door, and the cart with it.
    if (!did && f.signedFor === `t${t.id}` && world.tick < f.signedUntil) return true;
    if (!did || f.dead > 0) return did > 0;
    if (!this.board(f, t, true)) return true;
    f.thrown = cause;
    f.decision = t.spec.castors ? 'being in a meeting' : 'being somebody\'s shopping';
    t.vx *= 0.92;
    t.vy *= 0.92;
    if (t.spec.castors) t.spin = (world.rng() < 0.5 ? -1 : 1) * RIDE.spin;
    this.tell('scoop', this.driver(t, f), t, Math.round(v * 100), f.slot);
    return true;
  }
  private driver(t: Thing, not: Fighter): Fighter {
    return this.crew(t).find((o) => o !== not) ?? this.world.fighters.get(this.world.causes.credit(t.cause)) ?? not;
  }

  /** It has stopped, or turned round. `vx`, `vy` is how it was going until then. */
  crash(t: Thing, into: number, vx: number, vy: number, off: string): void {
    if (into < RIDE.crash) return;
    const crew = this.crew(t);
    if (!t.spec.wheels && !crew.length) return;
    // Only waist high, but only just.
    if (off === 'railing' && into < RIDE.railing) return;
    const { world } = this;
    this.say('crash', crew[0]?.slot ?? -1, t, Math.round(into * 100));
    for (const f of crew) {
      this.out(f);
      const cause = world.note('crash', t.kind, NOBODY, t.cause, '', f.slot);
      Object.assign(f.body, { vx: vx * 0.9, vy: vy * 0.9, vz: 7 });
      f.thrown = cause;
      world.hurt(f, { amount: min(26, 4 + (into - RIDE.crash) * 2.4), kind: 'wall', cause, dx: vx || 0.01, dy: vy, knock: min(17, hypot(vx, vy) * 0.95), lift: 7.5, stun: 0.3, key: `t${t.id}` });
    }
  }
  /** Down again. A raft with people on it is a shock for everybody. */
  landed(t: Thing, hard: number): void {
    if (hard < 9) return;
    for (const f of this.crew(t)) {
      this.out(f);
      Object.assign(f.body, { vz: min(9, hard * 0.5), hop: true, spent: false });
    }
  }

  /** What is right under somebody's feet, if it could be torn up and flown. */
  under(f: Fighter): Thing | null {
    const b = f.body;
    if (aloft(b)) return null;
    for (const t of this.world.things.values()) if (t.fixed && !t.broken && ROOTED.has(t.kind) && t.spec.mass >= RAFT && abs(t.z + tallOf(t) - b.z) < 0.2 && this.world.near(t, b.x, b.y, 0.15)) return t;
    return null;
  }
  /** Coming down on top of one counts as getting on. */
  lands(t: Thing, f: Fighter): boolean {
    const b = f.body;
    // Not straight back into the one that has just thrown you out.
    if (f.aboard >= 0 || b.vz > 0.5 || b.stun > 0 || !this.seat(t) || (t.spec.seat && this.world.tick - f.boarded < RIDE.again)) return false;
    const over = b.z - (t.z + (t.spec.seat ? t.spec.height : tallOf(t)));
    if (over > 0.12 || over < -0.55 || !aloft(b)) return false;
    const box = rectOf(t);
    if (box ? abs(b.x - t.x) > box.w / 2 + 0.2 || abs(b.y - t.y) > box.d / 2 + 0.2 : hypot(b.x - t.x, b.y - t.y) > t.spec.radius + 0.1) return false;
    if (!this.board(f, t)) return false;
    if (t.spec.seat) this.tell('board', f, t);
    return true;
  }

  private tell(s: 'board' | 'shove' | 'scoop' | 'kick' | 'bail', f: Fighter, t: Thing, n?: number, o?: number): void {
    // Rafts have no sound of their own. Balloons do.
    if (t.spec.seat) this.say(s, f.slot, t, n, o);
  }
  private say(s: ActId, slot: number, t: Thing, n?: number, o?: number): void {
    const c = (q: number) => Math.round(q * 100);
    this.world.emit({ k: 'act', s, w: weaponCode(t.spec.was ?? 'trolley'), p: slot, x: c(t.x), y: c(t.y), z: c(t.z), ...(n === undefined ? {} : { n }), ...(o === undefined ? {} : { o }) });
  }
}
