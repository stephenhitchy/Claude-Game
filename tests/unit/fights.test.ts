import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { balcony, belts, cover, FIGHT_SCENES } from '../../scripts/film/fights.ts';
import { play as lab } from '../../scripts/ffa/match.ts';
import type { Staged } from '../../scripts/film/staged.ts';
import { on, press, type Step, wait } from '../../scripts/film/yard.ts';
import { FFA_RULES } from '../../src/shared/sim/ffa/rules.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { POWER, ROSTER, ROSTER_OFF, TRIAL_IDS, TRIALS } from '../../src/shared/sim/ffa/trials.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { WEAPON_IDS, weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { Street } from '../helpers/street.ts';

/** Plays a scene to the end, looking after every tick. */
function play(make: () => Staged, seconds: number, see: (s: Street, t: number) => void = () => {}): Street {
  const { street: s, inputs } = make();
  for (let i = 0; i < seconds * 30; i++) {
    s.run(1 / 30, () => inputs(i));
    see(s, i / 30);
  }
  return s;
}
const scene = (name: string) => FIGHT_SCENES[name]!;
const lost = (s: Street, slot: number): number => 300 - s.owl(slot).hp;
const best = (s: Street, slot: number): number => Math.max(0, ...s.of('hit').filter((e) => e.p === slot).map((e) => e.d));

describe('Dead Letter, and what it does to a fight (staged, on the real rules)', () => {
  test('the load is something to hide behind: six shots, and what gets through is the floor shaking', () => {
    const hid = play(cover(), 6.8);
    assert.equal(hid.of('act').filter((e) => e.s === 'shot' && e.p === 0).length, 6);
    assert.ok(hid.of('hit').filter((e) => e.p === 1).every((e) => e.m === 'blast' && e.d < 20), 'nothing that came out of a gun');
    // The same six, and nobody touches the lever.
    const stood = play(cover(false), 6.8);
    assert.ok(stood.of('hit').some((e) => e.p === 1 && e.by === 0 && e.m !== 'blast' && e.d > 40));
  });
  test('the belt, from upstairs: with the lever they are delivered, and without it they get away', () => {
    const [on, off] = [play(belts(), 6), play(belts(false), 6)];
    assert.ok(on.of('hit').some((e) => e.p === 1 && e.by === 2), 'on to the end of a bat');
    assert.ok(!off.of('hit').some((e) => e.p === 1));
    assert.ok(off.owl(1).body.x < 16 && on.owl(1).body.x > 22);
  });
  test('a rope to a parcel is a tow: most of the way round the sorter', () => {
    let far = 0;
    let was: Fighter['body'] | null = null;
    play(scene('tow'), 7.5, (s, t) => {
      const b = { ...s.owl(1).body };
      if (was && t > 1) far += Math.hypot(b.x - was.x, b.y - was.y);
      was = b;
    });
    assert.ok(far > 15, `${far.toFixed(1)} tiles`);
  });
  test('a rope to the load goes up when the load does, and so does whoever is on it', () => {
    let top = 0;
    const s = play(scene('hoist'), 9, (q) => (top = Math.max(top, q.owl(1).body.vz === 0 ? 0 : q.owl(1).body.z)));
    assert.equal(s.w.machines.cargo!.mood, 'up');
    assert.ok(top > 2.5, `${top.toFixed(1)}, off a floor at 0.95`);
  });
  test('a bat puts somebody through a window upstairs, once they have been in the wars, and that is where the lever is', () => {
    const up = (hp: number) => { let z = 0; const s = play(balcony(hp), 5, (q) => (z = Math.max(z, q.owl(1).body.vz === 0 ? q.owl(1).body.z : 0))); return { z, s }; };
    const [worn, whole] = [up(60), up(100)];
    assert.ok(worn.z > 5.4 && worn.s.owl(1).hp > 0, 'in Control, and still alive');
    assert.ok(worn.s.of('gig').some((e) => e.id === 'works' && e.s === 1), 'and the belts are going the other way');
    assert.ok(whole.z < 5, 'not from full health: the bat is as it was');
  });
  test('a maul is a way upstairs, and there is a rifle at the top of it', () => {
    const s = play(scene('leapup'), 5);
    assert.ok(s.owl(0).body.z > 5);
    assert.ok(best(s, 1) > 60);
  });
});

describe('what is stuck in a machine goes where the machine goes', () => {
  const act = (n: number, set: (s: Street) => void, scripts: Record<number, Step[]>) => on('deadletter', n, set, scripts);
  test('a charge on the load goes up with the load', () => {
    const at: number[] = [];
    const s = play(act(1, (q) => { q.put(0, 13.6, 13.4, 100, 0.95); q.give(0, 'comet'); q.w.machines.cargo!.pull('load', -1); }, { 0: [wait(8, { aim: 0.5 }), press(1, 0.5), wait(4)] }), 9.6, (q) => {
      const c = [...q.w.things.values()].find((t) => t.kind === 'comet' && t.fuse > 0 && t.flight <= 0 && t.vx === 0);
      if (c) at.push(c.z - q.w.machines.cargo!.z);
    });
    assert.ok(at.length > 20 && Math.max(...at) - Math.min(...at) < 0.1, 'it kept its place');
    assert.ok(s.w.machines.cargo!.z > 2.5, 'on something that was going up');
  });
  test('an arrow in a parcel goes round with the parcel', () => {
    let [first, last] = [NaN, NaN];
    let worst = 0;
    play(act(1, (q) => { q.put(0, 18, 20.4, 100, 1.9); q.give(0, 'bow'); }, { 0: [(_me, t, w) => (t > 6 || w.solids.some((k) => k.kind === 'rect' && k.w === 1.2 && k.d === 1.2 && k.y > 17 && Math.abs(k.x + 0.6 - 18.4) < 0.5) ? null : { aim: -Math.PI / 2, buttons: 1 }), wait(3, { aim: -Math.PI / 2 })] }), 2, (q) => {
      const a = [...q.w.things.values()].find((t) => t.kind === 'arrow' && t.flight <= 0);
      if (!a) return;
      if (Number.isNaN(first)) first = a.x;
      last = a.x;
      worst = Math.max(worst, Math.min(...q.w.solids.flatMap((k) => (k.kind === 'rect' && k.w === 1.2 && k.d === 1.2 ? [Math.hypot(k.x + 0.6 - a.x, k.y + 0.6 - a.y)] : []))));
    });
    assert.ok(first - last > 3 && worst < 0.9, `${(first - last).toFixed(1)} tiles, never more than ${worst.toFixed(2)} from the middle of it`);
  });
  test('the load stops a beam that goes through everything else', () => {
    const shot = (down: boolean) => lost(play(act(2, (q) => { q.put(0, 13.2, 15.4, 100, 0.95); q.put(1, 20.2, 15.4, 100, 0.95); if (down) for (const _ of Array(60)) { if (q.w.machines.cargo!.mood === 'up') q.w.machines.cargo!.pull('load', -1); q.w.machines.cargo!.step(); } q.owl(1).hp = 300; q.put(0, 13.2, 15.4, 100, 0.95); q.put(1, 20.2, 15.4, 100, 0.95); q.give(0, 'lance'); }, { 0: [(_me, t) => (t > 1.8 ? null : { aim: 0, buttons: 1 })] }), 3), 1);
    assert.equal(shot(true), 0);
    assert.ok(shot(false) > 150);
  });
});

describe('trials', () => {
  const round = (trial: keyof typeof TRIALS, damage = 1) => {
    const t = TRIALS[trial];
    return new FreeForAll({ slots: [0, 1], seed: 3, map: 'corner', humor: 'clean', rules: { damage, ...(t.tuning ? { tuning: t.tuning } : {}), ...(t.stock ? { stock: t.stock } : {}) } });
  };
  test('nothing is on trial unless somebody says so', () => {
    assert.equal(FFA_RULES.tuning, undefined);
    assert.equal(FFA_RULES.stock, undefined);
    assert.equal(FFA_RULES.damage, 1);
    assert.deepEqual(TRIALS.none, { name: TRIALS.none.name, blurb: TRIALS.none.blurb });
    const m = round('none');
    for (const id of WEAPON_IDS) assert.equal(m.world.guns.worth(weapon(id)), weapon(id).damage);
  });
  test('the same buttons twice: the heavy one hits harder, and nobody goes from full to nothing in one blow', () => {
    for (const [name, least] of [['plunge', 190], ['beam', 225], ['barrel', 130], ['jumper', 240]] as const) {
      const [was, is] = [play(scene(name), 6), play(scene(`${name}-heavy`), 6)];
      assert.ok(best(is, 1) >= least && best(is, 1) > best(was, 1), `${name}: ${best(was, 1)}, then ${best(is, 1)}`);
      assert.ok(is.owl(1).hp > 0 && lost(is, 1) < 300, `${name} leaves something`);
    }
  });
  test('harder hits really are harder, by as much as it says', () => {
    const m = [1, 1.25, 1.5].map((damage) => {
      const w = round('none', damage).world;
      const t = w.fighters.get(1)!;
      t.safe = 0;
      return w.hurt(t, { amount: 100, kind: 'object', cause: w.note('hit', 'magnum', 0, -1), dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'x' }) && 300 - t.hp;
    });
    assert.deepEqual(m, [100, 125, 150]);
  });
  test('fourteen things, and everything else switched off with the switches there already are', () => {
    assert.equal(ROSTER.length, 14);
    assert.deepEqual([...ROSTER, ...ROSTER_OFF, 'wing'].sort(), [...WEAPON_IDS].sort());
    assert.ok(POWER.every((id) => ROSTER.includes(id)));
  });
  test('from the Well: the worst of them only ever turn up on the gold platform, and it only ever has them', () => {
    const { tuning, stock } = TRIALS.well;
    const m = new FreeForAll({ slots: [0, 1, 2, 3, 4, 5, 6, 7], seed: 11, map: 'deadletter', humor: 'clean', rules: { off: ROSTER_OFF, tuning: tuning!, stock: stock! } });
    const { supply } = m.world;
    const seen = supply.pads.map(() => new Set<WeaponId>());
    for (let i = 0; i < 40; i++) supply.pads.forEach((p, k) => {
      if (p.thing >= 0 && m.world.things.has(p.thing)) m.world.remove(m.world.things.get(p.thing)!);
      p.thing = -1;
      const id = supply.pick(p.good ? 2 : 0, p.good);
      if (id) seen[k]!.add(id);
    });
    assert.equal(MAPS.deadletter.pads.length, 6);
    supply.pads.forEach((p, k) => {
      assert.ok(seen[k]!.size > 2);
      for (const id of seen[k]!) assert.equal(POWER.includes(id), !!p.good, `${id} on ${k}`);
    });
  });
  test('every trial has a name and says what it is', () => {
    for (const id of TRIAL_IDS) assert.ok(TRIALS[id].name && TRIALS[id].blurb.length > 10);
  });
});

describe('the lab', () => {
  const small = { players: 4, n: 3, seconds: 40, limit: 99 } as const;
  test('the same draw is the same match, and harder hits reach it', () => {
    const [a, b, c] = [lab(small), lab(small), lab({ ...small, hits: 1.25 })];
    assert.deepEqual(a, b);
    assert.notDeepEqual(a.damage, c.damage);
    // Until somebody is hit it is the same match, whatever hits are worth.
    assert.equal(a.first, c.first);
  });
  test('only the fourteen turn up, and everything it counts adds up', () => {
    const r = lab({ ...small, players: 8, seconds: 60 });
    assert.ok(Object.keys(r.sent).every((id) => ROSTER.includes(id as WeaponId)));
    assert.equal(r.outs.filter((o) => o.by >= 0 && o.by !== o.p).length, [...r.order.join('')].filter((k) => k === 'k').length);
    assert.equal(r.scores.reduce((x, y) => x + y, 0), r.outs.reduce((n, o) => n + (o.by >= 0 && o.by !== o.p ? 1 : -1), 0));
    assert.ok(r.bare <= r.alive);
    assert.ok(r.equips.some(e => e.attacks > 0));
    assert.ok(r.equips.every(e => Number.isInteger(e.attacks) && e.attacks >= 0));
  });
});
