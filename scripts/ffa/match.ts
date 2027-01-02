import { TICK_DT, TICK_HZ } from '../../src/shared/constants.ts';
import { NOBODY } from '../../src/shared/sim/chaos/causes.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import type { CombatRules, Stock, Tuning } from '../../src/shared/sim/chaos/settings.ts';
import { toysOf } from '../../src/shared/sim/chaos/toys.ts';
import { RARITIES, weapon, weaponFromCode, WEAPONS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { Blow, Fighter } from '../../src/shared/sim/chaos/world.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { POWER, ROSTER_OFF, type ShelfId, TRIALS, type TrialId } from '../../src/shared/sim/ffa/trials.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundSnapshot } from '../../src/shared/sim/round.ts';
import { EYES, sees } from '../../src/shared/sim/sight.ts';
import type { Solid } from '../../src/shared/sim/arena.ts';
import { LOAD_SIZE } from '../../src/shared/sim/chaos/cargo.ts';
import { roomAt, ROOMS } from './rooms.ts';

/**
 * One whole match between hunting computer players, and a line about everything that happened in it. `lab.ts` runs
 * hundreds of these. The same `n` and the same number of players is the same draw of places, players and dice, whatever the
 * rules are, so two sets of rules can be put side by side.
 */
export interface Setup {
  players: number;
  n: number;
  /** What `rules.damage` is. The old bench never passed it on, so asking it for harder hits did nothing. */
  hits?: number;
  trial?: TrialId;
  tuning?: Tuning;
  stock?: Stock;
  /** The owner's fourteen, or everything there is. */
  roster?: 'c1' | 'all';
  limit?: number;
  seconds?: number;
  tipsy?: number;
  map?: MapId;
  rules?: Partial<CombatRules>;
  /** How many platforms, and how soon they fill. */
  shelves?: ShelfId;
  /** Everybody goes and changes what they have for something better when nobody is about. People do; the regulars do not. */
  trades?: boolean;
}
/** One life, and how long it was before there was something in their wings that could be used. */
export interface Life {
  slot: number;
  /** 0 is the one they started the match with. */
  k: number;
  at: number; secs: number; end: 'died' | 'over';
  /** Where they arrived. */
  spot: string;
  /** Seconds to the first weapon that could be used there and then, or null if there never was one. */
  first: number | null;
  w: WeaponId | null;
  /** The platform it came from, or -1 for something somebody left behind. */
  pad: number;
  /** There was something in their wings at the end. */
  armed: boolean;
  /** Seconds with nothing, and what they were up to: on the way to a weapon, in a fight or after one, getting better, and the rest. */
  bare: number; seek: number; fight: number; heal: number; idle: number;
  /** Of those: nothing to have anywhere on the map, and something in plain sight within twelve tiles. */
  none: number; saw: number;
  /** Seconds standing within reach of one with nothing in their wings, and still not having it. */
  beside: number;
  /** Times they set out for one, and how the ones that came to nothing ended: somebody else had it, a fight got in the way, or they gave up. */
  tries: number; lost: number; broke: number; gave: number;
}
export interface Equip { w: WeaponId; slot: number; from: number; secs: number; good: boolean; pad: number; dealt: number; own: number; hits: number; kills: number; env: number; attacks: number; full: number; left: number; end: 'empty' | 'swapped' | 'thrown' | 'died' | 'over' }
/** What finished somebody: the weapon behind it, and whether it was the weapon that did it or what the weapon led to. */
export interface Out { t: number; by: number; p: number; what: string; via: string; w: WeaponId | null; direct: boolean; life: number; room: string; power: boolean;
  /** Seconds since they were last nearly whole, which is how long they had to do something about it. */
  had: number }
/** Two people hurting each other. `first` struck first, whatever it says about who ended it. */
export interface Duel { secs: number; end: 'first' | 'second' | 'other' | 'apart'; toFirst: number; toSecond: number }
export interface Drop { by: number; from: 'crane' | 'hall' | '?'; under: number; hit: number; killed: number; covered: number; blocked: number; denied: number }
export interface Turn { by: number; from: 'control' | 'hall' | '?'; riders: number; moved: number; fights: number; hurtSoon: number; outSoon: number }
export interface Row {
  players: number; n: number; seed: number; secs: number; scores: number[]; reached: boolean; sudden: boolean; first: number; leads: number;
  half: number[]; order: string[]; outs: Out[]; equips: Equip[]; duels: Duel[]; sent: Record<string, number>; drops: Drop[]; turns: Turn[]; damage: Record<string, [direct: number, led: number]>;
  alive: number; bare: number; rooms: Record<string, number>; heals: number; dealt: number; climbs: number;
  /** When each of them first had somebody in sight, near enough to do something about it. */
  met: number[];
  /** Single blows, by weapon, that took off this much of a full bar: half, seven tenths, and all of it. */
  big: Record<string, [half: number, most: number, all: number]>;
  lives: Life[];
  /** Seconds the gold one had something on it, and how long each of those waited to be taken. */
  gold: number; stood: number[];
  /** How many ordinary platforms had something on them, on average, and out of how many. What was taken from each. */
  stocked: number; shelves: number; taken: number[];
  /** Seconds with this many power weapons in somebody's wings. */
  strong: number[];
}

/** Longer than this without touching each other, and it is a new fight. */
const APART = 6;
/** Under the load, or near enough to it to be hit. */
const under = (x: number, y: number) => Math.abs(x - 17.5) < LOAD_SIZE.w / 2 + 0.3 && Math.abs(y - 15.45) < LOAD_SIZE.d / 2 + 0.3;

export function play(o: Setup): Row {
  const { players, n, limit = 10, seconds = 360, tipsy = 1.3 } = o;
  const seed = 7000 + n * 7919 + players;
  const rng = makeRng(seed ^ 0xb07);
  const trial = TRIALS[o.trial ?? 'none'];
  const tuning = o.tuning ?? trial.tuning, stock = o.stock ?? trial.stock;
  const round = new FreeForAll({
    seconds, limit, slots: Array.from({ length: players }, (_, i) => i), seed, map: o.map ?? 'deadletter', shelves: o.shelves ?? 'usual', humor: 'clean',
    rules: { damage: o.hits ?? 1, ...((o.roster ?? 'c1') === 'c1' ? { off: ROSTER_OFF } : {}), ...(tuning ? { tuning } : {}), ...(stock ? { stock } : {}), ...o.rules },
  });
  const { world } = round;
  const { map } = world;
  const rooms = ROOMS[o.map ?? 'deadletter'] ?? [];
  const about = (x: number, y: number) => world.underfoot(x, y);
  const look = (a: readonly [number, number, number], b: readonly [number, number, number]) => sees(about, a, b);
  const bots = Array.from({ length: players }, (_, i) => new Hunter(i, look, rng, tipsy));
  for (const b of bots) b.pads = map.pads.map(([x, y, z = 0]) => [x, y, z + 0.2] as const);
  const toys = toysOf(map);
  /** Everything there is to take, by name. */
  let wares: Array<{ at: readonly [number, number, number]; id: WeaponId }> = [];
  const worth = (id: WeaponId) => (POWER.includes(id) ? 4.5 : RARITIES.indexOf(weapon(id).rarity));
  if (o.trades) for (const b of bots) Object.assign(b, { wares: () => wares, worth });
  const now = () => world.tick / TICK_HZ;

  const row: Row = {
    players, n, seed, secs: 0, scores: [], reached: false, sudden: false, first: -1, leads: 0, half: [], order: Array.from({ length: players }, () => ''), outs: [], equips: [], duels: [], sent: {}, drops: [], turns: [], damage: {},
    alive: 0, bare: 0, rooms: {}, heals: 0, dealt: 0, climbs: 0, met: Array.from({ length: players }, () => -1), big: {},
    lives: [], gold: 0, stood: [], stocked: 0, shelves: map.pads.length - 1, taken: map.pads.map(() => 0), strong: Array.from({ length: players + 1 }, () => 0),
  };
  const born = (f: Fighter, k: number, at: number): Life => ({ slot: f.slot, k, at: +at.toFixed(2), secs: 0, end: 'over', spot: [f.body.x, f.body.y, f.body.z].map((v) => v.toFixed(1)).join(), first: null, w: null, pad: -1, armed: false, bare: 0, seek: 0, fight: 0, heal: 0, idle: 0, none: 0, saw: 0, beside: 0, tries: 0, lost: 0, broke: 0, gave: 0 });
  const living = new Map<number, Life>([...world.fighters.values()].map((f) => [f.slot, born(f, 0, 0)]));
  /** What each of them has set out for, as the bot has it. */
  const errands = new Map<number, { what: string; to: readonly [number, number, number]; left: number }>();
  const finish = (l: Life, end: Life['end'], armed: boolean) => {
    const round2 = (v: number) => +v.toFixed(2);
    for (const k of ['bare', 'seek', 'fight', 'heal', 'idle', 'none', 'saw', 'beside'] as const) l[k] = round2(l[k]);
    row.lives.push({ ...l, secs: round2(now() - l.at), end, armed });
    living.delete(l.slot);
    errands.delete(l.slot);
  };
  const usable = (f: Fighter) => !!f.hand && !(f.hand.id === 'aurum' && f.hand.charges <= 0);
  let filled = -1;
  const life = Array.from({ length: players }, () => 0);
  const level = Array.from({ length: players }, () => 0);
  const whole = Array.from({ length: players }, () => 0);
  const full = world.rules.health;

  /* ---------- who did what with which ---------- */

  /** The last weapon anybody used on the way to this, and whether there was anything in between. */
  const source = (cause: number): { w: WeaponId | null; direct: boolean } => {
    let first = true;
    for (let c = world.causes.get(cause); c; c = c.parent === NOBODY ? undefined : world.causes.get(c.parent)) {
      if (c.what in WEAPONS) return { w: c.what as WeaponId, direct: first };
      if (c.kind !== 'throw' && c.kind !== 'swing') first = false;
    }
    return { w: null, direct: false };
  };
  const inHand: Array<{ ref: object | null; at: Equip | null; swings: number; had: number }> = Array.from({ length: players }, () => ({ ref: null, at: null, swings: 0, had: 0 }));
  /** Whatever they did with it, for as long as it can still be said to be that weapon's doing. */
  const lately = (slot: number, w: WeaponId): Equip | undefined => (inHand[slot]!.at?.w === w ? inHand[slot]!.at! : row.equips.findLast((e) => e.slot === slot && e.w === w && now() - e.from - e.secs < 8));
  const open = new Map<string, { /** Who struck first, and whom. */ a: number; b: number; from: number; last: number; to: [number, number] }>();
  const shut = (key: string, end: Duel['end']) => {
    const d = open.get(key)!;
    open.delete(key);
    row.duels.push({ secs: +(d.last - d.from).toFixed(2), end, toFirst: Math.round(d.to[0]), toSecond: Math.round(d.to[1]) });
  };
  let load: Drop | null = null;
  const hurt = world.hurt.bind(world);
  world.hurt = (t: Fighter, h: Blow): number => {
    const had = Math.max(0, t.hp) + t.guard;
    const from = world.events.length;
    const did = hurt(t, h);
    if (!did) return did;
    const e = world.events.slice(from).find((q) => q.k === 'hit' && q.p === t.slot);
    const by = e?.k === 'hit' ? e.by : -1;
    const real = had - Math.max(0, t.hp) - t.guard;
    const { w, direct } = source(h.cause);
    const what = world.causes.get(h.cause)?.what ?? '?';
    const share = (e?.k === 'hit' ? e.d : real) / full;
    if (share >= 0.5) {
      const b = (row.big[w ?? what] ??= [0, 0, 0]);
      b[0]++;
      if (share >= 0.7) b[1]++;
      if (share >= 1) b[2]++;
    }
    if (what === 'load' && load) load.hit++;
    if (by < 0 || by === t.slot) return did;
    row.dealt += real;
    const plain = direct && !h.key.startsWith('t') && h.kind !== 'wall';
    const d = (row.damage[w ?? what] ??= [0, 0]);
    d[plain ? 0 : 1] += real;
    if (w) {
      const q = lately(by, w);
      if (q) {
        q.dealt += real;
        q.hits++;
        if (plain) q.own += real;
      }
    }
    if (row.first < 0) row.first = +now().toFixed(2);
    const key = by < t.slot ? `${by}-${t.slot}` : `${t.slot}-${by}`;
    let duel = open.get(key);
    if (duel && now() - duel.last > APART) {
      shut(key, 'apart');
      duel = undefined;
    }
    if (!duel) open.set(key, (duel = { a: by, b: t.slot, from: now(), last: now(), to: [0, 0] }));
    duel.last = now();
    duel.to[t.slot === duel.a ? 0 : 1] += real;
    return did;
  };
  const inner = world as unknown as { kill(t: Fighter, how: { cause: number; kind: string; speed: number }, within?: number): void };
  const kill = inner.kill.bind(world);
  inner.kill = (t, how, within) => {
    if (t.dead > 0) return;
    const { w, direct } = source(how.cause);
    const born = life[t.slot]!;
    const armed = Array.from(world.fighters.values(), (f) => f.hand?.id ?? null);
    const mine = living.get(t.slot);
    if (mine) finish(mine, 'died', !!t.hand);
    kill(t, how, within);
    const r = round.rulings.at(-1)!;
    const by = r.by;
    const gun = r.via && r.via !== r.what && r.via in WEAPONS ? (r.via as WeaponId) : w;
    const plain = direct && how.kind !== 'wall' && how.kind !== 'edge' && r.what in WEAPONS && gun === w;
    row.outs.push({ t: +now().toFixed(1), by, p: t.slot, what: r.what, via: r.via, w: gun, direct: plain, life: +(now() - born).toFixed(1), room: roomAt(rooms, t.body.x, t.body.y, Math.max(0, t.body.z)), power: by >= 0 && POWER.some((id) => id === armed[by]), had: +(now() - whole[t.slot]!).toFixed(2) });
    if (r.what === 'load' && load) load.killed++;
    row.order[t.slot] += 'd';
    if (by >= 0 && by !== t.slot) {
      row.order[by] += 'k';
      const q = gun && lately(by, gun);
      if (q) (q.kills++, plain || q.env++);
    }
    for (const [key, d] of [...open]) if (d.a === t.slot || d.b === t.slot) {
      const other = d.a === t.slot ? d.b : d.a;
      // One of the two did it, or somebody else came along and spoiled it.
      if (now() - d.last > APART) shut(key, 'apart');
      else { d.last = now(); shut(key, by !== other ? 'other' : other === d.a ? 'first' : 'second'); }
    }
  };

  let snap: RoundSnapshot = round.snapshot(true);
  let lead = -1;
  let turn: { row: Turn; until: number; who: Map<number, [number, number]> } | null = null;
  const belts = map.layout.filter((p) => p.look === 'belt' && p.opens?.belt);
  const riding = (f: Fighter) => belts.some((p) => Math.abs(f.body.x - p.x) < p.size!.w / 2 && Math.abs(f.body.y - p.y) < p.size!.d / 2) && Math.abs(f.body.z - 2.18) < 0.3;
  const noLoad = (x: number, y: number) => world.underfoot(x, y).filter((s: Solid) => !(s.kind === 'rect' && s.w === LOAD_SIZE.w && s.d === LOAD_SIZE.d));
  const half: number[][] = [];

  while (!round.over) {
    const gear: Array<readonly [number, number, number]> = [];
    wares = [];
    for (const t of world.things.values()) if (t.spec.weapon && t.held < 0 && t.fuse <= 0 && t.z < t.floor + 0.6) {
      gear.push([t.x, t.y, t.z]);
      if (weapon(t.spec.weapon).slot === 'weapon') wares.push({ at: [t.x, t.y, t.z], id: t.spec.weapon });
    }
    const before = world.supply.pads.map((p) => p.thing);
    round.tick(new Map(bots.map((b, i) => [i, b.think(snap, [], TICK_DT, gear, world.ways, toys)])));
    snap = { ...round.snapshot(false) };
    const t = now();
    if (world.tick % 30 === 0) half.push(round.scores().sort((a, b) => a.slot - b.slot).map((s) => s.score));
    for (const e of snap.e ?? []) {
      if (e.k === 'back') {
        life[e.p] = t;
        const f = world.fighters.get(e.p)!;
        if (!living.has(e.p)) living.set(e.p, born(f, row.lives.filter((l) => l.slot === e.p).length, t));
      }
      else if (e.k === 'ate') row.heals++;
      else if (e.k === 'drop') { const w = weaponFromCode(e.w); if (w) row.sent[w] = (row.sent[w] ?? 0) + 1; }
      else if (e.k === 'gig' && e.id === 'load' && e.s === 0) {
        // Whoever is nearest a lever. There is no other way to do it.
        const by = [...world.living()].sort((a, b) => near(a) - near(b))[0];
        load = { by: by?.slot ?? -1, from: by ? (by.body.z > 7 ? 'crane' : 'hall') : '?', under: world.living().filter((f) => under(f.body.x, f.body.y) && f.body.z < 3).length, hit: 0, killed: 0, covered: 0, blocked: 0, denied: 0 };
        row.drops.push(load);
      } else if (e.k === 'gig' && e.id === 'works' && e.s === 1 && !turn) {
        const riders = world.living().filter(riding);
        const by = [...world.living()].sort((a, b) => nearS(a) - nearS(b))[0];
        const q: Turn = { by: by?.slot ?? -1, from: by ? (by.body.z > 5 ? 'control' : 'hall') : '?', riders: riders.length, moved: 0, fights: [...open.values()].filter((d) => t - d.last < 3 && riders.some((f) => f.slot === d.a || f.slot === d.b)).length, hurtSoon: 0, outSoon: 0 };
        row.turns.push(q);
        turn = { row: q, until: t + 3, who: new Map(riders.map((f) => [f.slot, [f.body.x, f.body.y]])) };
      } else if (turn && t < turn.until && e.k === 'hit' && turn.who.has(e.p)) turn.row.hurtSoon++;
      else if (turn && t < turn.until && e.k === 'kill' && turn.who.has(e.p)) turn.row.outSoon++;
    }
    if (turn && t >= turn.until) {
      for (const [slot, [x, y]] of turn.who) { const f = world.fighters.get(slot)!; if (f.dead <= 0 && Math.hypot(f.body.x - x, f.body.y - y) > 3) turn.row.moved++; }
      turn = null;
    }
    // While it is lying there: who is behind it, from whom, and who came for what is under it.
    const box = world.machines.cargo;
    if (load && box?.mood === 'lie' && world.tick % 6 === 0) {
      const live = world.living();
      for (const a of live) {
        if (Math.hypot(a.body.x - 17.5, a.body.y - 15.45) < 3.2 && a.body.z < 3) load.covered += 0.2;
        if (bots[a.slot]!.mood === 'arm' && Math.hypot(a.body.x - 17.5, a.body.y - 14.75) < 2.6 && a.body.z < 2.5) load.denied += 0.2;
        for (const b of live) if (a.slot < b.slot && Math.hypot(a.body.x - b.body.x, a.body.y - b.body.y) < 14) {
          const [p, q] = [[a.body.x, a.body.y, a.body.z + EYES], [b.body.x, b.body.y, b.body.z + EYES]] as const;
          if (!look(p, q) && sees(noLoad, p, q)) load.blocked += 0.2;
        }
      }
    }
    for (const f of world.fighters.values()) {
      const h = inHand[f.slot]!;
      // Count completed attacks (including misses) against the weapon held at the start of the tick.
      // Ammo deltas would miss every unlimited attack and go negative when a rifle reloads.
      if (h.at) h.at.attacks += Math.max(0, f.stats.swings - h.swings);
      h.swings = f.stats.swings;
      if (f.hand !== h.ref) {
        if (h.at) {
          Object.assign(h.at, { secs: +(t - h.at.from).toFixed(1), left: h.had, end: f.dead > 0 ? 'died' : f.hand ? 'swapped' : h.had > (weapon(h.at.w).costs ?? 1) ? 'thrown' : 'empty' });
          if (h.at.end === 'empty') h.at.left = 0;
          row.equips.push(h.at);
        }
        h.ref = f.hand;
        const pad = f.hand ? world.supply.pads.findIndex((p, i) => before[i]! >= 0 && p.thing < 0 && Math.hypot(f.body.x - p.x, f.body.y - p.y) < 2 && Math.abs(f.body.z - p.z) < 1.5) : -1;
        const good = pad === 0;
        if (pad >= 0) row.taken[pad]!++;
        h.at = f.hand ? { w: f.hand.id, slot: f.slot, from: t, secs: 0, good, pad, dealt: 0, own: 0, hits: 0, kills: 0, env: 0, attacks: 0, full: f.hand.charges, left: 0, end: 'over' } : null;
      }
      if (f.hand) h.had = f.hand.charges;
      if (f.dead > 0 || f.plunge > 0) continue;
      if (f.hp + f.guard >= full * 0.9) whole[f.slot] = t;
      const mine = living.get(f.slot);
      if (mine) {
        const bot = bots[f.slot]!;
        if (mine.first === null && usable(f)) Object.assign(mine, { first: +(t - mine.at).toFixed(2), w: f.hand!.id, pad: h.at?.pad ?? -1 });
        const go = (bot as unknown as { errand: { what: string; to: readonly [number, number, number]; left: number } | null }).errand;
        const was = errands.get(f.slot);
        if (was && was !== go && !f.hand) {
          const there = wares.some((q) => Math.hypot(q.at[0] - was.to[0], q.at[1] - was.to[1]) < 0.8 && Math.abs(q.at[2] - was.to[2]) < 0.8);
          mine[!there ? 'lost' : was.left <= 0 || Math.hypot(was.to[0] - f.body.x, was.to[1] - f.body.y) < 1 ? 'gave' : 'broke']++;
        }
        if (was !== go) {
          if (go?.what === 'arm') { errands.set(f.slot, go); mine.tries++; } else errands.delete(f.slot);
        }
        if (!f.hand) {
          mine.bare += TICK_DT;
          mine[bot.mood === 'arm' ? 'seek' : bot.mood === 'heal' ? 'heal' : bot.mood === 'fight' || bot.mood === 'chase' || bot.mood === 'flank' ? 'fight' : 'idle'] += TICK_DT;
          if (!wares.length) mine.none += TICK_DT;
          if (world.tick % 6 === f.slot % 6 && wares.some((q) => Math.hypot(q.at[0] - f.body.x, q.at[1] - f.body.y) < 12 && look([f.body.x, f.body.y, f.body.z + EYES], [q.at[0], q.at[1], q.at[2] + 0.4]))) mine.saw += TICK_DT * 6;
          if (wares.some((q) => Math.hypot(q.at[0] - f.body.x, q.at[1] - f.body.y) < 0.95 && Math.abs(q.at[2] - f.body.z) < 0.6)) mine.beside += TICK_DT;
        }
      }
      if (row.met[f.slot]! < 0 && world.tick % 5 === 0 && world.living().some((o) => o !== f && Math.hypot(o.body.x - f.body.x, o.body.y - f.body.y) < 14 && look([f.body.x, f.body.y, f.body.z + EYES], [o.body.x, o.body.y, o.body.z + EYES]))) row.met[f.slot] = +t.toFixed(1);
      row.alive += TICK_DT;
      if (!f.hand) row.bare += TICK_DT;
      const r = roomAt(rooms, f.body.x, f.body.y, f.body.z);
      row.rooms[r] = (row.rooms[r] ?? 0) + TICK_DT;
      const l = f.body.z < 4.2 ? 0 : f.body.z < 6.6 ? 1 : 2;
      if (l !== level[f.slot] && f.body.vz === 0) { if (l > level[f.slot]!) row.climbs++; level[f.slot] = l; }
    }
    const ps = world.supply.pads;
    if (ps[0]!.thing >= 0) {
      row.gold += TICK_DT;
      if (filled < 0) filled = t;
    } else if (filled >= 0) {
      row.stood.push(+(t - filled).toFixed(1));
      filled = -1;
    }
    row.stocked += ps.slice(1).filter((p) => p.thing >= 0).length * TICK_DT;
    row.strong[[...world.fighters.values()].filter((f) => f.hand && POWER.includes(f.hand.id)).length]! += TICK_DT;
    const l = round.leaders;
    if (l.length === 1 && l[0] !== lead) { if (lead >= 0) row.leads++; lead = l[0]!; }
  }
  for (const key of [...open.keys()]) shut(key, 'apart');
  for (const h of inHand) if (h.at) row.equips.push({ ...h.at, secs: +(now() - h.at.from).toFixed(1), left: h.had, end: 'over' });
  for (const l of [...living.values()]) finish(l, 'over', !!world.fighters.get(l.slot)!.hand);
  const scores = round.scores().sort((a, b) => a.slot - b.slot);
  row.secs = +(round.tickCount / TICK_HZ).toFixed(1);
  row.scores = scores.map((s) => s.score);
  row.reached = Math.max(...row.scores) >= limit;
  row.sudden = round.sudden;
  row.half = half[Math.floor(half.length / 2)] ?? [];
  row.stocked /= Math.max(1, round.tickCount / TICK_HZ);
  for (const k of ['alive', 'bare', 'gold', 'stocked'] as const) row[k] = +row[k].toFixed(2);
  row.strong = row.strong.map((v) => +v.toFixed(1));
  for (const k of Object.keys(row.rooms)) row.rooms[k] = +row.rooms[k]!.toFixed(1);
  for (const e of row.equips) [e.dealt, e.own] = [Math.round(e.dealt), Math.round(e.own)];
  return row;
}
const near = (f: Fighter) => Math.min(Math.hypot(f.body.x - 21.4, f.body.y - 12.8) + Math.abs(f.body.z - 7.6), Math.hypot(f.body.x - 14.6, f.body.y - 20.3) + Math.abs(f.body.z - 1.9));
const nearS = (f: Fighter) => Math.min(Math.hypot(f.body.x - 15.4, f.body.y - 6.9) + Math.abs(f.body.z - 5.5), Math.hypot(f.body.x - 25.9, f.body.y - 17.7) + Math.abs(f.body.z - 1.9));
