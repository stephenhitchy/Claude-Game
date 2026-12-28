import { TICK_DT } from '../../constants.ts';
import { BODY_RADIUS, height } from '../movement.ts';
import type { ActId } from '../round.ts';
import { NOBODY } from './causes.ts';
import { weapon, weaponCode, type WeaponSpec } from './weapons.ts';
import type { ChaosWorld, Fighter, Thing } from './world.ts';

const { hypot, atan2, cos, sin, round, min, max, abs, sqrt } = Math;
const DT = TICK_DT;

/**
 * What it can be against. The order is what goes over the wire, so new ones go on the end. The words are what is on the sign, and `is` says who
 * they are about. Everybody can read the sign, so everybody can do something about it.
 */
interface Grudge {
  id: string;
  sign: string;
  /** Owls it is about. The goose's own is left out unless `mine` says otherwise. */
  is?: (f: Fighter, own: Fighter | undefined, w: ChaosWorld) => boolean;
  things?: (t: Thing) => boolean;
  mine?: boolean;
}
export const GRUDGES: readonly Grudge[] = [
  { id: 'nothing', sign: '' },
  { id: 'last', sign: 'WHOEVER THAT WAS', is: (f, own, w) => !!own && w.tick - (own.recent.get(f.slot)?.tick ?? -999) < 150 },
  { id: 'wheels', sign: 'WHEELS', is: (f, _o, w) => !!w.rides.of(f)?.spec.wheels, things: (t) => !!t.spec.wheels || t.kind === 'taxi' },
  { id: 'armed', sign: 'WEAPONS', is: (f) => !!f.hand },
  { id: 'bare', sign: 'EMPTY WINGS', is: (f) => !f.hand && f.carry < 0 },
  { id: 'high', sign: 'JUMPING', is: (f) => height(f.body) > 0.45 },
  { id: 'fast', sign: 'RUNNING', is: (f) => hypot(f.body.vx, f.body.vy) > 3.6 },
  { id: 'still', sign: 'LOITERING', is: (f) => hypot(f.body.vx, f.body.vy) < 0.8 },
  { id: 'well', sign: 'LOOKING WELL', is: (f, _o, w) => f.hp > w.rules.health * 0.85 },
  { id: 'music', sign: 'MUSIC', is: (f) => f.dance > 0 || f.hand?.id === 'mic' || f.hand?.id === 'disco' },
  { id: 'rubbish', sign: 'RUBBISH', things: (t) => t.kind === 'trash' || t.kind === 'cone' || t.kind === 'raccoon' || t.kind === 'boot' || t.kind === 'tire' || t.kind === 'pigeon' },
  { id: 'them', sign: 'YOU THERE' },
  { id: 'you', sign: 'YOU', is: (f, own) => f === own, mine: true },
  { id: 'birds', sign: 'BIRDS', is: () => true, mine: true },
];
const G = (id: string) => GRUDGES.findIndex((g) => g.id === id);
const [THEM, YOU, BIRDS] = [G('them'), G('you'), G('birds')];

export const GOOSE = {
  /** Seconds it stays, and how long it holds one against anybody. */
  stays: 15, think: [2.6, 4.2], first: 0.55,
  /** Following and not. Everybody can outrun it, for a while. */
  walk: 5.4, run: 7.1, flap: 5.2,
  sees: 9.5, bite: 0.5, rest: 0.85,
  /** The honk: how near, how often, how long the breath in is, and what it does. */
  honk: { near: 3.1, rest: 3.4, breath: 0.32, knock: 11, lift: 4 },
  /** Being slapped is a point of view. How long it takes it in, and how often it takes it to heart. */
  sulk: 0.7, turns: 0.34,
  /** The chance that it thinks of you. */
  you: 0.13,
  leaves: 1.1,
} as const;

interface Mind {
  left: number;
  think: number;
  grudge: number;
  foe: number;
  sulk: number;
  honk: number;
  breath: number;
}

/** The Emotional Support Goose. It is on your side in the sense that it is standing on it. */
export class Geese {
  private readonly minds = new Map<number, Mind>();
  constructor(private readonly world: ChaosWorld) {}

  /** Out it comes. `at` is thrown at somebody, and has been told who. */
  free(f: Fighter, w: WeaponSpec, at: boolean): void {
    const { world } = this;
    const cause = world.note('throw', w.id, f.slot, NOBODY);
    const n = f.hand?.mut === 'triplets' ? 3 : 1;
    let foe: Fighter | null = null;
    if (at) {
      let best = Infinity;
      for (const o of world.living()) {
        const [dx, dy] = [o.body.x - f.body.x, o.body.y - f.body.y];
        const off = atan2(dy, dx) - f.aim;
        const score = hypot(dx, dy) * (1 + 2 * abs(atan2(sin(off), cos(off))));
        if (o !== f && abs(atan2(sin(off), cos(off))) < 0.9 && score < best) [best, foe] = [score, o];
      }
    }
    for (let i = 0; i < n; i++) {
      const a = f.aim + (i - (n - 1) / 2) * 0.5;
      const t = world.spawn('honker', f.body.x + cos(a) * 0.6, f.body.y + sin(a) * 0.6, f.body.z + (at ? 0.7 : 0.05), cause);
      if (!t) break;
      t.mut = f.hand?.mut === 'giant' ? 'giant' : 'none';
      const v = at ? w.throwSpeed * world.chaos.projectileSpeed : 2;
      Object.assign(t, { a, vx: cos(a) * v, vy: sin(a) * v, vz: at ? 4.5 : 2, master: f.slot, grace: 0.6, graceSlot: f.slot, cool: at ? 0.2 : 0.5 });
      if (!i) this.tell('arrive', t);
      // It has been asked to consider somebody. It considers.
      const heard = foe && world.rng() > 1 / 7;
      this.minds.set(t.id, { left: GOOSE.stays, think: GOOSE.first + i * 0.2, grudge: 0, foe: NOBODY, sulk: 0, honk: 0.4 + i * 0.5, breath: 0 });
      if (at && foe) this.settle(t, this.minds.get(t.id)!, heard ? THEM : YOU, heard ? foe.slot : f.slot);
    }
    f.stats.swings++;
    if (!world.rules.arcade) f.hand = null;
    f.decision = at ? 'introducing a goose' : 'relying on a goose';
  }

  step(t: Thing): void {
    const m = this.minds.get(t.id);
    const { world } = this;
    if (!m) return world.remove(t);
    m.left -= DT;
    m.think -= DT;
    m.sulk = max(0, m.sulk - DT);
    m.honk = max(0, m.honk - DT);
    // It does not walk into its own. Not by accident.
    Object.assign(t, { dirty: true, grace: 0.2, graceSlot: t.master });
    if (m.left < GOOSE.leaves) {
      // Somewhere else needs it more.
      if (m.left + DT >= GOOSE.leaves) {
        this.tell('leave', t);
        this.settle(t, m, 0, NOBODY, true);
      }
      t.vz = 6.5;
      t.vx = cos(t.a) * 4;
      t.vy = sin(t.a) * 4;
      if (m.left <= 0) {
        this.minds.delete(t.id);
        world.remove(t);
      }
      return;
    }
    if (m.think <= 0) this.decide(t, m);
    if (t.held >= 0 || t.float > 0) return;
    if (t.z > t.floor + 0.05) return this.glide(t, m);
    if (m.breath > 0) {
      m.breath -= DT;
      t.vx *= 0.7;
      t.vy *= 0.7;
      if (m.breath <= 0) this.blast(t);
      return;
    }
    if (m.sulk > 0) return;
    const foe = this.find(t, m);
    if (foe) return this.chase(t, m, foe);
    const own = world.fighters.get(t.master);
    if (!own || own.dead > 0) return;
    const d = hypot(own.body.x - t.x, own.body.y - t.y);
    if (d > 1.9) this.go(t, own.body, min(GOOSE.walk, 2 + d));
    else t.a = this.turn(t, atan2(own.body.y - t.y, own.body.x - t.x), 2.5);
  }

  /** Something else, then. */
  private decide(t: Thing, m: Mind): void {
    const { world } = this;
    const own = world.fighters.get(t.master);
    const list: number[] = [];
    GRUDGES.forEach((_g, i) => {
      if (i === 0 || i === THEM || i === YOU || i === BIRDS || i === m.grudge) return;
      if (this.nearest(t, i, own)) list.push(i);
    });
    const r = world.rng();
    // Now and then it is you. Now and then it is everybody.
    const pick = r < GOOSE.you && m.grudge !== YOU && own && own.dead <= 0 ? YOU : r > 0.93 ? BIRDS : (list[Math.floor(world.rng() * list.length)] ?? BIRDS);
    this.settle(t, m, pick, pick === YOU ? t.master : NOBODY);
  }
  private settle(t: Thing, m: Mind, grudge: number, foe: number, quiet = false): void {
    const [a, b] = GOOSE.think;
    Object.assign(m, { grudge, foe, think: a + this.world.rng() * (b - a) });
    if (quiet) return;
    this.tell('mind', t, grudge, foe);
  }

  private nearest(t: Thing, grudge: number, own: Fighter | undefined): Fighter | Thing | null {
    const { world } = this;
    const g = GRUDGES[grudge]!;
    let [best, near]: [Fighter | Thing | null, number] = [null, GOOSE.sees];
    if (g.is) for (const f of world.living()) {
      if (f.safe > 0 || (f.slot === t.master && !g.mine) || !g.is(f, own, world)) continue;
      const d = hypot(f.body.x - t.x, f.body.y - t.y) + abs(f.body.z - t.z) * 1.5;
      if (d < near) [best, near] = [f, d];
    }
    if (g.things && !best) for (const q of world.things.values()) {
      if (q === t || q.broken || q.held >= 0 || q.fixed || q.pad >= 0 || !g.things(q)) continue;
      const d = hypot(q.x - t.x, q.y - t.y) + abs(q.z - t.z) * 2;
      if (d < near) [best, near] = [q, d];
    }
    return best;
  }
  private find(t: Thing, m: Mind): Fighter | Thing | null {
    const { world } = this;
    if (m.grudge === THEM || m.grudge === YOU) {
      const f = world.fighters.get(m.foe);
      if (f && f.dead <= 0 && !f.away) return f.safe > 0 ? null : f;
      m.think = 0;
      return null;
    }
    return m.grudge ? this.nearest(t, m.grudge, world.fighters.get(t.master)) : null;
  }

  /** On its way up to somebody who thought they were safe up there. */
  private glide(t: Thing, m: Mind): void {
    if (m.sulk > 0 || t.grace > 0.25) return;
    const foe = this.find(t, m);
    const at = foe ? ('body' in foe ? foe.body : foe) : null;
    if (!at) return;
    const d = hypot(at.x - t.x, at.y - t.y) || 1;
    if (d < 0.5) return;
    t.vx += (((at.x - t.x) / d) * 4.6 - t.vx) * 0.14;
    t.vy += (((at.y - t.y) / d) * 4.6 - t.vy) * 0.14;
    t.a = this.turn(t, atan2(at.y - t.y, at.x - t.x), 6);
  }
  private turn(t: Thing, to: number, rate = 9): number {
    const off = atan2(sin(to - t.a), cos(to - t.a));
    return t.a + max(-rate * DT, min(rate * DT, off));
  }
  private go(t: Thing, to: { x: number; y: number; z: number }, v: number): void {
    const a = atan2(to.y - t.y, to.x - t.x);
    t.vx += (cos(a) * v - t.vx) * 0.24;
    t.vy += (sin(a) * v - t.vy) * 0.24;
    t.a = this.turn(t, a, 12);
    // It has wings. It is just making a point of not using them.
    const up = to.z - t.z;
    if (up > 0.5 && hypot(to.x - t.x, to.y - t.y) < 3.4) {
      t.vz = min(13, sqrt(2 * this.world.gravity * (up + 0.7)));
      t.vx *= 0.8;
      t.vy *= 0.8;
    }
  }
  private chase(t: Thing, m: Mind, foe: Fighter | Thing): void {
    const { world } = this;
    const owl = 'body' in foe ? foe : null;
    const at = owl ? owl.body : (foe as Thing);
    const big = t.mut === 'giant' ? 1.4 : 1;
    const d = hypot(at.x - t.x, at.y - t.y);
    this.go(t, at, GOOSE.run);
    const w = weapon('goose');
    if (owl && m.honk <= 0 && d < GOOSE.honk.near && d > 1 && abs(at.z - t.z) < 1.2) {
      m.honk = GOOSE.honk.rest;
      m.breath = GOOSE.honk.breath;
      this.tell('breath', t, undefined, owl.slot);
      return;
    }
    const reach = (owl ? BODY_RADIUS : (foe as Thing).spec.radius) + t.spec.radius * big + GOOSE.bite;
    if (t.cool > 0 || d > reach || abs(at.z - t.z) > 1.1) return;
    t.cool = GOOSE.rest;
    const cause = world.note('bite', 'goose', NOBODY, t.cause, owl ? 'owl' : (foe as Thing).kind, owl?.slot ?? NOBODY);
    this.tell('nip', t, undefined, owl?.slot);
    if (owl) {
      world.hurt(owl, { amount: w.damage * big, kind: 'bite', cause, dx: at.x - t.x || 0.01, dy: at.y - t.y, knock: w.knockback * big, lift: w.lift, stun: w.stun, key: `g${t.id}` });
      // What is done is done.
      if (owl.slot === t.master) m.think = min(m.think, 0.3);
      return;
    }
    const q = foe as Thing;
    if (q.drive) world.derail(q, cause);
    const v = 11 / sqrt(q.spec.mass);
    Object.assign(q, { vx: ((q.x - t.x) / (d || 1)) * v, vy: ((q.y - t.y) / (d || 1)) * v, vz: max(q.vz, 3), cause, dirty: true });
    world.rides.struck(q, 0.8);
    world.punish(q, 12 * big, cause);
  }
  /** HONK. */
  private blast(t: Thing): void {
    const { world } = this;
    const big = t.mut === 'giant' ? 1.35 : 1;
    const { near, knock, lift } = GOOSE.honk;
    this.tell('honk', t);
    for (const f of world.living()) {
      const [dx, dy] = [f.body.x - t.x, f.body.y - t.y];
      const d = hypot(dx, dy);
      const off = atan2(dy, dx) - t.a;
      if (f.slot === t.master || d > near * big || abs(f.body.z - t.z) > 1.4 || abs(atan2(sin(off), cos(off))) > 0.85) continue;
      const cause = world.note('hit', 'goose', NOBODY, t.cause, 'owl', f.slot);
      world.hurt(f, { amount: 5, kind: 'blast', cause, dx: dx || 0.01, dy, knock: knock * big * (1 - 0.4 * (d / near)), lift, stun: 0.15, key: `h${t.id}` });
    }
  }

  /** Somebody has hit it. It thinks that over. */
  slapped(t: Thing, by: Fighter): void {
    const m = this.minds.get(t.id);
    if (!m) return;
    m.sulk = GOOSE.sulk;
    m.breath = 0;
    m.think = GOOSE.sulk;
    // Now and then somebody finally says it out loud, and it has new friends.
    if (by.slot !== t.master && this.world.rng() < GOOSE.turns) {
      t.master = by.slot;
      by.decision = 'winning over a goose';
    }
  }
  /** What is on the sign, for the row it travels in. */
  sign(t: Thing): number {
    return this.minds.get(t.id)?.grudge ?? 0;
  }
  private tell(s: ActId, t: Thing, n?: number, o?: number): void {
    this.world.emit({ k: 'act', s, w: weaponCode('goose'), p: t.master, x: round(t.x * 100), y: round(t.y * 100), z: round(t.z * 100), ...(n === undefined ? {} : { n }), ...(o === undefined || o < 0 ? {} : { o }) });
  }
}
