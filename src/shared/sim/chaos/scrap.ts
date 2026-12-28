import { TICK_DT } from '../../constants.ts';
import { aloft, height } from '../movement.ts';
import type { ThingRow } from '../round.ts';
import { NOBODY } from './causes.ts';
import { kindCode } from './things.ts';
import { RARITIES, weapon, weaponCode, WEAPON_IDS, type WeaponId } from './weapons.ts';
import type { ChaosWorld, Fighter } from './world.ts';

const { sin, cos, hypot, max, min, atan2, abs, PI } = Math;
const DT = TICK_DT;
const c100 = (n: number) => Math.round(n * 100);
type At = readonly [x: number, y: number, z: number];

/**
 * What a scrapyard has: something that comes down, something that picks things
 * up, and something on a chain. Like the rest of the building, none of it knows
 * which map it is on, and whoever set it off owns what it does.
 */
export interface Scrapyard {
  /** Comes down on whatever is under it. What goes in as a bad idea comes out as a worse one. */
  press?: Press;
  /** Asleep, on a chain this long. Throw it something and it is your dog for a bit. */
  dog?: { x: number; y: number; z?: number; chain: number; kennel: readonly [x: number, y: number] };
  /** Picks up anything made of metal, and whoever is holding it, and takes it from the first of these to the second. */
  magnet?: { name: string; way: readonly [readonly [x: number, y: number], readonly [x: number, y: number]]; z: number; r: number };
}
export interface Press {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  every: number;
  from: number;
  /** Where it all comes out, and how fast. */
  out: At;
  v: At;
  /** Where something ordinary is dropped every third time, on its way in. Somebody ought to get to it first. */
  feed?: At;
}
/** How high it waits, how long it shudders first, how fast it comes, how long it stays, how slowly it goes back. */
export const PRESS = { up: 2.7, low: 0.22, warn: 1.2, slam: 0.17, hold: 0.6, rise: 2.4, dmg: 74 } as const;
/** Where the bottom of it is. The clock decides, so everybody sees the same one and nobody has to be told. */
export function pressAt(p: Press, tick: number): { z: number; mood: 'up' | 'warn' | 'slam' | 'down' | 'rise' } {
  let t = (tick * DT + p.from) % p.every;
  const { up, low, warn, slam, hold, rise } = PRESS;
  if (t < warn) return { z: up, mood: 'warn' };
  if ((t -= warn) < slam) return { z: up + (low - up) * (t / slam) ** 2, mood: 'slam' };
  if ((t -= slam) < hold) return { z: low, mood: 'down' };
  if ((t -= hold) < rise) return { z: low + (up - low) * (t / rise), mood: 'rise' };
  return { z: up, mood: 'up' };
}

export const DOG_ID = 294;
export const MAGNET_ID = 295;
/** What it is doing, as sent. */
export const DOG = { asleep: 0, awake: 1, chase: 2, home: 3, friend: 4 } as const;
const BITE = { near: 0.85, dmg: 28, speed: 7.6, ears: 9, growl: 0.75, bored: 3.2, cool: 0.85, again: 2.4, loyal: 18 } as const;
const HUM = { warn: 0.95, high: 3.5, along: 5.2, drop: 0.5, rest: 7 } as const;
/** Weapons are not things that carry current. They are things that a magnet would like. */
const MAGNETIC: ReadonlySet<WeaponId> = new Set<WeaponId>(['pan', 'button', 'mic', 'disco', 'drink', 'umbrella', 'trolley', 'chair', 'lance', 'sniper', 'gunship', 'zerohour', 'bow', 'graviton', 'aurum']);
const tierUp = (id: WeaponId) => RARITIES[min(RARITIES.length - 1, RARITIES.indexOf(weapon(id).rarity) + 1)]!;

export class Scrap {
  dog: { x: number; y: number; z: number; a: number; mood: keyof typeof DOG; t: number; cool: number; friend: number; loyal: number; cause: number } | null = null;
  magnet: { x: number; y: number; z: number; mood: 'rest' | 'hum' | 'lift' | 'along' | 'drop' | 'back'; t: number; cause: number; owls: Set<number>; things: Set<number> } | null = null;
  private readonly at: Scrapyard;
  private readonly seen = { dog: '', magnet: '' };
  /** Who has been bitten lately. It likes a change. */
  private readonly bitten = new Map<number, number>();

  constructor(private readonly world: ChaosWorld) {
    this.at = world.map.gigs ?? {};
    const { dog, magnet } = this.at;
    if (dog) this.dog = { x: dog.kennel[0], y: dog.kennel[1], z: dog.z ?? 0, a: 0.6, mood: 'asleep', t: 0, cool: 0, friend: NOBODY, loyal: 0, cause: NOBODY };
    if (magnet) this.magnet = { x: magnet.way[0][0], y: magnet.way[0][1], z: magnet.z, mood: 'rest', t: 0, cause: NOBODY, owls: new Set(), things: new Set() };
  }
  get any(): boolean {
    return !!(this.at.press || this.dog || this.magnet);
  }
  step(): void {
    if (this.at.press) this.stepPress(this.at.press);
    if (this.dog) this.stepDog(this.dog, this.at.dog!);
    if (this.magnet) this.stepMagnet(this.magnet, this.at.magnet!);
  }
  private say(id: string, s: number, at: { x: number; y: number; z?: number }, more: { n?: number; p?: number } = {}): void {
    this.world.emit({ k: 'gig', id, s, x: c100(at.x), y: c100(at.y), z: c100(at.z ?? 0), ...more });
  }

  /* ---------- the press ---------- */

  private stepPress(p: Press): void {
    const { tick } = this.world;
    const [was, now] = [pressAt(p, tick - 1).mood, pressAt(p, tick).mood];
    if (was === now) return;
    if (now === 'warn') this.say('press', 0, { x: p.x, y: p.y, z: 1 });
    if (now === 'down') this.squash(p);
    if (now === 'rise' && p.feed && this.times++ % 3 === 0) this.world.spawn(this.world.rng() < 0.6 ? 'trash' : 'tire', ...(p.feed as [number, number, number]), NOBODY);
  }
  private times = 0;
  private squash(p: Press): void {
    const { world } = this;
    const base = p.z ?? 0;
    const under = (o: { x: number; y: number; z: number }, m: number) => abs(o.x - p.x) < p.w / 2 + m && abs(o.y - p.y) < p.d / 2 + m && o.z > base - 0.3 && o.z < base + 1.7;
    const [ox, oy, oz] = p.out;
    const v = hypot(p.v[0], p.v[1]) || 1;
    this.say('press', 1, { x: p.x, y: p.y, z: base });
    for (const f of world.living()) {
      if (!under(f.body, 0)) continue;
      const cause = world.note('hit', 'press', NOBODY, f.thrown, 'owl', f.slot);
      if (!world.hurt(f, { amount: PRESS.dmg, kind: 'crush', cause, dx: 0, dy: 0, knock: 0, lift: 0, stun: 0.9, key: 'press' })) continue;
      // Out of the side, like soap.
      Object.assign(f.body, { x: ox + (world.rng() - 0.5) * 0.8, y: oy, z: oz + 0.1, vx: p.v[0], vy: p.v[1], vz: p.v[2], dash: 0, hop: false });
      f.thrown = cause;
      f.trail = [];
      f.decision = 'standing where the cars go';
      // You went in with a frying pan.
      if (!world.rules.arcade && f.hand && f.dead <= 0) {
        const id = this.better(f.hand.id);
        if (weapon(id).slot === 'weapon') {
          f.hand = { id, charges: weapon(id).charges, mut: f.hand.mut };
          f.swing = null;
          world.emit({ k: 'take', p: f.slot, w: weaponCode(id) });
          this.say('press', 2, { x: ox, y: oy, z: oz }, { p: f.slot, n: weaponCode(id) });
        }
      }
    }
    let best: WeaponId | null = null;
    let junk = 0;
    for (const t of [...world.things.values()]) {
      if (t.fixed || t.drive || t.held >= 0 || t.spec.slab || !under(t, 0.1)) continue;
      if (t.spec.explosive) {
        world.punish(t, 200, t.cause);
        continue;
      }
      if (t.spec.weapon) best = !best || RARITIES.indexOf(weapon(t.spec.weapon).rarity) > RARITIES.indexOf(weapon(best).rarity) ? t.spec.weapon : best;
      else junk++;
      world.remove(t);
    }
    if (!best && !junk) return;
    // Two bad ideas go in. One worse idea comes out.
    const id = best && this.better(best);
    const t = id ? world.supply.unpack(id, 'none', ox, oy, oz + 0.6) : world.spawn('can', ox, oy, oz + 0.6, NOBODY);
    if (!t) return;
    Object.assign(t, { vx: (p.v[0] / v) * 3, vy: (p.v[1] / v) * 3, vz: 7, dirty: true });
    this.say('press', id ? 2 : 3, { x: ox, y: oy, z: oz }, { n: weaponCode(id) });
  }
  /** Something from the next shelf up. */
  private better(id: WeaponId): WeaponId {
    const tier = tierUp(id);
    const all = WEAPON_IDS.filter((o) => o !== id && weapon(o).rarity === tier && weapon(o).weight > 0 && weapon(o).slot === 'weapon' && weapon(o).category === 'standard' && this.world.supply.allows(o));
    return all[Math.floor(this.world.rng() * all.length)] ?? id;
  }

  /* ---------- the dog ---------- */

  /** Something was loud over there. */
  heard(x: number, y: number, n: number, cause: number): void {
    const d = this.dog;
    if (d?.mood === 'asleep' && n >= 1 && hypot(x - d.x, y - d.y) < BITE.ears * min(2, 0.6 + n * 0.2)) this.wake(cause);
  }
  wake(cause: number): void {
    const d = this.dog;
    if (!d || d.mood !== 'asleep') return;
    Object.assign(d, { mood: 'awake', t: BITE.growl, cause });
    this.say('dog', 0, d);
  }
  /** Hitting a dog does not stop it. It gives it a moment to think about who you are. */
  poked(f: Fighter, reach: number): void {
    const d = this.dog;
    if (!d || abs(d.z - f.body.z) > 1 || hypot(d.x - f.body.x, d.y - f.body.y) > reach) return;
    if (d.mood === 'asleep') return this.wake(f.thrown);
    if (d.cool > 0.3) return;
    d.cool = 0.9;
    this.say('dog', 4, d, { p: f.slot });
  }
  private stepDog(d: NonNullable<Scrap['dog']>, at: NonNullable<Scrapyard['dog']>): void {
    const { world } = this;
    d.t -= DT;
    d.cool = max(0, d.cool - DT);
    if (d.friend !== NOBODY && (d.loyal -= DT) <= 0) d.friend = NOBODY;
    this.fetch(d);
    if (d.mood === 'asleep') {
      // Everybody tiptoes. Nobody tiptoes well.
      const f = world.living().find((o) => o.slot !== d.friend && !aloft(o.body) && abs(o.body.z - d.z) < 0.8 && hypot(o.body.x - d.x, o.body.y - d.y) < (o.body.dash > 0 ? 2.6 : 1.15));
      if (f) this.wake(f.thrown);
      return;
    }
    if (d.mood === 'awake') {
      if (d.t <= 0) Object.assign(d, { mood: 'chase', t: BITE.bored });
      return;
    }
    const prey = world.living()
      .filter((f) => f.slot !== d.friend && f.safe <= 0 && world.tick > (this.bitten.get(f.slot) ?? 0) && height(f.body) < 1.6 && abs(f.body.z - d.z) < 1.2 && hypot(f.body.x - at.x, f.body.y - at.y) < at.chain + 0.7)
      .sort((a, b) => hypot(a.body.x - d.x, a.body.y - d.y) - hypot(b.body.x - d.x, b.body.y - d.y))[0];
    if (prey) d.t = BITE.bored;
    if (prey && d.mood === 'home') d.mood = 'chase';
    if (!prey && d.mood === 'chase' && d.t <= 0) d.mood = 'home';
    const [tx, ty] = prey ? [prey.body.x, prey.body.y] : d.mood === 'home' ? at.kennel : [d.x, d.y];
    const far = hypot(tx - d.x, ty - d.y);
    if (d.mood === 'home' && far < 0.15) {
      Object.assign(d, { mood: 'asleep', cause: NOBODY });
      this.say('dog', 2, d);
      return;
    }
    if (far > 0.05) d.a = atan2(ty - d.y, tx - d.x);
    if (far > 0.05 && d.cool <= 0) {
      const step = min(far, (prey ? BITE.speed : 2.6) * DT);
      d.x += cos(d.a) * step;
      d.y += sin(d.a) * step;
      const [cx, cy] = [d.x - at.x, d.y - at.y];
      const long = hypot(cx, cy);
      // As far as the chain goes, and not one link more.
      if (long > at.chain) [d.x, d.y] = [at.x + (cx / long) * at.chain, at.y + (cy / long) * at.chain];
    }
    if (!prey || d.cool > 0 || hypot(prey.body.x - d.x, prey.body.y - d.y) > BITE.near) return;
    d.cool = BITE.cool;
    this.bitten.set(prey.slot, world.tick + Math.round(BITE.again / DT));
    const cause = world.note('hit', 'dog', d.friend, d.cause, 'owl', prey.slot);
    if (world.hurt(prey, { amount: BITE.dmg, kind: 'object', cause, dx: cos(d.a), dy: sin(d.a), knock: 15, lift: 10, stun: 0.5, key: 'dog' })) this.say('dog', 1, prey.body, { p: prey.slot });
  }
  /** Anything thrown to it is a present, whatever you meant by it. */
  private fetch(d: NonNullable<Scrap['dog']>): void {
    const { world } = this;
    if (world.tick % 3) return;
    for (const t of world.things.values()) {
      if (t.fixed || t.drive || t.held >= 0 || t.cause === NOBODY || t.spec.mass > 4 || t.spec.explosive || abs(t.z - d.z) > 1.2 || hypot(t.vx, t.vy) < 2 || hypot(t.x - d.x, t.y - d.y) > 1.5) continue;
      const by = world.causes.credit(t.cause);
      if (by === NOBODY || by === d.friend || !world.fighters.has(by)) continue;
      Object.assign(d, { friend: by, loyal: BITE.loyal, mood: 'chase', t: BITE.bored, cause: t.cause });
      Object.assign(t, { vx: 0, vy: 0, dirty: true });
      this.say('dog', 3, d, { p: by });
      return;
    }
  }

  /* ---------- the magnet ---------- */

  pull(name: string, cause: number): void {
    const m = this.magnet;
    if (!m || name !== this.at.magnet!.name || m.mood !== 'rest' || m.t > 0) return;
    Object.assign(m, { mood: 'hum', t: HUM.warn, cause: this.world.note('press', 'magnet', NOBODY, cause) });
    this.say('magnet', 0, m);
  }
  private metal(f: Fighter): boolean {
    return !!((f.hand && MAGNETIC.has(f.hand.id)) || (f.item && MAGNETIC.has(f.item.id)));
  }
  private stepMagnet(m: NonNullable<Scrap['magnet']>, at: NonNullable<Scrapyard['magnet']>): void {
    m.t -= DT;
    const go = ([x, y]: readonly [number, number], v: number) => {
      const d = hypot(x - m.x, y - m.y);
      const k = d > 1e-6 ? min(1, (v * DT) / d) : 1;
      m.x += (x - m.x) * k;
      m.y += (y - m.y) * k;
      return d < 0.06;
    };
    switch (m.mood) {
      case 'rest':
        return;
      case 'hum':
        if (m.t > 0) return;
        this.catch(m, at.r);
        Object.assign(m, { mood: 'lift', t: 0.9 });
        this.say('magnet', m.owls.size || m.things.size ? 1 : 3, m, m.owls.size ? { p: [...m.owls][0]! } : {});
        break;
      case 'lift':
        if (m.t <= 0) m.mood = 'along';
        break;
      case 'along':
        // It is still on, all the way there.
        this.catch(m, at.r * 0.7);
        if (go(at.way[1], HUM.along)) Object.assign(m, { mood: 'drop', t: HUM.drop });
        break;
      case 'drop':
        if (m.t > 0) break;
        this.let(m);
        m.mood = 'back';
        return;
      case 'back':
        if (go(at.way[0], 4)) Object.assign(m, { mood: 'rest', t: HUM.rest, cause: NOBODY });
        return;
    }
    this.carry(m);
  }
  private catch(m: NonNullable<Scrap['magnet']>, r: number): void {
    const { world } = this;
    const near = (o: { x: number; y: number; z: number }) => hypot(o.x - m.x, o.y - m.y) < r && o.z < m.z;
    for (const f of world.living()) if (!m.owls.has(f.slot) && f.safe <= 0 && near(f.body) && this.metal(f)) {
      m.owls.add(f.slot);
      f.thrown = m.cause;
      f.decision = 'holding something made of metal';
    }
    for (const t of world.things.values()) if (m.things.size < 9 && !t.fixed && !t.drive && t.held < 0 && t.spec.mass < 40 && !t.spec.slab && near(t) && (t.spec.metal || (t.spec.weapon && MAGNETIC.has(t.spec.weapon)))) m.things.add(t.id);
  }
  /** You can always let go of it. Nobody ever thinks of that. */
  private carry(m: NonNullable<Scrap['magnet']>): void {
    const { world } = this;
    let i = 0;
    for (const slot of m.owls) {
      const f = world.fighters.get(slot);
      if (!f || !world.active(f) || !this.metal(f)) {
        m.owls.delete(slot);
        continue;
      }
      const a = i++ * 2.4;
      const [x, y, z] = [m.x + cos(a) * 0.35, m.y + sin(a) * 0.35, m.z - 1.55];
      const b = f.body;
      Object.assign(b, { x: b.x + (x - b.x) * 0.22, y: b.y + (y - b.y) * 0.22, z: b.z + (z - b.z) * 0.16, vx: 0, vy: 0, vz: 0.01, dash: 0, hop: false });
      f.trail = [];
      f.stood = z;
    }
    for (const id of m.things) {
      const t = world.things.get(id);
      if (!t || t.held >= 0 || t.fixed) {
        m.things.delete(id);
        continue;
      }
      const a = i++ * 2.4 + 1;
      const r = 0.25 + 0.08 * (i % 5);
      const [x, y, z] = [m.x + cos(a) * r, m.y + sin(a) * r, m.z - t.spec.height - 0.1 - (i % 3) * 0.35];
      Object.assign(t, { x: t.x + (x - t.x) * 0.2, y: t.y + (y - t.y) * 0.2, z: max(0, t.z + (z - t.z) * 0.15), vx: 0, vy: 0, vz: 0, dirty: true });
    }
  }
  private let(m: NonNullable<Scrap['magnet']>): void {
    const { world } = this;
    for (const slot of m.owls) {
      const f = world.fighters.get(slot);
      if (!f) continue;
      f.thrown = m.cause;
      f.body.vz = -2;
      f.body.stun = max(f.body.stun, 0.35);
    }
    for (const id of m.things) {
      const t = world.things.get(id);
      if (t) Object.assign(t, { vz: -2, cause: m.cause, dirty: true });
    }
    this.say('magnet', 2, m);
    m.owls.clear();
    m.things.clear();
  }

  rows(full: boolean): ThingRow[] {
    const out: ThingRow[] = [];
    const add = (key: 'dog' | 'magnet', row: ThingRow) => {
      const text = row.join();
      if (full || text !== this.seen[key]) out.push(row);
      if (!full) this.seen[key] = text;
    };
    const { dog: d, magnet: m } = this;
    // Its mood, and whose dog it is, go above everything else a thing can be.
    if (d) add('dog', [DOG_ID, kindCode('dog'), c100(d.x), c100(d.y), c100(d.z), c100(((d.a % (2 * PI)) + 2 * PI) % (2 * PI)), (DOG[d.friend !== NOBODY && d.mood !== 'asleep' ? 'friend' : d.mood] + 8 * (d.friend + 1)) << 10, 0]);
    if (m) add('magnet', [MAGNET_ID, kindCode('magnet'), c100(m.x), c100(m.y), c100(m.z), 0, m.mood === 'rest' || m.mood === 'back' ? 0 : 1 << 10, 0]);
    return out;
  }
}
