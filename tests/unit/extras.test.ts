import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { Float32BufferAttribute, type Mesh, PlaneGeometry, Scene, type Object3D, Texture } from 'three';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import type { ThingView } from '../../src/client/net/things.ts';
import { Extras } from '../../src/client/render3d/extras.ts';
import type { Fx } from '../../src/client/render3d/fx.ts';
import type { Library } from '../../src/client/render3d/library.ts';
import { ROUGHLY } from '../../src/client/render3d/terrain.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { THING_KINDS, type ThingKind, thingSpec } from '../../src/shared/sim/chaos/things.ts';
import { weaponCode, WEAPON_IDS } from '../../src/shared/sim/chaos/weapons.ts';
import { ZONE_KINDS } from '../../src/shared/sim/round.ts';
import { library } from '../helpers/models.ts';

const owl = (slot: number, more: Partial<OwlView> = {}): OwlView => ({
  slot, x: 5, y: 5, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, carry: -1, ...more,
});
const thing = (id: number, kind: ThingKind, more: Partial<ThingView> = {}): ThingView => ({
  id, kind, x: 7, y: 6, z: 0, a: 0, fixed: false, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0, ...more,
});
const world = (more: Partial<WorldView> = {}): WorldView => ({ map: MAPS.corner, owls: [owl(0)], loot: [], taxi: null, things: [], zones: [], gravity: 1, ...more });

describe('what has been done to the street, in 3D', () => {
  let lib: Library;
  const fx = new Proxy({}, { get: () => () => {} }) as Fx;
  before(async () => {
    lib = await library();
  });
  const open = () => {
    const scene = new Scene();
    const shaft = new PlaneGeometry(1.3, 3.1, 2, 2);
    shaft.setAttribute('color', new Float32BufferAttribute(new Array(shaft.attributes.position!.count * 3).fill(1), 3));
    const e = new Extras(scene, lib, fx, shaft, new Texture());
    const step = (w: WorldView, seconds = 1 / 30, calm = false) => {
      for (let t = 0; t < seconds; t += 1 / 30) e.update(1 / 30, w, calm, () => 1.5);
      scene.updateMatrixWorld(true);
      scene.traverse((o: Object3D) => {
        for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), 'nothing is nowhere');
      });
    };
    /** Everything on show that is this model. */
    const seen = (name: string): Mesh[] => {
      const out: Mesh[] = [];
      scene.traverseVisible((o: Object3D) => {
        if ((o as Mesh).isMesh && (o as Mesh).geometry === lib.props.get(name)) out.push(o as Mesh);
      });
      return out;
    };
    return { scene, e, step, seen };
  };

  test('there is a model for every weapon and everything the neighbours own', () => {
    for (const id of WEAPON_IDS) if (id !== 'wing') assert.ok(lib.props.has(id), id);
    for (const k of ['crate', 'lid', 'hole', 'boot', 'pot', 'toaster', 'piano', 'eye']) assert.ok(lib.props.has(k), k);
    for (const k of THING_KINDS) if (!['sign', 'window', 'statue', 'bouncer', 'fountain', 'post', 'plank'].includes(k) && !thingSpec(k).slab && !(k in ROUGHLY)) assert.ok(lib.props.has(k), k);
  });
  test('a car on balloons has them on its roof, and a mailbox with eyes looks at you', () => {
    const { step, seen } = open();
    step(world({ things: [thing(3, 'car', { floating: true, z: 3 }), thing(9, 'mailbox', { alive: true, x: 9 })] }));
    const [b, ...more] = seen('balloons');
    assert.equal(more.length, 0);
    const at = b!.getWorldPosition(b!.position.clone());
    assert.ok(Math.abs(at.x - 7) < 0.01 && Math.abs(at.z - 6) < 0.01 && at.y > 3.9, `balloons at ${at.x},${at.y},${at.z}`);
    const eyes = seen('eye');
    assert.equal(eyes.length, 2);
    for (const e of eyes) {
      const p = e.getWorldPosition(e.position.clone());
      assert.ok(p.x - 9 + (p.z - 6) > 0.3, 'on the side that faces the camera');
      assert.ok(p.y > 0.4 && p.y < 1.2);
    }
    step(world({ things: [thing(3, 'car'), thing(9, 'mailbox', { x: 9 })] }));
    assert.equal(seen('balloons').length + seen('eye').length, 0, 'and all of it goes away again');
  });
  test('every manhole has a lid until it does not', () => {
    const { step, seen } = open();
    step(world());
    assert.deepEqual([seen('lid').length, seen('hole').length], [2, 0]);
    const [x, y] = MAPS.corner.holes[0]!;
    step(world({ zones: [[1, ZONE_KINDS.indexOf('hole'), x * 100, y * 100, 55, 0]] }));
    assert.deepEqual([seen('lid').length, seen('hole').length], [1, 1]);
    step(world({ map: MAPS.strip }));
    assert.equal(seen('lid').length, MAPS.strip.holes.length);
    step(world({ things: null, zones: [] }));
    assert.equal(seen('lid').length, 0, 'Classic is played on a road with no holes in it');
  });
  test('a delivery shows where, and what if it is a good one, and then stops', () => {
    const { e, step, seen } = open();
    e.signals.hear({ k: 'drop', w: weaponCode('mic'), x: 800, y: 700, ms: 1600 }, []);
    step(world(), 0.3);
    const [m] = seen('mic');
    const p = m!.getWorldPosition(m!.position.clone());
    assert.ok(Math.abs(p.x - 8) < 0.01 && Math.abs(p.z - 7) < 0.01 && p.y > 1);
    step(world(), 2.4);
    assert.equal(seen('mic').length, 0);
  });
  test('a rope goes from the one to the other, whoever moves', () => {
    const { step, seen } = open();
    const rope = (x: number) => [{ id: 1, by: 0, state: 2, left: 3, rest: 3, taut: 0.4, a: { x: 5, y: 5, z: 0.55, owl: 0 }, b: { x, y: 5, z: 0.55, owl: 1 } }];
    for (const x of [9, 7]) {
      step(world({ ropes: rope(x), owls: [owl(0), owl(1, { x })] }), 0.6);
      const cups = seen('plunger');
      assert.equal(cups.length, 2, 'one each');
      const tips = cups.map((c) => c.localToWorld(c.position.clone().set(0, 0.9, 0)).x).sort((p, q) => p - q);
      assert.ok(Math.abs(tips[0]! - 5) < 0.4 && Math.abs(tips[1]! - x) < 0.4, `the cups are at ${tips.map((t) => t.toFixed(2)).join(' and ')}`);
    }
    step(world({ owls: [owl(0), owl(1)] }));
    assert.equal(seen('plunger').length, 0);
  });
  test('a dance floor lights up, and a new round starts clean', () => {
    const { e, step, seen } = open();
    step(world({ zones: [[4, ZONE_KINDS.indexOf('party'), 900, 700, 300, 0]], owls: [owl(0, { floating: true })] }), 0.6);
    assert.equal(seen('disco').length, 1);
    assert.equal(seen('balloons').length, 1);
    e.clear();
    step(world(), 0.6);
    assert.equal(seen('disco').length + seen('balloons').length, 0);
  });
});
