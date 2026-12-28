import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { party, serverFor, type SimClient, sleep } from '../helpers/client.ts';

/**
 * A finger on a button, over a connection that hiccups. A message that comes late is not a finger that has let go. Found by the
 * two-browser test on a busy machine: a Sunlance that had been charging stopped, and holding on did nothing for ever after.
 */
const { attack, interact, jump } = BUTTON;
const heard = (c: SimClient): RoundEvent[] => c.snaps.flatMap((s) => s.e ?? []);

describe('holding a button down while the connection stutters', () => {
  test('E and then fire, with one message in five missing: one swap, one beam, one charge', async (t) => {
    const srv = await serverFor(t, { forceRoundSeconds: 20, msgRate: 400, msgBurst: 800 });
    const cs = await party(srv.port, 2, { mode: 'ffa', map: 'deadletter' });
    const [h] = cs as [SimClient];
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const { world } = ([...srv.lobby.rooms.values()][0] as unknown as { round: FreeForAll }).round;
    world.supply.idle = true;
    for (const o of [...world.things.values()]) if (o.spec.weapon) world.remove(o);
    const f = world.fighters.get(h.me!.slot)!;
    Object.assign(f.body, { x: 8, y: 26, z: 0.95, floor: 0.95, vx: 0, vy: 0, vz: 0, stun: 0 });
    f.hand = { id: 'bat', charges: 5, mut: 'none' };
    world.spawn('lance', 9, 26, 0.95, -1);
    const full = weapon('lance').charges;
    // Two at a time and then two late, the way a busy page or a phone in a lift does it.
    let n = 0;
    const timer = setInterval(() => {
      if (++n % 5 === 0) return;
      h.input(0, 0, false, 0, n < 6 ? interact : attack);
    }, 1000 / 30);
    await sleep(4200);
    clearInterval(timer);
    assert.deepEqual([f.hand?.id, f.hand?.charges], ['lance', full - 1]);
    const mine = heard(h).filter((e) => 'p' in e && e.p === f.slot);
    assert.deepEqual([mine.filter((e) => e.k === 'take').length, mine.filter((e) => e.k === 'act' && e.s === 'beam').length, mine.filter((e) => e.k === 'act' && e.s === 'lapse').length], [1, 1, 0]);
    cs.forEach((c) => c.close());
  });

  test('a held jump is a glide the whole way, and never a flap', async (t) => {
    const srv = await serverFor(t, { forceRoundSeconds: 20, msgRate: 400, msgBurst: 800 });
    const cs = await party(srv.port, 2, { mode: 'ffa', map: 'deadletter' });
    const [h] = cs as [SimClient];
    h.send({ t: 'start' });
    await Promise.all(cs.map((c) => c.phase('playing')));
    const { world } = ([...srv.lobby.rooms.values()][0] as unknown as { round: FreeForAll }).round;
    const f = world.fighters.get(h.me!.slot)!;
    Object.assign(f.body, { x: 8, y: 26, z: 0.95, floor: 0.95, vx: 0, vy: 0, vz: 0, stun: 0 });
    let n = 0;
    let flapped = false;
    const timer = setInterval(() => {
      flapped ||= f.body.spent;
      if (++n % 4 === 0) return;
      h.input(0, 0, false, 0, jump);
    }, 1000 / 30);
    await sleep(1100);
    clearInterval(timer);
    assert.equal(flapped, false);
    cs.forEach((c) => c.close());
  });
});
