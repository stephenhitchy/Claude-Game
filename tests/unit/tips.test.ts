import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tip, TIPS } from '../../src/client/tips.ts';
import { MAP_IDS } from '../../src/shared/sim/chaos/maps.ts';

test('everywhere has something worth being told, short enough to read while lying down', () => {
  for (const id of MAP_IDS) {
    assert.ok(TIPS[id].length >= 5, id);
    for (const t of TIPS[id]) assert.ok(t.length <= 90 && !t.endsWith('.'), t);
  }
  assert.equal(new Set(Object.values(TIPS).flat()).size, Object.values(TIPS).flat().length);
  assert.deepEqual(TIPS.yard.map(() => tip('yard')), TIPS.yard, 'in order');
  assert.equal(tip('yard'), TIPS.yard[0], 'and round again');
});
