import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { brotliCompressSync, constants } from 'node:zlib';
import { Caster } from '../../scripts/models/bake.ts';
import { facing, movers, platform, settled, slabOf } from '../../scripts/models/floors.ts';
import { Kit } from '../../scripts/models/kit.ts';
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { footprint } from '../../src/shared/sim/chaos/things.ts';
import '../../scripts/models/floors2.ts';
import '../../scripts/models/floors3.ts';
import { topOf } from '../../src/shared/sim/ground.ts';

/** The strip had a file of that name before it had any floors. */
const file = (id: string) => readFileSync(new URL(`../../public/models/${id === 'strip' ? 'avenue' : id}.glb`, import.meta.url));
interface Gltf {
  nodes: Array<{ name: string; mesh: number }>;
  meshes: Array<{ primitives: Array<{ attributes: { POSITION: number }; indices: number }> }>;
  accessors: Array<{ min?: number[]; max?: number[]; count: number }>;
}
const contents = (b: Buffer): Gltf => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as Gltf;

/** A greybox has no art to check. It joins the others when it has. */
const DONE = MAP_IDS.filter((id) => !MAPS[id].greybox);

describe('the finished maps', () => {
  test('look straight down on any sculpted floor and it is where your feet would be', () => {
    for (const id of DONE) for (const p of MAPS[id].layout) {
      // A hole is a place where there is no drawing.
      if (!p.size || p.pit) continue;
      // The helicopter and the tops of poles are their own business. So are doors, unless they are in the floor.
      if (p.look === 'pillar' || p.look === 'beam' || p.look === 'float' || p.look === 'billboard' || p.look === 'blowhole' || p.look === 'cart' || p.paint === '#3a4276') continue;
      if (p.kind === 'gate' && (Math.min(p.size.w, p.size.d) < 0.6 || p.size.h > 1)) continue;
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
      // Rotten boards have more gap than board in places. That is how you can tell.
      assert.ok(off <= (p.look === 'rotten' ? 3 : 1), `${id}: a ${p.look ?? p.kind} at ${p.x}, ${p.y} is not drawn where it is walked on`);
    }
  });
  test('every piece that moves has art of its own, the right size, and the files match the maps', () => {
    for (const id of DONE) {
      const g = contents(file(id));
      const names = g.nodes.map((n) => n.name);
      for (const part of id === 'corner' || id === 'strip' ? ['floors'] : ['ground', 'floors']) assert.ok(names.includes(`${id}_${part}`), `${id} has no ${part}`);
      const moving = Object.keys(movers(MAPS[id].layout)).map((n) => `${id}_${n}`);
      assert.deepEqual(names.filter((n) => n.includes('slab')).sort(), moving.sort(), `${id}: npm run models -- ${id}`);
      MAPS[id].layout.forEach((p, i) => {
        if (!p.size || settled(p)) return;
        const n = g.nodes.find((q) => q.name === `${id}_slab_${i}`)!;
        const { max } = g.accessors[g.meshes[n.mesh]!.primitives[0]!.attributes.POSITION]!;
        // Something on rails is made facing the way it goes. A bull has a head.
        const [w, d] = p.path?.loop ? [p.size.d, p.size.w] : [p.size.w, p.size.d];
        assert.ok(Math.abs(max![0]! - w / 2) < 0.4 && Math.abs(max![2]! - d / 2) < 0.4, `${n.name} is the wrong size`);
      });
      // The far end of the furthest floor, to catch somebody moving a wall and not saying so.
      const all = MAPS[id].layout.filter((p) => settled(p) && !platform(p) && !p.pit).map((p) => footprint({ ...p, round: false })).filter((s) => s.kind === 'rect');
      const f = g.nodes.find((q) => q.name === `${id}_floors`)!;
      const { min, max } = g.accessors[g.meshes[f.mesh]!.primitives[0]!.attributes.POSITION]!;
      assert.ok(Math.abs(max![0]! - Math.max(...all.map((s) => s.x + s.w))) < 0.45 && (id === 'strip' || Math.abs(min![0]! - Math.min(...all.map((s) => s.x))) < 3.2), `${id} has moved since it was sculpted: npm run models -- ${id}`);
    }
  });
  test('whatever only lives in some places has come with them', () => {
    for (const id of DONE) {
      const names = contents(file(id)).nodes.map((n) => n.name);
      const { layout, gigs } = MAPS[id];
      const has = (name: string, why: string) => assert.ok(names.includes(`${id}_prop_${name}`), `${id} has no ${why}: npm run models -- ${id}`);
      for (const p of layout) {
        if (['rock', 'ore', 'bell', 'flytrap', 'chandelier', 'lever', 'armor'].includes(p.kind)) has(p.kind, p.kind);
        if (p.kind === 'flytrap') has('flytrap_shut', 'flytrap with its mouth shut');
        if (p.kind === 'armor') has('armor_arm', 'arm for its armor');
      }
      for (const s of gigs?.spinners ?? []) has(`spin_${s.look}`, s.look);
      if (gigs?.boulder) has('boulder', 'boulder');
      if (gigs?.poltergeist) has('ghost', 'ghost');
    }
  });
  test('and none of them is a long wait', () => {
    for (const id of DONE) {
      const b = file(id);
      const mb = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1e6;
      const g = contents(b);
      const tris = g.meshes.reduce((n, m) => n + g.accessors[m.primitives[0]!.indices]!.count / 3, 0);
      // With their backs on, since there is a camera that sees them. As sent they are a quarter smaller than this.
      assert.ok(mb < 3.4, `${id}: ${mb.toFixed(1)} MB`);
      assert.ok(tris < 460_000, `${id}: ${tris} triangles`);
    }
  });
});
