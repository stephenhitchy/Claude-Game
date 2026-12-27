import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { survey } from '../../scripts/pads.ts';
import { dropped } from '../../src/client/render3d/plunge.ts';
import { platforms, resting, waits } from '../../src/client/net/game.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { PAD } from '../../src/shared/sim/chaos/pads.ts';
import { Street } from '../helpers/street.ts';

describe('where the platforms are', () => {
  for (const id of MAP_IDS) test(`${id}: level, clear, off the road and somewhere you can walk to`, () => {
    const map = MAPS[id];
    const { wrong, reaches } = survey(map);
    assert.ok(map.pads.length >= 4 && map.food.length >= 2 && map.feast);
    for (const [list, r] of [[map.pads, PAD.item.r], [[...map.food, map.feast!], PAD.health.r]] as const) for (const [x, y, z = 0] of list) {
      assert.equal(wrong(x, y, z, r), null, `${x}, ${y}, ${z}`);
      assert.ok(reaches(x, y, z), `${x}, ${y}, ${z}: nobody can get there`);
    }
  });
  test('you walk on to one without having to jump', () => {
    const s = new Street({ map: 'corner', slots: [0], real: true });
    const [x, y] = MAPS.corner.pads[0]!;
    s.put(0, x, y + 2);
    s.run(1.2, () => ({ 0: { x: 0, y: s.owl(0).body.y > y ? -1 : 0 } }));
    const { body } = s.owl(0);
    assert.ok(Math.abs(body.z - PAD.item.h) < 0.02 && Math.abs(body.y - y) < 0.4, `${body.y}, ${body.z} up`);
  });
  test('a bat goes over it, and what is on it stays put until somebody picks it up', () => {
    const s = new Street({ map: 'corner', slots: [0], real: true });
    const [x, y] = MAPS.corner.pads[0]!;
    const { supply } = s.w;
    const on = supply.fill(supply.pads[0]!, 0, 'pan')!;
    supply.idle = false;
    s.put(0, x, y + 1.2);
    s.give(0, 'bat');
    s.click(0, -Math.PI / 2);
    assert.equal(s.of('swing').length, 1);
    assert.ok(!s.of('clank').some((e) => Math.hypot(e.x / 100 - x, e.y / 100 - y) < 0.9));
    assert.ok(s.w.things.get(on.id) && on.x === x && on.y === y);
  });
});

describe('what a screen knows about them', () => {
  test('how long is left out of how long, even when another one changes half way through', () => {
    const first = waits([0, 18000, 0], [], []);
    assert.deepEqual(first, [0, 18000, 0]);
    // Nine seconds later somebody takes the first one.
    const then = waits([27000, 9000, 0], [0, 18000, 0], first);
    assert.deepEqual(then, [27000, 18000, 0]);
    const [a, b, c] = platforms(MAPS.yard, [27000, 9000, 0], then, 3000);
    assert.deepEqual([a!.wait, a!.of, b!.wait, b!.of, c!.wait], [24, 27, 6, 18, 0]);
    assert.ok(a!.good && !b!.good);
  });
  test('what is on it is on it, and what somebody dropped next to it is not', () => {
    const p = { x: 5, y: 5, z: 1 };
    const t = { kind: 'bat', x: 5, y: 5, z: 1 + PAD.item.h, fuse: 0, thrown: false } as const;
    assert.ok(resting(p, t));
    assert.ok(!resting(p, { ...t, x: 5.4 }) && !resting(p, { ...t, thrown: true }) && !resting(p, { ...t, kind: 'cone' }));
  });
});

describe('the way down, as it looks', () => {
  test('deeper and smaller all the way, never through the bottom, and up to the neck in the sea', () => {
    for (const id of MAP_IDS) {
      let was = dropped(0, id);
      assert.deepEqual(was, { z: 0, size: 1, wet: 0 });
      for (let z = -0.1; z > -28; z -= 0.1) {
        const now = dropped(z, id);
        assert.ok(Number.isFinite(now.z + now.size) && now.size > 0.05 && now.size <= 1);
        if (!now.wet) assert.ok(now.z <= was.z + 1e-9 && now.size <= was.size + 1e-9, `${id} at ${z.toFixed(1)}`);
        was = now;
      }
    }
    assert.ok(dropped(-26, 'canal').wet > 10 && dropped(-26, 'penthouse').wet === 0);
  });
});
