import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { SPUN } from '../../src/shared/sim/chaos/gigs.ts';
import { MAP_IDS, MAPS, type MapId } from '../../src/shared/sim/chaos/maps.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { footing, STEP } from '../../src/shared/sim/ground.ts';
import { blowing, untilGust } from '../../src/shared/sim/movement.ts';
import { Street } from '../helpers/street.ts';

const gigs = (s: Street, id: string, step?: number) => s.of('gig').filter((e) => e.id === id && (step === undefined || e.s === step));

/** What a street has that is not just furniture, by name. */
function tricksOf(id: MapId): Set<string> {
  const map = MAPS[id];
  const out = new Set<string>();
  for (const [k, v] of Object.entries(map.gigs ?? {})) {
    if (k === 'boulder') out.add(`boulder:${map.gigs!.boulder!.what ?? 'boulder'}`);
    else if (Array.isArray(v) && v.some((q: { look?: string }) => q.look)) for (const q of v as Array<{ look?: string }>) out.add(`${k}:${q.look}`);
    else out.add(k);
  }
  if (map.duck) out.add('duck');
  for (const p of map.layout) {
    if (p.kind === 'slots') out.add('slots');
    if (p.pulls) out.add(`pulls:${p.pulls}`);
    if (p.gust) out.add(`gust:${p.look}`);
    // A low bell can be crossed on foot before choosing to launch. The blue
    // fungi are ledges where a landing sticks, including after a long fall.
    if (p.look === 'mushroom' && p.size) {
      const base = p.z ?? 0;
      const rise = base + p.size.h - footing(planned(map.layout), p.x, p.y, base, 0, 0).z;
      if (!p.spring && rise > STEP) out.add('mushroom:perch');
      if (p.spring) out.add(rise <= STEP ? 'mushroom:walk-on' : 'spring:mushroom');
    } else if (p.spring) out.add(`spring:${p.look}`);
    if (p.belt) out.add(`belt:${p.look}`);
    if (p.slip) out.add(`slip:${p.look}`);
    if (p.turns) out.add(`turns:${p.look}`);
    if (p.stands) out.add('collapse');
    if (p.path) out.add(p.path.z ? `lift:${p.look}` : `mover:${p.look}`);
  }
  return out;
}
test('every street does at least two things, and at least two that no other street does', () => {
  for (const id of MAP_IDS) {
    const mine = tricksOf(id);
    const only = [...mine].filter((t) => MAP_IDS.every((o) => o === id || !tricksOf(o).has(t)));
    assert.ok(only.length >= 2, `${MAPS[id].name} only has ${only.join(', ') || 'nothing'} to itself`);
  }
});

describe('The Corner', () => {
  const grate = MAPS.corner.layout.find((p) => p.gust)!;
  test('the night train goes by underneath, and whoever is on the grate goes up', () => {
    const s = new Street({ slots: [0, 1] });
    s.put(0, grate.x, grate.y);
    s.put(1, grate.x - 2.6, grate.y + 0.9);
    let top = 0;
    let other = 0;
    const gust = grate.gust!;
    const wait = untilGust(gust, 0);
    assert.ok(wait > 1 && !blowing(gust, 1), 'not straight away');
    s.run(wait - 0.2);
    assert.ok(s.owl(0).body.z < 0.1);
    for (let i = 0; i < 60; i++) {
      s.run(1 / TICK_HZ);
      top = Math.max(top, s.owl(0).body.z);
      other = Math.max(other, s.owl(1).body.z);
    }
    assert.ok(top > 3 && top < 6, `went up ${top.toFixed(1)}`);
    assert.equal(other, 0, 'next to it is just windy');
    s.run(2.5);
    assert.ok(s.owl(0).body.z < 0.1, 'and down again');
    assert.equal(s.owl(0).hp, 100, 'none the worse for it');
  });
  const awake = () => {
    const s = new Street({ slots: [0, 1], real: true });
    s.w.machines.claw!.t = 0.1;
    return s;
  };
  test('the claw picks somebody, waits, takes them up and drops them somewhere else', () => {
    const s = awake();
    s.put(0, 6, 9.6);
    s.put(1, 16, 11);
    s.run(1.2);
    assert.equal(gigs(s, 'claw', 0)[0]?.p, 0);
    assert.equal(gigs(s, 'claw', 1).length, 0, 'there is a moment to do something about it');
    s.run(1.3);
    assert.equal(gigs(s, 'claw', 1)[0]?.p, 0);
    let top = 0;
    for (let i = 0; i < 20; i++) top = Math.max(top, s.run(0.1).owl(0).body.z);
    assert.ok(top > 2.4, `lifted ${top.toFixed(1)}`);
    s.run(3);
    assert.equal(gigs(s, 'claw', 2).length, 1);
    assert.ok(s.owl(0).hp < 300 - 30, 'it was not a gentle ride');
    assert.ok(s.owl(1).hp === 300);
  });
  test('you can walk out from under it, and it takes the bin instead', () => {
    const s = awake();
    s.put(0, 6, 9.6);
    s.put(1, 16, 11);
    s.run(1.25);
    // It has stopped following by now.
    s.run(0.6, () => ({ 0: { x: 1, y: 0.4, dash: true } }));
    s.run(1.4);
    assert.equal(gigs(s, 'claw', 1).filter((e) => e.p === 0).length, 0);
    assert.equal(s.owl(0).hp, 300);
  });
  test('hitting it makes it let go, and hitting the machine makes it start, which is then your fault', () => {
    const s = new Street({ slots: [0, 1], real: true });
    const box = s.find('cabinet');
    s.put(0, 6, 10.2);
    s.put(1, box.x + 1, box.y - 0.1);
    s.click(1, Math.PI, 'attack', 0.5);
    assert.equal(gigs(s, 'coin').length, 1);
    s.run(1);
    assert.equal(gigs(s, 'claw', 0).length, 1);
    // Whoever it is after, it is owl 1 who paid.
    s.put(1, 14, 11);
    s.run(6);
    assert.ok(s.owl(1).stats.dealt > 0 || gigs(s, 'claw', 1).length === 0);

    const t = awake();
    t.put(0, 6, 9.6);
    t.put(1, 6.9, 9.6);
    t.w.machines.claw!.mood = 'down';
    Object.assign(t.w.machines.claw!, { x: 6, y: 9.6, z: 2 });
    t.run(0.12);
    assert.equal(gigs(t, 'claw', 1).length, 1);
    t.click(1, Math.PI, 'attack', 0.35);
    assert.equal(gigs(t, 'claw', 2).length, 1, 'dropped it');
  });
});

describe('The Strip', () => {
  test('the slot machine spins when it is hit, and pays in all sorts of ways', () => {
    const got = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = new Street({ map: 'strip', seed });
      const m = s.find('slots');
      s.put(0, m.x, m.y + 1);
      s.put(1, 28, 16);
      s.click(0, -Math.PI / 2, 'attack', 0.4);
      assert.equal(gigs(s, 'slots', 0).length, 1);
      s.click(0, -Math.PI / 2, 'attack', 0.4);
      assert.equal(gigs(s, 'slots', 0).length, 1, 'one spin at a time');
      s.put(0, 4, 16);
      s.run(1.3);
      const [won] = gigs(s, 'slots', 1);
      assert.ok(won, 'an answer');
      got.add(won.n!);
      const kinds = [...s.w.things.values()].filter((t) => t.id >= 300).map((t) => t.kind);
      if (won.n === SPUN.ducks) assert.equal(kinds.filter((k) => k === 'duck').length, 3);
      if (won.n === SPUN.fridge) assert.ok(kinds.includes('fridge'));
      if (won.n === SPUN.jackpot) assert.ok(s.m.snapshot(true).l!.length > 6);
    }
    assert.equal(got.size, 5, `saw ${[...got]}`);
  });
});

describe('The Building Site', () => {
  const swing = MAPS.yard.gigs!.ball!;
  test('the wrecking ball never stops, sends people a long way, and leaves the rest of the street alone', () => {
    const s = new Street({ map: 'yard', slots: [0, 1], real: true, gigs: true });
    s.put(0, swing.x, swing.y);
    s.put(1, 16.8, 5);
    const from = { ...s.owl(0).body };
    let far = 0;
    for (let i = 0; i < 90; i++) {
      s.run(1 / TICK_HZ);
      far = Math.max(far, Math.hypot(s.owl(0).body.x - from.x, s.owl(0).body.y - from.y));
    }
    assert.ok(gigs(s, 'ball', 1).length >= 1);
    assert.ok(far > 4, `sent ${far.toFixed(1)}`);
    assert.ok(s.owl(0).hp < 300);
    s.run(20);
    assert.ok(s.w.machines.ball!.v >= 0 && Math.abs(s.w.machines.ball!.x - swing.x) < 4.4);
    assert.equal(s.owl(1).hp, 300);
  });
  test('hit it and it swings harder, and what it does next is yours', () => {
    const s = new Street({ map: 'yard', slots: [0, 1], real: true, gigs: true });
    const b = s.w.machines.ball!;
    const calm = b.swing;
    s.put(0, swing.x + 0.2, swing.y + 1.5);
    s.put(1, 16, 11.5);
    s.give(0, 'bat');
    for (let i = 0; i < 5; i++) s.click(0, -Math.PI / 2, 'attack', 0.7);
    assert.ok(b.swing > calm + 0.05, `${b.swing.toFixed(2)} from ${calm}`);
    s.put(0, 16, 3);
    s.put(1, swing.x, swing.y);
    s.run(3);
    assert.ok(s.owl(0).stats.dealt > 20, 'credit where it is due');
  });
});

describe('The Roost District', () => {
  test('the bass clears the dance floor, and nobody else notices', () => {
    const s = new Street({ map: 'district', slots: [0, 1, 2, 3], real: true });
    const box = s.find('speaker');
    s.put(0, 8.6, 26);
    s.put(1, 10, 24.4);
    s.put(2, 30, 10);
    s.put(3, box.x, box.y + 1, 100, 1.2);
    s.click(3, -Math.PI / 2, 'attack', 0.3);
    assert.equal(gigs(s, 'bass', 0).length, 1);
    const up = [0, 0, 0];
    for (let i = 0; i < 45; i++) {
      s.run(1 / TICK_HZ);
      for (const k of [0, 1, 2]) up[k] = Math.max(up[k]!, s.owl(k).body.z);
    }
    assert.ok(up[0]! > 2 && up[1]! > 2, up.join());
    assert.equal(up[2], 0);
    assert.ok(s.owl(3).stats.dealt > 20);
  });
  test('the valet fetches a car, by air', () => {
    const s = new Street({ map: 'district', slots: [0, 1], real: true });
    const box = s.find('ticket');
    s.put(0, box.x - 1, box.y);
    s.put(1, 30, 28);
    s.click(0, 0, 'attack', 0.4);
    assert.equal(gigs(s, 'valet', 0).length, 1);
    s.put(0, 30, 10);
    s.run(1);
    const car = [...s.w.things.values()].find((t) => t.kind === 'taxi')!;
    assert.ok(car, 'a car');
    assert.ok(car.z > 1, 'in the air');
    s.run(1.5);
    assert.ok(!s.w.things.has(car.id) || car.z < 1.5);
    assert.ok(car.x < 14 && car.y > 13, `it came down at ${car.x.toFixed(1)}, ${car.y.toFixed(1)}`);
  });
});
