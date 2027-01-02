import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { cutOff, survey } from '../../scripts/pads.ts';
import { countdown, platforms, SOON } from '../../src/client/net/game.ts';
import { Regular } from '../../src/server/regulars.ts';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { MAP_IDS, MAPS, roomFor, streetOf } from '../../src/shared/sim/chaos/maps.ts';
import { PAD } from '../../src/shared/sim/chaos/pads.ts';
import { FIRST_LOOSE_ID } from '../../src/shared/sim/chaos/things.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { FreeForAll, type FreeForAllOptions } from '../../src/shared/sim/ffa/round.ts';
import { POWER, ROSTER, SHELF_IDS, SHELVES, type ShelfId, shelvesAt, trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

const four = (shelves?: ShelfId, more: Partial<FreeForAllOptions> = {}) =>
  new FreeForAll({ seconds: 360, slots: [0, 1, 2, 3], seed: 11, map: 'deadletter', humor: 'clean', rules: trialRules('well'), ...(shelves ? { shelves } : {}), ...more });
/** Takes what is on one of them away, as somebody would, and says how long it is before there is something else. */
function back(m: FreeForAll, i: number): number {
  const p = m.world.supply.pads[i]!;
  m.world.remove(m.world.things.get(p.thing)!);
  m.tick(new Map());
  for (let t = 1; t < 60 * TICK_HZ; t++) {
    if (p.thing >= 0) return t / TICK_HZ;
    m.tick(new Map());
  }
  return Infinity;
}
const run = (m: FreeForAll, secs: number) => { for (let i = 0; i < secs * TICK_HZ; i++) m.tick(new Map()); };

describe('the supply trial on Dead Letter', () => {
  test('nobody gets it without asking: the same map, the same six, the same times', () => {
    assert.equal(four().world.map, MAPS.deadletter);
    assert.equal(four('usual').world.map, MAPS.deadletter);
    assert.equal(MAPS.deadletter.pads.length, 6);
    assert.equal(four().spare, false);
  });
  test('two more, and everything that was there is still there and still called the same', () => {
    const [was, is] = [MAPS.deadletter, streetOf('deadletter', true)];
    assert.equal(is.pads.length, 8);
    assert.deepEqual(is.pads.slice(0, 6), was.pads);
    assert.deepEqual([is.food, is.feast, is.spawns, is.w, is.d, is.holes], [was.food, was.feast, was.spawns, was.w, was.d, was.holes]);
    was.layout.forEach((p, i) => assert.equal(is.layout[i], p));
    assert.equal(is.layout.length, was.layout.length + 2);
    assert.ok(is.layout.length < FIRST_LOOSE_ID);
    // Everybody has to be given the same object, or the routes and the floors would be worked out again for each of them.
    assert.equal(streetOf('deadletter', true), is);
    assert.equal(streetOf('deadletter'), was);
  });
  test('both of them are level, clear and somewhere you can walk to, and shut nobody in', () => {
    const map = streetOf('deadletter', true);
    const { wrong, reaches } = survey(map);
    for (const [x, y, z = 0] of map.pads.slice(6)) {
      assert.equal(wrong(x, y, z, PAD.item.r), null);
      assert.ok(reaches(x, y, z));
      for (const [sx, sy, sz = 0] of map.spawns) assert.ok(Math.hypot(sx - x, sy - y, (sz - z) * 1.6) > 3, 'not at anybody\'s feet when they arrive');
    }
    assert.equal(cutOff(map), cutOff(MAPS.deadletter));
  });
  test('there is nothing of the kind anywhere else, whatever is asked for', () => {
    for (const id of MAP_IDS) if (id !== 'deadletter') {
      assert.equal(roomFor(id), false);
      assert.equal(streetOf(id, true), MAPS[id]);
      assert.equal(shelvesAt(id, 'both'), SHELVES.usual);
    }
    const [a, b] = (['usual', 'both'] as const).map((s) => { const m = four(s, { map: 'corner' }); m.tick(new Map()); return m.world.rules; });
    assert.deepEqual([a!.refill, a!.gold], [b!.refill, b!.gold]);
  });
  for (const id of SHELF_IDS) test(`${id}: ordinary ones in ${SHELVES[id].quick ?? 16} seconds, and the gold one in twelve and then twenty-four all the same`, () => {
    const m = four(id);
    const { pads } = m.world.supply;
    assert.equal(pads.length, SHELVES[id].spare ? 8 : 6);
    run(m, 11.8);
    assert.ok(pads.slice(1).every((p) => p.thing >= 0) && pads[0]!.thing < 0);
    run(m, 0.4);
    assert.ok(pads[0]!.thing >= 0);
    assert.ok(Math.abs(back(m, pads.length - 1) - (SHELVES[id].quick ?? 16)) < 0.1);
    assert.ok(Math.abs(back(m, 0) - 24) < 0.1);
  });
  test('how many people there are still decides the rest, and the gold one goes by that', () => {
    const m = four('both', { slots: [0, 1, 2, 3, 4, 5, 6, 7] });
    assert.deepEqual([m.world.rules.refill, m.world.rules.gold], [9, 15]);
    for (const s of [7, 6, 5, 4]) m.removePlayer(s);
    assert.deepEqual([m.world.rules.refill, m.world.rules.gold], [9, 24]);
  });
  test('the worst of them never turn up on the two extra ones', () => {
    const { world } = four('both');
    for (let i = 0; i < 60; i++) for (const p of world.supply.pads.slice(1)) {
      const id = world.supply.pick(0, p.good)!;
      assert.ok(ROSTER.includes(id) && !POWER.includes(id), id);
    }
  });
  test('computer players know about all eight, and can get to the new ones', () => {
    const m = four('both');
    const r = new Regular();
    r.settle(0, m, []);
    assert.equal((r as unknown as { bot: Hunter }).bot.pads!.length, 8);
    for (const i of [6, 7]) {
      const w = four('both', { slots: [0] });
      w.world.supply.idle = true;
      const p = w.world.supply.pads[i]!;
      w.world.supply.fill(p, i, 'bat');
      const bot = new Hunter(0, () => false, makeRng(4), 1);
      let got = false;
      for (let t = 0; t < 20 * TICK_HZ && !got; t++) {
        w.tick(new Map([[0, bot.think(w.snapshot(true), [], TICK_DT, [[p.x, p.y, p.z]], w.world.ways)]]));
        got = !!w.world.fighters.get(0)!.hand;
      }
      assert.ok(got, `platform ${i}`);
    }
  });
  test('a computer player with a box over its head puts it down for a weapon', () => {
    const w = four('both', { slots: [0] });
    w.world.supply.idle = true;
    const p = w.world.supply.pads[6]!;
    w.world.supply.fill(p, 6, 'bat');
    const f = w.world.fighters.get(0)!;
    Object.assign(f.body, { x: p.x + 2.4, y: p.y, z: 1.9 });
    const box = w.world.spawn('crate', f.body.x + 0.5, f.body.y, 1.9, -1) ?? [...w.world.things.values()].find((t) => !t.spec.weapon)!;
    Object.assign(box, { held: 0 });
    f.carry = box.id;
    const bot = new Hunter(0, () => false, makeRng(4), 1);
    for (let t = 0; t < 4 * TICK_HZ && !f.hand; t++) w.tick(new Map([[0, bot.think(w.snapshot(true), [], TICK_DT, [[p.x, p.y, p.z]], w.world.ways)]]));
    assert.equal(f.hand?.id, 'bat');
    assert.equal(f.carry, -1);
  });
});

describe('the clock on a platform', () => {
  const at = (wait: number, of: number) => countdown({ wait, of });
  test('one light for every second, and they go out one at a time', () => {
    assert.deepEqual([9, 16, 24].map((n) => at(n, n)), [9, 16, 24].map((n) => ({ lights: n, lit: n, soon: false })));
    assert.equal(at(8.4, 16).lit, 9);
    assert.equal(at(0.2, 16).lit, 1);
    assert.deepEqual([at(SOON + 0.1, 16).soon, at(SOON, 16).soon, at(0, 16).soon], [false, true, false]);
    // A wait nobody made room for shares the lights out.
    assert.ok(at(67, 67).lights <= 30 && at(67, 67).lit <= at(67, 67).lights + 1);
  });
  test('in free-for-all on Dead Letter, and nowhere else', () => {
    const counts = (id: (typeof MAP_IDS)[number], arcade: boolean) => platforms(MAPS[id], [], [], 0, arcade).some((p) => p.counts);
    assert.ok(counts('deadletter', true));
    assert.ok(!counts('deadletter', false) && !counts('yard', true) && !counts('corner', true));
  });
});
