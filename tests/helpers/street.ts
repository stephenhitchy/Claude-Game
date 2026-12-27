import { TICK_HZ } from '../../src/shared/constants.ts';
import type { Fighter, Thing } from '../../src/shared/sim/chaos/world.ts';
import type { ChaosSettings } from '../../src/shared/sim/chaos/settings.ts';
import { CHAOS, HEALTH, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import type { WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import type { HumorId } from '../../src/shared/sim/chaos/humor.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { KillEvent, RoundEvent } from '../../src/shared/sim/round.ts';

/** A Mayhem round with the supply lines cut, for staging one thing at a time. */
export class Street {
  readonly m: Mayhem;
  readonly events: RoundEvent[] = [];
  constructor(o: { slots?: number[]; seed?: number; chaos?: Partial<ChaosSettings>; seconds?: number; humor?: HumorId; map?: MapId; real?: boolean; gigs?: boolean } = {}) {
    this.m = new Mayhem({
      ...(o.map ? { map: o.map } : {}),
      // A round number, so that a test about hitting things can say how hard. `real` has as much as people do.
      rules: { ...MAYHEM_RULES, health: o.real ? HEALTH : 100 },
      seconds: o.seconds ?? 60, slots: o.slots ?? [0, 1], seed: o.seed ?? 7, humor: o.humor ?? 'clean',
      chaos: { ...CHAOS.party.settings, knockback: 1, events: 0, shows: 0, weirdness: 0, ...o.chaos },
    });
    this.w.supply.idle = true;
    this.w.taxiIn = 1e9;
    // Nor do the machines get ideas in the middle of somebody else's test.
    if (this.w.machines.claw) this.w.machines.claw.t = 1e9;
    if (!o.gigs) this.w.machines.ball = null;
    for (const f of this.w.fighters.values()) f.safe = 0;
  }
  get w() {
    return this.m.world;
  }
  owl(slot: number): Fighter {
    return this.w.fighters.get(slot)!;
  }
  /** On the ground, unless told how high up. `hp` is a percentage. */
  put(slot: number, x: number, y: number, hp = 100, z = 0): Fighter {
    const f = this.owl(slot);
    Object.assign(f.body, { x, y, vx: 0, vy: 0, z, floor: z, vz: 0, stun: 0, hop: false });
    f.peak = f.stood = z;
    f.hp = (hp / 100) * this.w.rules.health;
    f.safe = 0;
    return f;
  }
  give(slot: number, id: WeaponId): void {
    const f = this.owl(slot);
    const h = { id, charges: weapon(id).charges, mut: 'none' as const };
    if (weapon(id).slot === 'item') f.item = h;
    else f.hand = h;
  }
  score(slot: number, n: number): void {
    (this.m as unknown as { tally: Map<number, { score: number }> }).tally.get(slot)!.score = n;
  }
  held(slot: number): number {
    return this.m.scores().find((s) => s.slot === slot)!.score;
  }
  find(kind: string): Thing {
    return [...this.w.things.values()].find((t) => t.kind === kind)!;
  }
  run(secondsToRun: number, inputs: (tick: number) => Record<number, Partial<Input>> = () => ({})): this {
    for (let i = 0; i < Math.round(secondsToRun * TICK_HZ); i++) {
      const map = new Map(Object.entries(inputs(i)).map(([s, v]) => [Number(s), { x: 0, y: 0, dash: false, ...v }]));
      this.m.tick(map);
      this.events.push(...(this.m.snapshot(false).e ?? []));
    }
    return this;
  }
  /** One click, then let it play out. */
  click(slot: number, aim: number, button: keyof typeof BUTTON = 'attack', after = 1): this {
    return this.run(after, (i) => ({ [slot]: { aim, buttons: i < 2 ? BUTTON[button] : 0 } }));
  }
  of<K extends RoundEvent['k']>(k: K): Array<Extract<RoundEvent, { k: K }>> {
    return this.events.filter((e): e is Extract<RoundEvent, { k: K }> => e.k === k);
  }
  /** Went over the edge, or down a hole, and is not coming back from it. */
  over(slot: number): boolean {
    return this.of('fx').some((e) => e.id === 'over' && e.p === slot);
  }
  kill(slot: number): KillEvent | undefined {
    return this.of('kill').find((k) => k.p === slot);
  }
  story(slot: number): string {
    const c = this.m.certificates().find((x) => x.slot === slot);
    return c ? [...c.factors, c.cause].join(' > ') : '(alive)';
  }
}
