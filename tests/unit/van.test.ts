import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ThingStore } from '../../src/client/net/things.ts';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { ARENA, isFree } from '../../src/shared/sim/arena.ts';
import { MAPS, type MapId } from '../../src/shared/sim/chaos/maps.ts';
import { CHAOS, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { DRIBBLE, JACKPOT, VAN, VAN_PHASE } from '../../src/shared/sim/chaos/van.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { RoundEvent, RoundSnapshot } from '../../src/shared/sim/round.ts';

const still: Input = { x: 0, y: 0, dash: false };
const P = VAN_PHASE;
function street(slots: number[], map: MapId = 'corner', seconds = 90, turns = false) {
  const m = new Mayhem({ seconds, slots, seed: 5, map, chaos: CHAOS.competitive.settings, rules: { ...MAYHEM_RULES, spawnShield: 0 }, humor: 'clean' });
  const w = m.world;
  // Only the vans a test asks for, unless it says otherwise.
  if (!turns) Object.assign(m, { prizeIn: Infinity });
  w.taxiIn = Infinity;
  w.machines.claw = null;
  const events: RoundEvent[] = [];
  let paid = 0;
  const spill = w.spill.bind(w);
  w.spill = (x, y, n, by) => {
    paid += n;
    spill(x, y, n, by);
  };
  const run = (secs: number, inputs: Record<number, Input> = {}, until?: (snap: RoundSnapshot) => boolean) => {
    let snap: RoundSnapshot = { p: [] };
    for (let i = 0; i < secs * TICK_HZ && !until?.(snap); i++) {
      m.tick(new Map(slots.map((s) => [s, inputs[s] ?? still])));
      snap = m.snapshot(false);
      events.push(...(snap.e ?? []));
    }
  };
  const put = (slot: number, x: number, y: number) => Object.assign(w.fighters.get(slot)!.body, { x, y, vx: 0, vy: 0, z: 0, stun: 0 });
  return { m, w, events, run, put, f: (slot: number) => w.fighters.get(slot)!, paid: () => paid, phases: () => events.flatMap((e) => (e.k === 'van' ? [e.s] : [])) };
}
/** Out of everybody's way. */
const CORNER = [16.5, 12.2] as const;

test('it comes, it breaks down, you cannot walk through it, and it pays by the hit', () => {
  const s = street([0]);
  s.put(0, ...CORNER);
  s.w.van.call(0, 9);
  s.run(6, {}, () => s.w.van.phase === P.stopped);
  const v = s.w.van.thing!;
  assert.ok(Math.abs(v.x - 9) < 0.1 && v.y === ARENA.lanes[0], `stopped at ${v.x}, ${v.y}`);
  s.put(0, 9, 9);
  s.run(1, { 0: { x: 0, y: -1, dash: false } });
  const { body } = s.f(0);
  assert.ok(body.y > v.y + VAN.d / 2 + 0.3, `walked up to ${body.y.toFixed(2)}`);
  assert.equal(s.paid(), 0, 'leaning on it is free');
  s.run(12, { 0: { ...still, aim: -Math.PI / 2, buttons: BUTTON.attack } }, () => s.w.van.phase === P.cracked);
  // Bare wings and nobody helping: nearly all of it, and then it drives off. Bring a friend, or a pan.
  assert.ok(s.paid() >= DRIBBLE - 3 && s.paid() < DRIBBLE, `${s.paid()} coins`);
  assert.equal(s.w.van.phase, P.stopped);
  s.f(0).hand = { id: 'pan', charges: 8, mut: 'none' };
  s.run(3, { 0: { ...still, aim: -Math.PI / 2, buttons: BUTTON.attack } }, () => s.w.van.phase === P.cracked);
  assert.equal(s.w.van.phase, P.cracked);
  assert.equal(s.paid(), DRIBBLE + JACKPOT);
  assert.ok(v.broken);
  s.run(9);
  assert.equal(s.w.van.thing, null, 'and it leaves, doors flapping');
  assert.deepEqual(s.phases(), [P.coming, P.stopped, P.cracked, P.leaving]);
});

test('ignored, it gets away with everything', () => {
  const s = street([0]);
  s.put(0, ...CORNER);
  s.w.van.call(1, 9);
  s.run(30);
  assert.equal(s.w.van.thing, null);
  assert.equal(s.paid(), 0);
  assert.deepEqual(s.phases(), [P.coming, P.stopped, P.leaving]);
  assert.ok(s.events.some((e) => e.k === 'say' && /van/i.test(e.line)));
});

test('nobody ends up inside it, and standing in front of it is a decision', () => {
  const s = street([0, 1]);
  s.put(0, 9, ARENA.lanes[0]);
  s.put(1, 5, ARENA.lanes[0] + 0.2);
  s.w.van.call(0, 9);
  s.run(6, {}, () => s.w.van.phase === P.stopped);
  const v = s.w.van.thing!;
  s.run(0.5);
  for (const slot of [0, 1]) {
    const { x, y } = s.f(slot).body;
    assert.ok(s.f(slot).dead > 0 || Math.abs(x - v.x) > VAN.w / 2 || Math.abs(y - v.y) > VAN.d / 2, `${slot} is inside at ${x}, ${y}`);
  }
  assert.ok(s.events.some((e) => e.k === 'hit' && e.p === 1), 'it did not stop for anybody');
});

test('every coin lands where somebody can reach it', () => {
  for (const [slot, x, y, aim] of [[0, 9, 4.9, Math.PI / 2], [0, 7, 6.1, 0], [0, 11, 6.1, Math.PI]] as const) {
    const s = street([slot]);
    s.put(slot, ...CORNER);
    s.w.van.call(0, 9);
    s.run(6, {}, () => s.w.van.phase === P.stopped);
    const spots: Array<[number, number]> = [];
    s.run(14, { [slot]: { ...still, aim, buttons: BUTTON.attack } }, () => {
      s.put(slot, x, y);
      for (const l of s.m.snapshot(true).l ?? []) spots.push([l[1] / 100, l[2] / 100]);
      return s.w.van.phase === P.cracked;
    });
    assert.ok(s.paid() > 0, `hitting it from ${x}, ${y}`);
    for (const [lx, ly] of spots) assert.ok(Math.abs(lx - 9) > VAN.w / 2 || Math.abs(ly - 6.1) > VAN.d / 2, `a coin under the van at ${lx}, ${ly}`);
  }
});

test('a taxi in the same lane does not see it; one in the other lane has no problem', () => {
  const s = street([0]);
  s.put(0, ...CORNER);
  s.w.van.call(0, 9);
  s.run(6, {}, () => s.w.van.phase === P.stopped);
  s.w.taxi = { lane: 1, dir: -1, left: 0.1, cause: -1 };
  s.run(3);
  assert.equal(s.paid(), 0);
  s.w.taxi = { lane: 0, dir: 1, left: 0.1, cause: -1 };
  s.run(3.5);
  assert.ok(s.paid() >= 3, `${s.paid()} coins`);
  assert.ok(s.events.some((e) => e.k === 'boom'), 'the taxi takes it badly');
});

test('it takes its turn: a ring, then the van, then a ring, and never both at once', () => {
  const s = street([0, 1], 'strip', 120, true);
  let both = 0;
  s.run(119, {}, ({ w }) => {
    s.put(0, 2, 2.4);
    s.put(1, 2, 12);
    // Win whatever ring there is, so the turns go round.
    if (w) s.put(0, w[1] / 100, w[2] / 100);
    if (w && s.w.van.thing && s.w.van.phase !== P.leaving) both++;
    return false;
  });
  const order = s.events.flatMap((e) => (e.k === 'prize' ? ['ring'] : e.k === 'van' && e.s === P.coming ? ['van'] : []));
  assert.ok(order.length >= 3, order.join());
  // The feather at the end is on its own clock.
  for (let i = 1; i < order.length - 1; i++) assert.notEqual(order[i], order[i - 1], order.join());
  assert.ok(both < 30, 'the last ring of the night may overlap; no other does');
});

test('browsers know it is solid while it is parked, and gone when it is gone', () => {
  const s = street([0], 'strip');
  s.put(0, ...CORNER);
  const store = new ThingStore();
  store.reset(MAPS.strip);
  let n = 0;
  const watch = (secs: number, until: () => boolean) => s.run(secs, {}, (snap) => {
    store.apply(snap.o ?? [], snap.gone ?? [], (n += 1000 / TICK_HZ), false);
    return until();
  });
  const open = () => isFree(12, ARENA.lanes[0], 0.4, store.solids, MAPS.strip);
  s.w.van.call(0, 12);
  assert.ok(open());
  watch(8, () => s.w.van.phase === P.stopped);
  watch(0.3, () => false);
  assert.ok(!open(), 'parked');
  assert.equal(store.view(n).find((t) => t.kind === 'van')!.fixed, true);
  watch(30, () => s.w.van.thing === null);
  watch(0.3, () => false);
  assert.ok(open(), 'gone');
});
