import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Crossing, MapSound, beds, depotCue, depotMix, geodeMix, hazardCue, hazardMix, sorterSpace, toolCue, toolMix, paKeys } from '../../src/client/mapAudio.ts';
import { ACTS } from '../../src/shared/sim/round.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { TICK_HZ } from '../../src/shared/constants.ts';

test('every map has an audible bed and all 35 map cues ship', () => {
  const recorded = Object.entries(beds).filter(([, gain]) => gain > 0).map(([id]) => id);
  assert.deepEqual(recorded.sort(), Object.keys(MAPS).sort());
  for (const key of [...recorded, 'geode']) {
    const b = readFileSync(new URL('../../src/client/foley/bed-' + key + '.mp3', import.meta.url));
    assert.ok(b.length > 50000 && b.length < 160000);
  }
  const clips = [...Object.keys(hazardMix), ...Object.keys(toolMix), ...Object.keys(depotMix), ...paKeys, 'map-bellcap'];
  assert.equal(clips.length, 35);
  for (const key of clips) {
    const bytes = readFileSync(new URL('../../src/client/foley/' + key + '.wav', import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt16LE(34), 16);
  }
});

test('Geode water follows the actual cavern roof and fades through each mouth', () => {
  for (const [x, y] of [[28, 11], [31, 25], [28, 33]] as const) {
    assert.equal(geodeMix({ x: x - 4, y, z: 0 }), 0);
    assert.equal(geodeMix({ x: x - 1.5, y, z: 0 }), .5);
    assert.equal(geodeMix({ x: x + 2, y, z: 0 }), 1);
    assert.equal(geodeMix({ x: x + 2, y, z: 3.6 }), 0);
  }
  assert.equal(geodeMix(), 0);
});

test('a launch has one directional voice per coral cap, reset on a new take, both beds retire on exit', async () => {
  const started: string[] = [], stopped: string[] = [], pans: number[] = [];
  const ctx = {
    currentTime: 0, state: 'running',
    decodeAudioData: async (data: ArrayBuffer) => Buffer.from(data).toString(),
    createStereoPanner: () => ({ pan: { setValueAtTime(v: number) { pans.push(v); } }, connect() {} }),
    createGain: () => ({ gain: { setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {} }),
    createBufferSource: () => ({
      buffer: '', connect: (node: AudioNode) => node,
      start() { started.push(this.buffer); }, stop() { stopped.push(this.buffer); },
    }),
  };
  const keys = ['bed-lantern', 'bed-geode', 'map-bellcap'];
  const out = {} as AudioNode;
  const audio = new MapSound(ctx as unknown as AudioContext, out, out, out, Object.fromEntries(keys.map(k => [k, btoa(k)])));
  const here = { x: 25, y: 22, z: 0 };
  audio.update('lantern', true, here, 0, 1);
  await audio.load();
  const event = { k: 'fx', id: 'boing', x: 2300, y: 3280, z: 24 } as const;
  assert.ok(!audio.bell({ ...event, id: 'boink' }));
  assert.ok(!audio.bell({ ...event, x: 2520, y: 1050, z: 250 }));
  assert.ok(audio.bell(event) && audio.bell(event));
  assert.ok(audio.bell({ ...event, x: 3930, y: 1760, z: 384 }));
  assert.equal(pans.length, 2);
  assert.ok(pans[0]! > 0 && pans[1]! < 0);
  audio.update('lantern', true, here, Math.PI, 2);
  assert.ok(audio.bell(event) && pans[2]! < 0);
  audio.update(undefined, false);
  assert.equal(started.length, 5);
  assert.deepEqual(stopped.sort(), started.sort());
  assert.ok(!audio.bell(event));
});

test('only a premium weapon landing in the Well rings the bell, and a big hit has two perspectives', () => {
  const [x, y] = MAPS.deadletter.pads[0]!;
  const drop = { k: 'drop', w: weaponCode('lance'), ms: 0, x: x * 100, y: y * 100 } as const;
  for (const id of ['lance', 'maul', 'sniper'] as const) {
    assert.equal(depotCue({ ...drop, w: weaponCode(id) }, 0), 'map-well');
  }
  assert.equal(depotCue({ ...drop, w: weaponCode('aurum') }, 0), undefined);
  assert.equal(depotCue({ ...drop, x: 160 }, 0), undefined);
  assert.equal(depotCue({ ...drop, ms: 500 }, 0), undefined);
  const hit = { k: 'hit', p: 1, by: 2, d: 150, x: 0, y: 0, z: 0, m: 'crush', a: 0, f: 1 } as const;
  assert.equal(depotCue(hit, 1), 'map-hurt');
  assert.equal(depotCue(hit, 2), 'map-heavy');
  assert.equal(depotCue({ ...hit, d: 149 }, 1), undefined);
});

test('the hall is louder nearby and changes sides when the listener turns', () => {
  const yard = { x: 17, y: 28, z: .9 };
  const far = sorterSpace(yard, 0);
  assert.ok(far.gain > 0 && far.gain < sorterSpace({ x: 17, y: 15, z: 1 }, 0).gain);
  assert.ok(far.pan < 0 && sorterSpace(yard, Math.PI).pan > 0);
  assert.equal(sorterSpace(undefined, 0).pan, 0);
});

test('one sound per sorter stage and load stage, even when the four belts report together', async () => {
  const started: string[] = [];
  const stopped: string[] = [];
  const ctx = {
    state: 'running', currentTime: 0,
    decodeAudioData: async (data: ArrayBuffer) => Buffer.from(data).toString(),
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect() {} }),
    createBufferSource: () => ({
      buffer: '', connect: (node: AudioNode) => node,
      start() { started.push(this.buffer); }, stop() { stopped.push(this.buffer); },
    }),
  };
  const out = {} as AudioNode;
  const data = Object.fromEntries(Object.keys(depotMix).map(key => [key, btoa(key)]));
  const audio = new MapSound(ctx as unknown as AudioContext, out, out, out, data);
  audio.update('deadletter', true);
  await audio.load();
  const round = new FreeForAll({ slots: [0, 1], seed: 49, map: 'deadletter' });
  const { world } = round;
  world.supply.idle = true;
  world.machines.works.pull('sorter', -1);
  world.machines.works.pull('load', -1);
  for (let i = 0; i < TICK_HZ * 10; i++) {
    ctx.currentTime = i / TICK_HZ;
    round.tick(new Map());
    for (const e of round.snapshot(false).e ?? []) {
      if (e.k === 'gig') audio.depot(e, 0);
    }
  }
  assert.deepEqual(started, ['map-sorter', 'map-creak', 'map-reverse', 'map-load', 'map-reset', 'map-winch']);
  audio.update('deadletter', false, undefined, 0, 1);
  assert.deepEqual(stopped, started);
  assert.ok(audio.depot({ k: 'gig', id: 'works', s: 0, x: 0, y: 0, z: 0 }, 0));
  assert.equal(started.length, 7);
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
  const audio = new MapSound(ctx as unknown as AudioContext, out, out, out, {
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
