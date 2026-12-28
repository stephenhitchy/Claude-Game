/**
 * Free-for-all, played by computer players that go looking for each other, and everything about it that can be counted.
 * It does not say whether anybody had a good time.
 *   npx tsx scripts/ffa/bench.ts deadletter players=8 rounds=8 seconds=360 limit=20 json=out.json
 *   also: health= respawn= tipsy= seed= off=pad,pad (platforms left empty) even (every bot the same)
 */
import { writeFileSync } from 'node:fs';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import type { Lying } from '../../src/shared/sim/bot.ts';
import { MAPS, type MapId } from '../../src/shared/sim/chaos/maps.ts';
import { toysOf } from '../../src/shared/sim/chaos/toys.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundSnapshot } from '../../src/shared/sim/round.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';
import { roomAt, ROOMS } from './rooms.ts';

const [id = 'deadletter', ...rest] = process.argv.slice(2);
const arg = (k: string, d: number) => Number(rest.find((r) => r.startsWith(`${k}=`))?.slice(k.length + 1) ?? d);
const text = (k: string) => rest.find((r) => r.startsWith(`${k}=`))?.slice(k.length + 1);
const [players, rounds, seconds, limit, health, respawn, tipsy, seed0] = [arg('players', 8), arg('rounds', 8), arg('seconds', 360), arg('limit', 20), arg('health', 300), arg('respawn', 3), arg('tipsy', 1.3), arg('seed', 1)];
const map = MAPS[id as MapId];
if (rest.includes('nopremium')) Object.assign(map, { pads: map.pads.slice(1) });
const off = text('off')?.split(',').map(Number);
if (off) Object.assign(map, { pads: map.pads.filter((_, i) => !off.includes(i)) });
const rooms = ROOMS[id] ?? [];
const CELL = 0.5;
const [cols, rows] = [Math.ceil(map.w / CELL), Math.ceil(map.d / CELL)];
const grid = () => new Array<number>(cols * rows).fill(0);
const levels = (z: number) => (z < 4.2 ? 0 : z < 6.6 ? 1 : 2);
const heat = { stay: [grid(), grid(), grid()], died: [grid(), grid(), grid()], shot: [grid(), grid(), grid()] };
const cell = (x: number, y: number) => Math.min(rows - 1, Math.max(0, Math.floor(y / CELL))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / CELL)));

const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
const mean = (l: readonly number[]) => (l.length ? sum(l) / l.length : NaN);
const at = (l: readonly number[], p: number) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))]! : NaN; };
const bump = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);

const all = {
  first: [] as number[], sight: [] as number[], gaps: [] as number[], arm: [] as number[], armed: 0, lives: 0, quick: 0, quickAll: 0, camped: 0,
  spawnNear: [] as number[], spawnSeen: 0, spawns: 0, openNear: [] as number[], openSeen: 0, opens: 0, toFight: [] as number[],
  kills: 0, own: 0, nobody: 0, edge: 0, world: 0, assists: 0, minutes: 0, searching: 0, alive: 0, lonely: 0, dull: 0, climbs: 0, lifts: 0,
  full: 0, padTime: 0, dealt: 0, swings: 0, hits: 0, bare: 0, healed: 0,
  length: [] as number[], reached: 0, sudden: 0, top: [] as number[], bottom: [] as number[], margin: [] as number[], leads: [] as number[], streak: [] as number[],
};
const hurtBy = new Map<string, number>(), held = new Map<string, number>();
const [stay, pads, heals, by, whys, moods, routes, killsIn, deathsIn, startsAt, backsAt, levers] = Array.from({ length: 12 }, () => new Map<string, number>());

for (let n = 0; n < rounds; n++) {
  const seed = seed0 * 1000 + n * 7919 + players;
  const rng = makeRng(seed ^ 0xb07);
  const round = new FreeForAll({ seconds, limit, slots: Array.from({ length: players }, (_, i) => i), seed, map: id as MapId, humor: 'clean', rules: { health, respawn, damage: arg('hits', 1), ...(text('wing') ? { wing: arg('wing', 9) } : {}), ...(text('ammo') ? { ammo: arg('ammo', 1) } : {}), ...(text('ban') ? { off: text('ban')!.split(',') as 'pan'[] } : {}), ...(text('refill') ? { refill: arg('refill', 18) } : {}), ...(text('supply') ? { supply: text('supply') as 'generous' } : {}) } });
  const { world } = round;
  const about = (x: number, y: number) => world.underfoot(x, y);
  const look = (a: readonly [number, number, number], b: readonly [number, number, number]) => sees(about, a, b);
  const bots = Array.from({ length: players }, (_, i) => new Hunter(i, look, rng, tipsy));
  const good = map.pads.map(([x, y, z = 0]) => [x, y, z + 0.2] as const);
  for (const b of bots) b.pads = good;
  const toys = toysOf(map);
  let snap: RoundSnapshot = round.snapshot(true);
  const me = Array.from({ length: players }, () => ({ born: 0, armed: false, hitAt: -1, inFight: false, room: '', level: 0, dead: false, firstHit: false }));
  const spot = (x: number, y: number) => String(map.spawns.findIndex((s) => Math.hypot(s[0] - x, s[1] - y) < 0.6));
  const near = (i: number) => {
    const b = world.fighters.get(i)!.body;
    let [d, seen] = [99, false];
    for (const o of world.living()) if (o.slot !== i) {
      d = Math.min(d, Math.hypot(o.body.x - b.x, o.body.y - b.y, o.body.z - b.z));
      seen ||= look([b.x, b.y, b.z + EYES], [o.body.x, o.body.y, o.body.z + EYES]);
    }
    return [d, seen] as const;
  };
  if (players > 1) for (let i = 0; i < players; i++) {
    const [d, seen] = near(i);
    all.openNear.push(d);
    all.opens++;
    if (seen) all.openSeen++;
    const b = world.fighters.get(i)!.body;
    bump(startsAt, spot(b.x, b.y));
  }
  let [first, sight, lead, leads] = [-1, -1, -1, 0];
  let heldPads = world.supply.pads.map((p) => p.thing);
  while (!round.over) {
    const gear: Lying[] = [];
    for (const t of world.things.values()) if (t.spec.weapon && t.held < 0 && t.fuse <= 0 && t.z < t.floor + 0.6) gear.push([t.x, t.y, t.z]);
    const inputs = new Map<number, Input>();
    for (const b of bots) inputs.set((b as unknown as { slot: number }).slot, b.think(snap, [], TICK_DT, gear, world.ways, toys));
    round.tick(inputs);
    const t = round.tickCount * TICK_DT;
    snap = { ...round.snapshot(false) };
    world.supply.pads.forEach((p, i) => { if (heldPads[i]! >= 0 && p.thing < 0) bump(pads, String(i)); });
    heldPads = world.supply.pads.map((p) => p.thing);
    all.padTime += heldPads.length;
    all.full += heldPads.filter((x) => x >= 0).length;
    for (const e of snap.e ?? []) {
      if (e.k === 'hit' && e.by >= 0 && e.by !== e.p) {
        if (first < 0) first = t;
        const w = world.fighters.get(e.by)?.hand?.id ?? 'wing';
        bump(hurtBy, e.w !== undefined || e.m === 'slap' || e.m === 'clang' || e.m === 'crack' ? w : `${w}*`, e.d);
        for (const i of [e.p, e.by]) {
          const m = me[i]!;
          if (!m.inFight && m.hitAt >= 0) all.gaps.push(t - m.hitAt);
          if (!m.firstHit) [m.firstHit] = [(all.toFight.push(t - m.born), true)];
          Object.assign(m, { hitAt: t, inFight: true });
        }
        const s = world.fighters.get(e.by);
        if (s) heat.shot[levels(s.body.z)]![cell(s.body.x, s.body.y)]!++;
      } else if (e.k === 'ate') bump(heals, String(map.food.findIndex(([x, y, z = 0]) => Math.hypot(x - e.x / 100, y - e.y / 100) < 0.7 && Math.abs(z - e.z / 100) < 1)));
      else if (e.k === 'gig' && e.id === 'lever') bump(levers, map.layout[e.n!]?.pulls ?? '?');
      else if (e.k === 'kill') {
        const v = world.fighters.get(e.p)!;
        const m = me[e.p]!;
        const r = round.rulings.at(-1)!;
        all.lives++;
        bump(whys, r.why);
        if (e.by === e.p) all.own++;
        else if (e.by < 0) all.nobody++;
        else {
          all.kills++;
          const k = world.fighters.get(e.by)!;
          bump(killsIn, roomAt(rooms, k.body.x, k.body.y, k.body.z));
          if (e.what === 'edge') all.edge++;
        }
        all.assists += e.with?.length ?? 0;
        bump(by, e.via ? `${e.what} (${e.via})` : e.what);
        bump(deathsIn, roomAt(rooms, v.body.x, v.body.y, Math.max(0, v.body.z)));
        heat.died[levels(v.body.z)]![cell(v.body.x, v.body.y)]!++;
        if (t - m.born < 5 && m.born > 0) all.quick++;
        if (m.born > 0) all.quickAll++;
        m.dead = true;
      } else if (e.k === 'back') {
        const m = me[e.p]!;
        const b = world.fighters.get(e.p)!.body;
        Object.assign(m, { born: t, armed: false, inFight: false, hitAt: -1, dead: false, firstHit: false, room: '', level: levels(b.z) });
        bots[e.p]!; bump(backsAt, spot(b.x, b.y));
        const [d, seen] = near(e.p);
        all.spawnNear.push(d);
        all.spawns++;
        if (seen) all.spawnSeen++;
      }
    }
    for (const f of world.fighters.values()) {
      const m = me[f.slot]!;
      if (f.dead > 0 || f.plunge > 0) continue;
      const b = f.body;
      const bot = bots[f.slot]!;
      all.alive += TICK_DT;
      if (bot.mood === 'patrol' || bot.mood === 'noise') all.searching += TICK_DT;
      if (bot.lonely > 0) all.lonely += TICK_DT;
      else if (sight < 0) sight = t;
      bump(moods, bot.mood, TICK_DT);
      bump(held, f.hand?.id ?? 'wing', TICK_DT);
      if (!f.hand) all.bare += TICK_DT;
      if (m.inFight && t - m.hitAt > 3) m.inFight = false;
      if (t - Math.max(m.hitAt, m.born) > 10) all.dull += TICK_DT;
      if (!m.armed && f.hand) [m.armed] = [(all.arm.push(t - m.born), all.armed++, true)];
      const r = roomAt(rooms, b.x, b.y, b.z);
      if (round.tickCount % 3 === 0) heat.stay[levels(b.z)]![cell(b.x, b.y)]!++;
      bump(stay, r, TICK_DT);
      if (r !== m.room && r !== 'air' && r !== 'gone') {
        if (m.room) bump(routes, [m.room, r].sort().join(' - '));
        m.room = r;
      }
      const l = levels(b.z);
      if (l !== m.level && Math.abs(b.vz) < 3 && b.stun <= 0) {
        if (l > m.level) all.climbs++;
        if (l > m.level && Math.abs(b.x - 14.7) < 1.4 && Math.abs(b.y - 1.9) < 1.4) all.lifts++;
        m.level = l;
      }
    }
    const l = round.leaders;
    if (l.length === 1 && l[0] !== lead) { if (lead >= 0) leads++; lead = l[0]!; }
  }
  const scores = round.scores();
  for (const f of world.fighters.values()) [all.dealt, all.swings, all.hits, all.healed] = [all.dealt + f.stats.dealt, all.swings + f.stats.swings, all.hits + f.stats.hits, all.healed + f.stats.eaten];
  all.first.push(first < 0 ? seconds : first);
  all.sight.push(sight < 0 ? seconds : sight);
  all.length.push(round.tickCount / TICK_HZ);
  if (scores[0]!.score >= limit) all.reached++;
  if (round.sudden) all.sudden++;
  all.top.push(scores[0]!.score);
  all.bottom.push(scores.at(-1)!.score);
  all.margin.push(scores[0]!.score - (scores[1]?.score ?? 0));
  all.leads.push(leads);
  all.world += sum(scores.map((s) => s.world ?? 0));
  all.streak.push(Math.max(...scores.map((s) => s.streak ?? 0)));
  all.minutes += (round.tickCount / TICK_HZ / 60) * players;
}

const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const pc = (a: number, b: number) => `${Math.round((a / Math.max(1e-9, b)) * 100)}%`;
const top = (m: Map<string, number>, n = 12, of = sum([...m.values()])) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${pc(v, of)}`).join(', ');
const deaths = all.lives;
console.log(`${map.name}, ${players} players, ${rounds} rounds of up to ${seconds}s, first to ${limit}, ${health} health`);
console.log(`  first sight ${f1(mean(all.sight))}s, first blow ${f1(mean(all.first))}s (worst ${f1(Math.max(...all.first))}); between fights ${f1(at(all.gaps, 0.5))}s, 9 in 10 under ${f1(at(all.gaps, 0.9))}s`);
console.log(`  eliminations a player a minute ${(all.kills / all.minutes).toFixed(2)}; match ${f1(mean(all.length) / 60)} min, limit reached ${all.reached}/${rounds}, sudden death ${all.sudden}; winner ${f1(mean(all.top))}, last ${f1(mean(all.bottom))}, won by ${f1(mean(all.margin))}, ${f1(mean(all.leads))} changes of leader`);
console.log(`  searching ${pc(all.searching, all.alive)}, nobody in sight ${pc(all.lonely, all.alive)}, ten seconds and more with nothing happening ${pc(all.dull, all.alive)}`);
console.log(`  weapon in ${f1(at(all.arm, 0.5))}s (9 in 10 under ${f1(at(all.arm, 0.9))}s), by ${pc(all.armed, deaths + players * rounds)} of lives; dead within 5s of coming back ${pc(all.quick, all.quickAll)}`);
console.log(`  first places: nearest other ${f1(mean(all.openNear))}, in sight of somebody ${pc(all.openSeen, all.opens)}; coming back: nearest ${f1(mean(all.spawnNear))} (1 in 10 under ${f1(at(all.spawnNear, 0.1))}), in sight ${pc(all.spawnSeen, all.spawns)}; to first blow either way ${f1(at(all.toFight, 0.5))}s`);
console.log(`  by the building ${pc(all.world, all.kills)}, over an edge ${pc(all.edge, all.kills)}, own doing ${pc(all.own, deaths)}, nobody's ${pc(all.nobody, deaths)}, assists ${(all.assists / Math.max(1, all.kills)).toFixed(2)} each; decided by: ${top(whys)}`);
console.log(`  damage a player a minute ${Math.round(all.dealt / all.minutes)}, healed ${Math.round(all.healed / all.minutes)}, on target ${pc(all.hits, all.swings)} of ${(all.swings / all.minutes).toFixed(0)} a minute; ${(sum([...pads.values()]) / all.minutes).toFixed(1)} weapons taken a minute each, platforms full ${pc(all.full, all.padTime)} of the time; bare wings ${pc(all.bare, all.alive)} of the time; holding ${top(held, 9)}; damage by ${top(hurtBy, 9)}`);
console.log(`  up a floor ${(all.climbs / all.minutes).toFixed(2)} times a player a minute (${all.lifts} by lift); levers ${[...levers].map(([k, v]) => `${k} ${(v / rounds).toFixed(1)}`).join(', ')} a match`);
console.log(`  doing: ${top(moods)}`);
if (rooms.length) {
  console.log(`  rooms: ${top(stay, 16)}`);
  console.log(`  kills from / deaths in: ${rooms.map((r) => `${r.id} ${killsIn.get(r.id) ?? 0}/${deathsIn.get(r.id) ?? 0}`).join(', ')}`);
  console.log(`  ways: ${top(routes, 14)}`);
}
console.log(`  platforms: ${top(pads)}; heals: ${top(heals)}`);
console.log(`  finished by: ${top(by, 14)}`);
const json = text('json');
if (json) writeFileSync(json, JSON.stringify({ id, players, rounds, seconds, limit, w: map.w, d: map.d, cell: CELL, cols, rows, heat, all, maps: Object.fromEntries(Object.entries({ stay, pads, heals, by, whys, moods, routes, killsIn, deathsIn, startsAt, backsAt, levers }).map(([k, m]) => [k, Object.fromEntries(m)])) }));
