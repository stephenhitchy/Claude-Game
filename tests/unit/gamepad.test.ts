import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextBox, stickOf } from '../../src/client/padMath.ts';

test('a stick at rest is at rest, a stick at the edge is all the way there', () => {
  assert.deepEqual(stickOf(0.12, -0.1), [0, 0]);
  const [x, y] = stickOf(0.7, 0.7);
  assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-9 && Math.abs(x - y) < 1e-9);
  // Nothing jumps as it leaves the middle.
  assert.ok(Math.hypot(...stickOf(0.205, 0)) < 0.02);
  let was = 0;
  for (let m = 0; m <= 1; m += 0.01) {
    const v = Math.hypot(...stickOf(m, 0));
    assert.ok(v >= was - 1e-9 && v <= 1 + 1e-9);
    was = v;
  }
});

test('menus go to the button you would point at', () => {
  const box = (x: number, y: number, w = 100, h = 40) => ({ left: x, top: y, right: x + w, bottom: y + h });
  // A row of three above a wide one, and something far off to the side.
  const all = [box(0, 0), box(120, 0), box(240, 0), box(0, 60, 340), box(900, 20)];
  const go = (from: number, dx: number, dy: number) => nextBox(all[from]!, all.filter((_, i) => i !== from), dx, dy);
  const to = (from: number, dx: number, dy: number) => {
    const i = go(from, dx, dy);
    return i < 0 ? -1 : i >= from ? i + 1 : i;
  };
  assert.equal(to(0, 1, 0), 1);
  assert.equal(to(1, 1, 0), 2);
  assert.equal(to(2, 1, 0), 4);
  assert.equal(to(1, 0, 1), 3);
  assert.equal(to(3, 0, -1), 1, 'back up to the middle one');
  assert.equal(to(0, -1, 0), -1, 'nothing there');
  assert.equal(to(3, 0, 1), -1);
});
