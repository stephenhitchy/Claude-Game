import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import type { Solid } from '../../src/shared/sim/arena.ts';
import { ceiling, floorBetween, footing, OWL_HEIGHT, standable, topOf } from '../../src/shared/sim/ground.ts';
import { along, movers, planned } from '../../src/shared/sim/chaos/things.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { aloft, BUTTON, GLIDE_FALL, height, type Input, makeBody, type MoveEnv, packAir, RUN_SPEED, stepBody, unpackAir } from '../../src/shared/sim/movement.ts';
import { RESPAWN } from '../../src/shared/sim/chaos/settings.ts';
import { Street } from '../helpers/street.ts';

const { jump, attack, interact } = BUTTON;
const UP = -Math.PI / 2;
const box = (x: number, y: number, w: number, d: number, h: number, z?: number, slope?: { x: number; y: number }): Solid => ({ kind: 'rect', prop: 'planter', x, y, w, d, h, ...(z ? { z } : {}), ...(slope ? { slope } : {}) });
const world = (...solids: Solid[]): MoveEnv => ({ solids, gravity: 22, open: true, size: { w: 40, d: 40 } });
const go = (x: number, y: number, buttons = 0, dash = false): Input => ({ x, y, dash, buttons });

/** Runs one body and writes down where it went. */
function run(env: MoveEnv, from: { x: number; y: number; z?: number }, ticks: number, act: (i: number, b: ReturnType<typeof makeBody>) => Input) {
  const b = makeBody(from.x, from.y);
  b.z = b.floor = from.z ?? 0;
  const path: Array<{ x: number; y: number; z: number; up: boolean }> = [];
  for (let i = 0; i < ticks; i++) {
    stepBody(b, act(i, b), TICK_DT, env);
    path.push({ x: b.x, y: b.y, z: b.z, up: aloft(b) });
  }
  return { b, path };
}

describe('jumping', () => {
  const flat = world();
  const running = (hold: number) => run(flat, { x: 2, y: 5 }, 70, (i) => go(1, 0, i >= 20 && i < 20 + hold ? jump : 0));

  test('goes as high, as far and for as long as it was meant to', () => {
    const { path } = running(2);
    const air = path.filter((p) => p.up);
    const [first, last] = [path.findIndex((p) => p.up), path.findLastIndex((p) => p.up)];
    assert.ok(Math.max(...path.map((p) => p.z)) >= 1.8 && Math.max(...path.map((p) => p.z)) <= 2, 'height');
    assert.ok(air.length / TICK_HZ > 0.83 && air.length / TICK_HZ < 0.95, `${(air.length / TICK_HZ).toFixed(2)} seconds`);
    const far = path[last + 1]!.x - path[first - 1]!.x;
    assert.ok(far > 4.6 && far < 5.1, `${far.toFixed(2)} tiles`);
  });

  test('lands on its feet, without a bounce and without slowing down', () => {
    const { path, b } = running(2);
    const down = path.findLastIndex((p) => p.up);
    assert.ok(path.slice(down + 1).every((p) => p.z === 0));
    assert.ok(Math.abs(b.vx - RUN_SPEED) < 0.01);
  });

  test('holding on slows the fall for a while, and not for ever', () => {
    const drop = (hold: boolean) => run(world(box(0, 0, 4, 40, 9)), { x: 3.6, y: 5, z: 9 }, 150, () => go(1, 0, hold ? jump : 0)).path;
    const [plain, glided] = [drop(false), drop(true)];
    const down = (p: typeof plain) => p.findIndex((q, i) => i > 5 && !q.up);
    assert.ok(down(glided) > down(plain) + 12, `${down(plain)} and ${down(glided)} ticks`);
    // The wings give out: the last of it is an ordinary fall.
    const fast = glided.slice(1).map((p, i) => (glided[i]!.z - p.z) / TICK_DT);
    assert.ok(fast.some((v) => v > GLIDE_FALL * 0.95 && v < GLIDE_FALL * 1.1), 'it glides');
    assert.ok(Math.max(...fast) > 8, 'and then it does not');
  });

  test('just too late and just too early are both forgiven', () => {
    const ledge = world(box(0, 0, 5, 40, 2));
    for (const [late, ok] of [[1, true], [3, true], [7, false]] as const) {
      let left = -1;
      const { path } = run(ledge, { x: 3.5, y: 5, z: 2 }, 60, (i, b) => {
        if (left < 0 && aloft(b)) left = i;
        return go(1, 0, left >= 0 && i === left + late - 1 ? jump : 0);
      });
      assert.equal(Math.max(...path.map((p) => p.z)) > 2.5, ok, `${late} ticks after the edge`);
    }
    // Pressed three ticks before landing, and let go again.
    const { path } = run(world(), { x: 2, y: 5 }, 70, (i) => go(0, 0, i === 1 || i === 26 ? jump : 0));
    assert.ok(path.slice(31).some((p) => p.z > 1), 'the early press waited for the ground');
  });

  test('up like a shot and down more slowly, and slower still if you were sent', () => {
    const flight = (b: Partial<ReturnType<typeof makeBody>>) => {
      const o = Object.assign(makeBody(20, 20), { z: 0.01, ...b });
      let [up, down] = [0, 0];
      while (o.z > 0) {
        stepBody(o, go(0, 0), TICK_DT, flat);
        if (o.vz > 0) up++;
        else down++;
      }
      return down / up;
    };
    const flat = world();
    const [jumped, sent] = [flight({ vz: 20, hop: true }), flight({ vz: 20, stun: 5 })];
    assert.ok(jumped >= 1 && jumped < 1.2, `a jump: ${jumped.toFixed(2)}`);
    assert.ok(sent > jumped && sent < 1.45, `a hit: ${sent.toFixed(2)}`);
  });

  test('one press is one jump, and nobody jumps off nothing', () => {
    const { path } = run(world(), { x: 2, y: 5 }, 120, () => go(0, 0, jump));
    assert.equal(path.filter((p, i) => p.up && !path[i - 1]?.up).length, 1, 'holding it down does not bounce');
    const twice = run(world(), { x: 2, y: 5 }, 60, (i) => go(0, 0, i === 1 || i === 9 ? jump : 0));
    assert.ok(Math.max(...twice.path.map((p) => p.z)) < 2);
  });

  describe('the panic flap', () => {
    const on = { ...world(), flap: true };
    const top = (path: Array<{ z: number }>) => Math.max(...path.map((p) => p.z));
    const jumps = (at: number[], env: MoveEnv = on, hold = 1) => run(env, { x: 2, y: 5 }, 110, (i) => go(1, 0, at.some((t) => i >= t && i < t + hold) ? jump : 0));
    const plain = top(jumps([20]).path);

    test('is worth nearly half a jump, whenever it is pressed on the way up', () => {
      for (const t of [24, 28, 33]) {
        const more = (top(jumps([20, t]).path) - plain) / plain;
        assert.ok(more > 0.4 && more < 0.52, `${t}: ${more.toFixed(2)} of a jump`);
      }
    });
    test('happens once, and landing gives it back', () => {
      assert.ok(top(jumps([20, 33, 40, 47, 54]).path) < plain * 1.55, 'not three times');
      const { path } = jumps([20, 33, 75, 88]);
      assert.ok(top(path.slice(70)) > plain * 1.4, 'and again after a landing');
    });
    test('holding the button is one jump and a glide, and never a flap', () => {
      const { path, b } = run(on, { x: 2, y: 5 }, 40, (i) => go(1, 0, i >= 5 ? jump : 0));
      assert.ok(top(path) < plain + 0.01 && !b.spent);
    });
    test('can be turned off, and Classic does not have it', () => {
      assert.equal(top(jumps([20, 33], world()).path), plain);
    });
    test('saves a jump that fell short, and turns in the air', () => {
      // The far roof is six tiles away. One jump does not get there.
      const gap = { ...world(box(0, 0, 5, 40, 2.4), box(10.9, 0, 6, 40, 2.4)), flap: true };
      const over = (flap: boolean) => {
        let left = -1;
        return run(gap, { x: 1, y: 5, z: 2.4 }, 90, (i, b) => {
          if (left < 0 && b.x > 4.7) left = i;
          return go(1, 0, left >= 0 && (i === left || (flap && i === left + 20)) ? jump : 0);
        }).b;
      };
      assert.equal(over(false).z, 0);
      assert.equal(over(true).z, 2.4);
      const back = run(on, { x: 9, y: 5 }, 60, (i) => go(i < 14 ? 1 : -1, 0, i === 8 || i === 14 ? jump : 0)).path;
      const same = run(on, { x: 9, y: 5 }, 60, (i) => go(i < 14 ? 1 : -1, 0, i === 8 ? jump : 0)).path;
      assert.ok(back[30]!.x < same[30]!.x - 0.5);
    });
    test('waits for the stun to be over', () => {
      const sent = (at: number) => {
        const b = Object.assign(makeBody(5, 20), { z: 1, vx: 16, vz: 10, stun: 0.7 });
        for (let i = 0; i < 60 && b.z > 0; i++) stepBody(b, go(-1, 0, i === at ? jump : 0), TICK_DT, { ...on, size: { w: 60, d: 40 } });
        return b;
      };
      assert.ok(!sent(3).spent, 'not while it hurts');
      assert.ok(sent(26).spent, 'and then yes');
    });
    test('the two together are not flying', () => {
      const { path } = run(on, { x: 2, y: 5 }, 140, (i) => go(1, 0, i === 20 || i >= 33 ? jump : 0));
      assert.ok(path.filter((p) => p.up).length / TICK_HZ < 1.6);
    });
  });

  test('a jump never leaves over the railing, however hard it tries', () => {
    const { path } = run({ ...world(), size: { w: 10, d: 10 } }, { x: 8, y: 5 }, 90, (i) => go(1, 0, i % 25 < 20 ? jump : 0));
    assert.ok(path.every((p) => p.x <= 9.6 + 1e-9));
  });

  test('Classic has never heard of it', () => {
    const b = makeBody(4, 7);
    for (let i = 0; i < 20; i++) stepBody(b, go(0, 0, jump), TICK_DT);
    assert.equal(b.z, 0);
  });

  test('what is sent is enough to carry on from', () => {
    const env = { ...world(box(0, 0, 5, 40, 2)), flap: true };
    const a = makeBody(4, 5);
    a.z = a.floor = 2;
    for (let i = 0; i < 90; i++) {
      stepBody(a, go(1, Math.sin(i / 5), i % 17 < 9 ? jump : 0), TICK_DT, env);
      const b = { ...makeBody(a.x, a.y, a.a), vx: a.vx, vy: a.vy, z: a.z, vz: a.vz, cool: a.cool, dash: a.dash, stun: a.stun };
      unpackAir(b, packAir(a));
      b.floor = footing(env.solids, b.x, b.y, b.z).z;
      const c = { ...a };
      for (const o of [b, c]) for (let k = 0; k < 12; k++) stepBody(o, go(1, 0, k > 4 ? jump : 0), TICK_DT, env);
      assert.ok(Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < 1e-6, `tick ${i}`);
    }
  });
});

describe('floors', () => {
  test('up a ramp, along the top, and down the other side without leaving the ground', () => {
    const env = world(box(5, 0, 4, 4, 0, 0, { x: 0.5, y: 0 }), box(9, 0, 4, 4, 2), box(13, 0, 4, 4, 2, 0, { x: -0.5, y: 0 }));
    const { path } = run(env, { x: 3, y: 2 }, 100, () => go(1, 0));
    assert.ok(path.every((p) => !p.up), 'feet stayed down');
    assert.ok(Math.max(...path.map((p) => p.z)) === 2);
    assert.equal(path.at(-1)!.z, 0);
    assert.ok(path.at(-1)!.x > 17);
  });

  test('a wall is a wall until you are over it', () => {
    const env = world(box(5, 0, 4, 10, 1.2));
    assert.ok(run(env, { x: 3, y: 5 }, 40, () => go(1, 0)).b.x < 4.61, 'walked into');
    const { path } = run(env, { x: 3, y: 5 }, 40, (i) => go(1, 0, i === 5 ? jump : 0));
    assert.ok(path.some((p) => p.x > 5 && p.z === 1.2 && !p.up), 'jumped onto');
    assert.ok(run(world(box(5, 0, 4, 10, 2.4)), { x: 3, y: 5 }, 60, (i) => go(1, 0, i === 5 ? jump : 0)).b.z === 0, 'too high to jump onto');
  });

  test('somebody walks under a bridge while somebody else stands on it', () => {
    const env = world(box(5, 0, 2, 10, 0.25, 2.15));
    const { b, path } = run(env, { x: 3, y: 5 }, 60, () => go(1, 0));
    assert.ok(b.x > 8 && path.every((p) => p.z === 0), 'under');
    const top = run(env, { x: 6, y: 2, z: 2.4 }, 40, () => go(0, 1)).b;
    assert.ok(top.z === 2.4 && top.y > 6, 'over');
  });

  test('a head meets a ceiling, and nobody goes through a floor from either side', () => {
    const env = world(box(0, 0, 10, 10, 0.25, 1.9));
    const { path } = run(env, { x: 5, y: 5 }, 40, (i) => go(0, 0, i === 2 ? jump : 0));
    assert.ok(Math.max(...path.map((p) => p.z)) <= 1.9 - OWL_HEIGHT + 0.01, 'stopped by it');
    // The fastest anything is allowed to fall, onto the thinnest floor there is.
    for (const vz of [-5, -12, -21, -30]) for (let z = 2.2; z < 4; z += 0.13) {
      const b = makeBody(5, 5);
      Object.assign(b, { z, vz, stun: 1 });
      for (let i = 0; i < 80; i++) stepBody(b, go(0, 0), TICK_DT, env);
      assert.ok(Math.abs(b.z - 2.15) < 1e-9, `from ${z.toFixed(2)} at ${vz}: ${b.z}`);
    }
  });

  test('walking off a roof is a fall, and landing on the edge of something counts', () => {
    const env = world(box(0, 0, 5, 40, 2.4), box(6, 0, 3, 40, 1));
    const { path } = run(env, { x: 3.5, y: 5, z: 2.4 }, 40, () => go(1, 0));
    assert.ok(path.some((p) => p.up) && path.some((p) => !p.up && p.z === 1), 'down one storey and not two');
    const edge = run(world(box(5, 0, 4, 10, 1)), { x: 4.85, y: 5, z: 1.3 }, 30, () => go(0, 0));
    assert.equal(edge.b.z, 1, 'toes');
  });

  test('nobody ends up inside anything, whatever they press', () => {
    const { layout } = MAPS.yard;
    const s = new Street({ map: 'yard', slots: [0] });
    const solids = s.w.solids.filter((q) => !(q.kind === 'rect' && q.vel) && !q.pit);
    for (let k = 0; k < 40; k++) {
      const [x, y, z = 0] = MAPS.yard.spawns[k % MAPS.yard.spawns.length]!;
      const b = makeBody(x, y);
      b.z = b.floor = z;
      let a = k;
      for (let i = 0; i < 400; i++) {
        if (i % 23 === 0) a += 1 + ((k * 7 + i) % 11) / 3;
        stepBody(b, go(Math.cos(a), Math.sin(a), i % 31 < 14 ? jump : 0, i % 40 === 0), TICK_DT, { solids: [...solids, ...movers(layout, i)], gravity: 22, open: true, flap: true, size: MAPS.yard });
        for (const q of solids) {
          if (q.kind === 'circle') continue;
          const inside = b.x > q.x + 0.02 && b.x < q.x + q.w - 0.02 && b.y > q.y + 0.02 && b.y < q.y + q.d - 0.02;
          assert.ok(!inside || b.z >= topOf(q, b.x, b.y) - 0.3 || b.z + OWL_HEIGHT <= (q.z ?? 0) + 0.15, `inside something at ${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)} (run ${k}, tick ${i})`);
        }
        assert.ok(b.z >= -1e-9 && b.x > 0 && b.y > 0 && b.x < MAPS.yard.w && b.y < MAPS.yard.d);
      }
    }
  });

  test('nor on any other map, and nobody gets out or gets stuck', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const still = planned(map.layout);
      const rng = makeRng(4);
      for (let k = 0; k < 8; k++) {
        const [x, y, z = 0] = map.spawns[k % map.spawns.length]!;
        const b = makeBody(x, y);
        b.z = b.floor = z;
        let [a, best] = [rng() * 7, 0];
        for (let i = 0; i < 450 && b.z > -1.5; i++) {
          if (i % 20 === 0) a += (rng() - 0.5) * 3;
          const solids = map.tall ? [...still, ...movers(map.layout, i)] : still;
          stepBody(b, go(Math.cos(a), Math.sin(a), rng() < 0.45 ? jump : 0, rng() < 0.02), TICK_DT, { solids, gravity: 22, open: true, flap: true, size: map, tick: i });
          best = Math.max(best, Math.hypot(b.x - x, b.y - y));
          // A train may carry you off the end of the line. That is what the end of the line is for.
          assert.ok(b.x > -0.01 && b.y > -0.01 && b.x < map.w + 1.2 && b.y < map.d + 1.2, `${id}: out at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
        }
        assert.ok(best > 2, `${id}: stayed at ${x}, ${y}`);
      }
    }
  });

  test('the arithmetic of it', () => {
    const slabs = [box(0, 0, 10, 10, 0.25, 2)];
    assert.equal(footing(slabs, 5, 5, Infinity).z, 2.25);
    assert.equal(footing(slabs, 5, 5, 0).z, 0);
    assert.equal(ceiling(slabs, 5, 5, 0), 2);
    assert.equal(ceiling(slabs, 15, 5, 0), Infinity);
    assert.ok(standable(slabs, 5, 5, 2.25, 0.4, { w: 40, d: 40 }) && !standable(slabs, 9.8, 5, 2.25, 0.4, { w: 40, d: 40 }), 'not half off the edge');
    assert.ok(floorBetween(slabs, 5, 5, 0.5, 5.5, 5, 2.8) && !floorBetween(slabs, 11, 5, 0.5, 11.5, 5, 2.8));
  });
});

describe('floors that move', () => {
  const lift = MAPS.yard.layout.find((p) => p.kind === 'lift' && p.path?.z)!;
  const beam = MAPS.yard.layout.find((p) => p.look === 'beam')!;

  test('where one is depends on the clock and nothing else, and it never jumps', () => {
    for (const p of [lift, beam]) for (let t = 1; t < 900; t++) {
      const [a, b] = [along(p.path!, t - 1), along(p.path!, t)];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.14, `tick ${t}`);
      assert.ok(Math.abs(b.vz * TICK_DT - (b.z - a.z)) < 1e-9);
    }
  });

  test('a lift takes you up and brings you down, and a girder takes you along', () => {
    const s = new Street({ map: 'yard', slots: [0, 1] });
    s.put(0, lift.x, lift.y, 100, 0.25);
    s.put(1, beam.x, beam.y, 100, beam.z! + beam.size!.h);
    const seen = { top: 0, left: 99, off: 0 };
    s.run(11, () => {
      const [a, b] = [s.owl(0).body, s.owl(1).body];
      seen.top = Math.max(seen.top, a.z);
      seen.left = Math.min(seen.left, b.x);
      if (aloft(a) || aloft(b)) seen.off++;
      return {};
    });
    assert.ok(Math.abs(seen.top - 2.4) < 0.01, `up to ${seen.top}`);
    assert.ok(seen.left < beam.x - 7, `along to ${seen.left}`);
    assert.equal(seen.off, 0, 'and their feet never left it');
  });

  test('jumping off something that is moving takes some of it with you', () => {
    const s = new Street({ map: 'yard', slots: [0] });
    s.put(0, beam.x, beam.y, 100, beam.z! + beam.size!.h);
    s.run(3.2);
    const from = s.owl(0).body.x;
    s.run(0.4, (i) => ({ 0: { buttons: i < 3 ? jump : 0 } }));
    assert.ok(s.owl(0).body.x < from - 0.2);
  });
});

describe('fighting on more than one floor', () => {
  const yard = (n = 2) => new Street({ map: 'yard', slots: Array.from({ length: n }, (_, i) => i) });
  const bridge = { x: 10.2, y: 5, z: 2.4 };

  test('a swing, a song and an explosion all stop at the floor', () => {
    for (const w of ['wing', 'bat', 'mic'] as const) {
      const s = yard();
      s.put(0, bridge.x, bridge.y + 0.6, 100, bridge.z);
      s.put(1, bridge.x, bridge.y - 0.2);
      if (w !== 'wing') s.give(0, w);
      s.click(0, UP);
      assert.equal(s.of('hit').filter((h) => h.p === 1).length, 0, `${w} went through the floor`);
      s.put(0, bridge.x, bridge.y + 0.6, 100, bridge.z);
      s.put(1, bridge.x, bridge.y - 0.2, 100, bridge.z);
      s.owl(0).cool = 0;
      if (w !== 'wing') s.give(0, w);
      s.click(0, UP);
      assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0), `${w} works on the same floor`);
    }
    const s = yard();
    s.put(0, bridge.x, bridge.y, 100, bridge.z);
    s.put(1, bridge.x + 0.8, bridge.y);
    s.w.addBlast(bridge.x, bridge.y, 2.7, 60, -1, 'duck');
    s.run(0.3);
    assert.deepEqual([...new Set(s.of('hit').map((h) => h.p))], [1], 'only whoever was down there with it');
  });

  test('nor does it knock over the furniture upstairs', () => {
    const s = yard();
    s.put(0, 10.2, 5.8);
    s.w.spawn('trash', 10.2, 6.2, 2.4, -1);
    s.give(0, 'bat');
    s.run(1.2, (i) => ({ 0: { aim: -UP, buttons: i < 4 ? attack : 0 } }));
    assert.equal(s.of('swing').length, 1);
    assert.equal(s.of('clank').length, 0);
  });

  test('two owls can stand in the same place on different floors', () => {
    const s = yard();
    s.put(0, bridge.x, bridge.y, 100, bridge.z);
    s.put(1, bridge.x, bridge.y);
    s.run(1);
    for (const n of [0, 1]) assert.ok(Math.hypot(s.owl(n).body.x - bridge.x, s.owl(n).body.y - bridge.y) < 0.01);
  });

  test('a belly flop is worth what it fell, and only so much', () => {
    const hurt = (z: number) => {
      const s = yard();
      s.put(0, 6, 11.7);
      s.put(1, 6.3, 11.7);
      Object.assign(s.owl(0).body, { z, vz: 0 });
      s.run(1.2, (i) => ({ 0: { aim: 0, buttons: i === 1 ? attack : 0 } }));
      return s.of('hit').find((h) => h.p === 1 && h.by === 0 && h.m === 'crush')?.d ?? 0;
    };
    const [kerb, roof, high, higher] = [hurt(1.3), hurt(3), hurt(5), hurt(9)];
    assert.ok(kerb > 0 && kerb < 14, `${kerb} from a jump`);
    assert.ok(roof > kerb * 1.8, `${roof} from a roof`);
    assert.ok(Math.abs(high - roof) < 8 && Math.abs(higher - high) < 8 && higher <= 46, `${high}, then ${higher}`);
  });

  test('and cannot be done over and over', () => {
    const s = yard();
    s.put(0, 6, 11.7);
    s.put(1, 6.8, 11.7);
    s.run(6, (i) => ({ 0: { aim: 0, buttons: (i % 14 < 7 ? jump : 0) | (i % 14 > 9 ? attack : 0) } }));
    assert.ok(s.owl(0).stats.flops <= 4, `${s.owl(0).stats.flops} in six seconds`);
  });

  test('something thrown off a roof lands on the people below, and something thrown up arrives', () => {
    const s = yard();
    s.put(0, 11.2, 2.6, 100, 2.4);
    s.put(1, 11.2, 5.6);
    const can = s.w.spawn('trash', 11.2, 2.4, 2.4, -1)!;
    s.run(0.3, (i) => ({ 0: { aim: Math.PI / 2, buttons: i === 2 ? interact : 0 } }));
    assert.equal(s.owl(0).carry, can.id);
    s.click(0, Math.PI / 2, 'attack', 1.2);
    assert.ok(s.of('hit').some((h) => h.p === 1 && h.by === 0), 'down');

    const t = yard();
    t.put(0, 11.2, 6.2);
    t.put(1, 11.2, 2.5, 100, 2.4);
    t.give(0, 'pan');
    t.click(0, UP, 'alt', 1);
    assert.ok(t.of('hit').some((h) => h.p === 1 && h.by === 0), 'up');
  });

  test('take the legs away and the scaffolding comes down with everybody on it', () => {
    const s = yard(3);
    s.put(0, 10.2, 8.7, 100, 2.4);
    s.put(1, 9.6, 8.7);
    s.put(2, 7.4, 7.2);
    const loot = s.m as unknown as { loot: Array<{ x: number; y: number; z: number; v: number; wait: number; id: number; from: number; by: number }> };
    loot.loot = [{ id: 1, x: 11.2, y: 9.2, z: 2.4, v: 1, wait: 99, from: -1, by: -1 }];
    const legs = [...s.w.things.values()].filter((t) => t.kind === 'post');
    const cause = s.w.note('swing', 'bat', 2, -1);
    s.w.punish(legs[0]!, 99, cause);
    s.run(0.2);
    assert.equal(s.owl(0).body.z, 2.4, 'three legs will do');
    s.w.punish(legs[1]!, 99, cause);
    s.run(1.6);
    assert.ok(s.find('scaffold').broken);
    assert.equal(s.owl(0).body.z, 0, 'down she comes');
    assert.equal(loot.loot[0]!.z, 0, 'and the money');
    const crushed = s.of('hit').filter((h) => h.p === 1);
    assert.ok(crushed.length > 0 && crushed.every((h) => h.by === 2), 'the planks land on somebody, and it is known whose fault that is');
    assert.ok(s.of('break').length >= 3);
  });

  test('a deck that is gone is gone for the bots as well', () => {
    const s = yard();
    const there = [10.2, 8.7, 2.4] as const;
    assert.ok(s.w.ways!.far([6, 7, 0], there) < Infinity);
    for (const t of [...s.w.things.values()].filter((q) => q.kind === 'post')) s.w.punish(t, 99, -1);
    s.run(0.2);
    assert.ok(!s.w.ways!.spots.some((p) => Math.hypot(p[0] - there[0], p[1] - there[1], p[2] - there[2]) < 1));
  });

  test('everybody arrives, and everything lands, on something', () => {
    const s = new Street({ map: 'yard', slots: [0, 1, 2, 3, 4, 5, 6, 7] });
    for (let i = 0; i < 60; i++) {
      const spot = s.w.freeSpot(0.6, 2.5);
      if (spot) assert.ok(standable(s.w.solids, ...spot, 0.5, s.w.map), JSON.stringify(spot));
    }
    s.w.supply.order('eyes', 11, 1.2);
    s.run(4);
    const crate = [...s.w.things.values()].find((t) => (t.kind === 'crate' || t.kind === 'eyes') && t.x < 18);
    assert.ok(crate && crate.z >= 2.4, 'a delivery to the roof');
    for (const f of s.w.fighters.values()) {
      s.w.hurt(f, { amount: 999, kind: 'wall', cause: -1, dx: 1, dy: 0, knock: 0, lift: 0, stun: 0, key: 'test' });
    }
    s.run(RESPAWN + 1.5);
    for (const f of s.w.fighters.values()) assert.ok(f.dead <= 0 && height(f.body) < 0.01, `${f.slot} is standing on something`);
  });
});

describe('being hit', () => {
  /** An empty car park, so nothing gets in the way. */
  const hit = (w: 'bat' | 'pan', hp: number, flap = false) => {
    const s = new Street({ chaos: { knockback: 1.15 } });
    s.w.things.clear();
    s.w.rebuildSolids();
    Object.assign(s.w as unknown as { env: MoveEnv }, {});
    (s.w as unknown as { env: MoveEnv }).env.size = { w: 60, d: 60 };
    Object.assign(s.w, { map: { ...s.w.map, w: 60, d: 60, layout: [] } });
    s.put(0, 10, 30);
    s.put(1, 11.1, 30, hp);
    s.give(0, w);
    let peak = 0;
    let far = 0;
    let down = false;
    s.run(4, (i) => {
      const b = s.owl(1).body;
      const back = flap && b.z > 0.6 && b.stun <= 0 && !b.spent;
      peak = Math.max(peak, b.z);
      if (peak > 1 && b.z <= 0) down = true;
      if (!down) far = b.x - 11.1;
      return { 0: { aim: 0, buttons: i < 2 ? attack : 0 }, 1: { x: flap && b.z > 0.6 ? -1 : 0, buttons: back ? jump : 0 } };
    });
    return { peak, far };
  };

  test('a bat is a home run and a frying pan is a lift', () => {
    const [bat, pan] = [hit('bat', 100), hit('pan', 100)];
    assert.ok(bat.far > 11 && bat.peak > 2.5, `bat: ${bat.far.toFixed(1)} along, ${bat.peak.toFixed(1)} up`);
    assert.ok(pan.peak > 4.5 && pan.far < 5.5, `pan: ${pan.far.toFixed(1)} along, ${pan.peak.toFixed(1)} up`);
  });

  test('to the inch where it was before anybody could flap, and a flap does not undo it', () => {
    // The owner likes the bat as it is. These are its numbers from before jumping changed.
    const [bat, pan] = [hit('bat', 100), hit('pan', 100)];
    assert.ok(Math.abs(bat.far - 15.1) < 0.15 && Math.abs(bat.peak - 3.6) < 0.1, `bat: ${bat.far.toFixed(2)}, ${bat.peak.toFixed(2)}`);
    assert.ok(Math.abs(pan.far - 3.9) < 0.15 && Math.abs(pan.peak - 5.9) < 0.1, `pan: ${pan.far.toFixed(2)}, ${pan.peak.toFixed(2)}`);
    const saved = hit('bat', 100, true);
    assert.ok(saved.far > bat.far * 0.8 && saved.far < bat.far, `${saved.far.toFixed(1)} of ${bat.far.toFixed(1)}, flapping the other way`);
  });

  test('the more hurt you are, the farther you go', () => {
    for (const w of ['bat', 'pan'] as const) {
      const [fresh, done] = [hit(w, 100), hit(w, 35)];
      assert.ok(done.peak > fresh.peak * 1.25, w);
      assert.ok(done.far > fresh.far * 1.2, w);
    }
  });
});
