import type { Gigs } from './gigs.ts';
import { block, floor, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * The Understory: a rain forest with a gorge through the middle of it. There
 * is a log, for people who like to be sure, and mushrooms, for everybody else.
 * Some of the plants have been here longer than the path has, and eat better.
 *
 *        0          10         17       24    28
 *     0  traps      ramp  TREE HOUSE    HUT
 *     5  mushrooms                 walkway
 *     8  ~~~ log ~~~~ o ~~~ o ~~~~ O ~~~ o ~~~ o ~~
 *        ~~~     ~~~~ the gorge ~~~~~~~~~~~~~~~~~~~
 *    14  camp                          RUINS, up in
 *        stumps         trap           three big steps
 *    22
 */
export const GORGE = { x0: 0, y0: 8.3, x1: 28, y1: 13.7 } as const;
const UP = 2.6;
const HATS = ['#ff5d6e', '#ffb13b', '#b06bff', '#5fb8ff', '#6fd08a'];
/** Wide across the top, bouncy, and held up by something you cannot see the bottom of. */
const cap = (x: number, y: number, wide: number, top: number, spring: number, hue: number) => slab('deck', x, y, Math.max(0, top - 0.5), wide, wide, Math.min(0.5, top), { look: 'mushroom', round: true, spring, paint: HATS[hue]! });
const stump = (x: number, y: number, wide: number, top: number) => slab('deck', x, y, 0, wide, wide, top, { look: 'trunk', round: true });

export const FOREST: readonly Placed[] = [
  slab('deck', 14, 11, 0, 28, GORGE.y1 - GORGE.y0, 0.01, { look: 'pit', pit: true }),
  slab('deck', 4.15, 11, 0, 1.5, 6.2, 0.14, { look: 'log' }),
  cap(9, 11.6, 2.8, 0.6, 9, 0),
  cap(12.7, 10, 2.4, 0.9, 10.5, 1),
  cap(16.4, 11.7, 3.2, 0.7, 9, 2),
  cap(20.3, 10.2, 2.4, 1.1, 11, 3),
  cap(24, 11.6, 2.8, 0.6, 9, 4),
  // On the ground, for getting off it.
  cap(9.6, 5.2, 2.4, 1.2, 12.5, 2),
  cap(2.2, 5.4, 1.8, 0.5, 10.5, 1),
  cap(12.4, 17.4, 2, 0.6, 11.5, 0),
  cap(25.9, 6.2, 1.8, 0.6, 12.5, 3),

  // The big tree, and what somebody has built round it without asking.
  slab('deck', 17.2, 3.4, 0, 2.6, 2.6, 5.4, { look: 'trunk', round: true }),
  ramp(9.8, 0.4, 14.4, 1.9, 0, UP, 'x'),
  floor(14.4, 0.4, 20.4, 1.9, UP, 'boards'),
  floor(18.8, 1.9, 20.4, 5.6, UP, 'boards'),
  floor(20.4, 3.9, 24, 5.3, UP, 'bridge'),
  block(23.4, 0.3, 27.7, 3.4, UP, 'thatch', '#a8854a'),
  floor(24, 3.4, 25.6, 5.3, UP, 'boards'),
  // Whoever lived here liked stairs, and was about three metres tall.
  block(18.2, 16, 27.7, 21.7, 1, 'ruin', '#7f8f7a'),
  block(20.6, 17, 27.7, 21.7, 2, 'ruin', '#879880', 1),
  block(23, 18, 27.7, 21.7, 3, 'ruin', '#90a288', 2),
  stump(5.8, 17.4, 2.2, 0.9),
  stump(8.8, 19.6, 1.8, 1.2),

  at('flytrap', 6.4, 3),
  at('flytrap', 14.6, 15.4),
  at('flytrap', 22.2, 6.7),
  at('flytrap', 1.6, 19.4),
  at('tree', 1, 1),
  at('tree', 4.4, 0.9),
  at('tree', 7.6, 0.8),
  at('tree', 11, 7.4),
  at('tree', 0.9, 15.4),
  at('tree', 15.2, 20.8),
  at('tree', 10.8, 21),
  at('tree', 17, 14.8),
  at('lamp', 6, 7.4),
  at('lamp', 14.6, 7.4),
  at('lamp', 24.6, 7.4),
  at('lamp', 7.2, 14.8),
  at('lamp', 20.8, 14.8),
  at('lamp', 26.9, 18.7, { z: 3 }),
  at('vending', 0.5, 7.1),
  at('bench', 3.6, 20.6),
  at('planter', 16.6, 6.6),
  at('planter', 10, 15),
  // Somebody was camping. They left in a hurry, and in a direction.
  loose('table', 4.2, 18),
  loose('table', 2.8, 16.4),
  loose('toaster', 6.6, 20.8),
  loose('trash', 7.6, 16.4),
  loose('trash', 13, 6.6),
  loose('trash', 22, 16.6, 1),
  loose('cone', 19, 7.4),
  loose('cone', 13.6, 19.4),
  loose('mailbox', 11.6, 3.2),
  loose('table', 26.2, 1.4, UP),
  loose('trash', 16, 1.1, UP),
  loose('barrel', 24.8, 2.2, UP),
  loose('barrel', 21.6, 18, 2),
];
export const FOREST_GIGS: Gigs = { flytrap: { reach: 1.25 } };
export const FOREST_HOLES: readonly Spot[] = [[3.4, 3], [16.6, 18.4], [26.6, 14.9]];
export const FOREST_SPAWNS: readonly Spot[] = [
  [1.4, 3], [4.6, 5.8], [7.4, 6.4], [12.6, 5.2], [15.2, 5.4], [21.4, 2.6], [22.2, 1.2], [26.6, 4.7], [16.4, 1.1, UP], [22, 4.6, UP], [2, 14.9], [4.4, 15.4], [9.6, 17], [12.4, 20.4], [15.8, 17], [19.4, 19.4, 1], [21.8, 20.2, 2], [25.4, 20.2, 3], [24, 15],
];
export const FOREST_FOOD: readonly Spot[] = [[8, 2.6], [19.6, 3.6, UP], [2.6, 18.4], [11, 18.8], [26.6, 17.4, 2], [19.4, 6.6], [4.1, 11, 0.14]];
