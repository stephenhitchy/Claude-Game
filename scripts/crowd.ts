/**
 * Rounds between computer players, counted: how far apart people are, how long
 * until something happens, which floors they use, whether anywhere is too good
 * a place to stand, and what a tick costs.
 *   tsx scripts/crowd.ts district 8 [rounds]
 */
import { Bot, type Lying } from '../src/shared/sim/bot.ts';
import { TICK_DT, TICK_HZ } from '../src/shared/constants.ts';
import { MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../src/shared/sim/chaos/toys.ts';
import { Mayhem } from '../src/shared/sim/mayhem.ts';
import { makeRng } from '../src/shared/sim/rng.ts';

const [id = 'district', people = '8', rounds = '8'] = process.argv.slice(2);
const map = MAPS[id as MapId];
const n = Number(people);
const SECONDS = 120;
const whats = new Map<string, number>();
const sum = { ticks: 0, alone: 0, air: 0, out: 0, kills: 0, edge: 0, hits: 0, eats: 0, rings: 0, coins: 0, picks: 0 };
const firsts: number[] = [];
const cost: number[] = [];
const floors = new Map<number, number>();
const where = new Map<string, { time: number; kills: number; deaths: number }>();
for (let seed = 1; seed <= Number(rounds); seed++) {
  const slots = Array.from({ length: n }, (_, i) => i);
  const m = new Mayhem({ seconds: SECONDS, slots, seed: seed * 7, map: map.id, humor: 'clean' });
  const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
  let seen = m.snapshot(true);
  let loot = seen.l ?? [];
  let food = seen.f ?? [];
  const first = new Map<number, number>();
  while (!m.over) {
    const gear: Lying[] = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.held < 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
    const inputs = new Map(bots.map((b, i) => [i, b.think({ ...seen, f: food } as never, loot, TICK_DT, gear, m.world.ways, toysOf(m.world.map))]));
    const t0 = performance.now();
    m.tick(inputs);
    if (m.tickCount % 2 === 0) seen = m.snapshot(false);
    cost.push(performance.now() - t0);
    loot = seen.l ?? loot;
    food = seen.f ?? food;
    const up = [...m.world.fighters.values()];
    const spot = (f: (typeof up)[number]) => {
      const key = `${Math.floor(f.body.x / 4) * 4},${Math.floor(f.body.y / 4) * 4},${f.body.floor > 4.4 ? 2 : f.body.floor > 2 ? 1 : 0}`;
      if (!where.has(key)) where.set(key, { time: 0, kills: 0, deaths: 0 });
      return where.get(key)!;
    };
    if (m.tickCount % 2 === 0) for (const e of seen.e ?? []) {
      if (e.k === 'hit' && e.by >= 0 && e.by !== e.p) {
        sum.hits++;
        for (const s of [e.p, e.by]) if (!first.has(s)) first.set(s, m.tickCount / TICK_HZ);
      } else if (e.k === 'kill') {
        sum.kills++;
        whats.set(e.what, (whats.get(e.what) ?? 0) + 1);
        if (e.what === 'edge') sum.edge++;
        spot(m.world.fighters.get(e.p)!).deaths++;
        if (e.by >= 0 && e.by !== e.p) spot(m.world.fighters.get(e.by)!).kills++;
      } else if (e.k === 'ate') sum.eats++;
      else if (e.k === 'capture') sum.rings++;
      else if (e.k === 'grab') sum.coins++;
      else if (e.k === 'take') sum.picks++;
    }
    for (const f of up) {
      sum.ticks++;
      if (f.dead > 0) { sum.out++; continue; }
      const b = f.body;
      const near = Math.min(...up.filter((o) => o !== f && o.dead <= 0).map((o) => Math.hypot(o.body.x - b.x, o.body.y - b.y, (o.body.z - b.z) * 1.5)));
      if (near > 8) sum.alone++;
      if (b.z > b.floor + 0.05) sum.air++;
      const level = Math.round(b.floor / 1.2) * 1.2;
      floors.set(level, (floors.get(level) ?? 0) + 1);
      spot(f).time++;
    }
  }
  firsts.push(...first.values());
}
const minutes = (Number(rounds) * SECONDS) / 60;
const pc = (a: number, b = sum.ticks) => `${((a / b) * 100).toFixed(0)}%`;
cost.sort((a, b) => a - b);
firsts.sort((a, b) => a - b);
console.log(`${map.name}, ${n} players, ${rounds} rounds of ${SECONDS} s`);
console.log(`  a minute each: ${(sum.kills / minutes / n).toFixed(2)} knock-outs, ${(sum.hits / minutes / n).toFixed(1)} hits, ${(sum.eats / minutes / n).toFixed(1)} meals, ${(sum.picks / minutes / n).toFixed(1)} weapons, ${(sum.coins / minutes / n).toFixed(1)} coins. Rings a round ${(sum.rings / Number(rounds)).toFixed(1)}`);
console.log(`  over the edge ${pc(sum.edge, sum.kills)}, out ${pc(sum.out)}, in the air ${pc(sum.air)}, nobody within 8 tiles ${pc(sum.alone)}`);
console.log(`  first blow after ${firsts[Math.floor(firsts.length / 2)]?.toFixed(1)} s (nine in ten by ${firsts[Math.floor(firsts.length * 0.9)]?.toFixed(1)} s)`);
const all = [...floors.values()].reduce((a, b) => a + b, 0);
console.log(`  floors: ${[...floors].sort((a, b) => a[0] - b[0]).filter(([, k]) => k / all > 0.005).map(([z, k]) => `${z.toFixed(1)} ${pc(k, all)}`).join(', ')}`);
// Somewhere that wins more than it loses, and where people spend real time, is somewhere to look at.
const good = [...where].filter(([, w]) => w.time > all * 0.015 && w.kills >= 4).map(([k, w]) => ({ k, ...w, odds: w.kills / Math.max(1, w.deaths) })).sort((a, b) => b.odds - a.odds).slice(0, 5);
console.log(`  best places to stand: ${good.map((g) => `${g.k} (${g.kills} for ${g.deaths}, ${pc(g.time, all)} of the time)`).join('; ')}`);
console.log(`  a tick ${(cost.reduce((a, b) => a + b, 0) / cost.length).toFixed(3)} ms, 99 in 100 under ${cost[Math.floor(cost.length * 0.99)]!.toFixed(2)}, worst ${cost.at(-1)!.toFixed(1)}`);
console.log(`  by: ${[...whats].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
