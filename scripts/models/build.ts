/**
 * Sculpts every 3D model and writes public/models/*.glb.
 *   npm run models              all of them
 *   npm run models -- mochi     just one
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { city, PANES } from './city.ts';
import { type Part, writeGlb } from './glb.ts';
import type { Sculpture } from './owl.ts';
import { airport } from './airport.ts';
import { canal } from './canal.ts';
import { bouncer } from './owls/bouncer.ts';
import { casino } from './casino.ts';
import { avenue, corner } from './corner.ts';
import { desert } from './desert.ts';
import { district } from './district.ts';
import { forest } from './forest.ts';
import { manor } from './manor.ts';
import { mine } from './mine.ts';
import { greg } from './owls/greg.ts';
import { kevin } from './owls/kevin.ts';
import { mochi } from './owls/mochi.ts';
import { pablo } from './owls/pablo.ts';
import { tony } from './owls/tony.ts';
import { twoGuys } from './owls/twoguys.ts';
import { vex } from './owls/vex.ts';
import { win98 } from './owls/win98.ts';
import { penthouse } from './penthouse.ts';
import { site } from './site.ts';
import { yard } from './yard.ts';
import { props } from './props.ts';
import { strip } from './strip.ts';

const OUT = new URL('../../public/models/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);

const owl = (make: () => Sculpture) => (): Buffer => {
  const s = make();
  const parts: Part[] = [{ name: 'body', geo: s.geo }];
  return writeGlb({ parts, bones: s.bones });
};
const MODELS: Record<string, () => Buffer> = { mochi: owl(mochi), greg: owl(greg), twoguys: owl(twoGuys), tony: owl(tony), vex: owl(vex), kevin: owl(kevin), win98: owl(win98), pablo: owl(pablo), bouncer: owl(bouncer), city: () => writeGlb({ parts: city() }), strip: () => writeGlb({ parts: strip() }), props: () => writeGlb({ parts: props() }), penthouse: () => writeGlb({ parts: penthouse() }), canal: () => writeGlb({ parts: canal() }), district: () => writeGlb({ parts: district() }), yard: () => writeGlb({ parts: yard() }), mine: () => writeGlb({ parts: mine() }), forest: () => writeGlb({ parts: forest() }), manor: () => writeGlb({ parts: manor() }), site: () => writeGlb({ parts: site() }), airport: () => writeGlb({ parts: airport() }), desert: () => writeGlb({ parts: desert() }), casino: () => writeGlb({ parts: casino() }), corner: () => writeGlb({ parts: corner() }), avenue: () => writeGlb({ parts: avenue() }) };

for (const [name, make] of Object.entries(MODELS)) {
  if (only.length && !only.includes(name)) continue;
  const t = performance.now();
  const b = make();
  writeFileSync(new URL(`${name}.glb`, OUT), b);
  // Where there are windows somebody could be living behind.
  const FILES: Record<string, string> = { city: '', strip: 'Strip', penthouse: 'Penthouse', canal: 'Canal', district: 'District' };
  if (name in FILES) {
    const rows = PANES.splice(0).filter((p) => name === 'city' || name === 'strip' || (p[1] > 0 && Math.abs(p[5] ? p[0] : p[2]) < 0.3)).map((p) => `  [${p.join(', ')}],`).join('\n');
    writeFileSync(new URL(`../../src/client/render3d/panes${FILES[name]}.ts`, import.meta.url), `/** Written by \`npm run models\`. Lit, empty windows: x, middle height, z, width, height, and 1 on the left-hand wall. */\nexport const PANES: ReadonlyArray<readonly [number, number, number, number, number, 0 | 1]> = [\n${rows}\n];\n`);
  }
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { accessors: Array<{ count: number; type: string }> };
  const tris = json.accessors.filter((a) => a.type === 'SCALAR').reduce((n, a) => n + a.count / 3, 0);
  console.log(`${name.padEnd(9)} ${(b.length / 1024).toFixed(0).padStart(5)} KB  ${tris} triangles  ${((performance.now() - t) / 1000).toFixed(1)} s`);
}
