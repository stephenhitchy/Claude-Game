import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OwlAudio, owlKeys, reactions } from '../../src/client/owlAudio.ts';
import { BIRD_IDS } from '../../src/shared/looks.ts';

const hit = { k: 'hit', p: 1, by: 2, d: 14, f: 0, x: 0, y: 0, z: 0, a: 0, m: 'clang' } as const;
const kill = { ...hit, k: 'kill', n: 1, anim: 'horizon', seed: 4, what: 'pan' } as const;
test('one reaction per owl, no chip chatter or second cry at the bottom', () => {
  assert.deepEqual(reactions([hit, kill, hit, { k: 'taunt', p: 1 }]), [[1, 'out']]);
  assert.deepEqual(reactions([{ ...hit, d: 1 }, { ...kill, what: 'edge' }]), []);
  assert.deepEqual(reactions([{ ...hit, d: 1, f: 1800 }]), [[1, 'hurt']]);
  assert.deepEqual(reactions([hit, { k: 'fx', id: 'over', p: 1, x: 1, y: 1 }]), [[1, 'fall']]);
});

test('all eight pairs decode to the intended slots, leaving space for the local player', async () => {
  const players = BIRD_IDS.map((bird, slot) => ({ slot, look: { bird } }));
  const data: Record<string, string> = {};
  for (const key of owlKeys) {
    const b = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF');
    assert.equal(b.readUInt32LE(24), 24000);
    assert.equal(b.readUInt16LE(22), 1);
    assert.equal(b.readUInt16LE(34), 16);
    assert.ok(b.subarray(44, 1004).some(v => v !== 0), key);
    data[key] = b.toString('base64');
  }
  assert.equal(new Set(Object.values(data)).size, 16);
  const calls: string[] = [];
  const ends: (() => void)[] = [];
  const ctx = {
    currentTime: 2, state: 'running',
    decodeAudioData: (b: ArrayBuffer) => owlKeys.find(k => data[k] === Buffer.from(b).toString('base64')),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      buffer: '', playbackRate: {}, connect: (g: AudioNode) => g, disconnect() {}, onended() {},
      start(t: number) { assert.equal(t, ctx.currentTime); calls.push(this.buffer); ends.push(this.onended); },
    }),
  };
  const audio = new OwlAudio(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(audio.play([kill], players, 1, false).size, 0);
  await audio.load(data);
  audio.play(players.map(({ slot }) => ({ ...hit, p: slot })), players, 7, false);
  assert.deepEqual(calls, ['mochi-hurt', 'greg-hurt', 'pablo-hurt']);
  ends.splice(0).forEach(end => end());
  audio.play([hit], players, 1, false);
  assert.equal(calls.length, 3);
  audio.play([hit, kill], players, 1, false);
  assert.equal(calls.at(-1), 'greg-out');
  audio.play([hit], players, 1, true);
  assert.equal(calls.at(-1), 'greg-hurt');
});
