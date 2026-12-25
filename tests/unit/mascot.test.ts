import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { ARENA } from '../../src/shared/sim/arena.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import { DUCK_PHASE, PERCH } from '../../src/shared/sim/chaos/mascot.ts';
import { CHAOS, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { thingSpec } from '../../src/shared/sim/chaos/things.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

const still: Input = { x: 0, y: 0, dash: false };
const P = DUCK_PHASE;
function street(slots: number[], map: MapId = 'strip', seed = 5) {
  const m = new Mayhem({ seconds: 120, slots, seed, map, chaos: CHAOS.competitive.settings, rules: { ...MAYHEM_RULES, spawnShield: 0 }, humor: 'clean' });
  const w = m.world;
  w.taxiIn = Infinity;
  Object.assign(m, { prizeIn: Infinity });
  // And no bats falling into the road.
  Object.assign(w, { gearIn: Infinity });
  const events: RoundEvent[] = [];
  const run = (secs: number, inputs: Record<number, Input> = {}, until?: () => boolean) => {
    for (let i = 0; i < secs * TICK_HZ && !until?.(); i++) {
      m.tick(new Map(slots.map((s) => [s, inputs[s] ?? still])));
      events.push(...(m.snapshot(false).e ?? []));
    }
  };
  const put = (slot: number, x: number, y: number) => Object.assign(w.fighters.get(slot)!.body, { x, y, vx: 0, vy: 0, z: 0, stun: 0 });
  return { m, w, events, run, put, f: (slot: number) => w.fighters.get(slot)!, phases: () => events.flatMap((e) => (e.k === 'duck' ? [e.s] : [])) };
}
const bang = (s: ReturnType<typeof street>, x: number, y: number) => s.w.addBlast(x, y, 2.4, 74, s.w.causes.add('press', 'button', 0, -1, s.w.tick), 'duck');

test('explosions loosen it, near ones more, and not in the first few seconds', () => {
  const s = street([0]);
  s.put(0, 2, 12);
  for (let i = 0; i < 6; i++) bang(s, PERCH.x, 1);
  s.run(1);
  assert.equal(s.w.mascot.loose, 0, 'too early');
  s.run(12);
  bang(s, 2, 19);
  s.run(0.1);
  const far = s.w.mascot.loose;
  bang(s, PERCH.x, 1);
  s.run(0.1);
  assert.ok(far > 0 && s.w.mascot.loose - far > far * 3, 'a bang across the park hardly counts');
  s.run(20, {}, () => {
    if (s.w.tick % 20 === 0) bang(s, PERCH.x + 3, 1);
    return s.w.mascot.thing !== null;
  });
  s.run(3);
  // A big enough bang can skip the warning, but never the order.
  const order = s.phases();
  assert.deepEqual(order, order.toSorted((a, b) => a - b));
  assert.deepEqual(order.slice(-3), [P.lean, P.fall, P.land]);
  assert.equal(s.events.filter((e) => e.k === 'say' && /duck/i.test(e.line)).length >= 1, true);
});

test('The Corner has no duck to drop', () => {
  const s = street([0], 'corner');
  s.run(13);
  for (let i = 0; i < 12; i++) bang(s, 9, 6);
  s.run(2);
  assert.equal(s.w.mascot.thing, null);
});

test('it lands in the street, rolls, stays on the map, stops, and is then in the way', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = street([0], 'strip', seed);
    s.put(0, 8, 12);
    s.w.mascot.fall();
    let far = 0;
    s.run(25, {}, () => {
      const t = s.w.mascot.thing!;
      far = Math.max(far, Math.hypot(t.x - PERCH.x, t.y));
      assert.ok(t.y < 0 || (t.x > 0 && t.x < s.w.map.w && t.y < s.w.map.d), `left the map at ${t.x}, ${t.y}`);
      return t.fixed;
    });
    const t = s.w.mascot.thing!;
    assert.ok(t.fixed, `seed ${seed}: still going after 25 seconds`);
    assert.ok(far > 5, `seed ${seed}: only got ${far.toFixed(1)} tiles`);
    s.put(0, t.x - 2.2 < 1 ? t.x + 2.2 : t.x - 2.2, t.y);
    const dir = s.f(0).body.x < t.x ? 1 : -1;
    s.run(1.2, { 0: { x: dir, y: 0, dash: false } });
    assert.ok(Math.hypot(s.f(0).body.x - t.x, s.f(0).body.y - t.y) > thingSpec('statue').radius + 0.2, 'nobody walks through a duck');
  }
});

test('anybody it rolls over knows about it, and a bat makes it your problem', () => {
  const s = street([0, 1]);
  s.w.mascot.fall();
  s.put(0, 2, 2.6);
  s.put(1, 2, 12);
  s.run(25, {}, () => s.w.mascot.thing!.fixed);
  const t = s.w.mascot.thing!;
  // Somewhere open, with one owl behind it and one in front.
  Object.assign(t, { x: 9, y: 7, z: 0 });
  s.w.rebuildSolids();
  s.put(0, 7.1, 7);
  s.put(1, 12, 7);
  s.f(0).hand = { id: 'bat', charges: 7, mut: 'none' };
  s.f(1).hp = 100;
  s.run(2.5, { 0: { ...still, aim: 0, buttons: BUTTON.attack } });
  const hit = s.events.findLast((e) => e.k === 'hit' && e.p === 1);
  assert.ok(hit && hit.k === 'hit' && hit.by === 0, 'the batter gets the credit');
  assert.ok(s.f(1).hp < 80 || s.f(1).dead > 0);
});

test('a taxi that meets it comes off worse, and sends it somewhere new', () => {
  const s = street([0]);
  s.w.mascot.fall();
  s.put(0, 2, 12);
  s.run(25, {}, () => s.w.mascot.thing!.fixed);
  const t = s.w.mascot.thing!;
  Object.assign(t, { x: 14, y: ARENA.lanes[0], z: 0 });
  // It broke a bin on the way here, and a banana peel would get to the taxi first.
  for (const o of [...s.w.things.values()]) if (!o.fixed) s.w.remove(o);
  s.w.rebuildSolids();
  s.w.taxi = { lane: 0, dir: 1, left: 0.05, cause: -1 };
  s.run(2.2);
  assert.ok(t.x > 15, `pushed to ${t.x.toFixed(1)}`);
  s.run(2);
  assert.ok(s.events.some((e) => e.k === 'boom'), 'the taxi does not get over it');
});
