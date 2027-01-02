/** Geometry only. No registration, simulated rounds or changes to the maps being studied. */
import { Chase } from '../../src/client/render3d/chase.ts';
import { MAPS, type Spot, type StreetMap } from '../../src/shared/sim/chaos/maps.ts';
import { PAD, plinth, station } from '../../src/shared/sim/chaos/pads.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { bottomOf, ceiling, footing, Nearby, opaque, outside, standable, topOf } from '../../src/shared/sim/ground.ts';
import { RUN_SPEED } from '../../src/shared/sim/movement.ts';
import { Nav } from '../../src/shared/sim/nav.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { ROOMS } from '../ffa/rooms.ts';
import { survey } from '../pads.ts';
import type { Study } from './types.ts';

export const reference: Study = { map: MAPS.deadletter, rooms: ROOMS.deadletter! };
type Point = readonly [number, number, number];
const xyz = ([x, y, z = 0]: Spot): Point => [x, y, z];
const percentile = (values: number[], p: number) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length * p)] ?? NaN;

/** Two graph walks give the same test as nav.far in both directions without a search per sample. */
function connected(nav: Nav, home: number) {
  const visit = (next: (i: number) => number[]) => {
    const reached = new Set<number>();
    if (home >= 0) reached.add(home);
    for (const i of reached) for (const j of next(i)) reached.add(j);
    return reached;
  };
  // Study-only inspection of the route finder's directed edges, including drops and jumps.
  const from = visit(i => nav['ways'][i]!.map(edge => edge.to));
  const back = visit(i => nav['back'][i]!.map(edge => edge.from));
  return (i: number) => from.has(i) && back.has(i);
}

/** Same body heights, ray spacing and occluders as scripts/study/measure.ts. */
function visible(near: Nearby, a: Point, b: Point): boolean {
  const [x, y, z] = [a[0], a[1], a[2] + 0.72];
  const [dx, dy, dz] = [b[0] - x, b[1] - y, b[2] + 0.66 - z];
  const n = Math.ceil(Math.hypot(dx, dy, dz) / 0.2);
  for (let i = 1; i < n; i++) {
    const k = i / n, px = x + dx * k, py = y + dy * k, pz = z + dz * k;
    for (const s of near.about(px, py)) {
      if (!s.pit && bottomOf(s) < pz && topOf(s, px, py) > pz && outside(s, px, py) === 0) return false;
    }
  }
  return true;
}

function views(near: Nearby, points: Point[], goods: Point[]) {
  const seen = points.map(() => 0);
  // Preserve the actual rays for the offline plan inspector.
  const rays = points.map(() => Buffer.alloc(Math.ceil(points.length / 8)));
  const rifle = points.map(() => new Set<number>());
  const range = weapon('aurum').range;
  for (const [i, a] of points.entries()) for (let j = i + 1; j < points.length; j++) {
    const b = points[j]!;
    if (!visible(near, a, b)) continue;
    rays[i]![j >> 3]! |= 1 << (j & 7);
    rays[j]![i >> 3]! |= 1 << (i & 7);
    seen[i]!++;
    seen[j]!++;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= range) {
      rifle[i]!.add(j);
      rifle[j]!.add(i);
    }
  }
  // For every open rifle duel, what fraction of other positions could fire on either owl?
  // Their two sets already contain each other. Subtract both fighters from the union.
  const exposed: number[] = [];
  for (const [i, first] of rifle.entries()) for (const j of first) if (i < j) {
    let count = first.size - 2;
    for (const k of rifle[j]!) if (!first.has(k)) count++;
    exposed.push(count / (points.length - 2));
  }
  const fractions = seen.map(n => n / (points.length - 1));
  const grid = points.map(([x, y, z], i): [number, number, number, number] => [x, y, z, fractions[i]!]);
  return {
    grid, rays: rays.map(row => row.toString('base64')), sight: percentile(fractions, 0.5), best: Math.max(...fractions),
    crossfire: percentile(exposed, 0.5),
    control: Math.max(...points.map(a => goods.filter(b => visible(near, a, b)).length)),
  };
}

function camera(near: Nearby, points: Point[]) {
  const floorAt = (x: number, y: number, z: number) => footing(near.about(x, y), x, y, z).z;
  const solid = (x: number, y: number, z: number) => x < 0.12 || y < 0.12 || opaque(near.about(x, y), x, y, z);
  let tight = 0;
  for (const [x, y, z] of points) for (let k = 0; k < 8; k++) {
    const chase = new Chase();
    const me = { x, y, z, vx: 0, vy: 0, ground: z, dead: 0 };
    let distance = 0;
    for (let t = 0; t < 12; t++) distance = chase.update(0.1, me, k * Math.PI / 4, 0.26, 7.8, solid, floorAt, false).dist;
    if (distance < 2.1) tight++;
  }
  return tight / (points.length * 8);
}

export function measure({ map }: Study) {
  const spawns = map.spawns.map(xyz), pads = map.pads.map(xyz);
  const feast = map.feast && xyz(map.feast);
  const health = [...map.food.map(xyz), ...(feast ? [feast] : [])];
  const goods = [...pads, ...health];
  const issues: string[] = [];
  // Check bare floors first. The ordinary pad audit takes a StreetMap but never looks up its id.
  const { wrong, solids: bare } = survey({ ...map, tall: false } as StreetMap);
  spawns.forEach(([x, y, z], i) => {
    // A slope can be standable while still making a poor starting place.
    const level = (u: number, v: number) => Math.abs(footing(bare, u, v, z + 0.03, 0, 0.02).z - z) <= 0.03;
    if (!level(x, y) || !standable(bare, x, y, z, 0.42, map) || ceiling(bare, x, y, z, 0.42) < z + 1.75) {
      issues.push(`Spawn ${i} at ${x},${y},${z} lacks clear footing or headroom`);
    } else for (let k = 0; k < 8; k++) {
      if (!level(x + 0.42 * Math.cos(k * Math.PI / 4), y + 0.42 * Math.sin(k * Math.PI / 4))) {
        issues.push(`Spawn ${i} at ${x},${y},${z} is not level`);
        break;
      }
    }
  });
  if (!spawns.length) issues.push('Missing starting places');
  if (pads.length < 2) issues.push('Need a premium and an ordinary platform');
  if (!feast) issues.push('Missing full heal');
  const radii = goods.map((_, i) => i < pads.length ? PAD.item.r : PAD.health.r);
  goods.forEach(([x, y, z], i) => {
    const why = wrong(x, y, z, radii[i]!);
    if (why) issues.push(`Pickup ${i} at ${x},${y},${z} is invalid (${why})`);
    for (let j = 0; j < i; j++) {
      const [u, v, w] = goods[j]!;
      if (Math.abs(w - z) < 1 && Math.hypot(x - u, y - v) < radii[i]! + radii[j]!) issues.push(`Pickups ${i} and ${j} overlap`);
    }
  });

  // Registered maps already include the platforms. Add each exactly once in every study.
  const layout = [...map.layout.filter(p => p.look !== 'pad' && p.look !== 'med'), ...pads.map(plinth), ...health.map(station)];
  const solids = planned(layout), near = new Nearby(solids), nav = new Nav(solids, layout, map);
  const reachable = connected(nav, spawns.length ? nav.nearest(...spawns[0]!) : -1);
  const spots = nav.spots.filter((_, i) => reachable(i));
  for (const [label, list] of [['Spawn', spawns], ['Pickup', goods]] as const) list.forEach((p, i) => {
    if (!reachable(nav.nearest(...p))) issues.push(`${label} ${i} at ${p} has no two-way route`);
  });
  const rng = makeRng(77);
  const pick = () => spots[Math.floor(rng() * spots.length)]!;
  const seconds = (a: Point, b: Point) => nav.far(a, b) / RUN_SPEED;
  // Reuse the same distance field for 32 origins before drawing another destination.
  const times: number[] = [];
  if (spots.length) for (let i = 0; i < 160; i++) {
    const destination = pick();
    for (let j = 0; j < 32; j++) times.push(seconds(pick(), destination));
  }
  const ordinary = pads.slice(1);
  const points = spots.filter(([x, y]) => (x * 2 + 1) % 4 === 0 && (y * 2 + 1) % 4 === 0);
  let spawnPairs = 0;
  for (const [i, a] of spawns.entries()) for (const b of spawns.slice(i + 1)) if (visible(near, a, b)) spawnPairs++;
  const both = feast && pads.length ? spots.filter(p => visible(near, p, pads[0]!) && visible(near, p, feast)).length : NaN;
  const high = pads.length ? spots.filter(p => p[2] >= 7.2 && visible(near, p, pads[0]!)).length : NaN;
  return {
    area: spots.length * 0.25, lost: nav.spots.length - spots.length, count: nav.spots.length,
    median: percentile(times, 0.5), p95: percentile(times, 0.95),
    ...views(near, points, goods), spawnPairs, both, high,
    nearest: percentile(spawns.map(a => Math.min(...ordinary.map(b => seconds(a, b)))), 0.5),
    premium: pads.length ? Math.min(...spawns.map(a => seconds(a, pads[0]!))) : NaN,
    full: feast && pads.length ? seconds(pads[0]!, feast) : NaN,
    tight: camera(near, points), issues,
  };
}
