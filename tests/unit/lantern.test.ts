import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chase } from '../../src/client/render3d/chase.ts';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { S, T } from '../../src/shared/sim/chaos/lantern.ts';
import { MAPS, type Spot } from '../../src/shared/sim/chaos/maps.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { footing, opaque, standable } from '../../src/shared/sim/ground.ts';
import { BUTTON, NO_INPUT, RUN_SPEED } from '../../src/shared/sim/movement.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';

const map = MAPS.lantern;
const match = (n = 2) => new FreeForAll({ slots: Array.from({ length: n }, (_, i) => i), seed: 15, map: map.id, humor: 'clean' });
const point = ([x, y, z = 0]: Spot) => [x, y, z] as const;
const eyes = ([x, y, z = 0]: Spot) => [x, y, z + EYES] as const;

test('all arrivals have space for the chase camera and a clear opening view toward the centre', () => {
  const { world } = match();
  const solid = (x: number, y: number, z: number) => opaque(world.underfoot(x, y), x, y, z);
  const floor = (x: number, y: number, z: number) => footing(world.underfoot(x, y), x, y, z).z;
  for (const [x, y, z = 0] of map.spawns) {
    const yaw = Math.atan2(map.d / 2 - y, map.w / 2 - x);
    const me = { x, y, z, vx: 0, vy: 0, ground: z, dead: 0 };
    const camera = new Chase();
    let distance = 0;
    for (let i = 0; i < 12; i++) distance = camera.update(.1, me, yaw, .26, 7.8, solid, floor, false).dist;
    assert.ok(distance >= 2.1, `camera squeezed at ${x},${y},${z}`);
    for (let d = .25; d < 4.5; d += .25) {
      assert.ok(!solid(x + Math.cos(yaw) * d, y + Math.sin(yaw) * d, z + 1.25), `facing cover at ${x},${y},${z}`);
    }
  }
});

test('Lantern Bend spreads eight arrivals across cover and keeps the two main rewards apart', () => {
  const { world } = match(8);
  assert.equal(world.map, map);
  const visible = (a: Spot, b: Spot) => sees((x, y) => world.underfoot(x, y), eyes(a), eyes(b));
  const pairs = (spots: readonly Spot[]) =>
    spots.reduce((count, a, i) => count + spots.slice(i + 1).filter(b => visible(a, b)).length, 0);
  assert.equal(map.spawns.length, 24);
  assert.deepEqual(new Set(map.spawns.map(p => point(p)[2])), new Set([0, S, T]));
  assert.ok(pairs(map.spawns) / (24 * 23 / 2) <= 0.12, 'few candidate pairs share a sightline');
  const starts = world.living().map(({ body: { x, y, z } }) => [x, y, z] as const);
  assert.equal(starts.length, 8);
  assert.equal(pairs(starts), 0, 'the seeded opening gives everyone cover');
  assert.ok(world.ways && map.feast);
  const prize = point(map.pads[0]!);
  assert.ok(world.ways.far(prize, point(map.feast)) > 6 * RUN_SPEED);
  for (const s of map.spawns) {
    assert.ok(!visible(s, prize), `direct view of the prize from ${s}`);
    assert.ok(Number.isFinite(world.ways.far(point(s), prize)), `no route in from ${s}`);
    assert.ok(Number.isFinite(world.ways.far(prize, point(s))), `no route back to ${s}`);
  }
});

function place(m: FreeForAll, slot: number, [x, y, z = 0]: Spot) {
  const f = m.world.fighters.get(slot)!;
  Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0 });
  f.safe = 0;
  return f;
}

test('the two coral bells allow a walk across or a held jump, the two blue shelves catch a fall', () => {
  const caps = map.layout.filter(p => p.look === 'mushroom');
  const bells = caps.filter(p => p.spring);
  const shelves = caps.filter(p => !p.spring);
  assert.deepEqual([bells.length, shelves.length], [2, 2]);
  assert.ok(bells.every(a => a.paint && shelves.every(b => b.paint && b.paint !== a.paint)));
  for (const cap of bells) {
    const z = cap.z ?? 0;
    const [x, y] = z ? [0, -1] : [1, 0];
    const m = match();
    const f = place(m, 0, [cap.x - x * 2.2, cap.y - y * 2.2, z]);
    for (let i = 0; i < TICK_HZ; i++) {
      m.tick(new Map([[0, { x, y, dash: false }]]));
      assert.ok(f.body.z <= z + cap.size!.h + 0.01, 'walking alone cannot trigger the launch');
    }
    assert.ok((f.body.x - cap.x) * x + (f.body.y - cap.y) * y > cap.size!.w / 2);
    place(m, 0, [cap.x, cap.y, z + cap.size!.h]);
    let high = 0;
    for (let i = 0; i < 2 * TICK_HZ; i++) {
      m.tick(new Map([[0, { ...NO_INPUT, buttons: BUTTON.jump }]]));
      high = Math.max(high, f.body.z);
    }
    assert.ok(high > z + S, 'can clear the next storey');
  }
  for (const cap of shelves) {
    const m = match();
    const top = cap.z! + cap.size!.h;
    const f = place(m, 0, [cap.x, cap.y, S]);
    for (let i = 0; i < TICK_HZ; i++) {
      m.tick(new Map());
      assert.ok(f.body.vz <= 0, 'a stationary landing has no bounce');
    }
    assert.equal(f.body.z, top);
  }
});

// All shots point east. Settle the scope, then fire once or hold for the full charge.
function damage(id: 'aurum' | 'lance' | 'sniper', from: Spot, to: Spot) {
  const m = match();
  for (const [x, y, z = 0] of [from, to]) {
    assert.ok(standable(m.world.underfoot(x, y), x, y, z, 0.42, map), `blocked test position at ${x}, ${y}, ${z}`);
  }
  const a = place(m, 0, from), b = place(m, 1, to);
  a.hand = { id, charges: weapon(id).charges, mut: 'none' };
  const before = b.hp;
  for (let i = 0; i < 2 * TICK_HZ; i++) {
    const fire = i === 10 || (id === 'lance' && i > 10);
    const buttons = (id === 'lance' ? 0 : BUTTON.alt) | (fire ? BUTTON.attack : 0);
    m.tick(new Map([[0, { ...NO_INPUT, aim: 0, buttons }]]));
  }
  assert.equal(a.stats.swings, 1, 'the shot fired');
  return before - b.hp;
}

for (const id of ['aurum', 'lance', 'sniper'] as const) {
  test(`${weapon(id).name} reaches the Geode through the arch, stops at rock and cannot shoot between floors`, () => {
    const x = 46.5 - weapon(id).range;
    assert.ok(damage(id, [x, 25.5], [46.5, 25.5]) > 0, 'clear line at full range');
    assert.equal(damage(id, [x - 1.5, 25.5], [46.5, 25.5]), 0, 'beyond range');
    assert.equal(damage(id, [24, 28], [40, 28]), 0, 'beside the entrance');
    for (const z of [0, S]) {
      assert.ok(damage(id, [40, 16, z], [48, 16, z]) > 0, 'open on the same floor');
      assert.equal(damage(id, [40, 16, z], [48, 16, S - z]), 0, 'through the cave roof');
    }
  });
}
