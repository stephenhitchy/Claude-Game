import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { CROWN, FOREST_GIGS, ROAD } from '../../src/shared/sim/chaos/forest.ts';
import { MANOR_GIGS, TOP, UP } from '../../src/shared/sim/chaos/manor.ts';
import { packAir, unpackAir, makeBody } from '../../src/shared/sim/movement.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import { Street } from '../helpers/street.ts';

const gigs = (s: Street, id: string, step?: number) => s.of('gig').filter((e) => e.id === id && (step === undefined || e.s === step));
const house = (n = 2) => {
  const s = new Street({ map: 'manor', slots: Array.from({ length: n }, (_, i) => i), real: true });
  for (let i = 0; i < n; i++) s.put(i, 32 - i, 1.3, 100, UP);
  return s;
};
const wall = (s: Street, id: number) => !s.w.things.get(id)!.broken;
const piece = (s: Street, f: (p: { look?: string; gives?: { on: string; name?: string } }) => boolean) => s.w.map.layout.findIndex((p) => f(p as never));

describe('what a building does', () => {
  test('a door opens for somebody, lets them through, and shuts behind them', () => {
    const s = house();
    const id = s.w.map.layout.findIndex((p) => p.look === 'door' && Math.abs(p.x - 24) < 0.01 && p.y < 7);
    s.put(0, 21.4, 5.35);
    s.run(0.3);
    assert.ok(wall(s, id), 'shut when nobody is there');
    s.run(1, () => ({ 0: { x: 1, y: 0 } }));
    assert.ok(s.owl(0).body.x > 24.8, `through it, at ${s.owl(0).body.x.toFixed(1)}`);
    s.put(0, 30, 7);
    s.run(1.5);
    assert.ok(wall(s, id));
  });
  test('at a dash, it opens into whoever is behind it', () => {
    const s = house();
    s.put(0, 21, 5.35); s.put(1, 25.28, 5.35);
    s.run(0.6, (i) => ({ 0: { x: 1, y: 0, dash: i > 6, aim: 0 } }));
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0), 'and it was not the door who did it');
  });
  test('the lever in the library opens the bookcase, for a while', () => {
    const s = house();
    const id = piece(s, (p) => p.gives?.name === 'study');
    s.put(0, 7.5, 4.1);
    s.click(0, 0, 'attack', 0.5);
    assert.ok(!wall(s, id));
    assert.equal(gigs(s, 'lever').length, 1);
    s.run(8);
    assert.ok(wall(s, id));
  });
  test('one bookcase takes the rest with it, and whoever is reading', () => {
    const s = house();
    s.put(0, 0.9, 8.3); s.put(1, 7.4, 8.3);
    for (let i = 0; i < 3; i++) s.click(0, 0, 'attack', 0.55);
    s.run(1.5);
    assert.equal(gigs(s, 'topple').length, 4, 'all four');
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0 && h.m === 'crush'), 'and it was the one who started it');
    s.run(12);
    assert.equal(s.w.map.layout.filter((p, i) => p.gives?.topples && wall(s, i)).length, 4, 'the library tidies itself');
  });
  test('into a picture, out of another, and not straight back', () => {
    const s = house();
    const p = MANOR_GIGS.passages![0]!;
    s.put(0, p.at[0], p.at[1]);
    s.run(0.2);
    assert.ok(Math.hypot(s.owl(0).body.x - p.to[0], s.owl(0).body.y - p.to[1]) < 1.6);
    assert.deepEqual(gigs(s, 'passage').map((e) => e.s), [0, 1]);
    s.put(0, MANOR_GIGS.passages![3]!.at[0], 1.2);
    let top = 0;
    for (let i = 0; i < 40; i++) { s.run(1 / TICK_HZ); top = Math.max(top, s.owl(0).body.z); }
    assert.ok(top > TOP + 1, `up the chimney, to ${top.toFixed(1)}`);
  });
  test('a trapdoor waits for the lever, and rotten boards do not wait for anything', () => {
    const s = house(3);
    s.put(0, 22.8, 1.75, 100, UP); s.put(1, 16.4, 18, 100, 0.06);
    s.run(0.6);
    assert.ok(s.owl(1).body.z > 0, 'it is a perfectly good floor');
    s.click(0, -Math.PI / 2, 'attack', 1.4);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.m === 'edge' && h.by === 0));
    s.put(2, 5.6, 25, 100, 0.06);
    s.run(1.3);
    assert.ok(s.of('hit').some((h) => h.p === 2 && h.m === 'edge'));
    s.run(9);
    assert.ok(s.w.map.layout.every((p, i) => p.look !== 'rotten' || wall(s, i)), 'and they are put back');
  });
  test('the armor gives you half a second', () => {
    const s = house();
    s.put(0, 14.7, 16); s.put(1, 14.7, 17.6);
    s.run(0.35);
    assert.equal(gigs(s, 'armor', 0).length, 1);
    assert.equal(s.of('hit').length, 0);
    s.run(0.4);
    assert.ok(s.of('hit').some((h) => h.p === 0 && h.d > 25) && !s.of('hit').some((h) => h.p === 1));
  });
  test('the wire goes from the tower to the greenhouse, and only that way', () => {
    const s = house();
    s.put(0, 4.4, 3.4, 100, TOP);
    let far = 0;
    s.run(5, (i) => ({ 0: i < 12 ? { x: 0.5, y: 0.85, buttons: i > 2 ? BUTTON.jump : 0 } : {} }));
    far = s.owl(0).body.x;
    assert.ok(far > 24 && s.owl(0).body.y > 19, `${far.toFixed(1)}, ${s.owl(0).body.y.toFixed(1)}`);
    assert.equal(s.of('hit').filter((h) => h.p === 0).length, 0);
  });
  test('holding on survives being sent', () => {
    const b = { ...makeBody(1, 2), ride: 29, rode: 117, rest: 13, coyote: 5, buffer: 3, glide: 41, hop: true, held: true, wings: false };
    const c = makeBody(0, 0);
    unpackAir(c, packAir(b));
    for (const k of ['ride', 'rode', 'rest', 'coyote', 'buffer', 'glide', 'hop', 'held', 'wings'] as const) assert.equal(c[k], b[k], k);
  });
  test('the stairs have moods', () => {
    const s = house();
    s.put(0, 16.5, 4.2, 100, 1.8);
    s.run(1.4);
    assert.ok(s.owl(0).body.y > 7.4, 'down they go');
    s.run(3);
    s.put(0, 16.5, 4.2, 100, 1.8);
    s.run(1.4);
    assert.ok(Math.abs(s.owl(0).body.y - 4.2) < 0.2, 'and then they are stairs again');
  });
  test('at midnight the lights go, and everybody hears it', () => {
    const s = house();
    s.run(14);
    assert.equal(gigs(s, 'midnight').length, 1);
    assert.ok(s.w.machines.works.dark);
  });
  test('somebody at the keyboard, and everybody dances', () => {
    const s = house();
    s.put(0, 22.5, 8.6); s.put(1, 18, 11);
    s.click(0, 0, 'attack', 1);
    assert.equal(gigs(s, 'recital').length, 1);
    assert.ok(s.w.zones.some((z) => z.kind === 'party'));
  });
});

describe('Fool\'s Gold, further in', () => {
  const mine = (n = 2) => {
    const s = new Street({ map: 'mine', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 34 + i, 3, 100, 2.4);
    return s;
  };
  test('the plunger opens the grotto, loudly, and it is whoever pushed it', () => {
    const s = mine();
    const wallAt = s.w.map.layout.findIndex((p) => p.look === 'crack' && p.x < 27);
    s.put(0, 20.4, 24.2); s.put(1, 25, 16.4);
    s.click(0, -Math.PI / 2, 'attack', 0.8);
    assert.ok(s.w.things.get(wallAt)!.broken);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0));
    assert.ok(gigs(s, 'cavein').length > 0, 'and the ceiling heard');
  });
  test('gas goes to the light, and then there is a great deal of light', () => {
    const s = mine();
    s.w.addZone('gas', 29.4, 17.4, 1.6, 15, -1);
    s.put(0, 28.6, 17.6);
    let near = 9;
    for (let i = 0; i < 14 * TICK_HZ && !gigs(s, 'gas', 1).length; i++) {
      s.run(1 / TICK_HZ);
      const g = s.w.zones.find((z) => z.kind === 'gas');
      if (g) near = Math.min(near, Math.hypot(g.x - 27.4, g.y - 19));
    }
    assert.ok(near < 1.2, `to within ${near.toFixed(1)} of the lamp`);
    assert.ok(gigs(s, 'gas', 1).length === 1 && s.of('hit').some((h) => h.p === 0 && h.m === 'blast'));
  });
  test('a frying pan will do it as well', () => {
    const s = mine();
    s.w.addZone('gas', 11, 13, 1.6, 15, -1);
    s.put(0, 11, 13.4); s.give(0, 'pan');
    s.click(0, 0, 'attack', 0.5);
    assert.equal(gigs(s, 'gas', 1).length, 1);
  });
  test('down the chute, out of the wall, and somewhere near the hole', () => {
    const s = mine();
    s.put(0, 12, 1.5, 100, 4.8);
    s.run(0.15);
    assert.ok(s.owl(0).body.z < 2 && s.owl(0).body.y > 5 && s.owl(0).body.vy > 5);
  });
  test('the tunnel has room for a cart, and one passenger', () => {
    const s = mine();
    const deck = s.w.map.layout.find((p) => p.look === 'boards' && p.x === 7.5)!;
    const cart = s.w.map.layout.find((p) => p.look === 'cart')!;
    assert.ok((deck.z ?? 0) - ((cart.z ?? 0) + cart.size!.h) > 1.1);
  });
});

describe('The Understory, further in', () => {
  const wood = (n = 2) => {
    const s = new Street({ map: 'forest', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 1.6 + i * 0.8, 7.6, 100);
    return s;
  };
  const wire = (s: Street, n: number) => s.put(0, FOREST_GIGS.rides![n]!.a[0], FOREST_GIGS.rides![n]!.a[1], 100, FOREST_GIGS.rides![n]!.a[2]);
  test('touch the treasure, and the boulder goes all the way round and out of the front door', () => {
    const s = wood();
    s.put(1, 22.2, 7); s.put(0, 26.8, 5.3);
    s.run(6);
    assert.ok(gigs(s, 'plate').length >= 1);
    assert.ok(gigs(s, 'boulder').length >= 1);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0), 'it finds whoever is in the corridor, and it was the one who touched it');
  });
  test('two bad colds, one doormat', () => {
    const s = wood();
    let [far, i] = [0, 0];
    s.put(0, 26.75, 13.4);
    for (; i < 10 * TICK_HZ; i++) { s.run(1 / TICK_HZ); far = Math.max(far, s.owl(0).body.y); if (far > 17) break; }
    assert.ok(far > 17, `off the path and over the river, to ${far.toFixed(1)}`);
  });
  test('the vine goes over the river, and you can let go of it', () => {
    const s = wood();
    s.put(0, 6.6, 8.6);
    s.run(2.6, (i) => ({ 0: { x: 0, y: 1, buttons: i < 3 ? BUTTON.jump : 0 } }));
    assert.ok(s.owl(0).body.y > 14 && s.owl(0).body.z >= 0, `over, at ${s.owl(0).body.y.toFixed(1)}`);
    assert.ok(!s.kill(0));
  });
  test('the long way down from the top of the tree', () => {
    const s = wood();
    wire(s, 3);
    s.owl(0).body.vz = 1;
    s.run(4, (i) => ({ 0: { buttons: i === 0 ? BUTTON.jump : 0 } }));
    assert.ok(s.owl(0).body.y > 18, `to the camp, at ${s.owl(0).body.y.toFixed(1)}`);
  });
  test('somebody lives in the hollow tree, and it goes all the way up', () => {
    const s = wood();
    const p = FOREST_GIGS.passages![0]!;
    s.put(0, p.at[0], p.at[1]);
    s.run(0.25);
    assert.ok(s.owl(0).body.z > ROAD + 1 && s.owl(0).body.y < 4, `${CROWN} up`);
  });
  test('the leaf carries people over, and so does the old bridge, if they keep moving', () => {
    const s = wood();
    s.put(0, 24.05, 15.6);
    s.run(1.4, () => ({ 0: { x: 0, y: 1 } }));
    assert.ok(s.owl(0).body.y > 21 && !s.kill(0));
    s.put(1, 24.05, 18.8, 100, 0.06);
    s.run(1.6);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.m === 'edge'), 'and does not if they stop to look');
  });
});
