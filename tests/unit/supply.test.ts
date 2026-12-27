import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { ClientMessage } from '../../src/shared/protocol.ts';
import { MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { SUPPLY, SUPPLY_IDS, type SupplyId } from '../../src/shared/sim/chaos/supply.ts';
import { RARITIES, rarityOdds, weapon, weaponFromCode, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { MAP_IDS, type MapId, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { Street } from '../helpers/street.ts';

/** A round nobody plays: people stand where they are put, and things arrive. */
function quiet(o: { players?: number; supply?: SupplyId; seed?: number; seconds?: number; map?: MapId; weapons?: number } = {}) {
  const slots = Array.from({ length: o.players ?? 8 }, (_, i) => i);
  const m = new Mayhem({
    seconds: o.seconds ?? 120, slots, seed: o.seed ?? 5, map: o.map ?? 'yard', humor: 'clean',
    rules: { ...MAYHEM_RULES, ...(o.supply ? { supply: o.supply } : {}), ...(o.weapons ? { weapons: o.weapons } : {}) },
  });
  m.world.taxiIn = Infinity;
  for (const s of slots) m.world.setAway(s, false);
  const sent: Array<{ t: number; id: WeaponId; x: number; y: number }> = [];
  let most = 0;
  const step = () => {
    m.tick(new Map());
    for (const e of m.snapshot(false).e ?? []) if (e.k === 'drop') sent.push({ t: m.tickCount / TICK_HZ, id: weaponFromCode(e.w)!, x: e.x / 100, y: e.y / 100 });
    most = Math.max(most, m.world.supply.about);
  };
  const lying = () => [...m.world.things.values()].filter((t) => t.spec.weapon);
  return { m, w: m.world, sent, step, lying, run: (s: number) => { for (let i = 0; i < s * TICK_HZ; i++) step(); }, most: () => most };
}

describe('platforms', () => {
  test('every item there is comes from one, and each of them is where it always was', () => {
    for (const map of MAP_IDS) {
      const q = quiet({ map, seconds: 60, seed: 3 });
      const places = MAPS[map].pads.map(([x, y]) => `${x},${y}`);
      for (let i = 0; i < 55 * TICK_HZ; i++) {
        q.step();
        if (i % 90 === 0 && q.lying()[0]) q.w.remove(q.lying()[0]!);
      }
      assert.ok(q.sent.length > places.length, `${map}: ${q.sent.length}`);
      assert.deepEqual(q.sent.filter((e) => !places.includes(`${e.x},${e.y}`)), [], map);
    }
  });

  test('taking one empties that one, and that one only, for as long as the host said', () => {
    for (const supply of ['scarce', 'balanced', 'generous', 'everywhere'] as const) {
      const q = quiet({ supply, seconds: 170 });
      q.run(16);
      assert.equal(q.w.supply.about, q.w.supply.pads.length, 'all of them to begin with');
      const [good, plain] = [q.w.supply.pads[0]!, q.w.supply.pads[2]!];
      for (const p of [good, plain]) q.w.remove(q.w.things.get(p.thing)!);
      const from = q.m.tickCount;
      const back = new Map<object, number>();
      for (let i = 0; i < 90 * TICK_HZ; i++) {
        q.step();
        for (const p of [good, plain]) if (p.thing >= 0 && !back.has(p)) back.set(p, (q.m.tickCount - from) / TICK_HZ);
      }
      assert.ok(Math.abs(back.get(plain)! - SUPPLY[supply].back) < 0.2, `${supply}: ${back.get(plain)}`);
      assert.ok(Math.abs(back.get(good)! - SUPPLY[supply].back * 1.5) < 0.2, `${supply}, the good one: ${back.get(good)}`);
    }
  });

  test('the good one never has anything ordinary on it', () => {
    const q = quiet({ seed: 2 });
    for (let i = 0; i < 400; i++) assert.ok(RARITIES.indexOf(weapon(q.w.supply.pick(2)!).rarity) >= 2);
  });

  test('nothing moves what is on one but somebody picking it up', () => {
    const s = new Street({ slots: [0, 1], real: true });
    s.w.supply.idle = false;
    s.run(4);
    const p = s.w.supply.pads[1]!;
    const id = p.thing;
    s.w.addBlast(p.x + 0.6, p.y, 3, 60, s.w.note('blast', 'duck', 1, -1), 'duck', p.z);
    s.put(1, p.x - 1.2, p.y);
    s.run(1, () => ({ 1: { x: 0, y: 0, aim: 0, buttons: 1 } }));
    const t = s.w.things.get(id)!;
    assert.deepEqual([t.x, t.y, t.z], [p.x, p.y, p.z]);
    s.put(0, p.x, p.y);
    s.run(0.4);
    assert.ok(!s.w.things.has(id) && (s.owl(0).hand || s.owl(0).item), 'and that is how you do it');
    assert.ok(Math.abs(s.owl(0).body.z - p.z) < 0.02, 'standing on it, not in it');
  });

  test('everybody is told how long is left, and only when it has changed', () => {
    const q = quiet({ seconds: 60 });
    assert.equal(q.m.snapshot(true).pd!.length, MAPS.yard.pads.length);
    q.run(16);
    assert.equal(q.m.snapshot(false).pd, undefined);
    q.w.remove(q.w.things.get(q.w.supply.pads[1]!.thing)!);
    q.m.tick(new Map());
    assert.equal(q.m.snapshot(false).pd![1], SUPPLY.balanced.back * 1000);
  });

  test('five settings, from none to too many, and an exact number still wins', () => {
    const sent = SUPPLY_IDS.map((supply) => {
      const q = quiet({ supply, seconds: 90 });
      for (let i = 0; i < 85 * TICK_HZ; i++) {
        q.step();
        if (i % 40 === 0 && q.lying()[0]) q.w.remove(q.lying()[0]!);
      }
      return q.sent.length;
    });
    assert.equal(sent[0], 0);
    assert.deepEqual(sent, sent.toSorted((a, b) => a - b));
    assert.ok(sent[4]! > sent[2]! * 1.5, sent.join(' '));
    const three = quiet({ weapons: 3 });
    three.run(20);
    assert.equal(three.most(), 3);
    assert.equal(quiet({ supply: 'bare' }).w.supply.unpack('bat', 'none', 5, 5, 0), null, 'not out of a machine either');
  });

  test('a better one that was dropped waits longer, and none is taken from under your nose', () => {
    const { waits } = SUPPLY.balanced;
    assert.deepEqual(RARITIES.map((r) => waits[r]), [16, 18, 20, 24, 28]);
    const s = new Street({ slots: [0] });
    const gone = (near: boolean) => {
      s.put(0, near ? 7 : 3, 9.5);
      s.give(0, 'bat');
      const t = s.w.supply.unpack('pan', 'none', near ? 9.4 : 12, 9.5, 0)!;
      let n = 0;
      while (s.w.things.has(t.id) && n < 40 * TICK_HZ) {
        s.run(1 / TICK_HZ);
        n++;
      }
      return n / TICK_HZ;
    };
    assert.ok(Math.abs(gone(false) - 16) < 0.2);
    const held = gone(true);
    assert.ok(held > 21 && held < 23, `${held}`);
  });

  test('the host may ask for it, and may not make it up', () => {
    assert.ok(ClientMessage.safeParse({ t: 'settings', supply: 'scarce', flap: false }).success);
    for (const bad of [{ supply: 'infinite' }, { flap: 'yes' }, { supply: 5 }]) assert.ok(!ClientMessage.safeParse({ t: 'settings', ...bad }).success);
  });
});

describe('which weapons they are', () => {
  /** One after another, with nobody touching them. */
  const picks = (n: number, seed: number) => {
    const { w } = quiet({ seed });
    const out: WeaponId[] = [];
    for (let i = 0; i < n; i++) {
      const id = w.supply.pick()!;
      out.push(id);
      w.remove(w.supply.fill(w.supply.pads[1]!, 1, id)!);
    }
    return out;
  };

  test('as good as they ever were', () => {
    const all = [1, 2, 3, 4].flatMap((s) => picks(1500, s));
    const odds = rarityOdds(0.14);
    RARITIES.forEach((r, i) => {
      const got = (all.filter((id) => weapon(id).rarity === r).length / all.length) * 100;
      assert.ok(Math.abs(got - odds[i]!) < 5, `${r}: ${got.toFixed(1)} and not ${odds[i]}`);
    });
  });

  test('seldom the same one again, and everything turns up', () => {
    const all = picks(3000, 9);
    const again = (k: number) => all.filter((id, i) => i >= k && all.slice(i - k, i).includes(id)).length / all.length;
    assert.ok(again(1) < 0.04, `${again(1)} twice running`);
    assert.ok(again(3) < 0.14, `${again(3)} within three`);
    // All but the bell, which does not come out this early.
    assert.equal(new Set(picks(160, 3)).size, WEAPON_IDS.length - 2);
  });

  test('more kinds of thing is not more things', () => {
    // How many there are is how many platforms there are. What is on them is the only part that changes.
    for (const map of MAP_IDS) {
      const most = (off: WeaponId[]) => {
        const q = new Mayhem({ map, seconds: 60, slots: [0], seed: 5, rules: { ...MAYHEM_RULES, off } });
        let n = 0;
        for (let i = 0; i < 25 * TICK_HZ; i++) {
          q.tick(new Map());
          n = Math.max(n, [...q.world.things.values()].filter((t) => t.spec.weapon).length);
        }
        return n;
      };
      assert.equal(most([]), most(['umbrella', 'trolley']), map);
      assert.equal(most([]), MAPS[map].pads.length, map);
    }
  });

  test('not where the last one of them came down', () => {
    let near = 0;
    let of = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const q = quiet({ seed, supply: 'everywhere', seconds: 90 });
      for (let i = 0; i < 80 * TICK_HZ; i++) {
        q.step();
        if (i % 45 === 0 && q.lying()[0]) q.w.remove(q.lying()[0]!);
      }
      q.sent.forEach((s, i) => {
        const was = q.sent.slice(Math.max(0, i - 6), i).findLast((o) => o.id === s.id);
        if (!was) return;
        of++;
        if (Math.hypot(was.x - s.x, was.y - s.y) < 6) near++;
      });
    }
    assert.ok(of > 20 && near / of < 0.1, `${near} of ${of}`);
  });

  test('the same seed sends the same things to the same places', () => {
    const one = () => {
      const q = quiet({ seed: 77, seconds: 60 });
      q.run(50);
      return q.sent;
    };
    assert.deepEqual(one(), one());
  });
});
