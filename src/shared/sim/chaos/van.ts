import { TICK_DT } from '../../constants.ts';
import { ARENA } from '../arena.ts';
import { BODY_RADIUS } from '../movement.ts';
import { NOBODY } from './causes.ts';
import type { ChaosWorld, Thing } from './world.ts';

export const VAN = { w: 3.1, d: 1.5 } as const;
export const VAN_PHASE = { coming: 0, stopped: 1, cracked: 2, leaving: 3 } as const;
/** Coins that fall out while you hit it, and what is left when the doors go. */
export const DRIBBLE = 12;
export const JACKPOT = 5;
/** Seconds it sits there before the driver gets it going again. */
const STUCK = 15;
/** And seconds with the doors open before he remembers the pedals. */
const SHOCK = 1.1;
const CRUISE = 8.5;
const BRAKES = 9;

/**
 * The cash van. It breaks down in the road with everybody's money in it, and
 * anything that hits it hard enough shakes some loose: wings, bats, ducks,
 * other owls, a taxi that was not looking. Beat it for long enough and the
 * doors go. Give up on it and it drives away with the rest.
 *
 * It is parked in a live traffic lane. That is not an oversight.
 */
export class CashVan {
  phase: number = VAN_PHASE.leaving;
  thing: Thing | null = null;
  /** The last thing worth announcing, for whoever does the announcing. */
  news: 'here' | 'cracked' | 'gone' | null = null;
  private dir: 1 | -1 = 1;
  private stop = 0;
  private speed = 0;
  private left = 0;

  constructor(private readonly world: ChaosWorld) {}

  /** Share of the money still inside, 0 to 1. */
  get full(): number {
    const t = this.thing;
    return t && !t.broken ? Math.max(0, t.hp / t.spec.hp) : 0;
  }

  call(lane: number, stop: number): void {
    if (this.thing) return;
    const t = this.world.spawn('van', 1, ARENA.lanes[lane]!, 0, NOBODY);
    if (!t) return;
    this.dir = lane === 0 ? 1 : -1;
    t.x = this.dir === 1 ? -6 : this.world.map.w + 6;
    t.a = this.dir === 1 ? 0 : Math.PI;
    t.ttl = Infinity;
    // Built to a standard, whatever tonight's settings say about park benches.
    t.hp = t.spec.hp;
    this.thing = t;
    this.stop = stop;
    this.speed = CRUISE;
    this.go(VAN_PHASE.coming);
  }

  private go(phase: number): void {
    const t = this.thing!;
    this.phase = phase;
    const parked = phase === VAN_PHASE.stopped || phase === VAN_PHASE.cracked;
    if (t.fixed !== parked) {
      t.fixed = parked;
      this.world.rebuildSolids();
    }
    t.dirty = true;
    this.world.emit({ k: 'van', s: phase, x: Math.round(t.x * 100), y: Math.round(t.y * 100) });
  }

  step(): void {
    const t = this.thing;
    if (!t) return;
    if (!this.world.things.has(t.id)) {
      this.thing = null;
      return;
    }
    const P = VAN_PHASE;
    if (this.phase === P.stopped || this.phase === P.cracked) {
      this.left -= TICK_DT;
      if (this.left > 0) return;
      if (this.phase === P.stopped) this.news = 'gone';
      this.speed = 0;
      this.go(P.leaving);
      return;
    }
    if (this.phase === P.coming) {
      const togo = (this.stop - t.x) * this.dir;
      if (togo <= 0.03) {
        this.left = t.broken ? SHOCK : STUCK;
        this.news ??= 'here';
        this.go(t.broken ? P.cracked : P.stopped);
        return;
      }
      this.speed = Math.max(0.6, Math.min(CRUISE, Math.sqrt(2 * BRAKES * togo)));
    } else {
      this.speed = Math.min(CRUISE * 1.25, this.speed + 7 * TICK_DT);
      if (this.dir === 1 ? t.x > this.world.map.w + 6 : t.x < -7) {
        this.world.remove(t);
        this.thing = null;
        return;
      }
    }
    t.x += this.dir * this.speed * TICK_DT;
    t.vx = this.dir * this.speed;
    t.vy = t.vz = t.z = 0;
    t.dirty = true;
    this.plough(t);
  }

  /** Whatever is in front of it finds out that money is heavy. */
  private plough(t: Thing): void {
    const { world } = this;
    const over = (x: number, y: number) => Math.hypot(x - Math.max(t.x - VAN.w / 2, Math.min(x, t.x + VAN.w / 2)), y - Math.max(t.y - VAN.d / 2, Math.min(y, t.y + VAN.d / 2)));
    const hard = Math.min(1, this.speed / CRUISE);
    for (const f of world.living()) {
      const b = f.body;
      if (b.z > 1.6 || over(b.x, b.y) >= BODY_RADIUS) continue;
      if (f.thrown === NOBODY) f.decision = 'standing in front of a van';
      const cause = world.causes.add('crash', 'van', NOBODY, f.thrown, world.tick);
      world.hurt(f, { amount: 12 + 38 * hard, kind: 'vehicle', cause, dx: this.dir * 0.5, dy: b.y >= t.y ? 1 : -1, knock: 7 + 11 * hard, lift: 5 + 6 * hard, stun: 0.55, key: `t${t.id}` });
    }
    const duck = world.mascot.thing;
    if (duck?.fixed && over(duck.x, duck.y) < duck.spec.radius) world.mascot.launch(this.dir * 7, (duck.y >= t.y ? 1 : -1) * 5, NOBODY);
    for (const o of [...world.things.values()]) {
      if (o === t || o.fixed || o.drive || o.z > 1.4 || over(o.x, o.y) >= Math.min(o.spec.radius, 0.6)) continue;
      const v = (5 + 8 * hard) / Math.max(1, Math.sqrt(o.spec.mass) * 0.7);
      o.vx = this.dir * v * 0.7;
      o.vy = (o.y >= t.y ? 1 : -1) * v;
      o.vz = Math.max(o.vz, 2.5 * hard);
      o.dirty = true;
    }
  }

  /** Everything that would dent any other vehicle comes through here instead. */
  hit(dmg: number, cause: number): void {
    const t = this.thing;
    const { world } = this;
    if (!t || t.broken || dmg < 2 || world.causes.spent(cause)) return;
    const each = t.spec.hp / DRIBBLE;
    const before = Math.ceil(t.hp / each);
    // Nothing opens it in one go, or a single duck would be the whole plan.
    t.hp -= Math.min(dmg, each * 3.4);
    t.dirty = true;
    const n = before - Math.ceil(Math.max(0, t.hp) / each);
    if (n > 0) this.pay(n, cause);
    if (t.hp > 0) return;
    t.broken = true;
    world.emit({ k: 'break', id: t.id, t: world.codeOf(t), x: Math.round(t.x * 100), y: Math.round(t.y * 100), z: 80, a: this.dir === 1 ? 314 : 0 });
    world.bill(t, cause);
    world.spill(t.x - this.dir * (VAN.w / 2 + 0.7), t.y, JACKPOT, world.causes.credit(cause));
    this.news = 'cracked';
    if (this.phase === VAN_PHASE.stopped) {
      this.left = SHOCK;
      this.go(VAN_PHASE.cracked);
    }
  }

  private pay(n: number, cause: number): void {
    const { world } = this;
    const t = this.thing!;
    const by = world.causes.credit(cause);
    const f = world.fighters.get(by);
    if (f) f.stats.robbed += n;
    // To whoever did it, if they are close enough to enjoy it. Never under the van, where nobody can reach.
    const near = f && world.active(f) && Math.hypot(f.body.x - t.x, f.body.y - t.y) < 4;
    const side = near ? (f.body.y >= t.y ? 1 : -1) : world.rng() < 0.5 ? 1 : -1;
    const x = near ? f.body.x : t.x + (world.rng() - 0.5) * VAN.w;
    world.spill(x, Math.abs((near ? f.body.y : t.y) - t.y) > VAN.d / 2 + 0.4 ? f!.body.y : t.y + side * (VAN.d / 2 + 0.6), n, by);
  }
}
