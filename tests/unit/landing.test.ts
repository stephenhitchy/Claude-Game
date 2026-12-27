import assert from 'node:assert/strict';
import { test } from 'node:test';
import { landing } from '../../src/client/landing.ts';
import type { OwlView } from '../../src/client/net/game.ts';
import { PLANS } from '../../src/client/plan.ts';
import { away, slab } from '../../src/client/render3d/slabs.ts';
import { Follow, Lens, ZOOMS } from '../../src/client/render3d/view.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { blocks, footprint } from '../../src/shared/sim/chaos/things.ts';
import { footing, topOf, wallAt } from '../../src/shared/sim/ground.ts';
import { aloft, BUTTON, makeBody, NO_INPUT, stepBody } from '../../src/shared/sim/movement.ts';

const solids = MAPS.yard.layout.filter((p) => p.fixed && blocks(p, false)).map((p) => footprint(p));
const world = { gravity: 1, floorAt: (x: number, y: number, z: number) => footing(solids, x, y, z).z, wallAt: (x: number, y: number, z: number) => wallAt(solids, x, y, z) };
const owl = (o: Partial<OwlView>): OwlView => ({ slot: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false, item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, vz: 0, ground: 0, ...o });

test('the ring on the ground is where they really come down', () => {
  for (const [x, y, z, vx, vy, vz] of [[8, 5, 2, 3, 0, 2], [12, 5, 3.6, -2, 2, 4], [16.5, 4.5, 1, 0, 4, 9], [5, 11, 2.5, -3, 0, 0]] as const) {
    const b = { ...makeBody(x, y), z, vx, vy, vz, floor: world.floorAt(x, y, z), stun: 5 };
    const to = landing(owl({ x, y, z, vx, vy, vz, ground: b.floor }), world)!;
    let i = 0;
    while (aloft(b) && !(b.vz > 0 && b.z === b.floor && i > 2) && i++ < 200) {
      stepBody(b, NO_INPUT, TICK_DT, { solids, gravity: 22, open: true, size: MAPS.yard });
      if (b.z <= b.floor + 0.001) break;
    }
    assert.ok(Math.hypot(b.x - to.x, b.y - to.y) < 0.9, `${b.x.toFixed(2)}, ${b.y.toFixed(2)} and not ${to.x.toFixed(2)}, ${to.y.toFixed(2)}`);
    assert.ok(Math.abs(b.z - to.z) < 0.1);
  }
  // Wings out, until they are not.
  const g = { ...makeBody(1, 5), z: 6, vx: 5.4, hop: true };
  const to = landing(owl({ x: 1, y: 5, z: 6, vx: 5.4, gliding: true, wind: g.glide * TICK_DT }), { gravity: 1 })!;
  while (g.z > 0) stepBody(g, { x: 1, y: 0, dash: false, buttons: BUTTON.jump }, TICK_DT, { solids: [], gravity: 22, open: true, size: MAPS.yard });
  assert.ok(Math.abs(to.x - g.x) < 1, `${to.x.toFixed(1)} and not ${g.x.toFixed(1)}`);
  assert.equal(landing(owl({}), world), null, 'standing about');
  assert.equal(landing(owl({ z: 2.4, ground: 2.4 }), world), null, 'standing about on a roof');
});

test('what is drawn is what is walked on', () => {
  for (const p of Object.values(MAPS).flatMap((m) => m.layout)) {
    if (!p.size) continue;
    const s = slab(p);
    const n = s.position.length / 3;
    assert.ok(n > 0 && n % 3 === 0 && s.normal.length === n * 3 && s.color.length === n * 3 && s.surface.length === n * 4, String(p.look));
    assert.ok([...s.position, ...s.normal, ...s.color].every(Number.isFinite));
    assert.ok(n / 3 < 1400, `${p.look} is ${n / 3} triangles`);
    const solid = footprint({ ...p, x: 0, y: 0, z: 0 });
    let top = 0;
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [s.position[i * 3]!, s.position[i * 3 + 1]!, s.position[i * 3 + 2]!];
      assert.ok(Math.abs(x) <= p.size.w / 2 + 0.06 && Math.abs(z) <= p.size.d / 2 + 0.06, `${p.look} inside its footprint: ${x}, ${z} of ${p.size.w}, ${p.size.d}`);
      // A girder hangs from something, and a stair is a stair.
      if (p.look === 'beam' && y > 1) continue;
      assert.ok(y <= topOf(solid, x, z) + (p.look === 'stairs' ? 0.24 : 0.03) && y >= -0.031, `${p.look}: ${y.toFixed(2)} at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      if (Math.abs(y - topOf(solid, x, z)) < 0.03) top++;
    }
    assert.ok(top >= 6, `${p.look} has a top`);
  }
});

test('everywhere that is not on the corner has a ground, something behind it, and something past the edge', () => {
  for (const m of Object.values(MAPS)) {
    assert.equal(!!PLANS[m.id], !!m.away, m.name);
    if (!m.away) continue;
    const { ground, behind, far } = away(m.w, m.d, PLANS[m.id]!);
    for (const s of [ground, behind, far]) assert.ok(s.position.length > 0 && s.position.every(Number.isFinite) && s.color.every(Number.isFinite));
    assert.ok((ground.position.length + behind.position.length + far.position.length) / 9 < 22_000, `${m.name} is heavier than the city`);
    // Nothing past the edge comes up in front of where people are.
    for (let i = 0; i < far.position.length; i += 3) if (far.position[i]! > m.w + 3 || far.position[i + 2]! > m.d + 3) assert.ok(far.position[i + 1]! < 0, 'in the way');
  }
});

test('the camera takes the stairs, sits still for a jump, and opens up for a launch', () => {
  const run = (f: Follow, o: object, n: number) => {
    let s = f.update(1 / 60, { x: 9, y: 6, z: 0, vx: 0, vy: 0, dead: 0, ...o }, ZOOMS.medium, 16 / 9, null, false);
    for (let i = 1; i < n; i++) s = f.update(1 / 60, { x: 9, y: 6, z: 0, vx: 0, vy: 0, dead: 0, ...o }, ZOOMS.medium, 16 / 9, null, false);
    return s;
  };
  const f = new Follow();
  f.cut(9, 6, ZOOMS.medium);
  const still = run(f, {}, 60);
  const jumped = run(f, { z: 1.3, ground: 0, hopping: true }, 20);
  assert.ok(Math.abs(jumped.z - still.z) < 0.05 && Math.abs(jumped.tall - still.tall) < 0.05, 'a jump is not news');
  assert.ok(Math.abs(run(f, { z: 2.4, ground: 2.4 }, 120).z - 2.4) < 0.05, 'upstairs');
  assert.ok(run(f, { z: 7, ground: 0 }, 60).tall > still.tall * 1.2, 'a launch is');
});

test('coming back at the other end of the street, you are on your own screen at once', () => {
  for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440]] as const) {
    const f = new Follow();
    f.size = MAPS.strip;
    const l = new Lens();
    Object.assign(l, { w, h });
    f.cut(3, 3, ZOOMS.medium);
    for (let i = 0; i < 30; i++) f.update(1 / 60, { x: 3, y: 3, z: 0, vx: 0, vy: 0, dead: 2 }, ZOOMS.medium, w / h, null, false);
    for (let i = 0; i < 60; i++) {
      l.shot = f.update(1 / 60, { x: 28, y: 18, z: 0, vx: 0, vy: 0, dead: 0 }, ZOOMS.medium, w / h, null, false);
      assert.ok(l.sees(28, 18, 0.7), `${w}x${h}, frame ${i}`);
    }
  }
});

test('every face of every plain floor knows which way it faces', () => {
  // One that does not is drawn pure black, and every round floor was, until its proper model arrived.
  for (const map of Object.values(MAPS)) for (const p of map.layout.filter((q) => q.size)) {
    const { normal: n, position: v } = slab(p);
    for (let i = 0; i < n.length; i += 9) {
      const [ax, ay, az, bx, by, bz] = [3, 4, 5, 6, 7, 8].map((k) => v[i + k]! - v[i + (k % 3)]!) as [number, number, number, number, number, number];
      // No area, nothing to see. The sloping kinds have a few of those at the bottom.
      if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) < 1e-6) continue;
      for (let k = i; k < i + 9; k += 3) assert.ok(Math.abs(Math.hypot(n[k]!, n[k + 1]!, n[k + 2]!) - 1) < 1e-6, `${map.id}: ${p.look} at ${p.x}, ${p.y}`);
    }
  }
});
