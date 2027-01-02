import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { GameServer } from '../../src/server/app.ts';
import { WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { PLAYTEST, ROSTER_OFF } from '../../src/shared/sim/ffa/trials.ts';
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

  test('every room starts with nothing on trial, and only the host can put something there', async () => {
    const [h, g] = (await party(srv.port, 2, { mode: 'ffa' })) as [SimClient, SimClient];
    assert.equal(h.room!.settings.trial, 'none');
    g.send({ t: 'settings', trial: 'heavy' });
    h.send({ t: 'settings', trial: 'sideways' } as never);
    await sleep(200);
    assert.equal(h.room!.settings.trial, 'none');
    // The one button, and what everybody is told about it.
    h.send({ t: 'settings', ...PLAYTEST, off: [...PLAYTEST.off] });
    await g.until(() => g.room!.settings.trial === PLAYTEST.trial, 'the playtest');
    const { roundSeconds: _r, humor: _h, ...rest } = g.room!.settings;
    assert.deepEqual(rest, { ...PLAYTEST, off: WEAPON_IDS.filter((id) => ROSTER_OFF.includes(id)) });
    h.send({ t: 'start' });
    await g.phase('playing');
    assert.equal(g.room!.map, 'deadletter');
    assert.equal(g.snaps.find((s) => s.full)!.m![0], 10);
    [h, g].forEach((c) => c.close());
  });

  test('the supply trial: only the host can ask for it, and everybody is told about eight platforms, again after a rematch', async () => {
    const [h, g] = (await party(srv.port, 2, { mode: 'ffa', map: 'deadletter' })) as [SimClient, SimClient];
    assert.equal(h.room!.settings.shelves, 'usual');
    g.send({ t: 'settings', shelves: 'both' });
    h.send({ t: 'settings', shelves: 'plenty' } as never);
    await sleep(200);
    assert.equal(h.room!.settings.shelves, 'usual');
    h.send({ t: 'settings', shelves: 'both' });
    await g.until(() => g.room!.settings.shelves === 'both', 'the trial');
    assert.equal(g.room!.spare, undefined, 'nothing is out until there is a round');
    h.send({ t: 'start' });
    for (const round of [1, 2]) {
      await Promise.all([h, g].map((c) => c.until(() => c.room!.round === round && c.room!.phase === 'playing', `round ${round}`, 20_000)));
      await Promise.all([h, g].map((c) => c.until(() => !!last(c, (s) => s.pd), 'platforms')));
      for (const c of [h, g]) {
        assert.equal(c.room!.spare, true);
        assert.equal(c.snaps.findLast((s) => s.full)!.pd!.length, 8);
      }
      if (round === 2) break;
      // Level at the whistle is sudden death, so somebody has to be ahead.
      const stops = [h, g].map((c) => c.autopilot());
      await h.until(() => h.room!.phase === 'results', 'the end', 75_000);
      stops.forEach((s) => s());
      assert.equal(g.room!.spare, true, 'the last round is still what is behind the results');
      h.send({ t: 'start' });
    }
    [h, g].forEach((c) => c.close());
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
