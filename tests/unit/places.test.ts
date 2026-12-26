import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { brotliCompressSync, constants } from 'node:zlib';
import { Caster } from '../../scripts/models/bake.ts';
import { facing, movers, settled, slabOf } from '../../scripts/models/floors.ts';
import { Kit } from '../../scripts/models/kit.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { footprint } from '../../src/shared/sim/chaos/things.ts';
import '../../scripts/models/floors2.ts';
import { topOf } from '../../src/shared/sim/ground.ts';

const PLACES = ['penthouse', 'canal', 'district', 'yard', 'mine', 'forest', 'manor'] as const;
/** What lives in one place only, so its art comes with the place and not with the street's. */
const LOCAL = { mine: ['barrel', 'rock', 'ore', 'lamp'], forest: ['barrel', 'flytrap', 'flytrap_shut', 'tree', 'lamp'], manor: ['bell', 'chandelier', 'ghost', 'lamp'] } as const;
const file = (id: string) => readFileSync(new URL(`../../public/models/${id}.glb`, import.meta.url));
interface Gltf {
  nodes: Array<{ name: string; mesh: number }>;
  meshes: Array<{ primitives: Array<{ attributes: { POSITION: number }; indices: number }> }>;
  accessors: Array<{ min?: number[]; max?: number[]; count: number }>;
}
const contents = (b: Buffer): Gltf => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as Gltf;

describe('the finished maps', () => {
  test('look straight down on any sculpted floor and it is where your feet would be', () => {
    for (const id of PLACES) for (const p of MAPS[id].layout) {
      // A hole is a place where there is no drawing.
      if (!p.size || p.pit) continue;
      // The helicopter and the tops of poles are their own business.
      if (p.look === 'pillar' || p.look === 'beam' || p.look === 'float' || p.look === 'billboard' || p.paint === '#3a4276') continue;
      const k = new Kit();
      slabOf(k, p, () => false, [0, 0, 0]);
      const seen = new Caster([facing(k.geo)]);
      const s = footprint({ ...p, x: 0, y: 0, z: 0, round: false });
      let off = 0;
      for (const [i, j] of [[-0.41, -0.37], [0.29, 0.21], [0.071, 0.39], [0.43, -0.13], [-0.17, 0.05]] as const) {
        const round = p.round ? 0.7 : 1;
        const [x, z] = [p.size.w * i * round, p.size.d * j * round];
        const y = 20 - seen.cast([x, 20, z], [0, -1, 0], 40);
        // A gap between two planks is allowed. A gap you could lose somebody in is not.
        if (Math.abs(y - topOf(s, x, z)) > (p.look === 'stairs' ? 0.25 : 0.075)) off++;
      }
      assert.ok(off <= 1, `${id}: a ${p.look ?? p.kind} at ${p.x}, ${p.y} is not drawn where it is walked on`);
    }
  });
  test('every piece that moves has art of its own, the right size, and the files match the maps', () => {
    for (const id of PLACES) {
      const g = contents(file(id));
      const names = g.nodes.map((n) => n.name);
      for (const part of ['ground', 'floors']) assert.ok(names.includes(`${id}_${part}`), `${id} has no ${part}`);
      const moving = Object.keys(movers(MAPS[id].layout)).map((n) => `${id}_${n}`);
      assert.deepEqual(names.filter((n) => n.includes('slab')).sort(), moving.sort(), `${id}: npm run models -- ${id}`);
      MAPS[id].layout.forEach((p, i) => {
        if (!p.size || settled(p)) return;
        const n = g.nodes.find((q) => q.name === `${id}_slab_${i}`)!;
        const { max } = g.accessors[g.meshes[n.mesh]!.primitives[0]!.attributes.POSITION]!;
        assert.ok(Math.abs(max![0]! - p.size.w / 2) < 0.2 && Math.abs(max![2]! - p.size.d / 2) < 0.2, `${n.name} is the wrong size`);
      });
      // The far end of the furthest floor, to catch somebody moving a wall and not saying so.
      const all = MAPS[id].layout.filter((p) => settled(p) && !p.pit).map((p) => footprint({ ...p, round: false })).filter((s) => s.kind === 'rect');
      const f = g.nodes.find((q) => q.name === `${id}_floors`)!;
      const { min, max } = g.accessors[g.meshes[f.mesh]!.primitives[0]!.attributes.POSITION]!;
      assert.ok(Math.abs(max![0]! - Math.max(...all.map((s) => s.x + s.w))) < 0.45 && Math.abs(min![0]! - Math.min(...all.map((s) => s.x))) < 0.6, `${id} has moved since it was sculpted: npm run models -- ${id}`);
    }
  });
  test('whatever only lives in one place has come with it', () => {
    for (const [id, kinds] of Object.entries(LOCAL)) {
      const names = contents(file(id)).nodes.map((n) => n.name);
      assert.deepEqual(names.filter((n) => n.includes('_prop_')).sort(), kinds.map((k) => `${id}_prop_${k}`).sort());
      // Nothing on the map that only exists there has been forgotten.
      const only = new Set(['barrel', 'rock', 'ore', 'bell', 'flytrap', 'chandelier']);
      for (const p of MAPS[id as keyof typeof LOCAL].layout) if (only.has(p.kind)) assert.ok(names.includes(`${id}_prop_${p.kind}`), `${id} has no ${p.kind}`);
    }
  });
  test('and none of them is a long wait', () => {
    for (const id of PLACES) {
      const b = file(id);
      const mb = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1e6;
      const g = contents(b);
      const tris = g.meshes.reduce((n, m) => n + g.accessors[m.primitives[0]!.indices]!.count / 3, 0);
      assert.ok(mb < 2.3, `${id}: ${mb.toFixed(1)} MB`);
      assert.ok(tris < 260_000, `${id}: ${tris} triangles`);
    }
  });
});
