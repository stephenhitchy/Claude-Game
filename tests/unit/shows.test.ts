import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { CHAOS } from '../../src/shared/sim/chaos/settings.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { FLOCK, gooseAt, LASER, reachOf, SHOW_IDS, SHOWS, SLIPPER, type ShowId } from '../../src/shared/sim/chaos/shows.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { RUN_SPEED } from '../../src/shared/sim/movement.ts';
import { Street } from '../helpers/street.ts';

const said = (s: Street, step: number) => s.of('show').filter((e) => e.s === step);
/** Run until it is over, looking at it every tick. */
function through(s: Street, id: ShowId, see: () => void = () => {}, inputs: Parameters<Street['run']>[1] = () => ({})): Street {
  s.w.shows.start(id);
  for (let i = 0; i < 60 * TICK_HZ && s.w.shows.now; i++) {
    s.run(1 / TICK_HZ, () => inputs(i));
    see();
  }
  assert.equal(s.w.shows.now, null, 'it stops');
  return s;
}

describe('the big ones', () => {
  test('a two-minute round has two, never the same one twice, at times nobody could count on', () => {
    const starts = new Set<number>();
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const m = new Mayhem({ seconds: 120, slots: [0, 1], seed });
      const { bill } = m.world.shows;
      assert.equal(bill.length, 2);
      assert.notEqual(bill[0]!.id, bill[1]!.id);
      assert.ok(bill[0]!.at > 15 * TICK_HZ && bill[1]!.at < 100 * TICK_HZ && bill[0]!.at < bill[1]!.at);
      starts.add(bill[0]!.at);
      for (const b of bill) seen.add(b.id);
    }
    assert.ok(starts.size > 30);
    assert.equal(seen.size, SHOW_IDS.length, 'and all of them turn up sooner or later');
  });
  test('a short round has one, Competitive has none, and the host decides', () => {
    const bill = (seconds: number, shows: number) => new Mayhem({ seconds, slots: [0], seed: 3, chaos: { ...CHAOS.party.settings, shows } }).world.shows.bill.length;
    assert.deepEqual([bill(60, 2), bill(120, 0), bill(120, 5), bill(180, 5)], [1, 0, 5, 5]);
    assert.equal(CHAOS.competitive.settings.shows, 0);
  });
  test('every one of them works on every map, says so first, and ends', () => {
    for (const map of MAP_IDS) for (const id of SHOW_IDS) {
      const s = new Street({ map, real: true, slots: [0, 1, 2, 3], seed: 9 });
      let warned = 0;
      through(s, id, () => {
        const h = s.m.snapshot(true).h;
        if (!h) return;
        assert.equal(SHOW_IDS[h[0]], id);
        if (h[1] === 0) {
          warned += 1 / TICK_HZ;
          assert.equal(s.of('hit').filter((e) => e.by === -1).length, 0, 'nothing before the warning is over');
        }
        assert.ok(h[3] >= 0 && h[4] >= 0 && h[3] <= MAPS[map].w * 100 && h[4] <= MAPS[map].d * 100, 'on the map');
      });
      assert.ok(warned > 2, `${id} on ${map} gave ${warned.toFixed(1)} s of warning`);
      assert.ok(said(s, 0).length === 1 && said(s, 1).length === 1 && said(s, 3).length === 1);
    }
  });
});

describe('geese', () => {
  test('they come over twice, and the eggs land where the line said they would', () => {
    const s = new Street({ slots: [0, 1], map: 'district', seed: 4 });
    const lines: Array<{ x: number; y: number; a: number }> = [];
    through(s, 'geese', () => {
      const { now } = s.w.shows;
      if (now && now.stage === 1 && now.next <= 0 && (lines.at(-1)?.a ?? NaN) !== now.a) lines.push({ x: now.x, y: now.y, a: now.a });
    });
    assert.equal(lines.length, FLOCK.passes);
    const booms = s.of('boom');
    assert.ok(booms.length > 14, `${booms.length} eggs`);
    const off = (b: { x: number; y: number }) => Math.min(...lines.map((l) => Math.abs(-Math.sin(l.a) * (b.x / 100 - l.x) + Math.cos(l.a) * (b.y / 100 - l.y))));
    assert.ok(booms.filter((b) => off(b) < 4).length >= booms.length * 0.9, 'inside the painted strip');
  });
  test('standing well to one side is enough', () => {
    const s = new Street({ slots: [0], map: 'district', seed: 4 });
    s.w.shows.start('geese');
    s.run(1);
    const { x, y, a } = s.w.shows.now!;
    const [px, py] = [x - Math.sin(a) * 7, y + Math.cos(a) * 7].map((v, i) => Math.max(1, Math.min((i ? 32 : 40) - 1, v))) as [number, number];
    s.put(0, px, py, 100, s.w.floorAt(px, py, 99));
    s.run(4.5);
    assert.equal(s.of('hit').filter((h) => h.m === 'blast').length, 0);
  });
  test('an egg that somebody bats away is theirs', () => {
    const s = new Street({ slots: [0, 1], map: 'district' });
    s.put(0, 4, 26, 100, 0); s.put(1, 12, 31);
    const e = s.w.spawn('egg', 4.9, 26, 1.4, -1)!;
    e.vz = 4;
    s.click(0, 0, 'attack', 2);
    assert.equal(s.of('boom').length, 1);
    assert.ok(s.of('boom')[0]!.x > 560, 'over there');
    assert.equal(s.w.causes.credit(e.cause), 0);
  });
  test('a goose is where the sum says, on every screen', () => {
    const m = MAPS.strip;
    const mid = gooseAt(m, 10, 8, 0, 2, reachOf(m) / FLOCK.speed);
    assert.ok(Math.abs(mid.x - 10) < 1e-9 && Math.abs(mid.y - 8) < 1e-9);
  });
});

describe('the laser', () => {
  test('it follows you, throws you, and is slower than you are', () => {
    const s = new Street({ slots: [0], real: true, map: 'strip' });
    let top = 0;
    through(s, 'laser', () => {
      top = Math.max(top, s.owl(0).body.z);
      // Somebody who gets up and stands there again.
      if (s.owl(0).body.z <= 0 && s.owl(0).body.vz <= 0) s.put(0, 9, 7);
    });
    const stood = s.of('hit').filter((h) => h.m === 'burn').length;
    assert.ok(stood >= 2 && top > 2, `${stood} hits, ${top.toFixed(1)} up`);
    assert.ok(LASER.speed * 1.2 < RUN_SPEED * 0.8, 'you can walk away from it');
  });
  test('a roof is a roof', () => {
    const s = new Street({ slots: [0], map: 'district', real: true });
    // On the ground floor of the garage.
    s.put(0, 19, 14);
    assert.ok(s.w.floorAt(19, 14, 99) > 2);
    through(s, 'laser');
    assert.equal(s.of('hit').filter((h) => h.m === 'burn' && h.by === -1).length, 0);
  });
});

describe('zombie pigeons', () => {
  test('they get up, they come for you, and they have change on them', () => {
    const s = new Street({ slots: [0, 1], real: true });
    s.put(0, 9, 7); s.put(1, 14, 11); s.give(0, 'bat');
    let most = 0;
    let giant = false;
    s.owl(0).hand!.charges = 999;
    const before = s.held(0) + s.held(1);
    through(s, 'pigeons', () => {
      const all = [...s.w.things.values()].filter((t) => t.kind === 'pigeon');
      most = Math.max(most, all.length);
      giant ||= all.some((t) => t.mut === 'giant');
      s.owl(0).hp = s.w.rules.health;
    }, (i) => ({ 0: { aim: i * 0.4, buttons: i % 14 < 2 ? 1 : 0 } }));
    assert.ok(most >= 6 && giant, `${most} at once`);
    assert.ok(s.of('hit').some((h) => h.m === 'bite'));
    assert.ok(s.of('break').length >= 4, `${s.of('break').length} put down again`);
    assert.ok(s.held(0) + s.held(1) >= before);
    assert.equal([...s.w.things.values()].filter((t) => t.kind === 'pigeon').length, 0, 'gone by morning');
  });
});

describe('the care package', () => {
  test('it comes down slowly, takes some opening, and is worth it', () => {
    const s = new Street({ slots: [0, 1], real: true });
    s.w.shows.start('parcel');
    s.run(SHOWS.parcel.warn + 0.2);
    const p = s.find('parcel');
    const high = p.z;
    s.run(1);
    assert.ok(high - p.z > 2.5 && high - p.z < 5, `${(high - p.z).toFixed(1)} tiles in a second`);
    s.run(5);
    assert.ok(p.z <= p.floor + 0.01);
    s.put(0, p.x - 1.35, p.y); s.give(0, 'bat');
    s.owl(0).hand!.charges = 99;
    let swings = 0;
    while (s.w.things.has(p.id) && swings < 30) {
      s.put(0, p.x - 1.35, p.y);
      s.click(0, 0, 'attack', 1.4);
      swings++;
    }
    assert.ok(swings >= 2 && swings < 12, `${swings} swings`);
    s.run(0.3);
    assert.ok(s.of('show').some((e) => e.s === 3));
    // What is in one, opened somewhere quiet.
    const q = new Street({ slots: [0], real: true });
    q.put(0, 2, 11);
    q.w.punish(q.w.spawn('parcel', 9, 7, 0, -1)!, 999, -1);
    q.run(0.2);
    const gear = [...q.w.things.values()].flatMap((t) => (t.spec.weapon ? [weapon(t.spec.weapon).rarity] : []));
    assert.deepEqual(gear.sort(), ['epic', 'legendary', 'legendary']);
    assert.ok(q.m.snapshot(true).l!.reduce((n, l) => n + l[3], 0) >= 14, 'and money');
  });
  test('nobody can bat it off the map', () => {
    const s = new Street({ slots: [0], real: true, map: 'canal' });
    s.w.shows.start('parcel');
    Object.assign(s.w.shows.now!, { x: 24, y: 6.8 });
    s.run(SHOWS.parcel.warn + 5);
    const p = s.find('parcel');
    s.give(0, 'bat');
    s.owl(0).hand!.charges = 99;
    for (let i = 0; i < 12 && s.w.things.has(p.id); i++) {
      Object.assign(p, { hp: 100 });
      s.put(0, p.x - 1.3, p.y);
      s.click(0, 0, 'attack', 0.8);
      assert.ok(p.x < s.w.map.w && p.z > -0.1, `at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
    assert.ok(s.w.things.has(p.id));
  });
  test('if nobody wants it, it opens itself', () => {
    const s = new Street({ slots: [0], map: 'strip' });
    s.put(0, 1, 19);
    through(s, 'parcel');
    assert.equal(s.of('fx').filter((e) => e.id === 'party').length, 1);
  });
});

describe('the slipper', () => {
  test('five times, on somebody, and the near misses fly', () => {
    const s = new Street({ slots: [0, 1, 2], real: true });
    s.put(0, 9, 7); s.put(1, 10.9, 9); s.put(2, 16, 2);
    let top = 0;
    through(s, 'slipper', () => {
      for (const f of s.w.fighters.values()) {
        top = Math.max(top, f.body.z);
        f.hp = Math.max(f.hp, 200);
      }
    });
    assert.equal(said(s, 2).length, SLIPPER.stomps);
    assert.ok(s.of('hit').some((h) => h.m === 'crush' && h.d >= 70), 'flat');
    assert.ok(top > 2, `${top.toFixed(1)} up`);
  });
  test('it stops following you before it lands, so there is time', () => {
    const s = new Street({ slots: [0], real: true });
    s.put(0, 6, 7);
    s.w.shows.start('slipper');
    s.run(SHOWS.slipper.warn + SLIPPER.track + 0.05);
    // Straight sideways, and dash.
    const { a } = s.w.shows.now!;
    s.run(SLIPPER.lock + 0.05, (i) => ({ 0: { x: -Math.sin(a), y: Math.cos(a), dash: i === 0 } }));
    assert.ok(!s.of('hit').some((h) => h.m === 'crush'), 'missed');
  });
});
