import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * The Penthouse: the top of the Hootel, forty floors up. It is two towers, a
 * helipad and a hot tub, none of which quite touch. The pool goes all the way
 * to the edge of the first tower, and so does anybody in it when somebody
 * finds the wave machine. The second tower is where the owner lives.
 *
 *        0      5         10        15    19.5    24         30       36
 *     0  hotel along here  ======= 5.0 ==|    bridge   ( HELIPAD )
 *     5  fan  +------- deck, 0.9 --------|             (  rotor  )
 *        fan  | 1.3 board ~~~~~~~~~~~~~~~|~~~> down        \ awning
 *        fan  | 2.6 board ~~~~ pool ~~~~~|~~~>    +-- BAR, 2.6 ----+
 *             | 5.0 board ~~~~~~~~~~~~~~~|~~~>    |  stairs | safe |
 *    14  LIFT +--------- parasols -------|        | living room    |
 *        HOUSE       stairs       +------|= glass=|   (turns)      |
 *    20  ----- bridge ------------|               +--door---arch---+
 *          ( HOT TUB )        cradle  ->  ->      | bed    | freezer
 *    28    (         )                            | (turns)| bath  |
 */
const DECK = 0.9;
export const BAR = 2.6;
export const PAD = { x: 29.6, y: 4.6, r: 4.1, top: 1.2 } as const;
export const TUB = { x: 5, y: 24.7, r: 3.1, top: 0.5 } as const;
export const POOL = { x0: 8, y0: 7.6, x1: 19.5, y1: 13, top: 0.68 } as const;
/** The owner's half. */
export const SUITE = { x0: 24, y0: 10, x1: 36, y1: 28 } as const;
const fan = (x: number, y: number, up: number) => slab('deck', x, y, 0, 1.5, 1.5, 0.12, { look: 'fan', gust: { up, every: 0, lasts: 0 } });
/** Bright, bouncy, and one good jump above the deck. */
const parasol = (x: number, y: number, paint: string): Placed[] => [
  slab('deck', x, y, DECK, 0.24, 0.24, 1.2, { look: 'pillar' }),
  slab('deck', x, y, 2.1, 2, 2, 0.16, { look: 'awning', paint, spring: 8.5 }),
];
const float = (x: number, y: number, paint: string, path: NonNullable<Placed['path']>) => slab('lift', x, y, 0.5, 1.5, 1.5, 0.36, { look: 'float', paint, spring: 9, path });
const deck = (x0: number, y0: number, x1: number, y1: number): Placed => block(x0, y0, x1, y1, DECK, 'tile', '#7a6fae');
/** Expensive, and it is only plaster. */
const WALL = { look: 'wall', paint: '#c9a6d8', thick: 0.25, h: 2.2 } as const;
/** Floor to ceiling. It lets the city in, and it lets the guests out. */
const view = (from: number, to: number): Gap => [from, to, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }];
/** One pane of the bridge. It has a sign on it about how many people. */
const pane = (x: number) => slab('gate', x + 0.75, 17.3, 0, 1.5, 1.8, 0.1, { look: 'glass', gives: { on: 'stood', after: 0.6, lasts: 6 } });

export const PENTHOUSE: readonly Placed[] = [
  // What is not there.
  pit(19.5, 0, 36, 10),
  pit(19.5, 10, 24, 28),
  pit(0, 20, 19.5, 28),
  pit(16.5, 17.6, 19.5, 20),
  pit(33.4, 10, 36, 12.4),
  slab('deck', PAD.x, PAD.y, 0, PAD.r * 2, PAD.r * 2, PAD.top, { look: 'stone', paint: '#5a6296', round: true }),
  slab('deck', TUB.x, TUB.y, 0, TUB.r * 2, TUB.r * 2, TUB.top, { look: 'tile', paint: '#7a6fae', round: true }),

  /* ---------- the first tower: a deck, round a hole with water in it ---------- */
  deck(4.6, 4.6, 19.5, 7.6),
  deck(4.6, 13, 19.5, 16),
  deck(4.6, 7.6, 8, 13),
  // The far side has no side. It drifts that way, and now and then it does not drift.
  slab('gate', (POOL.x0 + POOL.x1) / 2, (POOL.y0 + POOL.y1) / 2, 0, POOL.x1 - POOL.x0, POOL.y1 - POOL.y0, 0.04, {
    look: 'water', paint: '#3fb8e0', slow: 0.62, fill: POOL.top - 0.04, belt: { x: 0.7, y: 0 }, gives: { on: 'pull', name: 'wave', after: 0.8, lasts: 2.3 }, opens: { belt: { x: 8.4, y: 0 }, slow: 1 },
  }),
  at('lever', 14.2, 6.9, { z: DECK, pulls: 'wave' }),
  ramp(3, 8.8, 4.6, 11.6, 0, DECK, 'x', 'stairs'),
  ramp(8.8, 3, 11.6, 4.6, 0, DECK, 'y', 'stairs'),
  ramp(11, 16, 14, 17.6, 0, DECK, '-y', 'stairs'),
  // Out of the water, for anybody who has had enough.
  ramp(8, 11.8, 9.8, 13, 0, DECK, '-x', 'stairs'),
  // The low board, the one you have to be dared to use, and the one nobody has.
  block(6.7, 7.65, 7.2, 8.55, 1.3, 'pillar', '#c7d0f2', DECK),
  slab('deck', 8.2, 8.1, 1.3, 3.2, 1, 0.16, { look: 'board', spring: 9.5 }),
  block(5, 7.5, 6.5, 8.7, 1.75, 'stone', '#6f8fd8', DECK),
  block(5, 8.7, 6.5, 10, 2.6, 'stone', '#5f7fca', DECK),
  slab('deck', 7.7, 9.35, 2.6, 2.8, 1, 0.16, { look: 'board', paint: '#ff5fa8', spring: 13 }),
  block(5, 10, 6.2, 11.1, 3.4, 'stone', '#5474bd', DECK),
  block(5, 11.1, 6.2, 12.3, 4.2, 'stone', '#4a69b0', DECK),
  block(5, 12.3, 6.5, 13.6, 5, 'stone', '#4260a4', DECK),
  slab('deck', 7.7, 12.4, 5, 2.8, 1, 0.16, { look: 'board', paint: '#ffd45c', spring: 15 }),
  // Things that were blown up earlier.
  float(10.6, 8.7, '#ff7fb4', { x: 5.6, go: 7, wait: 0.5 }),
  float(17.4, 11.9, '#ffd45c', { x: -5.4, go: 6, wait: 0.8 }),
  ...parasol(6.2, 6, '#ff8a6b'),
  ...parasol(11.4, 5.9, '#5fd0ff'),
  ...parasol(17.8, 5.8, '#6fe0a8'),
  ...parasol(9, 14.7, '#ffd45c'),
  ...parasol(17.6, 14.6, '#ff7fb4'),
  // Where the lift comes up, and somewhere to look at it from.
  block(0.2, 13.6, 3.6, 19.4, 2.5, 'office', '#4f63b8'),
  floor(6, 0.3, 14.4, 1.7, BAR, 'grate'),
  ramp(14.4, 0.3, 18.6, 1.7, 0, BAR, '-x', 'stairs'),
  // What a hotel does with all its hot air.
  fan(1.6, 5.4, 3.4),
  fan(2, 12.4, 3.6),
  fan(4.6, 1.4, 3.6),

  /* ---------- in between ---------- */
  floor(4.2, 19.8, 5.8, 22, 0.25, 'bridge'),
  slab('deck', TUB.x, TUB.y + 0.4, TUB.top, 3.4, 3, 0.03, { look: 'bath', fill: 0.3, slow: 0.7, gust: { up: 5, every: 9, lasts: 1.5, from: 2 } }),
  ramp(19.3, 3.6, 25.8, 5.2, 0, PAD.top, 'x', 'bridge'),
  pane(19.5),
  pane(21),
  pane(22.5),
  // For doing the windows. It has been going since Tuesday.
  slab('lift', 9.4, 21.3, 0.02, 2.6, 1.7, 0.2, { look: 'cart', paint: '#ffcb45', path: { x: 13.2, go: 6, wait: 2 } }),
  // Up to the bar, if you miss the helipad correctly.
  slab('deck', 29.6, 9.35, 1.2, 3.4, 1.3, 0.16, { look: 'awning', paint: '#ff5d98', spring: 11 }),

  /* ---------- the second tower: the bar, and under the stairs ---------- */
  block(24, 10, 33.4, 14.4, BAR, 'office', '#b4566f'),
  ramp(25, 14.4, 29.6, 15.9, 0, BAR, '-x', 'stairs'),
  at('vending', 32.8, 10.6, { z: BAR }),
  loose('table', 26, 12.8, BAR),
  loose('table', 29, 13.4, BAR),
  loose('piano', 31.6, 12.6, BAR),
  at('planter', 25.4, 10.6, { z: BAR }),
  // The safe room. The picture is not of a lever. It is a lever.
  ...along(33.4, 12.52, 16.9, [[14.9, 16.5, { look: 'shelf', gives: { on: 'pull', name: 'safe', lasts: 6 } }]], WALL),
  ...across(16.9, 33.28, 35.88, [], WALL),
  at('lever', 31.4, 14.95, { pulls: 'safe' }),
  at('lever', 34.9, 16.3, { pulls: 'safe' }),
  // The living room. The floor has a button.
  slab('deck', 28.4, 18, 0, 3.6, 3.6, 0.12, { look: 'tile', paint: '#ff7fb4', round: true, turns: 1.5 }),
  ...along(35.75, 12.4, 27.88, [view(13.2, 14.6), view(18, 20), view(21.4, 23), view(25, 26.6)], WALL),
  ...across(20.6, 24, 35.62, [[25.4, 26.9, 'door'], [31.2, 32.7]], WALL),
  ...along(24.12, 20.72, 27.88, [view(21, 23)], WALL),
  ...across(27.75, 24.25, 35.62, [view(25.4, 28), view(31, 33.2)], WALL),
  // The bedroom. It is that sort of bed.
  ...along(29.9, 20.72, 27.62, [[22.6, 24.1, 'door']], WALL),
  slab('deck', 27.3, 25, 0, 2.8, 2.8, 0.55, { look: 'bed', paint: '#ff5d98', round: true, spring: 10, turns: -0.9 }),
  // The freezer. Somebody has left the light on and the floor wet.
  ...across(24.4, 30.02, 35.62, [[30.6, 32.1, 'door']], WALL),
  floor(30.02, 20.72, 35.62, 24.28, 0.05, 'ice', { slip: 0.07 }),
  block(34, 21, 35.4, 22, 1.2, 'crate', '#a8d8e8'),
  block(33.8, 23.2, 35.5, 24.2, 0.8, 'crate', '#a8d8e8'),
  // Gold taps.
  slab('deck', 34, 26.4, 0, 2.6, 2, 0.03, { look: 'bath', fill: 0.3, slow: 0.7 }),

  at('lamp', 6.9, 4.9, { z: DECK }),
  at('lamp', 13.2, 7.2, { z: DECK }),
  at('lamp', 13.4, 13.4, { z: DECK }),
  at('lamp', 19, 7.1, { z: DECK }),
  at('lamp', 19, 13.5, { z: DECK }),
  at('lamp', 15.4, 18.4),
  at('lamp', 4.2, 18.8),
  at('lamp', 7, 2.4),
  at('lamp', 2.7, 24.7, { z: TUB.top }),
  at('lamp', 24.6, 19.9),
  at('lamp', 33, 19.9),
  at('lamp', 24.8, 27.1),
  at('lamp', 30.6, 27),
  at('lamp', 35.1, 14.2),
  at('lamp', 24.6, 13.8, { z: BAR }),
  at('vending', 0.5, 9),
  at('vending', 15.6, 6.9, { z: DECK }),
  at('bench', 11.8, 14.8, { z: DECK }),
  at('bench', 14.7, 14.9, { z: DECK }),
  at('bench', 32, 18.6),
  at('planter', 4.2, 3.4),
  at('planter', 8.4, 18.9),
  at('planter', 34.6, 20),
  at('tree', 0.75, 0.75),
  at('tree', 6.6, 18.8),
  at('tree', 34.9, 17.7),
  at('window', 2.7, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  at('window', 6.4, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  at('window', 9.6, 0, { z: 0.55, wall: 'y', glass: [1.18, 1.5, 0.9] }),
  loose('table', 8.2, 6.2, DECK),
  loose('table', 15.6, 14.2, DECK),
  loose('table', 7.2, 14.4, DECK),
  loose('table', 16.8, 3.4),
  loose('table', 30.9, 16.4),
  loose('table', 26, 21.8),
  // Somebody was making breakfast. By the pool. With an extension lead.
  loose('toaster', 9.8, 6.9, DECK),
  loose('toaster', 31, 25.4),
  loose('trash', 13.6, 2.6),
  loose('trash', 9.4, 17.6),
  loose('trash', 25, 16.6),
  loose('cone', 27.4, 6.8, PAD.top),
  loose('cone', 31.8, 2.4, PAD.top),
  loose('barrel', 32.2, 6.6, PAD.top),
  loose('mailbox', 15, 16.8),
  loose('pot', 24.8, 25.6),
  loose('pot', 28.9, 21.4),
  loose('boot', 25, 26.9),
  loose('trash', 7, 23.6, TUB.top),
];

export const PENTHOUSE_GIGS: Gigs = {
  water: [POOL],
  // It is only parked. Nobody has told the rotor.
  spinners: [{ x: PAD.x, y: PAD.y, z: PAD.top + 0.55, r: 3, arms: 2, pace: 0.7, boost: 5.2, every: 13, lasts: 5, from: 0, look: 'rotor' }],
  passages: [
    // The wardrobe goes to the laundry, and the laundry goes over the pool.
    { at: [24.75, 24.5, 0], r: 0.55, to: [12.6, 2.4, 0], v: [0, 8.5, 9], look: 'mirror' },
    { at: [0.8, 11, 0], r: 0.6, to: [34.6, 25.1, 0], v: [-5, 0, 6], look: 'chute' },
  ],
  rides: [
    { a: [24.7, 12.4, BAR + 0.5], b: [13, 18.4, 0.8], secs: 2.1, sag: 0.4, look: 'wire', once: true },
    { a: [7.2, 1, BAR + 0.5], b: [6.6, 23.2, 1.2], secs: 2.8, sag: 0.4, look: 'wire', once: true },
    { a: [32.6, 6.8, PAD.top + 0.6], b: [34.6, 19, 0.8], secs: 1.7, sag: 0.2, look: 'wire', once: true },
  ],
};
/** The laundry chutes. */
export const PENTHOUSE_HOLES: readonly Spot[] = [[4, 6.6], [30.4, 19.7]];
export const PENTHOUSE_SPAWNS: readonly Spot[] = [
  [2.6, 2.6], [8.2, 2.4], [16, 3.2], [10, 1, BAR], [27.6, 11.6, BAR], [30.6, 11.4, BAR], [27.2, 2.6, PAD.top], [31.6, 7.4, PAD.top], [14.6, 18.7], [10, 18.7], [5.6, 17.4], [1.9, 16.2, 2.5], [1.4, 7.6],
  [7.2, 11, DECK], [15.6, 5.6, DECK], [13.2, 14.9, DECK], [25.2, 18.6], [33.6, 17.6], [28.8, 21.8], [33, 25.2], [25.2, 23.6], [3.4, 23, TUB.top],
];
export const PENTHOUSE_FOOD: readonly Spot[] = [
  [6, 3], [32, 13.6, BAR], [1.8, 14.6, 2.5], [14.4, 9.8, 0.04], [27, 6.8, PAD.top], [34.6, 13.4], [19, 3.2], [31, 22, 0.05], [5, 27.2, TUB.top], [5.7, 13, 5],
];
