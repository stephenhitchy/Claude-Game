/**
 * What there is to fight with, counted over whole rounds between computer players.
 *   npm run arms                          Balanced, 2, 4, 6 and 8 players, four maps
 *   npm run arms -- everywhere 8 3 corner,manor      a supply, players, rounds a map, and which maps
 * It needs nothing but the world, so it also runs on builds from before there was a choice.
 */
import { Bot, type Lying } from '../src/shared/sim/bot.ts';
import { TICK_DT } from '../src/shared/constants.ts';
import { MAYHEM_RULES } from '../src/shared/sim/chaos/settings.ts';
import { MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../src/shared/sim/chaos/toys.ts';
import { weapon, weaponFromCode } from '../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../src/shared/sim/mayhem.ts';
import { makeRng } from '../src/shared/sim/rng.ts';

const [supply = 'balanced', people = '2,4,6,8', rounds = '4', maps = 'corner,strip,yard,manor'] = process.argv.slice(2);
const SECONDS = 120;
for (const n of people.split(',').map(Number)) {
  const s = { rounds: 0, sent: 0, took: 0, left: 0, lying: 0, bare: 0, alive: 0, thrown: 0, kills: 0, hits: 0, twice: 0, near: 0, kinds: 0, held: 0 };
  const used = new Map<string, number>();
  const tiers = new Map<string, number>();
  for (const id of maps.split(',') as MapId[]) for (let seed = 1; seed <= Number(rounds); seed++) {
    const slots = Array.from({ length: n }, (_, i) => i);
    const m = new Mayhem({ seconds: SECONDS, slots, seed: seed * 13, map: id, humor: 'clean', rules: { ...MAYHEM_RULES, supply } as never });
    const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
    let seen = m.snapshot(true);
    let [loot, food] = [seen.l ?? [], seen.f ?? []];
    const last: Array<{ w: number; x: number; y: number }> = [];
    const kinds = new Set<string>();
    let was = new Map<number, number>();
    while (!m.over) {
      const lying = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.flight <= 0 && t.held < 0);
      const gear: Lying[] = lying.filter((t) => t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
      m.tick(new Map(bots.map((b, i) => [i, b.think({ ...seen, f: food } as never, loot, TICK_DT, gear, m.world.ways, toysOf(MAPS[id]))])));
      seen = m.snapshot(false);
      loot = seen.l ?? loot;
      food = seen.f ?? food;
      for (const e of seen.e ?? []) {
        if (e.k === 'drop') {
          s.sent++;
          const w = weaponFromCode(e.w)!;
          tiers.set(weapon(w).rarity, (tiers.get(weapon(w).rarity) ?? 0) + 1);
          if (last.slice(-3).some((l) => l.w === e.w)) s.twice++;
          if (last.some((l) => l.w === e.w && Math.hypot(l.x - e.x, l.y - e.y) < 600)) s.near++;
          last.push({ w: e.w, x: e.x, y: e.y });
          if (last.length > 6) last.shift();
        } else if (e.k === 'take') {
          s.took++;
          kinds.add(weaponFromCode(e.w)!);
        } else if (e.k === 'swing') used.set(weaponFromCode(e.w) ?? 'wing', (used.get(weaponFromCode(e.w) ?? 'wing') ?? 0) + 1);
        else if (e.k === 'hit' && e.by >= 0 && e.by !== e.p) s.hits++;
        else if (e.k === 'kill') s.kills++;
      }
      // Gone, and nobody took it.
      s.left += [...was].filter(([i, ttl]) => ttl < 0.05 && !m.world.things.has(i)).length;
      was = new Map([...m.world.things.values()].filter((t) => t.spec.weapon).map((t) => [t.id, t.ttl]));
      s.lying += lying.length;
      for (const f of m.world.fighters.values()) if (f.dead <= 0) {
        s.alive++;
        if (!f.hand && !f.item) s.bare++;
      }
    }
    s.rounds++;
    s.kinds += kinds.size;
    for (const f of m.world.fighters.values()) s.thrown += f.stats.hurled;
  }
  const r = (v: number) => (v / s.rounds).toFixed(1);
  const pc = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)}%`;
  const swings = [...used.values()].reduce((a, b) => a + b, 0);
  console.log(`${supply}, ${n} players: a round ${r(s.sent)} sent, ${r(s.took)} picked up, ${r(s.left)} nobody wanted; ${(s.lying / s.rounds / (SECONDS * 30)).toFixed(1)} lying about; bare-winged ${pc(s.bare, s.alive)}; ${r(s.kinds)} different ones used; ${r(s.thrown)} bits of street thrown; ${r(s.kills)} knock-outs, ${r(s.hits)} hits`);
  console.log(`   again within three ${pc(s.twice, s.sent)}, near its last place ${pc(s.near, s.sent)}. Sent: ${['common', 'uncommon', 'rare', 'epic', 'legendary'].map((t) => `${t} ${pc(tiers.get(t) ?? 0, s.sent)}`).join(', ')}`);
  console.log(`   used: ${[...used].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v, swings)}`).join(', ')}`);
}
