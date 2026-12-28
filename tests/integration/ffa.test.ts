import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { GameServer } from '../../src/server/app.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { party, SimClient, sleep, testServer } from '../helpers/client.ts';

let srv: GameServer;
before(async () => {
  srv = await testServer({ forceRoundSeconds: 5, msgRate: 200, msgBurst: 400 });
});
after(() => srv.close());

const heard = (c: SimClient): RoundEvent[] => c.snaps.flatMap((s) => s.e ?? []);
const last = <T,>(c: SimClient, read: (s: SimClient['snaps'][number]) => T | undefined): T | undefined => c.snaps.findLast((s) => read(s) !== undefined && read(s) !== null) && read(c.snaps.findLast((s) => read(s) !== undefined)!);

describe('Free-for-all over the network', () => {
  for (const n of [2, 8]) test(`${n} players on Dead Letter: the same match on every screen, and no money in it`, async () => {
    const cs = await party(srv.port, n, { mode: 'ffa', map: 'deadletter', limit: 10, match: 180 });
    const h = cs[0]!;
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    assert.equal(h.room!.map, 'deadletter');
    const stops = cs.map((c) => c.autopilot());
    // Level when time runs out is sudden death, and that can go on for a minute. One way or the other it gets there.
    await Promise.all(cs.map((c) => c.until(() => c.room!.phase === 'results' || (last(c, (s) => s.m)?.[1] ?? 0) === 1, 'the end, or sudden death', 12_000)));
    for (const c of cs) {
      assert.deepEqual(c.snaps.find((s) => s.full)!.m, [10, 0], 'everybody knows what it takes');
      assert.ok(c.snaps.every((s) => !s.l && !s.w && !s.v && !s.h));
      assert.equal(last(c, (s) => s.st)!.length, n);
    }
    assert.equal(new Set(cs.map((c) => JSON.stringify(heard(c).filter((e) => e.k === 'kill')))).size, 1);
    // First places were drawn, and nobody was put down on anybody.
    const first = h.snaps.find((s) => s.p.length === n)!.p;
    for (const a of first) for (const b of first) if (a[0] < b[0]) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > 100);
    stops.forEach((s) => s());
    cs.forEach((c) => c.close());
  });

  test('somebody who comes in half way knows the score, the limit and which way the belts are going', async () => {
    const cs = await party(srv.port, 3, { mode: 'ffa', map: 'deadletter' });
    const [h] = cs as [SimClient];
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    await sleep(900);
    const late = await SimClient.open(srv.port, 'Late');
    await late.join(h.room!.code);
    await late.until(() => late.snaps.length > 3, 'snapshots');
    const full = late.snaps.find((s) => s.full)!;
    assert.deepEqual(full.m, [20, 0]);
    assert.ok(full.st!.length >= 3);
    assert.ok(full.o!.some((r) => r[0] === 296), 'and where the load is');
    [...cs, late].forEach((c) => c.close());
  });

  test('a client cannot ask for a limit that is not on the list', async () => {
    const [h] = (await party(srv.port, 1, { mode: 'ffa' })) as [SimClient];
    h.send({ t: 'settings', limit: 1 } as never);
    await sleep(200);
    assert.equal(h.room!.settings.limit, 20);
    h.send({ t: 'settings', hits: 1.25 });
    await h.until(() => h.room!.settings.hits === 1.25, 'harder hits');
    h.close();
  });
});
