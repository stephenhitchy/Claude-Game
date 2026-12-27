import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { DOORSTEP } from '../../src/shared/sim/homes.ts';
import { ARENA, isFree } from '../../src/shared/sim/arena.ts';
import { footprint, LAYOUT } from '../../src/shared/sim/chaos/things.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';

const still: Input = { x: 0, y: 0, dash: false };
const run = (h: Hangout, seconds: number, inputs: Record<number, Input> = {}) => {
  for (let i = 0; i < seconds * TICK_HZ; i++) h.tick(new Map(Object.entries(inputs).map(([k, v]) => [Number(k), v])));
};

test('eight owls wait outside with room to swing a wing and nobody inside the furniture', () => {
  assert.equal(DOORSTEP.length, 8);
  const solids = LAYOUT.map((p) => footprint(p));
  for (const [i, [x, y]] of DOORSTEP.entries()) {
    assert.ok(x > 0.6 && x < ARENA.w && y > 0.6 && y < ARENA.d);
    assert.ok(isFree(x, y, 0.42, solids), `spot ${i} is clear`);
    for (const [j, [a, b]] of DOORSTEP.entries()) if (j > i) assert.ok(Math.hypot(x - a, y - b) > 1.1, `spots ${i} and ${j} are apart`);
  }
});

test('waiting has no loot, no score, no ring and no end', () => {
  const h = new Hangout({ slots: [0, 1], seed: 4 });
  run(h, 90, { 0: still, 1: still });
  const s = h.snapshot(true);
  assert.equal(h.over, false);
  assert.deepEqual(s.l, []);
  assert.equal(s.w, undefined);
  assert.ok(h.scores().every((r) => r.score === 0));
});

test('a slap in the lobby moves people and never adds up', () => {
  const h = new Hangout({ slots: [0, 1], seed: 4 });
  // Being slapped in front of a taxi is a different test.
  h.world.taxiIn = Infinity;
  // So is finding a bat and using that instead.
  h.world.supply.idle = true;
  const [a, b] = [h.world.fighters.get(0)!, h.world.fighters.get(1)!];
  run(h, 2, { 0: still, 1: still });
  // Toward the shops. The other way there is a hydrant, and the end of the street.
  Object.assign(b.body, { x: 8, y: 6 });
  const facing = -Math.PI / 2;
  const from = { ...b.body };
  let hits = 0;
  for (let i = 0; i < 40 * TICK_HZ; i++) {
    a.body.x = b.body.x - Math.cos(facing) * 0.8;
    a.body.y = b.body.y - Math.sin(facing) * 0.8;
    h.tick(new Map([[0, { ...still, aim: facing, buttons: BUTTON.attack }], [1, still]]));
    hits += h.snapshot(false).e?.filter((e) => e.k === 'hit' && e.p === 1).length ?? 0;
  }
  assert.ok(hits > 10, `${hits} slaps landed`);
  assert.ok(Math.hypot(b.body.x - from.x, b.body.y - from.y) > 0.5, 'and were felt');
  assert.equal(b.stats.deaths, 0);
  assert.equal(b.hp, h.world.rules.health);
});

test('what gets broken in the lobby is put back, but not on top of anybody', () => {
  const h = new Hangout({ slots: [0], seed: 9 });
  const { world } = h;
  // Nothing to blow anybody off their spot. That is another evening.
  world.supply.idle = true;
  world.taxiIn = Infinity;
  const me = world.fighters.get(0)!;
  const id = LAYOUT.findIndex((p) => p.kind === 'bench');
  const home = LAYOUT[id]!;
  Object.assign(world.things.get(id)!, { broken: true });
  world.remove(world.things.get(LAYOUT.findIndex((p) => p.kind === 'cone'))!);
  Object.assign(me.body, { x: home.x, y: home.y + 1 });
  run(h, 30, { 0: still });
  assert.equal(world.things.get(id)!.broken, true, 'somebody is standing there');
  Object.assign(me.body, { x: 3, y: 3 });
  run(h, 30, { 0: still });
  const s = h.snapshot(true);
  assert.equal(world.things.get(id)!.broken, false);
  assert.equal(s.gone, undefined, 'nothing is missing');
});

test('an untouched lobby goes to sleep and wakes when somebody joins', () => {
  const h = new Hangout({ slots: [0], seed: 2 });
  run(h, 119, { 0: still });
  assert.equal(h.napping, false);
  run(h, 20, { 0: still });
  assert.equal(h.napping || h.world.taxi !== null, true);
  h.addPlayer(1);
  assert.equal(h.napping, false);
  run(h, 1, { 0: { x: 1, y: 0, dash: false } });
  assert.equal(h.napping, false);
});

test('the yard mends itself: legs first, then the boards, then what was on them', () => {
  const h = new Hangout({ slots: [0], seed: 4, map: 'yard' });
  const w = h.world;
  const [deck, cone] = [[...w.things.values()].find((t) => t.kind === 'scaffold')!, [...w.things.values()].find((t) => t.kind === 'cone' && t.z > 2 && t.x > 11)!];
  for (const t of [...w.things.values()].filter((q) => q.kind === 'post')) w.punish(t, 99, -1);
  const run = (s: number) => {
    for (let i = 0; i < s * 30; i++) h.tick(new Map());
  };
  run(2);
  assert.ok(w.things.get(deck.id)!.broken && w.things.get(cone.id)!.z < 1, 'down it came');
  let floating = 0;
  for (let i = 0; i < 90 * 30; i++) {
    h.tick(new Map());
    const up = !w.things.get(deck.id)!.broken;
    if (up && [...w.things.values()].some((t) => t.kind === 'post' && t.broken)) floating++;
  }
  assert.equal(floating, 0);
  assert.ok(!w.things.get(deck.id)!.broken, 'and up it went');
  assert.ok(Math.abs(w.things.get(cone.id)!.z - 2.4) < 0.1, 'with its cone');
});
