import type { Ride, Solid } from './arena.ts';
import type { Placed } from './chaos/things.ts';
import { footprint } from './chaos/things.ts';
import { bottomOf, ceiling, footing, outside, OWL_HEIGHT, standable, STEP, topOf } from './ground.ts';
import { BODY_RADIUS, GRAVITY } from './movement.ts';

/** Tiles between places an owl might stand. */
const CELL = 0.5;
/** What a jump clears, with a little to spare: up, and across. The panic flap is not in here: it is for when this goes wrong. */
export interface Legs {
  up: number;
  /** In half tiles, and in tiles on the level. */
  across: number;
  gap: number;
}
/** How far anybody would rather walk than jump over nothing at all. */
const BOTTOMLESS = 9;
export const LEGS: Legs = { up: 1.9, across: 6, gap: 3.4 };
const HOP = 2.4;

type Point = readonly [x: number, y: number, z: number];
/** Distances to one place, and where the working out had got to. */
interface Field {
  f: Float64Array;
  heap: Array<[number, number]>;
  done: Uint8Array;
}
interface Way {
  to: number;
  cost: number;
  jump: boolean;
  /** Not a step but a way through: this is where it starts. */
  via?: Point;
}
/** What a street has besides floors. */
interface Shortcuts {
  passages?: ReadonlyArray<{ at: Point; to: Point; behind?: string }>;
  rides?: readonly Ride[];
  lifts?: ReadonlyArray<{ at: Point; to: Point }>;
}
/** Where to go next, and whether to jump to get there. */
export interface Step {
  x: number;
  y: number;
  z: number;
  jump: boolean;
}

/**
 * How to get about a street with more than one floor. It is worked out from
 * the same solids everybody collides with, so there is no second map to forget
 * to update: break the scaffolding and the way over it is gone.
 *
 * Moving floors are left out. Bots do not wait for lifts.
 */
export class Nav {
  readonly spots: Point[] = [];
  private readonly at = new Map<number, number[]>();
  private readonly ways: Way[][] = [];
  private readonly back: Array<Array<{ from: number; cost: number }>> = [];
  private readonly fields = new Map<number, Field>();
  private readonly cols: number;
  private readonly holes: readonly Solid[];
  /** What there is within a tile or so of each place, so nobody asks about the other end of the street. */
  private readonly by = new Map<number, Solid[]>();

  constructor(
    private readonly solids: readonly Solid[],
    layout: readonly Placed[],
    readonly size: { w: number; d: number; gigs?: Shortcuts; maxNavHeight?: number },
    /** One from before some floors went. Everything well away from them is as it was, and is copied. */
    was?: { nav: Nav; gone: readonly Solid[] },
    /** Whose legs. Only the map audit asks about anybody else's (scripts/reach.ts). */
    private readonly legs: Legs = LEGS,
  ) {
    const from = (x: number, y: number) => Math.min(Infinity, ...was!.gone.map((s) => outside(s, x, y)));
    /** Where a place in the old one has ended up. */
    const moved = new Map<number, number>();
    this.cols = Math.ceil(size.w / CELL) + 1;
    this.holes = solids.filter((s) => s.pit);
    // Where a moving floor stops counts as in the way, so nobody plans a route through the shaft.
    const shafts = layout.filter((p) => p.path && (p.z ?? 0) < 0.5).map((p) => footprint(p));
    for (let j = 1; j * CELL < size.d; j++) for (let i = 1; i * CELL < size.w; i++) {
      const [x, y] = [i * CELL, j * CELL];
      const key = j * this.cols + i;
      if (was && from(x, y) > 1.5) {
        const same = was.nav.at.get(key);
        if (same) this.at.set(key, same.map((id) => (moved.set(id, this.spots.push(was.nav.spots[id]!) - 1), moved.get(id)!)));
        continue;
      }
      const near = this.about(x, y);
      const levels = new Set<number>([0]);
      for (const s of near) if (outside(s, x, y) === 0 && Number.isFinite(topOf(s, x, y))) levels.add(Math.round(topOf(s, x, y) * 100) / 100);
      for (const z of levels) {
        // The tops of scenery such as the valley's 14-tile cedars are not routes.
        if (size.maxNavHeight !== undefined && z > size.maxNavHeight) continue;
        if (z <= 0 && shafts.some((s) => outside(s, x, y) < BODY_RADIUS)) continue;
        if (!standable(near, x, y, z, BODY_RADIUS + 0.04, size) || ceiling(near, x, y, z) < z + OWL_HEIGHT) continue;
        // Nobody needs to know how to stand on a lamp.
        const on = footing(near, x, y, z + 0.05, 0).on;
        if (z > 0.05 && (!on || (on.kind === 'circle' ? on.r < 1 || !!on.spring : false) || (on.kind === 'rect' && (on.w < 0.9 || on.d < 0.9)))) continue;
        const id = this.spots.push([x, y, z]) - 1;
        this.at.set(key, [...(this.at.get(key) ?? []), id]);
      }
    }
    this.ways = this.spots.map(() => []);
    this.back = this.spots.map(() => []);
    if (was) for (const [old, id] of moved) {
      const [x, y] = this.spots[id]!;
      if (from(x, y) > 1.5 + legs.across * CELL * 1.2) this.ways[id] = was.nav.ways[old]!.map((w) => ({ ...w, to: moved.get(w.to)! }));
    }
    this.spots.forEach((p, a) => this.ways[a]!.length || this.link(p, a));
    this.shortcuts();
    this.ways.forEach((list, from) => list.forEach((w) => this.back[w.to]!.push({ from, cost: w.cost })));
  }

  /** Portraits, chimneys and vines, for people who have been here before. */
  private shortcuts(): void {
    const { passages = [], rides = [], lifts = [] } = this.size.gigs ?? {};
    const near = (p: Point, r: number, up: number) => this.spots.flatMap((s, i) => (Math.hypot(s[0] - p[0], s[1] - p[1]) < r && s[2] - p[2] < 0.6 && p[2] - s[2] < up ? [i] : []));
    for (const p of passages) {
      const to = p.behind ? -1 : this.nearest(...p.to);
      if (to >= 0) for (const a of near(p.at, 0.9, 0.6)) if (a !== to) this.ways[a]!.push({ to, cost: 1.5, jump: false, via: p.at });
    }
    // Four seconds, give or take, and most of that is waiting. Worth it if the stairs are a long way round.
    for (const l of lifts) {
      const to = this.nearest(...l.to);
      if (to >= 0) for (const a of near(l.at, 1.9, 0.6)) if (a !== to) this.ways[a]!.push({ to, cost: 17, jump: false, via: l.at });
    }
    for (const r of rides) for (const [a, b] of r.once ? [[r.a, r.b]] : [[r.a, r.b], [r.b, r.a]]) {
      const far = Math.hypot(b![0] - a![0], b![1] - a![1]) || 1;
      // Two and a bit past the end is where letting go puts you.
      const to = this.nearest(b![0] + ((b![0] - a![0]) / far) * 2, b![1] + ((b![1] - a![1]) / far) * 2, Math.max(0, b![2] - 0.9));
      if (to >= 0) for (const s of near(a!, 1.5, 1.35)) if (s !== to) this.ways[s]!.push({ to, cost: 3 + r.secs * 3, jump: true, via: a! });
    }
  }
  /** Is there a hole here, and nothing over it at about this height? */
  hole(x: number, y: number, z: number): boolean {
    if (!this.holes.some((s) => outside(s, x, y) === 0)) return false;
    return !this.about(x, y).some((s) => !s.pit && outside(s, x, y) === 0 && Math.abs(topOf(s, x, y) - z) < 0.5);
  }
  private about(x: number, y: number): readonly Solid[] {
    const [i, j] = [Math.round(x / CELL), Math.round(y / CELL)];
    const key = j * this.cols + i;
    let near = this.by.get(key);
    if (!near) this.by.set(key, (near = this.solids.filter((s) => outside(s, i * CELL, j * CELL) < 1)));
    return near;
  }
  private cell(x: number, y: number): readonly number[] {
    const i = Math.round(x / CELL);
    // Past the end of one row is the start of the next, which is at the other end of the street.
    return (i >= 0 && i < this.cols && this.at.get(Math.round(y / CELL) * this.cols + i)) || [];
  }
  /** How far up this place sends you by itself. Bots know a diving board when they are standing on one. */
  private boost(p: Point): number {
    const { on } = footing(this.about(p[0], p[1]), p[0], p[1], p[2] + 0.05, 0);
    if (on?.kind !== 'rect') return 0;
    return on.gust && on.gust.every <= 0 ? on.gust.up * 0.75 : on.spring ? Math.max(0, (on.spring ** 2 / (2 * GRAVITY)) * 0.9) : 0;
  }
  private link(p: Point, a: number): void {
    const [x, y, z] = p;
    const boost = this.boost(p);
    const { up: UP, across: ACROSS, gap } = this.legs;
    const most = Math.max(UP, boost);
    const add = (to: number, cost: number, jump: boolean) => this.ways[a]!.push({ to, cost, jump });
    let edge = false;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      let level = false;
      for (const b of this.cell(x + di * CELL, y + dj * CELL)) {
        const q = this.spots[b]!;
        const up = q[2] - z;
        const d = Math.hypot(di, dj) * CELL;
        if (Math.abs(up) <= STEP * (di && dj ? 1.4 : 1) || (Math.abs(up) < d * 0.8 && this.slopes(p, q))) {
          add(b, d + Math.max(0, up) * 0.5, false);
          level = true;
        // Down, if down is what is next to here, and not the floor below the one that carries on.
        } else if (up < 0) (footing(this.about(q[0], q[1]), q[0], q[1], z + 0.05, 0).z < q[2] + STEP) && add(b, d + 0.3, false);
        else if (up <= most) add(b, d + HOP, true);
      }
      if (!level) edge = true;
    }
    if (!edge && !boost) return;
    // From an edge, over to something else.
    for (let dj = -ACROSS; dj <= ACROSS; dj++) for (let di = -ACROSS; di <= ACROSS; di++) {
      const n = Math.hypot(di, dj);
      if (n < 1.9 || n > ACROSS) continue;
      for (const b of this.cell(x + di * CELL, y + dj * CELL)) {
        const q = this.spots[b]!;
        const up = q[2] - z;
        if (up > most || up < -4 || (Math.abs(up) < 0.5 && z < 0.1) || n * CELL > gap - (Math.max(0, up) * 0.9 * UP) / most || !this.clear(p, q, Math.max(1.1, boost * 0.8))) continue;
        // With nothing underneath it had better be worth it.
        add(b, n * CELL + HOP + (this.hole((x + q[0]) / 2, (y + q[1]) / 2, Math.min(z, q[2])) ? BOTTOMLESS : 0), true);
      }
    }
  }
  /** Is it a slope between them, and not a step? */
  private slopes(p: Point, q: Point): boolean {
    const mid = (p[2] + q[2]) / 2;
    return Math.abs(footing(this.about(p[0], p[1]), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, mid + 0.1, 0, 0).z - mid) < 0.08;
  }
  /** Could somebody jump from one to the other without meeting a wall on the way? */
  private clear(p: Point, q: Point, arc: number): boolean {
    for (let i = 1; i < 6; i++) {
      const k = i / 6;
      const [x, y] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      const z = p[2] + (q[2] - p[2]) * k + arc * 4 * k * (1 - k);
      for (const s of this.about(x, y)) if (outside(s, x, y) < 0.3 && topOf(s, x, y) > z + 0.1 && bottomOf(s) < z + OWL_HEIGHT) return false;
    }
    return true;
  }

  /** The spot nearest to somebody, on their own floor. */
  nearest(x: number, y: number, z: number): number {
    let best = -1;
    let least = Infinity;
    const [ci, cj] = [Math.round(x / CELL), Math.round(y / CELL)];
    for (let r = 0; r <= 4 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
      for (const id of this.at.get(j * this.cols + i) ?? []) {
        const s = this.spots[id]!;
        const d = Math.hypot(s[0] - x, s[1] - y) + Math.abs(s[2] - z) * 3;
        if (d < least && Math.abs(s[2] - z) < 1) [least, best] = [d, id];
      }
    }
    return best;
  }
  /**
   * How far everywhere is from there, on foot, as far out as `until`. Remembered, because eight owls want the same coin,
   * and worked out only as far as somebody has asked, because they are usually chasing each other.
   */
  private field(to: number, until: number): Float64Array {
    let known = this.fields.get(to);
    if (!known) {
      known = { f: new Float64Array(this.spots.length).fill(Infinity), heap: [[0, to]], done: new Uint8Array(this.spots.length) };
      known.f[to] = 0;
      if (this.fields.size > 60) this.fields.delete(this.fields.keys().next().value!);
      this.fields.set(to, known);
    }
    const { f, heap, done } = known;
    while (heap.length && !done[until]) {
      const [d, n] = heap[0]!;
      const last = heap.pop()!;
      if (heap.length) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1]![0] < heap[c]![0]) c++;
          if (heap[c]![0] >= last[0]) break;
          heap[i] = heap[c]!;
          i = c;
        }
        heap[i] = last;
      }
      if (d > f[n]!) continue;
      done[n] = 1;
      for (const w of this.back[n]!) {
        const e = d + w.cost;
        if (e >= f[w.from]!) continue;
        f[w.from] = e;
        let i = heap.push([e, w.from]) - 1;
        while (i > 0) {
          const up = (i - 1) >> 1;
          if (heap[up]![0] <= e) break;
          heap[i] = heap[up]!;
          i = up;
        }
        heap[i] = [e, w.from];
      }
    }
    return f;
  }
  /** How far it is on foot, or Infinity. */
  far(from: Point, to: Point): number {
    const [a, b] = [this.nearest(...from), this.nearest(...to)];
    return a < 0 || b < 0 ? Infinity : this.field(b, a)[a]!;
  }
  /** The next thing to do about getting from one to the other. Null when there is no way, or nothing left to do. */
  next(from: Point, to: Point): Step | null {
    const [a, b] = [this.nearest(...from), this.nearest(...to)];
    if (a < 0 || b < 0 || a === b) return null;
    const f = this.field(b, a);
    let here = a;
    let jump = false;
    // A few steps ahead, so they walk in lines and not from square to square.
    for (let i = 0; i < 3 && here !== b; i++) {
      let best: Way | null = null;
      let least = f[here]!;
      for (const w of this.ways[here]!) if (f[w.to]! + w.cost <= least + 1e-3 && f[w.to]! < f[here]!) [least, best] = [f[w.to]! + w.cost, w];
      if (!best || ((best.jump || best.via) && i > 0)) break;
      if (best.via) return { x: best.via[0], y: best.via[1], z: best.via[2], jump: best.jump };
      here = best.to;
      jump = best.jump;
      if (jump || Math.abs(this.spots[here]![2] - from[2]) > STEP) break;
    }
    if (here === a) return null;
    const [x, y, z] = this.spots[here]!;
    return { x, y, z, jump };
  }
}
