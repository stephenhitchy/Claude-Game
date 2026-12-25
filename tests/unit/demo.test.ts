import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { YARD_SCENES } from '../../scripts/film/yard.ts';
import { aloft } from '../../src/shared/sim/movement.ts';
import type { ChaosWorld } from '../../src/shared/sim/chaos/world.ts';

/** Plays a scene and calls `see` after every tick. */
function play(name: string, seconds: number, see: (w: ChaosWorld, t: number) => void = () => {}) {
  const { street: s, inputs } = YARD_SCENES[name]!();
  for (let i = 0; i < seconds * 30; i++) {
    s.run(1 / 30, () => inputs(i));
    see(s.w, i / 30);
  }
  return s;
}

describe('the first playable demo, one thing at a time', () => {
  test('walking up a ramp, feet on it all the way', () => {
    let air = 0;
    const s = play('ramp', 4, (w) => (air += Number(aloft(w.fighters.get(0)!.body))));
    assert.ok(Math.abs(s.owl(0).body.z - 2.4) < 0.01);
    assert.equal(air, 0);
  });
  test('on to a parked car, and from the car on to something higher', () => {
    const stops = new Set<string>();
    play('climb', 5, (w) => {
      const b = w.fighters.get(0)!.body;
      if (!aloft(b)) stops.add(b.floor.toFixed(1));
    });
    assert.deepEqual([...stops], ['0.0', '1.1', '2.1', '3.4']);
  });
  test('walking about under somebody', () => {
    let near = 0;
    const s = play('under', 5, (w) => {
      const [a, b] = [w.fighters.get(0)!.body, w.fighters.get(1)!.body];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 0.3) near++;
      assert.ok(a.z === 0 && Math.abs(b.z - 2.4) < 0.01);
    });
    assert.ok(near > 8, 'right underneath');
    assert.equal(s.of('hit').length, 0);
  });
  test('off the highest roof, and gliding to where they were going', () => {
    let glided = 0;
    let top = 0;
    const s = play('glide', 5, (w) => {
      const b = w.fighters.get(0)!.body;
      glided += Number(b.wings);
      top = Math.max(top, b.z);
    });
    const { x, y, z } = s.owl(0).body;
    assert.ok(top > 5.5 && z === 0 && glided > 15, `${top}, ${glided} ticks`);
    assert.ok(Math.hypot(x - 9.2, y - 6.3) < 0.8);
    assert.ok(Math.hypot(x - 13, y - 0.8) > 5, 'a long way from the wall');
  });
  test('a belly flop from the roof', () => {
    const hits = play('flop', 3).of('hit').filter((h) => h.by === 0);
    assert.ok(hits.some((h) => h.p === 1) && hits.some((h) => h.p === 2), 'on one, and beside the other');
  });
  test('a bin thrown up and a table thrown down', () => {
    const hits = play('toss', 5).of('hit').filter((h) => h.m === 'object');
    assert.ok(hits.some((h) => h.p === 1 && h.by === 0 && h.z! > 200), 'from the road to the bridge');
    assert.ok(hits.some((h) => h.p === 3 && h.by === 2 && !h.z), 'from the roof to the road');
  });
  test('taking the legs off a platform, and coming down with it', () => {
    const s = play('collapse', 5, (w, t) => {
      if (t < 1.5) assert.ok(w.fighters.get(0)!.body.z > 2.3);
    });
    assert.ok(s.find('scaffold').broken);
    assert.ok(s.owl(0).body.z === 0 && s.owl(1).body.z === 0);
  });
  test('the lift', () => {
    const s = play('lift', 6);
    assert.ok(s.owl(0).body.z > 2.3 && s.owl(0).body.x < 12.5);
  });
  test('a home run, an uppercut, and a duck', () => {
    let far = 0;
    let high = 0;
    play('homer', 3, (w) => {
      const f = w.fighters.get(1)!;
      far = Math.max(far, f.body.x - 3.3);
      high = Math.max(high, f.body.z);
    });
    assert.ok(far > 12 && high > 3.5, `${far.toFixed(1)} along, ${high.toFixed(1)} up`);
    [far, high] = [0, 0];
    play('uppercut', 3, (w) => {
      const f = w.fighters.get(1)!;
      if (f.body.z > 0.5) far = Math.max(far, Math.hypot(f.body.x - 7.9, f.body.y - 5.8));
      high = Math.max(high, f.body.z);
    });
    assert.ok(high > 6 && high > far, `${far.toFixed(1)} along, ${high.toFixed(1)} up`);
    assert.equal(play('boom', 4).of('hit').filter((h) => h.m === 'blast').length, 3, 'and not the one upstairs');
  });
});
