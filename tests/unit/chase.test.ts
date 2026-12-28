import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { face, gaze, PITCH, stickToWorld, turnBy } from '../../src/client/gaze.ts';
import { back, Chase, solidness } from '../../src/client/render3d/chase.ts';
import { Lens } from '../../src/client/render3d/view.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { movers, planned } from '../../src/shared/sim/chaos/things.ts';
import { footing, opaque } from '../../src/shared/sim/ground.ts';

const DT = 1 / 60;
const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} and ${b}`);
const me = (x: number, y: number, z = 0, more = {}) => ({ x, y, z, vx: 0, vy: 0, dead: 0, ground: z, ...more });
const open = () => false;
const flat = () => 0;
function settle(c: Chase, o: ReturnType<typeof me>, yaw: number, pitch = 0.26, solid: (x: number, y: number, z: number) => boolean = open, floor: (x: number, y: number, z: number) => number = flat) {
  let e = c.update(DT, o, yaw, pitch, 7.8, solid, floor, false);
  for (let i = 0; i < 120; i++) e = c.update(DT, o, yaw, pitch, 7.8, solid, floor, false);
  return e;
}
afterEach(() => Object.assign(gaze, { on: false, yaw: 0, pitch: 0.26 }));

describe('looking round', () => {
  test('up on the stick is away from you, and right is right, whichever way you face', () => {
    for (const yaw of [0, 1, 2.5, -2, Math.PI]) {
      const [fx, fy] = stickToWorld(0, -1, yaw);
      near(fx, Math.cos(yaw));
      near(fy, Math.sin(yaw));
      // From behind somebody looking along x, y is on the right. The lens has to agree.
      const [rx, ry] = stickToWorld(1, 0, yaw);
      const lens = Object.assign(new Lens(), { w: 800, h: 600, eye: { x: 0, y: 0, z: 1, yaw, pitch: 0, fov: 1, dist: 4 } });
      assert.ok(lens.project(fx * 5 + rx, fy * 5 + ry, 1).x > 400, `at ${yaw}`);
      near(lens.project(fx * 5, fy * 5, 1).x, 400, 1e-6);
    }
    near(Math.hypot(...stickToWorld(1, 1, 0.3)), 1);
    near(Math.hypot(...stickToWorld(0.3, 0, 0.3)), 0.3);
  });
  test('a mouse turns you, a thumb turns you further, and nobody goes over backwards', () => {
    face(0);
    turnBy(100, 0, 'mouse');
    const mouse = gaze.yaw;
    assert.ok(mouse > 0.2 && mouse < 0.3, `${mouse}`);
    face(0);
    turnBy(100, 0, 'thumb');
    assert.ok(gaze.yaw > mouse * 2);
    for (let i = 0; i < 99; i++) turnBy(0, 200, 'mouse');
    assert.equal(gaze.pitch, PITCH.most);
    for (let i = 0; i < 99; i++) turnBy(0, 200, 'mouse', 1, true);
    assert.equal(gaze.pitch, PITCH.least);
    face(0);
    turnBy(90_000, 0, 'mouse');
    assert.ok(Math.abs(gaze.yaw) < 0.7, 'one mad report is not a spin');
    turnBy(NaN, 1, 'mouse');
    assert.ok(Number.isFinite(gaze.yaw + gaze.pitch));
  });
});

describe('the camera behind you', () => {
  test('is behind you, above you, over your right shoulder, and you are in the picture', () => {
    for (const yaw of [0, 1.2, -2.2, 3]) {
      const e = settle(new Chase(), me(20, 20), yaw);
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      const behind = (e.x - 20) * c + (e.y - 20) * s;
      assert.ok(behind < -2.5 && e.z > 1.8, `${behind} back, ${e.z} up`);
      const lens = Object.assign(new Lens(), { w: 1280, h: 720, eye: e });
      const [feet, head] = [lens.project(20, 20, 0), lens.project(20, 20, 1.3)];
      for (const p of [feet, head]) assert.ok(p.x > 200 && p.x < 640 && p.y > 0 && p.y < 720, `at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`);
      const tall = (feet.y - head.y) / 720;
      assert.ok(tall > 0.2 && tall < 0.42, `${(tall * 100).toFixed(0)}% of the picture`);
    }
    assert.ok(back(5.8) < back(7.8) && back(7.8) < back(14));
  });
  test('with its back to a wall it looks over you, and you thin out, unless there is a ceiling', () => {
    const wall = (x: number) => x < 19.2;
    const e = settle(new Chase(), me(20, 20), 0, 0.26, wall);
    const lens = Object.assign(new Lens(), { w: 1280, h: 720, eye: e });
    assert.ok(e.x >= 19.2 && e.dist < 0.9 && e.z > 1.85, `${e.x}, ${e.dist} back, ${e.z} up`);
    assert.ok(lens.project(20, 20, 1.3).y > 360, 'the head is below the middle of the picture');
    assert.ok(solidness(e.dist) < 0.5);
    assert.equal(solidness(4.6), 1);
    const tunnel = (x: number, _y: number, z: number) => x < 19.2 || z > 1.9;
    const low = settle(new Chase(), me(20, 20), 0, 0.26, tunnel);
    assert.ok(low.z < 1.9, `${low.z} under a roof at 1.9`);
  });
  test('never goes through a wall or the floor, and comes in close instead', () => {
    // A wall a tile and a half behind them.
    const wall = (x: number) => x < 18.5;
    const e = settle(new Chase(), me(20, 20), 0, 0.26, wall);
    assert.ok(e.x >= 18.45 && e.dist < 2, `${e.x}`);
    // Looking up from the ground: the camera would be under it.
    const up = settle(new Chase(), me(20, 20), 0, PITCH.least);
    assert.ok(up.z > 0.2, `${up.z}`);
    // In at once.
    const c = new Chase();
    settle(c, me(20, 20), 0);
    assert.ok(c.update(DT, me(20, 20), 0, 0.26, 7.8, wall, flat, false).x >= 18.4);
  });
  test('thrown past a wall it comes in over a few frames and not in one, and it does get there', () => {
    const wall = (x: number) => x < 18.5;
    const c = new Chase();
    const thrown = me(20, 20, 2, { ground: 0 });
    settle(c, thrown, 0);
    const xs: number[] = [];
    for (let i = 0; i < 14; i++) xs.push(c.update(DT, thrown, 0, 0.26, 7.8, wall, flat, false).x);
    assert.ok(xs[0]! < 17.8, `not all of it at once: ${xs[0]}`);
    xs.reduce((a, b) => (assert.ok(b >= a - 0.02 && b - a < 1.5, `${a} to ${b} in one frame`), b));
    assert.ok(xs[8]! >= 18.4, `there by the ninth: ${xs[8]}`);
  });
  test('coming back at the other end of the street is a cut, and a step is not', () => {
    const c = new Chase();
    settle(c, me(5, 5), 0);
    const e = c.update(DT, me(30, 20), 0, 0.26, 7.8, open, flat, false);
    assert.ok(Math.hypot(e.x - 30, e.y - 20) < 6);
    const s = c.update(DT, me(31, 20), 0, 0.26, 7.8, open, flat, false);
    assert.ok(Math.abs(s.x - e.x) < 0.7);
  });
  test('somewhere to be, looking any way, from every place anybody arrives on every map', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const solids = [...planned(map.layout), ...movers(map.layout, 0)];
      const solid = (x: number, y: number, z: number) => x < 0.12 || y < 0.12 || opaque(solids, x, y, z);
      for (const [x, y, z = 0] of map.spawns) for (let i = 0; i < 8; i++) {
        const e = new Chase().update(DT, me(x, y, z), (i * Math.PI) / 4, 0.26, 7.8, solid, (a, b, c) => footing(solids, a, b, c).z, false);
        assert.ok(e.dist < 6, `${id}`);
        assert.ok(!solid(e.x, e.y, e.z), `${id}: in a wall at ${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)}, from ${x}, ${y}, ${z}`);
      }
    }
  });
  test('a place on the ground is the same place on the screen and back again', () => {
    const lens = Object.assign(new Lens(), { w: 1280, h: 720, eye: settle(new Chase(), me(10, 10), 0.7) });
    for (const [x, y, z] of [[14, 12, 0], [13, 15, 0], [16, 14, 1]] as const) {
      const p = lens.project(x, y, z);
      const q = lens.unproject(p.x, p.y, z);
      near(q.x, x, 1e-6);
      near(q.y, y, 1e-6);
    }
    // Behind you is not on the screen, and is on the right side of it.
    assert.ok(!lens.sees(2, 2, 0));
    assert.ok(lens.shrink(20, 18, 0) < 0.6);
    const above = Object.assign(new Lens(), { w: 1280, h: 720 });
    assert.equal(above.shrink(3, 3), 1);
  });
});

describe('a browser with no mouse to hold on to', () => {
  // Safari on an iPhone has neither the lock nor the way out of it, and undefined is not null.
  test('is never holding one, and letting go of it is not an error', async () => {
    const g = globalThis as { document?: unknown; matchMedia?: unknown };
    const was = { document: g.document, matchMedia: g.matchMedia };
    Object.assign(g, { document: { body: {} }, matchMedia: () => ({ matches: true }) });
    try {
      const { holding, letMouseGo } = await import('../../src/client/input.ts');
      assert.equal(holding(), false);
      letMouseGo();
    } finally {
      Object.assign(g, was);
    }
  });
});
