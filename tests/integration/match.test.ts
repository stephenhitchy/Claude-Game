import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { GameServer } from '../../src/server/app.ts';
import { RUN_SPEED } from '../../src/shared/sim/movement.ts';
import { party, serverFor, SimClient, sleep, testServer } from '../helpers/client.ts';

let srv: GameServer;
before(async () => {
  srv = await testServer();
});
after(() => srv.close());

/** Send wandering input at the real client rate until stopped. */
const wander = (c: SimClient, i: number) => {
  const t = setInterval(() => {
    const k = Date.now() / 400 + i * 1.7;
    c.input(Math.cos(k), Math.sin(k * 0.7), Math.random() < 0.05);
  }, 33);
  t.unref();
  return () => clearInterval(t);
};

for (const n of [2, 4, 8]) {
  test(`a full match with ${n} players: lobby, countdown, play, results, lobby`, async () => {
    const cs = await party(srv.port, n);
    const h = cs[0]!;
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('countdown')));
    // Everyone counts down to the same instant on the server's clock.
    assert.equal(new Set(cs.map((c) => c.room!.startsAt)).size, 1);
    const startsAt = h.room!.startsAt!;
    await Promise.all(cs.map((c) => c.until(() => c.snaps.length > 0, 'opening snapshot')));
    assert.equal(h.snaps[0]!.p.length, n);

    const stops = cs.map(wander);
    await Promise.all(cs.map((c) => c.phase('playing')));
    assert.ok(Date.now() >= startsAt, 'nobody starts early');
    assert.ok(Date.now() - startsAt < 200, `started ${Date.now() - startsAt}ms late`);
    await Promise.all(cs.map((c) => c.phase('results')));
    stops.forEach((s) => s());

    // Every screen agrees, and the winner matches the scores.
    const results = cs.map((c) => JSON.stringify(c.room!.results));
    assert.equal(new Set(results).size, 1);
    const { rows, winners } = h.room!.results!;
    assert.equal(rows.length, n);
    const top = Math.max(...rows.map((r) => r.score));
    assert.deepEqual(winners.toSorted(), (top > 0 ? rows.filter((r) => r.score === top) : []).map((r) => r.id).toSorted());
    assert.deepEqual(rows.map((r) => r.score), rows.map((r) => r.score).toSorted((a, b) => b - a));
    for (const p of h.room!.players) assert.equal(p.wins, winners.includes(p.id) ? 1 : 0);

    // Everybody saw everybody move.
    for (const c of cs) {
      for (const p of h.room!.players) {
        const xs = c.snaps.map((s) => s.p.find((r) => r[0] === p.slot)?.[1]);
        assert.ok(new Set(xs).size > 5, `${c.name} never saw ${p.name} move`);
      }
    }

    h.send({ t: 'lobby' });
    await Promise.all(cs.map((c) => c.phase('lobby')));
    assert.ok(h.room!.players.every((p) => !p.ready));
    cs.forEach((c) => c.close());
  });
}

describe('the server decides', () => {
  test('sending inputs ten times faster does not make you faster', async (t) => {
    const s = await serverFor(t, { forceRoundSeconds: 4, msgRate: 1000, msgBurst: 2000 });
    const [h, g] = (await party(s.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await g.phase('playing');
    // Slot 1 starts at the far corner; run toward -y along open sidewalk.
    const pos = () => g.row()!;
    const [x0, y0, k0] = [pos()[1], pos()[2], g.snaps.at(-1)!.k];
    for (let i = 0; i < 30; i++) {
      for (let j = 0; j < 10; j++) g.input(0, -1);
      await sleep(33);
    }
    const secs = (g.snaps.at(-1)!.k - k0) / 30;
    const tiles = Math.hypot(pos()[1] - x0, pos()[2] - y0) / 100;
    assert.ok(secs > 0.5);
    assert.ok(tiles <= RUN_SPEED * secs + 0.3, `${tiles} tiles in ${secs}s`);
    [h, g].forEach((c) => c.close());
  });

  test('claims about position and score are rejected outright', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await g.phase('playing');
    g.send({ t: 'input', s: 1, x: 0, y: 0, d: 0, px: 100, py: 100 });
    g.send({ t: 'score', value: 500 });
    await g.until(() => g.log.filter((m) => m.t === 'error').length === 2, 'both rejected');
    await g.phase('results');
    assert.ok(g.room!.results!.rows.every((r) => r.score < 30));
    [h, g].forEach((c) => c.close());
  });

  test('inputs sent during the countdown do nothing', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await g.phase('countdown');
    await g.until(() => g.row(), 'row');
    const x = g.row()![1];
    for (let i = 0; i < 6; i++) g.input(-1, 0);
    await g.phase('playing');
    await g.until(() => g.snaps.some((s) => s.k >= 2), 'first tick');
    assert.equal(g.snaps.find((s) => s.k >= 2)!.p.find((r) => r[0] === g.me!.slot)![1], x);
    [h, g].forEach((c) => c.close());
  });
});

describe('joining and leaving mid-round', () => {
  test('a latecomer drops straight into the round', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await h.phase('playing');
    const late = await SimClient.open(srv.port, 'Late');
    await late.join(h.room!.code);
    await late.until(() => late.snaps[0]?.full && late.row(), 'full snapshot');
    await h.until(() => h.row(late.me!.slot), 'latecomer visible');
    await late.phase('results');
    assert.equal(late.room!.results!.rows.length, 3);
    [h, g, late].forEach((c) => c.close());
  });

  test('if everyone else quits, the round still finishes', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await h.phase('playing');
    h.send({ t: 'leave' });
    await g.phase('results');
    assert.equal(g.room!.hostId, g.you);
    assert.equal(g.room!.results!.rows.length, 1);
    g.send({ t: 'start' });
    await g.until(() => g.room!.phase === 'countdown' && g.room!.round === 2, 'solo rematch');
    [h, g].forEach((c) => c.close());
  });
});

test('a match works over a slow, jittery connection', async () => {
  const cs = await party(srv.port, 4);
  cs.forEach((c, i) => {
    c.lag = 40 + i * 40;
    c.jitter = 60;
  });
  cs[0]!.send({ t: 'start' });
  const stops = cs.map(wander);
  await Promise.all(cs.map((c) => c.phase('results')));
  stops.forEach((s) => s());
  assert.equal(new Set(cs.map((c) => JSON.stringify(c.room!.results))).size, 1);
  for (const c of cs) {
    const ks = c.snaps.map((s) => s.k);
    assert.deepEqual(ks, ks.toSorted((a, b) => a - b), 'snapshots arrive in order');
    const acks = c.snaps.flatMap((s) => s.a?.filter((a) => a[0] === c.me!.slot).map((a) => a[1]) ?? []);
    assert.ok(Math.max(...acks) > 5, 'inputs were applied');
  }
  cs.forEach((c) => c.close());
});
