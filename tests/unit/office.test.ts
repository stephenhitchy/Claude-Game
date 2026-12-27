import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { THINGS, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { MAP_IDS } from '../../src/shared/sim/chaos/maps.ts';
import { GRUDGES } from '../../src/shared/sim/chaos/goose.ts';
import { WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import { STATUS, type ActId } from '../../src/shared/sim/round.ts';
import { OFFICE_SCENES } from '../../scripts/film/office.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
const LEFT = Math.PI;
const { attack, alt, jump } = BUTTON;
/** A street with nothing on it but the people. */
function bare(slots = 2, o: ConstructorParameters<typeof Street>[0] = {}): Street {
  const s = new Street({ slots: Array.from({ length: slots }, (_, i) => i), ...o });
  for (const t of [...s.w.things.values()]) if (!t.spec.slab) s.w.remove(t);
  s.w.rebuildSolids();
  return s;
}
const acts = (s: Street, id?: ActId) => s.of('act').filter((e) => !id || e.s === id);
const add = (s: Street, kind: ThingKind, x: number, y: number, fixed = false, z = 0) => {
  const t = s.w.spawn(kind, x, y, z, -1)!;
  t.fixed = fixed;
  t.a = 0;
  if (fixed) s.w.rebuildSolids();
  return t;
};
const chair = (s: Street) => [...s.w.things.values()].find((t) => t.kind === 'swivel');
const goose = (s: Street) => [...s.w.things.values()].find((t) => t.kind === 'honker');

describe('the office chair', () => {
  test('sent at somebody, they are in it, going round, and it was you', () => {
    const s = bare(2);
    s.put(0, 3, 7);
    s.put(1, 7, 7);
    s.give(0, 'chair');
    s.run(0.65, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? attack : 0 } }));
    const t = chair(s)!;
    assert.equal(s.owl(1).aboard, t.id);
    assert.ok(Math.abs(t.spin) > 5, `spinning at ${t.spin}`);
    assert.ok(t.vx > 6, `still going, at ${t.vx}`);
    assert.equal(acts(s, 'scoop')[0]!.o, 1);
    assert.equal(s.w.causes.credit(t.cause), 0);
    assert.equal(s.owl(0).hand, null);
  });
  test('sat in, it goes any way you push, which a cart does not', () => {
    const s = bare(1);
    s.put(0, 5, 7);
    s.give(0, 'chair');
    s.run(0.3, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? alt : 0 } }));
    assert.ok(s.owl(0).aboard >= 0);
    s.run(1, () => ({ 0: { aim: RIGHT, x: -1, y: 0 } }));
    assert.ok(s.owl(0).body.vx < -3, `${s.owl(0).body.vx}`);
    s.run(0.2, (i) => ({ 0: { aim: RIGHT, x: 0, y: 1, dash: i < 2 } }));
    assert.ok(s.owl(0).body.vy > 4, `${s.owl(0).body.vy}`);
    s.run(0.2, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? jump : 0 } }));
    assert.equal(s.owl(0).aboard, -1);
  });
  test('whatever you do in it pushes you the other way', () => {
    const s = bare(1);
    s.put(0, 9, 7);
    s.give(0, 'chair');
    s.run(0.3, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? alt : 0 } }));
    Object.assign(chair(s)!, { vx: 0, vy: 0 });
    s.give(0, 'mic');
    s.run(0.6, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? attack : 0 } }));
    assert.ok(s.owl(0).body.vx < -6, `backwards, at ${s.owl(0).body.vx}`);
  });
  test('somebody in one is a vehicle, and whoever sent it is driving', () => {
    const s = bare(3);
    s.put(0, 2, 7);
    s.put(1, 5, 7);
    s.put(2, 8.6, 7);
    s.give(0, 'chair');
    s.run(1, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? attack : 0 } }));
    assert.ok(s.owl(2).hp < 100, 'met by a colleague');
    assert.ok((s.owl(2).recent.get(0)?.damage ?? 0) > 0, 'and it was the first one');
  });
  test('room for one, a slap turns it, and a wall ends it', () => {
    const s = bare(2);
    const t = add(s, 'swivel', 6, 7);
    s.put(0, 5.6, 7);
    s.put(1, 6.8, 7);
    s.click(0, RIGHT, 'interact', 0.1);
    assert.equal(s.owl(0).aboard, t.id);
    s.click(1, LEFT, 'interact', 0.1);
    assert.equal(s.owl(1).aboard, -1);
    Object.assign(t, { vx: 0, vy: 0, spin: 0 });
    s.put(1, t.x + 1, t.y);
    s.click(1, LEFT, 'attack', 0.15);
    assert.ok(Math.abs(t.spin) > 5, `${t.spin}`);
    assert.ok(acts(s, 'spin').length);
    s.run(0.2);
    Object.assign(t, { x: 2, y: 7, vx: -12, vy: 0 });
    s.owl(0).aboard = t.id;
    s.run(0.4);
    assert.equal(s.owl(0).aboard, -1);
  });
});

describe('the return label', () => {
  const signed = (n = 2, o = {}) => {
    const s = bare(n, o);
    s.put(0, 5, 7);
    s.put(1, 6.1, 7);
    s.give(0, 'label');
    s.click(0, RIGHT, 'attack', 0.3);
    return s;
  };
  test('a punch goes back to whoever threw it, by post', () => {
    const s = signed();
    assert.ok(s.m.snapshot(false).q![0]![8] & STATUS.labelled, 'and it shows');
    s.give(1, 'bat');
    s.click(1, LEFT, 'attack', 0.9);
    assert.equal(s.owl(0).hp, 100);
    assert.ok(s.owl(1).hp < 80, `hp ${s.owl(1).hp}`);
    assert.equal(s.owl(1).recent.get(0)!.damage, 100 - s.owl(1).hp, 'and it is the label that is thanked');
    assert.equal(acts(s, 'return').length, 1);
    assert.equal(s.owl(0).label, 0, 'once');
  });
  test('a thrown pan goes back as a pan, and a car as a car', () => {
    const s = signed();
    s.put(1, 11, 7);
    s.give(1, 'pan');
    s.run(1.4, (i) => ({ 1: { aim: LEFT, buttons: i < 2 ? alt : 0 } }));
    assert.equal(s.owl(0).hp, 100);
    assert.ok(s.owl(1).hp < 100, `hp ${s.owl(1).hp}`);
    const big = signed();
    big.put(1, 12, 7);
    const car = add(big, 'car', 10, 7, false, 1);
    Object.assign(car, { vx: -16, vy: 0, vz: 3, cause: big.w.note('throw', 'car', 1, -1) });
    big.run(1.6);
    assert.equal(big.owl(0).hp, 100);
    assert.ok(big.owl(1).hp < 60 || big.kill(1), `hp ${big.owl(1).hp}`);
  });
  test('nobody sent it, so it is left with a neighbour', () => {
    const s = signed(3);
    s.put(1, 9, 7);
    s.put(2, 14, 3);
    const car = add(s, 'car', 5, 7, false, 6);
    car.vz = -8;
    s.run(1.6);
    assert.equal(s.owl(0).hp, 100);
    assert.equal(acts(s, 'return')[0]!.o, 1, 'the nearest one');
    assert.ok(s.owl(1).hp < 100);
  });
  test('on somebody else, what they do next they do to themselves', () => {
    const s = bare(3);
    s.put(0, 5, 7);
    s.put(1, 6.1, 7);
    s.put(2, 7.2, 7);
    s.give(0, 'label');
    s.click(0, RIGHT, 'alt', 0.3);
    assert.ok(s.owl(1).tag > 5);
    assert.ok(s.m.snapshot(false).q![1]![8] & STATUS.tagged);
    s.give(1, 'pan');
    s.click(1, RIGHT, 'attack', 0.8);
    assert.equal(s.owl(2).hp, 100);
    assert.ok(s.owl(1).hp < 100);
    assert.ok(s.owl(1).recent.get(0)!.damage > 0);
  });
  test('on a car, the car is delivered', () => {
    const s = bare(2);
    s.put(0, 4, 7);
    s.put(1, 11, 9);
    const car = add(s, 'car', 6, 7, true);
    s.give(0, 'label');
    s.click(0, RIGHT, 'alt', 0.4);
    assert.ok(car.fixed, 'it waits a moment, so that somebody can look up');
    s.run(1.8);
    assert.equal(acts(s, 'post').length, 1);
    assert.ok(Math.hypot(car.x - 11, car.y - 9) < 4, `at ${car.x}, ${car.y}`);
    assert.ok(s.owl(1).hp < 100, `hp ${s.owl(1).hp}`);
    assert.equal(s.owl(1).recent.has(0), true);
  });
  test('two labels: back and forth until there are no more', () => {
    const s = bare(2);
    s.put(0, 5, 7);
    s.put(1, 6.1, 7);
    for (const i of [0, 1]) s.owl(i).label = 8;
    s.click(1, LEFT, 'attack', 0.9);
    assert.deepEqual([s.owl(0).label, s.owl(1).label], [0, 0]);
    assert.equal(acts(s, 'return').length, 2);
    assert.ok(s.owl(0).hp < 100, 'it was addressed to somebody');
  });
  test('what you did to yourself you did to yourself, and it wears off', () => {
    const s = signed();
    s.w.addBlast(5, 7, 2.7, 40, s.w.note('throw', 'duck', 0, -1), 'duck');
    s.run(0.3);
    assert.ok(s.owl(0).hp < 100);
    const t = signed();
    t.run(9.2);
    assert.equal(t.owl(0).label, 0);
    assert.ok(acts(t, 'lapse').length);
  });
});

describe('the emotional support goose', () => {
  /** Let out by the first of them, and told what to think. */
  const out = (grudge: string, n = 2) => {
    const s = bare(n);
    s.put(0, 4, 7);
    s.put(1, 8, 7);
    s.give(0, 'goose');
    s.click(0, RIGHT, 'attack', 0.3);
    const t = goose(s)!;
    const mind = (s.w.geese as unknown as { minds: Map<number, { grudge: number; think: number }> }).minds.get(t.id)!;
    Object.assign(mind, { grudge: GRUDGES.findIndex((g) => g.id === grudge), think: 9 });
    return { s, t, mind };
  };
  test('goes for whoever is on the sign, and leaves the others alone', () => {
    const { s } = out('armed', 3);
    s.put(2, 6, 9);
    s.give(1, 'pan');
    s.run(2.4);
    assert.ok(s.owl(1).hp < 100, 'armed');
    assert.equal(s.owl(2).hp, 100, 'not armed');
    assert.equal(s.owl(0).hp, 100, 'its own');
    assert.ok(s.owl(1).recent.get(0)!.damage > 0);
    assert.ok(acts(s, 'nip').length && acts(s, 'arrive').length === 1);
  });
  test('the sign is in the row everybody gets', () => {
    const { s, t } = out('wheels');
    s.run(0.1);
    const row = s.m.snapshot(true).o!.find((r) => r[0] === t.id)!;
    assert.equal(GRUDGES[row[6] >> 10]!.id, 'wheels');
  });
  test('changes its mind by itself, and about you now and then', () => {
    let you = 0;
    let all = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const s = bare(3, { seed });
      s.put(0, 4, 7);
      s.put(1, 9, 7);
      s.put(2, 12, 9);
      s.give(0, 'goose');
      s.click(0, RIGHT, 'attack', 13);
      const said = acts(s, 'mind').map((e) => GRUDGES[e.n!]!.id);
      assert.ok(new Set(said).size > 1, said.join());
      you += said.filter((q) => q === 'you').length;
      all += said.length;
    }
    assert.ok(you > 2 && you < all * 0.35, `${you} of ${all}`);
  });
  test('comes upstairs', () => {
    const { s } = out('still');
    add(s, 'truck', 10, 7, true);
    s.put(1, 10, 7, 100, THINGS.truck.height);
    s.run(3);
    assert.ok(s.owl(1).hp < 100);
  });
  test('a slap makes it think again, and it goes home in the end', () => {
    const { s, t, mind } = out('armed');
    s.put(1, t.x + 1, t.y);
    s.click(1, Math.atan2(t.y - s.owl(1).body.y, t.x - s.owl(1).body.x), 'attack', 0.2);
    assert.ok(mind.think < 1, `${mind.think}`);
    s.run(16);
    assert.equal(goose(s), undefined);
    assert.ok(acts(s, 'leave').length);
  });
  test('sent at somebody, it nearly always listens', () => {
    let heard = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const s = bare(2, { seed });
      s.put(0, 4, 7);
      s.put(1, 8, 7);
      s.give(0, 'goose');
      s.click(0, RIGHT, 'alt', 0.3);
      if (acts(s, 'mind')[0]!.o === 1) heard++;
    }
    assert.ok(heard > 15 && heard < 24, `${heard} of 24`);
  });
});

test('eight people pressing everything with the three of them, on every map', () => {
  for (const map of MAP_IDS) {
    const s = new Street({ map, slots: [0, 1, 2, 3, 4, 5, 6, 7], seed: 5 });
    const rng = makeRng(map.length * 31);
    const held = new Map<number, Input>();
    for (let n = 0; n < 240; n++) {
      for (let i = 0; i < 8; i++) {
        if (rng() < 0.2) held.set(i, { x: Math.cos(rng() * 7), y: Math.sin(rng() * 7), dash: rng() < 0.2, aim: rng() * 6.28, buttons: Math.floor(rng() * 64) });
        if (n % 24 === i) s.give(i, (['chair', 'label', 'goose'] as const)[Math.floor(rng() * 3)]!);
      }
      s.m.tick(held);
      for (const t of s.w.things.values()) assert.ok(Number.isFinite(t.x + t.y + t.z + t.vx + t.vy + t.vz + t.a), `${t.kind} on ${map}`);
      for (const f of s.w.fighters.values()) assert.ok(Number.isFinite(f.body.x + f.body.y + f.body.z + f.hp) && f.body.x > -0.01 && f.body.y > -0.01, `owl on ${map}`);
    }
  }
  assert.equal(WEAPON_IDS.length, 31);
});

test('the films show what they say they show', () => {
  const play = (name: string, seconds: number) => {
    const { street: s, inputs } = OFFICE_SCENES[name]!();
    s.run(seconds, (i) => inputs(i));
    return s;
  };
  const by = (s: Street, p: number) => s.of('hit').filter((e) => e.p === p && e.by === 0);
  assert.ok(by(play('meeting', 3), 2).length, 'the second one is met by the first');
  assert.ok(by(play('solo', 3.4), 2).length, 'backwards, into somebody');
  const no = play('refused', 4);
  assert.ok(by(no, 1).some((e) => e.m === 'crack') && no.owl(0).hp === no.w.rules.health);
  const cab = play('neighbour', 4);
  assert.ok(by(cab, 1).length && cab.owl(0).hp === cab.w.rules.health, 'left with somebody');
  const car = play('delivery', 4);
  assert.ok(by(car, 1).some((e) => e.d > 40), JSON.stringify(by(car, 1)));
  assert.ok(play('support', 9).of('act').filter((e) => e.s === 'nip').length >= 3);
});
