/**
 * A picture of a map from its built models, without Three.js, a browser or a
 * graphics card. For sessions that cannot install the 3D library. It is not
 * what the game draws (still/raster.ts), so never show it as that.
 *   npm run still -- casino                       the whole place
 *   npm run still -- strip --at=15,10.5 --k=34    close to somewhere, k pixels to a tile
 * Options: --t=2 (where moving things are after so many seconds) --size=1300x850 --empty (no owls) --out=
 * Needs ffmpeg for anything but a .ppm.
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { district, part, settled, type Shape } from '../src/client/render3d/slabs.ts';
import { MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { pressAt } from '../src/shared/sim/chaos/scrap.ts';
import { along, thingSpec } from '../src/shared/sim/chaos/things.ts';
import { spun } from '../src/shared/sim/chaos/works.ts';
import { load, View, type Mesh } from './still/raster.ts';

const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))) as Record<string, string | undefined>;
const id = (args.find((a) => !a.startsWith('--')) ?? 'corner') as MapId;
const map = MAPS[id];
if (!map) throw new Error(`No map called ${id}. There is ${Object.keys(MAPS).join(', ')}`);
const [w = 1300, h = 850] = (opt.size ?? '1300x850').split('x').map(Number);
const k = Number(opt.k ?? Math.min(w / ((map.w + map.d) * Math.SQRT1_2), h / ((map.w + map.d) * 0.4545 + 4)) * 0.97);
const [x = map.w / 2, y = map.d / 2, z = 0] = (opt.at ?? '').split(',').filter(Boolean).map(Number);
const tick = Math.round(Number(opt.t ?? 0) * 30);
const out = opt.out ?? `films/still-${id}.jpg`;

const model = (name: string) => load(new URL(`../public/models/${name}.glb`, import.meta.url).pathname);
const view = new View(w, h, k, w / 2 - (x - y) * Math.SQRT1_2 * k, h / 2 + 40 - (x + y) * Math.SQRT1_2 * 0.6428 * k + z * 0.766 * k);
const mesh = (s: Shape): Mesh => ({
  pos: Float32Array.from(s.position), nor: Float32Array.from(s.normal), col: Float32Array.from(s.color), surf: Float32Array.from(s.surface),
  idx: Uint32Array.from({ length: s.position.length / 3 }, (_, i) => i),
});
const town = (all: Map<string, Mesh>, skip: (name: string) => boolean) => {
  for (const [name, m] of all) if (!skip(name)) view.draw(m, [0, 0, 0], name.endsWith('ground') ? { tint: [0.76, 0.72, 0.82] } : {});
};

const props = model('props');
const art = model(id === 'strip' ? 'avenue' : id);
if (!map.away) {
  town(model('city'), (n) => !!map.strip && n === 'edge');
  if (map.strip) town(model('strip'), (n) => id === 'district' && n === 'strip_edge');
}
town(art, (n) => n.includes('slab') || n.includes('prop_'));
if (id === 'district') view.draw(mesh(district(map.w, map.d).lit), [0, 0, 0]);
map.layout.forEach((p, i) => {
  if (settled(p) || p.kind === 'window') return;
  const m = p.path ? along(p.path, tick) : { x: 0, y: 0, z: 0 };
  const at: [number, number, number] = [p.x + m.x, (p.z ?? 0) + m.z, p.y + m.y];
  if (p.kind === 'post') view.draw(mesh(part('post', thingSpec('post').height)), at);
  const g = p.size ? art.get(`${id}_slab_${i}`) : (art.get(`${id}_prop_${p.kind}`) ?? props.get(p.kind));
  if (g) view.draw(g, at, { ry: p.kind === 'vending' && p.x < 0.9 ? Math.PI / 2 : 0 });
});

// The machines, which are on no floor plan.
const own = (name: string, at: [number, number, number], o: { ry?: number; rx?: number } = {}) => {
  const m = art.get(`${id}_prop_${name}`);
  if (m) view.draw(m, at, o);
};
const { chandelier, spinners = [], wheel, press, magnet, dog } = map.gigs ?? {};
if (chandelier) own('chandelier', [chandelier.x, chandelier.z, chandelier.y]);
for (const s of spinners) own(`spin_${s.look}`, [s.x, s.z, s.y], { ry: -spun(s, tick).a });
if (wheel) own('wheel', [wheel.x, wheel.z, wheel.y], { rx: -(tick / 30) * wheel.pace });
if (press) own('press', [press.x, pressAt(press, tick).z, press.y]);
if (magnet) own('magnet', [magnet.way[0]![0], magnet.z, magnet.way[0]![1]]);
if (dog) own('dog_asleep', [dog.kennel[0], 0, dog.kennel[1]], { ry: -0.6 });

if (!('empty' in opt)) {
  const cast = ['mochi', 'greg', 'tony', 'vex', 'kevin', 'pablo', 'twoguys', 'win98'].map((n) => [...model(n).values()][0]!);
  map.spawns.slice(0, 8).forEach(([sx, sy, sz = 0], i) => view.draw(cast[i]!, [sx, sz, sy], { ry: Math.PI / 4 + (i % 5) * 0.4 - 0.8 }));
}
for (const p of map.layout) {
  if (!p.fill || !p.size) continue;
  const paint = p.paint ? ([1, 3, 5].map((q) => parseInt(p.paint!.slice(q, q + 2), 16)) as [number, number, number]) : null;
  view.sheet(p.x - p.size.w / 2, p.x + p.size.w / 2, p.y - p.size.d / 2, p.y + p.size.d / 2, (p.z ?? 0) + p.size.h + p.fill, paint ?? (p.belt ? [31, 95, 168] : [73, 196, 232]), paint ? 0.66 : p.belt ? 0.62 : 0.42);
}

if (out.endsWith('.ppm')) writeFileSync(out, view.ppm());
else {
  spawnSync('mkdir', ['-p', out.includes('/') ? out.slice(0, out.lastIndexOf('/')) : '.']);
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'ppm', '-i', '-', '-q:v', '3', out], { input: view.ppm() });
  if (r.status !== 0) throw new Error(r.error?.message ?? r.stderr.toString());
}
console.log(out);
