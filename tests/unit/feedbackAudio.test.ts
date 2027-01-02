import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { arrivalCue, feedbackKeys, Footwork, Hands, pickupCue, stockMix } from '../../src/client/feedbackAudio.ts';
import { SampleBank } from '../../src/client/itemAudio.ts';
import { GameClient, type WorldView } from '../../src/client/net/game.ts';
import { Replay, Tape } from '../../src/client/replay.ts';
import { SNAPSHOT_EVERY, TICK_DT } from '../../src/shared/constants.ts';
import { weaponCode, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { BUTTON, NO_INPUT } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

test('platform refills have five distinct cues, crates in flight do not trigger them', () => {
  const drop = { k: 'drop', w: 0, ms: 0, x: 1, y: 2 } as const;
  const items = ['pan', 'duck', 'soda', 'mic', 'eyes'] as const;
  assert.deepEqual(items.map(id => arrivalCue({ ...drop, w: weaponCode(id) })), Object.keys(stockMix));
  assert.equal(arrivalCue({ ...drop, w: weaponCode('drink'), ms: 1400 }), undefined);
  assert.equal(arrivalCue(drop), undefined);
  assert.equal(arrivalCue({ ...drop, w: weaponCode('wing') }), undefined);
});

test('pickup perspective and both sizes of medical cross', () => {
  const heal = { k: 'ate', p: 2, d: 50, s: 0, x: 0, y: 0, z: 0 } as const;
  assert.equal(pickupCue(heal, 2, false), 'feel-heal');
  assert.equal(pickupCue(heal, 3, false), undefined);
  assert.equal(pickupCue({ ...heal, s: 1 }, -1, true), 'feel-full');
  const take = { k: 'take', p: 2, w: 1 } as const;
  assert.equal(pickupCue(take, 1, false), undefined);
  assert.equal(pickupCue(take, 2, false), 'feel-take');
  assert.equal(pickupCue({ k: 'grab', p: 2, id: 7, v: 1 }, 2, false), 'feel-coin');
  assert.equal(pickupCue({ k: 'grab', p: 2, id: 7, v: 5 }, 2, false), 'feel-bonus');
});

test('motion follows the focused pose once, including on elevated floors', () => {
  const f = new Footwork();
  const o = { slot: 2, z: 5, ground: 5, dead: 0, dash: false, stun: false, hopping: false, flapped: false, vz: 0 };
  const heard: string[] = [];
  const draw = (take = 1) => f.frame(o, take, cue => heard.push(cue));
  draw();
  Object.assign(o, { hopping: true, z: 5.4, vz: 9 });
  draw(); draw();
  o.flapped = true;
  draw(); draw();
  Object.assign(o, { hopping: false, z: 5, vz: 0, flapped: false });
  draw(); draw();
  o.dash = true;
  draw(); draw();
  assert.deepEqual(heard, ['feel-jump', 'feel-flap', 'feel-land', 'feel-dash']);
  Object.assign(o, { hopping: true, z: 7, vz: 6 });
  draw(2);
  o.dead = 1;
  draw(2);
  Object.assign(o, { z: 5, dead: 0 });
  draw(2);
  Object.assign(o, { stun: true, z: 6 });
  draw(2);
  assert.equal(heard.length, 4);
});

test('an air dash has its own edge even if the ground dash was still visible', () => {
  const steps = new Footwork();
  const heard: string[] = [];
  const o = { slot: 0, z: 4, ground: 4, dead: 0, dash: false, sidestep: false, stun: false };
  const draw = (take = 1) => steps.frame(o, take, cue => heard.push(cue));
  draw();
  o.dash = true;
  draw();
  Object.assign(o, { z: 5, sidestep: true });
  draw(); draw();
  Object.assign(o, { dash: false, sidestep: false });
  draw();
  Object.assign(o, { dash: true, sidestep: true });
  draw(); draw(); draw(2);
  assert.deepEqual(heard, ['feel-dash', 'feel-airdash', 'feel-airdash']);
});

test('only a confirmed primary swap adds the set-down and cancels a reload, including rifle for rifle', () => {
  const hands = new Hands();
  const heard: string[] = [];
  const o = { slot: 0, dead: 0, weapon: 'aurum' as WeaponId, charges: 15, reloadTicks: 0 };
  const draw = (tick: number) => hands.frame(o, undefined, tick, cue => heard.push(cue));
  const take = (id: WeaponId, p = 0) => hands.event({ k: 'take', p, w: weaponCode(id) }, 0);
  draw(1);
  o.reloadTicks = 60;
  draw(2); draw(2);
  take('aegis');
  draw(4);
  take('aurum', 1);
  draw(6);
  assert.deepEqual(heard, ['feel-release']);
  take('aurum');
  Object.assign(o, { reloadTicks: 0, charges: 32 });
  draw(8); draw(8);
  assert.deepEqual(heard, ['feel-release', 'feel-setdown']);
  // A state correction without a take isn't an exchange.
  o.weapon = 'bat';
  draw(10);
  take('aurum');
  Object.assign(o, { weapon: 'aurum', charges: 0, reloadTicks: 59 });
  draw(12);
  assert.deepEqual(heard.slice(2), ['feel-setdown', 'feel-release']);
});

test('a skipped frame can include several shots after the reload finishes', () => {
  const hands = new Hands();
  const heard: string[] = [];
  const o = { slot: 1, dead: 0, weapon: 'aurum' as const, charges: 0, reloadTicks: 2 };
  const draw = (tick: number) => hands.frame(o, undefined, tick, cue => heard.push(cue));
  draw(58);
  Object.assign(o, { charges: 30, reloadTicks: 0 });
  draw(65);
  draw(66);
  assert.deepEqual(heard, ['feel-ready']);
});

test('death, a replay cut, a seek and a focus change cannot finish another reload', () => {
  const hands = new Hands();
  const heard: string[] = [];
  const o = { slot: 1, dead: 0, weapon: 'aurum' as const, charges: 0, reloadTicks: 2 };
  const draw = (tick: number, take?: number) => hands.frame(o, take, tick, cue => heard.push(cue));
  draw(30);
  o.dead = 10;
  draw(31);
  Object.assign(o, { dead: 0, charges: 32, reloadTicks: 0 });
  draw(32);
  Object.assign(o, { slot: 2, charges: 0, reloadTicks: 2 });
  draw(34);
  Object.assign(o, { slot: 1, charges: 32, reloadTicks: 0 });
  draw(36);
  Object.assign(o, { charges: 0, reloadTicks: 1 });
  draw(37, 1);
  Object.assign(o, { charges: 32, reloadTicks: 0 });
  draw(38, 2);
  Object.assign(o, { charges: 0, reloadTicks: 2 });
  draw(8, 2);
  Object.assign(o, { charges: 32, reloadTicks: 0 });
  draw(42, 2);
  assert.deepEqual(heard, []);
});

test('Dead Letter swap, held-fire reload and manual reload sound once each live and on the same tape', () => {
  const round = new FreeForAll({ slots: [0, 1], seed: 5, map: 'deadletter' });
  const w = round.world;
  w.supply.idle = true;
  const z = w.floorAt(8, 26, 1.9);
  Object.assign(w.fighters.get(0)!.body, { x: 8, y: 26, z, floor: z });
  const tape = new Tape();
  const client = new GameClient();
  client.map = w.map;
  client.slot = 0;
  const hands = new Hands();
  const heard: string[] = [];
  const events = (list: RoundEvent[]) => list.forEach(e => hands.event(e, 0));
  const draw = (v: WorldView, take?: number) => hands.frame(v.owls.find(o => o.slot === 0), take, v.tick, cue => heard.push(cue));
  client.onEvents = events;
  for (let k = 1; k <= 180; k++) {
    if (k === 6) w.spawn('bat', 8.6, 26, z, -1);
    if (k === 20) w.spawn('aurum', 8.6, 26, z, -1)!.charges = 1;
    const buttons = k === 20 ? BUTTON.interact : k >= 110 ? BUTTON.reload : k >= 30 && k <= 100 ? BUTTON.attack : 0;
    round.tick(new Map([[0, { ...NO_INPUT, buttons, aim: 0 }]]));
    if (k % SNAPSHOT_EVERY) continue;
    const n = k * TICK_DT * 1000;
    const snap = { t: 'snap' as const, r: 1, k, n, ...round.snapshot(false) };
    tape.add(snap);
    client.onSnapshot(snap, n);
    draw(client.view(n));
  }
  const expected = ['feel-setdown', 'feel-release', 'feel-ready', 'feel-release', 'feel-ready'];
  assert.deepEqual(heard, expected);
  heard.length = 0;
  const film = new Replay(tape, w.map, { from: 2, at: 90, to: 180 });
  film.onEvents = events;
  draw(film.view(), 1);
  while (!film.over) {
    film.step(1 / 60);
    draw(film.view(), 1);
  }
  assert.deepEqual(heard, expected);
});

test('all feedback WAVs are unique, start promptly and repeated legendary refills share a cue', async () => {
  const data: Record<string, string> = {};
  for (const key of feedbackKeys) {
    const b = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF');
    assert.equal(b.readUInt32LE(24), 24000);
    assert.equal(b.readUInt16LE(22), 1);
    assert.equal(b.readUInt16LE(34), 16);
    assert.ok(b.subarray(44, 1004).some(v => v !== 0));
    data[key] = b.toString('base64');
  }
  assert.equal(new Set(Object.values(data)).size, 22);
  const times: number[] = [];
  const ctx = {
    currentTime: 0, state: 'running', decodeAudioData: () => ({}),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect: (g: AudioNode) => g, disconnect() {},
      start(t: number) { times.push(t); },
    }),
  };
  const bank = new SampleBank(ctx as unknown as AudioContext, {} as AudioNode, stockMix, 5, true);
  await bank.load(data);
  for (const id of Object.keys(stockMix) as (keyof typeof stockMix)[]) bank.play(id);
  assert.equal(times.length, 5);
  const solo = new SampleBank(ctx as unknown as AudioContext, {} as AudioNode, stockMix, 5, true);
  await solo.load(data);
  for (const t of [2, 2.1, 3, 4]) { ctx.currentTime = t; solo.play('feel-legendary'); }
  assert.deepEqual(times.slice(5), [2, 4]);
});
