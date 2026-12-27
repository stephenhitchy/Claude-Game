import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { CROWN, FOREST_GIGS, ROAD } from '../../src/shared/sim/chaos/forest.ts';
import { MANOR_GIGS, MANOR_SPAWNS, TOP, UP } from '../../src/shared/sim/chaos/manor.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { BAR, PAD, PENTHOUSE_GIGS, TUB } from '../../src/shared/sim/chaos/penthouse.ts';
import { spun } from '../../src/shared/sim/chaos/works.ts';
import { CANAL_GIGS, LOCK, PIER } from '../../src/shared/sim/chaos/canal.ts';
import { HOME, LOOS, MIXER, SITE_GIGS, TRENCH } from '../../src/shared/sim/chaos/site.ts';
import { RECORD, SUBWAY } from '../../src/shared/sim/chaos/district.ts';
import { AIRPORT_GIGS, CABIN, ENGINE } from '../../src/shared/sim/chaos/airport.ts';
import { DESERT_GIGS, RAIL, TOMB } from '../../src/shared/sim/chaos/desert.ts';
import { BUMPS, CASINO_GIGS, LANE, PIN, WHEEL } from '../../src/shared/sim/chaos/casino.ts';
import { DOGHOUSE, PRESSED, SHREDDER, TOWER, YARD_GIGS, YARD_SPAWNS } from '../../src/shared/sim/chaos/yard.ts';
import { DOG, PRESS, pressAt } from '../../src/shared/sim/chaos/scrap.ts';
import { weapon, weaponFromCode } from '../../src/shared/sim/chaos/weapons.ts';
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
    assert.ok(s.over(1) && s.run(3).kill(1)?.by === 0);
    s.put(2, 5.6, 25, 100, 0.06);
    s.run(1.3);
    assert.ok(s.over(2));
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
    s.put(0, 26.75, 13.4);
    s.run(10);
    assert.ok(s.owl(0).body.y > 16.4 && !s.over(0), `off the path and on to the very edge of the river, at ${s.owl(0).body.y.toFixed(1)}`);
    s.put(0, 26.75, 13.4);
    s.run(10, () => ({ 0: { x: 0, y: s.owl(0).body.y > 13.6 ? 1 : 0 } }));
    assert.ok(s.over(0), 'and in, for anybody who was already going that way');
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
    assert.ok(s.over(1), 'and does not if they stop to look');
  });
});

describe('The Penthouse, both halves of it', () => {
  const top = (n = 2) => {
    const s = new Street({ map: 'penthouse', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 2 + i, 2.6);
    return s;
  };
  test('the wave takes everybody in the pool over the side, and it was whoever pulled the lever', () => {
    const s = top();
    s.put(1, 13, 10.4, 100, 0.04); s.put(0, 14.2, 6.1, 100, 0.9);
    s.run(1);
    assert.ok(s.owl(1).body.x > 13.4 && s.owl(1).body.x < 14.4, 'most of the time it only drifts');
    s.click(0, Math.PI / 2, 'attack', 3.4);
    assert.ok(gigs(s, 'works', 1).length === 1);
    assert.ok(s.over(1), `over, from ${s.owl(1).body.x.toFixed(1)}`);
  });
  test('the rotor is slow, and then it is not', () => {
    const r = PENTHOUSE_GIGS.spinners![0]!;
    const v = Array.from({ length: 390 }, (_, i) => spun(r, i).v);
    assert.ok(Math.min(...v) < 1 && Math.max(...v) > 5);
    const s = top();
    s.put(1, PAD.x + 2, PAD.y, 100, PAD.top);
    s.run(4);
    assert.ok(gigs(s, 'spinner').length >= 1 && s.of('hit').some((h) => h.p === 1));
  });
  test('the dance floor takes you with it, and so does the bed', () => {
    const s = top();
    s.put(0, 29.6, 18, 100, 0.12);
    s.run(1);
    const a = Math.atan2(s.owl(0).body.y - 18, s.owl(0).body.x - 28.4);
    assert.ok(Math.abs(a - 1.5) < 0.2, `round by ${a.toFixed(2)}`);
  });
  test('one pane at a time, please', () => {
    const s = top();
    s.put(0, 18.8, 17.3);
    s.run(1.4, () => ({ 0: { x: 1, y: 0 } }));
    assert.ok(s.owl(0).body.x > 24 && !s.kill(0), 'at a run it is a bridge');
    s.put(1, 21.7, 17.3, 100, 0.1);
    s.run(1.6);
    assert.ok(s.over(1), 'standing on it to look down is a different matter');
  });
  test('you do not stop in the freezer when you want to', () => {
    const after = (x: number, y: number, z: number) => {
      const s = top();
      s.put(0, x, y, 100, z);
      s.run(z ? 0.9 : 0.4, () => ({ 0: { x: 1, y: 0 } }));
      s.run(0.25);
      return s.owl(0).body.vx;
    };
    assert.ok(after(30.6, 22.6, 0.05) > 1, 'still going');
    assert.ok(Math.abs(after(9.6, 18.4, 0)) < 0.1, 'as opposed to everywhere else');
  });
  test('the wardrobe goes to the laundry, and the laundry is over the pool', () => {
    const s = top();
    const p = PENTHOUSE_GIGS.passages![0]!;
    s.put(0, p.at[0], p.at[1]);
    s.run(1);
    assert.ok(s.owl(0).body.x < 14 && s.owl(0).body.y > 5);
  });
  test('the safe room opens from both sides', () => {
    const s = top();
    const id = piece(s, (q) => q.gives?.name === 'safe');
    for (const [x, y, a] of [[31.4, 15.7, -Math.PI / 2], [34.9, 15.5, Math.PI / 2]] as const) {
      s.put(0, x, y);
      s.click(0, a, 'attack', 0.5);
      assert.ok(!wall(s, id));
      s.run(8);
      assert.ok(wall(s, id));
    }
  });
  test('a wire from the bar to the pool, and a hot tub that gets ideas', () => {
    const s = top();
    s.put(0, 24.9, 12.4, 100, BAR);
    s.run(3.2, (i) => ({ 0: { x: i < 3 ? -0.3 : 0, y: 0, buttons: i < 3 ? BUTTON.jump : 0 } }));
    assert.ok(s.owl(0).body.x < 16 && !s.kill(0), `at ${s.owl(0).body.x.toFixed(1)}`);
    s.put(1, TUB.x, TUB.y + 0.4, 100, TUB.top + 0.03);
    let high = 0;
    for (let i = 0; i < 9 * TICK_HZ; i++) { s.run(1 / TICK_HZ); high = Math.max(high, s.owl(1).body.z); }
    assert.ok(high > 3.5, `${high.toFixed(1)} up`);
  });
});

describe('The Canal, and what is off to the sides of it', () => {
  const dock = (n = 2) => {
    const s = new Street({ map: 'canal', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 11 + i, 26, 100, 1.2);
    return s;
  };
  test('letting the water out takes the gate, the people on it, and everybody in the lock', () => {
    const s = dock(3);
    s.put(0, 17, 23.2, 100, 1.2); s.put(1, 15.6, 15.2, 100, 1.2); s.put(2, 16.2, 21, 100, 0.04);
    s.click(0, Math.PI / 2, 'attack', 2.4);
    assert.ok(s.owl(1).body.z < 0.5 || s.owl(1).body.y > 16, 'the one on the gate is in it');
    const [, y] = CANAL_GIGS.passages![0]!.to;
    assert.ok(gigs(s, 'passage', 1).some((e) => e.p === 2 && Math.abs(e.y / 100 - y) < 0.1), 'the one in the lock is out of the fountain');
    s.put(1, 11, 26, 100, 1.2);
    s.run(4);
    const gate = piece(s, (p) => p.look === 'lock');
    assert.ok(wall(s, gate) && s.owl(2).body.x < LOCK.x0);
  });
  test('one stack of crates takes the rest with it', () => {
    const s = dock();
    s.put(0, 0.5, 4.6, 100, 1.2);
    for (let i = 0; i < 4; i++) s.click(0, 0, 'attack', 0.55);
    s.run(1);
    assert.equal(gigs(s, 'topple').length, 3);
  });
  test('faster, please', () => {
    const s = dock();
    s.put(1, PIER.x, PIER.y - 1.9, 100, 1.35); s.put(0, 29.4, 6.5, 100, 1.2);
    s.run(1.2);
    assert.ok(Math.hypot(s.owl(1).body.x - PIER.x, s.owl(1).body.y - PIER.y) < 2.1, 'usually it is very restful');
    s.click(0, -Math.PI / 2, 'attack', 3);
    assert.ok(s.over(1), 'and then it is not');
  });
  test('the crane sweeps the roofs, but not the top one', () => {
    const s = dock(3);
    s.put(1, 27.9, 4, 100, 3.4); s.put(2, 27.4, 1.6, 100, 4.7);
    s.run(6);
    assert.ok(gigs(s, 'spinner').some((e) => e.p === 1) && !gigs(s, 'spinner').some((e) => e.p === 2));
  });
  test('something behind the bar opens something in front of it', () => {
    const s = dock();
    s.put(0, 26.6, 21.3, 100, 1.2); s.put(1, 30.4, 23.6, 100, 1.24);
    s.click(0, Math.PI / 2, 'attack', 1);
    assert.ok(s.owl(1).body.x < 6, `up in the tunnel, at ${s.owl(1).body.x.toFixed(1)}`);
  });
  test('the slide goes in the lock', () => {
    const s = dock();
    s.put(0, 9.2, 21.9, 100, 3.2);
    s.run(0.45, () => ({ 0: { x: 1, y: 0 } }));
    s.run(1.2);
    assert.ok(s.owl(0).body.x > LOCK.x0 && s.owl(0).body.z < 0.2, `at ${s.owl(0).body.x.toFixed(1)}`);
  });
  test('the belt has an appointment with the canal', () => {
    const s = dock();
    s.put(0, 6.6, 3.4, 100, 1.4);
    s.run(2.4);
    assert.ok(s.owl(0).body.y > 9 && s.owl(0).body.z < 0.2);
  });
});

describe('The Building Site, such as it is', () => {
  const lot = (n = 2) => {
    const s = new Street({ map: 'site', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 7 + i, 25);
    return s;
  };
  const holes = (s: Street) => s.w.map.layout.filter((p, i) => p.look === 'stud' && !wall(s, i)).length;
  test('somebody hit hard enough goes through the wall, and the next one', () => {
    const s = lot();
    const f = s.put(0, HOME.x0 + 1.4, 16);
    Object.assign(f.body, { vx: -19, stun: 0.6, vz: 3 });
    s.run(0.6);
    assert.ok(holes(s) >= 1, `${holes(s)} holes`);
    assert.ok(s.owl(0).body.x < HOME.x0 - 1 || s.kill(0), `outside, at ${s.owl(0).body.x.toFixed(1)}`);
  });
  test('or on purpose, with a run at it', () => {
    const s = lot();
    s.put(0, HOME.x0 - 1, 20.6);
    s.run(0.7, (i) => ({ 0: { x: 1, y: 0, dash: i < 3, aim: 0 } }));
    assert.ok(holes(s) >= 1 && s.owl(0).body.x > HOME.x0 + 0.3, `${holes(s)}, ${s.owl(0).body.x.toFixed(1)}`);
    s.put(0, 7, 25);
    s.run(19);
    assert.equal(holes(s), 0, 'somebody puts it back up');
  });
  test('they are all the same portable toilet', () => {
    const s = lot();
    let at = 0;
    for (const _ of LOOS) {
      s.put(0, LOOS[at]!.x, LOOS[at]!.y + 0.3);
      s.run(1.5);
      at = (at + 1) % LOOS.length;
      assert.ok(Math.hypot(s.owl(0).body.x - LOOS[at]!.x, s.owl(0).body.y - LOOS[at]!.y) < 4, `to number ${at}`);
    }
  });
  test('the digger, the mixer, the plank and the lift', () => {
    const s = lot(3);
    const d = SITE_GIGS.spinners![0]!;
    s.put(1, d.x + 2.4, d.y); s.put(2, MIXER.x + 1, MIXER.y, 100, MIXER.top);
    const a = Math.atan2(s.owl(2).body.y - MIXER.y, s.owl(2).body.x - MIXER.x);
    s.run(0.3);
    assert.notEqual(Math.atan2(s.owl(2).body.y - MIXER.y, s.owl(2).body.x - MIXER.x).toFixed(1), a.toFixed(1));
    s.put(1, d.x + 2.4, d.y);
    s.run(7);
    assert.ok(gigs(s, 'spinner').some((e) => e.p === 1));
    s.put(0, (TRENCH.x0 + TRENCH.x1) / 2, 17.4, 100, 0.06);
    s.run(1.6);
    assert.ok(s.over(0));
  });
  test('rubbish goes down the chute', () => {
    const s = lot();
    s.put(0, 9.2, 1.7, 100, 4.8);
    s.run(0.2);
    assert.ok(s.owl(0).body.z < 3 && s.owl(0).body.x > 14);
  });
});

describe('The Roost District, with the lights on', () => {
  const town = (n = 3) => {
    const s = new Street({ map: 'district', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 22 + i, 2.4);
    return s;
  };
  test('one string, one disco ball, one dance floor', () => {
    const s = town();
    s.put(0, 1.5, 28.6, 100, 1.2); s.put(1, 11.6, 26.4);
    s.click(0, Math.PI, 'attack', 5);
    const hit = s.of('hit').find((h) => h.p === 1);
    assert.ok(hit && hit.by === 0 && hit.m === 'crush');
  });
  test('at the other speed the record does not keep anybody', () => {
    const s = town();
    s.put(0, 1.2, 25, 100, 1.2); s.put(1, RECORD.x + 1.4, RECORD.y, 100, 0.14);
    s.click(0, -Math.PI / 2, 'attack', 2.6);
    assert.ok(Math.hypot(s.owl(1).body.x - RECORD.x, s.owl(1).body.y - RECORD.y) > RECORD.r);
  });
  test('the subway stops at three places, in order', () => {
    const s = town();
    SUBWAY.forEach(([x, y], i) => {
      s.put(0, x, y);
      s.run(1.4);
      const [a, b] = SUBWAY[(i + 1) % 3]!;
      assert.ok(Math.hypot(s.owl(0).body.x - a, s.owl(0).body.y - b) < 4);
    });
  });
});

describe('Gate 13', () => {
  const gate = (n = 3) => {
    const s = new Street({ map: 'airport', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 2 + i * 1.5, 11.6);
    return s;
  };
  test('somebody finds the door handle, and the cabin empties', () => {
    const s = gate();
    s.put(0, 17.4, 15.8, 100, CABIN); s.put(1, 8, 17.4, 100, CABIN); s.put(2, 14, 17.2, 100, CABIN);
    s.click(0, 0, 'attack', 4);
    for (const i of [1, 2]) assert.ok(s.owl(i).body.y > 18.4 || s.of('hit').some((h) => h.p === i), `${i} is out, at ${s.owl(i).body.x.toFixed(1)}, ${s.owl(i).body.y.toFixed(1)}`);
  });
  test('the engine pulls at one end and pushes at the other', () => {
    const s = gate();
    s.put(0, ENGINE.x1 + 3.4, 21.35); s.put(1, 7, 21.35);
    s.run(10);
    assert.ok(gigs(s, 'passage', 0).some((e) => e.p === 0), 'in');
    for (const i of [0, 1]) assert.ok(s.over(i), `${i} out, and off`);
  });
  test('additional screening', () => {
    const s = gate();
    s.put(1, 12.5, 2.3); s.put(0, 11.1, 2.3);
    s.run(1.2);
    const p = AIRPORT_GIGS.passages![1]!;
    assert.ok(gigs(s, 'passage', 1).some((e) => e.p === 1 && Math.abs(e.x / 100 - p.to[0]) < 0.1));
  });
  test('the luggage goes round, and somebody sitting on it', () => {
    const s = gate();
    s.put(0, 16, 1.4, 100, 0.22);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) { s.run(0.25); const { x, y } = s.owl(0).body; seen.add(`${x > 18 ? 'r' : 'l'}${y > 3 ? 'b' : 't'}`); }
    assert.equal(seen.size, 4, [...seen].join());
  });
  test('ring for service', () => {
    const s = gate();
    s.put(1, 17.6, 6.2, 100, 0.12); s.put(0, 23.2, 4);
    s.click(0, -Math.PI / 2, 'attack', 0.4);
    s.put(1, 17.6, 7, 100, 0);
    s.run(1.6);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0 && h.m === 'crush'));
  });
  test('one tower, one dish', () => {
    const s = gate();
    s.put(0, 33.2, 14, 100, 5.6);
    s.run(9);
    assert.ok(gigs(s, 'spinner').some((e) => e.p === 0));
  });
});

describe('High Noon', () => {
  const noon = (n = 3) => {
    const s = new Street({ map: 'desert', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 29 + i * 1.6, 9.6);
    return s;
  };
  test('the wind comes down the street, with something in it', () => {
    const s = noon();
    s.put(0, 14, 9.6, 100, 0.03); s.put(1, 2.4, 10.9, 100, 0.03);
    s.run(14);
    assert.ok(gigs(s, 'gale').length >= 1 && gigs(s, 'boulder').length >= 1);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.m === 'crush'), 'it found the one in the middle');
    assert.ok(s.over(0) || s.owl(0).body.x > 16, 'and the one at the side has moved along');
  });
  test('the plunger opens the bank, from the other side of the street', () => {
    const s = noon();
    const vault = piece(s, (p) => p.look === 'crack');
    s.put(0, 10.9, 12.4);
    s.click(0, 0, 'attack', 0.8);
    assert.ok(!wall(s, vault));
  });
  test('the ground here takes about a second to make up its mind', () => {
    const s = noon();
    s.put(0, 1.9, 25.8, 100, 0.04);
    s.run(1);
    assert.equal(gigs(s, 'passage').length, 0);
    s.run(0.8);
    const out = gigs(s, 'passage', 1)[0]!;
    assert.ok(Math.hypot(out.x / 100 - TOMB.x, out.y / 100 - TOMB.y) < 3, 'under one place and out of another');
  });
  test('the train does not stop', () => {
    const s = noon();
    s.put(0, 20, RAIL);
    s.run(8);
    assert.ok(gigs(s, 'cart').some((e) => e.p === 0));
    assert.ok(s.of('hit').some((h) => h.p === 0 && h.m === 'vehicle'));
  });
  test('the bull and the cannon', () => {
    const s = noon();
    s.put(1, 8.9, 6.4, 100, 0.75); s.put(0, 10.2, 6.3);
    s.click(0, -Math.PI / 2, 'attack', 2);
    assert.ok(Math.hypot(s.owl(1).body.x - 8.2, s.owl(1).body.y - 6.4) > 1, 'off');
    const p = DESERT_GIGS.passages![2]!;
    s.put(2, p.at[0], p.at[1]);
    let [far, high] = [0, 0];
    for (let i = 0; i < 50; i++) { s.run(1 / TICK_HZ); far = Math.max(far, s.owl(2).body.x); high = Math.max(high, s.owl(2).body.z); }
    assert.ok(far > 15 && high > 3.5, `${far.toFixed(1)} along and ${high.toFixed(1)} up`);
  });
});

describe('All In', () => {
  const room = (n = 3) => {
    const s = new Street({ map: 'casino', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 11 + i * 1.6, 8.6);
    return s;
  };
  test('place your bets', () => {
    const s = room();
    s.put(1, WHEEL.x + 2.6, WHEEL.y, 100, 0.22); s.put(0, 9.9, 10.9);
    s.run(1);
    assert.ok(Math.hypot(s.owl(1).body.x - WHEEL.x, s.owl(1).body.y - WHEEL.y) < WHEEL.r, 'for now');
    s.click(0, -Math.PI / 2, 'attack', 2.4);
    assert.ok(Math.hypot(s.owl(1).body.x - WHEEL.x, s.owl(1).body.y - WHEEL.y) > WHEEL.r, 'no more bets');
  });
  test('somebody has to be the ball', () => {
    const s = room();
    s.put(0, BUMPS[1]![0], BUMPS[1]![1] + 1.35, 100, 0.05);
    s.run(0.6, () => ({ 0: { x: 0, y: -1 } }));
    assert.ok(gigs(s, 'bumper', 0).length >= 1, 'ding');
    s.put(1, 17, 27.4, 100, 0.05);
    let up = 99;
    for (let i = 0; i < 90; i++) { s.run(1 / TICK_HZ); if (s.owl(1).body.x > LANE - 0.4) up = Math.min(up, s.owl(1).body.y); }
    assert.ok(gigs(s, 'passage', 1).some((e) => e.p === 1), 'down the drain');
    assert.ok(up < PIN.y0 + 5, `and back up the lane, to ${up.toFixed(1)}`);
  });
  test('craps', () => {
    const s = room();
    s.put(1, 30, 11.4, 100, 0.9); s.put(0, 24, 14.8);
    s.click(0, -Math.PI / 2, 'attack', 3);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0 && h.m === 'crush'));
  });
  test('the great Hoodini', () => {
    const s = room();
    const p = CASINO_GIGS.passages![0]!;
    s.put(0, p.at[0], p.at[1], 100, p.at[2]);
    s.run(0.3);
    assert.ok(gigs(s, 'passage', 1).some((e) => e.p === 0 && e.x > 3000));
    s.put(1, 5, 2.4, 100, 1.24); s.put(0, 7.6, 1.9, 100, 1.2);
    s.click(0, -Math.PI / 2, 'attack', 1);
    assert.ok(gigs(s, 'passage', 1).some((e) => e.p === 1), 'and his assistant');
  });
  test('a trapeze goes both ways', () => {
    const s = room();
    const r = CASINO_GIGS.rides![0]!;
    for (const [from, to] of [[r.a, r.b], [r.b, r.a]] as const) {
      s.put(0, from[0], from[1], 100, from[2]);
      Object.assign(s.owl(0).body, { vz: 1, rest: 0, ride: 0 });
      s.run(1.75);
      assert.ok(Math.hypot(s.owl(0).body.x - to[0], s.owl(0).body.y - to[1]) < 2.5);
    }
  });
});

describe('Quiet Hours, at the second midnight', () => {
  const house = (seconds = 120) => new Street({ map: 'manor', slots: [0, 1], real: true, seconds });
  const [hall, wall, green, shelf] = [[16.7, 16.4], [13.8, 14], [22, 20], [6.7, 4.75]] as const;
  test('the walls in the middle go down and stay down, the library grows steps, and one door is left standing', () => {
    const s = house();
    s.put(0, ...hall);
    s.put(1, 3, 20);
    const at = (p: readonly [number, number]) => s.w.floorAt(p[0], p[1], 2.3);
    assert.ok(at(wall) > 2 && at(green) > 2 && at(shelf) === 0);
    s.run(51.5);
    assert.ok(at(wall) > 2, 'not at the first one');
    assert.equal(s.of('gig').filter((e) => e.id === 'house').length, 0);
    s.run(6);
    assert.equal(s.of('gig').filter((e) => e.id === 'house').length, 1, 'said once, however many walls there are');
    assert.ok(at(wall) === 0 && at(green) === 0 && at([20.9, 14]) === 0 && at([12, 13]) === 0);
    assert.ok(Math.abs(at(shelf) - 0.9) < 0.01 && Math.abs(at([6.7, 3.45]) - 1.75) < 0.01);
    const door = [...s.w.things.values()].find((t) => t.placed?.look === 'door' && Math.abs(t.x - 22) < 0.1 && t.y > 15 && t.y < 20)!;
    assert.ok(door && !door.broken);
    s.run(30);
    assert.ok(at(wall) === 0 && at(shelf) > 0.8, 'for good');
  });
  test('whoever is standing where a step comes up goes up with it, and so does the furniture', () => {
    const s = house();
    s.w.machines.works.pull('twelve', -1);
    s.w.spawn('pot', 6.4, 3.4, 0, -1);
    s.put(0, 6.7, 3.45);
    s.run(3.6);
    assert.ok(s.owl(0).body.z >= 1.7, `${s.owl(0).body.z}`);
    assert.equal(s.of('hit').filter((h) => h.p === 0 && h.m === 'crush').length, 0);
    // From there it is one ordinary jump to the landing.
    assert.ok(2.6 - 1.75 < 1.2);
  });
  test('everybody can get everywhere before, and after', () => {
    const s = house();
    const from = [16.5, 16, 0] as const;
    const lost = () => MANOR_SPAWNS.filter(([x, y, z = 0]) => s.w.ways!.far(from, [x, y, z]) === Infinity || s.w.ways!.far([x, y, z], from) === Infinity);
    assert.deepEqual(lost(), []);
    const before = s.w.ways;
    s.w.machines.works.pull('twelve', -1);
    s.run(5);
    assert.notEqual(s.w.ways, before);
    assert.deepEqual(lost(), []);
  });
  test('the clock over the stairs is right', () => {
    const { midnight, dial, clock } = MAPS.manor.gigs!;
    assert.ok(dial && midnight && clock);
    const { every, from } = clock[0]!;
    assert.equal((every - from + midnight.from) % midnight.every, 0, 'the walls go on the stroke of twelve, and not near it');
  });
});

describe('The Scrapyard', () => {
  const yard = (n = 2) => {
    const s = new Street({ map: 'yard', slots: Array.from({ length: n }, (_, i) => i), real: true });
    for (let i = 0; i < n; i++) s.put(i, 4 + i, 6);
    return s;
  };
  const scrap = (s: Street) => s.w.machines.works.scrap;
  /** Runs until the press is about to come down. */
  const until = (s: Street, mood: string, each: () => void = () => {}) => {
    for (let i = 0; i < 600 && pressAt(YARD_GIGS.press!, s.w.tick).mood !== mood; i++) { each(); s.run(1 / TICK_HZ); }
  };
  test('the press keeps its own time, warns you first, and is up for most of it', () => {
    const moods = Array.from({ length: 9 * TICK_HZ }, (_, i) => pressAt(YARD_GIGS.press!, i));
    assert.ok(moods.filter((m) => m.mood === 'up').length > moods.length * 0.45);
    assert.ok(moods.filter((m) => m.mood === 'warn').length >= TICK_HZ);
    assert.ok(moods.every((m) => m.z >= PRESS.low - 1e-9 && m.z <= PRESS.up + 1e-9));
  });
  test('what goes in as a bad idea comes out as a worse one', () => {
    const s = yard();
    s.run(4);
    s.w.spawn('bat', PRESSED.x, PRESSED.y, 0.1, -1);
    s.w.spawn('trash', PRESSED.x - 0.6, PRESSED.y + 0.3, 0.1, -1);
    until(s, 'down'); s.run(0.2);
    const out = gigs(s, 'press', 2);
    assert.equal(out.length, 1);
    assert.equal(weapon(weaponFromCode(out[0]!.n!)!).rarity, 'uncommon');
    assert.ok(![...s.w.things.values()].some((t) => t.kind === 'bat' && Math.abs(t.x - PRESSED.x) < 1.5 && Math.abs(t.y - PRESSED.y) < 1.4), 'and the old one does not');
    assert.ok([...s.w.things.values()].some((t) => t.spec.weapon === weaponFromCode(out[0]!.n!) && t.y > PRESSED.y + 1.4), 'it is on the ground outside');
  });
  describe('the tall one by the gate', () => {
    const T = TOWER;
    const foot = T.y + T.d / 2;
    const floorAt = (s: Street, y: number) => s.w.floorAt(T.x, y, 99);
    test('it is there for a minute, warns you, comes down across the gate, and stays down', () => {
      const s = new Street({ map: 'yard', slots: [0, 1], real: true, seconds: 120 });
      s.put(0, T.x, foot + 3);
      s.put(1, T.x + 3.5, foot + 3);
      assert.ok(Math.abs(floorAt(s, T.y) - T.h) < 0.01 && floorAt(s, foot + 1.5) === 0);
      let warned = 0, down = 0;
      s.run(66, (i) => {
        const now = s.events.filter((e) => e.k === 'gig').map((e) => (e.k === 'gig' ? `${e.id}${e.s}` : ''));
        if (!warned && now.includes('stack0')) warned = i / 30;
        if (!down && now.includes('landslide0')) down = i / 30;
        return {};
      });
      assert.ok(Math.abs(warned - 60) < 0.2 && down - warned > 3 && down - warned < 3.8, `${warned}, ${down}`);
      const hits = s.of('hit').filter((h) => h.m === 'crush');
      assert.deepEqual([...new Set(hits.map((h) => h.p))], [0], 'whoever was under it, and nobody else');
      assert.equal(floorAt(s, T.y), 0, 'there is a gap where it was');
      assert.ok(Math.abs(floorAt(s, foot + 1.5) - 1.2) < 0.01, 'and something to climb where it is');
      s.put(0, T.x, foot + 1.5, 100, 1.2);
      s.run(5);
      assert.ok(Math.abs(s.owl(0).body.z - 1.2) < 0.02, 'which will hold you, for good');
    });
    test('or sooner, if somebody keeps hitting it, and then it is their fault', () => {
      const s = yard();
      s.put(0, T.x - 1.75, T.y);
      s.put(1, T.x, foot + 2);
      s.owl(0).safe = 0;
      for (let i = 0; i < 12 && !s.of('gig').some((e) => e.id === 'stack' && e.s === 0); i++) { s.give(0, 'bat'); s.click(0, 0); }
      assert.ok(s.of('gig').some((e) => e.id === 'stack' && e.s === 0));
      s.put(1, T.x, foot + 2);
      s.run(4);
      assert.ok(s.of('hit').some((h) => h.p === 1 && h.m === 'crush' && h.by === 0));
    });
    test('and everybody can still get everywhere afterwards', () => {
      const s = yard();
      const before = s.w.ways!;
      s.w.machines.works.pull('stack', -1);
      s.run(5);
      const after = s.w.ways!;
      assert.notEqual(before, after);
      const from = [15, 6, 0] as const;
      const all = YARD_SPAWNS.filter(([x, y, z = 0]) => after.far(from, [x, y, z]) === Infinity || after.far([x, y, z], from) === Infinity);
      assert.deepEqual(all, []);
    });
  });
  test('rubbish comes out as smaller rubbish', () => {
    const s = yard();
    s.run(4);
    s.w.spawn('trash', PRESSED.x, PRESSED.y, 0.1, -1);
    // Not what the belt was bringing.
    until(s, 'down', () => { for (const t of s.w.things.values()) if (t.spec.weapon) s.w.remove(t); });
    s.run(0.2);
    assert.equal(gigs(s, 'press', 3).length, 1);
    assert.ok([...s.w.things.values()].some((t) => t.kind === 'can'));
  });
  test('there is rubbish on the belt every third time, and nobody has to do anything', () => {
    const s = yard();
    s.run(12);
    assert.equal(gigs(s, 'press', 2).length, 0, 'weapons live on platforms');
    assert.equal(gigs(s, 'press', 3).length, 1);
  });
  test('it does the same for whoever is holding it, and for whoever is not', () => {
    const s = yard();
    s.run(4);
    s.give(0, 'pan');
    until(s, 'down', () => { s.put(0, PRESSED.x, PRESSED.y); s.put(1, PRESSED.x + 0.9, PRESSED.y); s.give(0, 'pan'); });
    s.run(0.3);
    assert.ok([0, 1].every((p) => s.of('hit').some((h) => h.p === p && h.m === 'crush')));
    assert.equal(weapon(s.owl(0).hand!.id).rarity, 'uncommon');
    assert.equal(s.owl(1).hand, null);
    assert.ok([0, 1].every((p) => s.owl(p).body.y > PRESSED.y + PRESSED.d / 2), 'out of the side');
    s.run(2);
    assert.ok([0, 1].every((p) => s.owl(p).dead <= 0 && s.owl(p).body.z < 0.1), 'and no farther than the yard');
  });
  test('the dog sleeps until somebody is loud, goes as far as the chain goes, and lies down again', () => {
    const s = yard();
    s.run(2);
    assert.equal(scrap(s).dog!.mood, 'asleep');
    s.put(0, 17.5, 23.4, 100, 0.22);
    s.click(0, Math.PI / 2, 'attack', 0.3);
    assert.equal(gigs(s, 'horn').length, 1);
    assert.equal(scrap(s).dog!.mood, 'awake');
    s.put(0, 4, 6);
    s.put(1, DOGHOUSE.x + 2, DOGHOUSE.y + 1);
    s.run(2.2);
    assert.ok(gigs(s, 'dog', 1).some((e) => e.p === 1) && s.of('hit').some((h) => h.p === 1));
    let far = 0;
    for (let i = 0; i < 8 * TICK_HZ; i++) {
      // Just out of reach, and it knows.
      if (i < 90) s.put(1, DOGHOUSE.x + DOGHOUSE.chain + 1.4, DOGHOUSE.y);
      else s.put(1, 4, 5);
      s.run(1 / TICK_HZ);
      const d = scrap(s).dog!;
      far = Math.max(far, Math.hypot(d.x - DOGHOUSE.x, d.y - DOGHOUSE.y));
    }
    assert.ok(far <= DOGHOUSE.chain + 1e-6, `${far}`);
    assert.equal(scrap(s).dog!.mood, 'asleep');
    assert.equal(gigs(s, 'dog', 2).length, 1);
  });
  test('throw it something and it is your dog, and what it does is your doing', () => {
    const s = yard();
    s.run(1);
    const { x, y } = scrap(s).dog!;
    s.put(0, x, y + 3.6); s.give(0, 'pan');
    s.click(0, -Math.PI / 2, 'alt', 0.6);
    assert.ok(gigs(s, 'dog', 3).some((e) => e.p === 0));
    s.put(1, DOGHOUSE.x + 1, DOGHOUSE.y + 1, 4);
    s.run(2);
    assert.ok(!s.of('hit').some((h) => h.p === 0), 'it does not bite you');
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0), 'it bites them, and that is on you');
    const row = s.m.snapshot(true).o!.find((r) => r[0] === 294)!;
    assert.equal((row[6] >> 10) & 7, DOG.friend);
    assert.equal(row[6] >> 13, 1);
  });
  test('the magnet takes anything made of metal, whoever is holding it, and drops it under the press', () => {
    const s = yard();
    const [from, to] = YARD_GIGS.magnet!.way;
    s.run(2);
    s.put(0, 20.9, 8.4); s.put(1, from[0] + 0.6, from[1] + 0.4); s.give(1, 'pan');
    s.click(0, -Math.PI / 2, 'attack', 2.4);
    assert.equal(gigs(s, 'magnet', 1).length, 1);
    assert.ok(s.owl(1).body.z > 1.5, 'up');
    s.run(1.6);
    assert.ok(Math.hypot(s.owl(1).body.x - to[0], s.owl(1).body.y - to[1]) < 1, 'and along');
    s.run(1.5);
    assert.equal(gigs(s, 'magnet', 2).length, 1);
    assert.equal(scrap(s).magnet!.owls.size, 0);
  });
  test('you can always let go of it', () => {
    const s = yard();
    const [from] = YARD_GIGS.magnet!.way;
    s.run(2);
    s.put(0, 20.9, 8.4); s.put(1, from[0] + 0.6, from[1] + 0.4); s.give(1, 'pan');
    s.click(0, -Math.PI / 2, 'attack', 2);
    assert.ok(scrap(s).magnet!.owls.has(1));
    s.click(1, 0, 'alt', 0.5);
    assert.ok(!scrap(s).magnet!.owls.has(1));
    s.run(1);
    assert.ok(s.owl(1).body.z < 0.1);
  });
  test('the shredder is a hole with opinions', () => {
    const s = yard();
    s.put(0, (SHREDDER.x0 + SHREDDER.x1) / 2, (SHREDDER.y0 + SHREDDER.y1) / 2, 30);
    s.run(3.5);
    assert.ok(s.owl(0).dead > 0);
  });
});

describe('the end of the night', () => {
  const night = (map: 'yard' | 'casino' | 'corner', shows: number) => {
    const s = new Street({ map, slots: [0, 1], seconds: 30, real: true, chaos: { shows } });
    s.run(9);
    const before = s.of('gig').filter((e) => e.id === 'lever' || e.id === 'bell' || e.id === 'coin' || e.id === 'slots').length;
    s.run(20);
    return { s, before, after: s.of('gig').filter((e) => e.id === 'lever' || e.id === 'bell' || e.id === 'coin' || e.id === 'slots').length };
  };
  test('for the last twenty seconds the machines do not wait to be asked', () => {
    for (const map of ['yard', 'casino', 'corner'] as const) {
      const { s, before, after } = night(map, 3);
      assert.equal(before, 0, map);
      assert.equal(gigs(s, 'wild').length, 1, 'and it is said once');
      assert.ok(after >= (map === 'corner' ? 2 : 6), `${map}: ${after}`);
    }
  });
  test('unless the host would rather they did', () => {
    const { s, after } = night('casino', 0);
    assert.equal(after + gigs(s, 'wild').length, 0);
  });
});
