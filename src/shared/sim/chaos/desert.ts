import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, ramp, rotten } from './build.ts';
import type { Spot } from './maps.ts';
import { at, leg, loose, type Placed, slab } from './things.ts';

/**
 * High Noon: a town on one side of a canyon and a tomb on the other, with a
 * railway through both that has never stopped at either. It is always ten to
 * twelve. The wind comes down Main Street with whatever it has picked up.
 *
 *        0          11 12.5    20  23        34 38
 *     0  SALOON        | BANK  |~~~|  MESA 4.8 +
 *        balcony 2.4   | vault |~~~|   3.6 2.4 +--+
 *     8  ==doors==     +--door-+~~~|   1.2       |
 *    10  wind >>>> MAIN STREET >~~~|= planks     |
 *    13  +            arch 2.4 ====|  TOMB       |
 *        | water tower      ~~~~~~~|  up, up, up |
 *    20  +  cannon        ~~~~~~   |             |
 *    22  )= = = railway = trestle = = = = = = = =(
 *    25  BOOT HILL  ~~~~~~  MOTEL: three rooms   |
 *    30     +-----+  ~~~~  +------------------+--+
 */
const UP = 2.4;
export const MESA = 4.8;
export const TOMB = { x: 28.6, y: 15.6 } as const;
export const RAIL = 21.9;
export const CANYON = [[21, 0, 24, 7], [19.6, 7, 23.4, 13], [17, 13, 21.4, 18.6], [14.6, 18.6, 18.4, 24.6], [12, 24.6, 15.8, 30]] as const;
const ROCK = '#c98a5a', SAND = '#d8b078';
const rock = (x0: number, y0: number, x1: number, y1: number, top: number, from = 0) => block(x0, y0, x1, y1, top, 'butte', ROCK, from);
const step = (x0: number, y0: number, x1: number, y1: number, top: number, from: number) => block(x0, y0, x1, y1, top, 'sandstone', SAND, from);
const BOARD = { look: 'shack', paint: '#8a5a3a', thick: 0.26, h: 2.1 } as const;
const ADOBE = { look: 'wall', paint: '#e08a6a', thick: 0.24, h: 1.9 } as const;
const GLASS: Partial<Placed> = { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } };
const pane = (from: number, to: number): Gap => [from, to, GLASS];
const plank = (x: number) => rotten(x, 9.6, x + 1.05, 11, { after: 0.45, lasts: 7 });
/** It looks like the rest of the ground until you have been on it for a second. */
const sinks = (x: number, y: number, name: string) => slab('gate', x, y, 0, 2, 2, 0.04, { look: 'quicksand', slow: 0.4, gives: { on: 'stood', name, after: 1.3, lasts: 2.6 } });
const grave = (x: number, y: number, tall = 0.9) => slab('deck', x, y, 0, 0.8, 0.28, tall, { look: 'grave', paint: '#a8a0b4' });
const car = (n: number, paint: string) => slab('lift', 0, 0, 0.1, 2.5, 1.5, 1.15, { look: 'cart', paint, path: { go: 1, wait: 0, from: 9 - n * 0.44, loop: [[-0.6, RAIL], [38.4, RAIL]], pace: 6.4 } });

export const DESERT: readonly Placed[] = [
  ...CANYON.map(([a, b, c, d]) => pit(a, b, c, d)),
  pit(34, 0, 38, 4),
  pit(36.4, 4, 38, 9),
  pit(35, 26.4, 38, 30),
  pit(0, 27.4, 3, 30),
  pit(0, 12.8, 1.6, 17.4),

  /* ---------- the saloon ---------- */
  ...along(11, 0.3, 8.4, [[3.2, 4.8, 'door'], pane(6, 7.6)], BOARD),
  ...across(8.3, 0.2, 10.87, [pane(1, 2.8), [4.4, 6.4, 'door'], pane(8, 9.8)], BOARD),
  floor(0.2, 0.2, 11.13, 2.3, UP, 'boards'),
  ramp(0.3, 2.3, 1.7, 6, 0, UP, '-y', 'stairs'),
  block(4.4, 3.2, 9.4, 4, 1, 'crate', '#7a4630'),
  // It has thrown everybody in town. It has thrown the mayor.
  slab('gate', 8.2, 6.4, 0, 2, 2, 0.75, { look: 'bull', paint: '#a85a3a', round: true, turns: 0.8, gives: { on: 'pull', name: 'bull', after: 0.3, lasts: 5 }, opens: { turns: 5 } }),
  at('lever', 10.2, 5.4, { pulls: 'bull' }),
  at('lever', 3.4, 2.75, { pulls: 'tune' }),
  at('bell', 6.2, 0.8, { z: UP }),

  /* ---------- the bank ---------- */
  ...along(12.6, 0.3, 6.6, [[2.4, 3.9]], ADOBE),
  ...along(20.4, 0.3, 6.6, [pane(1, 2.6)], ADOBE),
  ...across(6.5, 12.48, 20.52, [pane(13.2, 14.8), [15.6, 17.2, 'door'], pane(18, 19.6)], ADOBE),
  // The vault. The key is on the other side of the street, and it says ACME.
  ...along(17, 0.3, 3.4, [], { ...ADOBE, paint: '#8f8ca4', thick: 0.4 }),
  ...across(3.2, 17.2, 20.28, [[18, 19.6, { look: 'crack', paint: '#8f8ca4', gives: { on: 'hit', hp: 60, lasts: 26 } }]], { ...ADOBE, paint: '#8f8ca4', thick: 0.4 }),
  at('lever', 11.8, 12.4, { pulls: 'blast' }),
  block(13.4, 4.4, 15, 5, 1, 'crate', '#8a5638'),
  floor(12.48, 0.2, 16.8, 2, UP, 'boards'),
  floor(11.13, 0.4, 12.48, 1.6, UP, 'boards'),

  /* ---------- main street ---------- */
  slab('deck', 9.9, 10.9, 0, 19.2, 3.4, 0.03, { look: 'dust', paint: '#e0b888', gust: { up: 2, x: 7.5, y: 0, every: 13, lasts: 2.6, from: 3 } }),
  plank(19.5), plank(20.55), plank(21.6), plank(22.65),
  slab('deck', 4.6, 14.9, 0, 1.7, 1.7, 0.9, { look: 'well', round: true, paint: '#a8a0b4' }),

  /* ---------- the water tower ---------- */
  slab('scaffold', 9.4, 16.6, UP - 0.25, 3.4, 3.4, 0.25, { stands: 'tank', look: 'boards' }),
  leg(8, 15.2, 'tank'), leg(10.8, 15.2, 'tank'), leg(8, 18, 'tank'), leg(10.8, 18, 'tank'),
  slab('ramp', 5.7, 17, 0, 4, 1.4, 0, { slope: { x: UP / 4, y: 0 }, look: 'boards' }),
  // It has always been here. Nobody has ever seen it from underneath.
  floor(13, 14.4, 17.4, 15.9, UP, 'butte', { paint: ROCK }),
  floor(17.4, 14.4, 21.6, 15.9, UP, 'butte', { paint: ROCK }),
  rock(13, 14.2, 14.4, 16.1, UP - 0.25),
  ramp(11.1, 14.8, 13, 16, UP, UP + 0.02, 'x'),

  /* ---------- the railway ---------- */
  floor(14.4, RAIL - 1, 18.6, RAIL + 1, 0.1, 'trestle', { paint: '#7a4a34' }),
  block(0, RAIL - 1.5, 2.2, RAIL - 1.1, 2.2, 'butte', ROCK), block(0, RAIL + 1.1, 2.2, RAIL + 1.5, 2.2, 'butte', ROCK), floor(0, RAIL - 1.5, 2.2, RAIL + 1.5, 2.5, 'butte', { paint: ROCK }),
  block(35.6, RAIL - 1.5, 38, RAIL - 1.1, 2.2, 'butte', ROCK), block(35.6, RAIL + 1.1, 38, RAIL + 1.5, 2.2, 'butte', ROCK), floor(35.6, RAIL - 1.5, 38, RAIL + 1.5, 2.5, 'butte', { paint: ROCK }),
  car(0, '#e8453c'), car(1, '#c98a4a'), car(2, '#7a6fc0'),

  /* ---------- boot hill ---------- */
  slab('deck', 6.6, 26.4, 0, 6, 4, 0.5, { look: 'butte', paint: '#a8805a' }),
  { ...grave(5, 25.4), z: 0.5 }, { ...grave(7, 25.2, 1.1), z: 0.5 }, { ...grave(8.7, 25.6), z: 0.5 }, { ...grave(5.6, 27.6, 1), z: 0.5 },
  sinks(1.9, 25.8, 'bog'),

  /* ---------- the mesa ---------- */
  rock(24, 0.2, 34, 4, 2.4),
  rock(26, 0.2, 33.8, 3.4, 3.6, 2.4),
  rock(28.2, 0.2, 32.8, 2.8, MESA, 3.6),
  rock(24, 4, 36.2, 6.4, 1.2),
  rock(30.6, 6.4, 36.2, 8.4, 1.2),
  { ...ramp(24.3, 6.4, 26, 9.4, 0, 1.2, '-y', 'stairs'), paint: '#d89a68' },

  /* ---------- the tomb ---------- */
  step(23.6, 11.4, 33.6, 19.8, 1, 0),
  step(25, 12.6, 32.2, 18.6, 2, 1),
  step(26.4, 13.8, 30.8, 17.4, 3, 2),
  slab('deck', TOMB.x, TOMB.y, 3, 1.2, 1.2, 1, { look: 'idol', paint: '#ffcf4a' }),
  { ...ramp(27.8, 19.8, 29.4, 20.6, 0, 1, '-y', 'stairs'), paint: '#e0bc84' },
  sinks(34.9, 12.6, 'sand'),

  /* ---------- the motel ---------- */
  ...across(24.2, 19.4, 34.4, [[20.2, 21.7, 'door'], pane(22.4, 23.8), [25.2, 26.7, 'door'], pane(27.4, 28.8), [30.2, 31.7, 'door'], pane(32.4, 33.8)], ADOBE),
  ...along(19.52, 24.32, 29.6, [[27, 28.6]], ADOBE),
  ...along(24.4, 24.32, 29.6, [[27.4, 28.8]], ADOBE),
  ...along(29.4, 24.32, 29.6, [[26, 27.4, { look: 'crack', paint: '#e08a6a', gives: { on: 'hit', hp: 24, lasts: 20 } }]], ADOBE),
  ...along(34.28, 24.32, 29.6, [pane(26.6, 28.2)], ADOBE),
  ...across(29.7, 19.4, 34.4, [pane(21, 23), pane(26, 28), pane(31, 33)], ADOBE),
  slab('deck', 22.2, 28.2, 0, 2.2, 2, 0.5, { look: 'bed', paint: '#ff7a6a', spring: 10 }),
  slab('deck', 27.2, 28.2, 0, 2.2, 2, 0.5, { look: 'bed', paint: '#5fc6b8', spring: 10 }),
  slab('deck', 32.4, 28.2, 0, 2.2, 2, 0.5, { look: 'bed', paint: '#ffd45c', spring: 13 }),
  slab('deck', 36.4, 24.6, 0, 1.8, 1.8, 0.05, { look: 'blowhole', gust: { up: 5.4, every: 9, lasts: 1.6 } }),

  // Do not feed them. They will arrange it.
  at('flytrap', 4, 18.9),
  at('flytrap', 13.4, 18.4),
  at('flytrap', 10.8, 24),
  at('flytrap', 25.6, 10.4),
  at('flytrap', 34.8, 15.8),
  at('flytrap', 33.6, 10),
  at('tree', 1, 11.4),
  at('tree', 12.4, 17),
  at('tree', 6.6, 13.4),
  at('tree', 16.2, 17.4),
  at('tree', 24.4, 9.8),
  at('tree', 35, 18.8),
  at('tree', 21.4, 19.6),
  at('tree', 29.6, 5.2, { z: 1.2 }),
  at('tree', 11, 28.6),
  at('lamp', 11.9, 7.4),
  at('lamp', 2.8, 9.3),
  at('lamp', 9, 9.3),
  at('lamp', 16.4, 8.4),
  at('lamp', 3.6, 3),
  at('lamp', 10, 7.4),
  at('lamp', 13.4, 2.6),
  at('lamp', 19.4, 5.6),
  at('lamp', 8.8, 0.8, { z: UP }),
  at('lamp', 24, 7.6),
  at('lamp', 24.4, 12.2, { z: 1 }),
  at('lamp', 32.8, 19, { z: 1 }),
  at('lamp', 22, 23.6),
  at('lamp', 27, 23.6),
  at('lamp', 32, 23.6),
  at('lamp', 20.2, 29),
  at('lamp', 25.1, 25),
  at('lamp', 33.6, 25),
  at('lamp', 8, 24.4),
  at('lamp', 3, 19.8),
  at('vending', 28.9, 23.6),
  at('vending', 12.1, 8.6),
  at('bench', 5.4, 9.3),
  at('bench', 13.8, 8.2),
  at('dumpster', 18.6, 25.6),
  at('car', 16.4, 12, { z: 0.03 }),

  loose('piano', 2.7, 5),
  loose('table', 3.6, 6.6),
  loose('table', 5.8, 5.6),
  loose('table', 8, 1.2, UP),
  loose('barrel', 9.8, 2.8),
  loose('barrel', 6.8, 7.4),
  loose('barrel', 14.4, 9),
  loose('barrel', 9.4, 16.6, UP),
  loose('barrel', 31, 1.4, MESA),
  loose('pot', 5, 3.6, 1),
  loose('toaster', 7.6, 3.6, 1),
  loose('trash', 17.6, 5),
  loose('trash', 15.4, 1, UP),
  loose('crate', 18.6, 1.4),
  loose('mailbox', 17.4, 12.2),
  loose('trash', 2.6, 13.6),
  loose('cone', 13.6, 20.4),
  loose('cone', 19, 20.6),
  loose('pot', 31.6, 13.2, 2),
  loose('pot', 25.6, 18, 2),
  loose('trash', 35, 7, 1.2),
  loose('table', 21.2, 26),
  loose('toaster', 26, 25.4),
  loose('table', 32, 25.6),
  loose('mailbox', 34.8, 23.4),
];
export const DESERT_GIGS: Gigs = {
  carts: DESERT.flatMap((p, i) => (p.look === 'cart' ? [i] : [])),
  flytrap: { reach: 1.25 },
  // Same time as the wind. They have an understanding.
  boulder: { name: 'tumble', what: 'tumbleweed', pace: 9.4, way: [[0.8, 10.9, 0], [19, 10.9, 0], [21.4, 10.9, -4]] },
  clock: [{ name: 'tumble', every: 13, from: 3.9 }],
  charges: [{ name: 'blast', x: 18.8, y: 3.6, z: 0.4, r: 2.6, power: 70 }],
  recital: { name: 'tune', x: 5.6, y: 5, z: 0, r: 5 },
  chandelier: { x: 5.6, y: 6.2, z: 4.6, r: 1.7 },
  passages: [
    { at: [1.9, 25.8, 0], r: 0.95, to: [TOMB.x + 1.4, TOMB.y + 1, 3], v: [4, 4, 10], look: 'hatch', behind: 'bog' },
    { at: [34.9, 12.6, 0], r: 0.95, to: [6.6, 26.4, 0.5], v: [2, 3, 9], look: 'hatch', behind: 'sand' },
    // The army left it. It is loaded. It has always been loaded.
    { at: [3.4, 12.8, 0], r: 0.5, to: [4.6, 12, 1.4], v: [19, -4.6, 13], look: 'cannon' },
    // In the front, out of the top.
    { at: [32.7, 20.15, 0], r: 0.45, to: [TOMB.x, TOMB.y + 1.1, 3], v: [0, 3, 8], look: 'tomb' },
  ],
  rides: [
    { a: [28.8, 2.2, MESA + 0.5], b: [17.4, 7.6, 1.2], secs: 2.3, sag: 0.4, look: 'wire', once: true },
    { a: [10.4, 17.8, UP + 0.5], b: [24.4, 19, 1.8], secs: 2.3, sag: 0.5, look: 'wire', once: true },
  ],
};
export const DESERT_HOLES: readonly Spot[] = [[14.4, 13.3], [27.6, 8.4], [16.6, 27.3], [19.4, 23.2]];
export const DESERT_SPAWNS: readonly Spot[] = [
  [2.6, 1.2, UP], [2.6, 7.2], [7.4, 5], [14.4, 1, UP], [14.6, 5.6], [18.6, 5], [17.6, 9], [7, 11, 0.03], [2, 19.2], [15.6, 13.4], [15.4, 15.2, UP], [5.4, 23.5], [8, 29.2], [25, 3, 2.4], [33, 5.2, 1.2], [29.6, 9.6], [24.4, 15, 1], [32.8, 13.6, 1], [28.2, 17.9, 2],
  [35.2, 10.6], [21, 25.2], [26, 26.4], [31, 26], [30.4, 1.4, MESA],
];
export const DESERT_FOOD: readonly Spot[] = [
  [4.6, 1.4, UP], [18.8, 1.2], [9.2, 17.4, UP], [27.2, 1.2, 3.6], [35.2, 5.2, 1.2], [25.7, 15.4, 2], [7.6, 26.6, 0.5], [20.4, 25.2], [30.6, 29], [13, 11.4, 0.03],
];
