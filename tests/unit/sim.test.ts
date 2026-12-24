import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { ARENA, isFree } from '../../src/shared/sim/arena.ts';
import { LastSlice } from '../../src/shared/sim/lastSlice.ts';
import {
  BODY_RADIUS,
  DASH_COOLDOWN,
  DASH_SPEED,
  makeBody,
  NO_INPUT,
  RUN_SPEED,
  stepBody,
  type Input,
} from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

const go = (x: number, y: number, dash = false): Input => ({ x, y, dash });

describe('movement', () => {
  test('never exceeds run speed, even if the input asks for more', () => {
    const b = makeBody(4, 7);
    const from = b.x;
    for (let i = 0; i < 30; i++) stepBody(b, go(50, 0), TICK_DT);
    assert.ok(b.x - from <= RUN_SPEED * 1.001, `moved ${b.x - from}`);
    assert.ok(b.x - from > RUN_SPEED * 0.85);
  });

  test('dash is faster, short, and has a cooldown', () => {
    const b = makeBody(2, 7);
    let dashes = 0;
    let was = 0;
    for (let i = 0; i < TICK_HZ * DASH_COOLDOWN - 1; i++) {
      stepBody(b, go(Math.cos(i), Math.sin(i), true), TICK_DT);
      if (b.dash > 0 && was <= 0) dashes++;
      was = b.dash;
      assert.ok(Math.hypot(b.vx, b.vy) <= DASH_SPEED + 1e-6);
    }
    assert.equal(dashes, 1);
  });

  test('nobody can leave the block or enter a prop from any direction', () => {
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      for (const [sx, sy] of ARENA.spawns) {
        const b = makeBody(sx, sy);
        for (let i = 0; i < 150; i++) {
          stepBody(b, go(Math.cos(a), Math.sin(a), i % 5 === 0), TICK_DT);
          assert.ok(isFree(b.x, b.y, BODY_RADIUS - 0.02), `inside something at ${b.x.toFixed(2)},${b.y.toFixed(2)}`);
        }
      }
    }
  });

  test('a stunned owl ignores the stick', () => {
    const b = makeBody(4, 7);
    b.stun = 0.5;
    for (let i = 0; i < 10; i++) stepBody(b, go(1, 0), TICK_DT);
    assert.equal(b.x, 4);
  });

  test('broken numbers do not poison the position', () => {
    const b = makeBody(4, 7);
    stepBody(b, go(NaN, Infinity), TICK_DT);
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y));
  });
});

/** Reach into a round to stage a situation. */
interface Guts {
  owls: Map<number, { body: ReturnType<typeof makeBody>; score: number; safe: number; bumps: number }>;
  loot: Array<{ id: number; x: number; y: number; v: number; wait: number }>;
  taxi: { phase: number; lane: number; dir: number; x: number; t: number } | null;
  taxiIn: number;
  spawnIn: number;
}
const guts = (r: LastSlice) => r as unknown as Guts;
function staged(slots = [0, 1]): { r: LastSlice; g: Guts; events: RoundEvent[]; run: (n: number, i?: Map<number, Input>) => void } {
  const r = new LastSlice({ seconds: 30, slots, seed: 7 });
  const g = guts(r);
  g.loot.length = 0;
  g.spawnIn = 999;
  g.taxiIn = 999;
  for (const o of g.owls.values()) o.safe = 0;
  const events: RoundEvent[] = [];
  const run = (n: number, i: Map<number, Input> = new Map()) => {
    for (let k = 0; k < n; k++) {
      r.tick(i);
      events.push(...(r.snapshot(false).e ?? []));
    }
  };
  return { r, g, events, run };
}

describe('Last Slice', () => {
  test('all spawn points are clear of props', () => {
    for (const [x, y] of ARENA.spawns) assert.ok(isFree(x, y, BODY_RADIUS), `${x},${y}`);
  });

  test('walking over a slice scores it exactly once', () => {
    const { r, g, events, run } = staged();
    Object.assign(g.owls.get(0)!.body, { x: 4, y: 7 });
    g.loot.push({ id: 90, x: 4.3, y: 7, v: 1, wait: 0 });
    run(5);
    assert.equal(g.owls.get(0)!.score, 1);
    assert.equal(events.filter((e) => e.k === 'grab').length, 1);
    assert.equal(r.snapshot(true).l!.length, 0);
  });

  test('two owls reaching the same slice cannot both get it', () => {
    const { g, run } = staged();
    Object.assign(g.owls.get(0)!.body, { x: 4, y: 7 });
    Object.assign(g.owls.get(1)!.body, { x: 4.9, y: 7 });
    g.loot.push({ id: 91, x: 4.45, y: 7, v: 1, wait: 0 });
    run(3);
    assert.equal(g.owls.get(0)!.score + g.owls.get(1)!.score, 1);
  });

  test('dashing into someone knocks a slice loose; walking into them does not', () => {
    for (const dash of [false, true]) {
      const { g, events, run } = staged();
      Object.assign(g.owls.get(0)!.body, { x: 4, y: 7 });
      Object.assign(g.owls.get(1)!.body, { x: 5.2, y: 7 });
      g.owls.get(1)!.score = 4;
      run(5, new Map([[0, go(1, 0, dash)]]));
      const bumps = events.filter((e) => e.k === 'bump');
      assert.equal(bumps.length, dash ? 1 : 0);
      assert.equal(g.owls.get(1)!.score, dash ? 3 : 4);
      assert.equal(g.loot.length, dash ? 1 : 0);
    }
  });

  test('an owl that was just hit cannot be hit again straight away', () => {
    const { g, events, run } = staged([0, 1, 2]);
    Object.assign(g.owls.get(0)!.body, { x: 4, y: 7 });
    Object.assign(g.owls.get(2)!.body, { x: 6.4, y: 7 });
    Object.assign(g.owls.get(1)!.body, { x: 5.2, y: 7 });
    g.owls.get(1)!.score = 5;
    run(8, new Map([[0, go(1, 0, true)], [2, go(-1, 0, true)]]));
    assert.equal(events.filter((e) => e.k === 'bump' && e.p === 1).length, 1);
  });

  test('bumps never create or destroy slices', () => {
    const { g, run } = staged([0, 1, 2, 3]);
    for (const o of g.owls.values()) o.score = 5;
    const spin = (i: number) =>
      new Map([0, 1, 2, 3].map((s) => [s, go(Math.cos(i / 9 + s), Math.sin(i / 7 + s * 2), i % 20 === s)] as const));
    for (let i = 0; i < 400; i++) run(1, spin(i));
    const total = [...g.owls.values()].reduce((n, o) => n + o.score, 0) + g.loot.reduce((n, l) => n + l.v, 0);
    // One pie worth 3 is spawned at 14 seconds, after this window.
    assert.equal(total, 20);
  });

  test('the taxi hits owls in its lane, misses the other lane, and leaves them out of the road', () => {
    const { g, events, run } = staged();
    Object.assign(g.owls.get(0)!.body, { x: 9, y: ARENA.lanes[0] + 0.1 });
    Object.assign(g.owls.get(1)!.body, { x: 9, y: ARENA.lanes[1] + 0.3 });
    g.owls.get(0)!.score = 2;
    g.taxi = { phase: 2, lane: 0, dir: 1, x: 5, t: 0 };
    run(20);
    const hits = events.filter((e) => e.k === 'taxi');
    assert.deepEqual(hits, [{ k: 'taxi', p: 0, lost: 2 }]);
    assert.equal(g.owls.get(0)!.score, 0);
  });

  test('disconnected owls cannot score or be robbed', () => {
    const { r, g, events, run } = staged();
    Object.assign(g.owls.get(0)!.body, { x: 4, y: 7 });
    Object.assign(g.owls.get(1)!.body, { x: 5.2, y: 7 });
    g.owls.get(1)!.score = 4;
    g.loot.push({ id: 5, x: 5.2, y: 7.2, v: 1, wait: 0 });
    r.setAway(1, true);
    run(3, new Map([[0, go(0, 0, true)]]));
    run(4, new Map([[0, go(1, 0, true)], [1, go(1, 0)]]));
    assert.equal(g.owls.get(1)!.score, 4);
    assert.equal(events.filter((e) => e.k === 'bump').length, 0);
  });

  test('leaving mid-round drops everything you were carrying', () => {
    const { r, g } = staged();
    g.owls.get(1)!.score = 6;
    r.removePlayer(1);
    assert.equal(g.loot.length, 6);
    assert.deepEqual(r.scores().map((s) => s.slot), [0]);
  });

  test('the round lasts exactly as long as configured, then freezes', () => {
    const r = new LastSlice({ seconds: 2, slots: [0], seed: 1 });
    let n = 0;
    while (!r.over && n < 1000) {
      r.tick(new Map([[0, NO_INPUT]]));
      n++;
    }
    assert.equal(n, 2 * TICK_HZ);
    r.tick(new Map());
    assert.equal(r.tickCount, 2 * TICK_HZ);
  });

  test('the same seed and inputs replay identically', () => {
    const play = () => {
      const r = new LastSlice({ seconds: 20, slots: [0, 1, 2], seed: 42 });
      const events: unknown[] = [];
      for (let i = 0; !r.over; i++) {
        r.tick(new Map([0, 1, 2].map((s) => [s, go(Math.sin(i / 11 + s), Math.cos(i / 13 - s), i % 37 === 0)])));
        events.push(r.snapshot(false).e);
      }
      return JSON.stringify([events, r.snapshot(true), r.scores()]);
    };
    assert.equal(play(), play());
  });

  test('last call is announced once and brings a whole pie', () => {
    const r = new LastSlice({ seconds: 45, slots: [0, 1], seed: 3 });
    const events: RoundEvent[] = [];
    while (!r.over) {
      r.tick(new Map());
      events.push(...(r.snapshot(false).e ?? []));
    }
    assert.equal(events.filter((e) => e.k === 'lastcall').length, 1);
    assert.ok(events.filter((e) => e.k === 'pie').length >= 2);
    assert.ok(events.some((e) => e.k === 'horn'));
  });
});
