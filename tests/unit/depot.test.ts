import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { chorus, marks, nowMap } from '../../src/client/gigs.ts';
import { ThingStore } from '../../src/client/net/things.ts';
import { CARGO, LOAD_SIZE } from '../../src/shared/sim/chaos/cargo.ts';
import { BELT, C, F, LOOP, M, S, W } from '../../src/shared/sim/chaos/deadletter.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import type { KillEvent, RoundEvent } from '../../src/shared/sim/round.ts';
import type { RectSolid } from '../../src/shared/sim/arena.ts';

const map = MAPS.deadletter;
const open = (slots = [0, 1]) => {
  const m = new FreeForAll({ slots, seed: 5, map: 'deadletter', humor: 'clean' });
  const store = new ThingStore();
  store.reset(map);
  const s = m.snapshot(true);
  store.apply(s.o ?? [], [], 0, true, 0);
  const events: RoundEvent[] = [];
  /** Runs it, and keeps a client up to date the way the wire would: every other tick. */
  const run = (secs: number, inputs: Record<number, Partial<Input>> = {}, each?: () => void) => {
    for (let i = 0; i < Math.round(secs * 30); i++) {
      m.tick(new Map(Object.entries(inputs).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }])));
      if (m.tickCount % 2 === 0) {
        const n = m.snapshot(false);
        if (n.ln) store.line = { shift: n.ln[0], at: n.ln[1], dir: n.ln[2] < 0 ? -1 : 1 };
        store.apply(n.o ?? [], n.gone ?? [], m.tickCount * 33.3, false, m.tickCount);
        events.push(...(n.e ?? []));
      }
      each?.();
    }
  };
  return { m, store, run, events };
};
const put = (m: FreeForAll, slot: number, x: number, y: number, z: number): Fighter => {
  const f = m.world.fighters.get(slot)!;
  Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0 });
  f.safe = 0;
  return f;
};
const pull = (m: FreeForAll, name: string, by: number) => m.world.machines.works.pull(name, m.world.note('press', 'lever', by, -1));
const parcels = (list: readonly unknown[]) => (list as RectSolid[]).filter((s) => s.w === 1.2 && s.d === 1.2);

describe('the sorter', () => {
  test('parcels go round with the belts, and back again when somebody turns them round', () => {
    const { m, run } = open();
    const at = () => parcels(m.world.solids).map((s) => [s.x + 0.6, s.y + 0.6] as const);
    run(1);
    // Half a second down a straight is half a second's worth of belt. Round a corner it is less.
    const from = at();
    run(0.5);
    const far = at().map(([x, y], i) => Math.hypot(x - from[i]![0], y - from[i]![1]));
    assert.ok(Math.abs(Math.max(...far) - BELT / 2) < 0.02 && Math.min(...far) > 1);
    for (const [x, y] of at()) assert.ok(LOOP.some(([lx, ly]) => Math.abs(lx - x) < 0.02 || Math.abs(ly - y) < 0.02), 'on the line');
    pull(m, 'sorter', 0);
    run(2);
    const before = at();
    run(1 / 30);
    const after = at();
    const [k] = parcels(m.world.solids);
    assert.ok(Math.hypot(k!.vel!.x, k!.vel!.y) > 3.3);
    // Which way it says it is going is the way it went.
    assert.ok((after[0]![0] - before[0]![0]) * k!.vel!.x + (after[0]![1] - before[0]![1]) * k!.vel!.y > 0);
    run(8);
    assert.equal(m.world.line!.dir, 1, 'and it remembers which way it goes');
  });

  test('every screen has them where the server has them, whichever way they are going', () => {
    const { m, store, run } = open();
    const worst = { d: 0 };
    const same = () => {
      if (m.tickCount % 2) return;
      const [here, there] = [parcels(m.world.solids), parcels(store.moving(m.tickCount))];
      assert.equal(here.length, there.length);
      here.forEach((s, i) => (worst.d = Math.max(worst.d, Math.hypot(s.x - there[i]!.x, s.y - there[i]!.y))));
    };
    run(2, {}, same);
    pull(m, 'sorter', 0);
    // The news travels a tick or two behind the belt, so right at the turn they may differ by that much.
    run(12, {}, same);
    pull(m, 'sorter', 1);
    run(9, {}, same);
    assert.ok(worst.d < 0.4, `${worst.d.toFixed(2)} tiles apart at worst`);
    worst.d = 0;
    run(3, {}, same);
    assert.ok(worst.d < 1e-6, 'and exactly right once it has');
  });

  test('a belt carries whoever is on it, and so does a parcel, and nobody can walk through one', () => {
    const { m, run } = open();
    const f = put(m, 0, 13, 18, 2.18);
    run(0.6);
    assert.ok(f.body.x < 12.6 || f.body.y < 17.9, 'carried');
    const p = parcels(m.world.solids)[0]!;
    const rider = put(m, 1, p.x + 0.6, p.y + 0.6, p.z! + p.h! + 0.01);
    run(1.2);
    assert.ok(rider.body.z > 3.5, 'still up there');
    const q = parcels(m.world.solids)[0]!;
    assert.ok(Math.hypot(rider.body.x - q.x - 0.6, rider.body.y - q.y - 0.6) < 0.5, 'and still on it');
  });

  test('one lever says one thing, by the side nearest whoever is looking, and all four sides turn their arrows round', () => {
    const { m, run, events } = open();
    run(1);
    const way = () => marks(nowMap(map, [...m.world.things.values()].map((t) => ({ id: t.id, broken: t.broken }))), m.tickCount, 400).filter((q) => Math.abs(q.z - S) < 0.3);
    // Away from the corners, which belong to one side or the other.
    const side = (q: { x: number; y: number }) => (q.x > 13 && q.x < 22 ? (q.y < 14 ? 'north' : 'south') : q.y > 13 && q.y < 17 ? (q.x < 14 ? 'west' : 'east') : '');
    const ways = () => new Map(way().map((q) => [side(q), q.a] as const).filter(([k]) => k));
    const before = ways();
    pull(m, 'sorter', 0);
    run(2);
    for (const s of [0, 1]) {
      const all = events.filter((e) => e.k === 'gig' && e.id === 'works' && e.s === s);
      assert.equal(all.length, 4, 'the rules say it four times, once for each side');
      const said = (me: { x: number; y: number } | null) => all.filter((e) => !chorus(all, 'deadletter', me).has(e)) as Array<Extract<RoundEvent, { k: 'gig' }>>;
      const [north, south] = [said({ x: 17, y: 9 }), said({ x: 19, y: 21 })];
      assert.deepEqual([north.length, south.length, said(null).length], [1, 1, 1]);
      assert.ok(north[0]!.y < 1300 && south[0]!.y > 1700, 'on your side of it');
      assert.equal(chorus(all, 'yard', null).size, 0, 'and nothing is any different anywhere else');
    }
    const after = ways();
    assert.equal(before.size, 4);
    for (const [k, a] of before) assert.ok(Math.abs(Math.abs(Math.atan2(Math.sin(after.get(k)! - a), Math.cos(after.get(k)! - a))) - Math.PI) < 0.01, `${k} is the other way round`);
  });

  test('sent the wrong way by somebody, it is their belt', () => {
    const { m, run } = open();
    const f = put(m, 0, 18, 18, 2.18);
    run(0.2);
    pull(m, 'sorter', 1);
    run(1.1);
    assert.ok(f.body.stun === 0);
    const cause = m.world.machines.works.turned(f);
    assert.equal(m.world.causes.credit(cause), 1);
  });
});

describe('the load', () => {
  test('squeals, comes down on whoever stayed, and it was whoever pulled the lever', () => {
    const { m, run, events } = open();
    const under = put(m, 0, 17.5, 15, W);
    pull(m, 'load', 1);
    run(CARGO.creak - 0.1);
    assert.equal(under.hp, 300, 'there is time to leave');
    run(1);
    assert.ok(under.hp <= 170 && under.hp > 0, `it hurts (${under.hp}) and it is not the end of you by itself`);
    assert.equal(m.world.machines.cargo!.mood, 'lie');
    const s = m.world.machines.cargo!.solid()!;
    assert.ok(under.body.x < s.x || under.body.x > s.x + s.w || under.body.y < s.y || under.body.y > s.y + s.d, 'and nobody is inside it');
    assert.ok(events.some((e) => e.k === 'gig' && e.id === 'load' && e.s === 0) && events.some((e) => e.k === 'gig' && e.id === 'load' && e.s === 1));
    under.hp = 40;
    run(12);
    put(m, 0, 17.5, 15, W);
    pull(m, 'load', 1);
    run(2);
    const kill = events.filter((e): e is KillEvent => e.k === 'kill').at(-1);
    assert.ok(!kill || kill.by === 1);
  });

  test('is something to stand on when it is down, and a way up when it goes', () => {
    const { m, store, run } = open();
    pull(m, 'load', 1);
    run(2);
    const f = put(m, 0, 17.5, 15.4, m.world.machines.cargo!.z + LOAD_SIZE.h + 0.01);
    run(1);
    assert.ok(Math.abs(f.body.z - (m.world.machines.cargo!.z + LOAD_SIZE.h)) < 0.05);
    const low = f.body.z;
    run(12);
    assert.ok(f.body.z > low + 3, 'going up');
    assert.equal(m.world.machines.cargo!.mood, 'up');
    assert.ok(Math.abs(f.body.z - C) < 0.05, 'level with the crane walk');
    // And the client has it in the same place.
    const top = store.moving(m.tickCount).find((s) => s.kind === 'rect' && s.w === LOAD_SIZE.w)!;
    assert.ok(Math.abs(top.z! + top.h! - C) < 0.05);
  });

  test('swinging from its hook it is in nobody\'s way downstairs', () => {
    const { m } = open();
    assert.ok(m.world.clear(17.5, 15, 0.4, W));
  });
});

test('the lift in hand sorting comes up through the floor of Control with whoever is on it', () => {
  const { m, run } = open();
  let best = 0;
  const f = put(m, 0, 14.75, 1.8, F + 0.2);
  // Wherever it is just now, wait for it at the bottom.
  for (let i = 0; i < 30 && best < M - 0.1; i++) {
    if (f.body.z < F + 0.3 && Math.abs(f.body.x - 14.75) > 1.1) put(m, 0, 14.75, 1.8, F + 0.2);
    run(0.5);
    best = Math.max(best, f.body.z);
  }
  assert.ok(best >= M - 0.05, `got to ${best.toFixed(2)}`);
});

describe('floors, walls and glass', () => {
  /** Slot 0 at `from` does its worst with that, at slot 1 at `to`. How much it hurt. */
  const attack = (weapon: 'magnum' | 'maul' | 'wing' | 'mic', from: readonly [number, number, number], to: readonly [number, number, number], secs = 1.6): number => {
    const { m, run } = open();
    m.world.things.forEach((t) => t.spec.weapon || t.fixed || m.world.remove(t));
    const [a, b] = [put(m, 0, ...from), put(m, 1, ...to)];
    if (weapon !== 'wing') a.hand = { id: weapon, charges: 9, mut: 'none' };
    const aim = Math.atan2(to[1] - from[1], to[0] - from[0]), before = b.hp;
    let i = 0;
    run(secs, {}, () => (put(m, 0, ...from), put(m, 1, ...to), m.tick(new Map([[0, { x: 0, y: 0, dash: false, aim, pitch: Math.atan2(to[2] - from[2], Math.hypot(to[0] - from[0], to[1] - from[1])), buttons: i++ % 6 < 3 ? 1 : 0 }]]))));
    return before - b.hp;
  };

  test('what works in the open does not work through a floor', () => {
    for (const w of ['wing', 'maul', 'mic'] as const) {
      assert.ok(attack(w, [11, 21.5, F], [12.3, 21.5, F]) > 0, `${w}, side by side in the hall`);
      assert.equal(attack(w, [11, 2.5, M], [12.2, 2.5, F]), 0, `${w}, Control on to hand sorting`);
      assert.equal(attack(w, [11, 2.5, F], [12.2, 2.5, M]), 0, `${w}, hand sorting up into Control`);
      assert.equal(attack(w, [17.5, 18, S], [17.5, 19.2, 0]), 0, `${w}, off the sorter into the trench under it`);
    }
  });

  test('a shot stops at a wall, and goes through a doorway and over a rail', () => {
    assert.ok(attack('magnum', [6.4, 9.8, F], [10, 9.8, F]) > 0, 'workshop to hall, through the door');
    assert.equal(attack('magnum', [6.4, 12.6, F], [9.6, 12.6, F]), 0, 'workshop to hall, through the wall');
    assert.ok(attack('magnum', [7.6, 16.5, M], [13.5, 20, F]) > 0, 'west gallery down into the hall');
    assert.equal(attack('magnum', [4, 25.5, F], [2.2, 21, F]), 0, 'out of the trailer, through the outside wall');
  });

  test('a bang downstairs is only felt downstairs', () => {
    const { m, run } = open([0, 1, 2]);
    const [near, above, under] = [put(m, 0, 12, 2.6, F), put(m, 1, 12, 2.6, M), put(m, 2, 17.5, 18, 0)];
    m.world.addBlast(12.6, 2.6, 3, 40, m.world.note('blast', 'comet', -1, -1), 'duck', F);
    m.world.addBlast(17.5, 18, 3, 40, m.world.note('blast', 'comet', -1, -1), 'duck', S);
    run(0.2);
    assert.ok(near.hp < 300, 'next to it');
    assert.equal(above.hp, 300, 'upstairs of it');
    assert.equal(under.hp, 300, 'in the trench under the sorter');
  });
});

test('nothing to hide behind is between a chest and a head', () => {
  // An owl is hit up to 1.3 and drawn up to 2.0. Cover in between shows a head that cannot be shot. One crate is a step up the lockers.
  const flat = map.layout.filter((p) => p.look === 'grey' && p.size && !p.slope && p.paint !== '#858c92' && !p.gives);
  for (const p of flat) {
    const tall = p.size!.h;
    if (p.kind === 'lift' || p.size!.w > 5 || p.size!.d > 5 || tall < 0.3) continue;
    assert.ok(tall <= 0.61 || tall >= 1.6 || Math.abs(tall - 0.95) < 0.01, `${p.x},${p.y} is ${tall.toFixed(2)} tall`);
  }
});
