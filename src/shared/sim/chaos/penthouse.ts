import type { Gigs } from './gigs.ts';
import { block, floor, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * The Penthouse: the roof of the Hootel, forty floors up, with the pool still
 * open. Nothing here is on the corner, so it has no road, no taxi and nobody
 * on the door. It has a long way down.
 *
 *        0        5         10        15        20       26
 *     0  suites along here                 stairs   THE BAR
 *     5  fan   +--------- pool deck, 0.9 -------+  awning
 *              |  board  ~~~~~~~~~~~~~~  tower  |  fan
 *        fan   |         ~~~~ pool ~~~~  board  |
 *    13  LIFT  +--------- sunbeds, parasols ----+  HELIPAD
 *    20  HOUSE                stairs
 *
 * What only this place does: water you can stand in, boards, floats, awnings
 * and parasols that throw you, and fans that hold you up.
 */
const DECK = 0.9;
const BAR = 2.5;
export const POOL = { x0: 8, y0: 7.6, x1: 17, y1: 13, top: 0.68 } as const;
const fan = (x: number, y: number, up: number) => slab('deck', x, y, 0, 1.5, 1.5, 0.12, { look: 'fan', gust: { up, every: 0, lasts: 0 } });
/** Bright, bouncy, and one good jump above the deck. */
const parasol = (x: number, y: number, paint: string): Placed[] => [
  slab('deck', x, y, DECK, 0.24, 0.24, 1.2, { look: 'pillar' }),
  slab('deck', x, y, 2.1, 2, 2, 0.16, { look: 'awning', paint, spring: 8.5 }),
];
const float = (x: number, y: number, paint: string, path: NonNullable<Placed['path']>) => slab('lift', x, y, 0.5, 1.5, 1.5, 0.36, { look: 'float', paint, spring: 9, path });

export const PENTHOUSE: readonly Placed[] = [
  // The deck, in four pieces, round a hole with water in it.
  floorTo(4.6, 4.6, 20.4, 7.6),
  floorTo(4.6, 13, 20.4, 16),
  floorTo(4.6, 7.6, 8, 13),
  floorTo(17, 7.6, 20.4, 13),
  slab('deck', (POOL.x0 + POOL.x1) / 2, (POOL.y0 + POOL.y1) / 2, 0, POOL.x1 - POOL.x0, POOL.y1 - POOL.y0, 0.04, { look: 'water', slow: 0.62, fill: POOL.top - 0.04 }),
  ramp(3, 8.8, 4.6, 11.6, 0, DECK, 'x', 'stairs'),
  ramp(20.4, 5.6, 22, 8, 0, DECK, '-x', 'stairs'),
  ramp(8.8, 3, 11.6, 4.6, 0, DECK, 'y', 'stairs'),
  ramp(11, 16, 14, 17.6, 0, DECK, '-y', 'stairs'),
  // Out of the water, for anybody who has had enough.
  ramp(8, 11.8, 9.8, 13, 0, DECK, '-x', 'stairs'),
  // The low board, and the one you have to be dared to use.
  slab('deck', 8.2, 10.1, 1.3, 3.2, 1, 0.16, { look: 'board', spring: 9.5 }),
  block(6.7, 9.6, 7.2, 10.6, 1.3, 'pillar', '#c7d0f2', DECK),
  block(18.2, 7.8, 20.2, 9.4, 1.75, 'stone', '#6f8fd8', DECK),
  block(18.2, 9.4, 20.2, 11.4, 2.6, 'stone', '#5f7fca', DECK),
  slab('deck', 16.9, 10.4, 2.6, 3, 1, 0.16, { look: 'board', paint: '#ff5fa8', spring: 13 }),
  // Things that were blown up earlier.
  float(9.4, 8.7, '#ff7fb4', { x: 5.6, go: 7, wait: 0.5 }),
  float(15.4, 11.6, '#ffd45c', { x: -4, go: 5.4, wait: 0.8 }),
  ...parasol(6.2, 6, '#ff8a6b'),
  ...parasol(12.8, 5.9, '#5fd0ff'),
  ...parasol(6.4, 14.7, '#ffd45c'),
  ...parasol(18.8, 14.6, '#ff7fb4'),

  // The bar. The way up is the stairs, or the awning.
  block(20.4, 0.2, 25.8, 3.2, BAR, 'office', '#b4566f'),
  slab('deck', 23.1, 3.9, 1.12, 5.4, 1.4, 0.16, { look: 'awning', paint: '#ff5d98', spring: 11 }),
  ramp(16.6, 0.4, 20.4, 1.8, 0, BAR, 'x', 'stairs'),
  at('vending', 24.9, 0.7, { z: BAR }),
  loose('table', 21.6, 1.2, BAR),
  loose('table', 23.2, 2.2, BAR),
  // Where the lift comes up, and where somebody has left a helicopter.
  block(0.2, 13.6, 3.6, 19.9, BAR, 'office', '#4f63b8'),
  block(20.8, 12.2, 25.8, 18.4, 1.2, 'stone', '#5a6296'),
  block(22.5, 14.5, 24.9, 16.1, 2.5, 'office', '#e8453c', 1.2),
  floor(21, 15.15, 22.5, 15.45, 2.2, 'hull', { paint: '#e8453c' }),
  slab('deck', 23.7, 15.3, 2.66, 4.6, 0.34, 0.1, { look: 'board', paint: '#3a4276' }),
  slab('deck', 23.7, 15.3, 2.66, 0.34, 4.6, 0.1, { look: 'board', paint: '#3a4276' }),
  slab('deck', 23.7, 15.3, 2.5, 0.3, 0.3, 0.16, { look: 'pillar' }),
  // What a hotel does with all its hot air.
  fan(1.6, 5.4, 3.4),
  fan(2, 12.4, 3.6),
  fan(23.4, 9.2, 4.4),

  at('lamp', 5.2, 8.2, { z: DECK }),
  at('lamp', 10.4, 7.2, { z: DECK }),
  at('lamp', 14.8, 13.4, { z: DECK }),
  at('lamp', 19.8, 5.2, { z: DECK }),
  at('lamp', 16, 18.4),
  at('lamp', 4.2, 19.2),
  at('lamp', 25.2, 11.2),
  at('lamp', 7, 2.4),
  at('vending', 0.5, 9),
  at('vending', 15.6, 6.9, { z: DECK }),
  at('bench', 9, 14.8, { z: DECK }),
  at('bench', 11.8, 14.8, { z: DECK }),
  at('bench', 15.9, 14.9, { z: DECK }),
  at('planter', 14.8, 1),
  at('planter', 4.2, 1),
  at('planter', 18.6, 18.9),
  at('planter', 7.4, 18.9),
  at('tree', 0.55, 0.55),
  at('tree', 12, 1),
  at('tree', 24.9, 19.3),
  at('window', 2.7, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  at('window', 6.4, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  at('window', 9.6, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  loose('table', 8.2, 6.2, DECK),
  loose('table', 14.4, 15.2, DECK),
  loose('table', 5.6, 12.2, DECK),
  loose('table', 17.8, 3.4),
  // Somebody was making breakfast. By the pool. With an extension lead.
  loose('toaster', 9.4, 6.9, DECK),
  loose('trash', 13.6, 2.6),
  loose('trash', 9.4, 17.6),
  loose('trash', 22.4, 11.4),
  loose('cone', 21.4, 17.8, 1.2),
  loose('cone', 25.2, 12.8, 1.2),
  loose('mailbox', 19.4, 16.9),
];
function floorTo(x0: number, y0: number, x1: number, y1: number): Placed {
  return block(x0, y0, x1, y1, DECK, 'tile', '#7a6fae');
}

export const PENTHOUSE_GIGS: Gigs = { water: [POOL] };
export const PENTHOUSE_SPAWNS: readonly Spot[] = [
  [2.6, 2.6], [8.2, 1.4], [16, 3.2], [22.4, 1.4, BAR], [23.8, 6.4], [21.4, 10.4], [24.9, 17.4, 1.2], [21.6, 13, 1.2], [21.8, 19.2], [14.6, 18.7], [10, 18.7], [5.6, 17.8], [1.9, 16.2, BAR], [1.4, 10.6],
  [6.4, 12.4, DECK], [18.8, 6.6, DECK], [13.6, 14.4, DECK], [15.4, 5.4, DECK],
];
export const PENTHOUSE_FOOD: readonly Spot[] = [
  [6, 3], [24.4, 2.2, BAR], [1.8, 14.6, BAR], [12.4, 9.8, 0.04], [25, 14, 1.2], [18.4, 17.4], [19.4, 3.2],
];
