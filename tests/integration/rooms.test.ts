import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { PROTOCOL_VERSION } from '../../src/shared/constants.ts';
import type { GameServer } from '../../src/server/app.ts';
import { LOOK, party, serverFor, SimClient, sleep, testServer } from '../helpers/client.ts';

let srv: GameServer;
before(async () => {
  srv = await testServer();
});
after(() => srv.close());

describe('rooms', () => {
  test('creating a room makes you the host of a six-character code', async () => {
    const a = await SimClient.open(srv.port, 'Sam');
    const code = await a.create();
    assert.match(code, /^[2-9A-Z]{6}$/);
    assert.equal(a.room!.hostId, a.you);
    assert.equal(a.room!.phase, 'lobby');
    assert.ok(a.token!.length >= 32);
    a.close();
  });

  test('friends join by code in any case, and tokens stay private', async () => {
    const [a, b] = [await SimClient.open(srv.port, 'Sam'), await SimClient.open(srv.port, 'Priya')];
    const code = await a.create();
    b.send({ t: 'join', v: PROTOCOL_VERSION, code: ` ${code.toLowerCase()} `, name: 'Priya', look: LOOK });
    await b.until(() => b.room, 'join');
    await a.until(() => a.room!.players.length === 2, 'second player');
    assert.deepEqual(a.room!.players.map((p) => p.name), ['Sam', 'Priya']);
    assert.ok(!JSON.stringify(a.log.slice(1)).includes(b.token!));
    assert.ok(!JSON.stringify(b.log).includes(a.token!));
    a.close();
    b.close();
  });

  test('wrong codes, full rooms and stale versions get a clear answer', async () => {
    const x = await SimClient.open(srv.port);
    x.send({ t: 'join', v: PROTOCOL_VERSION, code: 'ZZZZZZ', name: 'x', look: LOOK });
    assert.equal((await x.message('error')).code, 'no_room');

    const eight = await party(srv.port, 8);
    const ninth = await SimClient.open(srv.port, 'Ninth');
    ninth.send({ t: 'join', v: PROTOCOL_VERSION, code: eight[0]!.room!.code, name: 'Ninth', look: LOOK });
    assert.equal((await ninth.message('error')).code, 'room_full');
    // A full room can still be watched.
    ninth.send({ t: 'watch', v: PROTOCOL_VERSION, code: eight[0]!.room!.code });
    await ninth.until(() => ninth.room?.watchers === 1, 'watching');
    assert.equal(ninth.you, null);

    const old = await SimClient.open(srv.port);
    old.send({ t: 'create', v: PROTOCOL_VERSION + 1, name: 'x', look: LOOK, newField: true });
    assert.equal((await old.message('error')).code, 'version');
    for (const c of [x, ninth, old, ...eight]) c.close();
  });

  test('names and colors are unique in a room', async () => {
    const cs = await Promise.all([1, 2, 3].map(() => SimClient.open(srv.port, 'Sam')));
    const code = await cs[0]!.create();
    await cs[1]!.join(code);
    await cs[2]!.join(code);
    const ps = cs[2]!.room!.players;
    assert.deepEqual(ps.map((p) => p.name), ['Sam', 'Sam 2', 'Sam 3']);
    assert.equal(new Set(ps.map((p) => p.look.color)).size, 3);
    cs[2]!.send({ t: 'profile', name: 'Jo', look: { color: ps[0]!.look.color, hat: 'cone', bird: 'greg' } });
    await cs[0]!.until(() => cs[0]!.room!.players[2]?.name === 'Jo', 'rename');
    assert.notEqual(cs[0]!.room!.players[2]!.look.color, ps[0]!.look.color);
    assert.equal(cs[0]!.room!.players[2]!.look.hat, 'cone');
    assert.equal(cs[0]!.room!.players[2]!.look.bird, 'greg');
    cs.forEach((c) => c.close());
  });

  test('rooms are isolated: nothing leaks between two simultaneous games', async () => {
    const [r1, r2] = await Promise.all([party(srv.port, 2), party(srv.port, 2)]);
    r1[0]!.send({ t: 'start' });
    await r1[1]!.phase('playing');
    await sleep(300);
    assert.equal(r2[0]!.room!.phase, 'lobby');
    assert.equal(r2[0]!.snaps.length + r2[1]!.snaps.length, 0);
    const ids = new Set(r1.map((c) => c.you));
    for (const c of r2) for (const p of c.room!.players) assert.ok(!ids.has(p.id));
    [...r1, ...r2].forEach((c) => c.close());
  });
});

describe('host controls', () => {
  test('only the host can start, change settings or remove people', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    g.send({ t: 'start' });
    g.send({ t: 'settings', roundSeconds: 240 });
    g.send({ t: 'kick', id: h.you });
    g.send({ t: 'host', id: g.you });
    await sleep(120);
    assert.equal(h.room!.phase, 'lobby');
    assert.equal(h.room!.settings.roundSeconds, 120);
    assert.equal(h.room!.hostId, h.you);
    assert.equal(h.room!.players.length, 2);

    h.send({ t: 'settings', roundSeconds: 90 });
    await g.until(() => g.room!.settings.roundSeconds === 90, 'settings');
    h.send({ t: 'kick', id: g.you });
    assert.equal((await g.message('bye')).why, 'kicked');
    await h.until(() => h.room!.players.length === 1, 'removal');
    h.close();
    g.close();
  });

  test('the round will not start until everyone is ready', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    g.ready(false);
    await h.until(() => !h.room!.players[1]!.ready, 'unready');
    h.send({ t: 'start' });
    const e = await h.message('error');
    assert.equal(e.code, 'not_ready');
    assert.match(e.msg, /Owl 2/);
    g.ready();
    await h.until(() => h.room!.players[1]!.ready, 'ready');
    h.send({ t: 'start' });
    await g.phase('countdown');
    h.close();
    g.close();
  });

  test('host duty can be handed over, passes on leaving, and passes after a dropout', async () => {
    const [a, b, c] = (await party(srv.port, 3)) as [SimClient, SimClient, SimClient];
    a.send({ t: 'host', id: c.you });
    await b.until(() => b.room!.hostId === c.you, 'handover');
    c.send({ t: 'leave' });
    await b.until(() => b.room!.hostId === a.you && b.room!.players.length === 2, 'migration on leave');
    a.drop();
    await b.until(() => b.room!.players[0]!.online === false, 'offline mark');
    assert.equal(b.room!.hostId, a.you, 'a brief dropout does not cost you the host job');
    await b.until(() => b.room!.hostId === b.you, 'migration after grace');
    b.send({ t: 'start' });
    await b.phase('countdown');
    [b, c].forEach((x) => x.close());
  });
});

describe('dropping and coming back', () => {
  test('a player who reconnects keeps their seat, name, score and wins', async (t) => {
    const s = await serverFor(t, { forceRoundSeconds: 20 });
    const [h, g] = (await party(s.port, 2)) as [SimClient, SimClient];
    h.send({ t: 'start' });
    await g.phase('playing');
    const pump = setInterval(() => g.chase(), 33);
    t.after(() => clearInterval(pump));
    await g.until(() => (g.row()?.[9] ?? 0) > 0, 'a slice', 15_000);
    clearInterval(pump);
    const before = { slot: g.me!.slot, id: g.you, score: g.row()![9] };
    const token = g.token!;
    g.drop();
    await h.until(() => !h.room!.players[1]!.online, 'offline');
    await h.until(() => (h.row(before.slot)![10] & 2) !== 0, 'away flag');

    const back = await SimClient.open(s.port, 'ignored');
    back.send({ t: 'resume', v: PROTOCOL_VERSION, code: h.room!.code, token });
    await back.until(() => back.room, 'resume');
    assert.equal(back.you, before.id);
    assert.equal(back.me!.slot, before.slot);
    assert.equal(back.me!.name, 'Owl 2');
    await back.until(() => back.snaps.some((x) => x.full && x.l), 'full snapshot');
    assert.equal(back.row()![9], before.score);
    assert.equal(h.room!.players.length, 2, 'no duplicate owl');
    const x0 = back.row()![1];
    for (let i = 0; i < 20; i++) {
      back.input(back.row()![1] > 900 ? -1 : 1, 0);
      await sleep(33);
    }
    assert.notEqual(back.row()![1], x0, 'can move again after resuming');
    [h, back].forEach((c) => c.close());
  });

  test('opening the room twice moves you to the new tab instead of duplicating you', async () => {
    const a = await SimClient.open(srv.port, 'Sam');
    const code = await a.create();
    const tab2 = await SimClient.open(srv.port, 'Sam');
    await tab2.join(code, LOOK, a.token!);
    assert.equal(tab2.you, a.you);
    assert.equal(tab2.room!.players.length, 1);
    assert.equal((await a.message('bye')).why, 'replaced');
    await a.until(() => a.closed?.code === 4001, 'old tab closed');
    await sleep(50);
    assert.equal(tab2.room!.players[0]!.online, true, 'the old socket closing must not mark you offline');
    tab2.close();
  });

  test('a wrong token cannot take over anyone', async () => {
    const a = await SimClient.open(srv.port, 'Sam');
    const code = await a.create();
    const thief = await SimClient.open(srv.port, 'Thief');
    thief.send({ t: 'resume', v: PROTOCOL_VERSION, code, token: 'x'.repeat(32) });
    assert.equal((await thief.message('error')).code, 'gone');
    assert.equal(a.room!.players[0]!.online, true);
    a.close();
    thief.close();
  });

  test('seats are released after the grace period, and empty rooms are deleted', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    const code = h.room!.code;
    g.drop();
    await h.until(() => h.room!.players.length === 1, 'seat released');
    h.drop();
    await sleep(500);
    assert.ok(srv.lobby.rooms.has(code), 'an empty room waits for people to come back');
    await sleep(1000);
    assert.ok(!srv.lobby.rooms.has(code));
  });

  test('a phone that vanishes without closing its socket is noticed', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    // Stop reading, so pings go unanswered while the socket stays open.
    (g.ws as unknown as { _socket: { pause(): void } })._socket.pause();
    await h.until(() => !h.room!.players[1]!.online, 'dead socket found');
    h.close();
    g.drop();
  });

  test('a server restart tells players why', async () => {
    const s = await testServer();
    const a = await SimClient.open(s.port, 'Sam');
    await a.create();
    await s.close();
    assert.equal((await a.message('bye')).why, 'restart');
    await a.until(() => a.closed, 'socket closed');
  });
});

describe('abuse', () => {
  test('junk and oversized messages are survived', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    for (const junk of ['', '{', 'null', '[]', '{"t":"constructor"}', '{"t":"input","s":0,"x":1e99,"y":0,"d":0}']) g.sendText(junk);
    await g.message('error');
    g.sendText('x'.repeat(5000));
    await g.until(() => g.closed, 'oversized message closes the socket');
    assert.equal(h.closed, null);
    h.close();
  });

  test('a flood is dropped and then disconnected, without hurting others', async () => {
    const [h, g] = (await party(srv.port, 2)) as [SimClient, SimClient];
    for (let i = 0; i < 1500; i++) g.send({ t: 'ready', ready: i % 2 === 0 });
    await g.until(() => g.closed, 'flooder disconnected');
    assert.equal(g.closed!.code, 1008);
    h.send({ t: 'ping', c: 1 });
    await h.message('pong');
    h.close();
  });

  test('guessing codes and mass-creating rooms are slowed down', async (t) => {
    const s = await serverFor(t, { createBurst: 2, lookupBurst: 3 });
    const x = await SimClient.open(s.port);
    for (let i = 0; i < 5; i++) x.send({ t: 'peek', v: PROTOCOL_VERSION, code: 'ZZZZZZ' });
    await x.until(() => x.log.some((m) => m.t === 'error' && m.code === 'slow_down'), 'lookup limit');
    for (let i = 0; i < 2; i++) await (await SimClient.open(s.port)).create();
    const y = await SimClient.open(s.port);
    y.send({ t: 'create', v: PROTOCOL_VERSION, name: 'y', look: LOOK });
    assert.equal((await y.message('error')).code, 'slow_down');
  });

  test('other websites cannot open a socket', async () => {
    const c = new SimClient(srv.port);
    await assert.rejects(c.connect({ Origin: 'https://evil.example' }));
    const d = new SimClient(srv.port);
    await d.connect({ Origin: `http://127.0.0.1:${srv.port}` });
    d.close();
  });
});
