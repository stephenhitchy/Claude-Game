import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TRICK_SCENES } from '../../scripts/film/tricks.ts';
import { YARD_SCENES } from '../../scripts/film/yard.ts';
import { aloft } from '../../src/shared/sim/movement.ts';
import type { ChaosWorld } from '../../src/shared/sim/chaos/world.ts';

/** Plays a scene and calls `see` after every tick. */
function play(name: string, seconds: number, see: (w: ChaosWorld, t: number) => void = () => {}) {
  const { street: s, inputs } = (YARD_SCENES[name] ?? TRICK_SCENES[name])!();
  for (let i = 0; i < seconds * 30; i++) {
    s.run(1 / 30, () => inputs(i));
    see(s.w, i / 30);
  }
  return s;
}

describe('the first playable demo, one thing at a time', () => {
  test('walking up a ramp, feet on it all the way', () => {
    let air = 0;
    const s = play('ramp', 4, (w) => (air += Number(aloft(w.fighters.get(0)!.body))));
    assert.ok(Math.abs(s.owl(0).body.z - 2.4) < 0.01);
    assert.equal(air, 0);
  });
  test('on to a parked car, and from the car on to something higher', () => {
    const stops = new Set<string>();
    play('climb', 5, (w) => {
      const b = w.fighters.get(0)!.body;
      if (!aloft(b)) stops.add(b.floor.toFixed(1));
    });
    assert.deepEqual([...stops], ['0.0', '1.1', '2.1', '3.4']);
  });
  test('walking about under somebody', () => {
    let near = 0;
    const s = play('under', 5, (w) => {
      const [a, b] = [w.fighters.get(0)!.body, w.fighters.get(1)!.body];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 0.3) near++;
      assert.ok(a.z === 0 && Math.abs(b.z - 2.4) < 0.01);
    });
    assert.ok(near > 8, 'right underneath');
    assert.equal(s.of('hit').length, 0);
  });
  test('off the highest roof, and gliding to where they were going', () => {
    let glided = 0;
    let top = 0;
    const s = play('glide', 5, (w) => {
      const b = w.fighters.get(0)!.body;
      glided += Number(b.wings);
      top = Math.max(top, b.z);
    });
    const { x, y, z } = s.owl(0).body;
    assert.ok(top > 5.5 && z === 0 && glided > 15, `${top}, ${glided} ticks`);
    assert.ok(Math.hypot(x - 6.6, y - 6) < 0.8);
    assert.ok(Math.hypot(x - 13, y - 0.8) > 5, 'a long way from the wall');
  });
  test('everybody has a second jump in them, and one only', () => {
    const tops = Array.from({ length: 8 }, () => 0);
    play('panic', 5, (w) => tops.forEach((t, i) => (tops[i] = Math.max(t, w.fighters.get(i)!.body.z))));
    for (const t of tops) assert.ok(t > 2.6 && t < 2.95, `${t}`);
  });
  test('a belly flop from the roof', () => {
    const hits = play('flop', 3).of('hit').filter((h) => h.by === 0);
    assert.ok(hits.some((h) => h.p === 1) && hits.some((h) => h.p === 2), 'on one, and beside the other');
  });
  test('a bin thrown up and a table thrown down', () => {
    const hits = play('toss', 5).of('hit').filter((h) => h.m === 'object');
    assert.ok(hits.some((h) => h.p === 1 && h.by === 0 && h.z! > 200), 'from the road to the bridge');
    assert.ok(hits.some((h) => h.p === 3 && h.by === 2 && !h.z), 'from the roof to the road');
  });
  test('taking the legs off a platform, and coming down with it', () => {
    const s = play('collapse', 5, (w, t) => {
      if (t < 1.5) assert.ok(w.fighters.get(0)!.body.z > 2.3);
    });
    assert.ok(s.find('scaffold').broken);
    assert.ok(s.owl(0).body.z === 0 && s.owl(1).body.z === 0);
  });
  test('the lift', () => {
    const s = play('lift', 6);
    assert.ok(s.owl(0).body.z > 2.3 && s.owl(0).body.x < 12.5);
  });
  test('a home run, an uppercut, and a duck', () => {
    let far = 0;
    let high = 0;
    play('homer', 3, (w) => {
      const f = w.fighters.get(1)!;
      far = Math.max(far, f.body.x - 3.3);
      high = Math.max(high, f.body.z);
    });
    assert.ok(far > 12 && high > 3, `${far.toFixed(1)} along, ${high.toFixed(1)} up`);
    [far, high] = [0, 0];
    play('uppercut', 3, (w) => {
      const f = w.fighters.get(1)!;
      if (f.body.z > 0.5) far = Math.max(far, Math.hypot(f.body.x - 7.9, f.body.y - 5.8));
      high = Math.max(high, f.body.z);
    });
    assert.ok(high > 6 && high > far, `${far.toFixed(1)} along, ${high.toFixed(1)} up`);
    assert.equal(play('boom', 4).of('hit').filter((h) => h.m === 'blast').length, 3, 'and not the one upstairs');
  });
});

describe('what each street does that no other street does, one thing at a time', () => {
  /** How high each of them got. */
  const tops = (name: string, seconds: number) => {
    const top: number[] = [];
    const s = play(name, seconds, (w) => {
      for (const f of w.fighters.values()) top[f.slot] = Math.max(top[f.slot] ?? 0, f.body.z);
    });
    return { s, top, gigs: s.of('gig').map((e) => `${e.id}${e.s}`) };
  };
  test('the night train', () => {
    const { s, top } = tops('grate', 5);
    assert.ok(top[0]! > 2.5 && top[1]! > 2.5 && top[2]! > 2.5 && top[3] === 0, top.join());
    assert.equal(s.of('hit').length, 0, 'which is only air');
  });
  test('the claw', () => {
    const { s, top, gigs } = tops('claw', 7);
    assert.deepEqual(gigs, ['coin0', 'claw0', 'claw1', 'claw2']);
    assert.ok(top[1]! > 2.5 && s.of('hit').every((h) => h.p === 1 && h.by === 0), 'whoever paid is to blame');
  });
  test('the slot machine', () => {
    const { s, gigs } = tops('slots', 4);
    assert.deepEqual(gigs, ['slots0', 'slots1']);
    assert.equal(s.of('gig')[1]!.n, 2, 'tonight, the jackpot');
  });
  test('a cart, a passenger, and somebody who was looking the other way', () => {
    const { s, top, gigs } = tops('cart', 6);
    assert.ok(gigs.includes('cart0') && top[0]! > 2.5, `${top[0]}`);
    assert.ok(Math.abs(top[1]! - 0.95) < 0.1 && !s.of('hit').some((h) => h.p === 1), 'riding it is free');
  });
  test('the hole: in, and that is the last of them', () => {
    const { s, top } = tops('hole', 6);
    assert.ok(s.over(1) && s.run(3).kill(1)?.by === 0, 'and it counts for whoever pushed');
    assert.ok(top[1]! < 3 && s.owl(1).dead > 0);
  });
  test('two barrels and some of the ceiling', () => {
    const { s, gigs } = tops('cavein', 5);
    assert.ok(gigs.includes('cavein0') && s.of('boom').length >= 2, 'one sets off the other');
    assert.ok(s.of('hit').some((h) => h.m === 'crush' && h.by === 0));
  });
  test('over the gorge on mushrooms, end to end, without touching the log', () => {
    const { s } = tops('hop', 8);
    const { x, y, z } = s.owl(0).body;
    assert.ok(x > 21 && y < 16 && z === 0 && s.of('hit').length === 0, `${x.toFixed(1)}, ${y.toFixed(1)}`);
  });
  test('a very large plant', () => {
    const { s, top, gigs } = tops('flytrap', 7);
    assert.ok(gigs.filter((g) => g === 'flytrap0').length >= 2 && gigs.includes('flytrap1') && top[0]! > 3);
    assert.ok(s.of('hit').some((h) => h.p === 0 && h.m === 'crush'));
  });
  test('the bell, and what is on the end of it', () => {
    const { s, gigs, top } = tops('chandelier', 4);
    assert.ok(['bell0', 'chandelier0', 'chandelier1'].every((g) => gigs.includes(g)));
    assert.deepEqual(new Set(s.of('hit').filter((h) => h.by === 0 && h.m !== 'wall').map((h) => h.p)), new Set([1, 2, 3, 4]));
    assert.ok(Math.abs(top[5]! - 2.6) < 0.01, 'the landing has the better view');
  });
  test('a table, with nobody holding it', () => {
    const { s, gigs } = tops('ghost', 5);
    assert.deepEqual(gigs.slice(0, 2), ['ghost0', 'ghost1']);
    assert.ok(s.of('hit').some((h) => h.p === 4 && h.m === 'object' && h.by === -1));
  });
  test('the golden duck', () => assert.ok(tops('lean', 6).s.of('hit').length > 1));
  test('the wrecking ball', () => {
    const { gigs, top } = tops('ball', 6);
    assert.ok(gigs.includes('ball1') && top[0]! > 1.5);
  });
  test('the conveyor belt', () => {
    const x: number[] = [];
    play('belt', 4, (w) => x.push(w.fighters.get(1)!.body.x));
    assert.ok(x.at(-1)! > 13.8, 'off the far end of it, without taking a step');
  });
  test('the bass', () => {
    const { top } = tops('bass', 5);
    assert.ok([0, 1, 2, 3, 4].every((i) => top[i]! > 3) && top[5] === 0, top.join());
  });
  test('the valet', () => assert.ok(tops('valet', 5).s.of('hit').some((h) => h.by === 0 && h.p === 3)));
  test('the high board, and everybody who was having a quiet swim', () => {
    const { s, top, gigs } = tops('board', 5);
    assert.ok(gigs.includes('splash1') && top[0]! > 5, `${gigs.join()} from ${top[0]}`);
    assert.deepEqual(new Set(s.of('hit').map((h) => h.p)), new Set([1, 2, 3]), 'and not whoever is on the side');
  });
  test('a toaster, in a swimming pool', () => {
    const { s, top, gigs } = tops('toaster', 6);
    assert.deepEqual(gigs, ['pool2', 'pool1', 'pool0'], 'a warning, then not a warning, then over');
    assert.ok([1, 2, 3].every((i) => s.of('hit').some((h) => h.p === i && h.by === 0 && h.m === 'shock')));
    assert.ok([1, 2, 3].every((i) => top[i]! > 2), 'they get out');
  });
  test('the awning, up to the bar', () => assert.ok(tops('awning', 4).s.owl(0).body.z === 2.6));
  test('hot air holds you up for as long as you like', () => {
    const { s, top } = tops('fan', 5);
    assert.ok(s.owl(3).body.z > 3.5 && top[0]! > 3);
  });
  test('over the weir, and out of the pipe', () => {
    const { s, top, gigs } = tops('weir', 5);
    assert.ok(gigs.filter((g) => g === 'weir0').length === 2 && s.owl(0).body.x < 14 && top[0]! > 2.1);
  });
  test('the bridge goes up for the barge, whoever is on it, and the barge goes under', () => {
    const { s, top, gigs } = tops('bridge', 7);
    assert.ok(gigs.includes('bridge0') && gigs.includes('barge0') && gigs.includes('barge1'));
    assert.ok(top[0]! > 3.8 && top[1]! > 3.8);
    const rider = s.owl(2).body;
    assert.ok(rider.x > 14 && Math.abs(rider.z - 1.05) < 0.02, 'still on deck, on the other side of it');
  });
  /** What has to have happened by the end of each of the new ones, and to whom. */
  test('the big wheel goes all the way up, and you can get off there', () => {
    const { s, top } = tops('wheel', 12);
    assert.ok(top[0]! > 5.4 && s.owl(0).body.z < 1 && s.owl(0).body.x > 4, `${top[0]}`);
  });
  test('do not sit in it', () => {
    const { s, top } = tops('ejector', 4);
    assert.ok(top[0]! > 5 && s.owl(0).body.z > 4.8, 'on top of the tank, which is where the wire starts');
  });
  const NEW: Record<string, readonly [seconds: number, gigs: readonly string[], hit: readonly number[]]> = {
    dominoes: [5, ['topple0'], [1]], armor: [5, ['armor0', 'armor1'], [0]], boulder: [8, ['plate0', 'boulder0', 'boulder1'], []], vine: [4, [], []],
    wave: [6, ['lever0', 'works1'], [1]], rotor: [5, ['spinner0'], []], sluice: [5, ['lever0', 'passage1'], []], carousel: [6, ['works1'], []],
    walls: [5, ['plaster1'], [1]], digger: [5, ['spinner0'], []], loos: [6, ['passage1'], []], disco: [6, ['boulder0', 'boulder1'], [1]],
    exit: [8, ['works1', 'door1'], []], engine: [7, ['passage1'], [0]], tumble: [7, ['gale1', 'boulder0'], []], bull: [5, ['works1'], []], train: [7, ['cart0'], [0]],
    roulette: [6, ['works1'], []], pinball: [7, ['bumper0'], []], dice: [6, ['boulder1'], [1]], wash: [6, ['spinner0'], []],
    dog: [6, ['lever0', 'horn0', 'dog0', 'dog1'], []], fetch: [6, ['dog3', 'dog1'], []], compactor: [6, ['press1', 'press2'], [0]], magnet: [7, ['lever0', 'magnet0', 'magnet1', 'magnet2'], []], ejector: [4, [], []], shredder: [4, [], [0]], wheel: [10, [], []],
  };
  for (const [name, [seconds, want, hit]] of Object.entries(NEW)) test(`${name}, on its own`, () => {
    const { s, gigs } = tops(name, seconds);
    for (const g of want) assert.ok(gigs.includes(g), `${g} is not one of ${[...new Set(gigs)].join()}`);
    for (const p of hit) assert.ok(s.over(p) || s.of('hit').some((h) => h.p === p), `nobody hit ${p}`);
  });
});

describe('Dead Letter, one thing at a time', () => {
  const at = (w: ChaosWorld, slot: number) => w.fighters.get(slot)!.body;
  test('the load comes down on whoever went for the good one, and it was whoever hit the lever', () => {
    const s = play('load', 6);
    assert.deepEqual(s.of('gig').map((e) => `${e.id}${e.s}`), ['lever0', 'load0', 'load1']);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0 && h.m === 'crush' && h.d === 130));
    assert.ok(s.of('hit').every((h) => h.p === 1), 'and on nobody who was only watching');
  });
  test('the belts take somebody one way and then the other', () => {
    let far = 0;
    const s = play('sorter', 5, (w) => (far = Math.max(far, at(w, 1).x)));
    assert.ok(far > 22, 'east, to begin with');
    assert.ok(s.owl(1).body.y < 12.4, 'and then back the way they came');
  });
  test('from the lockers to the crane without touching the stairs, and down on top of it all', () => {
    const stops = new Set<string>();
    const s = play('lockers', 13, (w) => {
      const b = at(w, 0);
      if (!aloft(b)) stops.add(b.floor.toFixed(1));
    });
    for (const z of ['1.9', '3.8', '5.5', '7.6', '0.9']) assert.ok(stops.has(z), `never stood at ${z}: ${[...stops].join()}`);
    assert.ok(s.of('hit').every((h) => h.d < 5), 'and none of it hurts');
  });
  test('the lift comes up behind whoever is at the window', () => {
    let top = 0;
    const s = play('freight', 9, (w) => (top = Math.max(top, at(w, 0).z)));
    assert.ok(top > 5.45);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0) && s.of('gig').some((e) => e.id === 'glass' && e.s === 1), 'through it');
    assert.ok(s.owl(1).body.z < 3, 'and down there somewhere');
  });
  test('the gap in the fence', () => {
    const s = play('fence', 6);
    assert.ok(s.over(1) && s.kill(1)?.by === 0);
  });
});
