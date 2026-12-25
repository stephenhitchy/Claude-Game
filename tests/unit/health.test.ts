import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { StageSource } from '../../src/client/stageTypes.ts';
import { KillCam, type OutCard } from '../../src/client/reel.ts';
import { Tape } from '../../src/client/replay.ts';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/protocol.ts';
import { ARENA } from '../../src/shared/sim/arena.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { SNACKS } from '../../src/shared/sim/chaos/food.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { HEALTH, RESPAWN } from '../../src/shared/sim/chaos/settings.ts';
import { WEAPONS } from '../../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { KillEvent } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

const real = (o: ConstructorParameters<typeof Street>[0] = {}) => new Street({ real: true, ...o });

describe('a lot of health', () => {
  test('no single swing, shot or shove takes more than a third of it', () => {
    for (const w of Object.values(WEAPONS)) assert.ok((w.damage ?? 0) <= HEALTH / 3, `${w.name} does ${w.damage}`);
  });
  test('a knock-out lasts ten seconds, and then you have all of it back', () => {
    const s = real();
    s.put(0, 8, 8, 1);
    s.put(1, 7, 8);
    s.click(1, 0, 'attack', 0.5);
    assert.ok(s.owl(0).dead > 0);
    s.run(RESPAWN - 1);
    assert.ok(s.owl(0).dead > 0, 'not yet');
    s.run(1.2);
    assert.equal(s.owl(0).dead, 0);
    assert.equal(s.owl(0).hp, HEALTH);
  });
  test('going over the edge costs a lot, washes you up somewhere else, and is only the end if you were nearly finished', () => {
    const off = (hp: number) => {
      const s = real();
      const f = s.put(0, ARENA.w - 1, 6.4, hp, 1.5);
      Object.assign(f.body, { vx: 19, vz: 9, stun: 2 });
      s.run(1.4);
      return { s, f };
    };
    const { s, f } = off(100);
    assert.ok(s.of('fx').some((e) => e.id === 'over'));
    assert.equal(s.kill(0), undefined);
    assert.ok(f.hp < HEALTH - 100 && f.hp >= HEALTH - 130, `${f.hp} left`);
    s.run(4);
    assert.ok(f.dead <= 0 && f.body.x < ARENA.w, 'back on the street');
    assert.equal(off(20).s.kill(0)?.what, 'edge');
  });
});

test('being knocked off a roof hurts, whoever did it gets the blame, and jumping off is free', () => {
  const s = real({ map: 'district' });
  const from = (shoved: boolean) => {
    s.events.length = 0;
    const f = s.put(0, 27, 20, 100, 4.8);
    s.run(0.1);
    Object.assign(f.body, { vy: 5, vz: 4, hop: !shoved, stun: shoved ? 0.8 : 0 });
    if (shoved) f.thrown = s.w.causes.add('hit', 'pan', 1, -1, s.w.tick);
    s.run(2.2);
    return f;
  };
  assert.equal(from(false).hp, HEALTH);
  const f = from(true);
  assert.ok(f.body.z < 0.1, `landed at ${f.body.z}`);
  assert.ok(f.hp <= HEALTH - 55 && f.hp > HEALTH - 90, `${f.hp} left`);
  assert.ok(s.owl(1).stats.dealt > 50);
});

describe('food', () => {
  test('every street has several slices and one whole pizza, all of them somewhere you can stand', () => {
    for (const map of Object.values(MAPS)) {
      assert.ok(map.food.length >= 4 && map.feast, map.id);
      const s = real({ map: map.id });
      for (const [x, y, z = 0] of [...map.food, map.feast]) {
        const f = s.put(0, x, y, 40, z);
        s.run(0.2);
        assert.ok(Math.hypot(f.body.x - x, f.body.y - y) < 0.4 && Math.abs(f.body.z - z) < 0.3, `${map.id}: pushed off ${x},${y},${z} to ${f.body.x.toFixed(1)},${f.body.y.toFixed(1)},${f.body.z.toFixed(1)}`);
      }
    }
  });
  test('it heals the hurt, is no use to anybody who is fine, and comes back on a clock', () => {
    const s = real();
    const [x, y, z = 0] = MAPS.corner.food[0]!;
    const f = s.put(0, x, y, 100, z);
    s.run(0.3);
    assert.equal(s.of('ate').length, 0, 'full');
    f.hp = 90;
    s.run(0.3);
    assert.equal(f.hp, 90 + SNACKS[0].heal);
    assert.equal(s.of('ate').length, 1);
    s.run(SNACKS[0].back - 1);
    assert.equal(s.of('ate').length, 1, 'gone for now');
    s.run(1.5);
    assert.equal(s.of('ate').length, 2);
    f.hp = HEALTH - 10;
    s.run(SNACKS[0].back + 1);
    assert.equal(f.hp, HEALTH, 'never more than all of it');
  });
  test('the whole pizza turns up later and mends everything', () => {
    const s = real();
    const [x, y, z = 0] = MAPS.corner.feast!;
    // The van comes through here, and would settle it.
    (s.m as unknown as { vanNext: boolean }).vanNext = false;
    s.run(SNACKS[1].first - 1);
    const f = s.put(0, x, y, 10, z);
    s.run(0.5);
    assert.ok(f.hp < HEALTH);
    s.run(1);
    assert.equal(f.hp, HEALTH);
  });
  test('a broken vending machine spills some, and it does not keep', () => {
    const s = real();
    const before = s.m.snapshot(true).f!.length;
    const t = s.find('vending');
    s.w.punish(t, 999, -1);
    s.run(0.2);
    assert.ok(s.m.snapshot(true).f!.length > before);
    s.run(24);
    assert.equal(s.m.snapshot(true).f!.length, before);
  });
});

describe('kill cam', () => {
  const kills: Array<{ k: number; e: KillEvent }> = [];
  const tape = new Tape();
  const slots = [0, 1, 2, 3, 4, 5];
  const m = new Mayhem({ seconds: 60, slots, seed: 5, map: 'corner', humor: 'clean' });
  const bots = slots.map((i) => new Bot(i, makeRng(155 + i)));
  let loot: NonNullable<Snapshot['l']> = [];
  const send = (full: boolean) => {
    const snap = JSON.parse(JSON.stringify({ t: 'snap', r: 1, k: m.tickCount, n: 5000 + (m.tickCount * 1000) / TICK_HZ, ...m.snapshot(full), ...(full ? { full: 1 } : {}) })) as Snapshot;
    tape.add(snap);
    loot = snap.l ?? loot;
    for (const e of snap.e ?? []) if (e.k === 'kill') kills.push({ k: m.tickCount, e });
    return snap;
  };
  let seen = send(true);
  while (!m.over) {
    m.tick(new Map(bots.map((b, i) => [i, b.think({ p: seen.p, q: seen.q!, w: seen.w }, loot, TICK_DT, [], m.world.ways)])));
    if (m.tickCount % 2 === 0) seen = send(false);
  }
  const live = { scene: 'arena' } as StageSource;
  /** Watch one the way a browser does, sixty times a second. */
  const watch = (cam: KillCam, scenes: Array<OutCard['scene'] | null>, e: KillEvent) => {
    const at: Record<string, number> = {};
    let dead = false;
    for (let t = 0; t < RESPAWN; t += 1 / 60) {
      cam.step(1 / 60, RESPAWN - t);
      const scene = scenes.at(-1)!;
      at[scene] ??= t;
      const src = cam.source(live);
      assert.deepEqual(src.film?.who, [e.p, e.by === e.p ? -1 : e.by]);
      if (scene === 'film') {
        const o = src.world!().owls.find((q) => q.slot === e.p);
        assert.ok(o, 'you are in it');
        // Not the time before, if there was one.
        if (t - at.film! > 4) dead ||= o.dead > 0;
      }
    }
    return { at, dead };
  };

  test('there were some knock-outs to film', () => assert.ok(kills.length >= 3, `${kills.length}`));
  test('down, then how it happened, then back, and it all fits into the ten seconds', () => {
    let filmed = 0;
    for (const { k, e } of kills) {
      if (k > m.tickCount - 40 || k < 120) continue;
      // Only what had arrived by then, or it would be filming the future.
      const scenes: Array<OutCard['scene'] | null> = [];
      const cam = new KillCam(tape, MAPS.corner, e, false, { events: () => {}, card: (c) => scenes.push(c?.scene ?? null) });
      tape.fell = () => k;
      const { at, dead } = watch(cam, scenes, e);
      assert.deepEqual(scenes, ['down', 'film', 'back']);
      assert.ok(at.film! >= 2 && at.back! - at.film! > 5 && at.back! < RESPAWN - 0.8, JSON.stringify(at));
      assert.ok(dead, 'the film got as far as the knock-out');
      cam.step(1 / 60, null);
      assert.equal(scenes.at(-1), null, 'up again, so no more of that');
      assert.ok(cam.done);
      filmed++;
    }
    assert.ok(filmed >= 2, `${filmed} films`);
  });
  test('with nothing on the tape you see the street until you are up', () => {
    const scenes: Array<OutCard['scene'] | null> = [];
    const e = kills[0]!.e;
    const cam = new KillCam(new Tape(), MAPS.corner, e, false, { events: () => {}, card: (c) => scenes.push(c?.scene ?? null) });
    watch(cam, scenes, e);
    assert.deepEqual(scenes, ['down', 'back']);
    assert.equal(cam.filming, false);
  });
  test('if the server never says how long, it gives up instead of holding you there', () => {
    const scenes: Array<OutCard['scene'] | null> = [];
    const cam = new KillCam(tape, MAPS.corner, kills[0]!.e, false, { events: () => {}, card: (c) => scenes.push(c?.scene ?? null) });
    for (let i = 0; i < 60; i++) cam.step(1 / 60, null);
    assert.deepEqual(scenes, ['down', null]);
  });
});
