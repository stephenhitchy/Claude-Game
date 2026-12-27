import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BUILT, NEXT, PROPOSED } from '../../scripts/catalog/items.ts';
import { catalog, CATALOG } from '../../scripts/catalog.ts';
import { WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { ACTS } from '../../src/shared/sim/round.ts';

test('ITEM_CATALOG.md says what the registry says', () => {
  assert.ok(readFileSync(CATALOG, 'utf8') === catalog(), 'npm run catalog');
});

test('nothing is in it twice, and nothing that is only an idea is already in the game', () => {
  const ids = [...WEAPON_IDS, ...NEXT.map((p) => p.id), ...PROPOSED.map((p) => p.id)];
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([NEXT.length, PROPOSED.length], [0, 17]);
});

test('whoever makes the sounds can find every one of them', () => {
  const said = Object.values(BUILT).map((b) => b.audio).join(' ');
  const events = readFileSync(new URL('../../AUDIO_EVENTS.md', import.meta.url), 'utf8');
  for (const s of ACTS) {
    assert.ok(said.includes(`\`${s}\``), `${s} in the catalog`);
    assert.ok(events.includes(`\`${s}\``), `${s} in AUDIO_EVENTS.md`);
  }
});
