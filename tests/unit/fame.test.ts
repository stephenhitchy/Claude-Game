import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { THINGS, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { MAP_IDS } from '../../src/shared/sim/chaos/maps.ts';
import { weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { LEGENDS } from '../../src/shared/sim/chaos/legends.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import { STATUS, type ActId } from '../../src/shared/sim/round.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
const LEFT = Math.PI;
const { attack, alt, item, jump } = BUTTON;
function bare(slots = 2, o: ConstructorParameters<typeof Street>[0] = {}): Street {
  const s = new Street({ slots: Array.from({ length: slots }, (_, i) => i), real: true, ...o });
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
/** Two of them, so far apart, and the first with something in hand. */
const duel = (id: WeaponId, d: number, n = 2) => {
  const s = bare(n);
  s.put(0, 3, 7, 100);
  s.put(1, 3 + d, 7, 100);
  s.give(0, id);
  return s;
};
const hold = (s: Street, seconds: number, buttons: number, aim = RIGHT, more: Partial<Input> = {}) => s.run(seconds, () => ({ 0: { aim, buttons, ...more } }));
const thing = (s: Street, kind: ThingKind) => [...s.w.things.values()].find((t) => t.kind === kind);

describe('things that shoot', () => {
  test('the magnum: six, each a big one, and it pushes back', () => {
    const s = duel('magnum', 6);
    s.click(0, RIGHT, 'attack', 0.2);
    assert.ok(s.owl(1).hp <= 300 - 50 && s.owl(1).hp > 200, `${s.owl(1).hp}`);
    assert.ok(s.owl(0).body.x < 3, 'back');
    assert.equal(acts(s, 'shot')[0]!.o, 1);
    hold(s, 4, attack);
    assert.equal(s.owl(0).hand, null);
    assert.equal(acts(s, 'shot').length, 6);
  });
  test('walls stop it, and what is in the way gets it instead', () => {
    const s = duel('magnum', 8);
    add(s, 'truck', 7, 7, true);
    s.click(0, RIGHT, 'attack', 0.3);
    assert.equal(s.owl(1).hp, 300);
    const q = duel('magnum', 8);
    const can = add(q, 'cone', 6, 7, false, 0.2);
    q.click(0, RIGHT, 'attack', 0.2);
    assert.equal(q.owl(1).hp, 300);
    assert.ok(can.vx > 5 || !q.w.things.has(can.id));
  });
  test('it points itself at another floor, and never through one', () => {
    const s = duel('magnum', 7);
    add(s, 'truck', 10, 7, true);
    s.put(1, 10, 7, 100, THINGS.truck.height);
    s.click(0, RIGHT, 'attack', 0.3);
    assert.ok(s.owl(1).hp < 300);
  });
  test('the birdwatcher: a look through it is worth waiting for', () => {
    const quick = duel('sniper', 12);
    quick.click(0, RIGHT, 'attack', 0.2);
    const s = duel('sniper', 12);
    hold(s, 0.3, alt);
    assert.ok(s.m.snapshot(false).q![0]![8] & STATUS.aiming, 'and everybody can see the lens');
    hold(s, 0.2, alt | attack);
    assert.ok(s.owl(1).hp < 140 && s.owl(1).hp > 0, `${s.owl(1).hp}`);
    hold(s, 0.8, alt | attack);
    assert.equal(acts(s, 'shot').length, 1, 'one at a time');
    const slow = bare(1);
    slow.put(0, 3, 7);
    slow.give(0, 'sniper');
    hold(slow, 1, alt, RIGHT, { x: 1 });
    assert.ok(slow.owl(0).body.x < 3 + 3.4, 'and slowly');
  });
  test('through the first one and into the second', () => {
    const s = duel('sniper', 8, 3);
    s.put(2, 14, 7, 100);
    hold(s, 0.3, alt);
    hold(s, 0.2, alt | attack);
    assert.ok(s.owl(1).hp < 200 && s.owl(2).hp < 200);
  });
  test('the golden stapler: held down, thirty-two, and nobody is stuck to the spot by it', () => {
    const s = duel('aurum', 6);
    hold(s, 1, attack | alt);
    const hits = s.of('hit').filter((e) => e.p === 1).length;
    assert.ok(hits >= 5, `${hits}`);
    assert.ok(s.owl(1).hp < 230 && s.owl(1).hp > 100, `${s.owl(1).hp}`);
    assert.equal(s.owl(1).body.stun, 0);
    hold(s, 4, attack);
    assert.equal(s.owl(0).hand, null);
  });
  test('the laser pointer: a second and a half of warning, and then everything that way', () => {
    const s = duel('lance', 6, 3);
    s.put(2, 14, 7, 100);
    const cone = add(s, 'cone', 11, 7);
    hold(s, 1.2, attack);
    assert.equal(s.owl(1).hp, 300);
    assert.equal(acts(s, 'charge').length, 1);
    hold(s, 0.5, attack);
    assert.ok(s.owl(1).hp < 130 && s.owl(2).hp < 130, `${s.owl(1).hp} ${s.owl(2).hp}`);
    assert.ok(cone.vx > 8 || !s.w.things.has(cone.id));
    assert.equal(acts(s, 'beam').length, 1);
    hold(s, 1, attack);
    assert.equal(acts(s, 'beam').length, 1, 'not by itself again');
    const off = duel('lance', 6);
    hold(off, 1, attack);
    hold(off, 1, 0);
    assert.equal(off.owl(1).hp, 300);
    assert.equal(off.owl(0).hand!.charges, 3, 'letting go costs nothing');
  });
  test('the bow: a little pull is a joke, and all of it is not', () => {
    const go = (t: number, d = 7) => {
      const s = duel('bow', d);
      hold(s, t, attack);
      hold(s, 1.2, 0);
      return 300 - s.owl(1).hp;
    };
    const [little, all] = [go(0.15, 4), go(0.95)];
    assert.ok(little > 5 && little < 30, `${little}`);
    assert.ok(all > 60 && all < 90, `${all}`);
    assert.ok(go(0.95, 14) > 60, 'and a long way');
    const s = duel('bow', 7);
    s.put(1, 7, 2);
    add(s, 'truck', 10, 7, true);
    hold(s, 0.95, attack);
    hold(s, 0.7, 0);
    const p = thing(s, 'arrow')!;
    assert.ok(p && p.vx === 0 && Math.abs(p.x - 7.9) < 0.4, `it stays in the wall, at ${p?.x}`);
  });
  test('a pencil through a fire is on fire', () => {
    const s = duel('bow', 9);
    s.w.addZone('fire', 6, 7, 0.8, 9, -1);
    hold(s, 0.95, attack);
    hold(s, 0.8, 0);
    assert.ok(s.w.zones.filter((z) => z.kind === 'fire').length > 1);
  });
  test('the glove: over there, and against a wall, over here', () => {
    const s = duel('piston', 4.6);
    s.click(0, RIGHT, 'attack', 0.25);
    assert.ok(s.owl(1).hp < 300 && s.owl(1).body.vx > 10, `${s.owl(1).body.vx}`);
    const w = duel('piston', 12);
    w.put(0, 9, 7);
    add(w, 'truck', 12.6, 7, true);
    w.click(0, RIGHT, 'attack', 0.25);
    assert.ok(w.owl(0).body.vx < -4 && w.owl(0).body.z > 0.2, `${w.owl(0).body.vx}`);
    const far = duel('piston', 7.5);
    far.click(0, RIGHT, 'attack', 0.25);
    assert.equal(far.owl(1).hp, 300, 'not that far');
  });
});

describe('what is in the way', () => {
  test('with nobody there, a shot goes at whatever is lying about, and with somebody there it goes over the top of it', () => {
    const s = duel('magnum', 9);
    s.put(1, 3, 11);
    const cone = add(s, 'cone', 7, 7);
    hold(s, 0.12, attack);
    assert.ok(Math.hypot(cone.vx, cone.vy) > 2 || !s.w.things.has(cone.id), 'the cone has gone');
    const q = duel('magnum', 8);
    const other = add(q, 'cone', 7, 7);
    hold(q, 0.12, attack);
    assert.ok(q.owl(1).hp < 300, 'the owl, and not the cone');
    assert.ok(q.w.things.has(other.id) && Math.hypot(other.vx, other.vy) < 0.1);
  });
  test('an umbrella stops a cork, and half of a laser', () => {
    const lost = (id: WeaponId, s = duel(id, 4)) => {
      s.give(1, 'umbrella');
      s.run(2, (i) => ({ 0: { aim: RIGHT, buttons: i > 5 && (id === 'lance' || i < 8) ? attack : 0 }, 1: { aim: LEFT, buttons: alt } }));
      return 300 - s.owl(1).hp;
    };
    assert.equal(lost('magnum'), 0);
    const [beam, bare] = [lost('lance'), weapon('lance').damage];
    assert.ok(beam > bare * 0.35 && beam < bare * 0.65, `${beam} of ${bare}`);
  });
});

describe('things in the hand', () => {
  test('the gavel: everybody near leaves, what was coming goes back, and in the air it is a way up', () => {
    const s = duel('maul', 2, 3);
    s.put(2, 3, 9.2, 100);
    s.click(0, RIGHT, 'attack', 0.9);
    for (const i of [1, 2]) assert.ok(s.owl(i).hp < 270 && Math.hypot(s.owl(i).body.x - 3, s.owl(i).body.y - 7) > 5, `${i}: ${s.owl(i).hp}`);
    const q = duel('maul', 8);
    q.run(0.5, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? attack : 0 }, 1: {} }));
    const pan = q.w.spawn('pan', 5, 7, 0.6, q.w.note('throw', 'pan', 1, -1))!;
    Object.assign(pan, { vx: -12, flight: 0.8, graceSlot: 1, grace: 0.3 });
    q.owl(0).cool = 0;
    q.w.legends.slam(q.owl(0), weapon('maul'));
    assert.ok(pan.vx > 8, `${pan.vx}`);
    const up = bare(1);
    up.put(0, 8, 7);
    up.give(0, 'maul');
    let top = 0;
    up.run(1.3, (i) => {
      top = Math.max(top, up.owl(0).body.z);
      return { 0: { aim: RIGHT, buttons: (i < 4 ? jump : 0) | (i >= 1 && i < 4 ? attack : 0) } };
    });
    assert.ok(top > 2.8, `up to ${top}`);
  });
  test('a sticky bun stays, goes with them, and goes off', () => {
    const s = duel('comet', 5, 3);
    s.put(2, 8, 2, 100);
    s.click(0, RIGHT, 'attack', 0.6);
    const stuck = acts(s, 'stuck');
    assert.equal(stuck[0]!.o, 1);
    assert.equal(s.owl(1).hp, 300, 'not yet');
    s.run(1, () => ({ 1: { x: 0, y: -1 } }));
    const t = thing(s, 'comet')!;
    assert.ok(Math.hypot(t.x - s.owl(1).body.x, t.y - s.owl(1).body.y) < 0.6);
    s.run(1.2);
    assert.ok(s.owl(1).hp < 190 && s.owl(1).hp > 100, `${s.owl(1).hp}`);
    assert.ok(s.owl(2).hp < 300, 'and whoever they ran to');
  });
  test('on a wall it is a mine, and water takes it off', () => {
    const s = duel('comet', 5);
    s.put(1, 3, 2);
    add(s, 'truck', 8, 7, true);
    s.click(0, RIGHT, 'attack', 0.8);
    assert.ok(Math.abs(thing(s, 'comet')!.x - 5.9) < 0.4);
    const w = duel('comet', 5);
    w.click(0, RIGHT, 'attack', 0.6);
    w.w.addZone('puddle', 8, 7, 2, 9, -1);
    w.run(2);
    assert.equal(w.owl(1).hp, 300);
    assert.ok(acts(w, 'lapse').length);
  });
  test('the vacuum: it comes, it floats, and it goes', () => {
    const s = duel('graviton', 11);
    const b = add(s, 'mailbox', 8, 7, false);
    hold(s, 1, alt);
    assert.equal(b.hover, 0);
    assert.ok(b.z > 0.2 && Math.abs(b.x - 4.7) < 0.6, `${b.x} ${b.z}`);
    hold(s, 0.6, 0, LEFT);
    assert.ok(b.x < 2.5, 'round it goes');
    hold(s, 0.6, 0, RIGHT);
    hold(s, 1, attack);
    assert.ok(s.owl(1).hp < 270, `${s.owl(1).hp}`);
    assert.equal(s.owl(1).recent.has(0), true);
  });
  test('it catches what was thrown at it, pulls up what is planted, and hides whoever is behind it', () => {
    const s = duel('graviton', 8);
    s.give(1, 'duck');
    s.run(1, (i) => ({ 0: { aim: RIGHT, buttons: alt }, 1: { aim: LEFT, buttons: i < 2 ? attack : 0 } }));
    const duck = thing(s, 'duck')!;
    assert.equal(duck.hover, 0);
    hold(s, 0.2, 0);
    hold(s, 0.1, attack);
    assert.ok(duck.vx > 15);
    const l = duel('graviton', 9);
    const lamp = add(l, 'lamp', 6, 7, true);
    hold(l, 1.6, alt);
    assert.equal(lamp.hover, 0);
    l.give(1, 'magnum');
    l.run(0.3, (i) => ({ 0: { aim: RIGHT }, 1: { aim: LEFT, buttons: i < 2 ? attack : 0 } }));
    assert.equal(l.owl(0).hp, 300);
  });
  test('with nothing in it, it is a draught', () => {
    const s = duel('graviton', 2);
    s.click(0, RIGHT, 'attack', 0.2);
    assert.ok(s.owl(1).body.vx > 8);
  });
  test('bees go for whoever is nearest, then for whoever threw them, and not into water', () => {
    const s = duel('hive', 6);
    s.click(0, RIGHT, 'attack', 0.8);
    assert.ok(thing(s, 'bees'));
    s.run(3);
    assert.ok(s.owl(1).hp < 270 && s.owl(1).hp > 200, `${s.owl(1).hp}`);
    assert.ok(s.owl(1).recent.has(0));
    s.owl(1).safe = 9;
    s.run(3);
    assert.ok(s.owl(0).hp < 300, 'they do not know who threw it');
    s.run(3);
    assert.equal(thing(s, 'bees'), undefined);
    const w = duel('hive', 6);
    w.w.addZone('puddle', 9, 7, 2.4, 20, -1);
    w.click(0, RIGHT, 'attack', 4);
    assert.ok(w.owl(1).hp > 260, `${w.owl(1).hp}`);
  });
});

describe('things in a pocket', () => {
  const pocket = (id: WeaponId, d = 6, n = 2) => {
    const s = bare(n);
    s.put(0, 3, 7, 100);
    s.put(1, 3 + d, 7, 100);
    s.give(0, id);
    return s;
  };
  test('bubble tea goes before you do, and one good hit spills it', () => {
    const s = pocket('aegis', 1.2);
    s.click(0, RIGHT, 'item', 1.8);
    assert.equal(s.owl(0).guard, 75);
    s.click(0, RIGHT, 'item', 2);
    assert.equal(s.owl(0).guard, 150);
    assert.equal(s.m.snapshot(false).q![0]![13], 150);
    s.give(1, 'pan');
    s.click(1, LEFT, 'attack', 0.3);
    assert.equal(s.owl(0).hp, 300);
    assert.ok(s.owl(0).guard < 150 && s.owl(0).guard > 100);
    s.w.hurt(s.owl(0), { amount: 200, kind: 'object', cause: -1, dx: 1, dy: 0, knock: 1, lift: 0, stun: 0, key: 'z' });
    assert.ok(s.owl(0).hp < 260 && s.owl(0).guard === 0);
    s.run(0.1);
    assert.equal(acts(s, 'pop').length, 1);
    const q = pocket('aegis', 1.2);
    q.give(1, 'bat');
    q.run(1.5, (i) => ({ 0: { buttons: i < 2 ? item : 0 }, 1: { aim: LEFT, buttons: i < 2 ? attack : 0 } }));
    assert.equal(q.owl(0).guard, 0);
    assert.ok(q.owl(0).item, 'spilled, and still there to try again');
  });
  test('vanishing cream: gone, until you do something', () => {
    const s = pocket('veil', 1.2);
    s.click(0, RIGHT, 'item', 0.8);
    const unseen = () => (s.m.snapshot(false).q![0]![8] & STATUS.unseen) !== 0;
    assert.ok(unseen());
    s.click(0, RIGHT, 'attack', 0.15);
    assert.ok(!unseen(), 'a slap gives it away');
    s.run(1);
    assert.ok(unseen(), 'for a moment');
    s.run(9);
    assert.ok(!unseen());
    assert.ok(acts(s, 'seen').length);
  });
  test('breaking news: you stand there and it comes down over there, but not through a roof', () => {
    const s = pocket('gunship', 9);
    s.click(0, RIGHT, 'item', 0.9);
    assert.ok(s.owl(0).air >= 0);
    s.run(0.7, () => ({ 0: { x: 1, y: 0, buttons: 0 } }));
    const t = thing(s, 'chopper')!;
    assert.ok(s.owl(0).body.x < 3.3, 'still there');
    Object.assign(t, { x: 12, y: 7, vx: 0, vy: 0 });
    hold(s, 1.5, attack);
    assert.ok(s.owl(1).hp < 260, `${s.owl(1).hp}`);
    s.run(8);
    assert.equal(s.owl(0).air, -1);
    assert.equal(thing(s, 'chopper'), undefined);
    const q = pocket('gunship', 9);
    q.click(0, RIGHT, 'item', 0.9);
    q.w.hurt(q.owl(0), { amount: 40, kind: 'object', cause: -1, dx: 1, dy: 0, knock: 1, lift: 0, stun: 0, key: 'z' });
    q.run(0.1);
    assert.equal(q.owl(0).air, -1, 'somebody has hung up for them');
  });
  test('last call: ten seconds, and then everybody. Unless somebody says something', () => {
    const s = pocket('zerohour', 6, 4);
    s.put(2, 14, 3, 100);
    s.put(3, 16, 10, 100);
    s.click(0, RIGHT, 'item', 1.2);
    assert.ok(s.m.snapshot(false).q![0]![8] & STATUS.tolling);
    s.run(8);
    assert.equal(s.owl(1).hp, 300);
    s.run(1.8);
    for (const i of [1, 2, 3]) assert.ok(s.kill(i), `${i}`);
    assert.ok(s.owl(0).hp === 300 && s.kill(1)!.by === 0);
    assert.equal(acts(s, 'toll').length, LEGENDS.bell.lasts);
    const q = pocket('zerohour');
    q.click(0, RIGHT, 'item', 3);
    q.w.hurt(q.owl(0), { amount: 999, kind: 'object', cause: q.w.note('swing', 'bat', 1, -1), dx: 1, dy: 0, knock: 1, lift: 0, stun: 0, key: 'z' });
    q.run(9);
    assert.equal(q.owl(1).hp, 300);
    const u = pocket('zerohour');
    u.give(1, 'umbrella');
    u.click(0, RIGHT, 'item', 0.95);
    u.run(9.6, () => ({ 1: { aim: LEFT, buttons: alt } }));
    assert.ok(!u.kill(1), 'there is one place to hide');
  });
});

test('eight people pressing everything with all fourteen of them, on every map', () => {
  const ids = Object.keys(THINGS).slice(Object.keys(THINGS).indexOf('maul'), Object.keys(THINGS).indexOf('arrow')) as WeaponId[];
  assert.equal(ids.length, 14);
  for (const map of MAP_IDS) {
    const s = new Street({ map, slots: [0, 1, 2, 3, 4, 5, 6, 7], seed: 9 });
    const rng = makeRng(map.length * 17 + 3);
    const held = new Map<number, Input>();
    for (let n = 0; n < 300; n++) {
      for (let i = 0; i < 8; i++) {
        if (rng() < 0.12) held.set(i, { x: Math.cos(rng() * 7), y: Math.sin(rng() * 7), dash: rng() < 0.15, aim: rng() * 6.28, buttons: Math.floor(rng() * 64) });
        if (n % 32 === i * 3) s.give(i, ids[Math.floor(rng() * ids.length)]!);
      }
      s.m.tick(held);
      for (const t of s.w.things.values()) assert.ok(Number.isFinite(t.x + t.y + t.z + t.vx + t.vy + t.vz + t.a), `${t.kind} on ${map}`);
      for (const f of s.w.fighters.values()) assert.ok(Number.isFinite(f.body.x + f.body.y + f.body.z + f.hp + f.guard), `owl on ${map}`);
    }
  }
});
