import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { FFA } from '../../src/shared/sim/ffa/rules.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';
import type { KillEvent, RoundEvent } from '../../src/shared/sim/round.ts';

const match = (o: Partial<ConstructorParameters<typeof FreeForAll>[0]> = {}) => new FreeForAll({ slots: [0, 1, 2], seed: 7, map: 'deadletter', humor: 'clean', ...o });
const run = (m: FreeForAll, secs: number, inputs: Record<number, Partial<Input>> = {}): RoundEvent[] => {
  const out: RoundEvent[] = [];
  for (let i = 0; i < secs * 30 && !m.over; i++) {
    m.tick(new Map(Object.entries(inputs).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }])));
    out.push(...(m.snapshot(false).e ?? []));
  }
  return out;
};
const put = (m: FreeForAll, slot: number, x: number, y: number, z = 1.9): Fighter => {
  const f = m.world.fighters.get(slot)!;
  Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0 });
  f.safe = 0;
  return f;
};
/** One of them finishes another, there and then, with something that needs no explaining. */
const finish = (m: FreeForAll, by: number, who: number) => {
  const { world } = m;
  const v = world.fighters.get(who)!;
  v.safe = 0;
  world.hurt(v, { amount: 999, kind: 'crack', cause: world.note('hit', 'magnum', by, -1, 'owl', who), dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: `t${world.tick}${by}` });
};
const back = (m: FreeForAll) => run(m, FFA.respawn + 0.2);
const score = (m: FreeForAll, slot: number) => m.scores().find((s) => s.slot === slot)!.score;

describe('free-for-all', () => {
  test('there is no money in it, and nothing that would have had any', () => {
    const m = match();
    const events = run(m, 40);
    const snap = m.snapshot(true);
    for (const k of ['l', 'w', 'v', 'h', 'c'] as const) assert.equal(snap[k], undefined, k);
    assert.ok(!events.some((e) => ['grab', 'prize', 'capture', 'van', 'lastcall', 'show', 'odd'].includes(e.k)));
    assert.deepEqual(snap.m, [20, 0]);
    assert.equal(snap.st!.length, 3);
  });

  test('one for an elimination, one off for your own, and helping is counted somewhere else', () => {
    const m = match();
    run(m, FFA.shield + 0.1);
    finish(m, 1, 0);
    assert.deepEqual([score(m, 1), score(m, 0)], [1, 0]);
    back(m);
    finish(m, 0, 0);
    assert.equal(score(m, 0), -1);
    const s = m.scores().find((x) => x.slot === 1)!;
    assert.deepEqual([s.kills, s.deaths, s.assists, s.streak], [1, 0, 0, 1]);
  });

  test('three seconds out, two of being left alone, and attacking gives that up', () => {
    const m = match();
    run(m, 2.2);
    finish(m, 1, 0);
    const f = m.world.fighters.get(0)!;
    run(m, FFA.respawn - 0.2);
    assert.ok(f.dead > 0);
    run(m, 0.3);
    assert.ok(f.dead === 0 && f.safe > 1.6 && f.hp === FFA.health && !f.hand);
    run(m, 0.3, { 0: { buttons: BUTTON.attack, aim: 0 } });
    assert.equal(f.safe, 0);
  });

  test('first to the limit, and it stops there', () => {
    const m = match({ limit: 3, slots: [0, 1] });
    run(m, 2.2);
    for (let i = 0; i < 3; i++) (finish(m, 0, 1), back(m));
    assert.ok(m.over && !m.sudden);
    assert.equal(m.scores()[0]!.slot, 0);
    assert.equal(m.highlights().every((h) => h.bonus === 0), true);
    assert.equal(score(m, 0), 3);
  });

  test('two of them level when time runs out settle it, and only for so long', () => {
    const m = match({ seconds: 12, slots: [0, 1, 2] });
    run(m, 2.2);
    (finish(m, 0, 2), back(m), finish(m, 1, 2));
    run(m, 9);
    assert.ok(!m.over && m.sudden && m.tickCount > 12 * 30);
    assert.deepEqual(m.snapshot(true).m, [20, 1]);
    finish(m, 1, 0);
    run(m, 0.1);
    assert.ok(m.over);
    assert.equal(m.leaders.join(), '1');
    const again = match({ seconds: 5, slots: [0, 1] });
    run(again, 200);
    assert.ok(again.over && Math.abs(again.tickCount - (5 + FFA.overtime) * 30) < 3, 'shared, in the end');
  });

  test('knocking the same owl out again is worth as much as the first time', () => {
    const m = match({ slots: [0, 1] });
    run(m, 2.2);
    for (let i = 0; i < 3; i++) (finish(m, 0, 1), back(m), run(m, 2.1));
    const v = m.world.fighters.get(1)!;
    const did = m.world.hurt(v, { amount: 50, kind: 'crack', cause: m.world.note('hit', 'magnum', 0, -1), dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'again' });
    assert.equal(did, 50);
  });

  test('over the fence is a point for whoever sent them', () => {
    const m = match();
    run(m, 2.2);
    const v = put(m, 0, 29.6, 28.2, 0.9);
    put(m, 1, 29.6, 26.9, 0.9);
    m.world.hurt(v, { amount: 24, kind: 'crack', cause: m.world.note('hit', 'bat', 1, -1, 'owl', 0), dx: 0, dy: 1, knock: 24, lift: 9, stun: 0.5, key: 'm1' });
    const kill = run(m, 5).find((e): e is KillEvent => e.k === 'kill')!;
    assert.deepEqual([kill.what, kill.by, kill.via], ['edge', 1, 'bat']);
    assert.equal(m.scores().find((s) => s.slot === 1)!.world, 1);
  });
});

describe('where everybody arrives', () => {
  const eyes = (f: Fighter) => [f.body.x, f.body.y, f.body.z + EYES] as const;
  test('the first places are drawn, different every match, and mostly out of sight', () => {
    const seen = new Set<string>();
    let [pairs, watched] = [0, 0];
    for (let seed = 1; seed <= 24; seed++) {
      const m = match({ seed, slots: [0, 1, 2, 3, 4, 5, 6, 7] });
      const all = [...m.world.fighters.values()];
      seen.add(all.map((f) => `${f.body.x},${f.body.y}`).join());
      for (const a of all) for (const b of all) if (a.slot < b.slot) {
        pairs++;
        assert.ok(Math.hypot(a.body.x - b.body.x, a.body.y - b.body.y, a.body.z - b.body.z) > 2.5);
        if (sees((x, y) => m.world.underfoot(x, y), eyes(a), eyes(b))) watched++;
      }
      for (const f of all) assert.ok(MAPS.deadletter.spawns.some((s) => s[0] === f.body.x && s[1] === f.body.y));
    }
    assert.equal(seen.size, 24);
    assert.ok(watched / pairs < 0.16, `${watched} of ${pairs} pairs can see each other`);
  });

  test('nobody comes back on top of anybody, or into something that is about to go off', () => {
    const m = match({ slots: [0, 1, 2, 3, 4, 5] });
    run(m, 2.2);
    for (let i = 0; i < 40; i++) {
      const who = i % 6;
      finish(m, (who + 1) % 6, who);
      run(m, FFA.respawn + 0.05);
      const f = m.world.fighters.get(who)!;
      const near = Math.min(...m.world.living().filter((o) => o !== f).map((o) => Math.hypot(o.body.x - f.body.x, o.body.y - f.body.y) + Math.abs(o.body.z - f.body.z)));
      assert.ok(near > 4, `${near.toFixed(1)} tiles away`);
    }
  });
});
