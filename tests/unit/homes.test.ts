import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { BIRD_IDS } from '../../src/shared/looks.ts';
import { ARENA, isFree } from '../../src/shared/sim/arena.ts';
import { DOOR } from '../../src/shared/sim/chaos/doorman.ts';
import { blocks, footprint, LAYOUT, thingSpec } from '../../src/shared/sim/chaos/things.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { DOORSTEP, homeOf, HOMES, Homing } from '../../src/shared/sim/homes.ts';
import { Loiterer } from '../../src/shared/sim/loiter.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

const still = { x: 0, y: 0, dash: false };
const solids = LAYOUT.filter((p) => p.fixed && blocks({ kind: p.kind, spec: thingSpec(p.kind), z: p.z ?? 0 } as never, false)).map((p) => footprint(p));

test('everybody has somewhere to wait: clear, off the road, apart, and out of the bouncer\'s reach', () => {
  for (const [i, a] of BIRD_IDS.entries()) {
    const h = HOMES[a];
    assert.ok(isFree(h.x, h.y, 0.42, solids), `${a} fits`);
    assert.ok(h.y < ARENA.lanes[0] - 1.3, `${a} is on the pavement`);
    assert.ok(Math.hypot(h.x - DOOR.x, h.y - DOOR.y) > 1.7, `${a} is not in the doorway`);
    for (const b of BIRD_IDS.slice(i + 1)) assert.ok(Math.hypot(h.x - HOMES[b].x, h.y - HOMES[b].y) > 0.86, `${a} and ${b}`);
  }
});

test('two of the same owl do not share a spot', () => {
  const players = [{ slot: 3, look: { bird: 'greg' as const } }, { slot: 5, look: { bird: 'greg' as const } }];
  assert.equal(homeOf(3, players).own, true);
  const second = homeOf(5, players);
  assert.equal(second.own, false);
  assert.deepEqual([second.x, second.y], [...DOORSTEP[5]!]);
});

test('an owl left alone walks home from anywhere, and never while somebody is steering', () => {
  const far: Array<[number, number]> = [[16.5, 11.8], [9, 11.9], [16.8, 1.2], [8.4, 2.2], [1.7, 11.7], [12.9, 7]];
  for (const [n, [x, y]] of far.entries()) {
    const h = new Hangout({ slots: [0], seed: n });
    h.world.taxiIn = Infinity;
    const { body } = h.world.fighters.get(0)!;
    Object.assign(body, { x, y });
    const homing = new Homing();
    const home = HOMES[BIRD_IDS[n % BIRD_IDS.length]!];
    const me = () => ({ x: body.x, y: body.y, stun: body.stun > 0, dead: 0 });
    for (let i = 0; i < 4 * TICK_HZ; i++) h.tick(new Map([[0, homing.steer(still, me(), home)]]));
    assert.ok(Math.hypot(body.x - x, body.y - y) < 0.05, 'it waits to be sure');
    let took = 0;
    while (Math.hypot(body.x - home.x, body.y - home.y) > 0.3 && took < 40) {
      h.tick(new Map([[0, homing.steer(still, me(), home)]]));
      took += TICK_DT;
    }
    assert.ok(took < 40, `from ${x}, ${y} it got to ${body.x.toFixed(1)}, ${body.y.toFixed(1)}`);
    const mine = { x: 0.3, y: 0, dash: false };
    assert.equal(homing.steer(mine, me(), HOMES.pablo), mine);
    assert.deepEqual(homing.steer(still, me(), HOMES.pablo), still, 'touching anything starts the wait again');
  }
});

test('eight bots wait outside for two minutes and are mostly where they should be', () => {
  const slots = [0, 1, 2, 3, 4, 5, 6, 7];
  const players = slots.map((slot) => ({ slot, look: { bird: BIRD_IDS[slot]! } }));
  const h = new Hangout({ slots, seed: 6 });
  const bots = slots.map((s) => new Loiterer(s, homeOf(s, players), makeRng(s + 9)));
  let home = 0;
  let seen = 0;
  let snap = h.snapshot(true);
  for (let i = 0; i < 120 * TICK_HZ; i++) {
    h.tick(new Map(bots.map((b, s) => [s, b.think(snap, TICK_DT)])));
    snap = h.snapshot(false);
    if (i < 10 * TICK_HZ) continue;
    for (const [slot, x, y] of snap.p) {
      const at = homeOf(slot, players);
      seen++;
      if (Math.hypot(x / 100 - at.x, y / 100 - at.y) < 0.5) home++;
    }
  }
  assert.ok(home / seen > 0.4, `${Math.round((home / seen) * 100)}% of the time`);
});
