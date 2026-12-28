/**
 * Where everybody would arrive, and nothing else: what each starting place can see, and what the opening draw makes of them
 * at each size of lobby. No fighting, so it takes a few seconds.
 *   npm run arrivals -- deadletter
 */
import { MAPS, type MapId, type Spot } from '../../src/shared/sim/chaos/maps.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';

const id = (process.argv[2] ?? 'deadletter') as MapId;
const map = MAPS[id];
type P = readonly [number, number, number];
const p3 = ([x, y, z = 0]: Spot): P => [x, y, z];
const eye = ([x, y, z]: P): P => [x, y, z + EYES];
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
{
  const { world } = new FreeForAll({ slots: [0], seed: 1, map: id });
  const look = (a: P, b: P) => sees((x, y) => world.underfoot(x, y), eye(a), eye(b));
  let [pairs, seen] = [0, 0];
  map.spawns.map(p3).forEach((a, i, all) => {
    const can = all.flatMap((b, j) => (j !== i && look(a, b) ? [`${j} (${far(a, b).toFixed(0)})`] : []));
    pairs += all.length - 1;
    seen += can.length;
    const gun = Math.min(...map.pads.slice(1).map((p) => world.ways?.far(a, [p[0], p[1], (p[2] ?? 0) + 0.2]) ?? far(a, p3(p))));
    console.log(`  ${String(i).padStart(2)}  ${a.join(', ').padEnd(16)} a weapon in ${(gun / 5.4).toFixed(1)}s, sees ${can.join(', ') || 'nobody'}`);
  });
  console.log(`${map.name}: ${map.spawns.length} places, ${Math.round((seen / pairs) * 100)}% of pairs see each other`);
}
const ROUNDS = 150;
for (const n of [2, 4, 6, 8]) {
  let [any, near] = [0, 0];
  const gaps: number[] = [];
  const used = new Map<string, number>();
  for (let seed = 1; seed <= ROUNDS; seed++) {
    const { world } = new FreeForAll({ slots: Array.from({ length: n }, (_, i) => i), seed: seed * 31, map: id });
    const all = [...world.fighters.values()].map((f): P => [f.body.x, f.body.y, f.body.z]);
    for (const a of all) {
      const others = all.filter((b) => b !== a).map((b) => ({ d: far(a, b), plain: sees((x, y) => world.underfoot(x, y), eye(a), eye(b)) }));
      gaps.push(Math.min(...others.map((o) => o.d)));
      if (others.some((o) => o.plain)) any++;
      if (others.some((o) => o.plain && o.d < 16)) near++;
      used.set(a.join(), (used.get(a.join()) ?? 0) + 1);
    }
  }
  gaps.sort((a, b) => a - b);
  const all = ROUNDS * n;
  console.log(`  ${n} players: somebody in sight ${Math.round((any / all) * 100)}%, and within 16 tiles ${Math.round((near / all) * 100)}%; nearest ${(gaps.reduce((a, b) => a + b, 0) / all).toFixed(1)} typical, ${gaps[Math.floor(all * 0.1)]!.toFixed(1)} for the unluckiest tenth; ${used.size} of ${map.spawns.length} places used, the busiest ${((Math.max(...used.values()) * map.spawns.length) / all).toFixed(1)} times its share`);
}
