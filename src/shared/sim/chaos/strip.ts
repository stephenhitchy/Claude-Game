import type { Gigs } from './gigs.ts';
import { across, along, block, floor, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, LAYOUT, loose, type Placed, slab } from './things.ts';

/**
 * The Strip is the corner and everything next to it, at the same coordinates:
 * on along the shops past the casino to the diner, and forward over what used
 * to be the railing into the park and the car park. There is now a way over
 * the road, a second floor to park on, a hedge to be lost in and a big wheel.
 *
 *        0            14  18      23      28 30
 *     0  the corner        casino      diner
 *     3                        /stairs [
 *     5  ============ road ============[bridge 2.5
 *     9                        /stairs [
 *    13  WHEEL  fountain  cars    truck
 *    15  6.0  |          [hedge]   == WASH ==
 *    16       roundabout [ maze]  [deck 2.4]\
 *    20                           [ parking ]\ ramp
 */
export const WHEEL = { x: 1.45, y: 16.65, r: 2.7, n: 6, pace: 0.55, low: 0.1 } as const;
export const DECK2 = { x0: 18.4, y0: 15.9, x1: 23.2, y1: 20.1, top: 2.4 } as const;
export const OVER = { x0: 26.4, y0: 3.4, x1: 27.9, y1: 10.4, top: 2.5 } as const;
const HEDGE = { look: 'hedge', paint: '#2f7a5c', thick: 0.55, h: 1.25 } as const;
const gondola = (i: number): Placed => slab('lift', WHEEL.x, WHEEL.y, WHEEL.low, 1.3, 1.3, 0.16, { look: 'gondola', paint: ['#ff5d98', '#ffcb45', '#5fd0ff', '#6ff2a8', '#ff8a5a', '#b98aff'][i]!, path: { wheel: WHEEL.r, pace: WHEEL.pace, from: (i * 2 * Math.PI) / WHEEL.n / WHEEL.pace, go: 1, wait: 0 } });

export const STRIP: readonly Placed[] = [
  ...LAYOUT,
  // Along the shops.
  at('planter', 19.7, 1.05),
  at('planter', 23.9, 1.05),
  at('lamp', 21.7, 4.6),
  at('lamp', 29.4, 4.6),
  at('hydrant', 28.7, 2.9),
  at('car', 19.4, 4.3),
  at('vending', 25.55, 0.45),
  at('window', 27.35, 0, { z: 0.55, wall: 'y', glass: [1.18, 2.1, 0.9] }),
  loose('trash', 18.3, 0.75),
  loose('table', 26.9, 1.7),
  loose('table', 28.6, 1.55),
  loose('mailbox', 24.9, 2.6),
  // The park.
  at('fountain', 7.2, 16.7),
  at('bench', 3.9, 14.4),
  at('bench', 7.2, 14.4),
  at('bench', 7.2, 19.3),
  at('tree', 13.9, 14.4),
  at('tree', 9, 15.2),
  at('tree', 4.7, 15.8),
  at('tree', 9.1, 18.9),
  at('lamp', 5, 13.4),
  at('lamp', 9.6, 13.4),
  loose('trash', 5.6, 19.7),
  loose('trash', 12, 13.4),
  // The car park, where everything is one spark from everything else.
  at('lamp', 18.9, 9.5),
  at('lamp', 21.8, 9.6),
  at('lamp', 22.1, 15.1),
  at('car', 20.2, 12.9),
  at('car', 24, 13.1),
  at('car', 28.4, 13.1),
  at('car', 20.4, 17.4),
  at('car', 20.6, 17.2, { z: DECK2.top }),
  at('hydrant', 16.2, 13.6),
  at('dumpster', 17, 19),
  at('newsstand', 29, 10.4),
  at('truck', 25.2, 11.5),
  loose('cone', 18.4, 15.1),
  loose('cone', 29.2, 15.1),
  loose('cone', 28.6, 19.6),
  loose('trash', 19.2, 19.2, DECK2.top),
  loose('mailbox', 15.4, 9.8),
  // Outside the casino, for people who were not going to make it to the door.
  at('slots', 19.6, 2.95),
  // For children, until ten, and for everybody else after that.
  slab('deck', 4.3, 18.4, 0, 2.4, 2.4, 0.16, { look: 'tile', paint: '#5fd0ff', round: true, turns: 2 }),
  // In one end, through the brushes, and out of the other. It does not check that you are a car.
  slab('deck', 25.4, 15.1, 0, 5, 1.9, 0.05, { look: 'wash', slip: 0.2, belt: { x: 3, y: 0 }, gust: { up: 2.6, every: 6, lasts: 0.8 } }),
  slab('deck', 25.4, 14.05, 0, 5, 0.2, 1.1, { look: 'wash', paint: '#3f8fd8' }),
  slab('deck', 25.4, 16.15, 0, 5, 0.2, 1.1, { look: 'wash', paint: '#3f8fd8' }),
  at('lever', 11, 13.1, { pulls: 'taxi' }),

  /* ---------- upstairs ---------- */
  // Over the road, for anybody who has learned.
  floor(OVER.x0, OVER.y0, OVER.x1, OVER.y1, OVER.top, 'bridge'),
  ramp(22.9, 3.4, 26.4, 4.75, 0, OVER.top, 'x', 'stairs'),
  ramp(22.9, 9.05, 26.4, 10.4, 0, OVER.top, 'x', 'stairs'),
  // Second floor: haberdashery, and one car.
  floor(DECK2.x0, DECK2.y0, DECK2.x1, DECK2.y1, DECK2.top, 'parking'),
  ...[[18.7, 16.2], [22.9, 16.2], [18.7, 19.8], [22.9, 19.8]].map(([x, y]) => block(x! - 0.18, y! - 0.18, x! + 0.18, y! + 0.18, DECK2.top - 0.25, 'slab', '#8d88b4')),
  ramp(23.2, 17.6, 28, 19.4, 0, DECK2.top, '-x', 'boards'),
  // Twice round, and you may get off wherever you like.
  ...Array.from({ length: WHEEL.n }, (_, i) => gondola(i)),
  // It has won prizes. Nobody has found them.
  ...across(15.7, 10.2, 15.3, [[13, 14.4]], HEDGE),
  ...along(10.2, 15.42, 20.2, [[18.2, 19.6]], HEDGE),
  ...along(15.3, 15.42, 20.2, [[16.2, 17.6]], HEDGE),
  ...along(12.1, 15.98, 18.7, [], HEDGE),
  ...across(17.9, 12.38, 13.7, [], HEDGE),
];

export const STRIP_GIGS: Gigs = {
  spinners: [
    { x: 24.4, y: 14.75, z: 0.15, r: 0.75, arms: 4, pace: 5, look: 'brush' },
    { x: 26.2, y: 15.5, z: 0.15, r: 0.75, arms: 4, pace: -5, look: 'brush' },
  ],
  // Its hub is as far over the middle of the ride as the seats hang under the rim.
  wheel: { x: WHEEL.x, y: WHEEL.y, z: WHEEL.low + 0.16 + 1.85 + WHEEL.r, r: WHEEL.r, n: WHEEL.n, pace: WHEEL.pace },
};
export const STRIP_HOLES: readonly Spot[] = [[12.6, 7.9], [4.4, 6.1], [23.4, 6.1], [17, 16.6]];
export const STRIP_FOOD: readonly Spot[] = [[5.6, 2.1], [1.3, 11], [16.6, 6.2], [10.4, 11.2], [21, 2.2], [27.2, 7, OVER.top], [8.4, 18.2], [13.6, 19.4], [22, 18.8, DECK2.top], [29.2, 17.6]];
export const STRIP_SPAWNS: readonly Spot[] = [
  [4.4, 3.4], [16.2, 11.8], [17, 1.4], [1.8, 11.9], [8.4, 2.6], [22, 2.4], [27.1, 5.6, OVER.top], [28.8, 7], [6.2, 13], [8.4, 13], [14.5, 19.2], [22.2, 11.2], [22.5, 18.6, DECK2.top], [28.8, 18.4], [18.6, 7], [7.6, 6.9], [10.4, 12.4], [12.6, 11.4], [16.6, 15.2], [21, 14.6],
];
