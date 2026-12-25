import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { kindCode, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { THING_STATE, ZONE_KINDS } from '../../src/shared/sim/round.ts';
import { ThingStore } from '../../src/client/net/things.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
function stage() {
  const s = new Street();
  for (const t of [...s.w.things.values()]) if (Math.hypot(t.x - 6, t.y - 7) < 5 && t.kind !== 'bouncer') s.w.remove(t);
  s.put(0, 15, 11.8);
  s.put(1, 16.5, 11.8);
  const add = (kind: ThingKind, x: number, y: number, fixed = false) => {
    const t = s.w.spawn(kind, x, y, 0, -1)!;
    t.fixed = fixed;
    s.w.rebuildSolids();
    return t;
  };
  return { s, add };
}

describe('the neighbours', () => {
  test('make enough noise and somebody throws something at you, on your account', () => {
    const { s } = stage();
    s.put(0, 9, 7);
    s.put(1, 9.8, 7);
    const act = s.w.note('swing', 'mic', 0, -1);
    s.w.block.noise(9, 7, 5, act);
    s.run(0.5);
    assert.equal(s.of('window').length, 0, 'once is a party');
    s.w.block.noise(9, 7, 13, act);
    s.run(0.3);
    assert.deepEqual(s.of('window').map((e) => e.s), [0], 'a light goes on first');
    s.run(3);
    assert.ok(s.of('window').some((e) => e.s === 1));
    assert.equal(s.owl(0).stats.complaints, 1);
    const hits = s.of('hit').filter((e) => e.p === 1);
    for (const h of hits) assert.equal(h.by, 0, 'whoever was loud gets the credit');
  });
  test('a quiet street stays quiet', () => {
    const { s } = stage();
    for (let i = 0; i < 20; i++) {
      s.w.block.noise(9, 7, 1, -1);
      s.run(2);
    }
    assert.equal(s.of('window').length, 0);
  });
  test('kick a car hard enough and it tells everybody', () => {
    const { s, add } = stage();
    const car = add('car', 6, 7, true);
    s.put(0, 4.2, 7);
    s.give(0, 'pan');
    s.click(0, RIGHT, 'attack', 0.4);
    assert.ok(car.alarm > 4);
    s.run(2);
    assert.ok(s.of('fx').filter((e) => e.id === 'alarm').length >= 3);
    s.run(4);
    assert.equal(car.alarm, 0);
  });
});

describe('the sewer', () => {
  test('a bang lifts the lid, and whoever steps in comes up somewhere else', () => {
    const { s } = stage();
    const [a, b] = MAPS.corner.holes;
    s.w.addBlast(a![0] + 0.5, a![1], 2, 1, s.w.note('throw', 'duck', 0, -1), 'duck');
    s.run(0.2);
    const holes = () => s.w.zones.filter((z) => z.kind === 'hole');
    assert.equal(holes().length, 1);
    assert.ok(s.find('lid'));
    s.put(1, a![0] - 1, a![1]);
    s.run(0.35, () => ({ 1: { x: 1 } }));
    const o = s.owl(1).body;
    assert.ok(Math.hypot(o.x - b![0], o.y - b![1]) < 1.5, `came up at ${o.x.toFixed(1)},${o.y.toFixed(1)}`);
    assert.ok(o.z > 0.5, 'at some speed');
    assert.equal(holes().length, 2, 'and took that lid off as well');
    assert.equal(s.owl(1).stats.sewers, 1);
    s.run(4);
    assert.ok(s.owl(1).hp > 80, 'it is mostly embarrassing');
  });
  test('things fall in too', () => {
    const { s, add } = stage();
    const [a] = MAPS.corner.holes;
    s.w.block.uncover(0, -1);
    const can = add('trash', a![0] - 1.6, a![1]);
    can.vx = 5;
    s.run(1.2);
    assert.ok(Math.hypot(can.x - a![0], can.y - a![1]) > 3 || !s.w.things.has(can.id));
  });
  test('holes stay, whatever else is going on', () => {
    const { s } = stage();
    s.w.block.unplug(-1);
    for (let i = 0; i < 30; i++) s.w.addZone('puddle', 3 + (i % 9), 7, 0.5, 5, -1);
    assert.equal(s.w.zones.filter((z) => z.kind === 'hole').length, 2);
    assert.ok(ZONE_KINDS.indexOf('hole') > 3, 'added at the end');
  });
});

describe('fire and electricity', () => {
  test('fire goes from one thing to the next, and water stops it', () => {
    const { s, add } = stage();
    const [a, b, wet] = [add('table', 5, 7), add('bench', 6.1, 7, true), add('trash', 9.5, 7)];
    s.w.addZone('puddle', 9.5, 7, 1, 60, -1);
    s.w.block.ignite(a, -1);
    s.w.block.ignite(wet, -1);
    assert.ok(a.burn > 0);
    s.run(0.4);
    assert.equal(wet.burn, 0);
    s.run(6);
    assert.ok(a.broken || !s.w.things.has(a.id));
    assert.ok(b.burn > 0 || b.broken || b.hp < b.spec.hp * s.w.chaos.toughness, 'the bench caught it');
    s.run(25);
    assert.equal(s.w.zones.filter((z) => z.kind === 'fire').length, 0, 'and it burns out');
  });
  test('metal standing in something live is live, and hitting it is a mistake', () => {
    const { s, add } = stage();
    const bin = add('dumpster', 6, 7, true);
    s.w.addZone('sparks', 7.3, 7, 1, 20, s.w.note('swing', 'pan', 1, -1));
    s.run(0.4);
    assert.ok(bin.live);
    s.put(0, 3.9, 7);
    s.click(0, RIGHT, 'attack', 0.4);
    assert.ok(s.owl(0).hp < 100);
    assert.equal(s.of('zap').length, 1);
    assert.equal(s.of('hit').find((e) => e.p === 0)!.by, 1, 'whoever broke the lamp gets the credit');
  });
});

test('things fall out of dumpsters and vending machines, but not for ever', () => {
  const { s, add } = stage();
  add('dumpster', 6, 7, true);
  const before = s.w.things.size;
  s.put(0, 3.9, 7);
  let out = 0;
  for (let i = 0; i < 24; i++) {
    s.owl(0).hp = 100;
    s.give(0, 'pan');
    s.owl(0).cool = 0;
    s.put(0, 4, 7);
    s.click(0, RIGHT, 'attack', 0.7);
    out = Math.max(out, s.w.things.size - before);
  }
  assert.ok(out >= 1, 'something');
  assert.ok(s.w.things.size <= s.w.map.layout.length + 38);
});

test('the client walks into things where they are now, not where they used to be', () => {
  const store = new ThingStore();
  store.reset(MAPS.corner);
  const id = MAPS.corner.layout.findIndex((p) => p.kind === 'lamp');
  const lamp = MAPS.corner.layout[id]!;
  const at = (x: number, y: number) => store.solids.some((q) => q.kind === 'circle' && Math.hypot(q.x - x, q.y - y) < 0.05);
  assert.ok(at(lamp.x, lamp.y));
  const kind = kindCode('lamp');
  store.apply([[id, kind, 800, 700, 200, 0, THING_STATE.floating, 0]], [], 100, false);
  assert.ok(!at(lamp.x, lamp.y) && !at(8, 7), 'in the air it is in nobody\'s way');
  store.apply([[id, kind, 800, 700, 0, 0, THING_STATE.fixed, 0]], [], 200, false);
  assert.ok(at(8, 7) && !at(lamp.x, lamp.y));
});
