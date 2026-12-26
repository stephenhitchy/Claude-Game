import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { ClientMessage } from '../../src/shared/protocol.ts';
import { MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { SUPPLY, SUPPLY_IDS, type SupplyId } from '../../src/shared/sim/chaos/supply.ts';
import { RARITIES, rarityOdds, weapon, weaponFromCode, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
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
/** Everybody has just helped themselves. */
const clearOut = (q: ReturnType<typeof quiet>) => {
  for (const t of q.lying()) q.w.remove(t);
};

describe('how many weapons there are', () => {
  test('as many as the owner said, and as often, for every size of party', () => {
    const table = { 2: [2, 8, 11], 3: [2, 6, 9], 4: [3, 6, 9], 5: [3, 5, 7], 6: [4, 5, 7], 7: [4, 4, 6], 8: [5, 4, 6] } as const;
    for (const [n, [most, lo, hi]] of Object.entries(table)) {
      const q = quiet({ players: Number(n), seconds: 90, map: 'corner' });
      // Somebody keeps taking them, so there is always room for one more.
      for (let i = 0; i < 80 * TICK_HZ; i++) {
        q.step();
        if (q.lying().length > 1) q.w.remove(q.lying()[0]!);
      }
      assert.equal(q.w.supply.most, most);
      const gaps = q.sent.slice(Math.ceil(most / 2) + 1).map((s, i) => s.t - q.sent[i + Math.ceil(most / 2)]!.t);
      assert.ok(gaps.length > 4 && gaps.every((g) => g >= lo - 0.05), `${n} players: ${gaps.map((g) => g.toFixed(1)).join(' ')}`);
      assert.ok(Math.min(...gaps) <= hi, `${n} players`);
    }
  });

  test('announced, falling and still in a crate all count, and a crate somebody left on the map does not', () => {
    for (const map of ['yard', 'casino', 'airport'] as const) {
      const q = quiet({ map, seconds: 60 });
      for (let i = 0; i < 40 * TICK_HZ; i++) {
        q.step();
        for (const t of q.lying()) t.ttl = 20;
      }
      assert.ok(q.most() <= 5, `${map}: ${q.most()}`);
      assert.equal(q.w.supply.about, 5, `${map} fills up`);
    }
  });

  test('taking all of them at once does not bring all of them back at once', () => {
    const q = quiet();
    q.run(40);
    assert.ok(q.w.supply.about >= 4);
    clearOut(q);
    const from = q.sent.length;
    q.run(8);
    assert.ok(q.sent.length - from >= 1 && q.sent.length - from <= 2, `${q.sent.length - from} in eight seconds`);
  });

  test('a better one waits longer, and none is taken from under your nose', () => {
    const { waits } = SUPPLY.balanced;
    assert.deepEqual(RARITIES.map((r) => waits[r]), [16, 18, 20, 24, 28]);
    const s = new Street({ slots: [0] });
    const gone = (near: boolean) => {
      s.put(0, near ? 8 : 3, 7);
      s.give(0, 'bat');
      const t = s.w.supply.unpack('pan', 'none', near ? 10 : 12, 7, 0)!;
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

  test('five settings, from none to too many, and an exact number still wins', () => {
    const sent = SUPPLY_IDS.map((supply) => {
      const q = quiet({ supply, seconds: 60 });
      for (let i = 0; i < 55 * TICK_HZ; i++) {
        q.step();
        if (i % 60 === 0 && q.lying()[0]) q.w.remove(q.lying()[0]!);
      }
      return q.sent.length;
    });
    assert.equal(sent[0], 0);
    assert.deepEqual(sent, sent.toSorted((a, b) => a - b));
    assert.ok(sent[4]! > sent[2]! * 1.5, sent.join(' '));
    assert.equal(quiet({ weapons: 9 }).w.supply.most, 9);
    assert.equal(quiet({ supply: 'bare' }).w.supply.unpack('bat', 'none', 5, 5, 0), null, 'not out of a machine either');
  });

  test('a dumpster has one in it, and then it has a boot', () => {
    const q = quiet();
    const bin = [...q.w.things.values()].find((t) => t.kind === 'dumpster')!;
    assert.ok(q.w.supply.scrounge(bin, 5, 5, 0));
    assert.equal(q.w.supply.scrounge(bin, 5, 5, 0), null);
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
      const id = w.supply.pick();
      out.push(id);
      w.supply.order(id, 5, 5);
      w.supply.orders.length = 0;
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
    assert.equal(new Set(picks(40, 3)).size, 11);
  });

  test('not where the last one of them came down', () => {
    let near = 0;
    let of = 0;
    for (let seed = 1; seed <= 6; seed++) {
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
