import { asIs, type Placed } from '../shared/sim/chaos/things.ts';
import type { StreetMap } from '../shared/sim/chaos/maps.ts';
import { TICK_DT } from '../shared/constants.ts';
import { SPUN } from '../shared/sim/chaos/gigs.ts';
import { blowing, running, sideways, untilGust } from '../shared/sim/movement.ts';
import type { RoundEvent } from '../shared/sim/round.ts';

/** What both views show and say about the things only one street does. The drawing is their own business. */
export type GigEvent = Extract<RoundEvent, { k: 'gig' }>;
export interface GigLook {
  text: string;
  color: string;
  size: number;
  /** A ring on the ground this wide. */
  ring?: number;
  /** How much the picture jumps. */
  kick?: number;
  sparks?: number;
  confetti?: boolean;
}
const PINK = '#ff8ab8';
const GOLD = '#ffd45c';
const MINT = '#6ff2cf';
const LOOKS: Record<string, readonly GigLook[]> = {
  coin: [{ text: 'INSERT COIN', color: PINK, size: 0.5, sparks: 6 }],
  claw: [
    { text: 'THE CLAW', color: PINK, size: 0.75, ring: 1.4 },
    { text: 'GOT ONE', color: GOLD, size: 0.6, ring: 1.6, kick: 0.4 },
    { text: 'OOPS', color: PINK, size: 0.55 },
    { text: 'NOTHING', color: '#c9d2f2', size: 0.45 },
  ],
  ball: [{ text: 'CLONK', color: GOLD, size: 0.55, kick: 0.25, sparks: 14 }, { text: 'WHAM', color: '#ffffff', size: 0.9, ring: 2.4, kick: 0.9, sparks: 20 }],
  bass: [{ text: 'WUB', color: PINK, size: 0.6, ring: 1.6 }, { text: 'DROP', color: PINK, size: 1.1, ring: 6, kick: 1 }],
  valet: [{ text: 'DING', color: GOLD, size: 0.5 }, { text: 'YOUR CAR', color: GOLD, size: 0.8, kick: 0.3 }],
  pool: [{ text: 'PHEW', color: MINT, size: 0.4 }, { text: 'BZZZZT', color: '#fff6a0', size: 1, kick: 0.5, sparks: 30 }, { text: 'UH OH', color: '#fff6a0', size: 0.65, sparks: 12 }],
  splash: [{ text: 'SPLASH', color: '#9fdcff', size: 0.5, ring: 1.4 }, { text: 'CANNONBALL', color: '#9fdcff', size: 0.95, ring: 3.4, kick: 0.5 }],
  barge: [{ text: 'HONK', color: GOLD, size: 0.6 }, { text: 'BONK', color: '#ffffff', size: 0.9, ring: 2, kick: 0.6, sparks: 8 }],
  weir: [{ text: 'SPLOSH', color: '#9fdcff', size: 0.7, ring: 1.8 }, { text: 'PLOP', color: '#9fdcff', size: 0.4 }],
  bridge: [{ text: 'DING DING', color: GOLD, size: 0.6 }],
  cart: [{ text: 'MIND THE CART', color: GOLD, size: 0.85, ring: 2, kick: 0.6, sparks: 14 }],
  ore: [
    { text: 'TINK', color: '#c9d2f2', size: 0.45, sparks: 5 },
    { text: 'GOLD', color: GOLD, size: 0.6, sparks: 16 },
    { text: 'MOTHERLODE', color: GOLD, size: 1.1, ring: 3, kick: 0.6, sparks: 40, confetti: true },
    { text: 'UH OH', color: '#d8b8a0', size: 0.6, sparks: 6 },
  ],
  cavein: [{ text: 'CAVE IN', color: '#ffb38a', size: 1.05, ring: 3.2, kick: 0.8 }],
  bell: [{ text: 'DING DONG', color: GOLD, size: 0.7 }],
  load: [{ text: 'SKREEEE', color: '#ffe9ae', size: 0.8 }, { text: 'WHUMP', color: '#ffffff', size: 1.4, ring: 4, kick: 1, sparks: 10 }],
  chandelier: [{ text: 'CREEEAK', color: '#ffe9ae', size: 0.7 }, { text: 'CRASH', color: '#ffffff', size: 1.3, ring: 4, kick: 1, sparks: 46 }],
  ghost: [{ text: 'OOOOOOH', color: '#a8e8ff', size: 0.55 }, { text: 'BOO', color: '#a8e8ff', size: 0.7, kick: 0.2 }],
  slam: [{ text: 'SLAM', color: '#ffffff', size: 0.8, kick: 0.3, sparks: 8 }],
  house: [{ text: 'THE WALLS ARE MOVING', color: '#b98aff', size: 1, ring: 5, kick: 0.7 }],
  moving: [{ text: '', color: '#b98aff', size: 0 }, { text: '', color: '#b98aff', size: 0, kick: 0.35 }, { text: '', color: '#b98aff', size: 0 }],
  stack: [{ text: 'LOOK OUT', color: '#ffcb45', size: 1, ring: 3 }, { text: 'TIMBER', color: '#ffcb45', size: 0.9 }],
  landslide: [{ text: 'CRRRUNCH', color: '#ffffff', size: 1.4, ring: 5, kick: 1, sparks: 46 }],
  topple: [{ text: 'THUD', color: '#d8a878', size: 0.7, ring: 1.8, kick: 0.45 }],
  floor: [{ text: 'CREAK', color: '#d8b8a0', size: 0.42 }, { text: 'SNAP', color: '#ffffff', size: 0.6 }],
  shelf: [{ text: 'WOBBLE', color: '#d8b8a0', size: 0.42 }],
  crack: [{ text: 'CRUMBLE', color: '#ffd98a', size: 0.6 }, { text: 'SECRET', color: GOLD, size: 0.8, ring: 2, kick: 0.4, sparks: 18 }],
  plaster: [{ text: '', color: '#ffffff', size: 0 }, { text: 'CRUNCH', color: '#fff6ea', size: 0.7, kick: 0.25, sparks: 14 }],
  glass: [{ text: '', color: '#dff4ff', size: 0 }, { text: 'SMASH', color: '#dff4ff', size: 0.7, kick: 0.25, sparks: 20 }],
  lever: [{ text: 'CLUNK', color: MINT, size: 0.5, sparks: 6 }],
  plate: [{ text: 'CLICK', color: MINT, size: 0.6 }],
  passage: [{ text: 'WHOOSH', color: '#b98aff', size: 0.5 }, { text: 'TA DA', color: '#d8c4ff', size: 0.55 }],
  armor: [{ text: 'CREAK', color: '#c7cff2', size: 0.5 }, { text: 'WHOMP', color: '#ffffff', size: 0.9, ring: 2.2, kick: 0.5 }],
  bumper: [{ text: 'DING', color: '#ffd45c', size: 0.75, ring: 1.6, kick: 0.2, sparks: 10 }, { text: 'DING', color: '#ffd45c', size: 0.4 }],
  target: [{ text: 'DONK', color: '#ffffff', size: 0.5 }, { text: 'BONUS', color: GOLD, size: 0.7, sparks: 14 }],
  vault: [{ text: 'CLUNK', color: '#c7cff2', size: 0.7 }, { text: 'OPEN', color: GOLD, size: 0.8, ring: 2, sparks: 14 }],
  spinner: [{ text: 'WHACK', color: '#ffffff', size: 0.9, ring: 1.4, kick: 0.45 }],
  gale: [{ text: 'ACHOO', color: '#dff4ff', size: 0.9, kick: 0.3 }, { text: 'WHOOSH', color: '#dff4ff', size: 0.6 }],
  works: [{ text: 'CLANK', color: '#d8b8a0', size: 0.5 }, { text: 'WHOOSH', color: '#8fe0ff', size: 0.9, kick: 0.25 }],
  boulder: [{ text: 'RUMBLE', color: '#d8b8a0', size: 0.9, kick: 0.4 }, { text: 'SQUASH', color: '#ffffff', size: 1, ring: 1.8, kick: 0.6 }, { text: 'CRASH', color: '#d8b8a0', size: 0.8, ring: 2.6, kick: 0.6 }],
  gas: [{ text: 'PSSSST', color: '#b8e06a', size: 0.55 }, { text: 'WHUMPH', color: '#d8f28a', size: 1, ring: 3, kick: 0.6 }],
  midnight: [{ text: 'MIDNIGHT', color: '#b98aff', size: 1.1, kick: 0.2 }],
  recital: [{ text: 'BY REQUEST', color: PINK, size: 0.8, ring: 4 }],
  press: [
    { text: 'STAND CLEAR', color: '#ffcb45', size: 0.6, sparks: 6 },
    { text: 'KA-CHUNK', color: '#ffffff', size: 1, ring: 3, kick: 0.6, sparks: 18 },
    { text: 'UPGRADED', color: GOLD, size: 0.95, ring: 2, sparks: 30, confetti: true },
    { text: 'POP', color: '#c9d2f2', size: 0.5, sparks: 6 },
  ],
  dog: [
    { text: 'GRRRRR', color: '#ff8a6b', size: 0.7, kick: 0.15 },
    { text: 'CHOMP', color: '#ffffff', size: 0.9, ring: 1.3, kick: 0.45 },
    { text: 'ZZZ', color: '#a8c8ff', size: 0.45 },
    { text: 'GOOD BOY', color: MINT, size: 0.85, ring: 1.6, sparks: 14, confetti: true },
    { text: 'YIP', color: '#ffd98a', size: 0.5 },
  ],
  magnet: [
    { text: 'MMMMMMM', color: '#8fb4ff', size: 0.7, ring: 2.1, sparks: 10 },
    { text: 'CLANG', color: '#ffffff', size: 0.9, ring: 2.1, kick: 0.4, sparks: 24 },
    { text: 'CLUNK', color: '#8fb4ff', size: 0.6, kick: 0.2 },
    { text: 'NOTHING', color: '#c9d2f2', size: 0.45 },
  ],
  horn: [{ text: 'HOOOOONK', color: '#ffc23b', size: 1, ring: 2.4, kick: 0.3 }],
  flytrap: [{ text: 'CHOMP', color: '#ff7a9c', size: 0.85, ring: 1.3, kick: 0.35 }, { text: 'PTOOEY', color: '#a8e05a', size: 0.7 }],
};
const SPIN: Record<number, GigLook> = {
  [SPUN.nothing]: { text: 'UNLUCKY', color: '#c9d2f2', size: 0.5 },
  [SPUN.coins]: { text: 'WINNER', color: GOLD, size: 0.65, sparks: 12 },
  [SPUN.jackpot]: { text: 'JACKPOT', color: GOLD, size: 1.1, ring: 3, kick: 0.6, sparks: 40, confetti: true },
  [SPUN.ducks]: { text: 'DUCK DUCK DUCK', color: '#ffd23f', size: 0.7, kick: 0.2 },
  [SPUN.fridge]: { text: 'FRIDGE', color: '#dfe6ff', size: 0.8, kick: 0.3 },
};
export function gigLook(e: GigEvent): GigLook | null {
  if (e.id === 'slots') return e.s === 0 ? { text: 'SPINNING', color: GOLD, size: 0.45, sparks: 5 } : (SPIN[e.n ?? 0] ?? null);
  const look = LOOKS[e.id]?.[e.s];
  return look?.size ? look : null;
}
/**
 * One lever turns the whole of Dead Letter's sorter round, and it has four sides, so it says so four times in the same instant.
 * That is one thing happening. The side nearest to whoever is looking says it, and these are the others, which keep it to
 * themselves. Every one of them still turns its own arrows round.
 */
export function chorus(events: readonly RoundEvent[], map: string, me: { x: number; y: number } | null | undefined): ReadonlySet<RoundEvent> {
  const quiet = new Set<RoundEvent>();
  if (map !== 'deadletter') return quiet;
  for (const s of [0, 1]) {
    const all = events.filter((e): e is GigEvent => e.k === 'gig' && e.id === 'works' && e.s === s);
    const far = (e: GigEvent) => (me ? Math.hypot(e.x / 100 - me.x, e.y / 100 - me.y) : 0);
    const one = all.reduce<GigEvent | null>((a, e) => (a && far(a) <= far(e) ? a : e), null);
    for (const e of all) if (e !== one) quiet.add(e);
  }
  return quiet;
}

/** Air coming up out of the ground: where, whether it is now, and how nearly. */
export interface Vent {
  p: Placed;
  /** 0 to 1: how hard it is blowing. */
  on: number;
  /** Seconds until it does. */
  soon: number;
}
/** The map as it is this minute, for the parts that are something else while they are switched on. */
export function nowMap(map: StreetMap, things: ReadonlyArray<{ id: number; broken: boolean }> | null | undefined): StreetMap {
  if (!things || !map.layout.some((p) => p.opens)) return map;
  const on = new Set<number>();
  for (const t of things) if (t.broken && t.id < map.layout.length) on.add(t.id);
  return { ...map, layout: map.layout.map((p, i) => asIs(p, on.has(i))) };
}
export function vents(map: StreetMap, tick: number): Vent[] {
  const out: Vent[] = [];
  for (const p of map.layout) if (p.gust && !sideways(p.gust)) out.push({ p, on: blowing(p.gust, tick) ? 1 : 0, soon: untilGust(p.gust, tick) });
  return out;
}
/** Marks on anything that carries you, moving the way it does: x, y, height, and which way. */
export interface Mark {
  x: number;
  y: number;
  z: number;
  a: number;
  /** 0 to 1, so they come and go at the ends. */
  k: number;
  water: boolean;
}
export function marks(map: StreetMap, tick: number, most = 90): Mark[] {
  const out: Mark[] = [];
  for (const p of map.layout) {
    if (p.gust && sideways(p.gust) && p.size && blowing(p.gust, tick)) {
      // Going past at head height, in a hurry.
      const { x: vx = 0, y: vy = 0, up } = p.gust;
      const [a, along] = [Math.atan2(vy, vx), Math.abs(vx) > Math.abs(vy)];
      const [long, wide] = along ? [p.size.w, p.size.d] : [p.size.d, p.size.w];
      const n = Math.min(26, Math.round(long * wide * 0.9));
      for (let i = 0; i < n && out.length < most; i++) {
        const k = (((i * 0.618 + (tick / 30) * (Math.hypot(vx, vy) / long)) % 1) + 1) % 1;
        const side = ((((i * 7) % n) + 0.5) / n - 0.5) * wide;
        const [ux, uy] = [Math.cos(a), Math.sin(a)];
        out.push({ x: p.x + ux * (k - 0.5) * long - uy * side, y: p.y + uy * (k - 0.5) * long + ux * side, z: (p.z ?? 0) + p.size.h + 0.15 + ((i * 5) % 7) * 0.13 * Math.min(1.4, up), a, k: Math.min(1, Math.min(k, 1 - k) * 6), water: true });
      }
    }
    if (!(p.belt || p.fill) || !p.size || !running(p, tick)) continue;
    // Even a swimming pool is not quite still.
    const { x: vx, y: vy } = p.belt ?? { x: 0.22, y: 0 };
    const v = Math.hypot(vx, vy);
    const a = Math.atan2(vy, vx);
    const along = Math.abs(vx) > Math.abs(vy);
    const [long, wide] = along ? [p.size.w, p.size.d] : [p.size.d, p.size.w];
    const water = p.look === 'water';
    const step = water ? 2.1 : 0.75;
    const n = Math.floor(long / step);
    const rows = water ? Math.max(1, Math.round(wide / 1.2)) : 1;
    for (let r = 0; r < rows; r++) for (let i = 0; i < n && out.length < most; i++) {
      // Water is less organised.
      const jig = water ? ((i * 7 + r * 13) % 10) / 10 : 0;
      const s = ((((i + jig) * step + (tick / 30) * v) % (n * step)) + n * step) % (n * step);
      const side = rows > 1 ? ((r + 0.5 + (water ? (((i * 5 + r * 3) % 7) - 3) * 0.05 : 0)) / rows - 0.5) * wide : 0;
      const t = (s / (n * step) - 0.5) * long;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      out.push({ x: p.x + ux * t - uy * side, y: p.y + uy * t + ux * side, z: (p.z ?? 0) + p.size.h + (p.fill ?? 0), a, k: Math.min(1, Math.min(s, n * step - s) / 0.5), water });
    }
  }
  return out;
}

/** How dark it is, 0 to 1. It comes up quickly and goes slowly, like most bad ideas. */
export function midnightAt(map: StreetMap, tick: number): number {
  const m = map.gigs?.midnight;
  if (!m || !blowing(m, tick)) return 0;
  const t = (tick * TICK_DT + m.from) % m.every;
  return Math.min(1, t / 0.4, (m.lasts - t) / 0.8);
}
