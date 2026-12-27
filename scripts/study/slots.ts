/** Who gets the good corner? What today's rule (slot n starts at spawn n, every round) gives each slot on every map. */
import { MAP_IDS, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { Nav } from '../../src/shared/sim/nav.ts';

const RUN = 5.4;
console.log('map          seconds to the nearest weapon, slots 1 to 8        best/worst   four players start inside');
for (const id of MAP_IDS) {
  const map = MAPS[id], nav = new Nav(planned(map.layout), map.layout, map);
  const sp = map.spawns.slice(0, 8).map(([x, y, z = 0]) => [x, y, z] as const);
  const t = sp.map((s) => Math.min(...map.pads.slice(1).map(([x, y, z = 0]) => nav.far(s, [x, y, z]))) / RUN);
  const four = sp.slice(0, 4), [xs, ys] = [four.map((s) => s[0]), four.map((s) => s[1])];
  const box = ((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))) / (map.w * map.d);
  console.log(`${id.padEnd(10)}  ${t.map((n) => n.toFixed(1).padStart(4)).join(' ')}   ${(Math.max(...t) / Math.max(0.1, Math.min(...t))).toFixed(1).padStart(5)}x      ${(box * 100).toFixed(0).padStart(3)}% of the map`);
}
