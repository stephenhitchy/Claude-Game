import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { describe, test } from 'node:test';
import { ClientMessage } from '../../src/shared/protocol.ts';
import { pickOddity } from '../../src/shared/sim/chaos/oddities.ts';
import { MAP_IDS } from '../../src/shared/sim/chaos/maps.ts';
import { CHAOS, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { RARITIES, weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';

const ITEMS = WEAPON_IDS.filter((id) => weapon(id).weight > 0);
const round = (off: WeaponId[], o: { seconds?: number; map?: 'corner' | 'yard' | 'casino'; seed?: number; weirdness?: number } = {}) => new Mayhem({
  seconds: o.seconds ?? 60, slots: [0, 1], seed: o.seed ?? 3, map: o.map ?? 'corner', humor: 'clean', rules: { ...MAYHEM_RULES, off, supply: 'everywhere' },
  chaos: { ...CHAOS.chaos.settings, ...(o.weirdness === undefined ? {} : { weirdness: o.weirdness }) },
});
/** Everything that has ever been lying about, held or worn. */
function seen(m: Mayhem, each: (m: Mayhem) => void = () => {}): Set<WeaponId> {
  const out = new Set<WeaponId>();
  while (!m.over) {
    m.tick(new Map());
    each(m);
    for (const t of m.world.things.values()) if (t.spec.weapon) out.add(t.spec.weapon);
    for (const f of m.world.fighters.values()) for (const h of [f.hand, f.item]) if (h) out.add(h.id);
  }
  return out;
}

describe('switching items off', () => {
  test('what is off does not turn up, from a platform or a care package or the sky, and what is on still does', () => {
    const off: WeaponId[] = ['bat', 'duck', 'eyes', 'mic', 'button'];
    const all = new Set<WeaponId>();
    for (const map of ['corner', 'yard', 'casino'] as const) {
      // Somebody keeps taking everything, so that a lot of it goes by.
      const got = seen(round(off, { map }), (m) => {
        if (m.tickCount % 60 === 0) for (const p of m.world.supply.pads) if (p.thing >= 0) m.world.remove(m.world.things.get(p.thing)!);
        if (m.tickCount % 400 === 0) m.world.punish(m.world.spawn('parcel', 9, 11, 0, -1)!, 999, -1);
      });
      for (const id of got) all.add(id);
    }
    for (const id of off) assert.ok(!all.has(id), `${id} got in`);
    assert.deepEqual([...all].sort(), ITEMS.filter((id) => !off.includes(id)).sort());
  });
  test('one thing on means only that, on the good platform as well', () => {
    for (const id of ITEMS) {
      const m = round(ITEMS.filter((o) => o !== id), { seconds: 20 });
      assert.deepEqual([...seen(m)], [id]);
    }
  });
  test('the good platform has the best of what is on', () => {
    const m = round(ITEMS.filter((id) => !['pan', 'duck', 'bat'].includes(id)));
    for (let i = 0; i < 60; i++) assert.equal(m.world.supply.pick(2), 'duck');
    const free = round([]);
    for (let i = 0; i < 200; i++) assert.ok(RARITIES.indexOf(weapon(free.world.supply.pick(2)!).rarity) >= 2);
  });
  test('everything off is a round with empty platforms and no timers on them, and nothing falls over', () => {
    const m = round([...ITEMS], { seconds: 30 });
    assert.equal(m.world.supply.pick(), null);
    assert.deepEqual([...seen(m)], []);
    assert.deepEqual(m.snapshot(true).pd ?? [], []);
  });
  test('only things that a tame evening would not have: also nothing', () => {
    const silly = ITEMS.filter((id) => weapon(id).category !== 'standard');
    const m = round(ITEMS.filter((id) => !silly.includes(id)), { seconds: 15, weirdness: 0 });
    assert.equal(m.world.supply.pick(2), null);
    assert.deepEqual([...seen(m)], []);
  });
  test('it does not rain ducks if ducks are off', () => {
    const rng = makeRng(4);
    const n = (off: string[]) => Array.from({ length: 800 }, () => pickOddity(rng, CHAOS.party.settings, true, off)).filter((id) => id === 'duckRain').length;
    assert.ok(n([]) > 20);
    assert.equal(n(['duck']), 0);
  });
  test('outside, something switched off goes away while you are looking at it', () => {
    const m = new Hangout({ slots: [0], seed: 5 });
    const kinds = () => m.world.supply.pads.flatMap((p) => (p.thing >= 0 ? [m.world.things.get(p.thing)!.spec.weapon!] : []));
    for (let i = 0; i < 600; i++) m.tick(new Map());
    const was = kinds();
    assert.ok(was.length > 0);
    m.world.rules.off = was;
    for (let i = 0; i < 90; i++) m.tick(new Map());
    assert.ok(kinds().every((id) => !was.includes(id)));
  });
});

describe('the setup screen', () => {
  test('there is a picture of every map and every item, and none of them is heavy', () => {
    let all = 0;
    for (const name of [...MAP_IDS, ...ITEMS.map((id) => `item-${id}`)]) {
      const { size } = statSync(new URL(`../../public/previews/${name}.webp`, import.meta.url));
      assert.ok(size > 1500 && size < 100_000, `${name}: ${size}. Missing or new: npm run previews`);
      all += size;
    }
    assert.ok(all < 1_100_000, `${all}`);
  });
  test('the list of what is off is a list of real items', () => {
    const ok = (off: unknown) => ClientMessage.safeParse({ t: 'settings', off }).success;
    assert.ok(ok([]) && ok(['bat']) && ok(ITEMS));
    assert.ok(!ok(['bazooka']) && !ok('bat') && !ok(Array.from({ length: 40 }, () => 'bat')));
  });
});
