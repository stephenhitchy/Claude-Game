import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, ramp, rotten } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * Fool's Gold: a mine that has never paid. Four carts go round a hole that
 * nobody has found the bottom of and in under the terrace, where there is not
 * room for you as well. Three floors on the left, one and a bit on the right,
 * and a cave in the middle of the rock that somebody has bricked up.
 *
 *        0      6  9          20  24.4    32   36
 *     0  LEDGE, 4.8 ----------cage====\ ramp | ROCK 2.4
 *     3  ramp |T|   ============+ | POWDER   |
 *     8  TERR.|U|   belt >>>>   | |---------(  )  <- a round one, boarded over
 *    11  ACE, |N|   +-------+   | |
 *        2.4  |N|   | HOLE  |   | | GROTTO   | ROCK
 *    18       |E|   +-------+   | | (walled) | 1.2
 *    20  -----+L+===============+ +----------+
 *    22    ramp   ASSAY OFFICE  lever        +--
 *    25  +-----   roof, 2.6  +-----+   (nothing)
 *    28  (nothing)
 */
export const HOLE = { x0: 14, y0: 11, x1: 22, y1: 18 } as const;
export const SHAFT = { x: 30, y: 8.5, r: 2.25 } as const;
export const LEDGE = 4.8;
export const TERRACE = 2.4;
export const ROOF = 2.6;
export const TRACK = { x0: 7.5, y0: 4.7, x1: 24.4, y1: 20.2 } as const;
const [LONG, DEEP] = [TRACK.x1 - TRACK.x0, TRACK.y1 - TRACK.y0];
const PACE = 6;
const CARTS = ['#d9a441', '#c9566b', '#3f9f8c', '#8a7ac8'];
const cart = (n: number) => slab('lift', TRACK.x0, TRACK.y0, 0.1, 1.3, 1.3, 0.85, { look: 'cart', paint: CARTS[n]!, path: { loop: [[0, 0], [LONG, 0], [LONG, DEEP], [0, DEEP]], pace: PACE, from: (n / CARTS.length) * ((LONG + DEEP) * 2 / PACE), go: 1, wait: 0 } });
const ROCK = '#7a5a48';
const STONE = { look: 'rock', paint: '#6f5246', thick: 0.6 } as const;
const PLANKED = { look: 'shack', paint: '#8a5a3a', thick: 0.25 } as const;
/** Somebody bricked it up. Somebody else has been at it with a spoon. */
const bricked = (from: number, to: number): Gap => [from, to, { look: 'crack', paint: '#7a5a48', gives: { on: 'hit', hp: 38, lasts: 26 } }];
export const OFFICE = { x0: 10.5, y0: 22, x1: 17.5, y1: 26.5 } as const;

export const MINE: readonly Placed[] = [
  cart(0),
  cart(1),
  cart(2),
  cart(3),
  /* ---------- where there is no floor ---------- */
  pit(HOLE.x0, HOLE.y0, HOLE.x1, HOLE.y1),
  slab('deck', SHAFT.x, SHAFT.y, 0, SHAFT.r * 2, SHAFT.r * 2, 0.01, { look: 'pit', pit: true, round: true }),
  pit(30, 21.5, 36, 28),
  pit(19, 25.5, 24.5, 28),
  pit(0, 22, 2.5, 28),
  pit(2.5, 25.5, 8, 28),
  // Two ways over it. One of them stays still.
  slab('deck', 16.8, 14.5, 0, 1.5, 7.6, 0.14, { look: 'bridge' }),
  slab('lift', 20.2, 11.9, 0.07, 1.6, 1.6, 0.2, { look: 'beam', path: { y: 5.2, go: 2.9, wait: 1 } }),
  rotten(27.6, 7.9, 29.2, 9.1, { lasts: 9 }),
  rotten(29.2, 7.9, 30.8, 9.1, { lasts: 9 }),
  rotten(30.8, 7.9, 32.4, 9.1, { lasts: 9 }),

  /* ---------- the left-hand side, one thing on top of another ---------- */
  block(0.2, 0.2, 20, 3, LEDGE, 'rock', ROCK),
  block(0.2, 3, 6, 20, TERRACE, 'rock', ROCK),
  // Under here is the tunnel. The carts fit it exactly.
  floor(6, 3, 9, 11.5, TERRACE, 'boards'),
  rotten(6, 11.5, 9, 13, { lasts: 8 }, TERRACE),
  rotten(6, 13, 9, 14.5, { lasts: 8 }, TERRACE),
  floor(6, 14.5, 9, 20, TERRACE, 'boards'),
  ...[6.6, 11.2, 14.5, 19.7].map((y) => block(8.7, y, 9, y + 0.3, TERRACE - 0.25, 'pillar', '#8a5a38')),
  ramp(0.3, 3, 2.3, 8, TERRACE, LEDGE, '-y'),
  ramp(3, 20, 5.4, 24.5, 0, TERRACE, '-y'),
  // Air from the bottom, which is warm, and worries people.
  slab('deck', 11.4, 7, 0, 1.7, 1.7, 0.03, { look: 'grate', gust: { up: 5.4, every: 9, lasts: 1.7, from: 3 } }),
  slab('deck', 27.6, 22.6, 0, 1.7, 1.7, 0.03, { look: 'grate', gust: { up: 4.4, every: 9, lasts: 1.7, from: 7.5 } }),

  /* ---------- the back, and what it goes round to ---------- */
  slab('lift', 21.3, 1.6, 0, 2, 2, 0.25, { path: { z: LEDGE - 0.25, go: 2.5, wait: 1.5 } }),
  floor(22.5, 0.3, 27.5, 2.1, LEDGE, 'boards'),
  ramp(27.5, 0.3, 32.2, 1.8, TERRACE, LEDGE, '-x'),
  block(32.2, 0.2, 35.8, 4.4, TERRACE, 'rock', '#8a6650'),
  ramp(33.8, 4.4, 35.8, 8.9, 0, TERRACE, '-y'),
  // The powder store. The door is so that you can see how much there is.
  ...along(26.1, 0.2, 5.6, [[3, 4.5, 'door']], STONE),
  ...across(5.6, 26.4, 32.2, [bricked(28, 29.8)], STONE),
  block(32.6, 11.5, 35.8, 21.2, 1.2, 'rock', ROCK),

  /* ---------- the grotto ---------- */
  ...along(26.2, 12.7, 20.3, [bricked(15.4, 17.4)], STONE),
  ...across(13, 26.5, 32.6, [], STONE),
  ...across(20, 26.5, 32.6, [], STONE),
  ...along(32.3, 13.3, 19.7, [[14.4, 16.2]], STONE),

  /* ---------- where they weigh it, and tell you that it is not ---------- */
  ...across(OFFICE.y0, OFFICE.x0, OFFICE.x1, [[13, 14.5, 'door']], PLANKED),
  ...across(OFFICE.y1, OFFICE.x0, OFFICE.x1, [[11.8, 13.2, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 15 } }]], PLANKED),
  ...along(OFFICE.x0, OFFICE.y0 + 0.12, OFFICE.y1 - 0.12, [], PLANKED),
  ...along(OFFICE.x1, OFFICE.y0 + 0.12, OFFICE.y1 - 0.12, [[23.5, 25, 'door']], PLANKED),
  floor(10.2, 21.7, 17.8, 26.8, ROOF, 'tin'),
  ramp(8.3, 22.2, 10.2, 27, 0, ROOF, '-y'),
  // Sorting. It goes to the hole, or near enough to roll.
  slab('deck', 16, 8.7, 0, 11, 1.2, 0.14, { look: 'belt', belt: { x: 3.6, y: 0 } }),

  at('lever', 20.4, 23.4, { pulls: 'blast' }),
  at('ore', 8.4, 0.75, { z: LEDGE }),
  at('ore', 1.1, 14.4, { z: TERRACE }),
  at('ore', 17.4, 3.55),
  at('ore', 34.6, 12.1, { z: 1.2 }),
  at('ore', 29.4, 13.9),
  at('ore', 34.7, 0.8, { z: TERRACE }),
  at('lamp', 10, 3.8),
  at('lamp', 12.6, 10),
  at('lamp', 23, 9.9),
  at('lamp', 13, 18.7),
  at('lamp', 22.9, 18.7),
  at('lamp', 25.6, 11.6),
  at('lamp', 33.2, 9.6),
  at('lamp', 27.4, 19),
  at('lamp', 35.2, 20.6, { z: 1.2 }),
  at('lamp', 18.6, 22),
  at('lamp', 9.3, 21.6),
  at('lamp', 5.5, 0.8, { z: LEDGE }),
  at('lamp', 15.4, 0.8, { z: LEDGE }),
  at('lamp', 5.4, 9.4, { z: TERRACE }),
  at('lamp', 0.8, 19.3, { z: TERRACE }),
  at('vending', 25.4, 0.5),
  at('bench', 11.4, 16),
  at('dumpster', 27.6, 27.2),

  // Somebody has been stock-taking.
  loose('barrel', 30.8, 3.2),
  loose('barrel', 31.2, 4.4),
  loose('barrel', 30, 4.3),
  loose('barrel', 28, 3),
  loose('barrel', 12, 13.2),
  loose('barrel', 24, 22.4),
  loose('barrel', 11.4, 23.2),
  loose('barrel', 18.4, 1.6, LEDGE),
  loose('barrel', 3.4, 17.6, TERRACE),
  loose('barrel', 34, 18.4, 1.2),
  loose('barrel', 24.6, 1.2, LEDGE),
  loose('trash', 23, 6.6),
  loose('trash', 6.4, 23),
  loose('trash', 2, 12, TERRACE),
  loose('trash', 32.9, 10.2),
  loose('cone', 13.2, 10.2),
  loose('cone', 26.4, 11.4),
  loose('cone', 18.6, 27),
  loose('table', 15.8, 24.6),
  loose('table', 12.2, 25, ROOF),
  loose('toaster', 16.6, 22.9),
  loose('mailbox', 9.6, 17.4),
  loose('mailbox', 26.6, 25.4),
  loose('table', 28.8, 26),
];
export const MINE_GIGS: Gigs = {
  carts: [0, 1, 2, 3],
  cavein: { r: 3.2, high: 9 },
  // It says DO NOT, and then the rest of it is missing.
  charges: [{ name: 'blast', x: 26.2, y: 16.4, z: 0.4, r: 2.8, power: 60 }, { name: 'blast', x: 29, y: 5.6, z: 0.4, r: 1.9, power: 50 }],
  gas: { from: [[29, 17.6], [11.6, 19], [33, 10.4], [14, 24.6]], every: 16, lasts: 15, r: 1.6 },
  passages: [
    // Everything from the ledge used to go down here. It still can.
    { at: [12, 1.5, LEDGE], r: 0.7, to: [12.2, 5.9, 0.4], v: [3, 9, 5], look: 'chute' },
    { at: [28.2, 18.7, 0], r: 0.6, to: [2.2, 10.6, TERRACE], v: [4, 3, 4], look: 'hatch' },
  ],
  // The bucket line. There is no bucket.
  rides: [{ a: [18.8, 2.3, LEDGE + 0.4], b: [26.4, 23.4, 1.3], secs: 2.5, sag: 0.3, look: 'wire', once: true }],
};
export const MINE_HOLES: readonly Spot[] = [[11, 9.9], [23.6, 24.4], [24.9, 8.4], [5.8, 17.4, TERRACE]];
export const MINE_SPAWNS: readonly Spot[] = [
  [13, 6.1], [4, 5.6, TERRACE], [4.6, 15.6, TERRACE], [10.6, 11.4], [10.8, 14], [23.2, 13], [23.2, 16.4], [6.6, 1.6, LEDGE], [25.6, 1.4, LEDGE], [33.8, 2.6, TERRACE], [28.6, 11.6], [34.6, 16, 1.2], [30.6, 18], [12.4, 23.2], [14.4, 25.6, ROOF], [22.6, 22.6], [25.4, 25.6], [7, 21.8], [18.6, 9.9], [31.6, 11.4],
];
export const MINE_FOOD: readonly Spot[] = [[16.8, 14.5, 0.14], [2.6, 1.6, LEDGE], [4.8, 12.6, TERRACE], [29.2, 2.8], [34.8, 19.4, 1.2], [16.4, 25.6], [28, 24.6], [11, 26, ROOF], [10.4, 19]];
