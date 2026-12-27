import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BUILT, NEXT, PROPOSED } from '../../scripts/catalog/items.ts';
import { CANCELLED, GREYBOX, GREYBOX_OFF, ROSTER } from '../../scripts/catalog/roster.ts';
import { catalog, CATALOG } from '../../scripts/catalog.ts';
import { weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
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

test('what becomes of every item is written down, and the page and the list agree', () => {
  assert.deepEqual(Object.keys(ROSTER).toSorted(), [...WEAPON_IDS].toSorted());
  const count = (plan: string) => WEAPON_IDS.filter((id) => ROSTER[id].plan === plan).length;
  assert.deepEqual(['Always there', 'Priority', 'Optional, by map', 'To be redesigned', 'To be part of maps', 'Retired'].map(count), [1, 13, 2, 6, 2, 7]);
  assert.equal(CANCELLED.size, 11);
  for (const id of CANCELLED) assert.ok(PROPOSED.some((p) => p.id === id), `${id} was proposed`);
  const page = readFileSync(new URL('../../WEAPON_ROSTER.md', import.meta.url), 'utf8');
  const switches = /^ {4}(duck .*)$/m.exec(page)![1]!.split(' ');
  assert.deepEqual(switches.toSorted(), [...GREYBOX_OFF].toSorted(), 'the switches for the greybox');
});

test('the item switches there already are can leave exactly the fourteen for Dead Letter', () => {
  assert.equal(GREYBOX.length, 14);
  const came = new Set<WeaponId>();
  for (let seed = 1; seed <= 12; seed++) {
    const { world } = new Mayhem({ seconds: 60, slots: [0, 1], seed, map: 'corner', humor: 'clean', rules: { ...MAYHEM_RULES, off: [...GREYBOX_OFF] } });
    for (let i = 0; i < 120; i++) came.add(world.supply.pick(i % 6 ? 0 : 2)!);
  }
  assert.deepEqual([...came].toSorted(), [...GREYBOX].toSorted());
  for (const id of came) assert.equal(weapon(id).category, 'standard', `${id} is allowed in Competitive`);
});
