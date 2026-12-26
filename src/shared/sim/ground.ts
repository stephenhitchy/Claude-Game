import type { Solid } from './arena.ts';

/**
 * What is under your feet, and over your head. Heights are absolute: the road
 * is 0 and a roof is wherever its top is. The same list of solids answers for
 * the server, for prediction, for the bots and for both views, so nothing can
 * be a floor for one of them and a hole for another.
 */
export const OWL_HEIGHT = 1.1;
/** A ledge you simply walk up, and one you only just reach. */
export const STEP = 0.28;
/** How far down the floor may drop before you have left it: slopes, kerbs and lifts going down. */
export const STICK = 0.34;
/** How far past an edge your feet still count. */
export const TOES = 0.2;
/** Anything rounder and thinner than this is a pole, not a floor. */
const PERCH = 0.25;

const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : n > hi ? hi : n);

/** The height of its top nearest to a point. */
export function topOf(s: Solid, x: number, y: number): number {
  const top = (s.z ?? 0) + (s.h ?? Infinity);
  if (s.kind === 'circle' || !s.slope) return top;
  return top + s.slope.x * (clamp(x, s.x, s.x + s.w) - s.x) + s.slope.y * (clamp(y, s.y, s.y + s.d) - s.y);
}
export const bottomOf = (s: Solid): number => s.z ?? 0;
/** How far a point is from standing over it. 0 is over it. */
export function outside(s: Solid, x: number, y: number): number {
  if (s.kind === 'circle') return Math.max(0, Math.hypot(x - s.x, y - s.y) - s.r);
  return Math.hypot(x - clamp(x, s.x, s.x + s.w), y - clamp(y, s.y, s.y + s.d));
}

/**
 * The same solids, by where they are. A big street has over a hundred, and
 * somebody asking about their own feet only cares about three. The order is
 * kept, because the answers can depend on it.
 */
export class Nearby {
  private readonly cells = new Map<number, readonly Solid[]>();
  constructor(readonly all: readonly Solid[]) {}
  /** Everything within `REACH` tiles of here, and some that is a little farther. */
  about(x: number, y: number): readonly Solid[] {
    const [i, j] = [Math.floor(x / PATCH), Math.floor(y / PATCH)];
    const key = (j + 50) * 1000 + i + 50;
    let list = this.cells.get(key);
    if (!list) {
      const [cx, cy] = [(i + 0.5) * PATCH, (j + 0.5) * PATCH];
      this.cells.set(key, (list = this.all.filter((s) => outside(s, cx, cy) < REACH + PATCH * 0.71)));
    }
    return list;
  }
}
/** Tiles along one side of a patch, and how far past it to look: more than anybody gets in one tick. */
const PATCH = 2;
export const REACH = 2.5;

export interface Footing {
  z: number;
  on: Solid | null;
}
/**
 * The highest thing at x, y that somebody whose feet are at z could be standing
 * on. A height of Infinity asks what falls out of the sky would land on.
 */
export function footing(solids: readonly Solid[], x: number, y: number, z: number, toes = TOES, step = STEP): Footing {
  let best = 0;
  let on: Solid | null = null;
  for (const s of solids) {
    if (s.kind === 'circle' && s.r < PERCH) continue;
    if (outside(s, x, y) > toes) continue;
    const top = topOf(s, x, y);
    if (top <= best || top > z + step || top === Infinity) continue;
    best = top;
    on = s;
  }
  return { z: best, on };
}
/** The lowest thing overhead, for a head whose feet are at z. Infinity is the sky. */
export function ceiling(solids: readonly Solid[], x: number, y: number, z: number, wide = 0.22): number {
  let low = Infinity;
  for (const s of solids) {
    const b = bottomOf(s);
    if (b < z + OWL_HEIGHT - 0.12 || b >= low || outside(s, x, y) > wide) continue;
    low = b;
  }
  return low;
}
/** Is this in the way of somebody standing at z, or can they step onto it, or walk under it? */
export const blocksAt = (s: Solid, x: number, y: number, z: number): boolean => topOf(s, x, y) > z + STEP && bottomOf(s) < z + OWL_HEIGHT - 0.02;

/** Would somebody at x, y with their feet at z be up against something? */
export const wallAt = (solids: readonly Solid[], x: number, y: number, z: number, r = 0.4): boolean => solids.some((s) => outside(s, x, y) < r && blocksAt(s, x, y, z));

/** Something big enough to hide behind, here: walls, floors and the sides of things, and no lamp posts. */
export const opaque = (solids: readonly Solid[], x: number, y: number, z: number, r = 0.16): boolean =>
  solids.some((s) => !s.pit && (s.kind === 'circle' ? s.r > 0.7 : Math.max(s.w, s.d) > 1.1) && outside(s, x, y) < r && bottomOf(s) - 0.1 < z && topOf(s, x, y) + 0.1 > z);

/** Room to stand at x, y, z: nothing against the sides, a floor under all of it, and somewhere for the head. */
export function standable(solids: readonly Solid[], x: number, y: number, z: number, r: number, size: { w: number; d: number }): boolean {
  if (x < r || y < r || x > size.w - r || y > size.d - r) return false;
  for (const s of solids) if (outside(s, x, y) < r && blocksAt(s, x, y, z)) return false;
  if (z <= 0.01) {
    if (footing(solids, x, y, 0, 0).z >= 0.02) return false;
    // Boards over a hole are a floor, for as long as they are there.
    if (solids.some((s) => s.pit && outside(s, x, y) < r)) for (let i = 0; i < 9; i++) {
      const [dx, dy] = i < 8 ? [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r] : [0, 0];
      if (footing(solids, x + dx, y + dy, 0.05, 0).on?.pit) return false;
    }
    return true;
  }
  // Not half off the edge.
  const over = Math.min(r, 0.4);
  for (const [dx, dy] of [[0, 0], [over, 0], [-over, 0], [0, over], [0, -over]] as const) if (Math.abs(footing(solids, x + dx, y + dy, z + 0.05, 0).z - z) > STEP) return false;
  return true;
}

/** Is there a floor between these two? Walls and furniture do not count: only slabs you could stand on or under. */
export function floorBetween(slabs: readonly Solid[], ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  if (!slabs.length || Math.abs(az - bz) < 0.5) return false;
  for (const s of slabs) {
    // Where the line between them passes the middle of it, and whether that is through it or past it.
    let mid = (bottomOf(s) + topOf(s, (ax + bx) / 2, (ay + by) / 2)) / 2;
    for (let i = 0; i < 2; i++) {
      const k = (mid - az) / (bz - az);
      if (k <= 0 || k >= 1) break;
      const [x, y] = [ax + (bx - ax) * k, ay + (by - ay) * k];
      if (outside(s, x, y) > 0) break;
      if (i || s.kind === 'circle' || !s.slope) return true;
      mid = (bottomOf(s) + topOf(s, x, y)) / 2;
    }
  }
  return false;
}
