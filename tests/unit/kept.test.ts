import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAME_SCENES, KEPT_SCENES, OUT_SCENES } from '../../scripts/film/fame.ts';
import type { Staged } from '../../scripts/film/staged.ts';
import { GREYBOX } from '../../scripts/catalog/roster.ts';
import { filmFor } from '../../src/client/render3d/demise.ts';
import { KNOCKOUTS } from '../../src/client/render3d/knockouts.ts';
import { ROSTER } from '../../src/shared/sim/ffa/trials.ts';
import type { Street } from '../helpers/street.ts';

function play(make: () => Staged, seconds: number): Street {
  const { street: s, inputs } = make();
  for (let i = 0; i < seconds * 30; i++) s.run(1 / 30, () => inputs(i));
  return s;
}

test('by free-for-all\'s rules, whatever was in the hand is still in it afterwards', () => {
  for (const id of Object.keys({ ...FAME_SCENES, ...OUT_SCENES })) {
    const had = KEPT_SCENES[`ffa-${id}`]!().street.owl(0).hand?.id;
    if (!had) continue;
    const s = play(KEPT_SCENES[`ffa-${id}`]!, 8);
    assert.equal(s.owl(0).hand?.id, had, id);
    if (had === id) assert.ok(s.events.some((e) => (e.k === 'act' || e.k === 'toss') && e.p === 0), `${id} was used`);
  }
});

test('and it knocks the same people out, with the same film for each', () => {
  const outs = (make: () => Staged): string[] => play(make, 12).of('kill').map((e) => `${e.p} ${e.what} ${filmFor(e.anim, 'vex', e.seed, e.what)}`);
  for (const id of Object.keys(OUT_SCENES)) {
    const now = outs(KEPT_SCENES[`ffa-${id}`]!);
    assert.deepEqual(now, outs(OUT_SCENES[id]!), id);
    // The Graviton does it with whatever it has hold of.
    const own = id.slice(4);
    if (own in KNOCKOUTS && own !== 'graviton') assert.ok(now.length && now.every((o) => o.endsWith(`${own} ko-${own}`)), `${id}: ${now}`);
  }
});

test('the roster in the plan is the roster in the build', () => {
  assert.deepEqual([...ROSTER].toSorted(), [...GREYBOX].toSorted());
});
