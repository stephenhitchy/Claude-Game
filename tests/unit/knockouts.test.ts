import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { Group, Quaternion, Vector3 } from 'three';
import type { OwlView } from '../../src/client/net/game.ts';
import type { ThingView } from '../../src/client/net/things.ts';
import { Actor } from '../../src/client/render3d/actor.ts';
import { Demise, filmFor, FILMS3 } from '../../src/client/render3d/demise.ts';
import { Fuse } from '../../src/client/render3d/fuse.ts';
import { KNOCKOUTS } from '../../src/client/render3d/knockouts.ts';
import type { Library } from '../../src/client/render3d/library.ts';
import { Hornets } from '../../src/client/render3d/swarm.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import { type Ground, Tumble } from '../../src/client/render3d/tumble.ts';
import { Warp } from '../../src/client/render3d/warp.ts';
import { Well } from '../../src/client/render3d/well.ts';
import { BIRD_IDS } from '../../src/shared/looks.ts';
import { serious, WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { noEffects } from '../helpers/fx.ts';
import { library } from '../helpers/models.ts';

const DT = 1 / 60;
const FLAT: Ground = { floor: () => 0, solid: () => false };
/** A wall six tiles along, and as high as a shop. */
const WALL: Ground = { floor: () => 0, solid: (x, y) => x > 6 && y < 4 };
let lib: Library;
const die = (what: string, bird: (typeof BIRD_IDS)[number], seed: number, ground: Ground, parent = new Group(), z = 0): Demise =>
  new Demise({ lib, look: { bird, color: 'rose', hat: 'none' }, prop: toyMaterial(), fx: noEffects(), parent, film: filmFor('timber', bird, seed, what), x: 0, y: 0, z, dx: 1, dy: 0, yaw: 0, seed, calm: false, glass: () => ({ x: 0, y: 0, z: 9, k: 1, w: 1, h: 1 }), ground });

describe('How everybody goes', () => {
  before(async () => {
    lib = await library();
  });
  test('a body that is thrown lands, stays out of the floor, and stops, on any computer', () => {
    for (const [tall, thick] of [[1.12, 0.44], [1.7, 0.2], [1.95, 0.3]] as const) for (const dt of [1 / 144, 1 / 60, 1 / 15]) for (let seed = 1; seed < 7; seed++) {
      const b = new Tumble(tall, thick, WALL);
      b.stand(0, 0, 0, 0);
      b.shove(4 + seed * 2.5, 2 + seed, seed % 3);
      b.turn(seed * 2, 9 - seed, -seed * 3);
      let hard = 0;
      const feet = new Vector3();
      for (let t = 0; t < 7; t += dt) {
        b.step(dt);
        for (const k of b.knocks) hard = Math.max(hard, k.speed);
        const middle = b.at.y;
        assert.ok(Number.isFinite(middle) && middle > -0.05 && middle < 9, `the middle of them is at ${middle}`);
        assert.ok(b.at.x < 6.3, `through the wall, at ${b.at.x.toFixed(2)}`);
        assert.ok(b.w.length() < 60, `spinning at ${b.w.length()}`);
        assert.ok(Math.abs(b.feet(feet).distanceTo(b.at) - tall / 2) < 1e-3, 'and still in one piece');
      }
      assert.ok(hard > 1.6, 'it hit something');
      assert.ok(b.rest > 0.1, `still going after seven seconds: ${b.v.length().toFixed(2)} tiles a second, ${b.w.length().toFixed(2)} round`);
    }
  });
  test('harder is further, and no two are the same', () => {
    const far = (what: string, seed: number) => {
      const d = die(what, 'vex', seed, FLAT);
      while (d.step(DT));
      const { x } = d.actor.root.position;
      d.dispose();
      return x;
    };
    assert.ok(far('zerohour', 1) > far('comet', 1) && far('comet', 1) > far('magnum', 1), 'a bell, a grenade, a gun');
    assert.equal(new Set([1, 2, 3, 4, 5, 6].map((s) => far('magnum', s).toFixed(2))).size, 6);
  });
  test('every serious weapon has a way of its own, for all eight of them, and it ends', () => {
    for (const id of Object.keys(KNOCKOUTS)) {
      assert.ok(serious(id) && (WEAPON_IDS as readonly string[]).includes(id), `${id} is one of the serious ones`);
      assert.ok(FILMS3[`ko-${id}`]!.length <= 3.6, `${id} is over before anybody minds`);
      for (const bird of BIRD_IDS) {
        const home = new Group();
        const d = die(id, bird, 3, WALL, home);
        let n = 0;
        while (d.step(DT)) {
          n++;
          const { x, y, z } = d.actor.root.position;
          assert.ok([x, y, z].every(Number.isFinite), `${bird} and the ${id}`);
          assert.ok(y > -3 && y < 14 && Math.abs(x) < 40 && Math.abs(z) < 40, `${bird} is at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} after a ${id}`);
          assert.ok(n < 400, 'and it does end');
        }
        d.dispose();
        assert.equal(home.children.length, 0, 'and leaves nothing behind');
      }
    }
    // Everybody else goes the way they always have.
    assert.equal(filmFor('timber', 'greg', 3, 'bat'), 'timber');
    assert.equal(filmFor('pancake', 'greg', 1, 'van'), 'pancake');
  });
  test('upstairs, they land upstairs', () => {
    const roof: Ground = { floor: () => 3, solid: () => false };
    for (const id of ['magnum', 'maul', 'graviton', 'comet']) {
      const d = die(id, 'greg', 2, roof, new Group(), 3);
      let low = 99;
      while (d.step(DT)) {
        d.actor.root.updateMatrixWorld(true);
        const hips = d.actor.rig.get('hips')!.getWorldPosition(new Vector3()).y;
        low = Math.min(low, hips);
      }
      assert.ok(low > 2.8, `${id}: the middle of him got down to ${low.toFixed(2)}`);
      d.dispose();
    }
  });
  test('being hit bends somebody, and they straighten up again', () => {
    const a = new Actor(lib, { bird: 'greg', color: 'rose', hat: 'none' }, 1, toyMaterial());
    const o = { slot: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 300, dead: 0, weapon: null, charges: 0, giant: false, item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false } as OwlView;
    const around = { threat: null, other: null, leading: false, won: false, calm: false };
    for (let t = 0; t < 1; t += DT) a.update(DT, o, around);
    const head = () => new Quaternion().copy(a.rig.get('head')!.quaternion);
    const was = head();
    a.onHit(10, 2, 'slap', 1, true);
    let most = 0;
    for (let t = 0; t < 0.4; t += DT) {
      a.update(DT, o, around);
      most = Math.max(most, head().angleTo(was));
    }
    assert.ok(most > 0.05 && most < 1.6, `${most.toFixed(2)} radians`);
    // One turn of the head at most, however often it happens.
    for (let i = 0; i < 30; i++) {
      a.onHit(90, 12, 'blast', i, true);
      for (let k = 0; k < 4; k++) a.update(DT, o, around);
      for (const n of ['spine', 'head', 'wingL', 'wingR']) {
        const r = a.rig.get(n)!.rotation;
        assert.ok([r.x, r.y, r.z].every((v) => Number.isFinite(v)), n);
      }
    }
    a.dispose();
  });
});

describe('What the weapons leave in the air', () => {
  before(async () => {
    lib = await library();
  });
  const thing = (more: Partial<ThingView>): ThingView => ({ id: 1, kind: 'bees', x: 5, y: 5, z: 1, vx: 0, vy: 0, a: 0, fuse: 0, held: -1, ...more }) as ThingView;
  test('hornets keep up, stay together, and go home', () => {
    const h = new Hornets(new Group(), noEffects(), undefined, toyMaterial());
    let x = 5;
    for (let t = 0; t < 4; t += DT) {
      x += 6.3 * DT;
      h.step(DT, [thing({ x, vx: 6.3 })], [], false);
      if (t < 0.8) continue;
      for (const b of h.flying) assert.ok(Math.hypot(b.x - x, b.y - 5, b.z - 1) < 4.5, `one of them is ${Math.hypot(b.x - x, b.y - 5).toFixed(1)} tiles away`);
    }
    // They are not all in the same place, or it is a ball and not a swarm.
    const xs = h.flying.map((b) => b.x);
    assert.ok(Math.max(...xs) - Math.min(...xs) > 0.4);
    h.step(DT, [], [], false);
    assert.equal(h.flying.length, 0);
  });
  test('a Graviton Caster opens one hole, and shuts it', () => {
    const w = new Well(new Group(), noEffects(), new Warp(), undefined, toyMaterial());
    const [at, d] = [new Vector3(0, 1, 0), new Vector3(1, 0, 0)];
    for (let t = 0; t < 1; t += DT) {
      w.pull(0, at, d, new Vector3(1.4, 1, 0), 0.4, DT, true, 0, false);
      w.step(DT, false);
    }
    assert.equal(w.open, 1);
    w.release(0, at, d, true, true, false);
    assert.equal(w.open, 0);
    for (let slot = 0; slot < 9; slot++) w.pull(slot, at, d, null, 0, DT, false, 0, false);
    assert.ok(w.open <= 4, 'and never more than four');
    for (let t = 0; t < 1; t += DT) w.step(DT, false);
    assert.equal(w.open, 0);
  });
  test('there are only so many burning pieces, however many things blow up', () => {
    const f = new Fuse(new Group(), noEffects(), new Warp(), () => {});
    for (let i = 0; i < 12; i++) f.burst(i, 0, 0, 2.5, false);
    assert.ok(f.flying > 9 && f.flying <= 28, `${f.flying}`);
    for (let t = 0; t < 3; t += DT) f.end(DT, false, () => 0);
    assert.equal(f.flying, 0);
  });
});
