/**
 * How often people leave the map, and who gets the credit. Eight computer players a round.
 *   npm run falls -- [rounds] [players] [map,map]
 */
import { TICK_DT } from '../src/shared/constants.ts';
import { Bot, type Lying } from '../src/shared/sim/bot.ts';
import { MAP_IDS, MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../src/shared/sim/chaos/toys.ts';
import { Mayhem } from '../src/shared/sim/mayhem.ts';
import { makeRng } from '../src/shared/sim/rng.ts';

const [rounds = '3', people = '8', only] = process.argv.slice(2);
console.log('map            knocked out   by falling   credited   went over');
const all = { kills: 0, falls: 0, credited: 0, over: 0, n: 0 };
for (const id of (only?.split(',') as MapId[]) ?? MAP_IDS) {
  const sum = { kills: 0, falls: 0, credited: 0, over: 0 };
  for (let seed = 1; seed <= Number(rounds); seed++) {
    const slots = Array.from({ length: Number(people) }, (_, i) => i);
    const m = new Mayhem({ seconds: 120, slots, seed: seed * 7, map: id, humor: 'clean' });
    const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
    let seen = m.snapshot(true);
    let [loot, food] = [seen.l ?? [], seen.f ?? []];
    while (!m.over) {
      const gear: Lying[] = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.held < 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
      m.tick(new Map(bots.map((b, i) => [i, b.think({ ...seen, f: food } as never, loot, TICK_DT, gear, m.world.ways, toysOf(MAPS[id]))])));
      if (m.tickCount % 2) continue;
      seen = m.snapshot(false);
      loot = seen.l ?? loot;
      food = seen.f ?? food;
      for (const e of seen.e ?? []) {
        if (e.k === 'fx' && e.id === 'over') sum.over++;
        if (e.k !== 'kill') continue;
        sum.kills++;
        if (e.what !== 'edge' && e.what !== 'pit') continue;
        sum.falls++;
        if (e.by >= 0 && e.by !== e.p) sum.credited++;
      }
    }
  }
  const per = (n: number) => (n / Number(rounds)).toFixed(1);
  console.log(`${id.padEnd(16)}${per(sum.kills).padStart(8)}${per(sum.falls).padStart(13)}${(sum.falls ? `${Math.round((sum.credited / sum.falls) * 100)}%` : '-').padStart(11)}${per(sum.over).padStart(12)}`);
  for (const k of ['kills', 'falls', 'credited', 'over'] as const) all[k] += sum[k];
  all.n += Number(rounds);
}
console.log(`all             ${(all.kills / all.n).toFixed(1).padStart(8)}${(all.falls / all.n).toFixed(1).padStart(13)}${`${Math.round((all.credited / (all.falls || 1)) * 100)}%`.padStart(11)}${(all.over / all.n).toFixed(1).padStart(12)}`);
