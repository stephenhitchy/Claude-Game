import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { environmentCue, impacts, machinery } from '../../src/client/environmentAudio.ts';
import { SampleBank } from '../../src/client/itemAudio.ts';
import { kindCode } from '../../src/shared/sim/chaos/things.ts';

const pos = { x: 0, y: 0, z: 0 };
const gig = (id: string, s: number) => ({ k: 'gig', id, s, ...pos } as const);
test('map stages line up with contact, warning, descent and landing', () => {
  assert.deepEqual([3, 0, 1, 2].map(s => environmentCue(gig('stack', s))), ['env-knock', 'env-creak', 'env-fall', undefined]);
  assert.equal(environmentCue(gig('landslide', 0)), 'env-tower');
  assert.equal(environmentCue(gig('moving', 1), 'manor'), 'env-wall');
  assert.equal(environmentCue(gig('moving', 2), 'manor'), 'env-book');
  assert.equal(environmentCue(gig('moving', 1), 'canal'), undefined);
  const k = { k: 'kill', p: 1, by: -1, what: 'edge', n: 0, anim: '', seed: 0, ...pos, f: 0, a: 0 } as const;
  assert.equal(environmentCue(k, 'airport'), 'env-splash');
  assert.equal(environmentCue({ ...k, what: 'pit' }, 'canal'), 'env-splash');
  assert.equal(environmentCue(k, 'yard'), 'env-thud');
  assert.equal(environmentCue({ k: 'fx', id: 'over', ...pos }), undefined);
});

test('use prop material and ignore weak contacts and the special vault', () => {
  const smash = { k: 'break', id: 4, t: kindCode('window'), ...pos, a: 0 } as const;
  assert.equal(environmentCue(smash), 'env-glass');
  assert.equal(environmentCue({ ...smash, t: kindCode('crate') }), 'env-wood');
  assert.equal(environmentCue({ ...smash, t: kindCode('van') }), undefined);
  const impact = { k: 'clank', t: kindCode('lid'), f: 900, ...pos } as const;
  assert.equal(environmentCue(impact), 'env-lid');
  assert.equal(environmentCue({ ...impact, f: 300 }), undefined);
  assert.equal(environmentCue({ ...impact, t: kindCode('piano') }), 'env-piano');
});

test('the five walls make one sound and the books rise half a second later at fixed speed', async () => {
  const starts: number[][] = [];
  const ctx = {
    currentTime: 0, state: 'running',
    decodeAudioData: () => ({}),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      playbackRate: { value: 0 }, connect: (g: AudioNode) => g, disconnect() {},
      start(t: number) { starts.push([t, this.playbackRate.value]); },
    }),
  };
  const bank = new SampleBank(ctx as unknown as AudioContext, {} as AudioNode, machinery, 4, true);
  const data: Record<string, string> = {};
  const durations: Record<string, number> = { 'env-creak': 2400, 'env-fall': 950, 'env-wall': 1250, 'env-book': 1250, 'env-warning': 2400 };
  for (const key of Object.keys({ ...impacts, ...machinery })) {
    const bytes = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(bytes.readUInt32LE(24), 24000);
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt16LE(34), 16);
    if (durations[key]) assert.equal((bytes.length - 44) / 48, durations[key]);
    data[key] = bytes.toString('base64');
  }
  assert.equal(bank.play('env-wall'), false);
  await bank.load(data);
  for (let i = 0; i < 5; i++) assert.ok(bank.play('env-wall'));
  ctx.currentTime = 0.5;
  bank.play('env-book');
  bank.play('env-book');
  assert.deepEqual(starts, [[0, 1], [0.5, 1]]);
});

test('a local impact gets through a full remote bank, then suppresses duplicates', async () => {
  let count = 0;
  const ctx = {
    currentTime: 0, state: 'running', decodeAudioData: () => ({}),
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect: (g: AudioNode) => g, start() { count++; },
    }),
  };
  const bank = new SampleBank(ctx as unknown as AudioContext, {} as AudioNode, impacts, 1);
  await bank.load({'hit-can':'AAAA'});
  bank.play('hit-can');
  bank.play('hit-can',1,1,true);
  bank.play('hit-can',1,1,true);
  assert.equal(count,2);
});
