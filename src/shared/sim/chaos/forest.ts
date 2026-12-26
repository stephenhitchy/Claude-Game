import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, plate, ramp, rotten } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * The Understory: a rain forest that a river has bent in two. There is a log,
 * for people who like to be sure; mushrooms, vines and a very old bridge, for
 * everybody else; a road through the treetops that misses the river out; and
 * a temple with one corridor, one treasure and one boulder.
 *
 *        0        8.5  13        20         33 36
 *     0  TREE, 5 ==\            TEMPLE roof 2.6
 *     3  TREE, 2.6 === road === |  corridor  |
 *     6           blowhole      | | idol | b |
 *     9  ~~~~~~~~~~~~~~~+       |  ------  o |  +
 *        ~ log ~ vine ~~|       +---door-----+  |  <- nothing
 *    14  -------+~~~~~~~|          heads        |
 *    16  CAMP   |~~ o ~~+~~~~~~~~~~~~~~~~~~~~~~~~~
 *        stumps |~~~~~~~~~ O ~~~~ O ~ bridge ~ leaf
 *    21         +--------------------------------
 *        hollow     SWAMP     HUT, roof 2.5   roots
 *    30  tree                                 +--
 */
export const RIVER = [[0, 9, 13, 14], [8.5, 14, 13, 21], [13, 16.5, 36, 21]] as const;
export const ROAD = 2.6;
export const CROWN = 5;
export const TEMPLE = { x0: 20.5, y0: 1.1, x1: 33, y1: 11 } as const;
const HATS = ['#ff5d6e', '#ffb13b', '#b06bff', '#5fb8ff', '#6fd08a'];
/** Wide across the top, bouncy, and held up by something you cannot see the bottom of. */
const cap = (x: number, y: number, wide: number, top: number, spring: number, hue: number) => slab('deck', x, y, Math.max(0, top - 0.5), wide, wide, Math.min(0.5, top), { look: 'mushroom', round: true, spring, paint: HATS[hue]! });
const stump = (x: number, y: number, wide: number, top: number) => slab('deck', x, y, 0, wide, wide, top, { look: 'trunk', round: true });
const OLD = { look: 'ruin', paint: '#879880', thick: 0.75, h: 2.3 } as const;
const HUT = { look: 'shack', paint: '#7a6a3f', thick: 0.25, h: 2.2 } as const;
const loosened = (from: number, to: number): Gap => [from, to, { look: 'crack', paint: '#90a288', gives: { on: 'hit', hp: 36, lasts: 24 } }];
const plank = (y: number) => rotten(23.3, y, 24.8, y + 1.25, { after: 0.4, lasts: 8 });

export const FOREST: readonly Placed[] = [
  ...RIVER.map(([x0, y0, x1, y1]) => pit(x0, y0, x1, y1)),
  pit(34, 12.25, 36, 16.5),
  pit(29.5, 27, 36, 30),
  pit(0, 28, 4, 30),

  /* ---------- ways over ---------- */
  slab('deck', 3.6, 11.5, 0, 1.5, 6, 0.14, { look: 'log' }),
  cap(10.7, 17, 2.7, 0.6, 9, 0),
  cap(15.8, 18.8, 2.9, 0.7, 9, 2),
  cap(20, 18.6, 3.1, 0.9, 10, 1),
  cap(28, 18.9, 2.4, 0.6, 9, 4),
  plank(16.3),
  plank(17.55),
  plank(18.8),
  plank(20.05),
  // A leaf. It goes over, and it comes back, and it will not be hurried.
  slab('lift', 32, 17, 0.02, 2.3, 2.3, 0.14, { look: 'leaf', path: { y: 3.5, go: 3.4, wait: 1.2 } }),
  // On the ground, for getting off it.
  cap(17.2, 8.4, 2.4, 1.2, 12.5, 3),
  cap(2, 18, 2, 0.6, 11.5, 1),
  cap(34.4, 24.4, 2, 0.6, 12, 3),
  slab('deck', 15.4, 12.6, 0, 1.9, 1.9, 0.05, { look: 'blowhole', gust: { up: 5.2, every: 8, lasts: 1.6 } }),
  slab('deck', 10.4, 23.6, 0, 1.9, 1.9, 0.05, { look: 'blowhole', gust: { up: 4.6, every: 8, lasts: 1.6, from: 4 } }),

  /* ---------- the treetops ---------- */
  slab('deck', 3.6, 4.4, 0, 2.4, 2.4, 7.6, { look: 'trunk', round: true }),
  slab('deck', 14.6, 2.6, 0, 2.2, 2.2, 6.6, { look: 'trunk', round: true }),
  floor(1, 1.8, 7, 7, ROAD, 'boards'),
  floor(7, 3.2, 12.4, 4.6, ROAD, 'boards'),
  floor(12.4, 1, 17, 5, ROAD, 'boards'),
  floor(17, 3, 20.1, 4.4, ROAD, 'bridge'),
  ramp(8.4, 4.6, 9.9, 8.6, 0, ROAD, '-y'),
  ramp(7, 0.5, 11.6, 1.7, ROAD, CROWN, '-x'),
  floor(1, 0.3, 7, 3, CROWN, 'boards'),

  /* ---------- the temple ---------- */
  ...along(TEMPLE.x0, TEMPLE.y0, TEMPLE.y1, [], OLD),
  ...along(TEMPLE.x1, TEMPLE.y0, TEMPLE.y1, [], OLD),
  ...across(TEMPLE.y1, TEMPLE.x0 + 0.38, TEMPLE.x1 - 0.38, [loosened(22, 23.6), [25.4, 28.1]], OLD),
  ...across(0.7, TEMPLE.x0, TEMPLE.x1, [], { ...OLD, thick: 0.8 }),
  // The way round to the back is the way round to the front.
  ...across(8, 23.9, 29.7, [], OLD),
  ...across(4, 23.9, 29.7, [[26, 27.6]], OLD),
  ...along(23.9, 3.6, 8.4, [], OLD),
  ...along(29.7, 3.6, 8.4, [loosened(5.2, 6.8)], OLD),
  floor(20.1, 0.4, 33.4, 3.4, ROAD, 'flags'),
  floor(29.4, 3.4, 33.4, 7.6, ROAD, 'flags'),
  { ...ramp(15.6, 5.4, 20.1, 6.8, 0, 2.6, 'x', 'stairs'), paint: '#8f9f86' },
  floor(20.1, 3.4, 21.6, 6.8, ROAD, 'flags'),
  block(26.2, 6.1, 27.4, 7.3, 1.2, 'idol', '#ffcf4a'),
  plate(26.8, 5.3, 'idol', 0, 1.1),
  // Two heads, either side of the door. They have had colds for eleven hundred years.
  block(24, 11.5, 25.2, 12.7, 2.4, 'totem', '#8f9f86'),
  block(28.3, 11.5, 29.5, 12.7, 2.4, 'totem', '#8f9f86'),
  slab('deck', 26.75, 13.9, 0, 2.9, 5, 0.03, { look: 'flags', gust: { up: 2.2, x: 0, y: 9.5, every: 8.5, lasts: 1.5, from: 1 } }),

  /* ---------- over the river ---------- */
  slab('deck', 15.4, 25.7, 0, 5.4, 4.4, 0.03, { look: 'mire', paint: '#3f7a5a', fill: 0.26, slow: 0.55 }),
  ...across(23, 20, 25.6, [[22, 23.5, 'door']], HUT),
  ...across(27.4, 20, 25.6, [[21.4, 22.8, { look: 'glass', gives: { on: 'hit', hp: 10, lasts: 15 } }]], HUT),
  ...along(20, 23.12, 27.28, [], HUT),
  ...along(25.6, 23.12, 27.28, [[24.6, 26.1, 'door']], HUT),
  floor(19.6, 22.6, 26, 27.8, 2.45, 'thatch'),
  stump(27.3, 23.4, 2, 1.2),
  stump(5.8, 17.4, 2.2, 0.9),
  stump(6.6, 21.6, 1.8, 1.2),
  // Somebody lives in this one. Somebody will not be pleased.
  slab('deck', 2.8, 23.4, 0, 2.8, 2.8, 3.8, { look: 'trunk', round: true }),
  block(30.6, 22.6, 32.4, 26, 0.9, 'root', '#6f5a44'),

  at('flytrap', 11.8, 6.4),
  at('flytrap', 18.4, 14.6),
  at('flytrap', 1.6, 15.4),
  at('flytrap', 12.1, 28.6),
  at('flytrap', 29, 23.2),
  at('flytrap', 31.6, 14),
  at('tree', 1, 8.1),
  at('tree', 11.6, 0.8),
  at('tree', 18.6, 0.9),
  at('tree', 14.4, 9.6),
  at('tree', 19.4, 12.2),
  at('tree', 34.8, 7.6),
  at('tree', 7.6, 15.2),
  at('tree', 1.3, 26.4),
  at('tree', 9.2, 28.8),
  at('tree', 18.8, 22),
  at('tree', 27.8, 28.6),
  at('lamp', 6.2, 8.2),
  at('lamp', 13.6, 14.8),
  at('lamp', 21.8, 15.4),
  at('lamp', 30.6, 11.6),
  at('lamp', 21.2, 8.2),
  at('lamp', 32.3, 10.2),
  at('lamp', 24.8, 7),
  at('lamp', 7.6, 19.4),
  at('lamp', 14, 22),
  at('lamp', 26.6, 22),
  at('lamp', 29.2, 22),
  at('lamp', 8.6, 26.4),
  at('lamp', 6.4, 6.3, { z: ROAD }),
  at('lamp', 16.4, 1.6, { z: ROAD }),
  at('lamp', 1.6, 0.9, { z: CROWN }),
  at('vending', 0.5, 19.8),
  at('bench', 4.4, 26.4),
  at('planter', 22, 13.4),
  at('planter', 17.6, 28.9),

  // Somebody was camping. They left in a hurry, and in a direction.
  loose('table', 4, 19.6),
  loose('table', 5.2, 24.8),
  loose('toaster', 6.6, 25.6),
  loose('trash', 4, 16),
  loose('trash', 14.6, 6.8),
  loose('trash', 23, 14.6),
  loose('cone', 20.4, 15.6),
  loose('cone', 28.4, 25.6),
  loose('mailbox', 10.6, 7.6),
  loose('mailbox', 32.4, 21.6),
  loose('table', 24.4, 24),
  loose('toaster', 20.8, 26.6),
  loose('barrel', 21, 24),
  loose('barrel', 32, 5),
  loose('barrel', 13.2, 1.8, ROAD),
  loose('barrel', 31.4, 25, 0.9),
  loose('pot', 25, 5),
  loose('pot', 28.6, 5),
  loose('trash', 2, 5.8, ROAD),
  loose('table', 31, 1.6, ROAD),
  loose('pot', 24.6, 1.6, ROAD),
  loose('trash', 23.6, 26.6, 2.45),
];
export const FOREST_GIGS: Gigs = {
  flytrap: { reach: 1.25 },
  // From its corner, all the way round, out of the front door, and over.
  boulder: { name: 'idol', pace: 8.6, way: [[31.3, 2.3, 0], [22.2, 2.3, 0], [22.2, 9.5, 0], [26.75, 9.5, 0], [26.75, 16.2, 0], [26.75, 18.4, -4]] },
  passages: [
    { at: [2.8, 25.3, 0], r: 0.6, to: [4.2, 1.6, CROWN], v: [0, 0, 7], look: 'hollow' },
    { at: [31.5, 26.45, 0], r: 0.55, to: [31.6, 6.4, ROAD], v: [-2, -2, 7], look: 'hollow' },
  ],
  rides: [
    { a: [6.6, 8.5, 0.8], b: [6.6, 14.6, 0.8], secs: 1.35, sag: 0.35, look: 'vine' },
    { a: [13.6, 15.9, 0.8], b: [13.6, 21.6, 0.8], secs: 1.3, sag: 0.35, look: 'vine' },
    { a: [33.1, 7.2, 3.2], b: [30.4, 21.8, 1], secs: 2.3, sag: 0.5, look: 'vine' },
    { a: [6.4, 2.5, CROWN + 0.4], b: [8.2, 22.4, 1.2], secs: 2.9, sag: 0.9, look: 'vine', once: true },
  ],
};
export const FOREST_HOLES: readonly Spot[] = [[6, 23.2], [18.9, 10.8], [30.9, 15.4], [28.2, 21.8]];
export const FOREST_SPAWNS: readonly Spot[] = [
  [6, 5.8, ROAD], [10.4, 7.8], [1.6, 7.6], [16.4, 14.6], [19.2, 9.4], [13.8, 7.6], [22.2, 7.4], [31.2, 7.2], [25.6, 2.4, ROAD], [24.2, 14.8], [29.4, 14.6], [3.4, 15.2], [7.4, 23], [11.6, 22.2], [19, 24.6], [22.8, 25.4], [28.4, 27.2], [30.2, 22.4], [14.8, 4.4, ROAD], [2.4, 1.6, CROWN],
];
export const FOREST_FOOD: readonly Spot[] = [[3.6, 11.5, 0.14], [16.2, 4.4, ROAD], [31.8, 4.6], [24.6, 24.8], [22.6, 26, 2.45], [4.4, 21.6], [11.4, 26.4], [33.4, 22.6], [6, 1.4, CROWN], [19.4, 16]];
