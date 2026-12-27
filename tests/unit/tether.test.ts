import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { LIMITS } from '../../src/shared/sim/chaos/settings.ts';
import { along } from '../../src/shared/sim/chaos/things.ts';
import { JET } from '../../src/shared/sim/chaos/washer.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { SNAP_WHYS } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

const { attack, alt, interact } = BUTTON;
const RIGHT = 0;
const ropes = (s: Street) => s.w.tethers.ties;
const why = (s: Street) => s.of('snap').map((e) => SNAP_WHYS[e.why]);
/** An empty corner, with nothing on it to be tied to. */
function bare(n = 3, o: ConstructorParameters<typeof Street>[0] = {}) {
  const s = new Street({ slots: Array.from({ length: n }, (_, i) => i), ...o });
  for (const t of [...s.w.things.values()]) s.w.remove(t);
  s.w.map.layout.length;
  s.w.rebuildSolids();
  for (let i = 0; i < n; i++) s.put(i, 2 + i * 1.2, 11.8);
  return s;
}
/** Slot 0 fires at slot 1. */
function shoot(s: Street, aim = RIGHT, after = 0.7) {
  s.give(0, 'plunger');
  return s.click(0, aim, 'attack', after);
}
const gap = (s: Street, a: number, b: number) => Math.hypot(s.owl(a).body.x - s.owl(b).body.x, s.owl(a).body.y - s.owl(b).body.y, s.owl(a).body.z - s.owl(b).body.z);

describe('the double plunger', () => {
  test('ties one owl to another, and leaves whoever fired it out of it', () => {
    const s = bare();
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    s.put(2, 10, 8.5);
    shoot(s);
    assert.equal(ropes(s).length, 1);
    const ends = [ropes(s)[0]!.a.at, ropes(s)[0]!.b.at].map((a) => `${a.kind}${a.id}`).sort();
    assert.deepEqual(ends, ['owl1', 'owl2']);
    assert.deepEqual(s.of('stuck').map((e) => [e.n, e.o]), [[1, 1], [2, 2]]);
    assert.ok(s.owl(0).body.x < 3.01, 'the shooter has not moved');
    // One of them would like to leave.
    s.run(1.5, () => ({ 1: { x: -1, y: 0 } }));
    const rope = ropes(s)[0]!;
    assert.ok(gap(s, 1, 2) < rope.rest + 1.2, `${gap(s, 1, 2).toFixed(1)} apart on ${rope.rest.toFixed(1)}`);
    assert.ok(s.owl(2).body.x < 9.4, 'and the other one is coming too');
    assert.ok(s.owl(1).body.x < 7.4, 'though it can still walk');
  });

  test('ties somebody to a wall: they stay near it, and they can still fight', () => {
    const s = bare(2);
    s.w.map.layout.length;
    const wall = MAPS.corner.solids[0]!;
    assert.ok(wall);
    const t = s.w.spawn('dumpster', 9, 5, 0, -1)!;
    t.fixed = true;
    s.w.rebuildSolids();
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    shoot(s);
    const rope = ropes(s)[0]!;
    assert.ok(rope.a.now!.mass === Infinity || rope.b.now!.mass === Infinity);
    let far = 0;
    s.run(2, (i) => {
      far = Math.max(far, Math.hypot(s.owl(1).body.x - 9, s.owl(1).body.y - 5));
      return { 1: { x: 0.2, y: 1, aim: 1, buttons: i % 20 < 2 ? attack : 0 } };
    });
    assert.ok(far < rope.rest + 2.4, `${far.toFixed(1)} away`);
    assert.ok(s.owl(1).body.stun <= 0 && s.of('swing').filter((e) => e.p === 1).length >= 3, 'swinging away');
    assert.ok(Math.abs(t.x - 9) < 0.01, 'and the wall is where it was');
  });

  test('ties somebody to a taxi, and they go where it goes', () => {
    const s = bare();
    s.put(0, 4, 10.6);
    s.put(1, 9, 10.6);
    s.w.taxi = { lane: 0, dir: 1, left: 0.01, cause: -1 };
    let fired = false;
    let from = 0;
    s.give(0, 'plunger');
    s.run(2.2, () => {
      const t = [...s.w.things.values()].find((q) => q.kind === 'taxi' && q.drive);
      if (!fired && t && t.x > 4.5) {
        fired = true;
        from = s.owl(1).body.x;
        return { 0: { aim: RIGHT, buttons: attack } };
      }
      return { 0: { aim: RIGHT } };
    });
    assert.ok(fired);
    assert.ok(s.of('stuck').some((e) => e.n === 2), 'both of them stuck');
    assert.ok(s.owl(1).stats.dragged > 4, `${s.owl(1).stats.dragged.toFixed(1)} tiles by taxi, from ${from.toFixed(1)}`);
  });

  test('ties somebody to a floor that goes somewhere, and to an arm that goes round', () => {
    // A mine cart.
    const mine = new Street({ map: 'mine', slots: [0, 1] });
    const id = MAPS.mine.layout.findIndex((p) => p.look === 'cart' && p.path);
    const p = MAPS.mine.layout[id]!;
    const at = (n: number) => {
      const m = along(p.path!, n);
      return { x: p.x + m.x, y: p.y + m.y, z: (p.z ?? 0) + m.z };
    };
    const ends = { kind: 'floor' as const, id, x: 0, y: 0, z: 0.9 };
    const c = at(mine.w.tick);
    mine.put(1, Math.min(MAPS.mine.w - 1, Math.max(1, c.x)), Math.min(MAPS.mine.d - 1, c.y + 1.4), 100, mine.w.floorAt(c.x, c.y + 1.4, 1));
    tie(mine, { kind: 'owl', id: 1, x: 0, y: 0, z: 0.55 }, ends);
    mine.run(1.6);
    assert.ok(mine.owl(1).stats.dragged > 2, `${mine.owl(1).stats.dragged.toFixed(1)} tiles by cart`);
    // The rotor of the helicopter, flat out.
    const roof = new Street({ map: 'penthouse', slots: [0, 1], gigs: true });
    const arm = MAPS.penthouse.gigs!.spinners![0]!;
    const floor = roof.w.floorAt(arm.x + 3.5, arm.y, 9);
    roof.put(1, arm.x + 3.5, arm.y, 100, floor);
    tie(roof, { kind: 'owl', id: 1, x: 0, y: 0, z: 0.55 }, { kind: 'arm', id: 0, x: 2.4, y: 0, z: arm.z + 0.2 });
    roof.run(3);
    assert.ok(roof.owl(1).stats.dragged > 2, `${roof.owl(1).stats.dragged.toFixed(1)} tiles by helicopter`);
  });

  /** Skips the shooting. */
  function tie(s: Street, a: object, b: object, rest = 2.4, left = 5) {
    const end = (at: object) => ({ at: { ...at }, was: null, now: null, dashing: false });
    s.w.tethers.ties.push({ id: 900 + s.w.tethers.ties.length, by: 0, cause: s.w.note('throw', 'plunger', 0, -1), left, rest, strain: 0, taut: 0, a: end(a), b: end(b) } as never);
    return s.w.tethers.ties.at(-1)!;
  }
  const on = (id: number) => ({ kind: 'owl', id, x: 0, y: 0, z: 0.55 });
  const spot = (x: number, y: number, z = 0) => ({ kind: 'spot', id: 0, x, y, z });

  test('two things that are not owls, and what one of them does to the other', () => {
    const s = bare(2);
    s.put(1, 16, 2);
    const [a, b] = [s.w.spawn('trash', 6, 7, 0, -1)!, s.w.spawn('mailbox', 8, 7, 0, -1)!];
    tie(s, { kind: 'thing', id: a.id, x: 0, y: 0, z: 0.4 }, { kind: 'thing', id: b.id, x: 0, y: 0, z: 0.4 });
    b.vx = 14;
    b.vz = 4;
    s.run(1);
    assert.ok(a.x > 6.8, `the bin came along to ${a.x.toFixed(1)}`);
    // Somebody tied to something heavy that somebody else throws.
    const q = bare(3);
    const fridge = q.w.spawn('fridge', 9, 7, 0, -1)!;
    q.put(1, 7, 7);
    tie(q, on(1), { kind: 'thing', id: fridge.id, x: 0, y: 0, z: 0.6 });
    Object.assign(fridge, { vx: 16, vz: 6, flight: 0.3 });
    q.run(0.8);
    assert.ok(q.owl(1).body.x > 8, `gone after it, to ${q.owl(1).body.x.toFixed(1)}`);
  });

  test('whoever goes over the edge has company', () => {
    const s = new Street({ map: 'yard', slots: [0, 1, 2] });
    s.put(0, 3, 12);
    // One on the roof, one just off it.
    s.put(1, 12.6, 1.6, 100, 2.4);
    s.put(2, 12.6, 2.8, 100, 2.4);
    tie(s, on(1), on(2), 1.8);
    // A bat, more or less.
    Object.assign(s.owl(2).body, { vy: 15, vz: 8, stun: 0.6 });
    let low = 9;
    s.run(1.2, () => ((low = Math.min(low, s.owl(1).body.z)), {}));
    assert.ok(s.owl(1).body.y > 3.6 && low < 0.1, `one went, and so did the other: ${s.owl(1).body.y.toFixed(1)}, ${low.toFixed(1)}`);
  });

  test('comes to an end: time, a dash twice, a bang, a death, a goodbye, and something breaking', () => {
    const owls = () => {
      const s = bare();
      s.put(1, 8, 7);
      s.put(2, 10, 7);
      return s;
    };
    const time = owls();
    tie(time, on(1), on(2), 2.4, 1);
    time.run(1.1);
    assert.deepEqual(why(time), ['time']);

    const dash = owls();
    tie(dash, on(1), spot(8, 7));
    const away = (d: boolean): Partial<Input> => ({ x: 0, y: -1, dash: d });
    dash.run(0.9, () => ({ 1: away(false) }));
    dash.run(0.5, (i) => ({ 1: away(i === 0) }));
    assert.equal(ropes(dash).length, 1, 'once is not enough');
    dash.run(2, () => ({ 1: away(true) }));
    assert.deepEqual(why(dash), ['cut']);

    const bang = owls();
    tie(bang, on(1), on(2));
    bang.w.addBlast(9, 7.4, 2.4, 60, -1, 'duck');
    bang.run(0.2);
    assert.deepEqual(why(bang), ['blown']);

    const dead = owls();
    tie(dead, on(1), on(2));
    dead.w.hurt(dead.owl(2), { amount: 999, kind: 'wall', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'x' });
    dead.run(0.2);
    assert.deepEqual(why(dead), ['gone']);

    const left = owls();
    tie(left, on(1), on(2));
    left.m.setAway(2, true);
    left.run(0.2);
    assert.deepEqual(why(left), ['gone']);
    const quit = owls();
    tie(quit, on(1), on(2));
    quit.m.removePlayer(2);
    quit.run(0.2);
    assert.deepEqual(why(quit), ['gone']);

    const broke = owls();
    const bin = broke.w.spawn('trash', 9, 8, 0, -1)!;
    tie(broke, on(1), { kind: 'thing', id: bin.id, x: 0, y: 0, z: 0.4 });
    broke.run(0.1);
    broke.w.punish(bin, 999, -1);
    broke.run(0.2);
    assert.deepEqual(why(broke), ['broke']);
  });

  test('nobody is on three, nobody is caught again at once, and one shooter has one', () => {
    const s = bare(5);
    s.put(1, 8, 7);
    s.put(2, 9.5, 7);
    s.put(3, 8, 9);
    s.put(4, 3, 3);
    tie(s, on(1), on(2));
    tie(s, on(1), on(3)).by = 4;
    s.run(0.1);
    s.put(0, 4, 7);
    shoot(s);
    assert.equal(ropes(s).filter((t) => t.a.at.id === 1 || t.b.at.id === 1).length, 2);
    assert.deepEqual(why(s), ['missed'], 'it came off again');

    const q = bare(4);
    q.put(0, 3, 7);
    q.put(1, 8, 7);
    q.put(2, 10, 7);
    q.put(3, 9, 8.6);
    shoot(q, RIGHT, 0.8);
    const first = ropes(q)[0]!.id;
    q.run(1);
    q.click(0, RIGHT, 'attack', 0.8);
    assert.ok(ropes(q).length <= 1 && ropes(q)[0]?.id !== first);
  });

  test('four pairs in it, and the last of them outlives it', () => {
    const s = bare();
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    s.put(2, 10, 7.5);
    s.give(0, 'plunger');
    assert.equal(s.owl(0).hand!.charges, 8);
    s.owl(0).hand!.charges = 2;
    s.click(0, RIGHT, 'attack', 0.8);
    assert.equal(s.owl(0).hand, null, 'used up');
    assert.equal(ropes(s).length, 1, 'and still tied');
    // Whatever happens to them now is still somebody's fault.
    s.w.hurt(s.owl(1), { amount: 999, kind: 'edge', cause: s.w.causes.add('drop', 'edge', -1, -1, s.w.tick), dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'e' });
    assert.equal(s.of('kill').length + (s.run(0.1), s.of('kill').length), 1);
    assert.equal(s.of('kill')[0]!.by, 0, 'the taxi did it, and slot 0 did that');
  });

  test('not through a wall, and the same every time', () => {
    const s = bare(3);
    for (let i = 0; i < 3; i++) {
      const w = s.w.spawn('dumpster', 9, 5.5 + i * 1.2, 0, -1)!;
      w.fixed = true;
    }
    s.w.rebuildSolids();
    s.put(0, 3, 6.6);
    s.put(1, 7.2, 6.6);
    s.put(2, 11, 6.6);
    shoot(s);
    assert.ok(!ropes(s).some((t) => t.b.at.kind === 'owl' && t.b.at.id === 2), 'there is a wall in the way');
    const run = () => {
      const q = new Street({ map: 'strip', slots: [0, 1, 2, 3], seed: 21 });
      q.put(0, 5, 7);
      q.put(1, 9, 7);
      q.put(2, 11, 8);
      q.put(3, 10, 5.4);
      shoot(q);
      q.run(1.5);
      return JSON.stringify(q.m.snapshot(true));
    };
    assert.equal(run(), run());
  });

  test('whatever anybody does with eight of them on any map, nothing flies apart', () => {
    for (const id of MAP_IDS) {
      const s = new Street({ map: id, slots: [0, 1, 2, 3, 4, 5, 6, 7], real: true, gigs: true, seed: 3 });
      const r = makeRng(id.length * 7 + 1);
      let tied = 0;
      let cost = 0;
      s.run(14, (i) => {
        for (let n = 0; n < 8; n++) if (!s.owl(n).hand) s.give(n, 'plunger');
        tied = Math.max(tied, ropes(s).length);
        cost += s.w.tethers.rows().length;
        for (const f of s.w.fighters.values()) {
          const b = f.body;
          assert.ok([b.x, b.y, b.z, b.vx, b.vy, b.vz].every(Number.isFinite), `${id} at ${i}`);
          assert.ok(Math.hypot(b.vx, b.vy) <= LIMITS.speed + 1 && Math.abs(b.vz) < 40, `${id}: ${Math.hypot(b.vx, b.vy).toFixed(0)} along, ${b.vz.toFixed(0)} up`);
        }
        for (const t of s.w.things.values()) assert.ok(Number.isFinite(t.x + t.y + t.z) && Math.hypot(t.vx, t.vy) < 60, `${id}: ${t.kind}`);
        return Object.fromEntries(Array.from({ length: 8 }, (_, n) => {
          const me = s.owl(n).body;
          const o = s.owl((n + 1 + Math.floor(i / 60)) % 8).body;
          const a = i % 40 < 20 ? Math.atan2(o.y - me.y, o.x - me.x) : r() * 7;
          return [n, { x: Math.cos(a), y: Math.sin(a), aim: Math.atan2(o.y - me.y, o.x - me.x), dash: r() < 0.03, buttons: (r() < 0.3 ? attack : 0) | (r() < 0.2 ? BUTTON.jump : 0) }];
        }));
      });
      assert.ok(tied >= 1, `${id}: ${tied} at once`);
      assert.ok(cost > 0);
    }
  });
});

describe('the pressure washer', () => {
  const ready = (d = 8) => {
    const s = bare(2);
    s.put(0, 3, 7);
    s.put(1, 3 + d, 7);
    s.give(0, 'plunger');
    return s;
  };
  const pump = (s: Street, secs: number, more: Partial<Input> = {}, after = 0.2) => s.run(secs + after, (i) => ({ 0: { aim: RIGHT, buttons: i < Math.round(secs * TICK_HZ) ? alt : 0, ...more } }));
  const lost = (s: Street) => s.of('hit').filter((h) => h.p === 1).reduce((n, h) => n + h.d, 0);

  test('hold it and let it go: the longer, the harder, and only so hard', () => {
    const [little, half, full, silly] = [0.25, 0.7, 1.25, 4].map((t) => {
      const s = ready();
      pump(s, t);
      assert.equal(s.of('jet').length, 1);
      assert.equal(s.owl(0).hand!.charges, 7);
      return lost(s);
    });
    assert.ok(little! >= JET.damage[0] && little! < 12, `${little}`);
    assert.ok(half! > little! + 6 && half! < full! - 6, `${half}`);
    assert.equal(full, JET.damage[1]);
    assert.equal(silly, full);
  });

  test('a tap is a grapple and not water, E puts it down, and so does being hit', () => {
    const tap = ready();
    pump(tap, 0.1);
    assert.equal(tap.of('jet').length, 0);
    assert.equal(tap.owl(0).hand!.charges, 7, 'which is one of the eight');
    assert.ok(tap.of('act').some((q) => q.s === 'hook'));
    const e = ready();
    e.run(1, (i) => ({ 0: { aim: RIGHT, buttons: (i < 24 ? alt : 0) | (i === 15 ? interact : 0) } }));
    assert.equal(e.of('jet').length, 0);
    assert.equal(e.owl(0).hand!.charges, 8);
    assert.deepEqual(e.of('pump').map((p) => p.s).slice(0, 2), [1, 0]);
    const hit = ready();
    hit.run(0.5, () => ({ 0: { aim: RIGHT, buttons: alt } }));
    hit.w.hurt(hit.owl(0), { amount: 5, kind: 'wall', cause: -1, dx: 1, dy: 0, knock: 5, lift: 2, stun: 0.3, key: 'q' });
    hit.run(0.5);
    assert.equal(hit.of('jet').length, 0);
    assert.equal(hit.owl(0).pump, 0, 'and ready for the next time');
  });

  test('goes twenty tiles in a line, stops at a wall, and hardly moves anybody', () => {
    const far = bare(2);
    far.put(0, 0.8, 7);
    far.put(1, 16.8, 7);
    far.give(0, 'plunger');
    pump(far, 1.3);
    assert.equal(lost(far), 32);
    assert.ok(far.owl(1).body.x < 17.6 && far.owl(1).body.stun <= 0, `${far.owl(1).body.x}`);
    const miss = ready();
    miss.put(1, 11, 7.9);
    pump(miss, 1.3);
    assert.equal(lost(miss), 0, 'it is narrow');
    const wall = ready();
    wall.w.spawn('dumpster', 7, 7, 0, -1)!.fixed = true;
    wall.w.rebuildSolids();
    pump(wall, 1.3);
    assert.equal(lost(wall), 0);
  });

  test('up at a roof and down from one, and not through it', () => {
    for (const [from, to] of [[0, 2.4], [2.4, 0]] as const) {
      const s = new Street({ map: 'yard', slots: [0, 1] });
      s.put(0, 11.2, from ? 2.6 : 7, 100, from);
      s.put(1, 11.2, to ? 2.5 : 7, 100, to);
      s.give(0, 'plunger');
      const aim = from ? Math.PI / 2 : -Math.PI / 2;
      s.run(1.4, (i) => ({ 0: { aim, buttons: i < 38 ? alt : 0 } }));
      assert.ok(s.of('hit').some((h) => h.p === 1), `from ${from}`);
    }
  });

  test('does not let go of a rope, puts out a fire, and knocks a duck off its way', () => {
    const s = bare(3);
    s.put(0, 3, 7);
    s.put(1, 8, 7);
    s.put(2, 10, 7.6);
    shoot(s);
    assert.equal(ropes(s).length, 1);
    pump(s, 0.6);
    assert.equal(ropes(s).length, 1, 'still tied');
    assert.ok(s.of('jet').length === 1 && lost(s) > 8 + 8, `${s.of('jet').length}, ${JSON.stringify(s.of('hit'))} ${s.owl(1).body.x},${s.owl(1).body.y}`);

    const fire = ready(14);
    fire.w.addZone('fire', 8, 7, 0.9, 9, -1);
    pump(fire, 0.8);
    assert.ok(!fire.w.zones.some((z) => z.kind === 'fire'));
    assert.ok(fire.w.zones.some((z) => z.kind === 'puddle'), 'and leaves a puddle');

    const duck = ready();
    duck.put(1, 16, 2);
    const d = duck.w.spawn('duck', 8, 7.05, 0, -1)!;
    d.fuse = 9;
    duck.run(0.3);
    pump(duck, 1.2, {}, 0.5);
    assert.ok(d.x > 9 && duck.w.causes.credit(d.cause) === 0, `at ${d.x.toFixed(1)}, and it is his now`);
  });

  test('one left is enough water and not enough rope', () => {
    const s = ready();
    s.owl(0).hand!.charges = 1;
    s.click(0, RIGHT, 'attack', 0.5);
    assert.equal(s.of('swing').length, 0);
    pump(s, 0.5);
    assert.equal(s.of('jet').length, 1);
    assert.equal(s.owl(0).hand, null);
  });
  void TICK_DT;
});
