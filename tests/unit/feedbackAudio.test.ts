import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { arrivalCue, feedbackKeys, Footwork, pickupCue, stockMix } from '../../src/client/feedbackAudio.ts';
import { SampleBank } from '../../src/client/itemAudio.ts';
import { weaponCode } from '../../src/shared/sim/chaos/weapons.ts';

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
  assert.equal(new Set(Object.values(data)).size, 18);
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
