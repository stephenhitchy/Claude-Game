import type { Gigs } from './gigs.ts';
import { block, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * Fool's Gold: a mine that has never paid. Three carts go round a hole that
 * nobody has found the bottom of, and the ceiling dislikes loud noises, which
 * is a pity about the barrels.
 *
 *        0        8         17     20      26
 *     0  LEDGE, 2.4 ------------- cage
 *     3  ramp   ore
 *     6  +===== carts ===============+
 *        |     +--- the hole ---+    |  ROCK, 1.2
 *        |     |   bridge   bucket   |  ore
 *    15  +===========================+
 *        ROCK   shafts      ramp  SHED, 2.4
 *    20
 */
export const HOLE = { x0: 10.4, y0: 7.4, x1: 19.4, y1: 13.4 } as const;
const LEDGE = 2.4;
export const TRACK = { x0: 8.7, y0: 5.9, x1: 21, y1: 14.9 } as const;
const [LONG, DEEP] = [TRACK.x1 - TRACK.x0, TRACK.y1 - TRACK.y0];
const PACE = 5.4;
const cart = (n: number, paint: string) => slab('lift', TRACK.x0, TRACK.y0, 0.1, 1.3, 1.3, 0.85, { look: 'cart', paint, path: { loop: [[0, 0], [LONG, 0], [LONG, DEEP], [0, DEEP]], pace: PACE, from: (n / 3) * ((LONG + DEEP) * 2 / PACE), go: 1, wait: 0 } });

export const MINE: readonly Placed[] = [
  cart(0, '#d9a441'),
  cart(1, '#c9566b'),
  cart(2, '#3f9f8c'),
  slab('deck', (HOLE.x0 + HOLE.x1) / 2, (HOLE.y0 + HOLE.y1) / 2, 0, HOLE.x1 - HOLE.x0, HOLE.y1 - HOLE.y0, 0.01, { look: 'pit', pit: true }),
  // Two ways over it. One of them stays still.
  slab('deck', 13.95, 10.4, 0, 1.5, 6.6, 0.14, { look: 'bridge' }),
  slab('lift', 17.2, 8.2, 0.07, 1.6, 1.6, 0.2, { look: 'beam', path: { y: 4.4, go: 2.8, wait: 1.1 } }),

  // The ledge along the back, the way up to it, and the cage.
  block(0.2, 0.2, 17, 3, LEDGE, 'rock', '#7a5a48'),
  block(2.4, 0.2, 7, 1.7, 3.7, 'rock', '#8a6650', LEDGE),
  ramp(0.3, 3, 2.3, 6.8, 0, LEDGE, '-y'),
  slab('lift', 18.2, 1.6, 0, 2, 2, 0.25, { path: { z: 2.15, go: 1.9, wait: 1.6 } }),
  // Rock that nobody could be bothered to move.
  block(22.7, 6.2, 25.8, 11.8, 1.2, 'rock', '#7a5a48'),
  block(0.2, 15.8, 4.6, 19.8, 1.2, 'rock', '#7a5a48'),
  // Where they weigh it, and tell you that it is not.
  block(19.6, 16.4, 25.8, 19.8, LEDGE, 'shack', '#8a5a3a'),
  ramp(15.4, 17.6, 19.6, 19.1, 0, LEDGE, 'x'),

  at('ore', 12.4, 0.75, { z: LEDGE }),
  at('ore', 5.6, 3.55),
  at('ore', 24.4, 6.75, { z: 1.2 }),
  at('ore', 2.4, 16.35, { z: 1.2 }),
  at('lamp', 3.8, 8.4),
  at('lamp', 7.2, 13),
  at('lamp', 22.4, 4.2),
  at('lamp', 11.6, 16.7),
  at('lamp', 24, 13.8),
  at('lamp', 15.4, 0.8, { z: LEDGE }),
  at('lamp', 8.6, 0.8, { z: LEDGE }),
  at('vending', 0.5, 10.4),
  at('bench', 5.2, 10.8),
  at('dumpster', 24.6, 1),
  // Somebody has been stock-taking.
  loose('barrel', 6.6, 8),
  loose('barrel', 6.2, 8.8),
  loose('barrel', 13.4, 16.6),
  loose('barrel', 21.6, 1.8),
  loose('barrel', 10.2, 1.7, LEDGE),
  loose('barrel', 24.9, 10.8, 1.2),
  loose('barrel', 2, 12.8),
  loose('barrel', 24.8, 17.4, LEDGE),
  loose('trash', 16.6, 4.4),
  loose('trash', 6, 14.2),
  loose('trash', 3.6, 18.9, 1.2),
  loose('cone', 12.4, 4.3),
  loose('cone', 9.6, 18),
  loose('cone', 22.6, 14.9),
  loose('table', 22.4, 18.2, LEDGE),
  loose('toaster', 20.4, 17.2, LEDGE),
  loose('mailbox', 24.6, 4.2),
];
export const MINE_GIGS: Gigs = { carts: [0, 1, 2], cavein: { r: 3.2, high: 9 } };
export const MINE_HOLES: readonly Spot[] = [[4, 13.4], [24.6, 15.2], [10, 16.5]];
export const MINE_SPAWNS: readonly Spot[] = [
  [4.6, 6.6], [2, 8.2], [6.6, 17], [7.8, 18.9], [13.6, 18.6], [24, 12.8], [23.2, 5.3], [13.2, 4.1], [18.4, 4.2], [9.4, 1.8, LEDGE], [14, 1.8, LEDGE], [24.4, 9.4, 1.2], [21.2, 18.2, LEDGE], [2.4, 18.2, 1.2], [6.2, 12.4], [1.6, 14.4],
  [17.4, 16.4], [23, 2.8],
];
export const MINE_FOOD: readonly Spot[] = [[3.4, 11.6], [11.4, 2.2, LEDGE], [23.6, 19, LEDGE], [1.4, 18.8, 1.2], [23.6, 10.4, 1.2], [8.4, 4.2], [14, 10.4, 0.14]];
