import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Crossing, MapSound, beds, hazardCue, hazardMix, toolCue, toolMix, paKeys } from '../../src/client/mapAudio.ts';
import { ACTS } from '../../src/shared/sim/round.ts';
import { type MapId, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TICK_HZ } from '../../src/shared/constants.ts';

test('all thirteen beds and 25 map cues ship with matching filenames', () => {
  // A greybox has nothing recorded for it, and says so with a gain of nothing. Everywhere else does.
  const recorded = Object.entries(beds).filter(([, gain]) => gain > 0).map(([id]) => id);
  assert.equal(recorded.length, 13);
  assert.deepEqual(Object.keys(beds).filter((id) => !recorded.includes(id)), Object.keys(MAPS).filter((id) => MAPS[id as MapId].greybox));
  for (const key of recorded) {
    const b = readFileSync(new URL('../../src/client/foley/bed-' + key + '.mp3', import.meta.url));
    assert.ok(b.length > 50000 && b.length < 160000);
  }
  const clips = [...Object.keys(hazardMix), ...Object.keys(toolMix), ...paKeys];
  assert.equal(clips.length, 25);
  for (const key of clips) {
    const bytes = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt16LE(34), 16);
  }
});

test('only the engine passage gets the turbine, and interactive cues fire on the correct stage', () => {
  const gig = (id: string, s: number, n = 0) => ({ k: 'gig', id, s, n, x: 0, y: 0, z: 0 } as const);
  assert.equal(hazardCue(gig('passage', 0), 'airport'), 'map-jet');
  assert.equal(hazardCue(gig('passage', 0, 1), 'airport'), undefined);
  assert.equal(hazardCue(gig('passage', 0), 'manor'), undefined);
  assert.equal(hazardCue(gig('flytrap', 0)), 'map-snap');
  assert.equal(hazardCue(gig('flytrap', 1)), undefined);
  assert.equal(hazardCue(gig('dog', 1)), 'map-bark');
  assert.equal(hazardCue(gig('slots', 0)), 'map-slots');
  assert.equal(hazardCue(gig('slots', 1)), undefined);
  assert.equal(toolCue('open'), 'map-umbrella');
  assert.equal(toolCue('scoop'), 'map-scoop');
  assert.equal(toolCue('roll'), 'map-roll');
  assert.equal(toolCue('hook'), 'map-hook');
  // The soda has its own recording. So do the chair, the label and the goose (standbyAudio.test.ts).
  assert.deepEqual(ACTS.filter(id => !toolCue(id)), ['cling', 'spin', 'sign', 'tag', 'return', 'post', 'lapse', 'mind', 'honk', 'nip', 'leave', 'breath',
    // The Hall of Fame. Stand-ins (audio.ts) until somebody records them.
    'shot', 'scope', 'charge', 'beam', 'draw', 'loose', 'stuck', 'punch', 'slam', 'suck', 'grip', 'fling', 'gulp', 'pop', 'vanish', 'seen', 'swarm', 'sting', 'air', 'toll', 'last']);
});

test('train turns are audible once per direction change, never across a seek', () => {
  const rail = new Crossing();
  const path = { go: 1, wait: 0, pace: 1, loop: [[0, 0], [1, 0]] } as const;
  assert.equal(rail.update(path, TICK_HZ - 1), false);
  assert.equal(rail.update(path, TICK_HZ), true);
  assert.equal(rail.update(path, TICK_HZ), false);
  assert.equal(rail.update(path, 2 * TICK_HZ, 1), false);
});

test('late decodes cannot revive old maps and the PA stops during replay', async () => {
  const started: boolean[] = [];
  const stopped: number[] = [];
  let finish!: (value: object) => void;
  const ctx = {
    state: 'running', currentTime: 0,
    decodeAudioData: async (data: ArrayBuffer) => new Uint8Array(data)[0] === 1 ? new Promise<object>(r => { finish = r; }) : {},
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {} }),
    createBufferSource: () => ({
      loop: false, connect: (node: AudioNode) => node,
      start() { started.push(this.loop); }, stop(t: number) { stopped.push(t); },
    }),
  };
  const out = {} as AudioNode;
  const audio = new MapSound(ctx as unknown as AudioContext, out, out, {
    'bed-airport': 'Ag==', 'bed-canal': 'AQ==', 'map-pa-goose': 'Ag==', 'map-pa-engine': 'Ag==',
  });
  await audio.load();
  audio.update('canal', true);
  audio.update('airport', true);
  finish({});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(started, [true]);
  ctx.currentTime = 5;
  audio.update('airport', true);
  audio.update('airport', true);
  assert.deepEqual(started, [true, false]);
  audio.update('airport', false);
  assert.equal(stopped.length, 1);
  ctx.currentTime = 50;
  audio.update('airport', false);
  assert.equal(started.length, 2);
  audio.update('airport', true);
  audio.update(undefined, false);
  assert.equal(stopped.length, 3);
});
