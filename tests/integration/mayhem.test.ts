import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { GameServer } from '../../src/server/app.ts';
import { CHAOS, HEALTH } from '../../src/shared/sim/chaos/settings.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { party, serverFor, SimClient, sleep, testServer } from '../helpers/client.ts';

let srv: GameServer;
before(async () => {
  srv = await testServer({ forceRoundSeconds: 5, msgRate: 200, msgBurst: 400 });
});
after(() => srv.close());

const heard = (c: SimClient): RoundEvent[] => c.snaps.flatMap((s) => s.e ?? []);
/** The last tick every one of these players has heard about. */
const lastShared = (cs: SimClient[]) => {
  const ticks = cs.map((c) => new Set(c.snaps.map((s) => s.k)));
  return Math.max(...[...ticks[0]!].filter((k) => ticks.every((t) => t.has(k))));
};
const sorted = (m: Map<number, unknown>) => [...m].toSorted((a, b) => a[0] - b[0]);

for (const n of [2, 4, 8]) {
  test(`Mayhem with ${n} players: the same fight and the same wreckage on every screen`, async () => {
    const cs = await party(srv.port, n, { mode: 'mayhem', chaos: 'wth', humor: 'dark' });
    const h = cs[0]!;
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const stops = cs.map((c) => c.autopilot());
    await Promise.all(cs.map((c) => c.until(() => c.room!.phase === 'results', 'results', 9000)));
    stops.forEach((s) => s());

    const k = lastShared(cs);
    const street = JSON.stringify(sorted(h.things(k)));
    assert.ok(h.things(k).size > 3, 'something on the street changed');
    for (const c of cs) assert.equal(JSON.stringify(sorted(c.things(k))), street, `${c.name} sees a different street`);

    // Hits, deaths, jokes and explosions are not left to each browser to invent.
    const told = cs.map((c) => JSON.stringify(heard(c)));
    assert.equal(new Set(told).size, 1, 'everyone is told the same events');
    // Fewer bots than this can spend five seconds without finding each other.
    if (n === 8) assert.ok(heard(h).some((e) => e.k === 'hit'), 'somebody got hit');

    const results = cs.map((c) => JSON.stringify(c.room!.results));
    assert.equal(new Set(results).size, 1);
    const r = h.room!.results!;
    assert.equal(r.mode, 'mayhem');
    const kills = heard(h).filter((e) => e.k === 'kill');
    assert.equal(r.rows.reduce((s, x) => s + (x.deaths ?? 0), 0), kills.length, 'the receipt counts every death on screen');
    assert.ok(r.certificates.length <= 6);
    cs.forEach((c) => c.close());
  });
}

describe('Mayhem over the network', () => {
  test('someone who joins late, or comes back, sees the street as it is now', async () => {
    const cs = await party(srv.port, 3, { mode: 'mayhem', chaos: 'wth' });
    const [h, g] = cs as [SimClient, SimClient, SimClient];
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const stops = [h, cs[2]!].map((c) => c.autopilot());
    await sleep(1800);
    g.drop();
    await sleep(500);
    const late = await SimClient.open(srv.port, 'Late');
    await late.join(h.room!.code);
    const back = await SimClient.open(srv.port, g.name);
    await back.join(h.room!.code, undefined, g.token!);
    await Promise.all([late, back].map((c) => c.until(() => c.snaps.length > 4, 'snapshots')));
    for (const c of [late, back]) {
      const k = lastShared([h, c]);
      assert.deepEqual(sorted(c.things(k)), sorted(h.things(k)));
      assert.ok(c.snaps.find((s) => s.full)!.q!.length >= 3, 'health and weapons for everybody');
      assert.ok(c.snaps.find((s) => s.full)!.kd, 'the scoreboard is complete straight away');
    }
    stops.forEach((s) => s());
    [...cs, late, back].forEach((c) => c.close());
  });

  test('two players walk up to each other and fight, and both see every hit', async (t) => {
    // A slow machine takes its time to bring two people together.
    const s = await serverFor(t, { forceRoundSeconds: 45, msgRate: 200, msgBurst: 400 });
    const cs = (await party(s.port, 2, { mode: 'mayhem', chaos: 'competitive' })) as [SimClient, SimClient];
    cs[0].send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const [a, b] = cs.map((c) => c.me!.slot) as [number, number];
    const timer = setInterval(() => {
      for (const [c, foe] of [[cs[0], b], [cs[1], a]] as const) {
        const [me, them] = [c.row(), c.row(foe)];
        if (!me || !them) continue;
        const dir = Math.atan2(them[2] - me[2], them[1] - me[1]);
        const far = Math.hypot(them[1] - me[1], them[2] - me[2]) > 90;
        // Weaving gets them around benches and planters.
        const way = dir + Math.sin(Date.now() / 450) * 1.1;
        // And a hop now and then gets them over what weaving does not.
        const hop = far && Date.now() % 1400 < 120 ? BUTTON.jump : 0;
        c.input(far ? Math.cos(way) * 0.99 : 0, far ? Math.sin(way) * 0.99 : 0, false, dir, (Date.now() % 500 < 250 ? BUTTON.attack : 0) | hop);
      }
    }, 33);
    // Also when this fails: a timer nobody stops kept GitHub waiting for forty minutes once.
    t.after(() => clearInterval(timer));
    // With whatever they walked over on the way. There are platforms now.
    const hits = (c: SimClient) => heard(c).filter((e) => e.k === 'hit' && e.by >= 0 && e.by !== e.p);
    await Promise.all(cs.map((c) => c.until(() => hits(c).length >= 3, 'three hits', 40_000)));
    clearInterval(timer);
    assert.deepEqual(hits(cs[0]).slice(0, 3), hits(cs[1]).slice(0, 3));
    const hurt = cs[0].snaps.flatMap((x) => x.q ?? []).some((r) => r[3] < HEALTH);
    assert.ok(hurt, 'health went down');
    cs.forEach((c) => c.close());
  });

  test('a browser cannot claim hits, health or weapons', async () => {
    const [h, g] = (await party(srv.port, 2, { mode: 'mayhem', chaos: 'competitive' })) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await Promise.all([h, g].map((c) => c.phase('playing')));
    const s = 1;
    for (const lie of [
      { t: 'input', s, x: 0, y: 0, d: 0, hp: 999 },
      { t: 'input', s, x: 0, y: 0, d: 0, a: 0, b: 1, weapon: 'duck' },
      { t: 'input', s, x: 0, y: 0, d: 0, a: 'left', b: 1 },
      { t: 'input', s, x: 0, y: 0, d: 0, a: 1e9, b: 1 },
      { t: 'input', s, x: 0, y: 0, d: 0, a: 0, b: 4096 },
      { t: 'input', s, x: 0, y: 0, d: 0, a: 0, b: 1, l: 1e9 },
      { t: 'hit', p: 0, d: 100 },
      { t: 'kill', p: 0 },
    ]) g.send(lie);
    await sleep(400);
    const q = h.snaps.at(-1)!.q!;
    assert.ok(q.every((r) => r[3] === HEALTH && r[4] === 0), 'nobody was hurt and nobody has a weapon');
    [h, g].forEach((c) => c.close());
  });

  test('holding every button down is just one owl attacking at its normal speed', async (t) => {
    const s = await serverFor(t, { forceRoundSeconds: 4, msgRate: 1000, msgBurst: 2000 });
    const [h, g] = (await party(s.port, 2, { mode: 'mayhem', chaos: 'competitive' })) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await Promise.all([h, g].map((c) => c.phase('playing')));
    const spam = setInterval(() => {
      for (let i = 0; i < 6; i++) g.input(0, 0, true, 0, i % 2 ? BUTTON.attack | BUTTON.alt | BUTTON.item | BUTTON.interact : 0);
    }, 20).unref();
    await sleep(2000);
    clearInterval(spam);
    const swings = heard(h).filter((e) => e.k === 'swing' && e.p === g.me!.slot).length;
    assert.ok(swings >= 2 && swings <= 6, `${swings} swings in two seconds`);
    [h, g].forEach((c) => c.close());
  });

  test('the host sets the rules, inside safe ranges, and guests cannot', async () => {
    const [h, g] = (await party(srv.port, 2, { mode: 'mayhem', chaos: 'party' })) as [SimClient, SimClient];
    h.send({ t: 'settings', tweaks: { gravity: 0.5 }, humor: 'clean' });
    await g.until(() => g.room!.settings.tweaks.gravity === 0.5, 'tweak');
    assert.equal(g.room!.settings.humor, 'clean');
    g.send({ t: 'settings', chaos: 'wth' });
    h.send({ t: 'settings', tweaks: { gravity: -40 } });
    h.send({ t: 'settings', tweaks: { launchCodes: 1 } });
    await sleep(150);
    assert.equal(h.room!.settings.chaos, 'party');
    assert.ok((h.room!.settings.tweaks.gravity ?? CHAOS.party.settings.gravity) > 0);
    h.send({ t: 'settings', chaos: 'chaos' });
    await g.until(() => g.room!.settings.chaos === 'chaos', 'preset');
    assert.deepEqual(g.room!.settings.tweaks, {}, 'a new preset starts clean');
    h.send({ t: 'settings', mode: 'classic' });
    await g.until(() => g.room!.settings.mode === 'classic', 'classic');
    h.send({ t: 'start' });
    await g.until(() => g.snaps.length > 0, 'a snapshot');
    assert.equal(g.snaps[0]!.q, undefined, 'Classic has no health or weapons');
    [h, g].forEach((c) => c.close());
  });

  test('the host picks the street, and everyone is standing on the same one', async () => {
    const [h, g] = (await party(srv.port, 2, { mode: 'mayhem', chaos: 'party' })) as [SimClient, SimClient];
    assert.equal(h.room!.map, 'corner', 'two people wait on the small one');
    g.send({ t: 'settings', map: 'strip' });
    (h.send as (m: unknown) => void).call(h, { t: 'settings', map: 'atlantis' });
    await sleep(150);
    assert.equal(h.room!.settings.map, 'auto', 'not a guest, and not a street we have');
    await h.until(() => h.idling.length > 0, 'the lobby street');
    const waiting = h.idling.at(-1)!.r;
    h.send({ t: 'settings', map: 'strip' });
    // The street changes under the lobby, so nobody is surprised by it at the start.
    await Promise.all([h, g].map((c) => c.until(() => c.room!.map === 'strip', 'the big street')));
    await h.until(() => h.idling.at(-1)!.r > waiting, 'a new scene, or old furniture would be left standing');
    h.send({ t: 'start' });
    await Promise.all([h, g].map((c) => c.phase('playing')));
    assert.equal(h.room!.map, 'strip');
    // The second owl starts by the old railing. On The Corner this would be a walk into a wall.
    const walk = setInterval(() => g.input(1, 0), 33).unref();
    await h.until(() => h.snaps.at(-1)!.p.some((r) => r[0] === g.me!.slot && r[1]! > 1900), 'an owl past the end of the old street', 4500);
    clearInterval(walk);
    await g.until(() => g.room!.phase === 'results', 'results', 9000);
    [h, g].forEach((c) => c.close());
  });

  test('left alone, a crowd gets the bigger street and Classic keeps the small one', async () => {
    const cs = await party(srv.port, 5, { mode: 'mayhem', chaos: 'party' });
    const h = cs[0]!;
    h.send({ t: 'start' });
    await h.phase('playing');
    assert.equal(h.room!.map, 'strip');
    await h.until(() => h.room!.phase === 'results', 'results', 9000);
    h.send({ t: 'lobby' });
    await h.phase('lobby');
    h.send({ t: 'settings', mode: 'classic' });
    await h.until(() => h.room!.settings.mode === 'classic', 'classic');
    cs.slice(1).forEach((c) => c.ready());
    await h.until(() => h.room!.players.filter((p) => p.ready).length >= 4, 'everybody ready');
    h.send({ t: 'start' });
    await h.phase('playing');
    assert.equal(h.room!.map, 'corner');
    cs.forEach((c) => c.close());
  });

  test('a fight works over a slow, jittery connection', async () => {
    const cs = await party(srv.port, 2, { mode: 'mayhem', chaos: 'party' });
    for (const c of cs) Object.assign(c, { lag: 90, jitter: 60 });
    cs[0]!.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const stops = cs.map((c) => c.autopilot());
    await Promise.all(cs.map((c) => c.until(() => c.room!.phase === 'results', 'results', 9000)));
    stops.forEach((s) => s());
    const k = lastShared(cs);
    assert.deepEqual(sorted(cs[0]!.things(k)), sorted(cs[1]!.things(k)));
    cs.forEach((c) => c.close());
  });
});
