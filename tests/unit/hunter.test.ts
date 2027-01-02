import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

/** Somebody on their own on Dead Letter, and one bat, on the platform in the hand sorting. */
function errand() {
  const m = new FreeForAll({ seconds: 360, slots: [0], seed: 11, map: 'deadletter', humor: 'clean', rules: trialRules('well') });
  const w = m.world;
  w.supply.idle = true;
  const [pad, f] = [w.supply.pads[4]!, w.fighters.get(0)!];
  w.supply.fill(pad, 4, 'bat');
  return { m, w, pad, f };
}
function fetch({ m, w, pad, f }: ReturnType<typeof errand>, seconds: number, seed = 4): void {
  const bot = new Hunter(0, () => false, makeRng(seed), 1);
  for (let t = 0; t < seconds * TICK_HZ && !f.hand; t++) m.tick(new Map([[0, bot.think(m.snapshot(true), [], TICK_DT, [[pad.x, pad.y, pad.z]], w.ways)]]));
}

describe('a computer player on its way to a weapon', () => {
  test('puts down whatever it has over its head, and takes it', () => {
    const s = errand();
    Object.assign(s.f.body, { x: s.pad.x - 2.4, y: s.pad.y, z: 1.9 });
    const box = s.w.spawn('crate', s.f.body.x, s.f.body.y, 1.9, -1)!;
    box.held = 0;
    s.f.carry = box.id;
    fetch(s, 4);
    assert.equal(s.f.hand?.id, 'bat');
    assert.equal(s.f.carry, -1);
  });
  test('does not stop to pick up a box', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = errand();
      const [x, y, z = 0] = s.w.map.spawns[seed]!;
      Object.assign(s.f.body, { x, y, z });
      fetch(s, 25, seed);
      assert.equal(s.f.hand?.id, 'bat', `from arrival ${seed}, and was at ${s.f.body.x.toFixed(1)}, ${s.f.body.y.toFixed(1)}`);
    }
  });
});
