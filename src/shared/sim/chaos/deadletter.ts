import type { Gigs } from './gigs.ts';
import type { Spot } from './maps.ts';
import { across, along, block, floor, ramp } from './build.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * DEAD LETTER, "The Well". A sorting depot at 2:37 in the morning. A GREYBOX: the shapes are meant and the surfaces are
 * not. Built for free-for-all, so there is nothing here to hold and nothing to stand on for points. What each room is
 * for, and what is still wrong with it, is in DEAD_LETTER.md.
 *
 * Heights, in tiles. The ground is the bottom of the trenches, because nothing in the game may be lower than that.
 *   U 0     trenches: deep enough to hide all of an owl, and to walk upright under the belts
 *   G 0.9   the yard, and W, a hand higher, the floor of the Well
 *   F 1.9   the floor
 *   S 2.18  the sorter, which is as high as anybody steps without jumping
 *   M 5.5   upstairs
 *   C 7.6   the crane walk
 *
 * Nothing you could hide behind is between 0.6 and 1.9 tall. An owl is hit up to 1.3 and drawn up to 2.0, so anything in
 * between shows a head that cannot be shot.
 */
export const U = 0, G = 0.9, W = 0.95, F = 1.9, S = 2.18, M = 5.5, C = 7.6;
const ROOF = 12.9;
/** Under a ceiling, and upstairs. */
const HEAD = M - 0.25;
const wall = { h: HEAD - F, z: F, thick: 0.3, paint: '#6f7a83', look: 'grey' } as const, up = { h: 2.9, z: M, thick: 0.25, paint: '#7c8790', look: 'grey' } as const;
const [LOW, TALL] = [0.6, 1.95];
/** Tiles a second. Slower than anybody runs, faster than anybody walks backwards. */
export const BELT = 3.4;

const base = (x0: number, y0: number, x1: number, y1: number, top: number, from = 0): Placed => block(x0, y0, x1, y1, top, 'grey', '#858c92', from);
const deck = (x0: number, y0: number, x1: number, y1: number, top: number): Placed => floor(x0, y0, x1, y1, top, 'grey', { paint: '#939ba1' });
const cover = (x0: number, y0: number, x1: number, y1: number, on: number, tall: number = TALL, paint = '#a98f68'): Placed => block(x0, y0, x1, y1, on + tall, 'grey', paint, on);
const shell = (x0: number, y0: number, x1: number, y1: number, from: number, to = ROOF) => block(x0, y0, x1, y1, to, 'grey', '#59636c', from);
/** A length of the sorter. Pull the lever and it goes the other way for a while, and so does everything on it. */
const belt = (x0: number, y0: number, x1: number, y1: number, vx: number, vy: number): Placed =>
  slab('gate', (x0 + x1) / 2, (y0 + y1) / 2, S - 0.12, x1 - x0, y1 - y0, 0.12, { look: 'belt', belt: { x: vx, y: vy }, gives: { on: 'pull', name: 'sorter', after: 0.9, lasts: 7 }, opens: { belt: { x: -vx, y: -vy } } });
const pane = { look: 'glass', gives: { on: 'hit', hp: 16, lasts: 16 } } as const satisfies Partial<Placed>;

/** Round the middle of the sorter, clockwise from the north west. */
export const LOOP = [[11.5, 11.5], [23.5, 11.5], [23.5, 18.5], [11.5, 18.5]] as const;
const ROUND = 38;
const PARCELS = 5;
/** Something to hide behind that is not going to stay there. */
const parcel = (i: number): Placed => slab('lift', 0, 0, S, 1.2, 1.2, 1.65, { look: 'grey', paint: ['#c9a06a', '#b98f5e', '#d0ad7c'][i % 3]!, path: { loop: LOOP, pace: BELT, go: 0, wait: 0, line: 'sorter', from: (i * ROUND) / PARCELS / BELT } });

/** Up through the floor of Control, at the back, where nobody at the windows is looking. Its sides, and the hole's in the break room, keep 0.4 clear of the route finder's half-tile points, or somebody going down one stands on the edge of it. */
const LIFT = { x: 14.75, y: 1.8, w: 2.3 } as const;
/** Hung beside the crane walk, level with it, over what everybody has come for. */
const LOAD = { x: 17.5, y: 15.45 } as const;

export const DEADLETTER: readonly Placed[] = [
  /* ---------- the floor, with the Well and the trenches left out of it ---------- */
  base(0, 0, 34, 10.5, F),
  base(0, 10.5, 3, 24, F), base(3, 10.5, 12.5, 13.6, F), base(3, 16, 12.5, 24, F),
  base(12.5, 10.5, 22.5, 12.5, F), base(12.5, 17.5, 16.2, 24, F), base(18.8, 17.5, 22.5, 24, F),
  base(22.5, 10.5, 34, 13.6, F), base(27.6, 13.6, 34, 16, F), base(22.5, 16, 30.5, 24, F), base(30.5, 16, 34, 21, F),
  /* ---------- the Well: walk in and out over the south side, or by a trench. Anywhere else, hop ---------- */
  // The slope ends as high as the belt, not as high as the floor. An owl is 0.4 wide, and meets a belt that much before the top of the slope.
  base(12.5, 12.5, 22.5, 13.9, W), base(14, 13.9, 21, 15.6, W),
  ramp(12.5, 15.6, 16.2, 17.5, W, S, 'y', 'grey'), base(12.5, 15.6, 16.2, 17.5, W),
  ramp(18.8, 15.6, 22.5, 17.5, W, S, 'y', 'grey'), base(18.8, 15.6, 22.5, 17.5, W),
  ramp(12.5, 13.9, 14, 15.6, U, W, 'x', 'grey'), ramp(21, 13.9, 22.5, 15.6, U, W, '-x', 'grey'), ramp(16.2, 15.6, 18.8, 17.5, U, W, '-y', 'grey'),
  /* ---------- the ways out of the trenches ---------- */
  ramp(3, 13.6, 6, 16, U, F, '-x', 'grey'), ramp(24.6, 13.6, 27.6, 16, U, F, 'x', 'grey'), ramp(16.2, 22.3, 18.8, 24, U, G, 'y', 'grey'),
  /* ---------- the sorter ---------- */
  belt(10.5, 10.5, 22.5, 12.5, BELT, 0), belt(22.5, 10.5, 24.5, 17.5, 0, BELT), belt(12.5, 17.5, 24.5, 19.5, -BELT, 0), belt(10.5, 12.5, 12.5, 19.5, 0, -BELT),
  ...Array.from({ length: PARCELS }, (_, i) => parcel(i)),
  // The scanner, over the north side. What goes in comes out.
  cover(14.8, 10.1, 18.6, 10.5, F, 3.1, '#5f7f8c'), cover(14.8, 12.5, 18.6, 12.8, F, 3.1, '#5f7f8c'), deck(14.8, 10.1, 18.6, 12.8, F + 3.35),
  /* ---------- the walls of the hall ---------- */
  ...across(8, 0, 33.7, [[2, 5], [9, 12.6], [15.2, 18.8], [23.2, 26.6], [29.4, 32.6]], wall),
  ...along(8, 8, 24, [[8.2, 11.6], [13.4, 16.2], [18.4, 23.8]], wall),
  ...along(27, 8, 17, [[8.6, 12], [13.4, 16.2]], wall),
  /* ---------- north: lockers, hand sorting, customs ---------- */
  ...along(8, 0, 8, [[3, 6.4]], wall), ...along(20.5, 0, 8, [[4.2, 7.6]], wall),
  // Up the lockers and through the hole in the ceiling, for anybody who would rather not take the stairs.
  cover(2.7, 5, 3.9, 6, F, 0.95), cover(4, 3.2, 5.1, 5.9, F, 1.9),
  cover(10.6, 4.4, 13, 5, F), cover(16.6, 4.4, 18.6, 5, F), cover(29.2, 3.6, 30, 6.6, F),
  slab('lift', LIFT.x, LIFT.y, F, LIFT.w, LIFT.w, 0.2, { look: 'grate', path: { z: M - F - 0.2, go: 2.4, wait: 2.6 } }),
  /* ---------- west: the workshop ---------- */
  cover(0, 11.4, 2.4, 12.2, F), cover(4.4, 19.8, 6, 21.6, F, TALL, '#c98a3a'),
  /* ---------- east: the plant room, and the overflow line, out through the wall ---------- */
  slab('deck', 31.4, 11.5, F, 5.2, 1.8, 0.08, { look: 'belt', belt: { x: 3, y: 0 } }), cover(29.4, 17.2, 31, 18.4, F),
  base(30.5, 21, 34, 24, G), ramp(30.5, 21, 33.7, 24, G, F, '-y', 'grey'),
  /* ---------- the building ---------- */
  shell(33.7, 0, 34, 10.6, F), shell(33.7, 12.4, 34, 24, F), shell(33.7, 10.6, 34, 12.4, F + 2.6),
  ...across(24, 0, 34, [[1, 3.2], [4.3, 6.7], [10, 13.6], [16, 19], [20.8, 23.2], [26.2, 29.2], [30.5, 33.7]], wall),
  shell(0, 23.85, 20.6, 24.15, HEAD), shell(23.4, 23.85, 34, 24.15, HEAD), shell(20.6, 23.85, 23.4, 24.15, M + 2.6),
  /* ---------- south: the dock, two trailers, the yard, and a fence with a gap in it ---------- */
  cover(9.6, 21, 11.4, 22.2, F), cover(24, 20.6, 25.4, 22.4, F),
  base(0, 24, 34, 29, G),
  base(4, 24, 7, 27.3, F, G), cover(3.7, 24.1, 4, 27.3, F, 2.5), cover(7, 24.1, 7.3, 25.8, F, 2.5), deck(3.7, 24.1, 7.3, 27.3, F + 2.75),
  base(20.5, 24, 23.5, 27.3, F, G), cover(20.2, 24.1, 20.5, 25.8, F, 2.5), cover(23.5, 24.1, 23.8, 27.3, F, 2.5), deck(20.2, 23.9, 23.8, 27.3, F + 2.75),
  cover(10.6, 25.8, 13.4, 27.2, G), cover(24.8, 26, 27.4, 27.4, G),
  cover(0, 28.7, 28.4, 29, G, 2.6, '#59636c'), cover(31, 28.7, 34, 29, G, 2.6, '#59636c'), cover(33.7, 24.2, 34, 28.7, G, 2.6, '#59636c'),
  /* ---------- upstairs: the break room with its hole, Control with its lift, two galleries ---------- */
  deck(0, 0, 8, 2.6, M), deck(0, 2.6, 2.6, 6.4, M), deck(5.4, 2.6, 8, 6.4, M), deck(0, 6.4, 8, 7.7, M),
  deck(8, 0, LIFT.x - LIFT.w / 2, 7.7, M), deck(LIFT.x + LIFT.w / 2, 0, 22.5, 7.7, M), deck(LIFT.x - LIFT.w / 2, 0, LIFT.x + LIFT.w / 2, LIFT.y - LIFT.w / 2, M), deck(LIFT.x - LIFT.w / 2, LIFT.y + LIFT.w / 2, LIFT.x + LIFT.w / 2, 7.7, M),
  deck(4, 7.7, 8, 20, M), deck(0, 12.2, 4, 14, M), deck(22.5, 4, 28.6, 7.7, M), deck(25, 7.7, 28.6, 17, M),
  ...along(8, 0, 7.7, [[2.6, 5.4]], up), ...along(22.4, 0, 7.7, [[0.3, 2.7], [4.4, 7.4]], up),
  ...across(7.6, 8, 22.5, [[9.4, 12, pane], [13.4, 17, pane], [18.4, 21, pane]], up),
  cover(10.2, 5.2, 12.6, 6, M, LOW, '#8d99a3'), cover(17.6, 5.2, 20, 6, M, LOW, '#8d99a3'), cover(4, 9.4, 5, 11.2, M),
  ramp(0.4, 14, 2.4, 20, F, M, '-y', 'grey'), ramp(26.8, 17, 28.7, 23, F, M, '-y', 'grey'), ramp(22.5, 0.5, 28.5, 2.5, F, M, '-x', 'grey'),
  /* ---------- the crane walk ---------- */
  deck(6.2, 12.3, 26.8, 14.1, C), ramp(6.2, 14.1, 8, 17.9, M, C, '-y', 'grey'), ramp(25, 8.5, 26.8, 12.3, M, C, 'y', 'grey'),
  /* ---------- what there is to pull ---------- */
  at('lever', 15.4, 6.9, { z: M, pulls: 'sorter' }), at('lever', 25.9, 17.7, { z: F, pulls: 'sorter' }),
  at('lever', 21.4, 12.8, { z: C, pulls: 'load' }), at('lever', 14.6, 20.3, { z: F, pulls: 'load' }),
  /* ---------- what there is to throw. They stand where the scales, sacks and cans of the real thing will ---------- */
  at('vending', 7.3, 0.55, { z: M }), loose('table', 6.4, 6.8, M), loose('trash', 0.6, 6.9, M),
  loose('mailbox', 7.3, 1.2, F), loose('trash', 0.6, 3.9, F),
  loose('mailbox', 9.3, 3.8, F), loose('mailbox', 17.6, 1, F), loose('table', 16.8, 7, F),
  loose('mailbox', 25.4, 5.6, F), loose('table', 22.4, 7, F), loose('trash', 33.1, 7.2, F),
  loose('barrel', 1, 21.6, F), loose('barrel', 1.9, 10.6, F), loose('cone', 4.2, 12.9, F), loose('trash', 7.2, 22.4, F),
  loose('mailbox', 9.4, 12.6, F), loose('cone', 15.6, 20.2, F), loose('cone', 19.6, 23, F), loose('mailbox', 25.8, 10, F), loose('trash', 12.4, 23.2, F),
  loose('barrel', 33.1, 17.4, F), loose('trash', 28, 19.4, F), loose('cone', 28.6, 13, F),
  loose('cone', 28.2, 27.7, G), loose('trash', 8.9, 28, G), loose('barrel', 23.9, 28.1, G), loose('mailbox', 6.4, 25, F), loose('mailbox', 21.2, 26.6, F),
  loose('trash', 27.9, 9, M),
];

export const DEADLETTER_GIGS: Gigs = {
  cargo: { name: 'load', ...LOAD, z: C - 1.95, hurts: 130, lies: 7 },
  lifts: [{ at: [LIFT.x, LIFT.y, F + 0.2], to: [LIFT.x, LIFT.y + 2.1, M] }],
};
/** Drains. What goes down one comes up another. */
export const DEADLETTER_HOLES: readonly Spot[] = [[9.4, 20.2, F], [28.4, 21.8, F], [18.6, 26.6, G]];
/**
 * Twenty places to arrive, two to a room at the most. Chosen by hand out of the ones that see least of each other
 * (`npm run arrivals`), then checked by `npm test`: room to stand, a way out on foot, nothing on top of a platform.
 */
export const DEADLETTER_SPAWNS: readonly Spot[] = [
  [3.4, 2.4, F], [30, 20.6, F], [2.4, 27, G], [29, 1.2, F], [27, 6, M], [2, 13.2, F], [30.6, 27.8, G], [12.4, 1.4, F],
  [24, 23, F], [1.2, 5, M], [31.6, 9.4, F], [5.6, 22.8, F], [21.4, 2.4, M], [10, 27.5, G], [26, 15.2, M], [21.6, 1.2, F],
  [5, 12.6, M], [19.4, 25, G], [9.2, 6.9, F], [7.4, 18.6, M],
];
