import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import type { ThingView } from '../../src/client/net/things.ts';
import { fuses, Grudges, HEAP, Heaps, labels, LEVELS, peril, Shelf } from '../../src/client/render3d/clarity.ts';
import { ARENA } from '../../src/shared/sim/arena.ts';
import { HEALTH } from '../../src/shared/sim/chaos/settings.ts';
import { blastOf } from '../../src/shared/sim/chaos/things.ts';
import { GRAB_RADIUS } from '../../src/shared/sim/lastSlice.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { LootRow } from '../../src/shared/sim/round.ts';

const owl = (slot: number, x: number, y: number, more: Partial<OwlView> = {}): OwlView => ({
  slot, x, y, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: HEALTH, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, ...more,
});
const thing = (more: Partial<ThingView>): ThingView => ({ id: 200, kind: 'duck', x: 6, y: 6, z: 0, a: 0, fixed: false, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0, ...more });
const world = (things: ThingView[], more: Partial<WorldView> = {}): WorldView => ({ owls: [], loot: [], taxi: null, things, zones: [], gravity: 1, ...more });
const me = { slot: 0, x: 6, y: 6, z: 0 };

describe('what may cover what', () => {
  test('heaps are only a drawing: every coin is in exactly one, and the money always adds up', () => {
    const rng = makeRng(9);
    for (let round = 0; round < 60; round++) {
      const heaps = new Heaps();
      let loot: LootRow[] = Array.from({ length: Math.floor(rng() * 44) }, (_, i) => [i + 1, Math.round(300 + rng() * 420), Math.round(300 + rng() * 420), rng() < 0.25 ? 3 : 1 + Math.floor(rng() * 5)]);
      for (let step = 0; step < 40; step++) {
        // Somebody picks one up, somebody else drops one.
        if (rng() < 0.3) loot = loot.filter((_, i) => i !== Math.floor(rng() * loot.length));
        if (rng() < 0.3) loot = [...loot, [1000 + step, Math.round(300 + rng() * 420), Math.round(300 + rng() * 420), 1]];
        const out = heaps.gather(loot, 1 / 60);
        assert.deepEqual(out.flatMap((h) => h.ids).toSorted((a, b) => a - b), loot.map((l) => l[0]).toSorted((a, b) => a - b));
        assert.equal(out.reduce((n, h) => n + h.v, 0), loot.reduce((n, l) => n + l[3], 0));
        for (const h of out) assert.equal(h.v, h.ids.reduce((n, id) => n + loot.find((l) => l[0] === id)![3], 0));
      }
      assert.ok(heaps.gather(loot, 1 / 60).length <= loot.length);
    }
  });
  test('a dropped fortune slides into one heap, near enough to where it really is to pick up', () => {
    const heaps = new Heaps();
    const loot: LootRow[] = [[1, 500, 500, 1], [2, 540, 510, 3], [3, 470, 540, 1], [4, 520, 455, 1], [9, 900, 500, 1]];
    let out = heaps.gather(loot, 1 / 60);
    assert.ok(out.length > 2, 'they do not all jump at once');
    for (let i = 0; i < 60; i++) out = heaps.gather(loot, 1 / 60);
    assert.deepEqual(out.map((h) => h.v).toSorted((a, b) => b - a), [6, 1]);
    const pile = out.find((h) => h.v === 6)!;
    for (const [id, x, y] of loot) if (pile.ids.includes(id)) assert.ok(Math.hypot(pile.x - x / 100, pile.y - y / 100) < GRAB_RADIUS);
    assert.ok(HEAP <= GRAB_RADIUS);
    assert.equal(heaps.gather(loot, 1 / 60, false).length, 5, 'and it can be turned off');
  });
  test('danger is only announced to somebody standing in it, soonest first', () => {
    assert.equal(peril(world([thing({ x: 7, fuse: 1.4 })]), me, 1)?.what, 'blast');
    assert.equal(peril(world([thing({ x: 6 + blastOf('duck', false) + 0.5, fuse: 1.4 })]), me, 1), null, 'far enough away is far enough');
    assert.equal(peril(world([thing({ x: 6 + blastOf('duck', false) + 0.5, fuse: 1.4 })]), me, 1.6)?.what, 'blast', 'house rules stretch it');
    assert.equal(peril(world([thing({ x: 7 })]), me, 1), null, 'an unlit duck is a duck');
    const lane = ARENA.lanes[0]!;
    assert.equal(peril(world([], { taxi: [1, 0, 1, 0] }), { ...me, y: lane }, 1)?.what, 'road');
    assert.equal(peril(world([], { taxi: [1, 0, 1, 0] }), { ...me, y: lane - 2.5 }, 1), null, 'on the pavement');
    assert.equal(peril(world([thing({ kind: 'taxi', x: -3, y: 6.2, vx: 13 })]), me, 1)?.what, 'road');
    assert.equal(peril(world([thing({ kind: 'taxi', x: 8, y: 6.2, vx: 13 })]), me, 1), null, 'it has gone past');
    assert.equal(peril(world([thing({ kind: 'fridge', x: 6.3, z: 4 })]), me, 1)?.what, 'drop');
    const both = peril(world([thing({ id: 1, x: 7, fuse: 1.4 }), thing({ id: 2, kind: 'taxi', x: 0, y: 6, vx: 13 })]), me, 1)!;
    assert.ok(both.what === 'road' && both.eta < 0.6);
    assert.equal(peril(world([thing({ x: 6, fuse: 0.1 })]), null, 1), null, 'nobody is a spectator');
  });
  test('blast rings are the size of the blast, nearest first, and never many', () => {
    const list = fuses(Array.from({ length: 20 }, (_, i) => thing({ id: i, x: 6 + i * 0.2, fuse: 1 })), me, 1.3);
    assert.equal(list.length, 6);
    assert.equal(list[0]!.id, 0);
    assert.ok(Math.abs(list[0]!.r - blastOf('duck', false) * 1.3) < 1e-9);
    assert.equal(fuses([thing({ x: 60, fuse: 1 })], me, 1).length, 0);
  });
  test('names go to the people you are dealing with first, and health only to them', () => {
    const g = new Grudges();
    const owls = [owl(0, 6, 6), owl(1, 6.5, 6, { hp: HEALTH * 0.6 }), owl(2, 12, 6, { hp: HEALTH * 0.6 }), owl(3, 7, 7, { hp: HEALTH * 0.2 }), owl(4, 11, 11, { score: 9 }), owl(5, 7, 6, { dead: 2 })];
    let l = labels(owls, 0, g);
    assert.ok(!l.some((q) => q.slot === 0 || q.slot === 5), 'not you, and not the dead');
    assert.equal(l[0]!.slot, 3, 'nearly finished, and in reach');
    assert.deepEqual(l.filter((q) => q.health).map((q) => q.slot), [3]);
    g.hit(2);
    l = labels(owls, 0, g);
    assert.deepEqual(l.filter((q) => q.health).map((q) => q.slot).toSorted(), [2, 3], 'you just hit them from across the road');
    g.step(10);
    assert.deepEqual(labels(owls, 0, g).filter((q) => q.health).map((q) => q.slot), [3], 'and then it blew over');
    assert.equal(labels(owls, -1, g).filter((q) => q.health).length, 3, 'a TV shows everybody');
  });
  test('two labels never share a space, and none is written across you', () => {
    const s = new Shelf();
    s.keep({ x: 100, y: 100, w: 50, h: 80 });
    assert.equal(s.take({ x: 120, y: 120, w: 40, h: 12 }), false);
    assert.equal(s.take({ x: 160, y: 120, w: 40, h: 12 }), true);
    assert.equal(s.take({ x: 190, y: 125, w: 40, h: 12 }), false);
    assert.equal(s.take({ x: 201, y: 125, w: 40, h: 12 }), true);
  });
  test('each effects level shows no more than the one above it, and everything is what it always was', () => {
    const [all, clear, few] = [LEVELS.full, LEVELS.clear, LEVELS.fewest];
    assert.deepEqual([all.linger, all.bits, all.glare, all.words, ...all.chain], [1, 1, 1, 1, 1, 1, 1, 1]);
    for (const k of ['linger', 'bits', 'glare', 'fringe', 'words'] as const) assert.ok(all[k] >= clear[k] && clear[k] >= few[k], k);
    for (let i = 0; i < 4; i++) assert.ok(all.chain[i]! >= clear.chain[i]! && clear.chain[i]! >= few.chain[i]!);
    assert.equal(clear.chain[0], 1, 'the first explosion is never cut down');
  });
});
