import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three';
import type { OwlView, WorldView } from '../../src/client/net/game.ts';
import { Landings } from '../../src/client/render3d/landing.ts';
import { partGeometry, slabGeometry } from '../../src/client/render3d/terrain.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { blocks, footprint } from '../../src/shared/sim/chaos/things.ts';
import { footing, topOf } from '../../src/shared/sim/ground.ts';

const solids = MAPS.yard.layout.filter((p) => p.fixed && blocks(p, false)).map((p) => footprint(p));
const floorAt = (x: number, y: number, z: number) => footing(solids, x, y, z).z;
const owl = (o: Partial<OwlView>): OwlView => ({ slot: 0, x: 8, y: 5, vx: 0, vy: 0, a: 0, dash: false, stun: false, safe: false, away: false, score: 0, cool: 0, combat: true, z: 0, hp: 100, dead: 0, weapon: null, charges: 0, giant: false, item: null, itemCharges: 0, aim: 0, taunting: false, ticking: false, vz: 0, ground: 0, ...o });
const world = (...owls: OwlView[]): WorldView => ({ map: MAPS.yard, owls, loot: [], taxi: null, things: [], zones: [], gravity: 1, floorAt });

describe('terrain, in 3D', () => {
  test('look straight down on any floor and it is exactly where your feet would be', () => {
    const ray = new Raycaster();
    for (const p of MAPS.yard.layout) {
      if (!p.size || p.look === 'beam') continue;
      const mesh = new Mesh(slabGeometry(p), new MeshBasicMaterial());
      mesh.updateMatrixWorld();
      const s = footprint({ ...p, x: 0, y: 0, z: 0 });
      for (const [i, j] of [[-0.42, -0.38], [0.31, 0.22], [0.07, 0.4], [0.44, -0.12]] as const) {
        const x: number = p.size.w * i;
        const z: number = p.size.d * j;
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
    l.update(world(owl({ x: 10.2, y: 1.2, z: 4, vz: 0 }), owl({ slot: 1, x: 4, y: 10, z: 3, vz: -2, flopping: true })), 0, 1 / 60, false);
    assert.equal(rings.count, 2);
    const m = new Matrix4();
    rings.getMatrixAt(0, m);
    assert.ok(Math.abs(new Vector3().setFromMatrixPosition(m).y - 2.44) < 0.02, 'on the roof, not under it');
    rings.getMatrixAt(1, m);
    assert.ok(new Vector3().setFromMatrixPosition(m).y < 0.1);
  });
});
