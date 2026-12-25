import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CHAOS } from '../../src/shared/sim/chaos/settings.ts';
import { ROOTED, THINGS, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { RARITIES, RARITY, rarityOdds, weapon, weaponFromCode, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { LAYOUT } from '../../src/shared/sim/chaos/things.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { STATUS } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
const LEFT = Math.PI;
const UP = -Math.PI / 2;
/** An empty bit of road, with one thing put on it. */
function stage(kind?: ThingKind, x = 6, y = 7) {
  const s = new Street();
  for (const t of [...s.w.things.values()]) if (Math.hypot(t.x - 6, t.y - 7) < 5 && t.kind !== 'bouncer') s.w.remove(t);
  const t = kind ? s.w.spawn(kind, x, y, 0, -1)! : null;
  if (t && ROOTED.has(kind!)) {
    t.fixed = true;
    s.w.rebuildSolids();
  }
  return { s, t: t! };
}

describe('deliveries', () => {
  const share = (weirdness: number) => {
    const m = new Mayhem({ seconds: 60, slots: [0], seed: 4, chaos: { ...CHAOS.party.settings, weirdness } });
    const n: Record<string, number> = {};
    for (let i = 0; i < 6000; i++) {
      const id = m.world.supply.pick();
      n[weapon(id).rarity] = (n[weapon(id).rarity] ?? 0) + 1 / 60;
      n[id] = (n[id] ?? 0) + 1;
    }
    return n;
  };
  test('at Party, most of what lands is rare or better, and common is the exception', () => {
    const n = share(CHAOS.party.settings.weirdness);
    assert.ok(n.common! < 25, `${n.common}% common`);
    assert.ok(n.rare! + n.epic! + n.legendary! > 58);
    assert.ok(n.legendary! > 9 && n.legendary! < 16);
  });
  test('wilder settings are more generous, and Competitive has nothing questionable', () => {
    const [calm, party, wild] = [share(0), share(0.14), share(0.5)];
    assert.ok(calm.legendary! < party.legendary! && party.legendary! < wild.legendary!);
    assert.equal(calm.button ?? 0, 0);
    assert.equal(calm.soda ?? 0, 0);
    for (const w of [0, 0.05, 0.14, 0.3, 1]) assert.ok(Math.abs(rarityOdds(w).reduce((a, b) => a + b, 0) - 100) < 1e-9);
  });
  test('every tier has something in it, and everything can turn up', () => {
    const n = share(0.5);
    for (const id of WEAPON_IDS) if (id !== 'wing') assert.ok((n[id] ?? 0) > 20, `${id}: ${n[id]}`);
    for (const r of RARITIES) assert.ok(WEAPON_IDS.some((id) => weapon(id).rarity === r));
  });
  test('it says where before it lands, for longer the better it is', () => {
    const s = new Street();
    for (const t of [...s.w.things.values()]) if (Math.hypot(t.x - 6, t.y - 7) < 3) s.w.remove(t);
    s.put(0, 14, 7);
    s.put(1, 16, 7);
    s.w.supply.order('eyes', 6, 7);
    s.run(0.1);
    const [d] = s.of('drop');
    assert.deepEqual([weaponFromCode(d!.w), d!.x, d!.y, d!.ms], ['eyes', 600, 700, RARITY.legendary.warn * 1000]);
    assert.equal(s.find('eyes'), undefined, 'not yet');
    s.run(RARITY.legendary.warn + 0.2);
    assert.ok(s.find('crate'), 'good ones come in a crate');
    s.run(2);
    assert.equal(s.find('crate'), undefined, 'which does not survive the landing');
    assert.ok(Math.hypot(s.find('eyes').x - 6, s.find('eyes').y - 7) < 2.5);
    const warns = RARITIES.map((r) => RARITY[r].warn);
    assert.deepEqual(warns, warns.toSorted((a, b) => a - b));
  });
  test('a crate can be stood under, once', () => {
    const { s } = stage();
    s.put(0, 6, 7);
    s.w.supply.order('mic', 6, 7);
    s.run(3.4);
    assert.ok(s.owl(0).hp < 70 && s.owl(0).hp > 0, `hp ${s.owl(0).hp}: it hurts, it does not kill`);
  });
});

describe('picking things up', () => {
  test('a trash can goes over your head, then at somebody', () => {
    const { s, t } = stage('trash', 4.8, 7);
    s.put(0, 4, 7);
    s.put(1, 8, 7);
    s.click(0, RIGHT, 'interact', 0.4);
    assert.equal(s.owl(0).carry, t.id);
    assert.ok(t.z > 1.2);
    s.click(0, RIGHT, 'attack', 1);
    assert.equal(s.owl(0).carry, -1);
    assert.ok(s.owl(1).hp < 85, `hp ${s.owl(1).hp}`);
    assert.equal(s.of('hit').find((e) => e.p === 1)!.by, 0);
    assert.equal(s.owl(0).stats.hurled, 1);
  });
  test('being hit makes you drop it', () => {
    const { s, t } = stage('mailbox', 4.8, 7);
    s.put(0, 4, 7);
    s.put(1, 3, 7);
    s.give(1, 'pan');
    s.click(0, RIGHT, 'interact', 0.2);
    assert.equal(t.held, 0);
    s.click(1, RIGHT, 'attack', 0.4);
    assert.equal(s.owl(0).carry, -1);
    assert.equal(t.held, -1);
  });
  test('a lit duck keeps ticking in your wings', () => {
    const { s, t } = stage('duck', 4.7, 7);
    t.fuse = 1.2;
    s.put(0, 4, 7);
    s.put(1, 15, 2);
    s.click(0, RIGHT, 'interact', 0.3);
    assert.equal(t.held, 0);
    s.run(1.5);
    assert.ok(s.owl(0).hp < 60 || s.owl(0).dead > 0);
  });
  test('raccoons do not care to be carried', () => {
    const { s, t } = stage('raccoon', 4.7, 7);
    s.put(0, 4, 7);
    s.put(1, 15, 2);
    s.click(0, RIGHT, 'interact', 0.2);
    assert.equal(t.held, 0);
    s.run(1.6);
    assert.equal(t.held, -1);
    assert.ok(s.owl(0).hp < 100);
  });
  test('nobody lifts a car without an energy drink', () => {
    const { s, t } = stage('car', 6, 7);
    s.put(0, 4.3, 7);
    s.put(1, 11, 7);
    s.click(0, RIGHT, 'interact', 0.2);
    assert.equal(s.owl(0).carry, -1);
    s.give(0, 'drink');
    s.click(0, RIGHT, 'item', 0.7);
    assert.ok(s.owl(0).big > 5);
    s.click(0, RIGHT, 'interact', 0.3);
    assert.equal(s.owl(0).carry, t.id);
    assert.equal(t.fixed, false);
    s.click(0, RIGHT, 'attack', 1.2);
    assert.ok(s.kill(1), 'and nobody forgets being hit with one');
    assert.equal(s.kill(1)!.by, 0);
  });
});

describe('odd weapons', () => {
  test('balloons lift an owl, who comes down again unhurt', () => {
    const { s } = stage();
    s.put(0, 4, 7);
    s.put(1, 5.2, 7);
    s.give(0, 'balloons');
    s.click(0, RIGHT, 'attack', 1.6);
    assert.ok(s.owl(1).body.z > 2.4, `z ${s.owl(1).body.z}`);
    assert.ok(s.m.snapshot(false).q![1]![8] & STATUS.floating);
    s.run(3.2);
    assert.equal(s.owl(1).body.z, 0);
    assert.ok(s.owl(1).hp > 90);
  });
  test('balloons lift a parked car, and the car comes down as a car', () => {
    const { s, t } = stage('car', 6.4, 7);
    s.put(0, 4.4, 7);
    s.put(1, 16, 2);
    s.give(0, 'balloons');
    s.click(0, RIGHT, 'attack', 2.5);
    assert.ok(t.z > 3, `z ${t.z}`);
    s.put(0, 1, 11);
    s.run(4);
    assert.ok(s.of('boom').length >= 1, 'which means it explodes');
    assert.equal(s.owl(0).stats.property > 8000, true, 'on somebody\'s bill');
  });
  test('a hydrant let down from a height is a fountain wherever it lands', () => {
    const { s } = stage('hydrant', 5.2, 7);
    s.put(0, 4, 7);
    s.put(1, 16, 2);
    s.give(0, 'balloons');
    s.click(0, RIGHT, 'attack', 6);
    const g = s.w.zones.find((z) => z.kind === 'geyser')!;
    assert.ok(g && Math.hypot(g.x - 5.2, g.y - 7) > 0.8);
  });
  test('googly eyes: a mailbox goes for the nearest owl who is not you', () => {
    const { s, t } = stage('mailbox', 5.2, 7);
    s.put(0, 4, 7);
    s.put(1, 10, 7);
    s.give(0, 'eyes');
    s.click(0, RIGHT, 'attack', 3);
    assert.ok(s.owl(1).hp < 90, `hp ${s.owl(1).hp}`);
    assert.equal(s.owl(0).hp, 100);
    assert.equal(s.of('hit').find((e) => e.p === 1)!.by, 0);
    assert.ok(t.alive > 0);
  });
  test('hit it and it changes sides', () => {
    const { s, t } = stage('mailbox', 6, 7);
    s.put(0, 14, 7);
    s.put(1, 4.7, 7);
    s.w.tricks.wake(t, 0, s.w.note('swing', 'eyes', 0, -1));
    assert.equal(t.master, 0);
    s.click(1, RIGHT, 'attack', 0.3);
    assert.equal(t.master, 1);
  });
  test('a street light that has been for a walk is a street light somewhere else', () => {
    const { s, t } = stage('lamp', 5.2, 7);
    s.put(0, 4, 7);
    s.put(1, 11, 7, 5000);
    s.give(0, 'eyes');
    s.click(0, RIGHT, 'attack', 12);
    if (!t.broken) {
      assert.ok(t.fixed);
      assert.ok(Math.hypot(t.x - 5.2, t.y - 7) > 2);
      assert.equal(s.w.clear(t.x, t.y, 0.3), false, 'and in the way there');
    }
  });
  test('the plunger brings light things to you, and you to heavy things', () => {
    const a = stage('trash', 8, 7);
    a.s.put(0, 3, 7);
    a.s.put(1, 16, 2);
    a.s.give(0, 'plunger');
    a.s.click(0, RIGHT, 'attack', 1);
    assert.equal(a.s.owl(0).carry, a.t.id, 'caught it');
    const b = stage('dumpster', 9, 7);
    b.s.put(0, 3, 7);
    b.s.put(1, 16, 2);
    b.s.give(0, 'plunger');
    b.s.click(0, RIGHT, 'attack', 1);
    assert.ok(b.s.owl(0).body.x > 5.6, `x ${b.s.owl(0).body.x}`);
    assert.equal(b.t.x, 9);
    assert.equal(b.s.owl(0).hp, 100, 'arriving is free');
  });
  test('the plunger fetches people', () => {
    const { s } = stage();
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    s.give(0, 'plunger');
    s.click(0, RIGHT, 'attack', 0.9);
    assert.ok(s.owl(1).body.x < 6, `x ${s.owl(1).body.x}`);
  });
  test('hold on to a taxi and go where it goes', () => {
    const { s } = stage();
    s.put(0, 7, 8.6);
    s.put(1, 16, 2);
    s.give(0, 'plunger');
    s.w.taxi = { lane: 0, dir: 1, left: 0.01, cause: -1 };
    let near = false;
    s.run(1.6, () => {
      const t = s.find('taxi');
      const b = s.owl(0).body;
      const go = !!t && !near && t.x > 5.4 && t.x < 8;
      if (go) near = true;
      return { 0: { aim: t ? Math.atan2(t.y - b.y, t.x + 1 - b.x) : UP, buttons: go ? 1 : 0 } };
    });
    assert.ok(near);
    assert.ok(s.owl(0).body.x > 10, `x ${s.owl(0).body.x}`);
  });
  test('the mic breaks windows and sends people away', () => {
    const { s } = stage();
    s.put(0, 6.85, 2.6);
    s.put(1, 6.85, 1.2);
    s.give(0, 'mic');
    const win = [...s.w.things.values()].find((t) => t.kind === 'window' && t.x === 6.85)!;
    s.click(0, UP, 'attack', 0.8);
    assert.ok(win.broken);
    assert.ok(s.owl(1).hp < 100);
    assert.equal(s.of('blare').length, 1);
  });
  test('on the dance floor everybody dances, then nobody has to for a while', () => {
    const { s } = stage('trash', 7, 8);
    s.put(0, 14, 7);
    s.put(1, 6, 7);
    s.w.tricks.party(6, 7, 3, s.w.note('throw', 'disco', 0, -1));
    let danced = 0;
    s.run(3.4, () => {
      if (s.owl(1).dance > 0) danced++;
      return { 1: { x: 1 } };
    });
    assert.ok(danced > 30 && danced < 60, `${danced} ticks`);
    assert.equal(s.owl(1).stats.danced, 1);
    assert.ok(s.owl(1).hp === 100, 'dancing is free');
  });
  test('a shaken soda leaves by itself and does not stay', () => {
    const { s } = stage();
    s.put(0, 4, 7);
    s.put(1, 16, 2);
    s.give(0, 'soda');
    s.click(0, RIGHT, 'attack', 0.6);
    const b = s.find('soda');
    assert.ok(Math.hypot(b.vx, b.vy) > 9);
    s.run(3.2);
    assert.equal(s.find('soda'), undefined);
    assert.ok(s.of('spray').length);
  });
});

describe('moves', () => {
  test('two swings that meet hurt nobody', () => {
    const { s } = stage();
    s.put(0, 5, 7);
    s.put(1, 6.3, 7);
    s.give(0, 'bat');
    s.give(1, 'bat');
    s.run(0.6, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? 1 : 0 }, 1: { aim: LEFT, buttons: i < 2 ? 1 : 0 } }));
    assert.deepEqual([s.owl(0).hp, s.owl(1).hp], [100, 100]);
    assert.ok(s.of('fx').some((e) => e.id === 'clash'));
    assert.ok(s.owl(1).body.x - s.owl(0).body.x > 2);
  });
  test('two owls who never stop swinging do not bounce off each other for ever', () => {
    const { s } = stage();
    s.put(0, 5, 7);
    s.put(1, 5.9, 7);
    s.run(6, () => {
      const [a, b] = [s.owl(0).body, s.owl(1).body];
      const go = (p: typeof a, q: typeof a) => ({ x: Math.sign(q.x - p.x) * (Math.abs(q.x - p.x) > 0.9 ? 1 : 0), aim: Math.atan2(q.y - p.y, q.x - p.x), buttons: 1 });
      return { 0: go(a, b), 1: go(b, a) };
    });
    assert.ok(s.of('fx').some((e) => e.id === 'clash'));
    assert.ok(s.of('hit').length >= 4, `${s.of('hit').length} hits`);
  });
  test('attack in the air and you come down on somebody', () => {
    const { s } = stage();
    s.put(0, 5, 7);
    s.put(1, 6, 7);
    Object.assign(s.owl(0).body, { z: 2.5, vz: 1 });
    s.click(0, RIGHT, 'attack', 0.8);
    assert.ok(s.owl(1).hp < 90, `hp ${s.owl(1).hp}`);
    assert.equal(s.owl(0).hp, 100);
    assert.equal(s.owl(0).stats.flops, 1);
  });
  test('an energy drink wears off all at once', () => {
    const { s } = stage('lamp', 7, 7);
    s.put(0, 4, 7);
    s.put(1, 16, 2);
    s.give(0, 'drink');
    s.click(0, RIGHT, 'item', 0.6);
    s.run(1.4, () => ({ 0: { x: 1 } }));
    assert.ok(s.of('break').length, 'walked through a lamp');
    // Out of the sparks, or there is nobody left to come down.
    s.put(0, 4, 11.6);
    s.run(6);
    assert.equal(s.owl(0).big, 0);
    assert.ok(s.of('fx').some((e) => e.id === 'shrink'));
  });
});

test('every weapon has a body on the street, a way to be beaten and a place on the list', () => {
  for (const id of WEAPON_IDS as WeaponId[]) {
    if (id === 'wing') continue;
    assert.equal((THINGS[id as ThingKind] as { weapon?: string }).weapon, id);
    assert.ok(weapon(id).counterplay.length > 10);
  }
  // Sent by position. The first five have been there since the beginning.
  assert.deepEqual(WEAPON_IDS.slice(0, 5), ['wing', 'pan', 'bat', 'duck', 'button']);
  assert.ok(LAYOUT.length < 100);
});
