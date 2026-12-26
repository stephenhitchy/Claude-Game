import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { LAST_CALL_SECONDS } from '../../src/shared/sim/lastSlice.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { DIAMOND, FEATHER, HOLD, LANDING, Prize, PRIZE_STATE, RING, TAKEOVER } from '../../src/shared/sim/prize.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

const landed = (v = DIAMOND) => {
  const p = new Prize(1, 5, 5, v);
  p.landing = 0;
  return p;
};
const run = (p: Prize, inside: number[], seconds: number) => {
  for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) {
    const w = p.tick(inside, TICK_DT);
    if (w !== null) return w;
  }
  return null;
};

describe('the ring', () => {
  test('one owl, alone, for long enough, wins it', () => {
    for (const v of [DIAMOND, FEATHER]) {
      assert.equal(run(landed(v), [3], HOLD[v]! - 0.2), null, 'not early');
      assert.equal(run(landed(v), [3], HOLD[v]! + 0.2), 3);
    }
  });
  test('nothing counts until it has landed', () => {
    const p = new Prize(1, 5, 5, DIAMOND);
    run(p, [2], LANDING - 0.1);
    assert.equal(p.progress, 0);
    assert.equal(p.row()[6], PRIZE_STATE.landing);
  });
  test('company stops the clock and takes nothing away', () => {
    const p = landed();
    run(p, [1], 1);
    const before = p.progress;
    assert.equal(run(p, [1, 4], 30), null);
    assert.equal(p.progress, before);
    assert.equal(p.row()[6], PRIZE_STATE.contested);
  });
  test('leaving drains it slowly, all the way to nobody', () => {
    const p = landed();
    run(p, [1], 1);
    run(p, [], 1);
    assert.ok(p.progress > 0.2 && p.holder === 1, 'a quick trip outside is forgiven');
    run(p, [], 10);
    assert.deepEqual([p.progress, p.holder], [0, -1]);
  });
  test('taking over costs a little and keeps the rest, so it always ends', () => {
    const p = landed();
    run(p, [1], 1.8);
    const before = p.progress;
    p.tick([2], TICK_DT);
    assert.equal(p.holder, 2);
    assert.ok(Math.abs(p.progress - (before - TAKEOVER)) < 0.03);
    assert.equal(run(p, [2], 1.2), 2, 'robbed at the last moment');
  });
});

describe('the ring in a round', () => {
  const play = (seconds: number, seed: number, each: (m: Mayhem) => void) => {
    const m = new Mayhem({ seconds, slots: [0, 1], seed });
    const events: RoundEvent[] = [...(m.snapshot(true).e ?? [])];
    while (!m.over) {
      each(m);
      m.tick(new Map());
      events.push(...(m.snapshot(false).e ?? []));
    }
    return { m, events };
  };
  const inRing = (m: Mayhem, slot: number) => {
    const w = m.snapshot(false).w;
    if (!w) return;
    const b = m.world.fighters.get(slot)!.body;
    Object.assign(b, { x: w[1] / 100, y: w[2] / 100, z: 0, vx: 0, vy: 0, stun: 0 });
    m.world.fighters.get(slot)!.safe = 0;
  };
  test('holding it pays exactly what it is worth, once', () => {
    const { m, events } = play(30, 6, (g) => inRing(g, 0));
    const won = events.filter((e) => e.k === 'capture');
    assert.ok(won.length >= 1);
    assert.ok(won.every((e) => e.k === 'capture' && e.p === 0));
    const grabbed = events.reduce((n, e) => n + ((e.k === 'grab' || e.k === 'capture') && e.p === 0 ? e.v : 0), 0);
    const lost = m.sheets().find((s) => s.slot === 0)!.slicesLost;
    const { score, bonus = 0 } = m.scores().find((s) => s.slot === 0)!;
    assert.equal(score - bonus, grabbed - lost);
  });
  test('the feather lands at last call, and time running out settles it', () => {
    const m = new Mayhem({ seconds: 45, slots: [0, 1], seed: 12 });
    const events: Array<[number, RoundEvent]> = [];
    while (!m.over) {
      const left = 45 - m.tickCount * TICK_DT;
      // Steps in with a second to go. That is not long enough to fill it.
      if (left < 1) inRing(m, 1);
      m.tick(new Map());
      for (const e of m.snapshot(false).e ?? []) events.push([45 - m.tickCount * TICK_DT, e]);
    }
    const drop = events.find(([, e]) => e.k === 'prize' && e.v === FEATHER)!;
    assert.ok(Math.abs(drop[0] - LANDING - LAST_CALL_SECONDS) < 0.1, `announced with ${drop[0].toFixed(1)} s left`);
    const win = events.filter(([, e]) => e.k === 'capture').at(-1)!;
    assert.ok(win && win[0] < 0.05 && win[1].k === 'capture' && win[1].p === 1 && win[1].v === FEATHER);
  });
  test('one never lands in a hole, or anywhere that nobody can get to', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      if (!map.tall) continue;
      const m = new Mayhem({ seconds: 60, slots: [0, 1, 2], seed: 4, map: id }) as unknown as { drop(v: number): void; prize: { x: number; y: number; z: number } | null; world: Mayhem['world'] };
      const [hx, hy, hz = 0] = map.spawns[0]!;
      let n = 0;
      for (let i = 0; i < 60; i++) {
        m.drop(5);
        const p = m.prize;
        if (!p) continue;
        n++;
        assert.ok(!m.world.ways!.hole(p.x, p.y, p.z), `${id}: a ring over a hole at ${p.x}, ${p.y}`);
        assert.ok(m.world.ways!.far([hx, hy, hz], [p.x, p.y, p.z]) < Infinity, `${id}: a ring at ${p.x}, ${p.y}, ${p.z} that nobody can reach`);
        m.prize = null;
      }
      assert.ok(n > 50, `${id}: somewhere for ${n} of 60`);
    }
  });
  test('nothing is parked in a ring when it is announced, except possibly a taxi', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const m = new Mayhem({ seconds: 45, slots: [0, 1, 2], seed });
      while (!m.over) {
        m.tick(new Map());
        for (const e of m.snapshot(false).e ?? []) {
          if (e.k !== 'prize') continue;
          for (const t of m.world.things.values()) {
            if (t.broken || t.spec.mass < 5 || t.spec.slab || t.kind === 'taxi') continue;
            const dx: number = Math.abs(t.x - e.x / 100);
            const dy: number = Math.abs(t.y - e.y / 100);
            const r = t.spec.rect;
            const gap: number = r ? Math.hypot(Math.max(0, dx - r.w / 2), Math.max(0, dy - r.d / 2)) : Math.hypot(dx, dy) - t.spec.radius;
            assert.ok(gap > RING - 0.1, `seed ${seed}: ${t.kind} is ${gap.toFixed(2)} from the middle`);
          }
        }
      }
    }
  });
  test('rings land in the open, inside the street, and nobody can fill one from the hospital', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { events } = play(40, seed, (g) => {
        inRing(g, 0);
        g.world.fighters.get(0)!.body.stun = 1;
      });
      for (const e of events) if (e.k === 'prize') assert.ok(e.x / 100 > RING && e.y / 100 > RING && e.x / 100 < 18 - RING && e.y / 100 < 13 - RING, `seed ${seed}: ${e.x},${e.y}`);
      assert.equal(events.filter((e) => e.k === 'capture' && e.p === 0).length, 0, `seed ${seed}`);
    }
  });
});
