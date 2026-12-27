import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { BIRD_IDS } from '../../src/shared/looks.ts';
import { ARENA, isFree } from '../../src/shared/sim/arena.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { chooseMap, MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { along, blocks, planned, FIRST_LOOSE_ID, footprint, LAYOUT, thingSpec } from '../../src/shared/sim/chaos/things.ts';
import { toysOf } from '../../src/shared/sim/chaos/toys.ts';
import { WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { HOMES } from '../../src/shared/sim/homes.ts';
import { standable } from '../../src/shared/sim/ground.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { Nav } from '../../src/shared/sim/nav.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

/** Everywhere an owl can walk to from the front of the queue. */
function reachable(id: (typeof MAP_IDS)[number]): Set<string> {
  const map = MAPS[id];
  // Platforms are a step up and not a wall.
  const solids = map.layout.filter((p) => p.fixed && blocks(p, false) && p.look !== 'pad' && p.look !== 'med').map((p) => footprint(p));
  const seen = new Set<string>();
  const q: Array<[number, number]> = [[12, 12]];
  while (q.length) {
    const [i, j] = q.pop()!;
    const k = `${i},${j}`;
    if (seen.has(k) || !isFree(i / 4, j / 4, 0.42, solids, map)) continue;
    seen.add(k);
    q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return seen;
}

for (const id of MAP_IDS) describe(MAPS[id].name, () => {
  const map = MAPS[id];
  const solids = map.layout.filter((p) => p.fixed && blocks(p, false) && p.look !== 'pad' && p.look !== 'med').map((p) => footprint(p));

  test('everything fits inside it, apart from everything else, and off the road', () => {
    assert.ok(map.layout.length < FIRST_LOOSE_ID, 'ids for new things start after the last of these');
    for (const [i, a] of map.layout.entries()) {
      const what = `${a.kind} at ${a.x}, ${a.y}`;
      // Something on a loop says where it goes, not where it is.
      if (a.wall || a.path?.loop) continue;
      if (a.size || map.tall) {
        assert.ok(a.x - (a.size?.w ?? 0) / 2 > -0.05 && a.y - (a.size?.d ?? 0) / 2 > -0.05 && a.x + (a.size?.w ?? 0) / 2 <= map.w && a.y + (a.size?.d ?? 0) / 2 <= map.d, what);
        continue;
      }
      const s = thingSpec(a.kind);
      const [w, d] = s.rect ? [s.rect.w / 2, s.rect.d / 2] : [s.radius, s.radius];
      assert.ok(a.x - w > -0.05 && a.y - d > -0.05 && a.x + w <= map.w && a.y + d <= map.d, what);
      assert.ok(a.y + d < ARENA.road.y0 + 0.05 || a.y - d > ARENA.road.y1 - 0.05, `${what} is in the road`);
      for (const b of map.layout.slice(i + 1)) {
        // Two things that roll can lean on each other.
        if (b.wall || b.size || (!a.fixed && !b.fixed)) continue;
        const t = thingSpec(b.kind);
        const [bw, bd] = t.rect ? [t.rect.w / 2, t.rect.d / 2] : [t.radius, t.radius];
        assert.ok(Math.abs(a.x - b.x) > w + bw || Math.abs(a.y - b.y) > d + bd, `${what} overlaps ${b.kind} at ${b.x}, ${b.y}`);
      }
    }
  });

  test('every arrival point is clear, and every corner can be walked to', () => {
    if (map.tall) {
      // More than one floor: ask the thing the bots ask.
      const ways = new Nav(planned(map.layout), map.layout, map);
      for (const [x, y, z = 0] of map.spawns) assert.ok(standable(solids, x, y, z, 0.42, map), `${x}, ${y}, ${z}`);
      const home = map.spawns[0]!;
      const lost = ways.spots.filter((p) => ways.far([home[0], home[1], home[2] ?? 0], p) === Infinity);
      assert.ok(lost.length < ways.spots.length * 0.03, `${lost.length} of ${ways.spots.length} spots cannot be reached: ${JSON.stringify(lost.slice(0, 12))}`);
      const stuck = ways.spots.filter((p) => ways.far(p, [home[0], home[1], home[2] ?? 0]) === Infinity && !lost.includes(p));
      // A room with the door shut is not a trap if there is a wall in it that gives, or a way through that is on no plan.
      const out = [...map.layout.filter((p) => p.gives && (p.gives.on === 'hit' || p.gives.on === 'stood')).map((p) => [p.x, p.y, p.z ?? 0, Math.max(p.size!.w, p.size!.d) / 2] as const), ...(map.gigs?.passages ?? []).map((q) => [...q.at, q.r] as const)];
      const trapped = stuck.filter((p) => !out.some(([x, y, z, r]) => ways.spots.some((q) => Math.hypot(q[0] - x, q[1] - y) < r + 0.8 && Math.abs(q[2] - z) < 1.3 && ways.far(p, q) < Infinity)));
      assert.equal(trapped.length, 0, `nowhere is a trap: ${JSON.stringify(trapped.slice(0, 12))}`);
      return;
    }
    const go = reachable(id);
    for (const [x, y] of map.spawns) {
      assert.ok(isFree(x, y, 0.42, solids, map), `${x}, ${y}`);
      assert.ok(go.has(`${Math.round(x * 4)},${Math.round(y * 4)}`) || go.has(`${Math.floor(x * 4)},${Math.floor(y * 4)}`), `${x}, ${y} is walled in`);
    }
    let open = 0;
    for (let i = 2; i < map.w * 4 - 2; i++) for (let j = 2; j < map.d * 4 - 2; j++) if (isFree(i / 4, j / 4, 0.42, solids, map)) open++;
    assert.ok(go.size > open * 0.97, `${open - go.size} of ${open} spots cannot be reached`);
  });

  test('nobody arrives in front of something that is coming', () => {
    for (const [x, y, z = 0] of map.spawns) {
      for (const p of map.layout) if (p.path && p.size) for (let t = 0; t < 1800; t += 3) {
        const m = along(p.path, t);
        const lo: number = (p.z ?? 0) + m.z;
        const hi: number = lo + p.size.h;
        assert.ok(z >= hi - 0.05 || z + 1.2 <= lo || Math.abs(p.x + m.x - x) > p.size.w / 2 + 0.42 || Math.abs(p.y + m.y - y) > p.size.d / 2 + 0.42, `${x}, ${y} is in the way of a ${p.look} at ${t}`);
      }
      for (const s of map.gigs?.spinners ?? []) assert.ok(Math.hypot(s.x - x, s.y - y) > s.r + 0.4 || z >= s.z + 0.45 || z + 1.2 <= s.z, `${x}, ${y} is under the ${s.look}`);
    }
  });

  test('eight bots play a whole round on it: fights, rings, taxis, and nobody outside the walls', () => {
    // Half as long again on the big ones: three knock-outs a minute among eight is a number that can be nought.
    const m = new Mayhem({ seconds: map.tall ? 90 : 60, slots: BIRD_IDS.map((_, i) => i), seed: 12, map: id });
    const bots = BIRD_IDS.map((_, i) => new Bot(i, makeRng(i + 5)));
    let snap = m.snapshot(true);
    let loot = snap.l ?? [];
    const seen = new Set<string>();
    const count: Record<string, number> = {};
    const turned = new Set<string>();
    const rings: Array<[number, number, number]> = [];
    while (!m.over) {
      const gear = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
      m.tick(new Map(bots.map((b, i) => [i, b.think(snap, loot, TICK_DT, gear, m.world.ways, toysOf(map))])));
      snap = m.snapshot(false);
      if (snap.l) loot = snap.l;
      for (const e of snap.e ?? []) {
        count[e.k] = (count[e.k] ?? 0) + 1;
        if (e.k === 'prize' && snap.w) rings.push([snap.w[1] / 100, snap.w[2] / 100, (snap.w[8] ?? 0) / 100]);
      }
      for (const t of m.world.things.values()) if (t.id >= FIRST_LOOSE_ID) turned.add(t.kind);
      for (const f of m.world.fighters.values()) {
        assert.ok(f.body.x > 0 && f.body.y > 0 && f.body.x < map.w + 15 && f.body.y < map.d + 15);
        if (m.tickCount % TICK_HZ === 0 && f.dead <= 0) seen.add(`${Math.floor(f.body.x / 3)},${Math.floor(f.body.y / 3)}`);
      }
      for (const [, x, y] of loot) assert.ok(x / 100 < map.w && y / 100 < map.d);
    }
    assert.ok((count.hit ?? 0) > 40, `${count.hit} hits`);
    // Five times the room is a lot of places not to be hit.
    assert.ok((count.kill ?? 0) >= (map.tall ? 1 : 3), `${count.kill} knock-outs`);
    // Who wins one is luck. That it lands somewhere people can get to is not.
    assert.ok(rings.length >= 1 || (count.capture ?? 0) >= 1, 'no ring came down');
    const [hx, hy, hz = 0] = map.spawns[0]!;
    if (m.world.ways) for (const at of rings) assert.ok(m.world.ways.far([hx, hy, hz], at) < Infinity, `a ring at ${at.join()} that nobody can reach`);
    // The horn alone proves nothing: a street with too much on it once had horns and no taxis.
    if (!map.shut) assert.ok((count.horn ?? 0) >= 3, 'horns');
    // Which of them turn up is luck. That there is always something else is not.
    const kinds = [...turned].filter((k) => WEAPON_IDS.includes(k as WeaponId));
    assert.ok(kinds.length >= 7, `only ${kinds.join(', ')}`);
    for (const k of ['can', ...(map.shut ? [] : ['taxi', 'van'])]) assert.ok(turned.has(k), `no ${k} all round`);
    assert.ok(seen.size > (map.w * map.d) / 9 / 3, `they saw ${seen.size} parts of it`);
  });
});

test('The Strip is The Corner with more round it: nothing that was there has moved', () => {
  assert.deepEqual(MAPS.strip.layout.slice(0, LAYOUT.length), LAYOUT);
  assert.ok(MAPS.strip.w * MAPS.strip.d > ARENA.w * ARENA.d * 2.4);
  for (const h of Object.values(HOMES)) assert.ok(h.x < ARENA.w && h.y < ARENA.d);
});

test('auto picks by how many came, and goes somewhere else every round', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 8].map((n) => chooseMap('auto', n)), ['corner', 'corner', 'corner', 'strip', 'strip', 'casino', 'casino']);
  assert.equal(chooseMap('strip', 2, 5), 'strip');
  assert.equal(chooseMap('corner', 8, 1), 'corner');
  for (const n of [2, 4, 8]) {
    const night = Array.from({ length: 10 }, (_, r) => chooseMap('auto', n, r));
    assert.equal(new Set(night).size, 10, night.join());
    assert.ok([10, 11, 12, 13].some((r) => chooseMap('auto', n, r) === night[0]), 'and round again');
  }
  // Between them, everywhere gets a turn. Except a greybox, which has to be asked for.
  const nights = new Set([2, 4, 8].flatMap((n) => Array.from({ length: 13 }, (_, r) => r).map((r) => chooseMap('auto', n, r))));
  assert.deepEqual([...nights].sort(), MAP_IDS.filter((id) => !MAPS[id].greybox).sort());
});

describe('The Roost District, upstairs', () => {
  const map = MAPS.district;
  const solids = map.layout.filter((p) => p.fixed && blocks(p, false)).map((p) => footprint(p));
  const nav = new Nav(solids, map.layout, map);
  const street = [8.4, 2.6, 0] as const;
  /** Everywhere worth being on top of. */
  const PLACES = {
    'the kitchen roof': [33, 3.6, 2.4], 'the garage, first floor': [19.4, 14.4, 2.4], 'the far side of it': [27.6, 16.8, 2.4], 'the garage roof': [24.4, 12.8, 4.8], 'the Perch': [37.4, 16.4, 4.8], 'half way up it': [35.4, 13, 2.4],
    'the market': [26, 24.8, 2.4], 'the building site': [36.4, 25.4, 2.4], 'the stage': [2, 28.4, 1.2],
  } as const;
  const kind = (s: (typeof solids)[number]) => map.layout.find((p) => p.size && p.x === s.x + (s.kind === 'rect' ? s.w / 2 : 0) && p.y === s.y + (s.kind === 'rect' ? s.d / 2 : 0) && (p.z ?? 0) === (s.z ?? 0))?.kind;

  test('there is a second way up to everywhere, whichever ramp you take away', () => {
    const ramps = solids.filter((s) => kind(s) === 'ramp');
    assert.ok(ramps.length >= 9, `${ramps.length} ramps`);
    for (const gone of ramps) {
      const without = new Nav(solids.filter((s) => s !== gone), map.layout, map, { nav, gone: [gone] });
      for (const [name, at] of Object.entries(PLACES)) assert.ok(without.far(street, at) < 200, `${name} without the ramp at ${gone.x}, ${gone.y}`);
    }
  });
  test('nowhere is far: from any arrival, the nearest way to a fight, a floor up and The Roost', () => {
    // Tiles on foot. An owl does about six a second.
    const far = (to: readonly [number, number, number]) => map.spawns.map(([x, y, z = 0]) => nav.far([x, y, z], to));
    for (const [name, at] of Object.entries(PLACES)) assert.ok(Math.max(...far(at)) < 66, `${name} is ${Math.max(...far(at)).toFixed(0)} away from somewhere`);
    assert.ok(Math.max(...far(street)) < 62, 'The Roost');
    for (const [x, y, z = 0] of map.spawns) {
      const next = Math.min(...map.spawns.filter((s) => s[0] !== x || s[1] !== y).map(([a, b, c = 0]) => nav.far([x, y, z], [a, b, c])));
      assert.ok(next < 16, `${x}, ${y} has nobody within ${next.toFixed(0)}`);
    }
  });
  test('taking a floor away changes only the routes near it, and gets the same answer as starting again', () => {
    const gone = solids.find((s) => kind(s) === 'scaffold')!;
    const left = solids.filter((s) => s !== gone);
    const [quick, slow] = [new Nav(left, map.layout, map, { nav, gone: [gone] }), new Nav(left, map.layout, map)];
    assert.deepEqual(quick.spots, slow.spots);
    const places = Object.values(PLACES).filter((p) => p !== PLACES['the building site']);
    for (const a of places) for (const b of places) assert.equal(quick.far(a, b), slow.far(a, b));
  });
  test('it grew out of The Strip: the shops are where they were', () => {
    for (const p of MAPS.strip.layout) if (p.kind === 'window' || p.kind === 'sign' || p.kind === 'fountain' || p.kind === 'bouncer') assert.ok(map.layout.some((q) => q.kind === p.kind && q.x === p.x && q.y === p.y), `${p.kind} at ${p.x}, ${p.y}`);
  });
});
