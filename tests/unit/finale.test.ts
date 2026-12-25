import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import type { ThingView } from '../../src/client/net/things.ts';
import { BEAT, Finale } from '../../src/client/render3d/finale.ts';
import { isFree } from '../../src/shared/sim/arena.ts';
import { DOOR } from '../../src/shared/sim/chaos/doorman.ts';
import { footprint, LAYOUT } from '../../src/shared/sim/chaos/things.ts';

const owl = (slot: number): OwlView => ({ slot, x: 12, y: 9, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 40, dead: slot === 2 ? 1 : 0, weapon: 'bat', charges: 1, giant: false, item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false });
const street = (n: number): WorldView => ({ owls: Array.from({ length: n }, (_, i) => owl(i)), loot: [], taxi: null, things: [], zones: [], gravity: 1 });
/** Every frame of an ending, as [seconds since the cut, the view, the cues]. */
function play(n: number, winners: number[], calm = false) {
  const order = [...winners, ...Array.from({ length: n }, (_, i) => i).filter((i) => !winners.includes(i))];
  const f = new Finale(order, new Set(winners), calm);
  const frames: Array<{ at: number; view: WorldView; cues: string[]; glad: boolean[] }> = [];
  for (let i = 0; i < 20 * 30; i++) {
    const cues = f.step(1 / 30);
    frames.push({ at: f.at, view: f.view(street(n)), cues, glad: order.map((s) => f.glad(s)) });
  }
  return { f, order, frames };
}

test('the ending leaves the street alone until the picture has closed', () => {
  const { frames } = play(8, [3]);
  const before = frames.filter((q) => q.at < 0);
  assert.ok(before.length > 30);
  for (const q of before) assert.deepEqual(q.view, street(8));
  assert.equal(frames.filter((q) => q.cues.includes('cut')).length, 1);
});

test('everybody is there, alive, clear of the furniture and each other, and nobody blocks the winner', () => {
  const solids = LAYOUT.filter((p) => p.fixed && !p.z).map((p) => footprint(p));
  for (let n = 2; n <= 8; n++) {
    const { frames, order } = play(n, [1]);
    const { owls } = frames.find((q) => q.at > 0.5)!.view;
    assert.equal(owls.length, n);
    const star = owls[0]!;
    assert.equal(star.slot, order[0]);
    for (const [i, o] of owls.entries()) {
      assert.equal(o.dead, 0);
      assert.ok(isFree(o.x, o.y, 0.36, solids), `${n} owls: place ${i + 1} stands in something at ${o.x}, ${o.y}`);
      for (const q of owls.slice(i + 1)) assert.ok(Math.hypot(o.x - q.x, o.y - q.y) > 0.9, `${n} owls: places too close`);
      if (i) assert.ok(Math.abs(o.x - o.y - (star.x - star.y)) > 0.9 || o.x + o.y - star.x - star.y > 2.4, `${n} owls: place ${i + 1} is in front of the winner`);
    }
  }
});

test('the winner gets in, is gone for a while, and comes back out over the bouncer', () => {
  const { frames } = play(4, [2]);
  const star = (when: number) => frames.find((q) => q.at >= when)!.view.owls[0]!;
  assert.ok(star(BEAT.inside - 0.05).y < DOOR.y - 0.4, 'at the door');
  assert.ok(star(BEAT.inside + 1).dead > 0, 'inside');
  const peak = Math.max(...frames.filter((q) => q.at > BEAT.out && q.at < BEAT.land).map((q) => q.view.owls[0]!.z));
  assert.ok(peak > 2.5, `clears him: ${peak.toFixed(1)}`);
  assert.ok(star(BEAT.land + 0.3).stun);
  assert.equal(star(BEAT.up + 1).stun, false);
  assert.equal(frames.at(-1)!.glad[0], true, 'worth it');
  // No teleporting between one act and the next, except in and out of the door.
  let last = star(0.1);
  for (const q of frames.filter((x) => x.at > 0.1)) {
    const o = q.view.owls[0]!;
    if (!o.dead && !last.dead) assert.ok(Math.hypot(o.x - last.x, o.y - last.y) < 0.35, `jumped at ${q.at.toFixed(2)}`);
    last = o;
  }
  assert.deepEqual(frames.flatMap((q) => q.cues).filter((c) => c !== 'beat'), ['cut', 'list', 'fine', 'open', 'in', 'enough', 'out', 'land', 'worth']);
});

test('ties dance together, an empty round has no star, and reduced motion gets a still picture', () => {
  const tie = play(4, [0, 3]);
  assert.deepEqual(tie.frames.at(-1)!.glad, [true, true, false, false]);
  const none = play(3, []);
  assert.equal(none.f.star, null);
  assert.ok(none.frames.some((q) => q.cues.includes('nobody')));
  assert.ok(none.frames.every((q) => q.glad.every((g) => !g)));
  const calm = play(4, [1], true);
  const seen = new Set(calm.frames.filter((q) => q.at > 0).map((q) => JSON.stringify(q.view.owls.map((o) => [o.x, o.y, o.z, o.dead]))));
  assert.equal(seen.size, 1);
  assert.ok(calm.frames.every((q) => !q.cues.includes('out')));
});

test('somebody sweeps the stage: no taxi on the winner, no duck, and nothing bolted down goes missing', () => {
  const f = new Finale([0, 1], new Set([0]), false);
  const thing = (id: number, kind: ThingView['kind'], x: number, y: number, fixed: boolean): ThingView => ({ id, kind, x, y, z: 0, a: 0, fixed, broken: true, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0 });
  const things = [thing(9, 'lamp', 3.4, 4.5, true), thing(101, 'taxi', 3.2, 3, false), thing(102, 'statue', 4, 2, true), thing(103, 'van', 5, 6.1, true), thing(104, 'can', 3, 3, false), thing(105, 'taxi', 14, 8, false)];
  const left = () => f.view({ ...street(2), things }).things!.map((t) => t.id);
  assert.equal(left().length, 6, 'not while anybody is looking');
  while (f.at < BEAT.list) f.step(1 / 30);
  assert.deepEqual(left(), [9, 105]);
});
