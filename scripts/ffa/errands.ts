/**
 * Somebody on their own, sent from every place people arrive to every platform in turn, on foot and for real. How long it takes,
 * and whether they get it when they are there. A platform that looks reachable on paper and is not shows up here.
 *   npx tsx scripts/ffa/errands.ts deadletter both
 */
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { type ShelfId, trialRules } from '../../src/shared/sim/ffa/trials.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { roomAt, ROOMS } from './rooms.ts';

const [id = 'deadletter', shelves = 'both'] = process.argv.slice(2) as [MapId, ShelfId];
const { map } = new FreeForAll({ slots: [0], seed: 1, map: id, shelves }).world;
const took: number[][] = map.pads.map(() => []);
const lost: string[] = [];
let boxes = 0;
for (const [n, [x, y, z = 0]] of map.spawns.entries()) map.pads.forEach((_, i) => {
  const round = new FreeForAll({ seconds: 360, slots: [0], seed: 1 + n * 97, map: id, shelves, humor: 'clean', rules: trialRules('well') });
  const { world } = round;
  world.supply.idle = true;
  const pad = world.supply.pads[i]!;
  const f = world.fighters.get(0)!;
  world.supply.fill(pad, i, 'bat');
  Object.assign(f.body, { x, y, z, vx: 0, vy: 0, vz: 0 });
  const bot = new Hunter(0, () => false, makeRng(9 + n), 1);
  for (let t = 0; t < 25 * TICK_HZ; t++) {
    round.tick(new Map([[0, bot.think(round.snapshot(true), [], TICK_DT, [[pad.x, pad.y, pad.z]], world.ways)]]));
    if (f.hand) return void took[i]!.push(t / TICK_HZ);
  }
  if (f.carry >= 0) boxes++;
  lost.push(`   from ${n} (${roomAt(ROOMS[id] ?? [], x, y, z + 0.1)}) to ${roomAt(ROOMS[id] ?? [], pad.x, pad.y, pad.z)}: was at ${f.body.x.toFixed(1)}, ${f.body.y.toFixed(1)}, ${f.body.z.toFixed(1)}${f.carry >= 0 ? ', with a box over its head' : ''}`);
});
took.forEach((l, i) => {
  const s = [...l].sort((a, b) => a - b);
  const p = map.pads[i]!;
  console.log(`${i ? '    ' : 'gold'} ${roomAt(ROOMS[id] ?? [], p[0], p[1], (p[2] ?? 0) + 0.1).padEnd(8)} got there from ${s.length} of ${map.spawns.length}, ${s[0]?.toFixed(1)} to ${s.at(-1)?.toFixed(1)} s, usually ${s[s.length >> 1]?.toFixed(1)}`);
});
console.log(lost.length ? `\nnot in twenty-five seconds, ${lost.length} of ${map.spawns.length * map.pads.length} (${boxes} of them holding something):\n${lost.slice(0, 12).join('\n')}` : '\nnobody was left out');
