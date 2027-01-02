/**
 * Whether a platform belongs somewhere on a map before anybody builds one: level, clear, reachable, how far it is from
 * everywhere people arrive, who can see it from where, and what it does to the walk to a first weapon.
 *   npx tsx scripts/ffa/shelves.ts deadletter 3.6,18.3,1.9 26.8,3.85,1.9
 */
import { MAPS, type MapId, type Spot, type StreetMap } from '../../src/shared/sim/chaos/maps.ts';
import { PAD, plinth } from '../../src/shared/sim/chaos/pads.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { Nav } from '../../src/shared/sim/nav.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';
import { survey } from '../pads.ts';
import { roomAt, ROOMS } from './rooms.ts';

const [id = 'deadletter', ...asked] = process.argv.slice(2);
const map = MAPS[id as MapId];
const rooms = ROOMS[id] ?? [];
const SPEED = 5.4;
const p3 = ([x, y, z = 0]: Spot) => [x, y, z] as const;
const extra = asked.map((a) => a.split(',').map(Number) as unknown as Spot);
const { world } = new FreeForAll({ slots: [0], seed: 1, map: id as MapId });
const look = (a: readonly [number, number, number], b: readonly [number, number, number]) => sees((x, y) => world.underfoot(x, y), a, b);
const { wrong, reaches } = survey(map);
const withThem = (list: readonly Spot[]): StreetMap => ({ ...map, pads: [...map.pads, ...list], layout: [...map.layout, ...list.map(plinth)] });
const walk = (m: StreetMap) => new Nav(planned(m.layout), m.layout, m);
const [was, now] = [walk(map), walk(withThem(extra))];
const top = (s: Spot) => [s[0], s[1], (s[2] ?? 0) + PAD.item.h] as const;
const name = (s: Spot) => roomAt(rooms, s[0], s[1], (s[2] ?? 0) + 0.1);

for (const [i, s] of [...map.pads, ...extra].entries()) {
  const mine = i >= map.pads.length;
  const at = top(s);
  const why = mine ? wrong(s[0], s[1], s[2] ?? 0, PAD.item.r) ?? (reaches(s[0], s[1], s[2] ?? 0) ? null : 'nobody can get there') : null;
  const from = map.spawns.map((q, n) => ({ n, t: now.far(p3(q), at) / SPEED })).sort((a, b) => a.t - b.t);
  const next = [...map.pads, ...extra].filter((q) => q !== s).map((q) => ({ q, t: now.far(at, top(q)) / SPEED })).sort((a, b) => a.t - b.t)[0]!;
  // Everywhere somebody can stand, and whether what floats over the platform can be seen from there.
  const seen = was.spots.filter((p) => Math.hypot(p[0] - s[0], p[1] - s[1]) < 24 && look([p[0], p[1], p[2] + EYES], [at[0], at[1], at[2] + 0.5]));
  const where = new Map<string, number>();
  for (const p of seen) { const r = roomAt(rooms, p[0], p[1], p[2] + 0.1); where.set(r, (where.get(r) ?? 0) + 1); }
  const above = seen.filter((p) => p[2] > (s[2] ?? 0) + 2).length;
  console.log(`${mine ? 'NEW' : i ? '   ' : 'GOLD'} ${s.join(', ').padEnd(18)} ${name(s).padEnd(8)} ${why ?? 'fine'}; nearest arrival ${from[0]!.t.toFixed(1)}s (#${from[0]!.n}), ${from.filter((f) => f.t < 2).length} within 2s; next platform ${next.t.toFixed(1)}s (${name(next.q)}); seen from ${((seen.length / was.spots.length) * 100).toFixed(0)}% of the floor, ${((above / Math.max(1, seen.length)) * 100).toFixed(0)}% of that from above: ${[...where].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([r, n]) => `${r} ${Math.round((n / seen.length) * 100)}%`).join(', ')}`);
}
const cut = (w: Nav) => w.spots.filter((p) => w.far(p3(map.spawns[0]!), p) === Infinity || w.far(p, p3(map.spawns[0]!)) === Infinity).length;
console.log(`places nobody can get to or back from: ${cut(was)} before, ${cut(now)} after`);
console.log('seconds on foot from each arrival to the nearest ordinary platform, before and after:');
const rows = map.spawns.map((q, n) => {
  const near = (w: Nav, list: readonly Spot[]) => list.map((p) => ({ p, t: w.far(p3(q), top(p)) / SPEED })).sort((a, b) => a.t - b.t);
  const [a, b] = [near(was, map.pads.slice(1)), near(now, [...map.pads.slice(1), ...extra])];
  console.log(`  ${String(n).padStart(2)} ${name(q).padEnd(8)} ${a[0]!.t.toFixed(1)} -> ${b[0]!.t.toFixed(1)}  second nearest ${a[1]!.t.toFixed(1)} -> ${b[1]!.t.toFixed(1)}  ${b[0]!.t < a[0]!.t - 0.05 ? `now ${name(b[0]!.p)}` : ''}`);
  return [a[0]!.t, b[0]!.t, a[1]!.t, b[1]!.t];
});
for (const [k, label] of [[0, 'nearest before'], [1, 'nearest after'], [2, 'second before'], [3, 'second after']] as const) {
  const l = rows.map((r) => r[k]!).sort((a, b) => a - b);
  console.log(`  ${label.padEnd(15)} ${l[0]!.toFixed(1)} to ${l.at(-1)!.toFixed(1)}, median ${((l[9]! + l[10]!) / 2).toFixed(1)}`);
}
