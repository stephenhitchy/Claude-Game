import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import { ARENA } from '../../shared/sim/arena.ts';
import { blastOf, thingSpec } from '../../shared/sim/chaos/things.ts';
import { GRAB_RADIUS, TAXI } from '../../shared/sim/lastSlice.ts';
import type { LootRow } from '../../shared/sim/round.ts';
import type { WorldView } from '../net/game.ts';
import type { ThingView } from '../net/things.ts';

/**
 * Who gets to be seen when there is not room for everybody. The order is:
 *
 *   you, danger, opponents, objectives, things to pick up, the street, effects
 *
 * Nothing in here draws, and nothing in here is a rule of the game. It decides
 * what is worth drawing, so it can be tested without a screen.
 */

/** How much of the show you want. `full` is what the game looked like before any of this. */
export type EffectsLevel = 'full' | 'clear' | 'fewest';
export interface Level {
  /** Smoke and dust open up around owls once the bang itself is over. */
  part: boolean;
  /** How long smoke hangs about, next to `full`. */
  linger: number;
  /** Decoration left when explosions follow each other: first, second, third, and the rest. */
  chain: readonly [number, number, number, number];
  /** Share of loose bits: feathers, dust, sparks, crumbs. */
  bits: number;
  /** The white flash across the whole screen. */
  glare: number;
  /** The lens coming apart at the edges of the picture. */
  fringe: number;
  /** Comic-book words, and the stars behind them. */
  words: number;
  /** Coins lying on top of each other are drawn as one heap. */
  heaps: boolean;
}
export const LEVELS: Record<EffectsLevel, Level> = {
  full: { part: false, linger: 1, chain: [1, 1, 1, 1], bits: 1, glare: 1, fringe: 1, words: 1, heaps: false },
  clear: { part: true, linger: 0.66, chain: [1, 0.7, 0.45, 0.3], bits: 1, glare: 0.8, fringe: 0.4, words: 1, heaps: true },
  fewest: { part: true, linger: 0.42, chain: [0.5, 0.3, 0.2, 0.15], bits: 0.3, glare: 0, fringe: 0, words: 0.6, heaps: true },
};

/* ---------- danger ---------- */

export interface Peril {
  /** Seconds until it happens to you. */
  eta: number;
  what: 'blast' | 'road' | 'drop' | 'flying';
}
/** A clock on something that is about to go off, and how far away is far enough. */
export interface Fuse {
  id: number;
  x: number;
  y: number;
  /** The floor it is on. */
  z: number;
  r: number;
  left: number;
}
/** Everything that is lit, nearest first. You only need the ones that could reach you. */
export function fuses(things: readonly ThingView[] | null, near: { x: number; y: number } | null, blast: number, most = 6): Fuse[] {
  const out: Array<Fuse & { d: number }> = [];
  for (const t of things ?? []) {
    if (t.fuse <= 0 || t.z - (t.ground ?? 0) > 3) continue;
    const r = blastOf(t.kind, t.giant) * blast;
    const d = near ? Math.hypot(t.x - near.x, t.y - near.y) : 0;
    if (r > 0 && d < r + 4) out.push({ id: t.id, x: t.x, y: t.y, z: t.ground ?? (t.fixed ? t.z : 0), r, left: t.fuse, d });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, most);
}

/** The worst thing about to happen to somebody standing where you are. */
export function peril(world: WorldView, me: { slot: number; x: number; y: number; z: number } | null, blast: number): Peril | null {
  if (!me) return null;
  let worst: Peril | null = null;
  const say = (eta: number, what: Peril['what']) => {
    if (!worst || eta < worst.eta) worst = { eta, what };
  };
  for (const f of fuses(world.things, me, blast)) if (Math.hypot(f.x - me.x, f.y - me.y, (f.z - me.z) * 0.6) < f.r + 0.2) say(f.left, 'blast');
  for (const t of world.things ?? []) {
    // It hangs about up there all night. It is only a worry once it has seen you.
    if (t.kind === 'claw' && t.a < 1.5) continue;
    const spec = thingSpec(t.kind);
    const [dx, dy] = [me.x - t.x, me.y - t.y];
    const v = Math.hypot(t.vx, t.vy);
    const up = t.z - me.z;
    // Heavy, overhead, and not attached to anything.
    if (up > 1.4 && !t.fixed && spec.mass > 2 && Math.hypot(dx, dy) < spec.radius + 0.9) say(Math.sqrt(up / 11), 'drop');
    if (v < 5 || Math.abs(up) > 1.6) continue;
    const along = (dx * t.vx + dy * t.vy) / v;
    if (along <= 0) continue;
    const off = Math.abs(dx * t.vy - dy * t.vx) / v;
    const wide = t.kind === 'taxi' || t.kind === 'van' ? TAXI.halfWidth + 0.35 : spec.radius + 0.4;
    // A road gives you longer to think about it than a frying pan does.
    if (off < wide && along / v < (t.kind === 'taxi' || t.kind === 'van' || t.kind === 'statue' ? 1.1 : 0.45)) say(along / v, spec.mass > 20 ? 'road' : 'flying');
  }
  if (world.taxi?.[0] === 1 && Math.abs(me.y - ARENA.lanes[world.taxi[1]]!) < TAXI.halfWidth + 0.35) say(0.9, 'road');
  return worst;
}

/* ---------- names and health ---------- */

/** Seconds that a fight goes on mattering after the last blow. */
export const GRUDGE = 4;
export interface Label {
  slot: number;
  /** 1 for somebody you are dealing with, down to 0 for somebody you are not. */
  k: number;
  /** Their health is your business. */
  health: boolean;
}
/** Remembers who you have been fighting. Nothing here is about anybody else's fights. */
export class Grudges {
  private readonly at = new Map<number, number>();
  hit(slot: number): void {
    this.at.set(slot, GRUDGE);
  }
  step(dt: number): void {
    for (const [slot, t] of this.at) t > dt ? this.at.set(slot, t - dt) : this.at.delete(slot);
  }
  left(slot: number): number {
    return this.at.get(slot) ?? 0;
  }
  clear(): void {
    this.at.clear();
  }
}
/** Everybody who might get a name, the most important first. */
export function labels(owls: WorldView['owls'], you: number, grudges: Pick<Grudges, 'left'>): Label[] {
  const me = owls.find((o) => o.slot === you) ?? null;
  const top = Math.max(1, ...owls.map((o) => o.score));
  return owls
    .filter((o) => o.slot !== you && o.dead <= 0)
    .map((o) => {
      if (!me) return { slot: o.slot, k: 1, health: o.hp !== null && o.hp < HEALTH, d: 0 };
      const d = Math.hypot(o.x - me.x, o.y - me.y);
      const grudge = grudges.left(o.slot);
      // Nearly finished and within reach is as interesting as somebody who just hit you.
      const ripe = o.hp !== null && o.hp <= HEALTH * 0.3 && d < 4.5;
      const k = grudge > 0 || ripe ? 1 : o.score === top ? 0.85 : d < 3 ? 0.8 : d < 6 ? 0.55 : 0.4;
      return { slot: o.slot, k, health: o.hp !== null && o.hp < HEALTH && (grudge > 0 || ripe), d };
    })
    .sort((a, b) => b.k - a.k || a.d - b.d)
    .map(({ slot, k, health }) => ({ slot, k, health }));
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Space on the screen, first come first served. Whoever asks last goes without. */
export class Shelf {
  private readonly taken: Box[] = [];
  /** Nobody may write here. */
  keep(b: Box): void {
    this.taken.push(b);
  }
  free(b: Box): boolean {
    return !this.taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h);
  }
  take(b: Box): boolean {
    if (!this.free(b)) return false;
    this.taken.push(b);
    return true;
  }
}

/* ---------- money ---------- */

/** Coins closer together than this are one heap: as far as a wing can reach, so whatever is drawn under you is yours. */
export const HEAP = GRAB_RADIUS;
export interface Heap {
  /** The oldest coin in it. */
  id: number;
  x: number;
  y: number;
  /** The floor it is lying on. */
  z: number;
  v: number;
  ids: readonly number[];
}
/**
 * Draws money that landed in one place as one heap. Only the drawing: every
 * coin keeps its own place, worth and owner in the round, and is still picked
 * up by itself.
 */
export class Heaps {
  /** Where each coin appears to be. It slides into the heap rather than jumping. */
  private readonly at = new Map<number, { x: number; y: number }>();

  gather(loot: readonly LootRow[], dt: number, on = true): Heap[] {
    const rows = loot.toSorted((a, b) => a[0] - b[0]);
    const alive = new Set(rows.map((r) => r[0]));
    for (const id of this.at.keys()) if (!alive.has(id)) this.at.delete(id);
    const heaps: Array<{ rows: LootRow[]; x: number; y: number; z: number }> = [];
    for (const r of rows) {
      const [x, y, z] = [r[1] / 100, r[2] / 100, (r[4] ?? 0) / 100];
      const h = on ? heaps.find((q) => Math.abs(q.z - z) < 0.3 && Math.hypot(q.x - x, q.y - y) < HEAP) : undefined;
      if (h) h.rows.push(r);
      else heaps.push({ rows: [r], x, y, z });
    }
    const out: Heap[] = [];
    for (const h of heaps) {
      if (h.rows.length < 2) {
        for (const [id, x, y, v] of h.rows) out.push({ id, ...this.slide(id, x / 100, y / 100, dt), z: h.z, v, ids: [id] });
        continue;
      }
      const all = h.rows.reduce((n, r) => n + r[3], 0);
      const [cx, cy] = [1, 2].map((i) => h.rows.reduce((n, r) => n + r[i as 1 | 2] * r[3], 0) / all / 100) as [number, number];
      const spots = h.rows.map((r) => ({ r, ...this.slide(r[0], cx, cy, dt, r[1] / 100, r[2] / 100) }));
      const home = spots.filter((s) => Math.hypot(s.x - cx, s.y - cy) < 0.14);
      if (home.length) out.push({ id: home[0]!.r[0], x: cx, y: cy, z: h.z, v: home.reduce((n, s) => n + s.r[3], 0), ids: home.map((s) => s.r[0]) });
      for (const s of spots) if (!home.includes(s)) out.push({ id: s.r[0], x: s.x, y: s.y, z: h.z, v: s.r[3], ids: [s.r[0]] });
    }
    return out;
  }
  private slide(id: number, x: number, y: number, dt: number, fromX = x, fromY = y): { x: number; y: number } {
    const p = this.at.get(id) ?? { x: fromX, y: fromY };
    const k = 1 - Math.exp(-dt * 9);
    p.x += (x - p.x) * k;
    p.y += (y - p.y) * k;
    this.at.set(id, p);
    return { x: p.x, y: p.y };
  }
}
