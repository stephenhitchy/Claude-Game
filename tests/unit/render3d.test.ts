import { SwagBag, swagSize } from '../../src/client/render3d/swag.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';
import { before, describe, test } from 'node:test';
import { Group, type Mesh, type Object3D, Scene } from 'three';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import type { ThingView } from '../../src/client/net/things.ts';
import { Actor } from '../../src/client/render3d/actor.ts';
import { chop } from '../../src/client/render3d/chop.ts';
import { Demise, FILMS3, filmFor } from '../../src/client/render3d/demise.ts';
import { type Library, skinOf } from '../../src/client/render3d/library.ts';
import { MERGE, Tally, warnings } from '../../src/client/render3d/overlay.ts';
import { PERSONAS } from '../../src/client/render3d/personas.ts';
import { Rig } from '../../src/client/render3d/rig.ts';
import { Spectacle } from '../../src/client/render3d/spectacle.ts';
import { ROUGHLY } from '../../src/client/render3d/terrain.ts';
import { toyMaterial } from '../../src/client/render3d/toy.ts';
import { ELEVATION } from '../../src/client/render3d/view.ts';
import { showView } from '../../src/client/shows.ts';
import { BIRD_IDS, HAT_IDS } from '../../src/shared/looks.ts';
import { DEATHS } from '../../src/shared/sim/chaos/deaths.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { SHOW_IDS } from '../../src/shared/sim/chaos/shows.ts';
import { THING_KINDS, thingSpec } from '../../src/shared/sim/chaos/things.ts';
import type { ShowRow } from '../../src/shared/sim/round.ts';
import { noEffects } from '../helpers/fx.ts';
import { library, overlap, silhouette } from '../helpers/models.ts';

/** Every bone the animation code relies on. ASSET_PIPELINE.md repeats this list for artists. */
const BONES = ['root', 'hips', 'spine', 'head', 'jaw', 'eyeL', 'eyeR', 'lidL', 'lidR', 'browL', 'browR', 'wingL', 'wingR', 'legL', 'legR', 'footL', 'footR'];
const owl = (more: Partial<OwlView> = {}): OwlView => ({
  slot: 0, x: 5, y: 5, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false,
  item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, ...more,
});
const around = { threat: null, other: null, leading: false, won: false, calm: false };
const sane = (root: Object3D, what: string) =>
  root.traverse((o) => {
    for (const v of [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()]) assert.ok(Number.isFinite(v as number), `${what}: ${o.name} went to ${v}`);
  });
let lib: Library;
const prop = toyMaterial();

describe('3D models', () => {
  before(async () => {
    lib = await library();
  });
  test('every character has the bones the animation needs, and stays inside its budget', () => {
    for (const bird of BIRD_IDS) {
      const root = lib.owl(bird);
      const rig = new Rig(root);
      for (const b of BONES) assert.ok(rig.has(b), `${bird} has no ${b}`);
      const skin = skinOf(root);
      const tris = skin.geometry.index!.count / 3;
      assert.ok(tris < 45_000, `${bird}: ${tris} triangles`);
      assert.ok(skin.skeleton.bones.length <= 64, `${bird}: ${skin.skeleton.bones.length} bones`);
      assert.ok(skin.geometry.attributes._surface && skin.geometry.attributes.color);
      for (const d of PERSONAS[bird].dangles) assert.ok(rig.has(d.bone), `${bird} dangles a missing ${d.bone}`);
      assert.ok(rig.has(PERSONAS[bird].hat.bone));
    }
    // What a player downloads, not what sits on the disk. The real build squeezes harder than this.
    const quick = { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } };
    const mb = ['city', 'props', ...BIRD_IDS].reduce((n, f) => n + brotliCompressSync(readFileSync(new URL(`../../public/models/${f}.glb`, import.meta.url)), quick).length, 0) / 1e6;
    // Six machines took it past 5.5. The next thing to go over should make something else smaller first.
    assert.ok(mb < 5.9, `${mb.toFixed(1)} MB of models to download`);
  });
  test('all five big events can be drawn on every map, from the warning to the last feather, and leave nothing behind', () => {
    const scene = new Scene();
    const fx = noEffects();
    const show = new Spectacle(scene, lib, fx);
    const lit = () => scene.children.filter((o) => o.visible && o.type !== 'PointLight').length;
    for (const map of Object.values(MAPS)) for (const [i, id] of SHOW_IDS.entries()) {
      const world = (row: ShowRow | null): WorldView => ({ map, owls: [], loot: [], taxi: null, things: [], zones: [], gravity: 1, show: showView(row, 0), floorAt: () => 1.5 });
      let seen = 0;
      for (const [stage, ms, on] of [[0, 3000, 0], [0, 300, 0], [1, 2000, 0], [1, 1400, 600], [1, 100, 1900], [2, 900, 0], [1, 60, 3000]] as const) {
        for (let f = 0; f < 4; f++) show.update(world([i, stage, ms, 900, 700, 40, 1, on]), 1 / 30, false);
        seen = Math.max(seen, lit());
      }
      // Pigeons and packages are things, and drawn with the rest of the things.
      if (id !== 'pigeons' && id !== 'parcel') assert.ok(seen > 0, `${id} on ${map.name} is invisible`);
      sane(scene, `${id} on ${map.name}`);
      for (let f = 0; f < 60; f++) show.update(world(null), 1 / 30, false);
      assert.equal(lit(), 0, `${id} on ${map.name} never left`);
    }
  });
  test('a town in pieces is the same town, and most of it can be skipped', async () => {
    const file = await lib.place('penthouse');
    let [whole, kept] = [0, 0];
    file.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || m.name.includes('slab')) return;
      const n = m.geometry.index!.count;
      const pieces = chop(m.geometry);
      assert.equal(pieces.reduce((k, g) => k + g.index!.count, 0), n, `${m.name} lost something`);
      for (const g of pieces) assert.equal(g.attributes.position, m.geometry.attributes.position, 'the same points');
      whole += n;
      // Standing by the lift, looking about eight tiles each way.
      for (const g of pieces) if (g.boundingSphere ? Math.hypot(g.boundingSphere.center.x - 4, g.boundingSphere.center.z - 16) < g.boundingSphere.radius + 8 : true) kept += g.index!.count;
    });
    assert.ok(kept < whole * 0.62, `${Math.round((kept / whole) * 100)}% of it is still drawn`);
  });
  test('no two characters share a silhouette, from the front, side, back or above', () => {
    const cut = BIRD_IDS.map((b) => [0, Math.PI / 2, Math.PI].map((yaw) => silhouette(skinOf(lib.owl(b)).geometry, yaw, ELEVATION)));
    for (let a = 0; a < cut.length; a++) for (let b = a + 1; b < cut.length; b++) for (const v of [0, 1, 2]) {
      const same = overlap(cut[a]![v]!, cut[b]![v]!);
      assert.ok(same < 0.72, `${BIRD_IDS[a]} and ${BIRD_IDS[b]} overlap ${(same * 100).toFixed(0)}% from view ${v}`);
    }
  });
  test('there is a model for everything the simulation can put in the street', () => {
    // Floors, poles and planks are built from the map, in slabs.ts. What only lives in one place comes with it (places.test.ts), and is a box until then.
    for (const k of THING_KINDS) assert.ok(thingSpec(k).slab || k === 'post' || k === 'plank' || k === 'window' || k === 'sign' || k === 'bouncer' || k === 'statue' || k in ROUGHLY || lib.props.has(k), k);
    const him = new Rig(lib.bouncer);
    for (const b of ['hips', 'spine', 'chest', 'head', 'wingL', 'wingL2', 'wingR', 'wingR2', 'legL', 'legR', 'shades']) assert.ok(him.has(b), `the bouncer's ${b}`);
    for (const k of ['window_x', 'sign0', 'sign1', 'sign2', 'token', 'chip', 'feather', 'puff', 'chunk', 'shard', 'crown']) assert.ok(lib.props.has(k), k);
    for (const h of HAT_IDS) assert.ok(h === 'none' || lib.props.has(`hat_${h}`), h);
  });
});

describe('3D animation', () => {
  before(async () => {
    lib = await library();
  });
  test('the swag bag: none for the poor, bigger with money, never bigger than its owner, and it settles', () => {
    assert.equal(swagSize(0), 0);
    let was = 0;
    for (let n = 3; n < 90; n++) {
      assert.ok(swagSize(n) >= was);
      was = swagSize(n);
    }
    assert.ok(was < 1.2);
    for (const bird of BIRD_IDS) {
      const bag = new SwagBag(lib.props.get('swag')!, toyMaterial(), PERSONAS[bird]);
      const still = { run: 0, step: 0, push: 0, side: 0, wild: false, t: 0, calm: false };
      const go = (score: number, secs: number, how: Partial<typeof still> = {}) => {
        for (let i = 0; i < secs * 60; i++) {
          bag.update(1 / 60, score, { ...still, t: i / 60, step: i * 0.3, ...how });
          const { x, y, z } = bag.hold.scale;
          assert.ok([x, y, z, bag.hold.rotation.x, bag.hold.rotation.z].every((v) => Number.isFinite(v) && Math.abs(v) < 2), bird);
        }
      };
      go(2, 1);
      assert.equal(bag.hold.visible, false, 'that fits in a pocket');
      go(30, 2, { run: 1, push: 60 });
      go(30, 0.5, { wild: true, side: -90 });
      go(30, 3);
      const full = bag.hold.scale.y;
      assert.ok(Math.abs(bag.hold.rotation.z) < 0.02, `${bird}'s is still swinging`);
      assert.ok(bag.hold.position.y - 0.84 * full > -0.12, `${bird}'s drags on the ground`);
      go(6, 2);
      assert.ok(bag.hold.scale.y < full * 0.75, 'robbed, and it shows');
    }
  });
  test('running, hitting, flying and dying never break a skeleton, at 30 or 144 frames a second', () => {
    for (const bird of BIRD_IDS) for (const fps of [30, 144]) {
      const a = new Actor(lib, { bird, color: 'rose', hat: 'cone' }, 1, prop);
      let x = 5;
      for (let i = 0; i < fps * 3; i++) {
        const t = i / fps;
        x += t < 1 ? 5 / fps : 0;
        if (i === fps) a.brain.onSwing('bat');
        if (i === Math.round(fps * 1.6)) a.onHit(45, 13, 'vehicle', 1);
        const z = t > 1.6 && t < 2.4 ? Math.sin(((t - 1.6) / 0.8) * Math.PI) * 2 : 0;
        a.update(1 / fps, owl({ x, z, vx: t < 1 ? 5 : 0, weapon: t < 1.6 ? 'bat' : null, stun: z > 0 }), around);
      }
      sane(a.root, `${bird} at ${fps}`);
      a.dispose();
    }
  });
  test('everybody jumps, glides and flops in their own way, and stands up straight afterwards', () => {
    const poses = new Map<string, number[]>();
    for (const bird of BIRD_IDS) {
      const a = new Actor(lib, { bird, color: 'rose', hat: 'none' }, 1, prop);
      const pose = (what: string) => {
        sane(a.root, `${bird} ${what}`);
        const out: number[] = [];
        a.root.traverse((o) => out.push(...o.quaternion.toArray(), ...o.scale.toArray()));
        poses.set(`${what} ${bird}`, out);
      };
      for (let i = 0; i < 20; i++) a.update(1 / 60, owl(), around);
      const up = { ground: 0, hopping: true };
      for (let i = 0; i < 16; i++) a.update(1 / 60, owl({ ...up, z: 0.4 + i * 0.06, vz: 7 - i * 0.4, vx: 4 }), around);
      pose('jumping');
      for (let i = 0; i < 40; i++) a.update(1 / 60, owl({ ...up, z: 3 - i * 0.03, vz: -2.3, vx: 4, gliding: true }), around);
      pose('gliding');
      assert.ok(Math.abs(a.body.rotation.x) < 1.2, `${bird} glides the right way up`);
      for (let i = 0; i < 12; i++) a.update(1 / 60, owl({ z: 2 - i * 0.15, ground: 0, vz: -9, flopping: true }), around);
      pose('flopping');
      for (let i = 0; i < 90; i++) a.update(1 / 60, owl(), around);
      sane(a.root, `${bird}, landed`);
      assert.ok(Math.abs(a.body.rotation.x) < 0.12, `${bird} gets up`);
      a.dispose();
    }
    for (const what of ['jumping', 'gliding']) for (const a of BIRD_IDS) for (const b of BIRD_IDS) if (a < b) {
      const [p, q] = [poses.get(`${what} ${a}`)!, poses.get(`${what} ${b}`)!];
      const apart = p.length === q.length ? p.reduce((n, v, i) => n + Math.abs(v - q[i]!), 0) : Infinity;
      assert.ok(apart > 0.5, `${a} and ${b} are ${what} alike: ${apart.toFixed(2)}`);
    }
  });
  test('an owl that stops turns its body back upright after a tumble', () => {
    const a = new Actor(lib, { bird: 'greg', color: 'rose', hat: 'none' }, 1, prop);
    for (let i = 0; i < 40; i++) a.update(1 / 60, owl({ z: 1.5, x: 5 + i * 0.1, stun: true }), around);
    assert.ok(Math.abs(a.body.rotation.x) > 0.3, 'it was tumbling');
    for (let i = 0; i < 90; i++) a.update(1 / 60, owl({ x: 9 }), around);
    assert.ok(Math.abs(a.body.rotation.x) < 0.1);
  });
  test('the skeleton can be handed to a ragdoll and taken back', () => {
    for (const bird of BIRD_IDS) {
      const rig = new Rig(lib.owl(bird));
      const bones = rig.release();
      assert.equal(bones.length, rig.names().length);
      const wing = bones.find((b) => b.name === 'wingL')!;
      assert.ok(wing.mass > 0 && wing.swing > 0 && wing.parent, `${bird} wing has a mass, a limit and something to hang from`);
      wing.bone.rotation.set(1.2, 0, 0.4);
      rig.turn('wingL', 0, 0, -1).settle(1 / 60);
      assert.equal(wing.bone.rotation.x, 1.2, 'the rig keeps its hands off');
      rig.reclaim();
      rig.settle(1 / 60, 10);
      assert.ok(wing.bone.rotation.x > 0.9 && wing.bone.rotation.x < 1.2, 'and blends back from wherever it was left');
      for (let i = 0; i < 120; i++) rig.settle(1 / 60, 10);
      assert.ok(Math.abs(wing.bone.rotation.x) < 0.01);
    }
  });
  test('every ending the server can choose has a performance for every character', () => {
    for (const d of DEATHS) for (const bird of BIRD_IDS) for (const seed of [1, 2, 3]) assert.ok(FILMS3[filmFor(d.id, bird, seed)], `${d.id} for ${bird}`);
    assert.ok(new Set(DEATHS.map((d) => filmFor(d.id, 'mochi', 3))).size >= 14, 'and they are not all the same one');
    // Each has something nobody else does.
    for (const [bird, own] of [['mochi', 'compress'], ['greg', 'onTime'], ['twoguys', 'split'], ['tony', 'rollaway'], ['vex', 'onPurpose'], ['kevin', 'delayed'], ['win98', 'shutdown'], ['pablo', 'resigned']] as const) assert.equal(filmFor('timber', bird, 1), own);
  });
  test('every performance plays to the end, in full and in reduced motion', () => {
    // Signs are painted on a canvas, which Node does not have.
    const pen = new Proxy({}, { get: () => () => {}, set: () => true });
    Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }) } });
    const fx = noEffects();
    for (const film of Object.keys(FILMS3)) for (const bird of BIRD_IDS) for (const calm of [false, true]) {
      const parent = new Group();
      const d = new Demise({ lib, look: { bird, color: 'rose', hat: 'none' }, prop, fx, parent, film, x: 5, y: 5, z: 0, dx: 0.6, dy: 0.8, yaw: 1, seed: 4, calm, glass: () => ({ x: 0, y: 0, z: 9, k: 2, w: 12, h: 9 }) });
      let n = 0;
      while (d.step(1 / 30)) {
        assert.ok(++n < 120, `${film} never ends`);
        if (n % 10 === 0) sane(d.actor.root, `${film} as ${bird}`);
      }
      assert.ok(n > 30, `${film} is over before anyone saw it`);
      d.dispose();
      assert.equal(parent.children.length, 0, `${film} left something behind`);
    }
    delete (globalThis as { document?: unknown }).document;
  });
  test('two eyes can outlive the rest of the owl, hang in the air, and then notice', () => {
    const fx = noEffects();
    const d = new Demise({ lib, look: { bird: 'mochi', color: 'rose', hat: 'none' }, prop, fx, parent: new Group(), film: 'blinkers', x: 5, y: 5, z: 0, dx: 1, dy: 0, yaw: 1, seed: 1, calm: false, glass: () => ({ x: 0, y: 0, z: 9, k: 2, w: 12, h: 9 }) });
    const [eye, lid] = ['eyeL', 'lidL'].map((n) => d.actor.root.getObjectByName(n)!);
    for (let i = 0; i < 30; i++) d.step(1 / 30);
    assert.ok(eye!.position.y > 0.5, 'still at eye level');
    assert.ok(lid!.rotation.x < -0.6, 'and open');
    for (let i = 0; i < 30; i++) d.step(1 / 30);
    assert.ok(eye!.position.y < 0.3, 'then not');
  });
  test('a character is one draw call, plus at most a hat and a weapon', () => {
    const a = new Actor(lib, { bird: 'twoguys', color: 'rose', hat: 'chef' }, 1, prop);
    a.update(1 / 60, owl({ weapon: 'pan' }), around);
    let n = 0;
    // The swing's trail is a fourth, and only while there is a swing.
    a.root.traverseVisible((o) => void (n += (o as Mesh).isMesh ? 1 : 0));
    assert.equal(n, 3);
  });
});

describe('3D overlay', () => {
  test('quick hits on one owl add up to a single number', () => {
    const t = new Tally();
    t.add(3, false, 10, 1, 1, 0);
    t.step(0.2);
    t.add(3, false, 15, 1, 1, 0);
    assert.deepEqual(t.totals.map((q) => q.amount), [25]);
    t.step(MERGE + 0.1);
    t.add(3, false, 5, 1, 1, 0);
    t.add(4, true, 7, 1, 1, 0);
    assert.deepEqual(t.totals.map((q) => q.amount), [25, 5, 7]);
    t.step(2);
    assert.equal(t.totals.length, 0);
  });
  test('a critical stays a critical, and the last number is the one that was struck out', () => {
    const t = new Tally();
    t.add(3, false, 40, 1, 1, 0, true);
    t.step(0.1);
    t.add(3, false, 12, 1, 1, 0);
    t.add(4, false, 9, 1, 1, 0);
    t.add(3, true, 5, 1, 1, 0);
    t.finish(3);
    assert.deepEqual(t.totals.map((q) => [q.slot, q.amount, !!q.big, !!q.out]), [[3, 52, true, true], [4, 9, false, false], [3, 5, false, false]]);
    // Nobody was there. That is not a crash.
    t.finish(7);
    t.step(1.2);
    assert.equal(t.totals.length, 1, 'and it is up for a little longer than the rest');
  });
  test('it warns about trouble you cannot see, and never about other players', () => {
    const thing = (more: Partial<ThingView>): ThingView => ({ id: 200, kind: 'duck', x: 0, y: 0, z: 0, a: 0, fixed: false, broken: false, dented: false, thrown: false, giant: false, fuse: 0, vx: 0, vy: 0, ...more });
    const world = (things: ThingView[], more: Partial<WorldView> = {}): WorldView => ({ owls: [owl({ slot: 5, x: 12, y: 6 })], loot: [], taxi: null, things, zones: [], gravity: 1, ...more });
    const me = { x: 6, y: 6 };
    const blind = { sees: () => false };
    const sighted = { sees: () => true };
    assert.equal(warnings(world([]), me, blind).length, 0, 'an owl off screen is not our business');
    assert.equal(warnings(world([thing({ x: 10, y: 6, fuse: 1 })]), me, blind)[0]?.icon, 'bomb');
    assert.equal(warnings(world([thing({ x: 10, y: 6, fuse: 1 })]), me, sighted).length, 0);
    assert.equal(warnings(world([thing({ kind: 'taxi', x: 0, y: 6.1, vx: 15 })]), me, blind)[0]?.icon, 'taxi');
    assert.equal(warnings(world([thing({ kind: 'taxi', x: 9, y: 6.1, vx: 15 })]), me, blind).length, 0, 'it has already gone past');
    assert.equal(warnings(world([], { taxi: [1, 0, 1, 0] }), me, blind)[0]?.icon, 'taxi');
    assert.equal(warnings(world([thing({ kind: 'taxi', x: 0, y: 6.1, vx: 15 })]), null, blind).length, 0, 'spectators are safe');
  });
});
