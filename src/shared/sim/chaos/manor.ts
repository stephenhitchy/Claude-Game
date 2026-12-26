import type { Gigs } from './gigs.ts';
import { block, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * Quiet Hours: a guest house, all of it indoors, where everybody has checked
 * out except the first owner. The walls stop at chest height because that is
 * where the money did, which also means they can be stood on.
 *
 *        0         8        19        26
 *     0  LIBRARY   LANDING  DINING ROOM
 *        shelves   stairs   the table
 *     9  ---- ---  BALLROOM  --- ----
 *        BEDROOMS  chandelier  CONSERVATORY
 *        bouncy                plants, 1.2
 *    20            front hall
 */
const WALL = 1.15;
const LANDING = 2.4;
const wall = (x0: number, y0: number, x1: number, y1: number) => block(x0, y0, x1, y1, WALL, 'panel', '#5d3b63');
const across = (y: number, x0: number, x1: number) => wall(x0, y - 0.16, x1, y + 0.16);
const along = (x: number, y0: number, y1: number) => wall(x - 0.16, y0, x + 0.16, y1);
const bed = (x: number, y: number, paint: string) => slab('deck', x, y, 0, 2.2, 3, 0.75, { look: 'bed', paint, spring: 11 });
export const BALLROOM = { x0: 8.16, y0: 6.6, x1: 18.84, y1: 14.6 } as const;

export const MANOR: readonly Placed[] = [
  // The landing, and stairs wide enough to make an entrance on.
  block(8.2, 0.2, 18.8, 2.8, LANDING, 'gallery', '#6b3f5c'),
  ramp(11.4, 2.8, 15.6, 6.4, 0, LANDING, '-y', 'stairs'),
  // The library. Nothing in it has been returned.
  block(0.2, 0.2, 6, 1.2, LANDING, 'shelf', '#6a4630'),
  block(0.2, 3, 1.2, 7.8, LANDING, 'shelf', '#6a4630'),
  block(3.4, 4, 6.4, 5, WALL, 'shelf', '#7a5238'),
  along(8, 2.8, 5),
  along(8, 7, 11),
  across(9, 0.2, 2.4),
  across(9, 4.4, 7.84),
  // Dinner was at eight, some years ago.
  block(20.8, 3.4, 24.6, 5.4, 0.9, 'dining', '#7a4a30'),
  along(19, 2.8, 4.4),
  along(19, 6.6, 11),
  across(9, 19.16, 21.4),
  across(9, 23.4, 25.8),
  // Two rooms with one good night's sleep between them.
  bed(1.6, 12.2, '#b3264f'),
  bed(1.6, 17.6, '#3f7f8a'),
  across(14.9, 0.2, 2.6),
  across(14.9, 4.6, 7.84),
  along(8, 13, 17),
  // Glass, and what has got in.
  along(19, 13, 16),
  block(21.4, 14.8, 25.8, 19.8, 1.2, 'conservatory', '#5f9a86'),

  at('bell', 18.4, 7.3),
  at('bell', 8.7, 14),
  at('lamp', 7.2, 1.6),
  at('lamp', 10, 7.4),
  at('lamp', 17.4, 13.6),
  at('lamp', 24.9, 8),
  at('lamp', 6.9, 13.8),
  at('lamp', 20.2, 17.8),
  at('lamp', 12, 18.8),
  at('lamp', 9, 0.8, { z: LANDING }),
  at('lamp', 18, 0.8, { z: LANDING }),
  at('planter', 22.6, 10.2),
  at('planter', 24.6, 13.6),
  at('tree', 24.9, 18.9, { z: 1.2 }),
  at('tree', 22.2, 15.6, { z: 1.2 }),
  at('bench', 13.6, 13.9),
  at('vending', 0.5, 9.7),
  // Plenty for somebody to throw.
  loose('piano', 10.4, 12.6),
  loose('table', 5.2, 2.6),
  loose('table', 2.6, 6.4),
  loose('table', 20, 4.4),
  loose('table', 25.2, 4.4),
  loose('table', 22.6, 6.4),
  loose('table', 22.6, 2.4),
  loose('toaster', 21.8, 4.4, 0.9),
  loose('pot', 23.4, 4.2, 0.9),
  loose('mailbox', 9.4, 16.4),
  loose('mailbox', 17.4, 16.4),
  loose('trash', 6.8, 10.2),
  loose('trash', 19.9, 12),
  loose('trash', 15.2, 1.2, LANDING),
  loose('pot', 16.6, 8),
  loose('pot', 5.4, 17.6),
  loose('boot', 3.6, 19),
  loose('boot', 4.2, 12.6),
  loose('table', 6, 19),
  loose('cone', 14.6, 18.6),
];
export const MANOR_GIGS: Gigs = { chandelier: { x: 13.5, y: 10.4, z: 5.4, r: 1.7 }, poltergeist: { every: [7, 13] } };
export const MANOR_HOLES: readonly Spot[] = [[6.8, 7.6], [24.6, 1.6], [4.8, 16.4], [16.6, 18.6]];
export const MANOR_SPAWNS: readonly Spot[] = [
  [4.6, 2.6], [2.4, 7.8], [6.8, 3], [10.2, 1.6, LANDING], [16.8, 1.6, LANDING], [21.4, 1.4], [25, 6.6], [20.2, 7.8], [9.6, 9.6], [17.4, 10.6], [12.6, 13], [5.6, 11], [3.8, 13.8], [5.8, 16], [3.6, 17.8], [10.6, 18.6], [15.6, 16.2], [20.4, 14.2], [23.6, 17.4, 1.2], [20.4, 10.6],
];
export const MANOR_FOOD: readonly Spot[] = [[2.2, 2.2], [13.4, 1.2, LANDING], [22.4, 4.4, 0.9], [4.2, 10.4], [24.4, 16.6, 1.2], [13.6, 16.6], [6.4, 18.2]];
