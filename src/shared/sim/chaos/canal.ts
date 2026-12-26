import type { Gigs } from './gigs.ts';
import { block, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Path, type Placed, slab } from './things.ts';

/**
 * The Canal: two quays with moving water between them. The bridge goes up for
 * the barge every eleven seconds, whoever is on it, and anything in the water
 * for long enough goes over the weir and comes out of a pipe in the wall.
 *
 *        0        7        13    16       22       28
 *     0  WAREHOUSE stairs    market      containers
 *     5  pipe >                           | girder
 *     9  ~~~~ steps ~~~~~~ ===== ~~~~~~~~~|~~~~~~~ weir
 *        ~~~~ [ barge ] ~~ bridge ~~~~~~~~|~~~~~~~ >>>
 *    16  ~~~~~~~~~~~~~~~~~ ===== ~~ steps ~~~~~~~~
 *        garden          cars       BOATHOUSE
 *    24
 */
const QUAY = 1.2;
const LOFT = 3.6;
const ROOF = 3.4;
export const CANAL_WATER = { x0: 0, y0: 9, x1: 28, y1: 16, top: 0.74 } as const;
/** The barge and the bridge keep the same time, so neither has ever had to look. */
const BARGE: Path = { x: 18.4, go: 8.5, wait: 2.5 };
const BRIDGE: Path = { z: 2.3, go: 1.4, wait: 4.1, from: 0.6 };
const quay = (x0: number, y0: number, x1: number, y1: number) => block(x0, y0, x1, y1, QUAY, 'quay', '#8a5a4c');

export const CANAL: readonly Placed[] = [
  quay(0, 0, 28, 9),
  quay(0, 16, 28, 24),
  slab('deck', 14, 12.5, 0, 28, 7, 0.04, { look: 'water', slow: 0.7, belt: { x: 2.4, y: 0 }, fill: CANAL_WATER.top - 0.04 }),
  // Out of the water, on either side.
  ramp(5, 9, 8.4, 10.2, 0, QUAY, 'x', 'stairs'),
  ramp(18.6, 14.8, 22, 16, 0, QUAY, 'x', 'stairs'),
  // The bridge, and a hump at each end of it.
  ramp(12, 7.4, 15.6, 9, QUAY, 1.6, 'y'),
  ramp(12, 16, 15.6, 17.6, QUAY, 1.6, '-y'),
  slab('lift', 13.8, 12.5, 1.35, 3.6, 7, 0.25, { look: 'bridge', path: BRIDGE }),
  // The barge, which has right of way.
  slab('lift', 4, 12.4, 0.2, 5.4, 2, 0.85, { look: 'hull', paint: '#2f6fc4', path: BARGE }),
  slab('lift', 2.9, 12.4, 1.05, 2.2, 1.4, 0.85, { look: 'container', paint: '#ffb13b', path: BARGE }),
  // The warehouse, with stairs up the outside.
  block(0.2, 0.2, 5.6, 4, LOFT, 'office', '#a5614a', QUAY),
  ramp(5.6, 0.4, 9.2, 1.8, QUAY, LOFT, '-x', 'stairs'),
  // Containers, going up in steps, and the girder that swings over from them.
  block(20.4, 0.4, 22.6, 2.8, 2.3, 'container', '#d9a441', QUAY),
  block(22.6, 0.4, 27.6, 3, ROOF, 'container', '#3f9f8c', QUAY),
  slab('lift', 25.2, 4.4, ROOF - 0.2, 1.3, 2.6, 0.2, { look: 'beam', path: { y: 13.2, go: 4.6, wait: 1.6 } }),
  // The boathouse.
  block(20.4, 19, 27.4, 23.4, ROOF, 'office', '#4f8f8a', QUAY),
  ramp(16.8, 19.4, 20.4, 20.8, QUAY, ROOF, 'x', 'stairs'),

  // The market.
  at('newsstand', 11.4, 1.4, { z: QUAY }),
  at('newsstand', 15.2, 1.4, { z: QUAY }),
  at('dumpster', 18.2, 1.2, { z: QUAY }),
  at('planter', 8.4, 4.9, { z: QUAY }),
  at('planter', 18.4, 4.6, { z: QUAY }),
  at('lamp', 9.8, 8.3, { z: QUAY }),
  at('lamp', 2.6, 8.3, { z: QUAY }),
  at('lamp', 17.8, 8.3, { z: QUAY }),
  at('lamp', 23, 8.3, { z: QUAY }),
  at('lamp', 12.9, 4.4, { z: QUAY }),
  at('vending', 20.6, 7.9, { z: QUAY }),
  at('hydrant', 16.9, 3, { z: QUAY }),
  at('bench', 5.6, 7.8, { z: QUAY }),
  loose('table', 10.2, 3.2, QUAY),
  loose('table', 13.6, 2.9, QUAY),
  loose('trash', 7.2, 3, QUAY),
  loose('mailbox', 19.6, 3.6, QUAY),
  loose('cone', 11.4, 7.8, QUAY),
  loose('cone', 16.4, 7.6, QUAY),
  loose('table', 2, 2.4, LOFT),
  loose('trash', 4.4, 1, LOFT),
  loose('trash', 26.8, 1.2, ROOF),
  // The garden, and where people leave their cars.
  at('tree', 2.4, 22.2, { z: QUAY }),
  at('tree', 7, 22.8, { z: QUAY }),
  at('tree', 1.6, 18.2, { z: QUAY }),
  at('planter', 4.6, 20.4, { z: QUAY }),
  at('bench', 6.4, 17, { z: QUAY }),
  at('bench', 9.6, 22.6, { z: QUAY }),
  at('lamp', 3.8, 16.8, { z: QUAY }),
  at('lamp', 10.6, 16.8, { z: QUAY }),
  at('lamp', 17.2, 16.8, { z: QUAY }),
  at('lamp', 24, 16.8, { z: QUAY }),
  at('lamp', 13.6, 22.8, { z: QUAY }),
  at('car', 11, 19.8, { z: QUAY }),
  at('car', 14.6, 21.4, { z: QUAY }),
  at('vending', 19.4, 23, { z: QUAY }),
  at('hydrant', 8.6, 18.8, { z: QUAY }),
  loose('table', 4.4, 18.4, QUAY),
  loose('table', 6.8, 20.4, QUAY),
  loose('trash', 12.6, 18.4, QUAY),
  loose('cone', 16.4, 18.4, QUAY),
  loose('table', 24.6, 21, ROOF),
  loose('mailbox', 22, 22.6, ROOF),
];
export const CANAL_GIGS: Gigs = { water: [CANAL_WATER], weir: { x: 26.4, to: [0.8, 6.3, 2.2] }, bridge: { x: 13.8, y: 9, z: 1.6, path: BRIDGE }, barge: { x: 4, y: 12.4, w: 5.4, d: 2, top: 1.05, path: BARGE } };
export const CANAL_HOLES: readonly Spot[] = [[10.6, 6.2, QUAY], [22, 5.8, QUAY], [8.8, 20.8, QUAY], [18, 22.4, QUAY]];
export const CANAL_SPAWNS: readonly Spot[] = [
  [3, 6.4, QUAY], [2.6, 3, LOFT], [7, 6.4, QUAY], [10, 1.4, QUAY], [16.6, 6, QUAY], [21.4, 4.8, QUAY], [26.6, 5.6, QUAY], [24.4, 1.8, ROOF], [1.4, 20.6, QUAY], [5, 23, QUAY], [8, 17.8, QUAY], [12.2, 23, QUAY],
  [16.6, 23, QUAY], [19.4, 17.4, QUAY], [26.4, 17.8, QUAY], [23.4, 20.4, ROOF], [15.8, 18.8, QUAY], [18.8, 7, QUAY],
];
export const CANAL_FOOD: readonly Spot[] = [
  [8.2, 7.4, QUAY], [3.6, 2.4, LOFT], [19.6, 6, QUAY], [25.4, 1.6, ROOF], [3, 20, QUAY], [13, 19, QUAY], [22.2, 17.4, QUAY], [14, 5.6, QUAY],
];
