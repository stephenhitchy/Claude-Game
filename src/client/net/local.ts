import { TICK_DT } from '../../shared/constants.ts';
import { weaponFromCode } from '../../shared/sim/chaos/weapons.ts';
import { type Toy, toysOf } from '../../shared/sim/chaos/toys.ts';
import type { ChaosWorld } from '../../shared/sim/chaos/world.ts';
import type { Lying } from '../../shared/sim/bot.ts';
import { beneath, type Input } from '../../shared/sim/movement.ts';
import type { Nav } from '../../shared/sim/nav.ts';
import type { Mayhem } from '../../shared/sim/mayhem.ts';
import { FLAG_SAFE, STATUS, type Round, type RoundEvent, type RoundSnapshot, type TaxiRow } from '../../shared/sim/round.ts';
import { opaque, wallAt } from '../../shared/sim/ground.ts';
import { carryAlong, sit, platforms, ropeViews, snacks, stand, stateOf, waits, type WorldView } from './game.ts';
import { showView } from '../shows.ts';
import { ThingStore } from './things.ts';

type Snap = RoundSnapshot;
/** Anything with a street in it: Mayhem, or a free-for-all. */
export type LocalPlay = Pick<Round, 'tick' | 'snapshot' | 'over' | 'tickCount'> & { readonly world: ChaosWorld };
/** Decides what everyone does this tick, from what a player could see. */
export type Think = (view: Pick<Snap, 'p' | 'q' | 'w' | 'f'>, loot: NonNullable<Snap['l']>, gear: Lying[], tick: number, ways: Nav | null, toys: readonly Toy[]) => Map<number, Input>;

/**
 * A round that runs right here, with no server. The title screen uses it, and
 * so does `npm run film`. A replay would be the same thing with recorded
 * inputs in place of `think`.
 */
export class LocalRound<T extends LocalPlay = Mayhem> {
  private readonly store = new ThingStore();
  private acc = 0;
  private clock = 0;
  private loot: NonNullable<Snap['l']>;
  private zones: NonNullable<Snap['z']>;
  private p: Snap['p'];
  private q: NonNullable<Snap['q']>;
  private warn: TaxiRow | null;
  private gravity: number;
  private ring: Snap['w'];
  private van: Snap['v'];
  private food: NonNullable<Snap['f']> = [];
  private foodAt = 0;
  private pads: readonly number[] = [];
  private padsAt = 0;
  private padsOf: readonly number[] = [];
  private show: Snap['h'];
  private ropes: Snap['ro'];
  private showAt = 0;

  constructor(
    readonly round: T,
    private readonly think: Think,
  ) {
    this.store.reset(round.world.map);
    const s = round.snapshot(true);
    this.loot = s.l ?? [];
    this.zones = s.z ?? [];
    this.p = s.p;
    this.q = s.q!;
    this.warn = s.c ?? null;
    this.gravity = s.g ?? 1;
    this.ring = s.w;
    this.food = s.f ?? [];
    this.pads = s.pd ?? [];
    this.padsOf = waits(this.pads, [], []);
    this.store.apply(s.o ?? [], [], 0, true);
  }
  get over(): boolean {
    return this.round.over;
  }

  /** Everything a server would have sent, for anybody keeping a record. */
  onTick: ((s: Snap) => void) | null = null;

  step(dt: number): { world: WorldView; events: RoundEvent[] } {
    this.acc = Math.min(this.acc + dt, 0.2);
    const events: RoundEvent[] = [];
    while (this.acc >= TICK_DT && !this.round.over) {
      this.acc -= TICK_DT;
      this.clock += TICK_DT * 1000;
      const gear: Lying[] = [];
      for (const t of this.round.world.things.values()) if (t.spec.weapon && t.fuse <= 0 && t.z < t.floor + 0.6) gear.push([t.x, t.y, t.z]);
      this.round.tick(this.think({ p: this.p, q: this.q, w: this.ring, ...(this.van ? { v: this.van } : {}), ...(this.ropes ? { ro: this.ropes } : {}), f: this.food }, this.loot, gear, this.round.tickCount, this.round.world.ways, toysOf(this.round.world.map)));
      const s = this.round.snapshot(false);
      this.onTick?.(s);
      if (s.l) this.loot = s.l;
      if (s.z) this.zones = s.z;
      if (s.f) [this.food, this.foodAt] = [s.f, this.clock];
      if (s.pd) [this.pads, this.padsAt, this.padsOf] = [s.pd, this.clock, waits(s.pd, this.pads, this.padsOf)];
      if (s.ln) this.store.line = { shift: s.ln[0], at: s.ln[1], dir: s.ln[2] < 0 ? -1 : 1 };
      this.store.apply(s.o ?? [], s.gone ?? [], this.clock, false, this.round.tickCount);
      events.push(...(s.e ?? []));
      this.p = s.p;
      this.q = s.q!;
      this.warn = s.c ?? null;
      this.gravity = s.g ?? 1;
      this.ring = s.w;
      this.van = s.v;
      this.ropes = s.ro;
      [this.show, this.showAt] = [s.h, this.clock];
    }
    const { acc } = this;
    const out: { events: RoundEvent[]; world: WorldView } = {
      events,
      world: {
        map: this.round.world.map,
        loot: this.loot,
        zones: this.zones,
        food: snacks(this.food, this.clock - this.foodAt),
        pads: platforms(this.round.world.map, this.pads, this.padsOf, this.clock - this.padsAt, this.round.world.rules.arcade),
        gravity: this.gravity,
        prize: this.ring ?? null,
        show: showView(this.show, this.clock - this.showAt),
        van: this.van ?? null,
        taxi: this.warn,
        tick: this.round.tickCount + acc / TICK_DT,
        floorAt: (x: number, y: number, z: number) => beneath({ solids: this.round.world.solids, size: this.round.world.map, open: true }, x, y, z).z,
        wallAt: (x: number, y: number, z: number) => wallAt(this.round.world.solids, x, y, z),
        solidAt: (x: number, y: number, z: number) => opaque(this.round.world.solids, x, y, z),
        things: this.store.view(this.clock - TICK_DT * 1000 + acc * 1000, this.round.tickCount + acc / TICK_DT),
        owls: this.p.map((r, i) => {
          const k = this.q[i]!;
          return {
            slot: r[0], x: (r[1] + r[3] * acc) / 100, y: (r[2] + r[4] * acc) / 100, vx: r[3] / 100, vy: r[4] / 100, a: r[5] / 100,
            dash: r[6] > 0, stun: r[8] > 0, safe: (r[10] & FLAG_SAFE) !== 0, away: false, score: r[9], cool: 0, combat: true, z: (k[1] + k[2] * acc) / 100,
            hp: k[3], dead: k[9] / 1000, weapon: weaponFromCode(k[4]), charges: k[5], giant: !!(k[8] & STATUS.giant), item: null, itemCharges: 0, aim: k[7] / 100,
            taunting: !!(k[8] & STATUS.taunting), ticking: !!(k[8] & STATUS.ticking), ...stateOf(k), ground: 0,
          };
        }),
      },
    };
    // Guessing ahead must not guess anybody through a floor.
    const solids = this.round.world.map.tall ? [...this.store.solids, ...this.store.moving(this.round.tickCount + acc / TICK_DT)] : this.store.solids;
    stand(out.world.owls, solids, null, this.round.world.map);
    for (const o of out.world.owls) o.z = Math.max(o.z, o.ground ?? 0);
    carryAlong(out.world.owls, out.world.things);
    sit(out.world.owls, out.world.things);
    if (this.ropes) out.world.ropes = ropeViews(this.ropes, [], 1, out.world.owls, 0, acc);
    return out;
  }
}
