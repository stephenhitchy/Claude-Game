import { TICK_DT } from '../../constants.ts';
import { NOBODY } from './causes.ts';
import type { ChaosWorld, Fighter } from './world.ts';

/** Where he stands: in front of the only door on the street anyone cares about. */
export const DOOR = { x: 2.9, y: 1 } as const;
/** Close enough to be a nuisance, measured between middles. */
const NUISANCE = 1.35;
/** Close enough to be picked up. He leans. */
const GRASP = 1.7;
/** Seconds of standing about before that alone is enough. */
const PATIENCE = 2.8;
/** The wind-up. Long enough to see it coming, short enough to regret it. */
export const WINDUP = 0.45;
const REST = 1.1;

/**
 * The bouncer. He has no health and no interest in the game. Stand in the
 * doorway, hit him, or get knocked into him, and he removes everybody within
 * reach. Whoever threw you at him gets the credit, because causes are causes.
 */
export class Doorman {
  /** 0 calm, 1 enough. */
  temper = 0;
  windup = 0;
  private rest = 0;
  private here: boolean | null = null;
  /** What finally did it, for the paperwork. */
  private cause = NOBODY;

  constructor(private readonly world: ChaosWorld) {}

  /** Something hit him. One is an accident. */
  annoy(dmg: number, cause: number): void {
    this.temper += dmg > 26 ? 1 : 0.55;
    this.cause = cause;
  }

  step(): void {
    // Some places have nobody on the door.
    if (!(this.here ??= this.world.map.layout.some((p) => p.kind === 'bouncer'))) return;
    this.rest = Math.max(0, this.rest - TICK_DT);
    if (this.windup > 0) {
      this.windup -= TICK_DT;
      if (this.windup <= 0) this.eject();
      return;
    }
    const near = this.within(NUISANCE);
    this.temper = Math.max(0, this.temper + (near.length ? TICK_DT / PATIENCE : -TICK_DT * 0.45));
    if (this.temper < 1 || this.rest > 0) return;
    this.windup = WINDUP;
    this.world.emit({ k: 'door', s: 0, p: near[0]?.slot ?? NOBODY });
  }

  private within(r: number): Fighter[] {
    const d = (f: Fighter) => Math.hypot(f.body.x - DOOR.x, f.body.y - DOOR.y);
    return this.world.living().filter((f) => f.safe <= 0 && f.body.z < 2.6 && d(f) < r).sort((a, b) => d(a) - d(b));
  }

  private eject(): void {
    const { world } = this;
    const out = this.within(GRASP);
    world.emit({ k: 'door', s: 1, p: out[0]?.slot ?? NOBODY });
    for (const f of out) {
      // Out, over the kerb, and to one side or the other of the lamp post.
      const aside = f.body.x < DOOR.x ? -0.2 - world.rng() * 0.2 : 0.34 + world.rng() * 0.4;
      world.hurt(f, { amount: 15, kind: 'slap', cause: world.causes.add('hit', 'bouncer', NOBODY, this.cause, world.tick, 'owl', f.slot), dx: aside, dy: 1, knock: 18, lift: 12.5, stun: 0.9, key: 'bouncer' });
    }
    this.temper = 0;
    this.rest = REST;
    this.cause = NOBODY;
  }
}
