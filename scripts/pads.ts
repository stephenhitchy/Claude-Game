/**
 * Where on each map a platform could stand: level, clear, off the road, not on anything that moves, and somewhere a pair
 * of legs can get to. It suggests; the lists in `pads.ts` are what counts, and `npm run pads -- check` measures those.
 *   npm run pads -- yard 8          eight places for items on the Scrapyard, spread out, best first
 *   npm run pads -- check           every platform on every map
 */
import { ARENA, type Solid } from '../src/shared/sim/arena.ts';
import { MAP_IDS, MAPS, type MapId, type Spot, type StreetMap } from '../src/shared/sim/chaos/maps.ts';
import { PAD } from '../src/shared/sim/chaos/pads.ts';
import { ChaosWorld } from '../src/shared/sim/chaos/world.ts';
import { CHAOS, MAYHEM_RULES } from '../src/shared/sim/chaos/settings.ts';
import { planned, thingSpec } from '../src/shared/sim/chaos/things.ts';
import { Nav } from '../src/shared/sim/nav.ts';
import { ceiling, footing, outside, standable, topOf } from '../src/shared/sim/ground.ts';

const quiet = { hurt: () => {}, died: () => {}, stolen: () => 0, spill: () => {}, food: () => {}, moved: () => {}, towed: () => {} };
export function survey(map: StreetMap) {
  const bare = { ...map, layout: map.layout.filter((p) => p.look !== 'pad' && p.look !== 'med' && p.fixed) };
  // What is not bolted down only has to be beside it and not on it.
  const loose = map.layout.filter((p) => !p.fixed && !p.size);
  const world = new ChaosWorld(1, CHAOS.party.settings, MAYHEM_RULES, quiet, bare);
  const solids: readonly Solid[] = world.solids;
  const odd = (s: Solid | null) => !!s && (!!s.pit || !!s.spring || !!s.turns || !!s.slip || (s.kind === 'rect' && !!(s.vel || s.gust || s.slow || s.when || s.slope)));
  const moving = bare.layout.filter((p) => p.path || p.gives || p.belt);
  const ways = world.ways;
  /** Why not here, or null. */
  const wrong = (x: number, y: number, z: number, r: number): string | null => {
    if (x < r + 0.3 || y < r + 0.3 || x > map.w - r - 0.25 || y > map.d - r - 0.25) return 'at the edge';
    // Not between the lanes either: a taxi is as wide as its lane.
    const { y0, y1 } = ARENA.road;
    if (!map.shut && z < 1 && y > y0 - r && y < y1 + r) return 'in the road';
    if (!standable(solids, x, y, z, r + (map.away ? 0.22 : 0.04), map)) return 'something in the way';
    for (let i = 0; i <= 12; i++) {
      const [dx, dy] = i ? [Math.cos((i / 12) * 2 * Math.PI) * r, Math.sin((i / 12) * 2 * Math.PI) * r] : [0, 0];
      const f = footing(solids, x + dx, y + dy, z + 0.03, 0, 0.02);
      if (Math.abs(f.z - z) > 0.03) return `not level (${f.z.toFixed(2)} and not ${z})`;
      if (odd(f.on)) return 'the floor does something';
    }
    if (solids.some((s) => s.pit && outside(s, x, y) < r + 0.25)) return 'over a hole';
    if (ceiling(solids, x, y, z, r) < z + 1.75) return 'no headroom';
    if (moving.some((p) => p.size && Math.abs(p.x - x) < p.size.w / 2 + r + 0.25 && Math.abs(p.y - y) < p.size.d / 2 + r + 0.25 && Math.abs((p.z ?? 0) - z) < 2.4)) return 'next to something that moves';
    if (map.holes.some(([hx, hy, hz = 0]) => Math.hypot(hx - x, hy - y) < r + 0.75 && Math.abs(hz - z) < 1)) return 'on a drain';
    if (bare.layout.some((p) => typeof p.stands === 'string' && p.size && (p.z ?? 0) + (p.size.h ?? 0) > z - 0.3 && Math.abs(p.x - x) < p.size.w / 2 + r && Math.abs(p.y - y) < p.size.d / 2 + r)) return 'on or under something that can be knocked down';
    if (z && map.layout.some((p) => p.fixed && !p.size && !p.wall && Number.isFinite(thingSpec(p.kind).hp) && Math.hypot(p.x - x, p.y - y) < r)) return 'on something that breaks';
    if (loose.some((p) => Math.hypot(p.x - x, p.y - y) < r + thingSpec(p.kind).radius * 0.7 && Math.abs((p.z ?? 0) - z) < 1)) return 'on top of something';
    return null;
  };
  const reaches = (x: number, y: number, z: number) => !ways || map.spawns.slice(0, 4).filter(([sx, sy, sz = 0]) => ways.next([sx, sy, sz], [x, y, z])).length >= 3;
  return { solids, wrong, reaches };
}
/** How many places nobody can get to, or get back from, with these platforms on it. A platform in a gap is a wall. */
export function cutOff(map: StreetMap, without?: Spot, instead?: { at: Spot; r: number }): number {
  if (!map.tall) return 0;
  const layout = map.layout.flatMap((p) => (without && p.x === without[0] && p.y === without[1] && (p.look === 'pad' || p.look === 'med') ? (instead ? [{ ...p, x: instead.at[0], y: instead.at[1], z: instead.at[2] ?? 0 }] : []) : [p]));
  const ways = new Nav(planned(layout), layout, map);
  const [x, y, z = 0] = map.spawns[0]!;
  return ways.spots.filter((p) => ways.far([x, y, z], p) === Infinity || ways.far(p, [x, y, z]) === Infinity).length;
}
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1], ((a[2] ?? 0) - (b[2] ?? 0)) * 1.6);

const round = (v: number) => Math.round(v * 100) / 100;
/** Everywhere on a map a platform this big could go. */
function places(map: StreetMap, r: number): { all: Spot[]; reaches: (s: Spot) => boolean } {
  const { solids, wrong, reaches } = survey(map);
  const all: Spot[] = [];
  for (let x = 1; x < map.w - 0.8; x += 0.3) for (let y = 1; y < map.d - 0.8; y += 0.3) {
    const levels = new Set([0]);
    for (const s of solids) if (outside(s, x, y) === 0 && Number.isFinite(topOf(s, x, y))) levels.add(round(topOf(s, x, y)));
    for (const z of levels) if (!wrong(x, y, z, r)) all.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, z]);
  }
  return { all: all.filter((s) => map.spawns.every((o) => far(s, o) > 1.7)), reaches: (s) => reaches(s[0], s[1], s[2] ?? 0) };
}
/** Health goes as near as it can to where the food used to be: people know where the food was. */
function health(map: StreetMap, was: readonly Spot[]): Spot[] {
  const { all, reaches } = places(map, PAD.health.r);
  const out: Spot[] = [];
  for (const w of was) {
    const free = all.filter((s) => far(s, w) < 5.5 && out.every((o) => far(s, o) > 4)).sort((a, b) => far(a, w) - far(b, w));
    const spot = free.slice(0, 60).find(reaches);
    if (spot) out.push(spot);
  }
  return out;
}
/** Items go where there is most room between them. The first is the good one: a long way from where anybody starts, and up something if there is anything to be up. */
function items(map: StreetMap, n: number, others: readonly Spot[]): Spot[] {
  const { all, reaches } = places(map, PAD.item.r);
  const out: Spot[] = [];
  for (const room of [3.4, 2.6, 2]) {
    const ok = all.filter((s) => others.every((o) => far(s, o) > room));
    while (out.length < n && ok.length) {
      const rank = (s: Spot) => (out.length ? Math.min(...out.map((o) => far(s, o)), 14) : Math.min(...map.spawns.map((o) => far(s, o))) + (s[2] ?? 0) * 0.9 - Math.hypot(s[0] - map.w / 2, s[1] - map.d / 2) * 0.35);
      ok.sort((a, b) => rank(b) - rank(a));
      if (out.length && rank(ok[0]!) < 4.2) break;
      const i = ok.slice(0, 60).findIndex(reaches);
      if (i < 0) break;
      out.push(ok.splice(i, 1)[0]!);
    }
  }
  return out;
}
const show = (list: readonly Spot[]) => `[${list.map(([x, y, z]) => (z ? `[${x}, ${y}, ${z}]` : `[${x}, ${y}]`)).join(', ')}]`;

if (process.argv[1]?.endsWith('pads.ts')) {
  const [what = 'check', count] = process.argv.slice(2);
  if (what === 'check') {
    let bad = 0;
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const { wrong, reaches } = survey(map);
      for (const [kind, list, r] of [['item', map.pads, PAD.item.r], ['health', [...map.food, ...(map.feast ? [map.feast] : [])], PAD.health.r]] as const) for (const [x, y, z = 0] of list) {
        const why = wrong(x, y, z, r) ?? (reaches(x, y, z) ? null : 'nobody can get there');
        if (why) console.log(`${id.padEnd(10)} ${kind.padEnd(7)} ${x}, ${y}, ${z}: ${why}`, ++bad && '');
      }
      console.log(`${id.padEnd(10)} ${map.pads.length} items, ${map.food.length + (map.feast ? 1 : 0)} health, nearest two items ${Math.min(...map.pads.flatMap((a, i) => map.pads.slice(i + 1).map((b) => far(a, b)))).toFixed(1)} apart`);
    }
    process.exitCode = bad ? 1 : 0;
  } else if (what === 'move') {
    // npm run pads -- move forest 27.4 23.5: the nearest places it could go instead, without shutting anybody in.
    const map = MAPS[process.argv[3] as MapId];
    const [px, py] = [Number(process.argv[4]), Number(process.argv[5])];
    const health = [...map.food, ...(map.feast ? [map.feast] : [])];
    const old = [...map.pads, ...health].find((s) => s[0] === px && s[1] === py)!;
    const others = [...map.pads, ...health].filter((s) => s !== old);
    const { all, reaches } = places(map, map.pads.includes(old) ? PAD.item.r : PAD.health.r);
    const best = cutOff(map, old);
    let shown = 0;
    for (const s of all.filter((q) => others.every((o) => far(q, o) > 3.4)).sort((a, b) => far(a, old) - far(b, old))) {
      if (!reaches(s) || cutOff(map, old, { at: s, r: 0 }) > best) continue;
      console.log(`${s.join(', ')}  (${far(s, old).toFixed(1)} away)`);
      if (++shown >= 4) break;
    }
  } else for (const id of what === 'all' ? MAP_IDS : (what.split(',') as MapId[])) {
    const map = MAPS[id];
    const n = Number(count ?? 0) || Math.max(4, Math.min(10, Math.round((map.w * map.d) / 118)));
    const all = health(map, [...(map.feast ? [map.feast] : []), ...map.food]);
    console.log(`  ${id}: {\n    items: ${show(items(map, n, all))},\n    health: ${show(all.slice(1))}, full: ${show(all.slice(0, 1)).slice(1, -1)},\n  },`);
  }
}
