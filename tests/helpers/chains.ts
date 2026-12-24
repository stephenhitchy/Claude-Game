import { Bot } from '../../src/shared/sim/bot.ts';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { CHAOS } from '../../src/shared/sim/chaos/settings.ts';
import { thingSpec } from '../../src/shared/sim/chaos/things.ts';
import { describe } from '../../src/shared/sim/chaos/words.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import type { Certificate, RoundEvent } from '../../src/shared/sim/round.ts';
import type { Snapshot } from '../../src/shared/protocol.ts';
import { makeRng, type Rng } from '../../src/shared/sim/rng.ts';
import { Street } from './street.ts';

/**
 * Chain reactions nobody scripted. Each recipe says where people stand and
 * what one of them does; the street does the rest. `ok` only checks that the
 * story happened, so nothing here can make it happen.
 *
 * tests/fixtures/chains.json holds one set of numbers that works for each.
 * They depend on the exact physics: after changing it, run `npm run chains`
 * to find new ones.
 */
export type Params = Record<string, number>;
export interface Ending {
  certs: readonly Certificate[];
  events: readonly RoundEvent[];
  /** How each loose object and hazard still around at the end came to be there. */
  wreckage: ReadonlyArray<{ kind: string; story: string }>;
}
export interface Recipe {
  story: string;
  /** Guess a setup. `last` is the best partial success so far, and how good it was. */
  guess(r: Rng, last: Params | null, score: number): Params;
  /** Everyone in place, plus what they do each tick. */
  stage?(p: Params): { street: Street; seconds: number; inputs(tick: number): Record<number, Partial<Input>> };
  play(p: Params): Ending;
  /** 1 means it happened. Fractions count as progress for the search. */
  ok(e: Ending): number;
}

const certOf = (e: Ending, slot: number) => e.certs.find((c) => c.slot === slot);
const has = (c: Certificate | undefined, ...words: string[]) => words.filter((w) => c?.factors.some((f) => f.includes(w))).length;
const ending = (m: Mayhem, events: RoundEvent[]): Ending => {
  const w = m.world;
  return {
    certs: (m as unknown as { deaths: Certificate[] }).deaths,
    events,
    wreckage: [...w.things.values(), ...w.zones].filter((t) => t.cause >= 0).map((t) => ({ kind: t.kind, story: w.causes.chain(t.cause).map(describe).join(' > ') })),
  };
};
const near = (r: Rng, x: number, by: number) => x + (r() - 0.5) * 2 * by;

export const CHAINS: Record<string, Recipe> = {
  /**
   * The founding document of this game. A duck goes off beside a passing taxi.
   * The taxi takes out a hydrant, the water launches Jake into a hanging sign,
   * and the sign lands on a bystander. Meanwhile a tire from the wreck hits a
   * vending machine, and one of its cans finds the owl who threw the duck.
   */
  flowchart: {
    story: 'duck > taxi > hydrant > water > owl > sign > bystander, and taxi > tire > vending machine > can > whoever threw the duck',
    guess(r, last, score) {
      const walk = r() * Math.PI * 2;
      const base: Params = last ?? { seed: 1 + Math.floor(r() * 1e9), tx: 8 + r() * 3.5, ty: 7.2 + r() * 2, aim: -2.2 + r() * 1.6, at: Math.floor(r() * 45) };
      const thrower: Params = score > 0.5 ? {} : { wx: Math.cos(walk), wy: Math.sin(walk), wt: Math.floor(r() * 100) };
      return { ...base, ...thrower, jx: near(r, 15.3, 0.6), jy: near(r, 4.8, 0.8), kx: near(r, 16.6, 0.5), ky: 0.55 + r() * 0.9 };
    },
    stage(p) {
      const s = new Street({ slots: [0, 1, 2], seed: p.seed });
      s.put(0, p.tx!, p.ty!, 10);
      s.put(1, p.jx!, p.jy!, 100);
      s.put(2, p.kx!, p.ky!, 40);
      s.give(0, 'duck');
      s.w.taxi = { lane: 0, dir: 1, left: 0.6, cause: -1 };
      return {
        street: s,
        seconds: 6,
        inputs: (i) => ({ 0: { aim: p.aim!, buttons: i === p.at ? 1 : 0, ...(i > p.at! + 8 && i < p.at! + 8 + p.wt! ? { x: p.wx!, y: p.wy! } : {}) } }),
      };
    },
    play: (p) => run('flowchart', p),
    ok(e) {
      const after = (kind: string, ...words: string[]) => e.wreckage.some((x) => x.kind === kind && words.every((w) => x.story.includes(w)));
      if (!after('can', 'taxi', 'tire', 'vending') || !after('geyser', 'taxi')) return 0;
      const thrower = certOf(e, 0);
      const bystander = certOf(e, 2);
      const a = thrower?.cause === 'a can of soda' && thrower.by === 0 && has(thrower, 'rubber duck', 'taxi', 'tire', 'vending') === 4;
      const b = bystander?.cause === 'a hanging sign' && has(bystander, 'rubber duck', 'taxi', 'hydrant', 'water') === 4;
      return a && b ? 1 : a ? 0.6 : 0.3;
    },
  },

  /** One duck breaks a hydrant and a street light. Water and wiring do the rest. */
  bathtime: {
    story: 'duck > hydrant and street light > electrified puddle > an owl who was only standing there',
    guess: (r) => ({ seed: 1 + Math.floor(r() * 1e9), tx: near(r, 14.6, 2), ty: 7 + r() * 2.5, aim: -Math.PI / 2 + near(r, 0, 0.5), ox: near(r, 15.6, 1.6), oy: near(r, 5.4, 1.4) }),
    stage(p) {
      const s = new Street({ seed: p.seed });
      s.put(0, p.tx!, p.ty!);
      s.put(1, p.ox!, p.oy!, 60);
      s.give(0, 'duck');
      return { street: s, seconds: 5, inputs: (i) => ({ 0: { aim: p.aim!, buttons: i < 2 ? 1 : 0 } }) };
    },
    play: (p) => run('bathtime', p),
    ok(e) {
      const c = certOf(e, 1);
      const boom = e.events.some((x) => x.k === 'hit' && x.p === 1 && x.m === 'blast');
      return c?.cause === 'a live puddle' && c.by === 0 && !boom && has(c, 'rubber duck') ? 1 : 0;
    },
  },

  /** Hit a trash can. Two peels fall out. A taxi finds one of them. */
  litter: {
    story: 'bat > trash can > banana peel > taxi > crash > an owl on the pavement',
    guess: (r) => ({ seed: 1 + Math.floor(r() * 1e9), tx: near(r, 10.4, 1.2), ty: 3.4 + r() * 1.2, bx: near(r, 9.5, 2.5), by: 4.9 + r() * 0.8, ox: near(r, 13, 3.5), oy: r() < 0.5 ? 3 + r() * 1.6 : 9.2 + r() * 2, taxi: 0.8 + r() * 1.2 }),
    stage(p) {
      const s = new Street({ seed: p.seed });
      const can = s.w.spawn('trash', p.bx!, p.by!, 0, -1)!;
      can.hp = 1;
      s.put(0, p.bx! - 0.9, p.by! - 0.3);
      s.put(1, p.ox!, p.oy!);
      s.give(0, 'bat');
      s.w.taxi = { lane: 0, dir: 1, left: p.taxi!, cause: -1 };
      return { street: s, seconds: 6, inputs: (i) => ({ 0: { aim: 0.3, buttons: i < 2 ? 1 : 0 } }) };
    },
    play: (p) => run('litter', p),
    ok(e) {
      const c = certOf(e, 1);
      return c && c.by === 0 && has(c, 'baseball bat', 'trash can', 'banana peel') === 3 && c.chain >= 5 ? 1 : 0;
    },
  },

  /** Nothing staged at all: eight bots, one minute, and whatever happens. */
  saturdayNight: {
    story: 'eight bots left alone until something with nine or more links hurts four owls',
    guess: (r) => ({ seed: 1 + Math.floor(r() * 1e6) }),
    play: (p) => botNight(p.seed!, 60),
    ok: (e) => (e.certs.some((c) => c.chain >= 9 && c.hurt >= 4 && c.starter >= 0) ? 1 : 0),
  },
};

function run(id: string, p: Params): Ending {
  const { street, seconds, inputs } = CHAINS[id]!.stage!(p);
  street.run(seconds, inputs);
  return ending(street.m, street.events);
}

/** A full round of bots reading real snapshots, start to finish. */
export function botNight(seed: number, seconds: number, owls = 8, chaos = CHAOS.party.settings): Ending & { m: Mayhem } {
  const m = new Mayhem({ seconds, slots: Array.from({ length: owls }, (_, i) => i), seed, chaos, humor: 'unfiltered' });
  const bots = Array.from({ length: owls }, (_, i) => new Bot(i, makeRng(seed * 31 + i)));
  const events: RoundEvent[] = [];
  let loot: NonNullable<Snapshot['l']> = [];
  let snap = m.snapshot(true) as Snapshot;
  if (snap.l) loot = snap.l;
  for (let i = 0; i < seconds * TICK_HZ + 60 && !m.over; i++) {
    const gear = [...m.world.things.values()].filter((t) => thingSpec(t.kind).weapon && !t.fuse && t.z < 0.6).map((t) => [t.x, t.y] as const);
    m.tick(new Map(bots.map((b, s) => [s, b.think(snap, loot, TICK_DT, gear)])));
    snap = m.snapshot(false) as Snapshot;
    if (snap.l) loot = snap.l;
    events.push(...(snap.e ?? []));
  }
  return { m, ...ending(m, events) };
}
