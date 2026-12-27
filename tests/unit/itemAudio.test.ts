import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ItemAudio, itemCue, mix } from '../../src/client/itemAudio.ts';
import { weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

test('item sounds follow the contact, not the windup or the wrong kind of party', () => {
  const pos = { x: 10, y: 20, z: 0 };
  const hit = { k: 'hit', p: 2, by: 1, d: 24, ...pos, a: 0, f: 0 } as const;
  const pairs: [RoundEvent, keyof typeof mix | undefined][] = [
    [{ k: 'swing', p: 1, w: weaponCode('bat'), a: 0 }, undefined],
    [{ ...hit, m: 'clang' }, 'pan-hit'], [{ ...hit, m: 'crack' }, 'bat'], [{ ...hit, m: 'slap' }, undefined],
    [{ k: 'toss', p: 1, w: weaponCode('disco'), id: 2 }, undefined],
    [{ k: 'toss', p: 1, w: weaponCode('duck'), id: 3 }, 'duck'],
    [{ k: 'toss', p: 1, w: weaponCode('soda'), id: 4 }, 'soda'],
    [{ k: 'odd', id: 'test', p: -1 }, undefined], [{ k: 'odd', id: 'test', p: 1 }, 'button'],
    [{ k: 'fx', id: 'party', ...pos }, undefined], [{ k: 'fx', id: 'disco', ...pos }, 'disco'],
    [{ k: 'fx', id: 'grow', ...pos }, 'drink'], [{ k: 'fx', id: 'eyes', ...pos }, 'eyes'],
    [{ k: 'fx', id: 'balloons', ...pos }, 'balloons'], [{ k: 'blare', p: 1, a: 0 }, 'mic'],
    [{ k: 'stuck', n: 1, p: 1, o: 2, ...pos }, 'plunger-first'],
    [{ k: 'stuck', n: 2, p: 1, o: 3, ...pos }, 'plunger-second'],
  ];
  for (const [event, cue] of pairs) assert.equal(itemCue(event), cue);
  assert.deepEqual(new Set(pairs.flatMap(([, cue]) => cue ? [cue] : [])), new Set(Object.keys(mix)));
});

test('voices start on the event, with independent cups, bounded overlap and no late replay', async () => {
  const starts: number[] = [];
  const ends: (() => void)[] = [];
  const ctx = {
    currentTime: 2, state: 'running',
    decodeAudioData(bytes: ArrayBuffer) {
      if (bytes.byteLength < 44) throw Error('bad file');
      return {};
    },
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect: (g: AudioNode) => g, disconnect() {}, onended() {},
      start(t: number) { starts.push(t); ends.push(this.onended); },
    }),
  };
  const player = new ItemAudio(ctx as unknown as AudioContext, {} as AudioNode);
  assert.equal(player.play('bat'), false);
  await player.load({ bat: 'AAAA' });
  assert.equal(player.play('bat'), false);
  const bank: Record<string, string> = {};
  for (const key of Object.keys(mix)) {
    const data = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF');
    assert.equal(data.readUInt32LE(24), 24000);
    assert.equal(data.readUInt16LE(22), 1);
    assert.equal(data.readUInt16LE(34), 16);
    assert.ok(data.subarray(44, 44 + 960).some(v => v !== 0), key);
    bank[key] = data.toString('base64');
  }
  await player.load(bank);
  player.play('plunger-first');
  player.play('plunger-first');
  player.play('plunger-second');
  assert.deepEqual(starts, [2, 2]);
  for (const id of Object.keys(mix) as (keyof typeof mix)[]) player.play(id);
  assert.equal(starts.length, 8);
  ends.forEach(end => end());
  ctx.currentTime = 3;
  player.play('bat');
  assert.equal(starts.at(-1), 3);
});
