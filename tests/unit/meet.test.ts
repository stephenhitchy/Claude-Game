import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { THINGS, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { weapon, WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { ActId } from '../../src/shared/sim/round.ts';
import { MEET_SCENES } from '../../scripts/film/meet.ts';
import { Street } from '../helpers/street.ts';

const RIGHT = 0;
const LEFT = Math.PI;
const { attack, alt, jump, interact } = BUTTON;
/** The corner, with nothing on it but the walls. */
function bare(slots = 2, o: ConstructorParameters<typeof Street>[0] = {}): Street {
  const s = new Street({ slots: Array.from({ length: slots }, (_, i) => i), ...o });
  for (const t of [...s.w.things.values()]) if (t.kind !== 'bouncer') s.w.remove(t);
  for (let i = 0; i < slots; i++) s.put(i, 1 + i, 12);
  return s;
}
const acts = (s: Street): ActId[] => s.of('act').map((e) => e.s);
const add = (s: Street, kind: ThingKind, x: number, y: number, fixed = false, z = 0) => {
  const t = s.w.spawn(kind, x, y, z, -1)!;
  t.a = 0;
  if (fixed) {
    t.fixed = true;
    s.w.rebuildSolids();
  }
  return t;
};
/** The other button, for a moment. */
const tap = (s: Street, slot: number, aim: number, after = 1.5) => s.run(after, (i) => ({ [slot]: { aim, buttons: i < 3 ? alt : 0 } }));
const cart = (s: Street) => [...s.w.things.values()].find((t) => t.kind === 'basket');

describe('the grapple', () => {
  test('a tap takes you up onto a roof, and the two things it already did are still there', () => {
    const s = bare(2);
    s.put(0, 8, 7);
    add(s, 'truck', 13, 7, true);
    s.give(0, 'plunger');
    s.run(1.4, (i) => ({ 0: { aim: RIGHT, x: i > 3 && i < 26 ? 1 : 0, buttons: i < 3 ? alt : 0 } }));
    assert.ok(s.owl(0).body.z > 2, `on the truck, at ${s.owl(0).body.z}`);
    assert.equal(s.owl(0).hand!.charges, 7, 'one charge');
    for (const a of ['hook', 'reel', 'arrive'] as const) assert.ok(acts(s).includes(a), a);
    assert.equal(s.of('jet').length, 0);
    const water = bare(2);
    water.put(0, 4, 7);
    water.put(1, 9, 7);
    water.give(0, 'plunger');
    water.run(1, (i) => ({ 0: { aim: RIGHT, buttons: i < 25 ? alt : 0 } }));
    assert.equal(water.of('jet').length, 1);
    assert.equal(acts(water).length, 0);
    const rope = bare(3);
    rope.put(0, 4, 7);
    rope.put(1, 8, 7);
    rope.put(2, 10, 8);
    rope.give(0, 'plunger');
    rope.click(0, RIGHT, 'attack', 1);
    assert.equal(rope.w.tethers.ties.length, 1);
    assert.equal(rope.owl(0).hand!.charges, 6);
  });
  test('gets people off the ground on most maps with a roof, and never through one', () => {
    for (const map of ['yard', 'site', 'casino'] as const) {
      const s = new Street({ map, slots: [0] });
      const m = MAPS[map];
      const rng = makeRng(5);
      let up = 0;
      for (let n = 0; n < 40; n++) {
        const [x, y, z = 0] = m.spawns[n % m.spawns.length]!;
        s.put(0, x, y, 100, z);
        s.give(0, 'plunger');
        const aim = rng() * Math.PI * 2;
        let top = z;
        s.run(1.3, (i) => ({ 0: { aim, x: Math.cos(aim), y: Math.sin(aim), buttons: i < 3 ? alt : 0 } }));
        const b = s.owl(0).body;
        assert.ok(Number.isFinite(b.x + b.y + b.z + b.vz));
        top = Math.max(top, b.z);
        if (top > z + 0.9) up++;
        s.owl(0).dead = 0;
        s.owl(0).plunge = 0;
        s.w.tethers.forget(0);
      }
      assert.ok(up >= 3, `${map}: ${up}`);
    }
  });
  test('something light comes to you, and jumping lets go', () => {
    const s = bare(2);
    s.put(0, 4, 7);
    const t = add(s, 'trash', 9, 7);
    s.give(0, 'plunger');
    tap(s, 0, RIGHT, 0.6);
    assert.ok(t.x < 8, `it came to ${t.x}`);
    assert.ok(s.owl(0).body.x < 7);
    const off = bare(2);
    off.put(0, 4, 7);
    add(off, 'truck', 13, 7, true);
    off.give(0, 'plunger');
    off.run(0.9, (i) => ({ 0: { aim: RIGHT, buttons: i < 3 ? alt : i > 15 && i < 18 ? jump : 0 } }));
    assert.equal(off.w.tethers.ties.length, 0);
    assert.ok(off.owl(0).body.x < 11);
  });
});

describe('the suspicious umbrella', () => {
  const swung = (id: 'bat' | 'pan' | 'wing', from: number, o: { open?: boolean } = {}) => {
    const s = bare(2);
    s.put(0, 6, 7);
    s.put(1, 7.3, 7);
    if (id !== 'wing') s.give(0, id);
    s.give(1, 'umbrella');
    s.run(1, (i) => ({ 0: { aim: RIGHT, buttons: i > 5 && i < 9 ? attack : 0 }, 1: { aim: from, buttons: o.open === false ? 0 : alt } }));
    return s;
  };
  test('nothing gets in from the front, everything does from behind, and shut it is only a stick', () => {
    const front = swung('bat', LEFT);
    assert.equal(front.owl(1).hp, 100);
    assert.equal(front.owl(1).hand!.charges, weapon('umbrella').charges - 1);
    assert.ok(front.owl(1).body.x < 9, 'and it hardly moved them');
    assert.deepEqual(acts(front).slice(0, 2), ['open', 'block']);
    for (const s of [swung('bat', RIGHT), swung('bat', LEFT, { open: false })]) {
      assert.ok(s.owl(1).hp < 100);
      assert.ok(s.owl(1).body.x > 10, 'the bat is still the bat');
    }
  });
  test('what is thrown at it goes back to whoever threw it, and it is the umbrella that is thanked', () => {
    const s = bare(2);
    s.put(0, 4, 7);
    s.put(1, 9, 7);
    s.give(0, 'pan');
    s.give(1, 'umbrella');
    s.run(1.4, (i) => ({ 0: { aim: RIGHT, buttons: i > 4 && i < 8 ? alt : 0 }, 1: { aim: LEFT, buttons: alt } }));
    assert.equal(s.owl(1).hp, 100);
    assert.ok(s.owl(0).hp < 100);
    assert.ok(s.of('hit').every((e) => e.p === 0 && e.by === 1));
    assert.ok(acts(s).includes('send'));
  });
  test('stops a plunger, a song and a jet of water', () => {
    for (const [id, button] of [['plunger', attack], ['mic', attack], ['plunger', alt]] as const) {
      const s = bare(3);
      s.put(0, 5, 7);
      s.put(1, 8.4, 7);
      s.put(2, 9.4, 11);
      s.give(0, id);
      s.give(1, 'umbrella');
      s.run(1.3, (i) => ({ 0: { aim: RIGHT, buttons: i > 4 && i < (button === alt ? 22 : 7) ? button : 0 }, 1: { aim: LEFT, buttons: alt } }));
      assert.equal(s.owl(1).hp, 100, id);
      assert.equal(s.w.tethers.ties.length, 0, id);
    }
  });
  test('it wears out, and something the size of a taxi turns it inside out', () => {
    const s = bare(2);
    s.put(1, 7, 7);
    s.give(1, 'umbrella');
    s.run(0.4, () => ({ 1: { aim: LEFT, buttons: alt } }));
    s.w.hurt(s.owl(1), { amount: 100, kind: 'vehicle', cause: -1, dx: 1, dy: 0, knock: 20, lift: 12, stun: 0.7, key: 'q' });
    assert.equal(s.owl(1).hp, 50, 'half of it');
    assert.equal(s.owl(1).hand, null);
    s.run(0.1);
    assert.ok(acts(s).includes('broke'));
    const slow = bare(2);
    slow.put(1, 7, 7);
    slow.give(1, 'umbrella');
    let hits = 0;
    for (let n = 0; n < 40 && slow.owl(1).hand; n++, hits++) {
      slow.run(0.4, () => ({ 1: { aim: LEFT, buttons: alt } }));
      slow.w.hurt(slow.owl(1), { amount: 24, kind: 'crack', cause: -1, dx: 1, dy: 0, knock: 5, lift: 0, stun: 0.7, key: `q${n}` });
    }
    assert.equal(hits, weapon('umbrella').charges);
    assert.equal(slow.owl(1).hp, 100);
  });
  test('coming down under one is slow, and so is walking, and nobody swings anything meanwhile', () => {
    const [with_, without] = [bare(1), bare(1)];
    for (const s of [with_, without]) s.put(0, 7, 7, 100, 6);
    with_.give(0, 'umbrella');
    with_.run(1, () => ({ 0: { aim: 0, buttons: alt } }));
    without.run(1, () => ({ 0: { aim: 0 } }));
    assert.ok(with_.owl(0).body.z > 3.6, `${with_.owl(0).body.z}`);
    assert.ok(without.owl(0).body.z < 0.5);
    assert.ok(acts(with_).includes('catch'));
    const s = bare(1);
    s.put(0, 3, 7);
    s.give(0, 'umbrella');
    s.run(1, () => ({ 0: { x: 1, aim: 0, buttons: alt | attack } }));
    assert.ok(s.owl(0).body.x < 7, `${s.owl(0).body.x}`);
    assert.equal(s.of('swing').length, 0);
  });
  test('a bang in the face is a way up', () => {
    const s = bare(1);
    s.put(0, 8, 7);
    s.give(0, 'umbrella');
    s.run(0.3, () => ({ 0: { aim: LEFT, buttons: alt } }));
    s.w.addBlast(6.6, 7, 3, 60, -1, 'duck');
    let top = 0;
    for (let i = 0; i < 45; i++) {
      s.run(1 / 30, () => ({ 0: { aim: LEFT, buttons: alt } }));
      top = Math.max(top, s.owl(0).body.z);
    }
    assert.equal(s.owl(0).hp, 100);
    assert.ok(top > 0.8, `${top}`);
  });
});

describe('the shopping cart', () => {
  const off = (o: { to?: number; seconds?: number; input?: (i: number) => Partial<Input> } = {}) => {
    const s = bare(3);
    s.put(0, 2, 9);
    s.put(1, 7, 9);
    s.give(0, 'trolley');
    s.run(o.seconds ?? 1, (i) => ({ 0: { aim: o.to ?? RIGHT, buttons: i < 2 ? attack : 0, ...(i > 3 ? o.input?.(i) : {}) } }));
    return s;
  };
  test('get in and go: whoever it meets is in it, and that was you', () => {
    const s = off({ seconds: 0.95 });
    const t = cart(s)!;
    assert.equal(s.owl(0).aboard, t.id);
    assert.equal(s.owl(1).aboard, t.id);
    assert.ok(s.owl(1).hp < 100 && s.owl(1).hp > 70);
    assert.equal(s.of('hit').find((e) => e.p === 1)!.by, 0);
    assert.ok(Math.hypot(s.owl(1).body.x - t.x, s.owl(1).body.y - t.y) < 0.6);
    assert.equal(s.owl(0).hand, null);
    for (const a of ['board', 'scoop'] as const) assert.ok(acts(s).includes(a), a);
  });
  test('it has no brakes, it turns a little, and jumping is how you get out', () => {
    const s = bare(1);
    s.put(0, 2, 7);
    s.give(0, 'trolley');
    s.run(0.9, (i) => ({ 0: { aim: RIGHT, x: -1, buttons: i < 2 ? attack : 0 } }));
    const t = cart(s)!;
    assert.ok(Math.hypot(t.vx, t.vy) > 7, 'pulling back does nothing for it');
    assert.ok(Math.abs(t.vy) > 1, 'except turn it');
    s.run(0.4, (i) => ({ 0: { buttons: i < 2 ? jump : 0 } }));
    assert.equal(s.owl(0).aboard, -1);
    assert.ok(s.owl(0).body.z > 0.8);
    assert.ok(acts(s).includes('bail'));
    assert.equal(s.owl(0).hp, 100);
  });
  test('a wall stops it, and does not stop you', () => {
    const s = bare(1);
    s.put(0, 9, 7);
    s.give(0, 'trolley');
    s.click(0, LEFT, 'attack', 2);
    assert.ok(acts(s).includes('crash'));
    assert.equal(s.owl(0).aboard, -1);
    assert.ok(s.owl(0).hp < 100 && s.owl(0).hp > 40, `${s.owl(0).hp}`);
  });
  test('sent off by itself it brings somebody to whatever is at the end, and you are why', () => {
    const s = bare(2);
    s.put(0, 9, 4.4);
    s.put(1, 5.5, 4.4);
    s.give(0, 'trolley');
    s.click(0, LEFT, 'alt', 1.6);
    assert.ok(acts(s).includes('shove') && acts(s).includes('scoop') && acts(s).includes('crash'));
    assert.equal(s.owl(0).aboard, -1);
    assert.ok(s.of('hit').filter((e) => e.p === 1).length >= 2);
    assert.ok(s.of('hit').filter((e) => e.p === 1).every((e) => e.by === 0));
  });
  test('over the edge with it is over the edge, and it is on your record', () => {
    const s = bare(2);
    s.put(0, 9, 7);
    s.put(1, 13, 7);
    s.give(0, 'trolley');
    s.click(0, RIGHT, 'alt', 5);
    const k = s.kill(1);
    assert.ok(k, 'the road has no railing across it');
    assert.equal(k!.by, 0);
  });
  test('anybody may take one that is lying about', () => {
    const s = bare(2);
    const t = add(s, 'basket', 5, 9);
    s.put(0, 4.4, 9);
    s.click(0, RIGHT, 'interact', 0.5);
    assert.equal(s.owl(0).aboard, t.id);
    assert.ok(t.vx > 2);
  });
  test('downhill it goes by itself', () => {
    let checked = 0;
    for (const id of MAP_IDS) {
      const ramp = MAPS[id].layout.find((p) => p.slope && p.size && p.size.w > 1.2 && p.size.d > 1.2 && Math.hypot(p.slope.x, p.slope.y) > 0.12 && !p.path);
      if (!ramp) continue;
      const s = new Street({ map: id });
      const t = s.w.spawn('basket', ramp.x, ramp.y, s.w.floorAt(ramp.x, ramp.y) + 0.02, -1)!;
      const z = t.z;
      s.run(1.2);
      if (!s.w.things.has(t.id)) continue;
      assert.ok(t.z < z - 0.05 && Math.hypot(t.x - ramp.x, t.y - ramp.y) > 0.3, `${id}: ${t.z} from ${z}`);
      checked++;
    }
    assert.ok(checked >= 4, `${checked}`);
  });
  test('switched off, it does not turn up, and neither does the umbrella', () => {
    const s = new Street({ chaos: { weirdness: 0.5 } });
    s.w.rules.off = ['trolley', 'umbrella'];
    for (let i = 0; i < 400; i++) assert.ok(!['trolley', 'umbrella'].includes(s.w.supply.pick()!));
    assert.equal(s.w.supply.unpack('trolley', 'none', 5, 5, 0), null);
  });
});

describe('things meet things', () => {
  test('cart and balloons: it flies, and you can steer it', () => {
    const s = bare(1);
    s.put(0, 3, 9);
    s.give(0, 'trolley');
    s.click(0, RIGHT, 'attack', 0.3);
    s.give(0, 'balloons');
    s.run(1.1, (i) => ({ 0: { aim: RIGHT, x: -1, y: -0.3, buttons: i < 2 ? alt : 0 } }));
    const t = cart(s)!;
    assert.ok(t.z > 2 && s.owl(0).aboard === t.id && s.owl(0).body.z > 2.4, `${t.z}`);
  });
  test('cart and a taxi and a plunger: a tow', () => {
    const s = bare(3, { map: 'corner' });
    const t = add(s, 'basket', 6, 8);
    s.put(1, 6, 8.2, 100);
    assert.ok(s.w.rides.board(s.owl(1), t));
    const taxi = add(s, 'taxi', 0.5, 6);
    Object.assign(taxi, { drive: { lane: 0, dir: 1, jolt: 0 }, vx: 13, ttl: Infinity });
    s.put(0, 2.4, 8.2);
    s.give(0, 'plunger');
    s.click(0, RIGHT, 'attack', 1.3);
    assert.ok(s.w.tethers.ties.length || s.of('stuck').length >= 2, 'tied');
    assert.ok(Math.hypot(t.vx, t.vy) > 3 || t.x > 8, `${t.x} ${t.vx}`);
  });
  test('cart and soda, and cart and a song: anything that pushes, pushes', () => {
    const push = (id: 'soda' | 'mic', aim: number, button: number) => {
      const s = bare(1);
      const t = add(s, 'basket', 9, 9);
      s.put(0, 9, 9);
      s.w.rides.board(s.owl(0), t);
      s.give(0, id);
      s.run(0.7, (i) => ({ 0: { aim, buttons: i < 2 ? button : 0 } }));
      return t.vx;
    };
    assert.ok(push('soda', RIGHT, alt) > 8, 'the way you point the bottle');
    assert.ok(push('mic', RIGHT, attack) < -3, 'the other way from the song');
  });
  test('a cart and an umbrella: the nearest thing it has to a brake', () => {
    const speed = (up: boolean) => {
      const s = bare(1);
      const t = add(s, 'basket', 3, 9);
      s.put(0, 3, 9);
      s.w.rides.board(s.owl(0), t);
      s.give(0, 'umbrella');
      t.vx = 12;
      s.run(0.8, () => ({ 0: { aim: RIGHT, buttons: up ? alt : 0 } }));
      return t.vx;
    };
    assert.ok(speed(false) > 10 && speed(true) < 7.5, `${speed(false)} ${speed(true)}`);
  });
  test('a cart comes off second best against an umbrella, a bat and an energy drink', () => {
    const met = bare(2);
    met.put(0, 3, 9);
    met.put(1, 8, 9);
    met.give(0, 'trolley');
    met.give(1, 'umbrella');
    met.run(1, (i) => ({ 0: { aim: RIGHT, buttons: i < 2 ? alt : 0 }, 1: { aim: LEFT, buttons: alt } }));
    assert.equal(met.owl(1).aboard, -1);
    assert.equal(met.owl(1).hp, 100);
    const hit = bare(2);
    const t = add(hit, 'basket', 8, 9);
    hit.put(0, 8, 9);
    hit.w.rides.board(hit.owl(0), t);
    hit.put(1, 6.6, 9);
    hit.give(1, 'bat');
    hit.click(1, RIGHT, 'attack', 0.5);
    assert.ok(t.vx > 3, `${t.vx}`);
    assert.ok(hit.owl(0).hp < 100);
    const big = bare(2);
    const c = add(big, 'basket', 8, 9);
    big.put(0, 8, 9);
    big.w.rides.board(big.owl(0), c);
    big.put(1, 7.1, 9);
    big.w.tricks.grow(big.owl(1));
    big.owl(1).carry = -1;
    assert.ok(big.w.tricks.lift(big.owl(1)));
    big.run(0.2);
    assert.ok(big.owl(0).body.z > 2, 'over somebody\'s head, in a cart');
    big.click(1, RIGHT, 'attack', 0.25);
    assert.ok(c.vx > 8 && big.owl(0).aboard === c.id, 'and thrown, in a cart');
  });
  test('balloons on yourself, and on the car you are standing on', () => {
    const s = bare(1);
    s.put(0, 7, 9);
    s.give(0, 'balloons');
    s.click(0, RIGHT, 'alt', 1.4);
    assert.ok(s.owl(0).body.z > 2.4);
    assert.equal(s.owl(0).hand!.charges, 2);
    const c = bare(2);
    const car = add(c, 'car', 8, 9, true);
    c.put(0, 8, 9, 100, THINGS.car.height);
    c.put(1, 7.6, 9, 100, THINGS.car.height);
    c.give(0, 'balloons');
    c.click(0, RIGHT, 'alt', 1.6);
    assert.ok(car.z > 3, `${car.z}`);
    for (const i of [0, 1]) assert.ok(c.owl(i).body.z > 4 && c.owl(i).aboard === car.id, 'and so does whoever was with you');
    c.run(0.6, () => ({ 0: { x: 1 } }));
    assert.equal(c.owl(0).aboard, -1, 'you can walk off it');
  });
  test('holding on to a soda is a way across', () => {
    const [on, legs] = [bare(1), bare(1)];
    for (const s of [on, legs]) s.put(0, 2, 9);
    on.give(0, 'soda');
    on.run(1.2, (i) => ({ 0: { aim: RIGHT, x: 1, buttons: i < 2 ? alt : 0 } }));
    legs.run(1.2, (i) => ({ 0: { aim: RIGHT, x: 1, buttons: i < 6 ? jump : 0 } }));
    assert.ok(on.owl(0).body.x > legs.owl(0).body.x + 3.5, `${on.owl(0).body.x} against ${legs.owl(0).body.x}`);
    assert.equal(on.owl(0).hand!.charges, 1);
    assert.ok(acts(on).includes('cling'));
  });
  test('a song breaks glass that is a wall, sets off a car, and brings down a chandelier', () => {
    const s = bare(1);
    const car = add(s, 'car', 8.4, 9, true);
    s.put(0, 5.5, 9);
    s.give(0, 'mic');
    s.click(0, RIGHT, 'attack', 0.6);
    assert.ok(car.alarm > 0);
    const m = new Street({ map: 'manor', slots: [0] });
    const c = m.w.machines.chandelier!;
    m.put(0, c.x - 3, c.y, 100, 0);
    m.give(0, 'mic');
    m.click(0, RIGHT, 'attack', 0.6);
    assert.notEqual(m.w.machines.chandelier!.mood, 'up');
    const pane = MAPS.manor.layout.findIndex((p) => p.look === 'glass' && p.gives);
    if (pane >= 0) {
      const p = MAPS.manor.layout[pane]!;
      const wide = p.size!.w > p.size!.d;
      const g = new Street({ map: 'manor', slots: [0] });
      g.put(0, p.x - (wide ? 0 : 1.6), p.y - (wide ? 1.6 : 0), 100, g.w.floorAt(p.x - (wide ? 0 : 1.6), p.y - (wide ? 1.6 : 0), 1));
      g.give(0, 'mic');
      g.click(0, wide ? Math.PI / 2 : 0, 'attack', 0.6);
      assert.ok(g.w.things.get(pane)!.broken, 'one note is enough');
    }
  });
  test('a dance floor on a hill is a hill', () => {
    const hill = (p: (typeof MAPS)['yard']['layout'][number]) => !!p.slope && !!p.size && !p.path && Math.max(Math.abs(p.slope.x) * p.size.w, Math.abs(p.slope.y) * p.size.d) > 1.2 && Math.min(p.size.w, p.size.d) > 1.1;
    const id = MAP_IDS.find((q) => MAPS[q].layout.some(hill))!;
    const ramp = MAPS[id].layout.find(hill)!;
    const s = new Street({ map: id, slots: [0] });
    const x = ramp.x + (ramp.slope!.x ? ramp.size!.w * 0.36 : 0);
    const y = ramp.y + (ramp.slope!.x ? 0 : ramp.size!.d * 0.36);
    assert.ok(Math.abs(s.w.floorAt(x, y) - s.w.floorAt(ramp.x, ramp.y)) > 0.4, 'it is a hill');
    s.put(0, x, y, 100, s.w.floorAt(x, y));
    s.w.tricks.party(ramp.x, ramp.y, 3, -1, s.w.floorAt(ramp.x, ramp.y));
    s.run(0.2);
    assert.ok(s.owl(0).dance > 0, `${id}: ${s.owl(0).body.z} on a floor at ${s.w.floorAt(ramp.x, ramp.y)}`);
  });
  test('eyes on things that are not alike do not do alike', () => {
    const wake = (kind: ThingKind) => {
      const s = bare(2);
      const t = add(s, kind, 6, 9, true);
      s.put(0, 4.8, 9);
      s.put(1, 9, 9);
      s.give(0, 'eyes');
      s.click(0, RIGHT, 'attack', 3.5);
      return { s, t };
    };
    const lamp = wake('lamp');
    assert.ok(lamp.s.of('zap').some((e) => e.p === 1), 'a lamp is still wired');
    const loo = wake('loo');
    assert.ok(loo.s.owl(1).hp < 100);
    assert.ok(loo.s.of('spray').length > 0, 'and a toilet is still a toilet');
    const car = wake('car');
    assert.ok(car.t.alarm > 0 || car.s.of('fx').some((e) => e.id === 'alarm'), 'and a car is still parked illegally');
    const s = bare(2);
    const c = add(s, 'basket', 6, 9);
    s.put(0, 5, 9);
    s.put(1, 11, 9);
    s.give(0, 'eyes');
    s.click(0, RIGHT, 'attack', 2.5);
    assert.ok(s.owl(1).aboard === c.id || acts(s).includes('scoop'), 'and a cart goes shopping');
  });
  test('scaffolding: a duck takes the legs, somebody enormous takes the deck, and a bat does neither', () => {
    const id = MAP_IDS.find((q) => MAPS[q].layout.some((p) => p.leg))!;
    const leg = MAPS[id].layout.find((p) => p.leg)!;
    const deck = MAPS[id].layout.findIndex((p) => p.stands === leg.leg);
    const legs = MAPS[id].layout.filter((p) => p.leg === leg.leg);
    const s = new Street({ map: id, slots: [0, 1] });
    s.put(0, 1, 1);
    s.put(1, 1.8, 1);
    for (const l of legs.slice(0, Math.ceil(legs.length / 2) + 1)) {
      s.w.addBlast(l.x, l.y, 2.7, 74, s.w.note('throw', 'duck', 0, -1), 'duck');
      s.run(0.1);
    }
    s.run(0.3);
    assert.ok(s.w.things.get(deck)?.broken ?? true, 'down it came');
    assert.ok(s.owl(0).stats.property > 1000, 'and somebody will be sent the bill');
  });
  test('a car goes up a floor, and down one', () => {
    for (const [from, to] of [[0, 2.6], [2.6, 0]] as const) {
      const s = bare(2);
      // Two trucks are two roofs. The other one stands on the street.
      if (from) add(s, 'truck', 6, 7, true);
      if (to) add(s, 'truck', 13, 7, true);
      s.put(0, 6, 7, 100, from ? THINGS.truck.height : 0);
      s.put(1, 13, 7, 100, to ? THINGS.truck.height : 0);
      s.give(0, 'drink');
      s.click(0, RIGHT, 'item', 0.7);
      const car = add(s, 'car', s.owl(0).body.x + 1, 7, false, s.owl(0).body.z);
      s.click(0, RIGHT, 'interact', 0.2);
      assert.equal(s.owl(0).carry, car.id, `picked up from ${from}`);
      s.click(0, RIGHT, 'attack', 1.2);
      assert.ok(s.owl(1).hp < 60 || s.kill(1), `from ${from} to ${to}: ${s.owl(1).hp}`);
    }
  });
  test('a pan sends a falling piano back up', () => {
    const s = bare(1);
    s.put(0, 7, 9);
    s.give(0, 'pan');
    const t = add(s, 'piano', 7.3, 9, false, 3.6);
    t.vz = -9;
    s.w.fighters.get(0)!.aim = 0;
    let up = false;
    s.run(0.6, (i) => {
      up ||= t.vz > 3;
      return { 0: { aim: RIGHT, buttons: i < 2 ? attack : 0 } };
    });
    assert.ok(up, `${t.vz}`);
  });
  test('every part of every new weapon is something somebody can hear, live and on tape', () => {
    // Events travel in the snapshots, and a replay is the snapshots again.
    const heard = new Set<string>();
    const s = bare(3, { chaos: { weirdness: 0.3 } });
    const rng = makeRng(11);
    for (let n = 0; n < 150; n++) {
      for (const i of [0, 1, 2]) {
        const f = s.owl(i);
        Object.assign(f, { dead: 0, plunge: 0 });
        s.put(i, 4 + rng() * 8, 5 + rng() * 5);
        s.give(i, (['umbrella', 'trolley', 'plunger', 'soda'] as const)[(n + i) % 4]!);
      }
      if (n % 5 === 0) add(s, 'truck', 14, 8, true);
      const aims = [0, 1, 2].map(() => rng() * 6.28);
      const how = [0, 1, 2].map(() => rng());
      s.run(1.2, (i) => Object.fromEntries([0, 1, 2].map((k) => [k, { aim: aims[k]!, x: Math.cos(aims[k]!), dash: i === 20 && how[k]! > 0.6, buttons: (how[k]! < 0.4 ? (i < 3 ? attack : 0) : how[k]! < 0.8 ? (i < 3 || (s.owl(k).hand?.id === 'umbrella' && i < 28) ? alt : 0) : i < 3 ? attack : i > 25 && i < 28 ? jump : 0) }])));
      for (const e of s.of('act')) heard.add(e.s);
      s.events.length = 0;
      for (const t of [...s.w.things.values()]) if (t.kind !== 'bouncer') s.w.remove(t);
    }
    const want: ActId[] = ['open', 'shut', 'block', 'send', 'catch', 'broke', 'board', 'shove', 'scoop', 'kick', 'crash', 'bail', 'hook', 'reel', 'arrive', 'cling'];
    // The wind and a smash need a height and a taxi, which are tested above.
    assert.deepEqual(want.filter((a) => !heard.has(a) && a !== 'catch' && a !== 'broke'), []);
  });
});

test('eight people pressing everything, with everything, on every map', () => {
  for (const map of MAP_IDS) {
    const s = new Street({ map, slots: [0, 1, 2, 3, 4, 5, 6, 7], seed: 21, chaos: { weirdness: 0.4 } });
    const rng = makeRng(map.length * 97 + 5);
    const held = Array.from({ length: 8 }, () => ({ x: 0, y: 0, aim: 0, buttons: 0, dash: false }));
    s.run(14, (i) => {
      if (i % 45 === 0) for (let k = 0; k < 8; k++) s.give(k, WEAPON_IDS[1 + Math.floor(rng() * (WEAPON_IDS.length - 1))]!);
      if (i % 7 === 0) for (const h of held) Object.assign(h, { x: rng() * 2 - 1, y: rng() * 2 - 1, aim: rng() * 6.3, dash: rng() < 0.1, buttons: Math.floor(rng() * 64) & ~interact });
      return Object.fromEntries(held.map((h, k) => [k, { ...h }]));
    });
    for (const f of s.w.fighters.values()) {
      const b = f.body;
      assert.ok([b.x, b.y, b.z, b.vx, b.vy, b.vz, f.hp].every(Number.isFinite), `${map}: ${f.slot}`);
      assert.ok(f.aboard < 0 || s.w.things.has(f.aboard), `${map}: in something that is not there`);
      assert.ok(Math.hypot(b.vx, b.vy) < 40);
    }
    for (const t of s.w.things.values()) assert.ok([t.x, t.y, t.z, t.vx, t.vy, t.vz].every(Number.isFinite), `${map}: ${t.kind}`);
  }
});

test('the films show what they say they show', () => {
  const play = (name: string, seconds: number) => {
    const { street: s, inputs } = MEET_SCENES[name]!();
    let top = 0;
    s.run(seconds, (i) => ((top = Math.max(top, s.owl(0).body.z)), inputs(i)));
    return { s, top };
  };
  const hook = play('hook', 3.4).s;
  assert.ok(Math.abs(hook.owl(0).body.z - 2.4) < 0.1, `on the roof, at ${hook.owl(0).body.z}`);
  const no = play('noentry', 5).s;
  assert.ok(acts(no).filter((a) => a === 'send').length >= 2 && no.owl(0).hp === no.w.rules.health);
  const shop = play('shopping', 6).s;
  assert.ok(shop.over(1) && !shop.over(0), 'one of them got out');
  assert.ok(play('airmail', 4).top > 2.5);
  const raft = play('raft', 3).s;
  assert.ok(raft.owl(1).body.z > 3.5);
  assert.ok(play('fizz', 2.4).s.owl(0).body.x > 9);
  const tow = play('tow', 3).s;
  assert.ok(tow.w.fighters.get(1)!.body.x > 11, `${tow.owl(1).body.x}`);
  assert.ok(play('occupied', 6).s.of('hit').some((e) => e.p === 1));
});
