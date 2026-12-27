import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { kindCode } from '../../src/shared/sim/chaos/things.ts';
import { actionPitch, standby, standbyCue } from '../../src/client/standbyAudio.ts';
import { ACTS } from '../../src/shared/sim/round.ts';

const wav = (id: string) => new URL(`../../src/client/foley/${id}.wav`, import.meta.url);

test('every recording that was waiting has something to go with, and the other way round', () => {
  const used = new Set((['chair', 'goose', 'label'] as const).flatMap((w) => ACTS.map((s) => standbyCue(w, s)).filter((c) => !!c)));
  assert.deepEqual([...used].sort(), Object.keys(standby).sort());
  for (const id of used) assert.ok(existsSync(wav(id!)), id!);
});
test('a chair never plays a cart, and a cart never plays a chair', () => {
  assert.equal(standbyCue('chair', 'scoop'), 'detail-chair-scoop');
  assert.equal(standbyCue('trolley', 'scoop'), undefined);
  assert.equal(standbyCue('plunger', 'arrive'), undefined);
  assert.equal(standbyCue('goose', 'arrive'), 'detail-goose-arrive');
  assert.equal(standbyCue('label', 'post'), 'detail-label-post');
  assert.equal(standbyCue('goose', 'breath'), 'detail-goose-breath');
  assert.equal(standbyCue('chair','post'),null);
});
test('they are the files that ChatGPT made', () => {
  const sum = createHash('sha256');
  const originals = Object.keys(standby).filter(id=>id !== 'detail-goose-breath' && id !== 'detail-label-post');
  assert.equal(originals.length,16);
  for (const id of originals.sort()) sum.update(readFileSync(wav(id)));
  assert.equal(sum.digest('hex').slice(0, 16), '0d090954205120e3');
});

test('inhalation ends before the honk, launch before the earliest possible landing', () => {
  const seconds = (key:string) => {
    const b = readFileSync(wav(key));
    assert.equal(b.toString('ascii',0,4),'RIFF');
    return (b.length-44)/b.readUInt32LE(28);
  };
  const breath = seconds('detail-goose-breath');
  assert.ok(breath > .23 && breath/.97 < .32);
  const launch = seconds('detail-label-post');
  assert.ok(launch > .35);
  const light = actionPitch('post',kindCode('can'));
  const heavy = actionPitch('post',kindCode('car'));
  assert.ok(light > 1 && heavy < 1);
  assert.ok(launch/light/.97 < .42 && launch/heavy/.97 < .85);
  assert.equal(actionPitch('post',-1),1);
  assert.equal(actionPitch('post'),1);
  assert.ok(actionPitch('spin',1500) > actionPitch('spin',500));
});
