import { TICK_DT } from '../../constants.ts';
import { BUTTON, height, type Input } from '../movement.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { kindCode } from './things.ts';
import { weapon, weaponCode, type WeaponId, type WeaponSpec } from './weapons.ts';
import { tallOf, type ChaosWorld, type Fighter, type Thing } from './world.ts';

const { hypot, cos, sin, max, min, abs, round, sqrt, ceil } = Math;
const DT = TICK_DT;

export const LEGENDS = {
  /** What a glass puts on you, and the most you can wear. */
  aegis: { each: 75, most: 150 },
  /** Seconds of not being there, and of being there again after doing something about it. */
  veil: { lasts: 9, slips: 0.55 },
  maul: { ahead: 1.1, jump: 12.5, high: 1.7 },
  /** Bees: how long, how fast (people run at 5.4), how often, how far they see, and how long they remember who threw them. */
  bees: { lasts: 7.5, speed: 6.3, turns: 0.13, rest: 0.38, near: 0.75, sees: 11, spares: 1.3 },
  /** The helicopter: how long, how fast it can look elsewhere, how often, how wide, and how far off. */
  gunship: { lasts: 9, speed: 11, every: 5, wide: 0.75, r: 1.35, reach: 26, takes: 14 },
  /** Last orders. */
  bell: { lasts: 10 },
} as const;

interface Swarm {
  left: number;
  foe: number;
  cool: number;
}
interface Air {
  left: number;
  cool: number;
  thing: number;
  hp: number;
}

/** The ones people tell each other about afterwards. */
export class Legends {
  private readonly swarms = new Map<number, Swarm>();
  private readonly air = new Map<number, Air>();
  /** Somebody has rung it. Everybody has this long. */
  last: { by: number; left: number; cause: number } | null = null;
  /** Once a night (supply.ts). */
  rung = false;
  constructor(private readonly world: ChaosWorld) {}

  /** Q, for the ones that go in a pocket. False if it is not one of these. */
  use(f: Fighter, id: WeaponId): boolean {
    const { world } = this;
    if (id === 'aegis') {
      f.guard = min(LEGENDS.aegis.most, f.guard + LEGENDS.aegis.each * (f.item?.mut === 'giant' ? 2 : 1));
      f.decision = 'drinking a shield';
      this.tell('gulp', id, f.slot, f.body, round(f.guard));
    } else if (id === 'veil') {
      f.unseen = LEGENDS.veil.lasts;
      f.glimpse = 0;
      f.decision = 'going unseen';
      this.tell('vanish', id, f.slot, f.body);
    } else if (id === 'gunship') this.call(f);
    else if (id === 'zerohour') {
      if (this.last) return true;
      this.last = { by: f.slot, left: LEGENDS.bell.lasts, cause: world.note('press', 'zerohour', f.slot, NOBODY) };
      this.rung = true;
      f.decision = 'starting the countdown';
      this.tell('toll', id, f.slot, f.body, LEGENDS.bell.lasts);
    } else return false;
    return true;
  }

  step(): void {
    const { world } = this;
    for (const f of world.fighters.values()) {
      if (f.unseen > 0) {
        f.unseen = max(0, f.unseen - DT);
        f.glimpse = max(0, f.glimpse - DT);
        if (f.swing || f.draw > 0) f.glimpse = LEGENDS.veil.slips;
        if (f.unseen <= 0) this.tell('seen', 'veil', f.slot, f.body);
      }
    }
    const { last } = this;
    if (!last) return;
    const by = world.fighters.get(last.by);
    if (!by || by.dead > 0 || by.away) {
      // Somebody has talked them out of it.
      this.last = null;
      if (by) this.tell('lapse', 'zerohour', last.by, by.body);
      return;
    }
    const was = ceil(last.left);
    last.left -= DT;
    if (last.left > 0) {
      if (ceil(last.left) !== was) this.tell('toll', 'zerohour', last.by, by.body, ceil(last.left));
      return;
    }
    this.last = null;
    this.time(by, last.cause);
  }
  /** Time, ladies and gentlemen. */
  private time(by: Fighter, cause: number): void {
    const { world } = this;
    const w = weapon('zerohour');
    this.tell('last', 'zerohour', by.slot, by.body);
    world.block.noise(by.body.x, by.body.y, 9, cause);
    for (const f of world.living()) {
      if (f === by) continue;
      const [dx, dy] = [f.body.x - by.body.x, f.body.y - by.body.y];
      world.hurt(f, { amount: w.damage, kind: 'blast', cause: world.note('blast', 'zerohour', NOBODY, cause, 'owl', f.slot), dx: dx || 0.01, dy, knock: w.knockback, lift: w.lift, stun: w.stun, key: `n${world.tick}` });
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.pad >= 0 || t.fixed || t.hover >= 0) continue;
      const [dx, dy] = [t.x - by.body.x, t.y - by.body.y];
      const d = hypot(dx, dy) || 1;
      if (t.drive) world.derail(t, cause, dx / d, dy / d);
      const v = 26 / sqrt(max(1, t.spec.mass));
      Object.assign(t, { vx: (dx / d) * v, vy: (dy / d) * v, vz: 8 / sqrt(max(1, t.spec.mass)), cause: world.note('blast', 'zerohour', NOBODY, cause, t.kind), dirty: true });
    }
  }

  /* ---------- the maul ---------- */

  /** ORDER. */
  slam(f: Fighter, w: WeaponSpec): void {
    const { world } = this;
    const { maul } = LEGENDS;
    const big = f.hand?.mut === 'giant' ? 1.3 : 1;
    const r = w.range * big;
    const act = world.note('swing', w.id, f.slot, NOBODY);
    const up = height(f.body) > 0.3;
    // In the air it goes off under you, and that is a way up.
    const ahead = up ? 0.3 : maul.ahead;
    const [x, y] = [f.body.x + cos(f.aim) * ahead, f.body.y + sin(f.aim) * ahead];
    f.stats.swings++;
    f.decision = 'slamming a thunder maul';
    let did = false;
    const tuned = world.rules.tuning?.maul;
    for (const o of world.living()) {
      if (o === f || abs(o.body.z - f.body.z) > maul.high || !world.reaches(f, o.body)) continue;
      const [dx, dy] = [o.body.x - x, o.body.y - y];
      const d = hypot(dx, dy);
      if (d > r + 0.4) continue;
      const k = 1 - 0.5 * (d / (r + 0.4));
      const direct = d < 0.95;
      did = world.hurt(o, {
        amount: (direct && tuned ? (up ? tuned.plunge : tuned.direct) : world.guns.worth(w) * (direct ? 1.45 : 1)) * k * big, kind: direct ? 'crush' : w.kind, cause: world.note('hit', w.id, NOBODY, act, 'owl', o.slot), dx: dx + cos(f.aim) * 0.6 || 0.01, dy: dy + sin(f.aim) * 0.6, knock: w.knockback * k, lift: w.lift * k, stun: w.stun, crit: direct,
        key: `m${f.slot}`,
      }) > 0 || did;
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.pad >= 0 || t.id === f.aboard || t.hover === f.slot || t.z > f.body.z + 2.6 || t.z + tallOf(t) < f.body.z - 0.2 || !world.near(t, x, y, r) || (!t.spec.slab && !world.reaches(f, t))) continue;
      const d = hypot(t.x - x, t.y - y) || 1;
      const a = Math.atan2(t.y - y, t.x - x);
      const k = max(0.35, 1 - 0.5 * (d / r));
      if (t.fixed && t.spec.slab && t.spec.hp === Infinity) continue;
      // Whatever was on its way here is on its way back.
      const flying = !t.fixed && (t.flight > 0 || t.z > t.floor + 0.35 || t.kind === 'arrow' || t.kind === 'comet');
      if (flying) world.guns.unstick(t);
      did = world.guns.knock(t, 52 * k * big, w.shove * k, flying ? f.aim : a, act, w.id, f) || did;
      if (!t.fixed && world.things.has(t.id)) t.vz = max(t.vz, (7 * k) / sqrt(max(1, t.spec.mass * 0.6)));
    }
    world.machines.swiped(f, w.range * 0.7, w.damage, act, false);
    world.machines.banged(x, y, f.body.z, r, act, 60);
    if (f.body.z < 1) world.block.jolt(x, y, r * 0.55, act);
    this.tell('slam', 'maul', f.slot, { x, y, z: f.body.z }, round(r * 100));
    if (f.aboard >= 0) world.rides.recoil(f, f.aim, 20);
    else if (up) f.body.vz = max(f.body.vz, maul.jump);
    if (did) f.stats.hits++;
    if (did || up) world.useUp(f);
  }

  /* ---------- bees ---------- */

  /** It was somebody's home. */
  burst(t: Thing): void {
    const { world } = this;
    const n = t.mut === 'giant' ? 2 : 1;
    world.emit({ k: 'break', id: t.id, t: kindCode(t.kind), x: round(t.x * 100), y: round(t.y * 100), z: round(t.z * 100), a: 0 });
    for (let i = 0; i < n; i++) {
      const q = world.spawn('bees', t.x, t.y, max(t.z, t.floor + 0.6), t.cause);
      if (!q) break;
      this.swarms.set(q.id, { left: LEGENDS.bees.lasts, foe: NOBODY, cool: 0.25 + i * 0.2 });
      Object.assign(q, { master: t.graceSlot, vx: 0, vy: 0, vz: 0 });
      this.tell('swarm', 'hive', t.graceSlot, q, round(LEGENDS.bees.lasts * 100));
    }
    world.remove(t);
  }
  /** They go for whoever is nearest. They have no idea whose side they are on. */
  buzz(t: Thing): void {
    const { world } = this;
    const { bees } = LEGENDS;
    const s = this.swarms.get(t.id);
    if (!s) return world.remove(t);
    s.left -= DT;
    s.cool = max(0, s.cool - DT);
    t.dirty = true;
    // Water, smoke, or the end of the day.
    const wet = world.zones.some((z) => (z.kind === 'puddle' || z.kind === 'geyser' || z.kind === 'fire') && z.z < t.z + 0.4 && t.z - z.z < 2 && hypot(z.x - t.x, z.y - t.y) < z.r + 0.2);
    if (wet) s.left -= DT * 5;
    if (s.left <= 0) {
      this.swarms.delete(t.id);
      this.tell('lapse', 'hive', t.master, t);
      return world.remove(t);
    }
    let foe = world.fighters.get(s.foe);
    if (!foe || !world.active(foe) || foe.unseen > 0 || hypot(foe.body.x - t.x, foe.body.y - t.y) > bees.sees || world.tick % 45 === 0) {
      foe = undefined;
      let near: number = bees.sees;
      for (const f of world.living()) {
        if (f.safe > 0 || f.unseen > 0 || (f.slot === t.master && s.left > bees.lasts - bees.spares)) continue;
        const d = hypot(f.body.x - t.x, f.body.y - t.y) + abs(f.body.z - t.z) * 0.6;
        if (d < near) [foe, near] = [f, d];
      }
      s.foe = foe?.slot ?? NOBODY;
    }
    if (!foe) {
      t.vx *= 0.94;
      t.vy *= 0.94;
      t.vz = 0;
    } else {
      const [dx, dy, dz] = [foe.body.x - t.x, foe.body.y - t.y, foe.body.z + 0.75 - t.z];
      const d = hypot(dx, dy) || 0.01;
      const v = d < 0.4 ? 2 : bees.speed;
      t.vx += ((dx / d) * v - t.vx) * bees.turns;
      t.vy += ((dy / d) * v - t.vy) * bees.turns;
      t.vz = max(-7, min(7, dz * 4));
      if (s.cool <= 0 && d < bees.near && abs(dz) < 0.9) {
        s.cool = bees.rest;
        const w = weapon('hive');
        const did = world.hurt(foe, { amount: w.damage, kind: w.kind, cause: world.note('bite', 'hive', NOBODY, t.cause, 'owl', foe.slot), dx, dy, knock: 0, lift: 0, stun: 0, key: `y${t.id}` });
        if (did) this.tell('sting', 'hive', t.master, t, undefined, foe.slot);
      }
    }
    t.x = max(0.2, t.x + t.vx * DT);
    t.y = max(0.2, t.y + t.vy * DT);
    t.z = max(0.3, t.z + t.vz * DT);
  }
  /** Something has gone off in the middle of them, or they have been washed. */
  scatter(t: Thing, by = 3): void {
    const s = this.swarms.get(t.id);
    if (s) s.left -= by;
  }

  /* ---------- the helicopter ---------- */

  private call(f: Fighter): void {
    const { world } = this;
    this.hang(f);
    const t = world.spawn('chopper', f.body.x + cos(f.aim) * 4, f.body.y + sin(f.aim) * 4, 0, world.note('press', 'gunship', f.slot, NOBODY));
    if (!t) return;
    t.master = f.slot;
    this.air.set(f.slot, { left: LEGENDS.gunship.lasts, cool: 0.8, thing: t.id, hp: f.hp + f.guard });
    f.air = t.id;
    f.decision = 'flying a gunship';
    this.tell('air', 'gunship', f.slot, f.body, round(LEGENDS.gunship.lasts * 100));
  }
  /** Somebody on the telephone to a helicopter. They stand there, and it does the rest. True while it does. */
  report(f: Fighter, input: Input): boolean {
    const { world } = this;
    const { gunship: news } = LEGENDS;
    if (f.air < 0) return false;
    const s = this.air.get(f.slot);
    const t = s && world.things.get(s.thing);
    // Nobody can talk to a helicopter while somebody is hitting them.
    if (!s || !t || f.body.stun > 0 || f.hp + f.guard < s.hp - news.takes) {
      this.hang(f);
      return false;
    }
    s.left -= DT;
    s.cool = max(0, s.cool - DT);
    if (s.left <= 0 || (input.buttons ?? 0) & ~f.buttons & BUTTON.jump) {
      this.hang(f);
      return false;
    }
    const m = hypot(input.x, input.y);
    const k = m > 1 ? 1 / m : 1;
    t.vx += (input.x * k * news.speed - t.vx) * 0.25;
    t.vy += (input.y * k * news.speed - t.vy) * 0.25;
    t.x = max(0.4, min(world.map.w - 0.4, t.x + t.vx * DT));
    t.y = max(0.4, min(world.map.d - 0.4, t.y + t.vy * DT));
    t.z = world.floorAt(t.x, t.y);
    t.dirty = true;
    if ((input.buttons ?? 0) & BUTTON.attack && s.cool <= 0) {
      s.cool = news.every / 30;
      this.edition(f, t);
    }
    return true;
  }
  /** Extra. Extra. */
  private edition(f: Fighter, t: Thing): void {
    const { world } = this;
    const { gunship: news } = LEGENDS;
    const w = weapon('gunship');
    const a = world.rng() * 7;
    const d = sqrt(world.rng()) * news.wide;
    const [x, y] = [t.x + cos(a) * d, t.y + sin(a) * d];
    // From above, so a roof over your head is a roof over your head.
    const z = world.floorAt(x, y);
    const act = world.note('throw', 'gunship', NOBODY, t.cause);
    this.tell('shot', 'gunship', f.slot, { x, y, z });
    for (const o of world.living()) {
      const [dx, dy] = [o.body.x - x, o.body.y - y];
      const q = hypot(dx, dy);
      if (q > news.r || abs(o.body.z - z) > 1.2) continue;
      world.hurt(o, { amount: w.damage * (1 - 0.3 * (q / news.r)), kind: w.kind, cause: world.note('hit', 'gunship', NOBODY, act, 'owl', o.slot), dx: dx || 0.01, dy, knock: w.knockback, lift: w.lift, stun: w.stun, key: `e${world.tick}` });
    }
    for (const q of [...world.things.values()]) {
      if (q === t || q.held >= 0 || q.pad >= 0 || q.broken || q.kind === 'bees' || q.kind === 'chopper' || (q.spec.slab && q.spec.hp === Infinity) || !world.near(q, x, y, 0.5) || abs(q.z + (q.spec.slab ? tallOf(q) : 0) - z) > 1.6) continue;
      world.guns.knock(q, w.damage, w.shove, Math.atan2(q.y - y, q.x - x), act, 'gunship');
    }
  }
  hang(f: Fighter): void {
    const s = this.air.get(f.slot);
    if (!s) return void (f.air = -1);
    this.air.delete(f.slot);
    f.air = -1;
    const t = this.world.things.get(s.thing);
    if (t) this.world.remove(t);
    this.tell('lapse', 'gunship', f.slot, f.body);
  }

  tell(s: ActId, id: WeaponId, p: number, at: { x: number; y: number; z: number }, n?: number, o?: number): void {
    this.world.emit({ k: 'act', s, w: weaponCode(id), p, x: round(at.x * 100), y: round(at.y * 100), z: round(at.z * 100), ...(n === undefined ? {} : { n }), ...(o === undefined || o < 0 ? {} : { o }) });
  }
}
