/**
 * A map as text, half a tile to a character, and what is wrong with it.
 *   npm run plan -- manor          everything
 *   npm run plan -- manor 1.4      only what is below that height
 * `#` wall, `D` door, `g` gate, digits are floors going up, blank is a hole, letters are furniture.
 */
import { MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { footprint, planned } from '../src/shared/sim/chaos/things.ts';
import { outside, standable, topOf } from '../src/shared/sim/ground.ts';
import { Nav } from '../src/shared/sim/nav.ts';

const map = MAPS[process.argv[2] as MapId];
if (!map) throw new Error(`Which map? ${Object.keys(MAPS).join(', ')}`);
const under = Number(process.argv[3] ?? Infinity);
const still = map.layout.filter((p) => p.fixed && !p.path);
for (let j = 0; j < map.d * 2; j++) {
  let row = '';
  for (let i = 0; i < map.w * 2; i++) {
    const [x, y] = [i / 2 + 0.25, j / 2 + 0.25];
    let [ch, top] = ['.', -1];
    for (const p of still) {
      const s = footprint(p);
      if (outside(s, x, y) > 0) continue;
      const t = topOf(s, x, y);
      if (t > under || t < top) continue;
      top = t;
      if (p.pit) ch = ' ';
      else if (p.kind === 'gate') ch = p.look === 'door' ? 'D' : 'g';
      else if (!p.size) ch = p.kind[0]!;
      else ch = p.look === 'wall' ? '#' : t < 0.3 ? ',' : t < 1.4 ? '1' : t < 2.9 ? '2' : t < 4 ? '3' : '4';
    }
    row += ch;
  }
  console.log(row);
}

const solids = planned(map.layout);
const ways = new Nav(solids, map.layout, map);
const [hx, hy, hz = 0] = map.spawns[0]!;
const home: [number, number, number] = [hx, hy, hz];
const say = (what: string, list: ReadonlyArray<readonly [number, number, number?]>) => console.log(`${what}: ${list.length ? list.slice(0, 12).map((p) => p.map((n = 0) => n.toFixed(1)).join(',')).join('  ') : 'none'}`);
say('cannot be walked to', ways.spots.filter((p) => ways.far(home, p) === Infinity));
say('cannot be left', ways.spots.filter((p) => ways.far(p, home) === Infinity));
say('arrival points inside something', map.spawns.filter(([x, y, z = 0]) => !standable(solids, x, y, z, 0.42, map)));
say('food and manholes inside something', [...map.food, ...map.holes].filter(([x, y, z = 0]) => !standable(solids, x, y, z, 0.3, map)));
