import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { standby, standbyCue } from '../../src/client/standbyAudio.ts';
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
  // Ours, but nothing recorded yet: a placeholder, and not somebody else's.
  assert.equal(standbyCue('label', 'post'), null);
});
test('they are the files that ChatGPT made', () => {
  const sum = createHash('sha256');
  for (const id of Object.keys(standby).sort()) sum.update(readFileSync(wav(id)));
  assert.equal(sum.digest('hex').slice(0, 16), '0d090954205120e3');
});
