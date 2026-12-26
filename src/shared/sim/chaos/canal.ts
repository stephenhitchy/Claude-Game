import type { Gigs } from './gigs.ts';
import { across, along, block, floor, pit, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Path, type Placed, slab } from './things.ts';

/**
 * The Canal: three quays that do not agree, a lock between two of them, and a
 * pier with a fairground ride on the end. The bridge goes up for the barge
 * every eleven seconds, whoever is on it, and anything in the water for long
 * enough goes over the weir and comes out of a pipe in the wall.
 *
 *        0      8.6   12        20        30       36
 *     0  WAREHOUSE    market     containers  ~ sea ~
 *     3  (racks)   |  ice   |  [crane]    ==( RIDE )
 *     7  --door-belt--      |  tunnel        ~ sea ~
 *     9  ~~~~~~~~~~ ===== ~~~~~~~~~ girder ~~~~~~~~~ weir
 *        ~~ [barge] bridge ~~~~~~~~~~~~~~ floats ~~~
 *    15  ---------------+=gate=+-----------------+
 *        roundabout     | LOCK |  yard           |
 *    18  sand   slide   | ~~~~ |  +--- PUB ---+  | ~ sea
 *    23  castle   ||    +-dam--+  | bar hatch |  |
 *    27  -------------- +         +-----------+--+
 */
const QUAY = 1.2;
const LOFT = 3.6;
const ROOF = 3.4;
export const CANAL_WATER = { x0: 0, y0: 9, x1: 36, y1: 15, top: 0.74 } as const;
export const LOCK = { x0: 14, y0: 15.4, x1: 20, y1: 22.5, top: 0.74 } as const;
export const PIER = { x: 33.1, y: 4, r: 2.7 } as const;
export const PUB = { x0: 23, y0: 18, x1: 32.8, y1: 26.8 } as const;
/** The barge and the bridge keep the same time, so neither has ever had to look. */
const BARGE: Path = { x: 15.4, go: 8.5, wait: 2.5 };
const BRIDGE: Path = { z: 2.3, go: 1.4, wait: 4.1, from: 0.6 };
const quay = (x0: number, y0: number, x1: number, y1: number) => block(x0, y0, x1, y1, QUAY, 'quay', '#8a5a4c');
const water = (a: { x0: number; y0: number; x1: number; y1: number; top: number }, more: Partial<Placed>, kind: 'deck' | 'gate' = 'deck') =>
  slab(kind, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, 0, a.x1 - a.x0, a.y1 - a.y0, 0.04, { look: 'water', slow: 0.7, fill: a.top - 0.04, ...more });
const SHED = { look: 'shack', paint: '#8a5444', z: QUAY, h: 2.1, thick: 0.28 } as const;
const INN = { look: 'wall', paint: '#2f6a62', z: QUAY, h: 2.1, thick: 0.28 } as const;
/** Goes over sideways, with everything on it, and gives the next one the same idea. */
const rack = (x: number) => slab('gate', x, 4.6, QUAY, 0.7, 2.2, 1.9, { look: 'crate', paint: '#b98a5a', gives: { on: 'hit', hp: 26, lasts: 12, topples: [1.7, 0] } });
const float = (x: number, y: number, paint: string, path: Path) => slab('lift', x, y, 0.5, 1.7, 1.7, 0.4, { look: 'float', paint, spring: 9, path });

export const CANAL: readonly Placed[] = [
  // The sea, where there is no quay.
  pit(30, 0, 36, 9),
  pit(33, 15, 36, 30),
  pit(20, 27, 33, 30),
  pit(14, 24.4, 20, 30),
  pit(0, 28, 14, 30),
  quay(0, 0, 30, 9),
  quay(0, 15, 14, 28),
  quay(20, 15, 33, 27),
  quay(14, 22.5, 20, 24.4),
  // Round the outside of the water, to keep it in.
  quay(30, 8.5, 36, 9),
  quay(33, 15, 36, 15.5),
  water(CANAL_WATER, { belt: { x: 2.4, y: 0 } }),
  water(LOCK, { belt: { x: 0, y: 0.3 }, gives: { on: 'pull', name: 'sluice', after: 0.7, lasts: 4 }, opens: { belt: { x: 0, y: 7.5 }, slow: 1 } }, 'gate'),
  // Out of the water, on every side of it.
  ramp(2.4, 9, 5.6, 10.2, 0, QUAY, '-x', 'stairs'),
  ramp(21, 13.8, 24.2, 15, 0, QUAY, 'x', 'stairs'),
  ramp(14, 17, 15.1, 20.2, 0, QUAY, 'y', 'stairs'),
  // The bridge, and a hump at each end of it.
  ramp(9.9, 7.4, 13.5, 9, QUAY, 1.6, 'y'),
  ramp(9.9, 15, 13.5, 16.6, QUAY, 1.6, '-y'),
  slab('lift', 11.7, 12, 1.35, 3.6, 6, 0.25, { look: 'bridge', path: BRIDGE }),
  // The barge, which has right of way.
  slab('lift', 4, 11.9, 0.2, 5.4, 2, 0.85, { look: 'hull', paint: '#2f6fc4', path: BARGE }),
  slab('lift', 2.9, 11.9, 1.05, 2.2, 1.4, 0.85, { look: 'container', paint: '#ffb13b', path: BARGE }),
  float(28, 10.4, '#ff7fb4', { y: 3.2, go: 3.6, wait: 0.6 }),
  float(31.4, 13.6, '#ffd45c', { y: -3.2, go: 3.2, wait: 0.9 }),

  /* ---------- the lock ---------- */
  // You can walk along the top of it, until somebody lets the water out.
  slab('gate', 17, 15.2, 0, 6, 0.55, QUAY, { look: 'lock', paint: '#4a3a3a', gives: { on: 'pull', name: 'sluice', after: 0.7, lasts: 4 } }),
  at('lever', 17, 23.9, { z: QUAY, pulls: 'sluice' }),
  slab('deck', 17.6, 19.6, 0, 1.5, 3, 0.95, { look: 'hull', paint: '#c9566b' }),

  /* ---------- the warehouse ---------- */
  ...along(8.6, 0.2, 7.14, [[4.4, 5.9, 'door']], SHED),
  ...across(7, 0.2, 8.46, [[1.4, 3, 'door'], [5.9, 7.3]], SHED),
  floor(0.2, 0.2, 8.74, 2.3, LOFT, 'boards'),
  ramp(8.74, 0.3, 12.4, 1.7, QUAY, LOFT, '-x', 'stairs'),
  rack(1.2),
  rack(2.8),
  rack(4.4),
  // Straight out of the door, and off the quay. Somebody signed for it.
  slab('deck', 6.6, 5.7, QUAY, 1.1, 6.6, 0.2, { look: 'belt', belt: { x: 0, y: 3.6 } }),

  /* ---------- the market ---------- */
  at('newsstand', 14, 1.4, { z: QUAY }),
  at('newsstand', 17.4, 1.4, { z: QUAY }),
  // Fresh today. Mind the ice.
  slab('deck', 16, 5.6, QUAY, 3.8, 2.4, 0.05, { look: 'ice', slip: 0.08 }),
  at('dumpster', 19, 3.6, { z: QUAY }),
  at('planter', 13.4, 4.6, { z: QUAY }),
  at('vending', 13.1, 0.6, { z: QUAY }),
  at('hydrant', 19.4, 7.9, { z: QUAY }),

  /* ---------- the crane ---------- */
  block(20.8, 0.4, 22.8, 2.9, 2.3, 'container', '#d9a441', QUAY),
  block(22.8, 0.4, 29.4, 2.9, ROOF, 'container', '#3f9f8c', QUAY),
  block(25.6, 0.4, 29.4, 2.8, 4.7, 'container', '#c9566b', ROOF),
  // Open at both ends. Nobody has come out of it since Thursday.
  slab('deck', 25.9, 5.25, QUAY, 5.6, 0.25, 1.95, { look: 'container', paint: '#5a6fd0' }),
  slab('deck', 25.9, 7.35, QUAY, 5.6, 0.25, 1.95, { look: 'container', paint: '#5a6fd0' }),
  floor(23.1, 5.1, 28.7, 7.5, ROOF, 'container', { paint: '#5a6fd0' }),
  floor(27.6, 2.9, 28.6, 5.1, ROOF, 'boards'),
  slab('deck', 24.4, 4, QUAY, 0.7, 0.7, 3.6, { look: 'pillar' }),
  slab('lift', 27.4, 8.3, ROOF - 0.2, 1.3, 2, 0.2, { look: 'beam', path: { y: 8, go: 3.6, wait: 1.6 } }),

  /* ---------- the pier ---------- */
  floor(29.9, 3, 31.2, 5, QUAY, 'boards'),
  slab('gate', PIER.x, PIER.y, QUAY - 0.2, PIER.r * 2, PIER.r * 2, 0.35, { look: 'tile', paint: '#ffb13b', round: true, turns: 0.9, gives: { on: 'pull', name: 'faster', after: 0.5, lasts: 6 }, opens: { turns: 4.2 } }),
  slab('deck', PIER.x, PIER.y, QUAY + 0.15, 1, 1, 2, { look: 'pillar', round: true }),
  at('lever', 29.4, 5.7, { z: QUAY, pulls: 'faster' }),

  /* ---------- the playground ---------- */
  slab('deck', 3.9, 18.4, QUAY, 3.6, 3.6, 0.16, { look: 'tile', paint: '#5fd0ff', round: true, turns: -2.1 }),
  slab('deck', 8.7, 18, QUAY, 3, 2.6, 0.03, { look: 'sand', slow: 0.6 }),
  // Up the steps, down the slide, into the lock. It was cheaper than a sandpit.
  ramp(4.6, 21.2, 8.2, 22.6, QUAY, 3.2, 'x', 'stairs'),
  block(8.2, 21, 10, 22.8, 3.2, 'stone', '#ff8a6b', QUAY),
  { ...ramp(10, 21.3, 14, 22.5, QUAY, 3.2, '-x', 'slide'), slip: 0.04 },
  // Hired for the day in 2011.
  slab('deck', 3.2, 25.4, QUAY, 4.4, 3.8, 0.55, { look: 'castle', paint: '#ff7fb4', spring: 13 }),

  /* ---------- the pub ---------- */
  ...across(18.14, PUB.x0, PUB.x1, [[24.4, 26, 'door'], [29.6, 31.2, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }]], INN),
  ...along(23.14, 18.28, PUB.y1, [[23.6, 25.2, 'door']], INN),
  ...along(32.66, 18.28, PUB.y1, [[20, 21.8, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }], [23.6, 25.2]], INN),
  ...across(26.66, 23.28, 32.52, [[25.6, 27.4, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }]], INN),
  floor(27, 18, 32.8, 20.2, ROOF, 'shingle', { paint: '#8a4a4a' }),
  ramp(22.9, 16.6, 27, 17.9, QUAY, ROOF, 'x', 'stairs'),
  floor(27, 16.6, 28.6, 18, ROOF, 'boards'),
  // The bar, and what is behind the bar.
  block(27.6, 22.4, 28.4, 25.4, 2.25, 'crate', '#8a5638', QUAY),
  slab('gate', 30.4, 23.6, QUAY, 1.7, 1.7, 0.04, { look: 'trapdoor', gives: { on: 'pull', name: 'cellar', after: 0.35, lasts: 3.4 } }),
  at('lever', 26.6, 22.2, { z: QUAY, pulls: 'cellar' }),

  at('lamp', 0.8, 8.4, { z: QUAY }),
  at('lamp', 9.3, 8.3, { z: QUAY }),
  at('lamp', 14.2, 8.3, { z: QUAY }),
  at('lamp', 20.4, 5, { z: QUAY }),
  at('lamp', 22.4, 8.3, { z: QUAY }),
  at('lamp', 29.4, 8.3, { z: QUAY }),
  at('lamp', 13.1, 4, { z: QUAY }),
  at('lamp', 0.8, 2.8, { z: QUAY }),
  at('lamp', 7.9, 16, { z: QUAY }),
  at('lamp', 1, 21.6, { z: QUAY }),
  at('lamp', 13.4, 20.6, { z: QUAY }),
  at('lamp', 6.6, 27.4, { z: QUAY }),
  at('lamp', 13.2, 27.2, { z: QUAY }),
  at('lamp', 20.6, 21.6, { z: QUAY }),
  at('lamp', 32.3, 16, { z: QUAY }),
  at('lamp', 23.7, 22.6, { z: QUAY }),
  at('lamp', 31.9, 26.1, { z: QUAY }),
  at('lamp', 32.2, 18.6, { z: ROOF }),
  at('vending', 22.3, 26.2, { z: QUAY }),
  at('vending', 12.6, 26.6, { z: QUAY }),
  at('bench', 4.6, 15.8, { z: QUAY }),
  at('bench', 9.6, 25, { z: QUAY }),
  at('bench', 30, 21.4, { z: QUAY }),
  at('tree', 0.9, 15.9, { z: QUAY }),
  at('tree', 6.6, 19.8, { z: QUAY }),
  at('tree', 9, 27.1, { z: QUAY }),
  at('tree', 21.4, 19.2, { z: QUAY }),
  at('planter', 11.4, 19.4, { z: QUAY }),
  at('car', 11.6, 24.6, { z: QUAY }),
  at('car', 30, 16, { z: QUAY }),

  loose('table', 10.4, 3.4, QUAY),
  loose('table', 15, 3.2, QUAY),
  loose('barrel', 3.4, 1.4, LOFT),
  loose('barrel', 1.2, 1.2, LOFT),
  loose('trash', 7.2, 1.2, LOFT),
  loose('crate', 6.6, 2.6, 1.4),
  loose('trash', 11, 6.4, QUAY),
  loose('mailbox', 20.2, 1.4, QUAY),
  loose('cone', 21.6, 6.6, QUAY),
  loose('cone', 22.2, 4.6, QUAY),
  loose('trash', 28.6, 1.4, 4.7),
  loose('barrel', 24, 1.6, ROOF),
  loose('table', 10.8, 16.9, QUAY),
  loose('trash', 13.2, 18.2, QUAY),
  loose('pot', 2.2, 25, 1.75),
  loose('pot', 4.4, 26, 1.75),
  loose('mailbox', 21.4, 24, QUAY),
  loose('table', 25.2, 20.2, QUAY),
  loose('table', 25.4, 25, QUAY),
  loose('piano', 31.2, 25.4, QUAY),
  loose('table', 30.6, 19.2, ROOF),
  loose('barrel', 29.2, 24.8, QUAY),
  loose('toaster', 28, 23, 2.25),
  loose('pot', 28, 24.6, 2.25),
];
export const CANAL_GIGS: Gigs = {
  water: [CANAL_WATER, LOCK],
  weir: { x: 34.4, to: [0.8, 8, 2.2] },
  bridge: { x: 11.7, y: 9, z: 1.6, path: BRIDGE },
  barge: { x: 4, y: 11.9, w: 5.4, d: 2, top: 1.05, path: BARGE },
  // It is meant to be locked at night. It is a crane. It has its own ideas about night.
  spinners: [{ x: 24.4, y: 4, z: ROOF + 0.3, r: 4.4, arms: 2, pace: 0.55, boost: 2.5, every: 14, lasts: 6, from: 0, look: 'jib' }],
  passages: [
    // Where the lock drains to. It is the drinking fountain.
    { at: [17, 21.9, 0], r: 0.95, to: [9.2, 23.9, QUAY], v: [1.5, 1.5, 13], look: 'hatch', behind: 'sluice' },
    // Where the cellar drains to. It is the same water.
    { at: [30.4, 23.6, QUAY], r: 0.85, to: [1.4, 11.8, 0.3], v: [6, 0, 6], look: 'hatch', behind: 'cellar' },
  ],
  rides: [
    { a: [28.9, 2.2, 5.2], b: [30.6, 17, 2], secs: 2.2, sag: 0.4, look: 'wire', once: true },
    { a: [9, 22.4, 3.7], b: [21.8, 24.6, 1.9], secs: 2, sag: 0.4, look: 'wire', once: true },
    { a: [8, 1.7, LOFT + 0.5], b: [6.4, 16.8, 1.9], secs: 2.2, sag: 0.4, look: 'wire', once: true },
  ],
};
export const CANAL_HOLES: readonly Spot[] = [[11, 5, QUAY], [20.6, 7.2, QUAY], [12.2, 18.2, QUAY], [21.8, 22.4, QUAY]];
export const CANAL_SPAWNS: readonly Spot[] = [
  [5.4, 1.4, LOFT], [2, 5.9, QUAY], [16, 3.4, QUAY], [18.2, 7.8, QUAY], [21.8, 1.6, 2.3], [24.6, 1.8, ROOF], [27.4, 1.6, 4.7], [27.6, 6.3, ROOF], [22.4, 5.8, QUAY], [28.8, 4, QUAY], [2, 16.6, QUAY], [6.2, 17.2, QUAY],
  [12.2, 23, QUAY], [7, 25.4, QUAY], [11.4, 27, QUAY], [21.6, 16.4, QUAY], [28.6, 19.2, ROOF], [24.8, 23, QUAY], [31.9, 22.4, QUAY], [21.4, 20.8, QUAY], [16, 23.4, QUAY],
];
export const CANAL_FOOD: readonly Spot[] = [
  [4.4, 6.2, QUAY], [2.2, 1.2, LOFT], [16, 5.6, QUAY + 0.05], [27.4, 1, 4.7], [8.7, 18, QUAY + 0.03], [9.1, 21.6, 3.2], [22, 25, QUAY], [29.2, 19.8, ROOF], [31.8, 24.4, QUAY], [17.6, 20.2, 0.95],
];
