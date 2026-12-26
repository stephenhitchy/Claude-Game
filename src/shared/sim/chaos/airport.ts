import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, plate, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * Gate 13: an airport with one gate, one airplane and no departures. Inside,
 * the floor goes one way or the other and the luggage goes round. Outside,
 * the airplane has its engine on, its door is a lever, and its emergency
 * slide ends where the engine starts.
 *
 *        0        9    14        23 24         38
 *     0  CHECK-IN | security | baggage | LOUNGE 2.4
 *        belts    | (scan)   | goes    | duty free
 *     6  <<<<<<<<<<<<<<<<<<<<| round ^ |
 *        >>>>>>>>>>>>>>>>>>>>>>>>> escalator
 *    10  ===door======open======door===+--+------+
 *        wing            bridge ======|PIER| TOWER, 6
 *    15  [ AIR HOOT  cabin 1.6      >)| 2.4| tugs
 *    18  ----exit----------|slide|    |    |
 *    20  <<< blast [ENGINE] <<< pull  |    |
 *    22  +                            +----+-------
 *    25  = = = = runway, with a small plane on it =
 *    30  ------------------------------+
 */
const UP = 2.4;
export const CABIN = 1.6;
export const TOWER = 5.6;
export const PLANE = { x0: 5, y0: 15, x1: 19, y1: 18.4 } as const;
export const ENGINE = { x0: 10, y0: 20.4, x1: 12.8, y1: 22.3 } as const;
export const RADAR = { x: 34.4, y: 14 } as const;
const GLASS: Partial<Placed> = { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } };
const TERMINAL = { look: 'panel', paint: '#6f86b8', thick: 0.26, h: 2.1 } as const;
const SKIN = { look: 'plane', paint: '#eef2ff', thick: 0.24, h: 0.95, z: CABIN } as const;
const glazed = (from: number, to: number): Gap => [from, to, GLASS];
const belt = (x0: number, y0: number, x1: number, y1: number, x: number, y: number, h = 0.22) => slab('deck', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, h, { look: 'belt', belt: { x, y } });
const seat = (x: number) => slab('deck', x, 15.85, CABIN, 0.7, 1.1, 0.5, { look: 'seat', paint: '#4f63d8' });
/** Everybody out, whichever end they are at. */
const aisle = (x0: number, x1: number, x: number, y: number) => slab('gate', (x0 + x1) / 2, (PLANE.y0 + PLANE.y1) / 2, 0.5, x1 - x0, PLANE.y1 - PLANE.y0, CABIN - 0.5, { look: 'plane', paint: '#eef2ff', gives: { on: 'pull', name: 'exit', after: 0.6, lasts: 3.4 }, opens: { gust: { up: 2.2, x, y, every: 0, lasts: 0 } } });
/** Duty free. It is a great deal of something nobody drinks. */
const shelf = (x: number) => slab('gate', x, 3.2, UP, 0.6, 3, 1.7, { look: 'shelf', gives: { on: 'hit', hp: 26, lasts: 12, topples: [1.6, 0] } });

export const AIRPORT: readonly Placed[] = [
  pit(30, 22, 38, 30),
  pit(0, 19, 3, 24.4),
  pit(0, 28.4, 7, 30),
  pit(36.4, 18, 38, 22),

  /* ---------- the hall ---------- */
  ...across(9.8, 0.2, 23.9, [glazed(1, 3), [4, 5.6, 'door'], glazed(6.8, 9), [10.6, 12.8], glazed(14, 16.2), glazed(16.2, 18.4), [19.6, 21.2, 'door']], TERMINAL),
  // Check-in: desks, and what goes on behind them.
  block(2.2, 2, 8.6, 2.8, 1, 'stove', '#e8b84a'),
  belt(0.4, 0.4, 9.3, 1.7, 3.2, 0),
  // Two of them, side by side, and neither goes where you were going.
  belt(0.4, 5.6, 14.6, 6.8, -3.6, 0, 0.12),
  belt(0.4, 7.2, 20.2, 8.4, 3.6, 0, 0.12),
  // Security. It is a random check. It is always the same random.
  ...along(10.2, 0.3, 5.4, [[1.4, 3.2]], { ...TERMINAL, h: 1.4 }),
  ...along(13.4, 0.3, 5.4, [[1.4, 3.2]], { ...TERMINAL, h: 1.4 }),
  plate(11.1, 2.3, 'random', 0, 1.2),
  slab('gate', 12.5, 2.3, 0, 1.3, 1.5, 0.04, { look: 'trapdoor', gives: { on: 'pull', name: 'random', after: 0.35, lasts: 3 } }),
  // Everybody's bags. They go round, and so does anybody who sits on them.
  belt(14.6, 0.8, 20.4, 2, 2.6, 0),
  belt(20.4, 0.8, 21.4, 4, 0, 2.6),
  belt(15.6, 4, 21.4, 5.2, -2.6, 0),
  belt(14.6, 2, 15.6, 5.2, 0, -2.6),
  block(15.6, 2, 20.4, 4, 0.9, 'stone', '#5a6fb0'),
  // Up. It is always up.
  { ...ramp(20.2, 7.2, 24, 8.6, 0, UP, 'x', 'stairs'), belt: { x: 2.6, y: 0 } },

  /* ---------- the lounge, and the pier ---------- */
  block(24, 0.2, 37.8, 9.7, UP, 'office', '#7a6fc0'),
  block(24.6, 9.7, 30, 21.8, UP, 'office', '#7a6fc0'),
  ...along(37.6, 0.3, 9.7, [glazed(1.2, 3), glazed(3, 4.8), glazed(6, 8)], { ...TERMINAL, z: UP, h: 1.9 }),
  ...across(9.6, 30, 37.5, [glazed(30.6, 32.6), [33.4, 35], glazed(35.4, 37)], { ...TERMINAL, z: UP, h: 1.9 }),
  ...along(29.86, 9.75, 21.7, [glazed(10.4, 12.2), glazed(12.2, 14), [15, 16.4], glazed(17.4, 19.4)], { ...TERMINAL, z: UP, h: 1.9 }),
  shelf(31),
  shelf(32.6),
  shelf(34.2),
  slab('deck', 27.4, 3.4, UP, 3.6, 3.6, 0.14, { look: 'tile', paint: '#ffcf4a', round: true, turns: 1.1 }),
  ramp(30, 15, 33.6, 16.4, 0, UP, '-x', 'stairs'),
  // The bridge to the airplane, more or less.
  floor(18, 12.6, 24.6, 14.2, UP, 'bridge'),
  ramp(16.4, 12.6, 18, 14.2, CABIN, UP, 'x', 'bridge'),
  floor(14.6, 12.6, 16.4, 15.05, CABIN, 'bridge'),

  /* ---------- the airplane ---------- */
  aisle(PLANE.x0, 15.8, 8, 2),
  aisle(15.8, 16.2, 0, 10),
  aisle(16.2, PLANE.x1, -8, 2),
  ...across(PLANE.y0 + 0.12, PLANE.x0, PLANE.x1, [[14.7, 16.3]], SKIN),
  ...across(PLANE.y1 - 0.12, PLANE.x0, PLANE.x1, [[15.2, 16.8, { look: 'door', gives: { on: 'pull', name: 'exit', after: 0.6, lasts: 3.4 } }]], SKIN),
  ...along(PLANE.x0 + 0.12, PLANE.y0 + 0.24, PLANE.y1 - 0.24, [], SKIN),
  ...along(PLANE.x1 - 0.12, PLANE.y0 + 0.24, PLANE.y1 - 0.24, [], SKIN),
  seat(6.4), seat(7.8), seat(9.2), seat(10.6), seat(12), seat(13.4),
  at('lever', 18.3, 15.8, { z: CABIN, pulls: 'exit' }),
  // The slide. There is a reason they tell you not to.
  { ...ramp(15.2, 18.4, 16.8, 21.2, 0, CABIN, '-y', 'slide'), slip: 0.05 },
  floor(9.6, 18.4, 13.4, 25, CABIN, 'wing', { paint: '#c7cff2' }),
  floor(9.6, 10.6, 13.4, 15, CABIN, 'wing', { paint: '#c7cff2' }),
  slab('deck', 5.9, 16.7, CABIN, 1.5, 0.4, 2.6, { look: 'plane', paint: '#ff5d6e' }),
  // The engine: what goes in the front, and what comes out of the back.
  block(ENGINE.x0, ENGINE.y0, ENGINE.x1, ENGINE.y1, 1.3, 'engine', '#5a6fb0'),
  slab('deck', 15.4, 21.35, 0, 4.6, 2.5, 0.03, { look: 'apron', paint: '#ffcb45', gust: { up: 2, x: -7.5, y: 0, every: 10, lasts: 3.6, from: 1 } }),
  slab('deck', 6.4, 21.35, 0, 6.8, 2.5, 0.03, { look: 'apron', paint: '#ff8a3c', gust: { up: 2, x: -13, y: 0, every: 10, lasts: 3.6, from: 1 } }),
  slab('ramp', 22.6, 19.6, 0, 1.5, 4.2, UP, { slope: { x: 0, y: -UP / 4.2 }, look: 'stairs' }),
  floor(21.85, 16.3, 24.6, 17.5, UP, 'bridge'),

  /* ---------- the tower, and the ground crew ---------- */
  slab('deck', RADAR.x, RADAR.y, 0, 3.4, 3.4, TOWER, { look: 'tower', paint: '#dfe6ff', round: true }),
  slab('lift', 32, 18.2, 0, 1.9, 1.9, 0.25, { path: { z: TOWER - 0.25, go: 3.8, wait: 1.6 }, look: 'grate' }),
  floor(32.1, 15.2, 33.4, 17.4, TOWER, 'boards'),
  // Or up the outside, if you do not trust it.
  floor(33.4, 9.7, 35, 11, UP, 'grate'),
  floor(35, 9.7, 36.6, 11.2, 3.3, 'grate'),
  floor(36.1, 11.2, 37.7, 12.8, 4.2, 'grate'),
  floor(36, 12.8, 37.6, 14.4, 5, 'grate'),
  slab('lift', 0, 0, 0.1, 1.4, 1.4, 0.85, { look: 'cart', paint: '#6fd08a', path: { go: 1, wait: 0, loop: [[31.2, 11], [36.6, 11], [36.6, 17], [31.2, 17]], pace: 4.4 } }),
  slab('lift', 0, 0, 0.1, 1.4, 1.4, 0.85, { look: 'cart', paint: '#ff8a3c', path: { go: 1, wait: 0, from: 2.6, loop: [[31.2, 11], [36.6, 11], [36.6, 17], [31.2, 17]], pace: 4.4 } }),
  // It has clearance. It has had clearance for some time.
  slab('lift', 0, 0, 0.1, 2.3, 2.3, 0.9, { look: 'cart', paint: '#e8453c', path: { go: 1, wait: 0, loop: [[2, 26.9], [27.6, 26.9]], pace: 6.2 } }),
  block(23, 23, 25.6, 24.8, 1.1, 'container', '#d9a441'),
  block(25.6, 22.4, 29.2, 24.8, 2.2, 'container', '#3f9f8c'),
  slab('deck', 20.2, 23.8, 0, 1.9, 1.9, 0.05, { look: 'blowhole', gust: { up: 5, every: 8, lasts: 1.6 } }),

  at('bell', 23.2, 3),
  at('lamp', 1, 4),
  at('lamp', 9.4, 4.6),
  at('lamp', 14.2, 9),
  at('lamp', 22.6, 5.8),
  at('lamp', 0.9, 9.2),
  at('lamp', 24.8, 0.9, { z: UP }),
  at('lamp', 29.4, 6.6, { z: UP }),
  at('lamp', 36.8, 5.4, { z: UP }),
  at('lamp', 25.2, 11, { z: UP }),
  at('lamp', 25.2, 20.6, { z: UP }),
  at('lamp', 2.4, 13),
  at('lamp', 7, 12.4),
  at('lamp', 19.4, 19.6),
  at('lamp', 3.6, 25),
  at('lamp', 12, 28.8),
  at('lamp', 21, 28.8),
  at('lamp', 28.8, 26),
  at('lamp', 30.6, 21.4),
  at('lamp', 37.4, 12.6),
  at('vending', 22.9, 0.7),
  at('vending', 25.1, 13.6, { z: UP }),
  at('bench', 2.2, 4.6),
  at('bench', 6, 4.6),
  at('bench', 26.8, 17, { z: UP }),
  at('bench', 26.8, 19, { z: UP }),
  at('bench', 26.8, 11.6, { z: UP }),
  at('planter', 1.6, 14.6),
  at('planter', 35.6, 8.8, { z: UP }),
  at('hydrant', 20.4, 11),
  at('dumpster', 17, 24.2),
  at('truck', 5.6, 24.4),

  loose('crate', 16, 1.4, 0.22),
  loose('crate', 19.4, 4.6, 0.22),
  loose('mailbox', 18, 4.6, 0.22),
  loose('trash', 4, 1, 0.22),
  loose('toaster', 4.4, 2.4, 1),
  loose('pot', 7.4, 2.4, 1),
  loose('trash', 11.8, 4.4),
  loose('cone', 10.9, 0.9),
  loose('table', 16, 8.9),
  loose('trash', 13.4, 11),
  loose('table', 25.6, 7.6, UP),
  loose('table', 28.8, 1.2, UP),
  loose('piano', 36.4, 1.4, UP),
  loose('trash', 28.8, 14, UP),
  loose('mailbox', 25.4, 21, UP),
  loose('pot', 14.4, 17.6, CABIN),
  loose('trash', 7.2, 17.6, CABIN),
  loose('barrel', 11.4, 24, CABIN),
  loose('barrel', 4.4, 16.8),
  loose('barrel', 28, 23.6, 2.2),
  loose('barrel', 33.4, 20.8),
  loose('cone', 8.8, 23.6),
  loose('cone', 14, 23.8),
  loose('cone', 18.6, 20),
  loose('cone', 19.8, 25.6),
  loose('cone', 4.4, 28),
  loose('cone', 31, 12.4),
  loose('cone', 33.6, 14.8, TOWER),
];
export const AIRPORT_GIGS: Gigs = {
  carts: AIRPORT.flatMap((p, i) => (p.look === 'cart' ? [i] : [])),
  // An old one, on two wires. Ring for service.
  chandelier: { x: 17.6, y: 6.2, z: 4.2, r: 1.7 },
  spinners: [{ x: RADAR.x, y: RADAR.y, z: TOWER + 0.4, r: 1.7, arms: 2, pace: 1.3, boost: 3, every: 10, lasts: 4, from: 5, look: 'radar' }],
  passages: [
    { at: [13.15, 21.35, 0], r: 0.62, to: [9.4, 21.35, 0.4], v: [-17, 0, 7], look: 'engine' },
    { at: [12.5, 2.3, 0], r: 0.75, to: [21.4, 25.6, 0.2], v: [0, 4, 11], look: 'hatch', behind: 'random' },
    // Fragile.
    { at: [9.75, 1.05, 0], r: 0.6, to: [17, 2.9, 0.9], v: [3, 2.4, 8], look: 'chute' },
  ],
  rides: [
    { a: [33.4, 15.9, TOWER + 0.5], b: [12, 23.9, 2.3], secs: 2.9, sag: 0.8, look: 'wire', once: true },
    { a: [33, 15.6, TOWER + 0.5], b: [34.2, 8.6, 3.2], secs: 1.5, sag: 0.2, look: 'wire', once: true },
  ],
};
export const AIRPORT_HOLES: readonly Spot[] = [[8.4, 9], [22.8, 10.8], [3.6, 11.2], [26.4, 28.4]];
export const AIRPORT_SPAWNS: readonly Spot[] = [
  [1.4, 2.6], [7.2, 3.6], [12.2, 7], [22.6, 1.8], [18, 3, 0.9], [18.6, 8.9], [26, 8.6, UP], [36.4, 7, UP], [29.4, 8.6, UP], [28.6, 20.6, UP], [27, 14.6, UP], [1.6, 16.6], [8.4, 11.4], [14.6, 11.4], [12.4, 17.4, CABIN], [17.8, 17.2, CABIN], [11.4, 19.6, CABIN],
  [19.8, 16], [37, 10.4], [31, 20], [15.4, 28.8], [24.4, 25.6], [6.4, 27.6], [35.4, 14.8, TOWER],
];
export const AIRPORT_FOOD: readonly Spot[] = [
  [5.6, 3.6], [18, 3.4, 0.9], [27.4, 3.4, UP + 0.14], [35.8, 3.4, UP], [27.6, 21, UP], [8.6, 17.2, CABIN], [11.6, 12, CABIN], [33.7, 13, TOWER], [27.6, 22.9, 2.2], [35.4, 19.4],
];
