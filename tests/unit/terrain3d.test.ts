import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import { Landings } from '../../src/client/render3d/landing.ts';
import type { Fx } from '../../src/client/render3d/fx.ts';
import { Fittings } from '../../src/client/render3d/fittings.ts';
import { Rigs } from '../../src/client/render3d/rigs.ts';
import { pressAt } from '../../src/shared/sim/chaos/scrap.ts';
import { awayGeometry, partGeometry, ROUGHLY, slabGeometry, standIn } from '../../src/client/render3d/terrain.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { blocks, footprint, thingSpec, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { footing, topOf } from '../../src/shared/sim/ground.ts';

const solids = MAPS.yard.layout.filter((p) => p.fixed && blocks(p, false)).map((p) => footprint(p));
const floorAt = (x: number, y: number, z: number) => footing(solids, x, y, z).z;
const owl = (o: Partial<OwlView>): OwlView => ({ slot: 0, x: 8, y: 5, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false, item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, vz: 0, ground: 0, ...o });
const world = (...owls: OwlView[]): WorldView => ({ map: MAPS.yard, owls, loot: [], taxi: null, things: [], zones: [], gravity: 1, floorAt });

describe('terrain, in 3D', () => {
  test('look straight down on any floor and it is exactly where your feet would be', () => {
    const ray = new Raycaster();
    for (const p of Object.values(MAPS).flatMap((m) => m.layout)) {
      // There is nothing to stand on in a hole, which is what makes it one.
      if (!p.size || p.look === 'beam' || p.pit) continue;
      const mesh = new Mesh(slabGeometry(p), new MeshBasicMaterial());
      mesh.updateMatrixWorld();
      const s = footprint({ ...p, x: 0, y: 0, z: 0 });
      for (const [i, j] of [[-0.42, -0.38], [0.31, 0.22], [0.07, 0.4], [0.44, -0.12]] as const) {
        const round = p.round ? 0.7 : 1;
        const x: number = p.size.w * i * round;
        const z: number = p.size.d * j * round;
        ray.set(new Vector3(x, 20, z), new Vector3(0, -1, 0));
        const hit = ray.intersectObject(mesh)[0];
        assert.ok(hit, `there is a hole in the ${p.look ?? p.kind}`);
        assert.ok(hit.face!.normal.y > 0.5, 'and it faces up');
        // A stair is drawn as a stair and walked on as a slope.
        assert.ok(Math.abs(hit.point.y - topOf(s, x, z)) < (p.look === 'stairs' ? 0.24 : 0.06), `${p.look ?? p.kind}: drawn at ${hit.point.y.toFixed(2)}, walked on at ${topOf(s, x, z).toFixed(2)}`);
      }
    }
  });
  test('each piece is made once, however often it is drawn', () => {
    const p = MAPS.yard.layout.find((q) => q.size)!;
    assert.equal(slabGeometry(p), slabGeometry(p));
    assert.equal(partGeometry('post', 2), partGeometry('post', 2));
    assert.notEqual(partGeometry('post', 2), partGeometry('plank', 2));
  });
  test('a ring where you will land, and where anybody means to land on you, and nowhere else', () => {
    const scene = new Scene();
    const l = new Landings(scene);
    const rings = scene.children[0] as InstancedMesh;
    l.update(world(owl({}), owl({ slot: 1, z: 1.2, vz: 2, hopping: true })), 0, 1 / 60, false);
    assert.equal(rings.count, 0, 'a jump is their business');
    l.update(world(owl({ x: 10.9, y: 1.8, z: 4, vz: 0 }), owl({ slot: 1, x: 4, y: 10, z: 3, vz: -2, flopping: true })), 0, 1 / 60, false);
    assert.equal(rings.count, 2);
    const m = new Matrix4();
    rings.getMatrixAt(0, m);
    assert.ok(Math.abs(new Vector3().setFromMatrixPosition(m).y - 2.44) < 0.02, 'on the roof, not under it');
    rings.getMatrixAt(1, m);
    assert.ok(new Vector3().setFromMatrixPosition(m).y < 0.1);
  });
  test('wind, belts, water, the claw and the ball can all be drawn, on every street', () => {
    const scene = new Scene();
    const sent: string[] = [];
    const fx = new Proxy({}, { get: (_t, k) => (kind: string) => void sent.push(`${String(k)} ${kind}`) }) as Fx;
    const rigs = new Rigs(scene, fx, () => null);
    for (const map of Object.values(MAPS)) {
      rigs.setMap(map);
      const things = [
        ...(map.gigs?.claw ? [{ id: 290, kind: 'claw', x: 5, y: 6, z: 4, a: 2 }] : []),
        ...(map.gigs?.ball ? [{ id: 291, kind: 'ball', x: 4, y: 6, z: 1.5, a: 0 }] : []),
      ] as unknown as WorldView['things'];
      for (let t = 0; t < 420; t += 7) {
        rigs.update({ ...world(owl({ x: 12, y: 11, vx: 3 })), map, things, tick: t }, 1 / 30, false);
        if (t === 210) rigs.hear({ k: 'gig', id: 'pool', s: 1, x: 0, y: 0, z: 0, n: 0 });
      }
      const m = new Matrix4();
      for (const i of scene.children as InstancedMesh[]) if (i.isInstancedMesh) for (let n = 0; n < i.count; n++) {
        i.getMatrixAt(n, m);
        assert.ok(m.elements.every(Number.isFinite), map.name);
      }
      const sheets = scene.children.filter((o) => ((o as Mesh).material as { opacity?: number })?.opacity && (o as Mesh).receiveShadow);
      assert.equal(sheets.length, map.layout.filter((p) => p.fill).length, `${map.name}: one top for each piece of water, and none left over from the last street`);
    }
    assert.ok(sent.includes('emit puff') && sent.includes('emit spark') && sent.includes('emit drop'), [...new Set(sent)].join());
  });
  test('spinners, wires, the press, the magnet, the dog and the big wheel can all be drawn, and leave nothing behind', () => {
    const scene = new Scene();
    const fx = new Proxy({}, { get: () => () => {} }) as Fx;
    const box = standIn('bell');
    const f = new Fittings(scene, fx, () => box);
    for (const map of [...Object.values(MAPS), MAPS.corner]) {
      f.setMap(map);
      const { magnet, dog, press, wheel, dial, spinners = [], rides = [] } = map.gigs ?? {};
      for (let tick = 0; tick < 600; tick += 13) {
        const things = [
          ...(magnet ? [{ id: 295, kind: 'magnet', x: magnet.way[0][0] + tick / 200, y: magnet.way[0][1], z: magnet.z, a: 0, mode: 1 }] : []),
          ...(dog ? [{ id: 294, kind: 'dog', x: dog.x + Math.sin(tick), y: dog.y, z: 0, a: tick / 9, mode: 2 }] : []),
        ] as unknown as WorldView['things'];
        f.update({ ...world(owl({ ride: rides.length ? 1 : 0 } as Partial<OwlView>)), map, things, tick }, 1 / 30, false);
      }
      const meshes = scene.children as Mesh[];
      assert.equal(meshes.length, spinners.length + rides.length * 2 + (press ? 1 : 0) + (magnet ? 1 : 0) + (dog ? 1 : 0) + (wheel ? 1 : 0) + (dial ? 2 : 0), map.name);
      for (const m of meshes) assert.ok([...m.position.toArray(), ...m.scale.toArray(), ...m.quaternion.toArray()].every(Number.isFinite), map.name);
      if (press) assert.ok(meshes.some((m) => Math.abs(m.position.x - press.x) < 0.1 && Math.abs(m.position.z - press.y) < 0.01 && Math.abs(m.position.y - pressAt(press, 598).z) < 0.01), 'the press is where the clock says');
    }
    assert.equal(scene.children.length, 0, 'nothing on The Corner goes round');
  });
  test('a plant with its mouth full, a ghost with a table, and a chandelier making its mind up', () => {
    const scene = new Scene();
    const fx = new Proxy({}, { get: () => () => {} }) as Fx;
    const rigs = new Rigs(scene, fx, () => standIn('bell'));
    const map = MAPS.manor;
    rigs.setMap(map);
    const n = scene.children.length;
    const { x, y } = map.gigs!.chandelier!;
    const things = [{ id: 60, kind: 'table', x: 6, y: 7, z: 1.2, a: 0 }, { id: 292, kind: 'chandelier', x, y, z: 5.4, a: 1 }] as unknown as WorldView['things'];
    const gig = (id: string, s: number, more: object = {}) => rigs.hear({ k: 'gig', id, s, x: 600, y: 700, z: 0, ...more } as Parameters<Rigs['hear']>[0]);
    const step = (s: number) => { for (let i = 0; i < s * 30; i++) rigs.update({ ...world(owl({})), map, things }, 1 / 30, false); };
    gig('flytrap', 0, { n: 24 });
    gig('ghost', 0, { n: 60, p: 0 });
    step(0.2);
    assert.ok(rigs.shut.has(24));
    assert.equal(scene.children.length, n + 1);
    const ghost = scene.children.at(-1) as Mesh;
    assert.ok(ghost.visible && Math.hypot(ghost.position.x - 6, ghost.position.z - 7) < 1.4, 'right behind it');
    assert.ok((scene.children as InstancedMesh[]).some((o) => o.isInstancedMesh && o.count === 3), 'three rings on the floor');
    gig('flytrap', 1, { n: 24 });
    step(3);
    assert.ok(!rigs.shut.has(24) && !ghost.visible, 'and both of them stop');
  });
  test('whatever only lives in one place is a box of about the right size until it arrives', () => {
    for (const k of Object.keys(ROUGHLY) as ThingKind[]) {
      const g = standIn(k)!;
      g.computeBoundingBox();
      assert.ok(Math.abs(g.boundingBox!.max.y - thingSpec(k).height) < 0.01, k);
    }
    assert.equal(standIn('table'), null);
  });
  test('somewhere that is not on the corner is built from its plan', () => {
    for (const map of Object.values(MAPS)) {
      if (!map.away) continue;
      const g = awayGeometry(map);
      for (const k of ['ground', 'behind', 'far'] as const) assert.ok(g[k].attributes.position!.count > 0);
    }
  });
});
