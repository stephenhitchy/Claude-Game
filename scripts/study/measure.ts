/**
 * What a floor plan is like before anybody builds it. Everything is asked of the game's own code: its legs, its walls,
 * its camera and its computer players.
 *   npx tsx scripts/study/measure.ts kit            geometry only
 *   npx tsx scripts/study/measure.ts kit bots 6     and six seeded rounds each with 2, 4, 6 and 8 computer players
 *   ... json=out.json                               and everything as data, for the diagrams
 */
import { writeFileSync } from 'node:fs';
import { Chase } from '../../src/client/render3d/chase.ts';
import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { Bot, type Lying } from '../../src/shared/sim/bot.ts';
import { MAPS, type MapId, type Spot, type StreetMap } from '../../src/shared/sim/chaos/maps.ts';
import { CHAOS, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { planned } from '../../src/shared/sim/chaos/things.ts';
import { toysOf } from '../../src/shared/sim/chaos/toys.ts';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { bottomOf, footing, Nearby, opaque, outside, standable, topOf } from '../../src/shared/sim/ground.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { GRAVITY, makeBody, NO_INPUT, stepBody } from '../../src/shared/sim/movement.ts';
import { Nav } from '../../src/shared/sim/nav.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { ROOMS } from '../ffa/rooms.ts';
import { roomAt, type Study } from './types.ts';

const [which = 'kit', ...rest] = process.argv.slice(2);
const old = (MAPS as Record<string, StreetMap>)[which];
const study: Study = old ? { map: old, rooms: [...(ROOMS[which] ?? [])] as unknown as Study['rooms'] } : ((await import(`./${which}.ts`)) as { study: Study }).study;
const map = study.map as unknown as StreetMap;
// With no drains at all the game stops with an error the first time something goes down one (oddities.ts). The kit has none.
if (!old && !map.holes.length) Object.assign(map, { holes: [map.spawns[8]!, map.spawns[9]!] });
if (!old) (MAPS as Record<string, StreetMap>)[map.id] = map;
// How much of a map's pace is only how many weapons it has? `six` leaves an old map six platforms and four heals.
if (old && rest.includes('six')) Object.assign(map, { pads: map.pads.slice(0, 6), food: map.food.slice(0, 4) });
const json = rest.find((r) => r.startsWith('json='))?.slice(5);
const rounds = rest.includes('bots') ? Number(rest[rest.indexOf('bots') + 1] ?? 4) : 0;
const RUN = 5.4;
type P = readonly [number, number, number];
const p3 = ([x, y, z = 0]: Spot): P => [x, y, z];
const pct = (list: number[], p: number) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))]! : NaN; };
const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : 'never');
const pc = (a: number, b: number) => `${((a / Math.max(1, b)) * 100).toFixed(0)}%`;
const out: Record<string, unknown> = { id: map.id, w: map.w, d: map.d };

/* ---------- getting about ---------- */
const solids = planned(map.layout);
const near = new Nearby(solids);
const nav = new Nav(solids, map.layout, map);
const home = p3(map.spawns[0]!);
const lost = nav.spots.filter((p) => nav.far(home, p) === Infinity || nav.far(p, home) === Infinity);
const pads = map.pads.map(p3), food = map.food.map(p3), feast = map.feast ? [p3(map.feast)] : [];
const bad = (label: string, list: readonly P[], r: number) => list.forEach((p, i) => {
  if (label === 'spawn' && !standable(near.about(p[0], p[1]), p[0], p[1], p[2], r, map)) console.log(`  !! ${label} ${i} at ${p} is inside something`);
  if (nav.far(home, p) === Infinity) console.log(`  !! ${label} ${i} at ${p} cannot be walked to`);
});
bad('spawn', map.spawns.map(p3), 0.42); bad('pad', pads, 0.4); bad('heal', [...food, ...feast], 0.4);
const least = (from: P, list: readonly P[]) => Math.min(...list.map((q) => nav.far(from, q)));
const sp = map.spawns.map(p3);
const area = nav.spots.length * 0.25;
const byFloor = new Map<number, number>();
for (const s of nav.spots) { const k = s[2] < -0.5 ? -1 : s[2] < 1.5 ? 0 : s[2] < 5.5 ? 1 : 2; byFloor.set(k, (byFloor.get(k) ?? 0) + 0.25); }
const rng = makeRng(77);
const pick = (n: number) => Array.from({ length: n }, () => nav.spots[Math.floor(rng() * nav.spots.length)]!);
const hops = Array.from({ length: 160 }, () => { const [a, b] = pick(2); return nav.far(a!, b!); }).filter(Number.isFinite);
console.log(`${map.name}: ${map.w} x ${map.d}, ${map.spawns.length} spawns, ${map.pads.length} platforms, ${map.layout.length} pieces`);
console.log(`  floor to stand on: ${area.toFixed(0)} tiles in all (${[...byFloor].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${['below', 'ground', 'upper', 'top'][k + 1]} ${v.toFixed(0)}`).join(', ')}); ${lost.length} spots cannot be reached or left`);
if (lost.length) console.log('    ', lost.slice(0, 8).map((p) => p.map((n) => n.toFixed(1)).join(',')).join('  '));
console.log(`  on foot, seconds: anywhere to anywhere ${f1(pct(hops, 0.5) / RUN)} typical, ${f1(pct(hops, 0.95) / RUN)} at worst`);
const row = (label: string, list: readonly P[]) => { const v = sp.map((s) => least(s, list) / RUN); console.log(`    spawn to ${label}: ${f1(Math.min(...v))} to ${f1(Math.max(...v))}, middle ${f1(pct(v, 0.5))}`); return v; };
out.travel = { any: pct(hops, 0.5) / RUN, worst: pct(hops, 0.95) / RUN, weapon: row('nearest weapon', pads.slice(1)), premium: row('premium weapon', pads.slice(0, 1)), heal: row('nearest heal', food), full: row('full heal', feast) };

/* ---------- who can see what ---------- */
const see = (a: P, b: P): boolean => {
  const [x, y, z] = [a[0], a[1], a[2] + 0.72], [dx, dy, dz] = [b[0] - x, b[1] - y, b[2] + 0.66 - z];
  const d = Math.hypot(dx, dy, dz), n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) {
    const k = i / n, [px, py, pz] = [x + dx * k, y + dy * k, z + dz * k];
    for (const s of near.about(px, py)) if (!s.pit && bottomOf(s) < pz && topOf(s, px, py) > pz && outside(s, px, py) === 0) return false;
  }
  return true;
};
const grid = nav.spots.filter(([x, y]) => (Math.round(x * 2) + 1) % 4 === 0 && (Math.round(y * 2) + 1) % 4 === 0);
const seen = grid.map(() => 0);
const long: number[] = [];
for (let i = 0; i < grid.length; i++) for (let j = i + 1; j < grid.length; j++) if (see(grid[i]!, grid[j]!)) { seen[i]!++; seen[j]!++; long.push(Math.hypot(grid[i]![0] - grid[j]![0], grid[i]![1] - grid[j]![1])); }
const share = seen.map((n) => n / (grid.length - 1));
const goods = [...pads, ...food, ...feast];
const holds = grid.map((g) => goods.filter((q) => see(g, q)).length);
const top = share.map((v, i) => ({ v, g: grid[i]!, h: holds[i]! })).sort((a, b) => b.v - a.v);
const where = (p: P) => `${roomAt(study, ...p)?.name ?? ''} ${p.map((n) => n.toFixed(0)).join(',')}`.trim();
console.log(`  seen from one place: ${(pct(share, 0.5) * 100).toFixed(0)}% of the map typical, ${(pct(share, 0.95) * 100).toFixed(0)}% from the best places, ${(top[0]!.v * 100).toFixed(0)}% from the very best (${where(top[0]!.g)})`);
console.log(`  pickups covered from one place: ${pct(holds, 0.5)} typical, ${Math.max(...holds)} of ${goods.length} at most (${where(grid[holds.indexOf(Math.max(...holds))]!)})`);
const band = (a: number, b: number) => long.filter((d) => d >= a && d < b).length;
console.log(`  open lines by length: under 6 ${pc(band(0, 6), long.length)}, 6-12 ${pc(band(6, 12), long.length)}, 12-18 ${pc(band(12, 18), long.length)}, 18-26 ${pc(band(18, 26), long.length)}, over 26 ${pc(band(26, 99), long.length)}; longest ${Math.max(...long).toFixed(0)}`);
const spawnSees = (n: number) => { let k = 0; for (let i = 0; i < Math.min(n, sp.length); i++) for (let j = i + 1; j < Math.min(n, sp.length); j++) if (see(sp[i]!, sp[j]!)) k++; return k; };
console.log(`  pairs of spawns that see each other: ${spawnSees(8)} of 28 in the first eight, ${spawnSees(99)} of ${(sp.length * (sp.length - 1)) / 2} in all`);
out.sight = { points: grid.map((g, i) => [...g, share[i], holds[i]]), typical: pct(share, 0.5), best: pct(share, 0.95), most: top[0]!.v, control: Math.max(...holds), spawnPairs: spawnSees(8), bands: [band(0, 6), band(6, 12), band(12, 18), band(18, 26), band(26, 99)].map((n) => n / long.length) };

/* ---------- the camera behind you ---------- */
const floorAt = (x: number, y: number, z: number) => footing(near.about(x, y), x, y, z).z;
const solid = (x: number, y: number, z: number) => x < 0.12 || y < 0.12 || opaque(near.about(x, y), x, y, z);
const cam: Array<readonly [number, number, number, number]> = [];
let [tight, close, shots] = [0, 0, 0];
const roomCam = new Map<string, number[]>();
for (const g of grid) {
  let sum = 0;
  for (let k = 0; k < 8; k++) {
    const c = new Chase();
    let dist = 0;
    // Medium zoom, the pitch everybody starts with, standing still for long enough for it to settle.
    for (let i = 0; i < 12; i++) dist = c.update(0.1, { x: g[0], y: g[1], z: g[2], vx: 0, vy: 0, ground: g[2] } as never, (k * Math.PI) / 4, 0.26, 7.8, solid, floorAt, false).dist;
    shots++; sum += dist;
    if (dist < 2.1) tight++;
    if (dist < 3.2) close++;
  }
  cam.push([...g, sum / 8]);
  const r = roomAt(study, ...g)?.name ?? 'elsewhere';
  roomCam.set(r, [...(roomCam.get(r) ?? []), sum / 8]);
}
console.log(`  camera, eight ways from every spot: squeezed until your owl fades ${pc(tight, shots)} of the time, noticeably close ${pc(close, shots)}`);
const tightRooms = [...roomCam].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as const).sort((a, b) => a[1] - b[1]);
if (study.rooms.length) console.log(`    average distance by room (4.3 is free): ${tightRooms.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
out.camera = { points: cam, squeezed: tight / shots, close: close / shots, rooms: Object.fromEntries(tightRooms) };

/* ---------- being sent ---------- */
const knock = CHAOS.party.settings.knockback, w = weapon('bat');
const sent: Array<readonly [number, number, number, number, number]> = [];
let [over, flights] = [0, 0];
const roomFly = new Map<string, number[]>();
for (const g of grid) {
  let [sum, edge] = [0, 0];
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + 0.2, b = makeBody(g[0], g[1]);
    Object.assign(b, { z: g[2] + 0.02, floor: g[2], vx: Math.cos(a) * w.knockback * knock, vy: Math.sin(a) * w.knockback * knock, vz: w.lift * Math.sqrt(knock), stun: w.stun });
    for (let i = 0; i < 75 && (i < 4 || b.vz !== 0 || Math.hypot(b.vx, b.vy) > 1); i++) {
      stepBody(b, NO_INPUT, TICK_DT, { solids: near.about(b.x, b.y), gravity: GRAVITY, open: true, size: map, tick: i });
      if (b.z < -0.3) break;
    }
    flights++;
    if (b.z < -0.3) { over++; edge++; }
    sum += Math.min(18, Math.hypot(b.x - g[0], b.y - g[1]));
  }
  sent.push([...g, sum / 8, edge / 8]);
  const r = roomAt(study, ...g)?.name ?? 'elsewhere';
  roomFly.set(r, [...(roomFly.get(r) ?? []), sum / 8]);
}
const fly = sent.map((s) => s[3]);
console.log(`  hit with a bat, eight ways from every spot: ${f1(pct(fly, 0.5))} tiles typical (15 on open ground), ${pc(over, flights)} go over an edge`);
if (study.rooms.length) console.log(`    by room: ${[...roomFly].map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as const).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
out.sent = { points: sent, typical: pct(fly, 0.5), over: over / flights };

/* ---------- ways in and out ---------- */
if (study.rooms.length) {
  const doors: Record<string, Array<readonly [number, number, number, string]>> = {};
  const idx = new Map(nav.spots.map((p) => [p.join(), roomAt(study, ...p)?.id] as const));
  for (const p of nav.spots) {
    const me = idx.get(p.join());
    if (!me) continue;
    for (const [dx, dy] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) for (const q of nav.spots.filter((s) => s[0] === p[0] + dx && s[1] === p[1] + dy)) {
      const you = idx.get(q.join());
      if (!you || you === me) continue;
      const kind = q[2] - p[2] < -0.5 ? 'drop' : q[2] - p[2] > 0.5 ? 'climb' : 'walk';
      const list = (doors[me] ??= []);
      if (!list.some(([x, y, , k]) => k === `${kind} ${you}` && Math.hypot(x - p[0], y - p[1]) < 2.2)) list.push([p[0], p[1], p[2], `${kind} ${you}`]);
      else for (const [n, [x, y, z, k]] of list.entries()) if (k === `${kind} ${you}` && Math.hypot(x - p[0], y - p[1]) < 2.2) { list[n] = [p[0], p[1], z, k]; break; }
    }
  }
  console.log('  ways out of each room (walk / drop / jump up):');
  for (const r of study.rooms) {
    const l = doors[r.id] ?? [];
    const n = (k: string) => l.filter((d) => d[3].startsWith(k)).length;
    console.log(`    ${r.name.padEnd(22)} ${n('walk')} / ${n('drop')} / ${n('climb')}   to ${[...new Set(l.filter((d) => !d[3].startsWith('climb')).map((d) => d[3].split(' ')[1]))].join(', ')}`);
  }
  out.doors = doors;
}

/* ---------- two rules this map would ask for, tried here and nowhere else ---------- */
const proposed = rest.includes('proposed');
const rings = (study as { rings?: Spot[] }).rings?.map(p3) ?? [];
type Insides = { drop(v: number, at?: unknown): void; world: { respawn(f: unknown): void; rules: Record<string, unknown>; fighters: Map<number, { slot: number; dead: number; body: { x: number; y: number; z: number } }>; things: Map<number, { fuse: number; x: number; y: number; z: number; flight: number }>; tick: number }; rng(): number };
/** The first places: as many as there are people, far apart, out of sight of each other, and different every round. */
function openings(n: number, seed: number): Spot[] {
  const r = makeRng(seed * 101 + 5);
  let best: P[] = [], score = -Infinity;
  for (let t = 0; t < 60; t++) {
    const set = [...sp].map((p) => [r(), p] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
    let s = 0;
    for (let i = 0; i < n; i++) {
      let near = Infinity;
      // Two people have nobody else to run into, so it is their legs that count and not a ruler.
      if (n < 4) { s -= Math.abs(least(set[i]!, set.filter((q) => q !== set[i])) - 15); if (n === 2 && see(set[0]!, set[1]!)) s -= 6; continue; }
      for (let j = 0; j < n; j++) if (i !== j) { near = Math.min(near, Math.hypot(set[i]![0] - set[j]![0], set[i]![1] - set[j]![1], (set[i]![2] - set[j]![2]) * 1.5)); if (see(set[i]!, set[j]!)) s -= 4; }
      // Far enough to breathe, near enough to find somebody.
      s += Math.min(7, near) - Math.max(0, near - 10) * 0.7;
      s -= Math.max(0, least(set[i]!, pads.slice(1)) - 9) * 0.5;
    }
    if (s > score) [best, score] = [set, s];
  }
  return best;
}
function ask(m: Mayhem): void {
  const g = m as unknown as Insides, { world } = g;
  if (rings.length) {
    const drop = g.drop.bind(m);
    let was: P | null = null;
    g.drop = (v, at) => {
      const all = [...world.fighters.values()].filter((f) => f.dead <= 0).map((f) => f.body);
      const best = rings.filter((r) => r !== was).map((r) => { const d = all.map((b) => Math.hypot(b.x - r[0], b.y - r[1])); return { r, s: Math.min(4, ...d) - Math.max(0, Math.max(0, ...d) - 14) * 0.25 + g.rng() * 3 }; }).sort((a, b) => b.s - a.s)[0]!;
      was = best.r;
      drop(v, at ?? { x: best.r[0], y: best.r[1], z: best.r[2] });
    };
  }
  const back = world.respawn.bind(world);
  const deaths: Array<{ x: number; y: number; z: number; t: number }> = [];
  world.respawn = (f) => {
    const me = f as { body: { x: number; y: number; z: number } };
    deaths.push({ ...me.body, t: world.tick });
    const others = [...world.fighters.values()].filter((o) => o !== f && o.dead <= 0).map((o) => [o.body.x, o.body.y, o.body.z] as P);
    let [best, top] = [sp[0]!, -Infinity];
    for (const p of sp) {
      const d = Math.min(20, ...others.map((o) => Math.hypot(o[0] - p[0], o[1] - p[1], (o[2] - p[2]) * 1.5)));
      let s = Math.min(9, d) - Math.max(0, d - 13) * 0.6 + g.rng() * 2;
      if (d < 5) s -= 8;
      s -= others.filter((o) => see(o, p)).length * 3;
      for (const k of deaths) if (world.tick - k.t < 300 && Math.hypot(k.x - p[0], k.y - p[1]) < 6) s -= 2;
      for (const t of world.things.values()) if (t.fuse > 0 && Math.hypot(t.x - p[0], t.y - p[1]) < 5) s -= 6;
      if (s > top) [best, top] = [p, s];
    }
    world.rules = { ...world.rules, spawns: [best] };
    back(f);
    world.rules = { ...world.rules, spawns: undefined };
  };
}

/* ---------- computer players ---------- */
if (rounds) {
  const games: Record<string, unknown> = {};
  const heat = { time: {} as Record<string, number>, kill: [] as number[][], death: [] as number[][], pick: {} as Record<string, number>, ring: [] as number[][] };
  for (const n of [2, 4, 6, 8]) {
    const first: number[] = [], gaps: number[] = [], bySlot: number[][] = Array.from({ length: n }, () => []), fresh: number[] = [], again: number[] = [];
    let [ticks, alone, kills, edge, up, hits, live] = [0, 0, 0, 0, 0, 0, 0];
    const rooms = new Map<string, { t: number; k: number; d: number }>();
    const room = (x: number, y: number, z: number) => { const id = roomAt(study, x, y, z)?.name ?? 'elsewhere'; if (!rooms.has(id)) rooms.set(id, { t: 0, k: 0, d: 0 }); return rooms.get(id)!; };
    for (let seed = 1; seed <= rounds; seed++) {
      const slots = Array.from({ length: n }, (_, i) => i);
      const m = new Mayhem({ seconds: 120, slots, seed: seed * 7, map: map.id as MapId, humor: 'clean', ...(proposed ? { rules: { ...MAYHEM_RULES, spawns: openings(n, seed) } } : {}) });
      if (proposed) { (m as unknown as Insides).world.rules = { ...MAYHEM_RULES }; ask(m); }
      const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
      let s = m.snapshot(true), loot = s.l ?? [], food = s.f ?? [];
      const met = new Set<number>(), armed = new Set<number>(), hurtAt = new Map<number, number>(), born = new Map<number, number>();
      const fought = new Map<number, number>();
      const dead = new Set<number>();
      let ring = -1;
      while (!m.over) {
        const gear: Lying[] = [...m.world.things.values()].filter((t) => t.spec.weapon && t.fuse <= 0 && t.held < 0 && t.z < t.floor + 0.6).map((t) => [t.x, t.y, t.z] as const);
        m.tick(new Map(bots.map((b, i) => [i, b.think({ ...s, f: food } as never, loot, TICK_DT, gear, m.world.ways, toysOf(m.world.map))])));
        const now = m.tickCount / TICK_HZ;
        if (m.tickCount % 2) continue;
        s = m.snapshot(false); loot = s.l ?? loot; food = s.f ?? food;
        for (const e of s.e ?? []) {
          const at = (id: number) => m.world.fighters.get(id)!.body;
          if (e.k === 'hit' && e.by >= 0 && e.by !== e.p) {
            hits++;
            for (const q of [e.p, e.by]) {
              if (!met.has(q)) { met.add(q); first.push(now); }
              const last = fought.get(q); if (last !== undefined && now - last > 1) gaps.push(now - last); fought.set(q, now);
            }
            const b0 = born.get(e.p); if (b0 !== undefined && !hurtAt.has(e.p)) { hurtAt.set(e.p, now); again.push(now - b0); }
          } else if (e.k === 'kill') {
            kills++; if (e.what === 'edge') edge++;
            const v = at(e.p); room(v.x, v.y, Math.max(0, v.z)).d++; heat.death.push([v.x, v.y, v.z]);
            if (e.by >= 0 && e.by !== e.p) { const k = at(e.by); room(k.x, k.y, k.z).k++; heat.kill.push([k.x, k.y, k.z]); }
          } else if (e.k === 'take') {
            const v = at(e.p); const i = pads.findIndex((p) => Math.hypot(p[0] - v.x, p[1] - v.y) < 1.8 && Math.abs(p[2] - v.z) < 1);
            if (i >= 0) heat.pick[i] = (heat.pick[i] ?? 0) + 1;
            if (!armed.has(e.p)) { armed.add(e.p); bySlot[e.p]?.push(now); }
          } else if (e.k === 'prize' && e.id !== ring) { ring = e.id; const r = m.world.ring; if (r) heat.ring.push([r.x, r.y, (m as unknown as { prize: { z: number } | null }).prize?.z ?? 0]); }
        }
        const all = [...m.world.fighters.values()];
        for (const f of all) {
          ticks++;
          if (f.dead > 0) { dead.add(f.slot); continue; }
          live++;
          const b = f.body;
          if (dead.delete(f.slot)) { born.set(f.slot, now); hurtAt.delete(f.slot); fresh.push(Math.min(...all.filter((o) => o !== f && o.dead <= 0).map((o) => Math.hypot(o.body.x - b.x, o.body.y - b.y)))); }
          if (Math.min(...all.filter((o) => o !== f && o.dead <= 0).map((o) => Math.hypot(o.body.x - b.x, o.body.y - b.y, (o.body.z - b.z) * 1.5))) > 8) alone++;
          if (b.floor > 1.5) up++;
          room(b.x, b.y, Math.max(0, b.floor)).t++;
          const key = `${Math.floor(b.x)},${Math.floor(b.y)},${b.floor > 5.5 ? 2 : b.floor > 1.5 ? 1 : 0}`;
          heat.time[key] = (heat.time[key] ?? 0) + 1;
        }
      }
    }
    const per = rounds * 2;
    const slot = bySlot.map((v) => pct(v, 0.5));
    games[n] = { first: pct(first, 0.5), first90: pct(first, 0.9), kills: kills / per / n, alone: alone / live, up: up / live, edge: edge / Math.max(1, kills), gap50: pct(gaps, 0.5), gap90: pct(gaps, 0.9), long: gaps.filter((g) => g > 10).length / per / n, slot, again: pct(again, 0.5), quick: again.filter((t) => t < 4).length / Math.max(1, again.length), rooms: Object.fromEntries([...rooms].map(([k, v]) => [k, { share: v.t / live, kills: v.k, deaths: v.d }])) };
    console.log(`  ${n} computer players, ${rounds} rounds: first blow ${f1(pct(first, 0.5))} s (nine in ten by ${f1(pct(first, 0.9))}); ${(kills / per / n).toFixed(2)} knock-outs a minute each, ${pc(edge, kills)} over an edge; nobody within 8 tiles ${pc(alone, live)}; upstairs ${pc(up, live)}`);
    console.log(`     between fights ${f1(pct(gaps, 0.5))} s typical, ${f1(pct(gaps, 0.9))} long; hit within 4 s of coming back ${pc(again.filter((t) => t < 4).length, again.length)}; first weapon by slot ${slot.map(f1).join(' ')}`);
    if (n === 8 && study.rooms.length) console.log(`     time by room: ${[...rooms].sort((a, b) => b[1].t - a[1].t).map(([k, v]) => `${k} ${pc(v.t, live)} (${v.k}:${v.d})`).join(', ')}`);
  }
  const floors = [0, 0, 0]; heat.ring.forEach((r) => floors[r[2]! > 5.5 ? 2 : r[2]! > 1.5 ? 1 : 0]!++);
  console.log(`  rings landed: ground ${floors[0]}, upper ${floors[1]}, top ${floors[2]}. Taken from platforms: ${pads.map((_, i) => heat.pick[i] ?? 0).join(' ')} (first is premium)`);
  out.games = games; out.heat = heat;
}
if (json) writeFileSync(json, JSON.stringify(out));
if (rest.includes('openings')) for (const n of [2, 4, 6, 8]) {
  let [pairs, seenBy, far, used] = [0, 0, [] as number[], new Set<string>()];
  for (let seed = 1; seed <= 40; seed++) { const set = openings(n, seed); set.forEach((p, i) => { used.add(p.join()); for (let j = i + 1; j < n; j++) { pairs++; if (see(p as P, set[j]! as P)) seenBy++; } far.push(least(p as P, pads.slice(1)) / RUN); }); }
  console.log(`  openings for ${n}: ${((seenBy / pairs) * 100).toFixed(0)}% of pairs see each other, ${used.size} of ${sp.length} places used, nearest weapon ${f1(pct(far, 0.05))} to ${f1(pct(far, 0.95))} s`);
}
