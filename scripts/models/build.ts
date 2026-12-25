/**
 * Sculpts every 3D model and writes public/models/*.glb.
 *   npm run models              all of them
 *   npm run models -- mochi     just one
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { city } from './city.ts';
import { type Part, writeGlb } from './glb.ts';
import type { Sculpture } from './owl.ts';
import { greg } from './owls/greg.ts';
import { mochi } from './owls/mochi.ts';
import { twoGuys } from './owls/twoguys.ts';
import { props } from './props.ts';

const OUT = new URL('../../public/models/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);

const owl = (make: () => Sculpture) => (): Buffer => {
  const s = make();
  const parts: Part[] = [{ name: 'body', geo: s.geo }];
  return writeGlb({ parts, bones: s.bones });
};
const MODELS: Record<string, () => Buffer> = { mochi: owl(mochi), greg: owl(greg), twoguys: owl(twoGuys), city: () => writeGlb({ parts: city() }), props: () => writeGlb({ parts: props() }) };

for (const [name, make] of Object.entries(MODELS)) {
  if (only.length && !only.includes(name)) continue;
  const t = performance.now();
  const b = make();
  writeFileSync(new URL(`${name}.glb`, OUT), b);
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { accessors: Array<{ count: number; type: string }> };
  const tris = json.accessors.filter((a) => a.type === 'SCALAR').reduce((n, a) => n + a.count / 3, 0);
  console.log(`${name.padEnd(9)} ${(b.length / 1024).toFixed(0).padStart(5)} KB  ${tris} triangles  ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
