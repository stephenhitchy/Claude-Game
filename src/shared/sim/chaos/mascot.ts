import { TICK_HZ } from '../../constants.ts';
import { NOBODY } from './causes.ts';
import type { ChaosWorld, Thing } from './world.ts';

/** Where it sits, on the roof of the Lucky Duck: the middle of its base. */
export const PERCH = { x: 21.8, y: -1.9, z: 4.1 } as const;
export const DUCK_PHASE = { creak: 1, lean: 2, fall: 3, land: 4 } as const;
/** It has survived worse than the first few seconds of a round. */
const SETTLED = 12;
const PAYOUT = 6;

/**
 * Four metres of gold-painted duck, held on with six bolts and a prayer. Every
 * explosion on The Strip loosens it, near ones more. It creaks, then it leans,
 * and then it is down in the street with everybody else, and it rolls.
 *
 * When it stops it is a very large obstacle. Bats, blasts and taxis start it
 * going again, and whoever did that is responsible for wherever it goes next.
 */
export class Mascot {
  thing: Thing | null = null;
  /** 0 to 1. At 1 it comes down. */
  loose = 0;
  news: 'lean' | 'fell' | null = null;
  private phase = 0;
  private down = false;

  constructor(private readonly world: ChaosWorld) {}

  private get here(): boolean {
    return this.world.map.id === 'strip';
  }

  /** Something went off. */
  shake(x: number, y: number, power: number, cause: number): void {
    const { world } = this;
    if (!this.here || this.phase >= DUCK_PHASE.fall || world.tick < SETTLED * TICK_HZ) return;
    const d = Math.hypot(x - PERCH.x, y - 1);
    // More people make more explosions, so it takes more of them.
    this.loose += ((power / 78) * Math.max(0.16, 1 - d / 18)) / (1.1 + world.fighters.size * 0.3);
    const next = this.loose >= 1 ? DUCK_PHASE.fall : this.loose >= 0.66 ? DUCK_PHASE.lean : this.loose >= 0.33 ? DUCK_PHASE.creak : 0;
    if (next <= this.phase) return;
    this.phase = next;
    if (next === DUCK_PHASE.lean) this.news = 'lean';
    if (next === DUCK_PHASE.fall) return this.fall(cause);
    this.tell(next, PERCH.x, PERCH.y);
  }

  private tell(s: number, x: number, y: number): void {
    this.world.emit({ k: 'duck', s, x: Math.round(x * 100), y: Math.round(y * 100) });
  }

  fall(cause: number = NOBODY): void {
    const { world } = this;
    if (this.thing) return;
    const t = world.spawn('statue', PERCH.x, 1.2, PERCH.z, world.causes.add('break', 'statue', NOBODY, cause, world.tick));
    if (!t) return;
    this.phase = DUCK_PHASE.fall;
    this.news = 'fell';
    t.y = PERCH.y + 0.6;
    // It picks somebody. It has had years to think about it.
    const crowd = world.living().filter((f) => f.body.y > 3);
    const who = crowd[Math.floor(world.rng() * crowd.length)];
    const a = who ? Math.max(0.5, Math.min(Math.PI - 0.5, Math.atan2(who.body.y - t.y, who.body.x - t.x))) : Math.PI / 2 + (world.rng() - 0.5);
    t.vx = Math.cos(a) * 12;
    t.vy = Math.sin(a) * 12;
    t.vz = 3.2;
    t.ttl = Infinity;
    this.thing = t;
    this.tell(DUCK_PHASE.fall, t.x, t.y);
  }

  step(): void {
    const t = this.thing;
    if (!t) return;
    const { world } = this;
    if (!world.things.has(t.id)) {
      this.thing = null;
      return;
    }
    if (!this.down && t.z <= 0) {
      this.down = true;
      this.tell(DUCK_PHASE.land, t.x, t.y);
      world.spill(t.x, t.y + 1.4, PAYOUT, NOBODY);
      // The pavement passes it on.
      for (const f of world.living()) {
        const [dx, dy] = [f.body.x - t.x, f.body.y - t.y];
        const d = Math.hypot(dx, dy);
        if (d > 4.2 || f.body.z > 0.6) continue;
        world.hurt(f, { amount: 8, kind: 'crush', cause: t.cause, dx: dx || 0.01, dy, knock: 7 * (1 - d / 6), lift: 6 * (1 - d / 7), stun: 0.35, key: 'quake' });
      }
    }
    if (t.fixed || t.z > 0 || Math.hypot(t.vx, t.vy) > 0.5) return;
    // Settled. It is scenery until somebody disagrees.
    t.vx = t.vy = 0;
    t.fixed = t.dirty = true;
    world.rebuildSolids();
  }

  /** Get it going. */
  launch(vx: number, vy: number, cause: number): void {
    const t = this.thing;
    if (!t) return;
    t.vx += vx;
    t.vy += vy;
    t.vz = Math.max(t.vz, 1.6);
    if (cause !== NOBODY) t.cause = cause;
    t.dirty = true;
    if (!t.fixed) return;
    t.fixed = false;
    this.world.rebuildSolids();
  }

  /** Hit while it was sitting still. Wings only annoy it. */
  hit(dmg: number, cause: number): void {
    const t = this.thing;
    if (!t?.fixed || dmg < 10) return;
    const f = this.world.fighters.get(this.world.causes.credit(cause));
    const a = f ? Math.atan2(t.y - f.body.y, t.x - f.body.x) : this.world.rng() * Math.PI * 2;
    const v = Math.min(10, 3.5 + dmg * 0.17);
    this.launch(Math.cos(a) * v, Math.sin(a) * v, cause);
  }
}
