import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { RIVER } from '../../src/shared/sim/chaos/forest.ts';
import { HOLE, TRACK } from '../../src/shared/sim/chaos/mine.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { along } from '../../src/shared/sim/chaos/things.ts';
import { Street } from '../helpers/street.ts';

const gigs = (s: Street, id: string, step?: number) => s.of('gig').filter((e) => e.id === id && (step === undefined || e.s === step));
const each = (s: Street, seconds: number, fn: () => void) => {
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    s.run(1 / TICK_HZ);
    fn();
  }
};

describe('holes', () => {
  test('there is no floor in one, a bridge over it is a floor, and whoever knocked you in gets the credit', () => {
    const s = new Street({ map: 'mine', slots: [0, 1], real: true });
    s.put(0, 16.8, 14.5, 100, 0.14);
    s.run(0.5);
    assert.ok(s.owl(0).dead <= 0 && s.owl(0).body.z > 0.1, 'the bridge holds');
    s.put(0, HOLE.x0 + 1, 14.5, 30);
    s.run(0.4);
    assert.ok(s.owl(0).dead > 0, 'and next to it is nothing');
    s.put(1, HOLE.x0 + 1, 14.5, 100);
    s.run(0.4);
    assert.ok(s.owl(1).dead <= 0 && s.owl(1).lifeDamage > 100 && Math.abs(s.owl(1).body.x - HOLE.x0 - 1) > 2, 'in the best of health, you come out of a drain with a good deal of it gone');
    const f = new Street({ map: 'forest', slots: [0, 1], real: true });
    const [, bank] = RIVER[0];
    f.put(0, 5.2, bank - 1.4); f.put(1, 5.2, bank - 0.55, 30);
    // A shove, not a bat: a bat would put them down on the other side.
    f.w.hurt(f.owl(1), { amount: 5, kind: 'object', cause: f.w.note('swing', 'wing', 0, -1), dx: 0, dy: 1, knock: 6, lift: 2, stun: 0.3, key: 'shove' });
    f.run(1);
    assert.ok(f.owl(1).dead > 0);
    assert.equal(f.owl(0).stats.kills, 1);
  });
  test('nothing useful is ever put in one', () => {
    for (const id of ['mine', 'forest'] as const) {
      const s = new Street({ map: id, slots: [0], real: true });
      const pit = MAPS[id].layout.find((p) => p.pit)!;
      for (let i = 0; i < 300; i++) {
        const at = s.w.freeSpot(0.4, 1);
        if (at && at[2] < 0.05) assert.ok(Math.abs(at[0] - pit.x) > pit.size!.w / 2 || Math.abs(at[1] - pit.y) > pit.size!.d / 2, `${id}: ${at.join()}`);
      }
      const t = s.w.spawn('trash', pit.x - (id === 'mine' ? 3.2 : 1.2), pit.y + 1.6, 2, -1)!;
      s.run(1.5);
      assert.ok(!s.w.things.has(t.id), 'and what falls in is gone');
    }
  });
});

describe('Fool\'s Gold', () => {
  const cart = MAPS.mine.layout[0]!;
  test('the carts go round and round, at one speed, and never leave the rails', () => {
    for (let t = 0; t < 900; t += 7) {
      const m = along(cart.path!, t);
      const [x, y] = [cart.x + m.x, cart.y + m.y];
      assert.ok(Math.abs(Math.hypot(m.vx, m.vy) - cart.path!.pace!) < 1e-6);
      const on = Math.min(Math.abs(x - TRACK.x0), Math.abs(x - TRACK.x1), Math.abs(y - TRACK.y0), Math.abs(y - TRACK.y1));
      assert.ok(on < 1e-6, `${x}, ${y}`);
    }
  });
  test('one runs you over, and you can ride it instead', () => {
    const s = new Street({ map: 'mine', slots: [0, 1], real: true });
    s.put(0, 14, TRACK.y0);
    each(s, 3, () => {});
    assert.ok(gigs(s, 'cart').length >= 1);
    assert.ok(s.owl(0).lifeDamage > 20 || s.owl(0).dead > 0);
    const r = new Street({ map: 'mine', slots: [0], real: true });
    const m = along(cart.path!, r.w.tick);
    r.put(0, cart.x + m.x, cart.y + m.y, 100, 0.97);
    let far = 0;
    each(r, 1.2, () => (far = Math.max(far, r.owl(0).body.x - cart.x)));
    assert.ok(far > 4, `carried ${far.toFixed(1)}`);
    assert.equal(gigs(r, 'cart').length, 0);
  });
  test('hit the seam and it pays, or some of the ceiling does', () => {
    const s = new Street({ map: 'mine', slots: [0], real: true });
    const ore = MAPS.mine.layout.find((p) => p.kind === 'ore' && !p.z)!;
    s.put(0, ore.x, ore.y + 1.1); s.give(0, 'bat'); s.owl(0).hand!.charges = 99;
    for (let i = 0; i < 14; i++) {
      s.put(0, ore.x, ore.y + 1.1);
      s.click(0, -Math.PI / 2, 'attack', 2);
    }
    assert.ok(gigs(s, 'ore', 0).length >= 10, `${gigs(s, 'ore', 0).length}`);
    assert.ok(gigs(s, 'ore', 1).length > 3);
  });
  test('a barrel, hit, fizzes for a moment and goes off wherever it has got to', () => {
    const s = new Street({ map: 'mine', slots: [0, 1], real: true });
    s.put(0, 3, 17, 100, 1.2);
    s.put(1, 12, 15);
    const t = [...s.w.things.values()].find((o) => o.kind === 'barrel' && Math.hypot(o.x - 12, o.y - 13.2) < 0.1)!;
    s.w.punish(t, 8, -1);
    s.run(0.5);
    assert.ok(t.fuse > 0 && s.of('boom').length === 0, 'long enough to do something about it');
    s.run(0.6);
    assert.ok(s.of('boom').length === 1 && s.of('hit').some((h) => h.p === 1));
    assert.ok(![...s.w.things.values()].includes(t));
  });
  test('a bang brings some of the roof down', () => {
    const s = new Street({ map: 'mine', slots: [0], real: true });
    s.put(0, 2, 18);
    s.w.addBlast(5, 12, 2.5, 40, -1, 'duck', 0);
    s.run(0.3);
    assert.ok([...s.w.things.values()].filter((t) => t.kind === 'rock').length >= 3);
    s.run(12);
    assert.equal([...s.w.things.values()].filter((t) => t.kind === 'rock').length, 0, 'and somebody sweeps up');
  });
});

describe('The Understory', () => {
  test('every mushroom throws you, and you can get across on them', () => {
    const s = new Street({ map: 'forest', slots: [0], real: true });
    for (const p of MAPS.forest.layout.filter((q) => q.look === 'mushroom')) {
      s.put(0, p.x, p.y, 100, (p.z ?? 0) + p.size!.h + 1.5);
      let top = 0;
      // Knocked about, so it throws as hard as it can.
      each(s, 1.6, () => {
        s.owl(0).body.stun = 0.2;
        top = Math.max(top, s.owl(0).body.vz);
      });
      assert.ok(top > 5, `the one at ${p.x}, ${p.y} is not very bouncy: ${top.toFixed(1)}`);
      assert.ok(s.owl(0).dead <= 0);
    }
  });
  test('a plant eats whoever comes close, chews, and spits them a long way out', () => {
    const s = new Street({ map: 'forest', slots: [0], real: true });
    const p = MAPS.forest.layout.find((q) => q.kind === 'flytrap')!;
    s.put(0, p.x + 1, p.y);
    s.run(0.3);
    assert.equal(gigs(s, 'flytrap', 0).length, 1);
    s.run(0.6);
    assert.ok(Math.hypot(s.owl(0).body.x - p.x, s.owl(0).body.y - p.y) < 0.2, 'inside');
    let far = 0;
    each(s, 1.6, () => (far = Math.max(far, Math.hypot(s.owl(0).body.x - p.x, s.owl(0).body.y - p.y))));
    assert.equal(gigs(s, 'flytrap', 1).length, 1);
    assert.ok(far > 5, `went ${far.toFixed(1)}`);
  });
});

describe('Quiet Hours', () => {
  const at = MAPS.manor.gigs!.chandelier!;
  test('pull the bell and the chandelier comes down on whoever is under it, after a warning, and goes back up', () => {
    const s = new Street({ map: 'manor', slots: [0, 1], real: true });
    const bell = MAPS.manor.layout.find((p) => p.kind === 'bell')!;
    s.put(0, bell.x - 0.9, bell.y); s.put(1, at.x, at.y);
    s.click(0, 0, 'attack', 0.5);
    assert.equal(gigs(s, 'chandelier', 0).length, 1);
    assert.equal(s.owl(1).lifeDamage, 0, 'there is time to look up');
    s.run(1.2);
    assert.equal(gigs(s, 'chandelier', 1).length, 1);
    assert.ok(s.owl(1).lifeDamage > 60 || s.owl(1).dead > 0);
    assert.ok(s.owl(0).stats.dealt > 60, 'and it was whoever rang');
    s.run(11);
    assert.equal(s.w.machines.chandelier!.mood, 'up');
    assert.ok(Math.abs(s.w.machines.chandelier!.z - at.z) < 0.01);
  });
  test('something gets picked up, thought about, and thrown', () => {
    const s = new Street({ map: 'manor', slots: [0], real: true });
    s.put(0, 22.6, 7.4, 100);
    let high = 0;
    each(s, 9, () => {
      const g = gigs(s, 'ghost', 0)[0];
      const t = g ? s.w.things.get(g.n!) : null;
      if (t) high = Math.max(high, t.z - t.floor);
    });
    assert.ok(gigs(s, 'ghost', 0).length >= 1 && gigs(s, 'ghost', 1).length >= 1);
    assert.ok(high > 1, `lifted ${high.toFixed(1)}`);
  });
});
