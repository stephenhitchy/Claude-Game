import type { Gigs } from './gigs.ts';
import { across, along, block, floor, pit, ramp, rotten } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * Quiet Hours: a guest house, all of it indoors, where everybody has checked
 * out except the first owner. Two wings and a hall round a front court that is
 * a long way down. Three floors at one end, one at the other, and a room in
 * the middle that is not on the plan by the door.
 *
 *        0        9   12          24        34
 *     0  TOWER ---- gallery, 2.6 -----------+      the tower goes on up to 4.9
 *     3  LIBRARY  | ? | stairs    | DINING  |
 *     8  bookcases|---| BALLROOM  |---------+
 *    13  ---------+   | chandelier| KITCHEN |31
 *    15  BEDROOM  | c |--- arch --+------+--+
 *        beds     | o | front hall|CONSER-|
 *    20  ---------+ r +   trapdoor|VATORY |29.5
 *        BATH     | r |___________| hedges|
 *    28  boards   |8.5   (the court)  1.2 |
 *                            22
 */
export const UP = 2.6;
export const TOP = 4.9;
const LIBRARY = { paint: '#3f6a5c' };
const BLUE = { paint: '#46647a' };
const PLUM = { paint: '#6b3f6f' };
const RED = { paint: '#8f3f4a' };
const TILED = { paint: '#a8c0b0' };
const bed = (x: number, y: number, paint: string) => slab('deck', x, y, 0, 2.2, 3, 0.75, { look: 'bed', paint, spring: 11 });
/** Tall, full, and never fastened to anything. */
const bookcase = (x: number, y: number) => slab('gate', x, y, 0, 0.5, 2.8, 2, { look: 'shelf', paint: '#6a4630', gives: { on: 'hit', hp: 16, after: 0.3, lasts: 9, topples: [1.55, 0] } });
/** At the second midnight the walls in the middle of the house go down into the floor, and that is where they stay. */
const LEAVES: Partial<Placed> = { gives: { on: 'pull', name: 'twelve', after: 2.4, lasts: Infinity } };
/** And the library makes itself useful. */
const step = (x: number, y: number, top: number) => slab('gate', x, y, 0, 2, 1.25, top, { look: 'shelf', paint: '#7a5238', gives: { on: 'fallen', name: 'twelve', lasts: Infinity, rises: true } });
const pane = (x0: number, y0: number, x1: number, y1: number) => slab('gate', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, 1.7, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 15 } });
const hedge = (x0: number, y0: number, x1: number, y1: number) => block(x0, y0, x1, y1, 1.15, 'hedge', '#3f8a5a');
export const BALLROOM = { x0: 12.15, y0: 7.4, x1: 23.85, y1: 13.85 } as const;
/** Rooms, for whoever lays the floors. */
export const COURT = { x0: 12, y0: 21.5, x1: 22, y1: 28 } as const;

export const MANOR: readonly Placed[] = [
  /* ---------- the shape of it ---------- */
  pit(8.5, 24, 12, 28),
  pit(COURT.x0, COURT.y0, COURT.x1, COURT.y1),
  pit(31, 8.15, 34, 15),
  pit(29.5, 15, 34, 28),

  /* ---------- upstairs, along the back, and the tower ---------- */
  floor(0.2, 0.2, 12, 2.8, UP, 'gallery', { paint: '#6b3f5c' }),
  floor(12, 0.2, 24, 2.8, UP, 'gallery', { paint: '#6b3f5c' }),
  floor(24, 0.2, 33.8, 2.4, UP, 'gallery', { paint: '#6b3f5c' }),
  floor(0.2, 2.8, 5.4, 6, UP, 'boards'),
  floor(0.2, 0.2, 5.4, 6, TOP, 'boards'),
  ramp(5.4, 0.3, 10.4, 1.4, UP, TOP, '-x', 'stairs'),
  block(5.1, 5.7, 5.4, 6, UP - 0.25, 'pillar', '#8f6044'),
  block(5.1, 5.7, 5.4, 6, TOP - 0.25, 'pillar', '#8f6044', UP),
  // They are wide enough to make an entrance on, and every so often they have had enough of entrances.
  { ...ramp(14.6, 2.8, 18.4, 7.4, 0, UP, '-y', 'stairs'), belt: { x: 0, y: 6.6 }, when: { every: 17, lasts: 2.2 } },
  // Up with dinner, down with the plates.
  slab('lift', 32.9, 3.3, 0, 1.7, 1.7, 0.25, { path: { z: UP - 0.25, go: 1.7, wait: 1.7 } }),

  /* ---------- walls ---------- */
  ...along(9, 2.8, 13, [[5, 6.6, { look: 'shelf', paint: '#6a4630', gives: { on: 'pull', name: 'study', lasts: 7 } }], [10.2, 11.7, 'door']], LIBRARY),
  ...along(12, 2.8, 14, [[9.8, 12.2], [12.2, 14, LEAVES]], PLUM),
  ...across(2.95, 9.15, 11.85, [], PLUM),
  ...across(8, 9.15, 11.85, [], PLUM),
  ...across(13, 0.2, 11.85, [[5.4, 6.9, 'door'], [9.6, 11.1, 'door']], BLUE),
  ...along(8.15, 13.15, 24, [[15, 16.5, 'door'], [21.4, 22.9, 'door']], BLUE),
  ...along(11.3, 13.15, 24, [[17, 18.5, 'door']], BLUE),
  ...across(20, 0.2, 8, [[3, 4.6, { look: 'crack', gives: { on: 'hit', hp: 34, lasts: 22 } }]], BLUE),
  ...across(14, 12.15, 22, [[12.15, 15.6, LEAVES], [15.6, 20.2], [20.2, 21.85, LEAVES]], PLUM),
  ...along(24, 0.2, 15, [[0.9, 2.5], [4.6, 6.1, 'door'], [10.4, 11.9, 'door']], RED),
  ...across(8, 24.15, 34, [[27.6, 29.1, 'door']], RED),
  ...across(15, 22, 31, [[25.4, 26.9, 'door']], TILED),
  // Not the door. The door stays, and it stays shut.
  ...along(22, 14.15, 21.5, [[14.15, 16.8, LEAVES], [16.8, 18.3, 'door'], [18.3, 21.5, LEAVES]], TILED),

  /* ---------- library ---------- */
  bookcase(1.9, 8.3),
  bookcase(3.45, 8.3),
  bookcase(5, 8.3),
  bookcase(6.55, 8.3),
  block(0.2, 11.4, 4.4, 12.3, 1.15, 'shelf', '#7a5238'),
  at('lever', 8.3, 4.1, { pulls: 'study' }),

  /* ---------- dinner was at eight, some years ago ---------- */
  block(26, 4.1, 31, 6, 0.9, 'dining', '#7a4a30'),
  block(27.4, 8.25, 30.8, 9.1, 0.95, 'stove', '#c7cff2'),
  block(26.6, 11.2, 29.8, 12.3, 0.95, 'stove', '#8a6a4a'),

  /* ---------- two rooms with one good night's sleep between them ---------- */
  bed(1.5, 15.2, '#b3264f'),
  bed(4.4, 18.3, '#3f7f8a'),
  bed(1.5, 22, '#8a5fb0'),
  // The bath has been running since Tuesday.
  slab('deck', 2.5, 26, 0, 4.4, 3.4, 0.03, { look: 'bath', fill: 0.24, slow: 0.72 }),
  pit(5, 24.25, 7.5, 27.25),
  rotten(5, 24.25, 6.25, 25.75),
  rotten(6.25, 24.25, 7.5, 25.75),
  rotten(5, 25.75, 6.25, 27.25),
  rotten(6.25, 25.75, 7.5, 27.25),

  /* ---------- the front hall, which has a way of dealing with callers ---------- */
  pit(15.25, 17, 18.25, 19.5),
  rotten(15.25, 17, 16.75, 19.5, { on: 'pull', name: 'trap', after: 0.35, lasts: 4 }),
  rotten(16.75, 17, 18.25, 19.5, { on: 'pull', name: 'trap', after: 0.35, lasts: 4 }),
  at('lever', 22.8, 1, { z: UP, pulls: 'trap' }),
  at('armor', 14.7, 14.7, { turn: Math.PI / 2 }),
  at('armor', 21.2, 14.7, { turn: Math.PI / 2 }),
  at('armor', 9.75, 23.2, { turn: -Math.PI / 2 }),
  at('armor', 12.7, 0.7, { z: UP, turn: Math.PI / 2 }),

  /* ---------- glass, and what has got in ---------- */
  block(24.2, 20.3, 28.4, 24.4, 1.2, 'conservatory', '#5f9a86'),
  hedge(24.2, 17.2, 27.4, 17.8),
  hedge(24.2, 17.8, 24.8, 18.6),
  hedge(27.4, 16.4, 28, 18.4),
  hedge(23.6, 25.3, 26.6, 25.9),
  pane(22.2, 27.75, 24.6, 27.95),
  pane(24.6, 27.75, 27, 27.95),
  pane(27, 27.75, 29.4, 27.95),
  pane(29.25, 15.3, 29.45, 18.4),
  pane(29.25, 18.4, 29.45, 21.5),
  pane(29.25, 21.5, 29.45, 24.6),
  pane(29.25, 24.6, 29.45, 27.7),
  at('flytrap', 28.2, 26.6),
  at('flytrap', 24.9, 23.7, { z: 1.2 }),
  at('tree', 27.4, 23, { z: 1.2 }),
  at('tree', 25.2, 21.2, { z: 1.2 }),
  at('planter', 23.6, 15.9),

  /* ---------- fittings ---------- */
  at('lever', 23.2, 8.6, { pulls: 'recital' }),
  at('bell', 13, 8.6),
  at('bell', 21.4, 13.2),
  at('lamp', 7.9, 12.2),
  at('lamp', 0.8, 5.2),
  at('lamp', 11.2, 3.7),
  at('lamp', 13, 13.2),
  at('lamp', 19.6, 4.2),
  at('lamp', 25, 3.2),
  at('lamp', 24.8, 14.2),
  at('lamp', 7.4, 19.2),
  at('lamp', 0.8, 23.9),
  at('lamp', 10.6, 14.2),
  at('lamp', 12.2, 20.8),
  at('lamp', 21.3, 20.8),
  at('lamp', 22.6, 27.2),
  at('lamp', 8.8, 0.8, { z: UP }),
  at('lamp', 20, 0.8, { z: UP }),
  at('lamp', 31, 0.8, { z: UP }),
  at('lamp', 0.8, 0.8, { z: TOP }),
  at('bench', 13.4, 11.4),
  at('vending', 9.75, 12.4),

  /* ---------- plenty for somebody to throw ---------- */
  loose('piano', 21.4, 11.8),
  loose('table', 7.9, 7.1),
  loose('table', 2, 10.4),
  loose('table', 25.2, 5.2),
  loose('table', 32.6, 6.4),
  loose('table', 28.4, 7.1),
  loose('toaster', 27.4, 5, 0.9),
  loose('pot', 29.4, 5.2, 0.9),
  loose('barrel', 30.2, 13.6),
  loose('barrel', 28.4, 11.7, 0.95),
  loose('trash', 25, 9),
  loose('toaster', 28.6, 8.7, 0.95),
  loose('pot', 9.8, 5.4),
  loose('mailbox', 12.4, 15),
  loose('mailbox', 21, 18.8),
  loose('trash', 13.4, 19.6),
  loose('trash', 16.6, 1.2, UP),
  loose('pot', 19.4, 8.6),
  loose('boot', 3.6, 16.8),
  loose('boot', 6.6, 21.2),
  loose('toaster', 5, 23.4),
  loose('table', 6.6, 14.4),
  loose('cone', 14, 17.4),
  loose('table', 3.6, 3.2, TOP),
  loose('pot', 28.8, 1.2, UP),
  loose('trash', 24.9, 22, 1.2),
  // At the foot of the stairs, one each side, with somebody sitting on them.
  block(14.12, 7.42, 14.56, 7.86, 1.35, 'pillar', '#8f6044'),
  block(18.44, 7.42, 18.88, 7.86, 1.35, 'pillar', '#8f6044'),
  // The one plant that has done well.
  block(26.12, 22.02, 26.48, 22.38, 5.4, 'pillar', '#6a5a3a', 1.2),
  // Two very large books, and then the landing.
  step(6.7, 3.45, 1.75),
  step(6.7, 4.75, 0.9),
];
/** The far side of a picture. */
const picture = (from: Spot, to: Spot, v: readonly [number, number, number]) => ({ at: [from[0], from[1], from[2] ?? 0], r: 0.5, to: [to[0], to[1], to[2] ?? 0], v, look: 'portrait' }) as const;
export const MANOR_GIGS: Gigs = {
  chandelier: { x: 18, y: 10.7, z: 5.4, r: 1.7 },
  poltergeist: { every: [7, 13] },
  flytrap: { reach: 1.2 },
  water: [{ x0: 0.3, y0: 24.3, x1: 4.7, y1: 27.7, top: 0.3 }],
  passages: [
    picture([8.75, 19.2], [10.5, 4.4], [0, 3, 3]),
    picture([11.45, 6.9], [21, 1.4, UP], [0, 2, 3]),
    picture([23.3, 1.9, UP], [9.7, 14.6], [0, 6, 3]),
    // In at the bottom of the chimney, out at the top of it.
    { at: [28.4, 0.8, 0], r: 0.8, to: [2.8, 3.2, TOP], v: [0, 0, 11], look: 'fire' },
  ],
  midnight: { every: 40, lasts: 6.5, from: 28 },
  dial: { x: 16.5, y: 0.34, z: 4.2, r: 0.98 },
  // The second one. Rounds are not long enough for the third to matter.
  clock: [{ name: 'twelve', every: 900, from: 848 }],
  recital: { name: 'recital', x: 18, y: 10.9, z: 0, r: 4.4 },
  // The wire for the servants' bell, which goes from the top of the tower to the greenhouse and takes a servant's weight.
  rides: [{ a: [5, 4.4, TOP + 0.4], b: [24.6, 20.2, 2.1], secs: 2.7, sag: 0.3, look: 'wire', once: true }],
};
export const MANOR_HOLES: readonly Spot[] = [[7.6, 7.4], [32.8, 7.2], [6.8, 17], [20.4, 20], [25.4, 13.4]];
export const MANOR_SPAWNS: readonly Spot[] = [
  [7.8, 9.8], [2.6, 5], [16.6, 1.6, UP], [25.4, 1.4, UP], [25.2, 7], [32.6, 5.4], [25.6, 13], [20.8, 6.4], [13.4, 6.2], [20.4, 12.8], [10.4, 9.6], [6, 15], [7.2, 22.4], [9.7, 17.4], [13.2, 20.6], [19.6, 17.6], [28.6, 16], [28.8, 20], [26.4, 27], [2.8, 1.6, TOP],
];
