import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pace } from '../../src/client/pace.ts';

test('frames a second, and the ones that hurt', () => {
  assert.equal(pace([16, 16]), null, 'too soon to say');
  assert.deepEqual(pace(Array.from({ length: 200 }, () => 1000 / 60)), { fps: 60, low: 60 });
  // Two long frames in two hundred: the average hardly notices, the player does.
  const bumpy = [...Array.from({ length: 198 }, () => 1000 / 144), 100, 100];
  const p = pace(bumpy)!;
  assert.ok(p.fps > 110 && p.fps < 144, `${p.fps}`);
  assert.equal(p.low, 10);
});
