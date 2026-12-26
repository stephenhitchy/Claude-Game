import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { GameServer } from '../../src/server/app.ts';
import { LOOK, serverFor, SimClient, sleep, testServer } from '../helpers/client.ts';

let srv: GameServer;
before(async () => {
  srv = await testServer({ forceRoundSeconds: 6, msgRate: 200, msgBurst: 400 });
});
after(() => srv.close());

async function host(port: number, name = 'Stephen'): Promise<SimClient> {
  const h = await SimClient.open(port, name);
  await h.create();
  return h;
}
const regulars = (c: SimClient) => c.room!.players.filter((p) => p.regular);

test('one person and seven regulars is a party: they fight, they score, and everybody is on the receipt', async () => {
  const h = await host(srv.port);
  h.send({ t: 'regulars', n: 7 });
  await h.until(() => regulars(h).length === 7, 'the regulars');
  const { players } = h.room!;
  assert.equal(new Set(players.map((p) => p.name)).size, 8);
  assert.equal(new Set(players.map((p) => p.look.color)).size, 8, 'a colour each');
  assert.ok(new Set(regulars(h).map((p) => p.look.bird)).size === 7, 'seven different owls');
  assert.ok(regulars(h).every((p) => p.ready && p.online));
  // They wait outside like anybody else.
  await h.until(() => h.idling.length > 30, 'the street outside');
  h.send({ t: 'start' });
  await h.phase('playing');
  assert.equal(h.room!.map, 'district', 'they count as a crowd');
  await h.until(() => h.room!.phase === 'results', 'results', 9000);
  const events = h.snaps.flatMap((s) => s.e ?? []);
  assert.ok(events.some((e) => e.k === 'swing'), 'nobody swung at anybody');
  const moved = regulars(h).filter((p) => {
    const at = h.snaps.map((s) => s.p.find((r) => r[0] === p.slot)!);
    return Math.hypot(at.at(-1)![1] - at[0]![1], at.at(-1)![2] - at[0]![2]) > 50 || at.some((r) => r[9] > 0);
  });
  assert.ok(moved.length >= 5, `${moved.length} of them did anything`);
  assert.equal(h.room!.results!.rows.length, 8);
  h.send({ t: 'lobby' });
  await h.phase('lobby');
  assert.ok(regulars(h).every((p) => p.ready), 'always ready');
  h.close();
});

test('real people come first: for places, names and colours', async () => {
  const h = await host(srv.port);
  h.send({ t: 'regulars', n: 7 });
  await h.until(() => h.room!.players.length === 8, 'a full street');
  const [first] = regulars(h);
  const s = await SimClient.open(srv.port, first!.name);
  await s.join(h.room!.code, { ...LOOK, color: first!.look.color });
  await h.until(() => h.room!.players.some((p) => p.id === s.you), 'somebody real');
  assert.equal(h.room!.players.length, 8);
  assert.equal(regulars(h).length, 6, 'one of them went home');
  const me = h.room!.players.find((p) => p.id === s.you)!;
  assert.equal(me.name, first!.name, 'the person keeps the name');
  assert.equal(me.look.color, first!.look.color, 'and the colour');
  assert.equal(new Set(h.room!.players.map((p) => p.name)).size, 8);
  assert.equal(new Set(h.room!.players.map((p) => p.look.color)).size, 8);
  // Guests do not get to ask for them, and nobody can hand one the room.
  s.send({ t: 'regulars', n: 0 });
  h.send({ t: 'host', id: regulars(h)[0]!.id });
  await sleep(150);
  assert.equal(regulars(h).length, 6);
  assert.equal(h.room!.hostId, h.you);
  // Sent home one at a time, or all at once.
  h.send({ t: 'kick', id: regulars(h)[0]!.id });
  await h.until(() => regulars(h).length === 5, 'one fewer');
  h.send({ t: 'regulars', n: 0 });
  await h.until(() => regulars(h).length === 0, 'just the two of you');
  [h, s].forEach((c) => c.close());
});

test('when the last person leaves, the regulars do not keep the room open or inherit it', async (t) => {
  const own = await serverFor(t, { emptyRoomMs: 300, playerGraceMs: 200, hostGraceMs: 100 });
  const h = await host(own.port);
  const s = await SimClient.open(own.port, 'Sam');
  await s.join(h.room!.code);
  h.send({ t: 'regulars', n: 5 });
  await s.until(() => regulars(s).length === 5, 'the regulars');
  h.close();
  await s.until(() => s.room!.hostId === s.you, 'Sam runs the room now', 3000);
  const { code } = s.room!;
  s.close();
  await sleep(1500);
  const late = await SimClient.open(own.port, 'Late');
  await assert.rejects(late.join(code));
  late.close();
});
