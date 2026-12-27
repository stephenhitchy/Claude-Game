/**
 * The street corner outside the club. Units are tiles; +x runs down-right on
 * screen and +y runs down-left. The same data drives collision on the server,
 * prediction on the client, and the props the renderer draws.
 */
/** Air coming up out of the floor: how high it holds you, and when. The clock decides, so nobody has to be told. */
export interface Gust {
  up: number;
  /** Seconds from one to the next, and how long each lasts. 0 never stops. */
  every: number;
  lasts: number;
  from?: number;
  /** Blows this way along the ground instead, tiles a second. `up` is then how high it reaches. */
  x?: number;
  y?: number;
}
/** On for `lasts` seconds out of every `every`. */
export interface Beat {
  every: number;
  lasts: number;
  from?: number;
}
export interface RectSolid {
  kind: 'rect';
  prop: 'truck' | 'planter' | 'bench' | 'newsstand' | 'dumpster';
  x: number;
  y: number;
  w: number;
  d: number;
  /** How tall it is, from its own bottom. Airborne owls clear anything shorter. Omitted means very. */
  h?: number;
  /** Where its bottom is. Omitted means the ground. */
  z?: number;
  /** Rise per tile along x and y, for ramps. `h` is then the height at the corner x, y. */
  slope?: { x: number; y: number };
  /** You can see through it. It is still in the way of everything else. */
  clear?: boolean;
  /** Tiles per second, for floors that go somewhere. */
  vel?: { x: number; y: number; z: number };
  /** When it does. Omitted means always. */
  when?: Beat;
  /** Throws you back up at least this fast, if you want it to. */
  spring?: number;
  /** Blows upwards. */
  gust?: Gust;
  /** Share of your usual speed, for wading. */
  slow?: number;
  /** How much your feet can do about it. 1 is a floor, 0.1 is ice. */
  slip?: number;
  /** Goes round, radians a second, and takes everybody with it. */
  turns?: number;
  /** Not a floor at all. Whoever gets to it is on the way down. */
  pit?: boolean;
}
export interface CircleSolid {
  kind: 'circle';
  prop: 'lamp' | 'hydrant' | 'cone';
  x: number;
  y: number;
  r: number;
  h?: number;
  z?: number;
  /** As for a floor with corners. */
  spring?: number;
  slip?: number;
  turns?: number;
  when?: Beat;
  pit?: boolean;
}
/** Something to hang on to that goes from one place to another: a vine, a wire, a bell rope. */
export interface Ride {
  /** Where your feet are at each end. */
  a: readonly [x: number, y: number, z: number];
  b: readonly [x: number, y: number, z: number];
  secs: number;
  /** How far it dips in the middle. */
  sag: number;
  look: 'vine' | 'wire' | 'trapeze';
  /** Only this way. */
  once?: boolean;
}
export type Solid = RectSolid | CircleSolid;

export const ARENA = {
  w: 18,
  d: 13,
  /** The road is a strip across the block. The taxi drives along it. */
  road: { y0: 5.2, y1: 8.8 },
  lanes: [6.1, 7.9] as const,
  solids: [
    { kind: 'rect', prop: 'truck', x: 9.6, y: 0.9, w: 4.2, d: 1.8 },
    { kind: 'rect', prop: 'planter', x: 5.2, y: 2.3, w: 2, d: 0.9 },
    { kind: 'rect', prop: 'newsstand', x: 15.4, y: 2.4, w: 1.3, d: 1.3 },
    { kind: 'rect', prop: 'bench', x: 2.6, y: 10.4, w: 2.2, d: 0.8 },
    { kind: 'rect', prop: 'planter', x: 8.1, y: 10.3, w: 2, d: 0.9 },
    { kind: 'rect', prop: 'dumpster', x: 13.2, y: 10.6, w: 2, d: 1.2 },
    { kind: 'circle', prop: 'lamp', x: 3.4, y: 4.5, r: 0.22 },
    { kind: 'circle', prop: 'lamp', x: 13.9, y: 4.5, r: 0.22 },
    { kind: 'circle', prop: 'lamp', x: 6.4, y: 9.5, r: 0.22 },
    { kind: 'circle', prop: 'lamp', x: 11.9, y: 9.5, r: 0.22 },
    { kind: 'circle', prop: 'hydrant', x: 1.2, y: 9.6, r: 0.28 },
    { kind: 'circle', prop: 'cone', x: 8.7, y: 4.6, r: 0.24 },
    { kind: 'circle', prop: 'cone', x: 16.6, y: 9.6, r: 0.24 },
  ] satisfies Solid[] as Solid[],
  spawns: [
    [2, 2],
    [16, 11.6],
    [16.8, 1],
    [1.4, 11.8],
    [8.2, 3.9],
    [11, 11.8],
    [2, 4.2],
    [16.4, 4.6],
  ] as ReadonlyArray<readonly [number, number]>,
} as const;

/** True if a circle at (x, y) overlaps nothing solid and is inside the block. */
export function isFree(x: number, y: number, r: number, solids: readonly Solid[] = ARENA.solids, size: { w: number; d: number } = ARENA): boolean {
  if (x < r || y < r || x > size.w - r || y > size.d - r) return false;
  for (const s of solids) {
    if (s.kind === 'circle') {
      if (Math.hypot(x - s.x, y - s.y) < s.r + r) return false;
    } else {
      const nx = Math.max(s.x, Math.min(x, s.x + s.w));
      const ny = Math.max(s.y, Math.min(y, s.y + s.d));
      if (Math.hypot(x - nx, y - ny) < r) return false;
    }
  }
  return true;
}
