/**
 * What the machines in Dead Letter are fair about, on the rules and not in a match: who can get out from under the load and
 * how fast they have to be, what each lever can see, what the load hides once it is down, and how far a turned belt takes somebody.
 *   npx tsx scripts/ffa/building.ts
 */
import { LOAD_SIZE } from '../../src/shared/sim/chaos/cargo.ts';
import { C, F, M, S } from '../../src/shared/sim/chaos/deadletter.ts';
import { Chase } from '../../src/client/render3d/chase.ts';
import { footing, opaque } from '../../src/shared/sim/ground.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';
import { on, wait } from '../film/yard.ts';
import type { Street } from '../../tests/helpers/street.ts';

const [LX, LY] = [17.5, 15.45];
const empty = (set: (s: Street) => void = () => {}): Street => on('deadletter', 1, set, {})().street;
const base = empty();
/** Everywhere to stand in the Well, half a tile apart. */
const spots: Array<[number, number, number]> = [];
for (let x = 12.75; x < 22.5; x += 0.5) for (let y = 12.75; y < 17.5; y += 0.5) {
  const z = base.w.floorAt(x, y, 1.9);
  if (z > 0.6 && z < 1.3 && base.w.clear(x, y, 0.38, z)) spots.push([x, y, z]);
}
const beneath = spots.filter(([x, y]) => Math.abs(x - LX) < LOAD_SIZE.w / 2 && Math.abs(y - LY) < LOAD_SIZE.d / 2);

console.log(`THE LOAD. ${beneath.length} places to be standing under it. Running from the moment they notice, whichever way is best:`);
for (const late of [0.5, 0.7, 0.8, 0.9, 1, 1.1, 1.2]) for (const dash of [false, true]) {
  let safe = 0;
  for (const [x, y, z] of beneath) {
    let out = false;
    for (let k = 0; k < 8 && !out; k++) {
      const a = (k * Math.PI) / 4;
      const { street: s, inputs } = on('deadletter', 1, (q) => { q.put(0, x, y, 100, z); q.w.machines.cargo!.pull('load', -1); }, { 0: [wait(late), (_me, t) => ({ x: Math.cos(a), y: Math.sin(a), dash: dash && t < 0.1 })] })();
      for (let i = 0; i < 48; i++) s.run(1 / 30, () => inputs());
      out = !s.of('hit').some((e) => e.p === 0 && e.d > 60);
    }
    safe += Number(out);
  }
  console.log(`   notices after ${late.toFixed(1)} s, ${dash ? 'dashes' : 'runs  '}   ${Math.round((100 * safe) / beneath.length)}% get out`);
}

const LEVERS: Array<[string, number, number, number]> = [['the load, from the crane walk', 21.4, 12.2, C], ['the load, from the hall', 14.6, 20.9, F]];
const see = (s: Street, a: readonly number[], b: readonly number[]) => sees((x, y) => s.w.underfoot(x, y), [a[0]!, a[1]!, a[2]! + EYES], [b[0]!, b[1]!, b[2]! + EYES]);
/** The same from the camera behind them, looking at the middle of it and a good way down, as somebody holding a mouse would. */
const lens = (a: readonly number[], b: readonly number[], pitch: number): boolean => {
  const { solids } = base.w;
  const e = new Chase().update(1 / 60, { x: a[0]!, y: a[1]!, z: a[2]!, vx: 0, vy: 0, dead: 0, ground: a[2]! }, Math.atan2(LY - a[1]!, LX - a[0]!), pitch, 7.8, (x, y, z) => opaque(solids, x, y, z), (x, y, z) => footing(solids, x, y, z).z, false);
  for (let k = 0.02; k < 0.97; k += 0.02) if (opaque(solids, e.x + (b[0]! - e.x) * k, e.y + (b[1]! - e.y) * k, e.z + (b[2]! + 0.6 - e.z) * k, 0)) return false;
  return true;
};
console.log('\nWHAT A LEVER CAN SEE. Their owl\'s own eyes, then the camera behind them at its best of three tilts:');
for (const [name, x, y, z] of LEVERS) console.log(`   ${name.padEnd(32)} ${Math.round((100 * beneath.filter((p) => see(base, [x, y, z], p)).length) / beneath.length)}% of the places under the load, ${Math.round((100 * spots.filter((p) => see(base, [x, y, z], p)).length) / spots.length)}% of the Well. Camera: ${Math.max(...[0.26, 0.6, 1].map((t) => Math.round((100 * beneath.filter((p) => lens([x, y, z], p, t)).length) / beneath.length)))}% of the places under the load`);
{
  const belt: Array<[number, number, number]> = [];
  for (let x = 10.75; x < 24.5; x += 0.5) for (let y = 10.75; y < 19.5; y += 0.5) { const f = base.w.floorAt(x, y, 2.4); if (Math.abs(f - S) < 0.05 && base.w.clear(x, y, 0.38, f)) belt.push([x, y, f]); }
  for (const [name, x, y, z] of [['the belts, from Control', 15.4, 7.2, M], ['the belts, from the hall', 25.9, 18.3, F]] as const) console.log(`   ${name.padEnd(32)} ${Math.round((100 * belt.filter((p) => see(base, [x, y, z], p)).length) / belt.length)}% of the belts`);
}

const down = empty((s) => { s.w.machines.cargo!.pull('load', -1); });
down.run(2.2);
const free = spots.filter(([x, y, z]) => down.w.clear(x, y, 0.38, z));
const from: Array<[string, Array<[number, number, number]>]> = [['the hall floor', []], ['the sorter', []], ['the west gallery', []], ['the east gallery', []], ['Control', []], ['the crane walk', []]];
for (let x = 0.75; x < 33; x += 1) for (let y = 0.75; y < 24; y += 1) for (const top of [2.5, 6, 8.2]) {
  const z = base.w.floorAt(x, y, top);
  if (!base.w.clear(x, y, 0.38, z)) continue;
  const i = Math.abs(z - F) < 0.05 && x > 8 && x < 27 && y > 8 ? 0 : Math.abs(z - S) < 0.05 ? 1 : Math.abs(z - M) < 0.05 && y > 7.7 && x < 8.2 ? 2 : Math.abs(z - M) < 0.05 && x > 22.5 && y > 7.7 ? 3 : Math.abs(z - M) < 0.05 && y < 7.8 && x > 8 && x < 22.5 ? 4 : Math.abs(z - C) < 0.05 ? 5 : -1;
  if (i >= 0 && !from[i]![1].some((p) => p[0] === x && p[1] === y)) from[i]![1].push([x, y, z]);
}
console.log('\nTHE LOAD AS SOMETHING TO HIDE BEHIND. Lines between everywhere in the Well and everywhere in...');
for (const [name, list] of from) {
  let [open, shut] = [0, 0];
  for (const a of list) for (const b of free) { if (see(base, a, b)) { open++; if (!see(down, a, b)) shut++; } }
  console.log(`   ${name.padEnd(18)} ${String(Math.round((100 * open) / (list.length * free.length))).padStart(3)}% are open with it up. Down, it shuts ${open ? Math.round((100 * shut) / open) : 0}% of those`);
}
{
  let [open, shut] = [0, 0];
  for (const a of free) for (const b of free) if (a !== b && see(base, a, b)) { open++; if (!see(down, a, b)) shut++; }
  console.log(`   the Well itself    ${String(Math.round((100 * open) / (free.length * (free.length - 1)))).padStart(3)}% are open with it up. Down, it shuts ${Math.round((100 * shut) / open)}% of those`);
}

console.log('\nTHE BELT, TURNED ROUND. Somebody standing still on it, three seconds after the lever:');
for (const [name, x, y] of [['north side', 17, 12.1], ['south side', 20, 18.6], ['east side', 23.5, 13.5], ['west side', 11.5, 15.5]] as const) {
  const ends = [true, false].map((pull) => { const s = empty((q) => { q.put(0, x, y, 100, S); }); if (pull) s.w.machines.works.pull('sorter', -1); s.run(3); return { ...s.owl(0).body }; });
  console.log(`   ${name.padEnd(12)} ends ${Math.hypot(ends[0]!.x - ends[1]!.x, ends[0]!.y - ends[1]!.y).toFixed(1)} tiles from where it would have been`);
}
