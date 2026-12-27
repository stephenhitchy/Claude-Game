import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outline, raise, roofed } from '../../src/client/render3d/roof.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';

test('an outline goes all the way round, joins what meets, and knows which way is in', () => {
  const sides = outline([[0, 0, 10, 4], [0, 4, 6, 8]]);
  const long = sides.reduce((n, s) => n + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), 0);
  assert.equal(long, 36);
  assert.equal(sides.length, 6, 'an L has six sides, however many pieces it was drawn in');
  assert.deepEqual(sides.find((s) => s.a[1] === 0 && s.b[1] === 0)!.way, [0, 1]);
  assert.deepEqual(sides.find((s) => s.a[0] === 10)!.way, [-1, 0]);
});

test('the ceilings: one piece each, nothing broken in them, and nobody bumps a head', () => {
  assert.deepEqual(MAP_IDS.filter(roofed).sort(), ['airport', 'casino', 'deadletter', 'desert', 'manor', 'mine']);
  for (const id of MAP_IDS) {
    const map = MAPS[id];
    const m = raise(id, map.w, map.d);
    assert.equal(!!m, roofed(id));
    if (!m) continue;
    const at = m.geometry.attributes.position!;
    assert.ok(at.count > 300 && at.count < 60_000, `${id}: ${at.count} corners`);
    for (const v of [at.array, m.geometry.attributes.color!.array]) for (const n of v) assert.ok(Number.isFinite(n));
    // The highest anybody stands, and the highest they can get from there by themselves: a jump and a flap, and their own height.
    const floors = map.layout.filter((p) => p.size && p.kind === 'deck').map((p) => ({ x: p.x, y: p.y, w: p.size!.w / 2, d: p.size!.d / 2, z: (p.z ?? 0) + p.size!.h }));
    for (let i = 0; i < at.count; i += 3) {
      const mean = (get: (k: number) => number) => (get(i) + get(i + 1) + get(i + 2)) / 3;
      const [x, y, z] = [mean((k) => at.getX(k)), mean((k) => at.getZ(k)), Math.min(at.getY(i), at.getY(i + 1), at.getY(i + 2))];
      for (const f of floors) if (Math.abs(f.x - x) < f.w - 0.6 && Math.abs(f.y - y) < f.d - 0.6 && z > f.z) assert.ok(z > f.z + 1.9, `${id}: ${(z - f.z).toFixed(1)} over the floor at ${x.toFixed(1)}, ${y.toFixed(1)}`);
    }
  }
});
