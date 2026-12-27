/**
 * What a longer jump changes, on every map: which places can be got to now that could not be before, and whether anybody
 * can get out, get stuck or get inside something. Two different ways of asking, because each misses things:
 *   npm run reach                 a map of every place, walked with the old legs, the new ones, and a panic flap on top
 *   npm run reach -- canal        one map, with every new place listed
 *   npm run reach -- all 200      and that many owls a map pressing everything at random with the real rules
 */
import { TICK_DT } from '../src/shared/constants.ts';
import type { Solid } from '../src/shared/sim/arena.ts';
import { MAP_IDS, MAPS, type MapId } from '../src/shared/sim/chaos/maps.ts';
import { movers, planned } from '../src/shared/sim/chaos/things.ts';
import { footing, outside, OWL_HEIGHT, topOf } from '../src/shared/sim/ground.ts';
import { BUTTON, GRAVITY, JUMP_SPEED, makeBody, stepBody, type MoveEnv } from '../src/shared/sim/movement.ts';
import { type Legs, Nav } from '../src/shared/sim/nav.ts';
import { makeRng } from '../src/shared/sim/rng.ts';

const [which = 'all', monkeys = '0'] = process.argv.slice(2);
const ids = which === 'all' ? MAP_IDS : [which as MapId];

/** The tallest box somebody can get on to, tried and not reasoned. */
function tallest(flap: boolean): number {
  let best = 0;
  for (let h = 1; h < 4; h += 0.02) {
    const env: MoveEnv = { solids: [{ kind: 'rect', prop: 'planter', x: 5, y: 0, w: 60, d: 10, h }], gravity: GRAVITY, open: true, size: { w: 90, d: 40 }, flap: true };
    for (const start of [3.6, 3.9, 4.2, 4.5]) {
      const b = makeBody(start, 5, 0);
      let spent = false;
      for (let i = 0; i < 70; i++) {
        const go = flap && !spent && i > 4 && b.vz <= 0.4;
        if (go) spent = true;
        stepBody(b, { x: 1, y: 0, dash: false, buttons: i === 0 || go ? BUTTON.jump : 0 }, TICK_DT, env);
      }
      if (Math.abs(b.z - h) < 1e-6) best = Math.max(best, h);
    }
  }
  return best;
}
const [once, twice] = [tallest(false), tallest(true)];
console.log(`onto a box: ${once.toFixed(2)} tiles with one jump at ${JUMP_SPEED}, ${twice.toFixed(2)} with a flap`);
const WAS: Legs = { up: 1.6, across: 6, gap: 3.4 };
const NOW: Legs = { up: once, across: 8, gap: 4.4 };
const FLAP: Legs = { up: twice, across: 12, gap: 6.2 };

for (const id of ids) {
  const map = MAPS[id];
  const solids = planned(map.layout);
  const [hx, hy, hz = 0] = map.spawns[0]!;
  const got = (legs: Legs) => {
    const nav = new Nav(solids, map.layout, map, undefined, legs);
    const from = new Set<string>();
    for (const p of nav.spots) if (nav.far([hx, hy, hz], [p[0], p[1], p[2]]) < Infinity) from.add(p.join());
    return { nav, from };
  };
  const [was, now, flap] = [got(WAS), got(NOW), got(FLAP)];
  const all = was.nav.spots;
  const fresh = (a: Set<string>, b: Set<string>) => all.filter((p) => b.has(p.join()) && !a.has(p.join()));
  const what = (list: typeof all) => {
    const by = new Map<string, number>();
    for (const p of list) {
      const on = footing(solids, p[0], p[1], p[2] + 0.05).on;
      const put = map.layout.find((q) => on && Math.abs(q.x - (on.kind === 'rect' ? on.x + on.w / 2 : on.x)) < 0.01 && Math.abs(q.y - (on.kind === 'rect' ? on.y + on.d / 2 : on.y)) < 0.01);
      const key = `${put ? (put.look ?? put.kind) : 'ground'} at ${p[2].toFixed(1)}`;
      by.set(key, (by.get(key) ?? 0) + 1);
    }
    return [...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`);
  };
  // Leaving is the same question the other way round.
  const stuck = all.filter((p) => flap.from.has(p.join()) && now.nav.far([p[0], p[1], p[2]], [hx, hy, hz]) === Infinity);
  const [a, b] = [what(fresh(was.from, now.from)), what(fresh(now.from, flap.from))];
  console.log(`\n${map.name}: ${all.length} places, ${was.from.size} walked to before, ${now.from.size} now, ${flap.from.size} with a flap. Cannot be left: ${stuck.length}`);
  console.log(`  a jump adds: ${(which === 'all' ? a.slice(0, 6) : a).join(', ') || 'nothing'}`);
  console.log(`  a flap adds: ${(which === 'all' ? b.slice(0, 6) : b).join(', ') || 'nothing'}`);

  if (!Number(monkeys)) continue;
  const rng = makeRng(99);
  const trouble = new Map<string, number>();
  let highest = 0;
  for (let k = 0; k < Number(monkeys); k++) {
    const [x, y, z = 0] = map.spawns[k % map.spawns.length]!;
    const b = makeBody(x, y);
    b.z = b.floor = z;
    let [a, still, px, py] = [rng() * 7, 0, x, y];
    for (let i = 0; i < 900; i++) {
      if (i % 20 === 0) a += (rng() - 0.5) * 3;
      const env: MoveEnv = { solids: map.tall ? [...solids, ...movers(map.layout, i)] : solids, gravity: GRAVITY, open: true, size: map, flap: true, tick: i, ...(map.gigs?.rides ? { rides: map.gigs.rides } : {}) };
      stepBody(b, { x: Math.cos(a), y: Math.sin(a), dash: rng() < 0.02, buttons: rng() < 0.45 ? BUTTON.jump : 0 }, TICK_DT, env);
      highest = Math.max(highest, b.z);
      const say = (s: string) => trouble.set(s, (trouble.get(s) ?? 0) + 1);
      if (b.x < 0 || b.y < 0 || b.x > map.w || b.y > map.d || !Number.isFinite(b.x + b.y + b.z)) say(`out at ${b.x.toFixed(0)},${b.y.toFixed(0)}`);
      const inside = solids.find((q: Solid) => !q.pit && q.kind === 'rect' && outside(q, b.x, b.y) === 0 && Math.min(b.x - q.x, q.x + q.w - b.x, b.y - q.y, q.y + q.d - b.y) > 0.05 && b.z < topOf(q, b.x, b.y) - 0.35 && b.z + OWL_HEIGHT > (q.z ?? 0) + 0.2);
      if (inside) say(`inside something at ${b.x.toFixed(0)},${b.y.toFixed(0)},${b.z.toFixed(1)}`);
      if (b.z < -1.5) { b.z = b.floor = z; b.x = x; b.y = y; b.vz = b.vx = b.vy = 0; }
      if (i % 30 === 0) {
        still = Math.hypot(b.x - px, b.y - py) < 0.25 ? still + 1 : 0;
        [px, py] = [b.x, b.y];
        if (still === 8) say(`stuck at ${b.x.toFixed(1)},${b.y.toFixed(1)},${b.z.toFixed(1)}`);
      }
    }
  }
  console.log(`  ${monkeys} owls pressing everything for 30 seconds: highest ${highest.toFixed(1)}, trouble: ${[...trouble].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} x${n}`).join(', ') || 'none'}`);
}
