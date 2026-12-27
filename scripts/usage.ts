/**
 * What becomes of each item, counted over whole rounds between computer players: how many were taken, how often they hit somebody,
 * how many people they saw off, and how many of the people holding them they saw off instead.
 *   npm run usage                 8 players, 2 rounds on every map
 *   npm run usage -- 4 1 corner,yard
 */
import { Bot, type Lying } from '../src/shared/sim/bot.ts';
import { TICK_DT } from '../src/shared/constants.ts';
import { MAP_IDS, MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../src/shared/sim/chaos/toys.ts';
import { weapon, weaponFromCode, WEAPON_IDS, type WeaponId } from '../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../src/shared/sim/mayhem.ts';
import { makeRng } from '../src/shared/sim/rng.ts';

const [people = '8', rounds = '2', maps = MAP_IDS.join()] = process.argv.slice(2);
const n = Number(people);
const row = () => ({ taken: 0, acts: 0, out: 0, own: 0 });
const all = new Map(WEAPON_IDS.map((id) => [id, row()]));
const acts = new Map<string, number>();
const cost: number[] = [];
let [kills, played] = [0, 0];
/** On the road, some of them go by another name. */
const as = (what: string): WeaponId | null => (what === 'basket' ? 'trolley' : what === 'swivel' ? 'chair' : what === 'honker' ? 'goose' : what === 'jet' ? 'plunger' : (WEAPON_IDS as string[]).includes(what) ? (what as WeaponId) : null);
for (const id of maps.split(',') as MapId[]) for (let seed = 1; seed <= Number(rounds); seed++) {
  const slots = Array.from({ length: n }, (_, i) => i);
  const m = new Mayhem({ seconds: 120, slots, seed: seed * 7 + 3, map: id, humor: 'clean' });
  const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
  let seen = m.snapshot(true);
  let loot = seen.l ?? [];
  let food = seen.f ?? [];
  played++;
  while (!m.over) {
    const gear: Lying[] = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.held < 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
    const t0 = performance.now();
    const inputs = new Map(bots.map((b, i) => [i, b.think({ ...seen, f: food } as never, loot, TICK_DT, gear, m.world.ways, toysOf(MAPS[id]))]));
    m.tick(inputs);
    if (m.tickCount % 2 === 0) seen = m.snapshot(false);
    cost.push(performance.now() - t0);
    loot = seen.l ?? loot;
    food = seen.f ?? food;
    if (m.tickCount % 2) continue;
    for (const e of seen.e ?? []) {
      if (e.k === 'take') all.get(weaponFromCode(e.w)!)!.taken++;
      else if (e.k === 'act') {
        acts.set(e.s, (acts.get(e.s) ?? 0) + 1);
        all.get(weaponFromCode(e.w)!)!.acts++;
      } else if (e.k === 'kill') {
        kills++;
        const w = as(e.via ?? e.what);
        if (w) all.get(w)![e.by === e.p || e.by < 0 ? 'own' : 'out']++;
      }
    }
  }
}
cost.sort((a, b) => a - b);
console.log(`${played} rounds, ${n} players, ${(kills / played).toFixed(1)} knock-outs a round. A tick: ${(cost.reduce((a, b) => a + b, 0) / cost.length).toFixed(2)} ms, one in a thousand ${cost[Math.floor(cost.length * 0.999)]!.toFixed(1)}, slowest ${cost.at(-1)!.toFixed(1)}`);
console.log('item                    taken  other moments  saw off  saw off its owner');
for (const [id, r] of all) if (id !== 'wing') console.log(`${weapon(id).name.padEnd(22)} ${String(r.taken).padStart(6)} ${String(r.acts).padStart(14)} ${String(r.out).padStart(8)} ${String(r.own).padStart(18)}`);
console.log([...acts].map(([k, v]) => `${k} ${v}`).join('  '));
