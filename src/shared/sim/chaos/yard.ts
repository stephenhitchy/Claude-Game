import type { Gigs } from './gigs.ts';
import { across, along, block, floor, pit, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, leg, loose, type Placed, slab } from './things.ts';

/**
 * The Scrapyard, called the yard everywhere in the code. The top left corner of
 * it was the whole of it once: every kind of floor there is, close together, and
 * somebody left the wrecking ball going. Then they bought the land next door, and
 * put everything on it that nobody else wanted.
 *
 *        0        9       18  20        29      33 36
 *     0  [ office, tank  ] |  3 2 1 cars   TIRES  +
 *        scaffolding, 2.4  |        (magnet)      +--+
 *        containers       gate    cars            2  |
 *    12  ---- belt ------- |   | | |  dominoes       |
 *    14  EJECTOR  kennel   |  ===== belt ====> PRESS |
 *        seat      (dog)   [ platform 2.4 ]\stairs   |
 *    20  +-----+           [   on stilts  ]       +--+
 *              |==== THE BUS ====|  ==> SHREDDER  |
 *    26        |                 +----------------+
 *    28        +-----------------+
 */
const CAR = 0.95;
const PAINTS = ['#c9566b', '#4a8ad0', '#ffb13b', '#3f9f8c', '#8a7ac8', '#e8e0d0', '#d8705a', '#5a8f5a'];
/** This many cars, one on top of another. `y` stands them across. */
const cars = (x: number, y: number, n: number, way: 'x' | 'y' = 'x'): Placed => slab('deck', x, y, 0, way === 'x' ? 2.3 : 1.2, way === 'x' ? 1.2 : 2.3, n * CAR, { look: 'scrap', paint: PAINTS[Math.round(x * 3 + y * 5 + n) % PAINTS.length]! });
/** The same, but nobody checked. */
const wobbly = (x: number, y: number): Placed => slab('gate', x, y, 0, 1.2, 2.2, 3 * CAR, { look: 'scrap', paint: PAINTS[Math.round(x * 2 + y) % PAINTS.length]!, gives: { on: 'hit', hp: 26, lasts: 17, topples: [2.5, 0] } });
const PEN = { look: 'container', paint: '#c9566b', thick: 0.4, h: 2.2 } as const;
export const PRESSED = { x: 30.4, y: 15.2, w: 3, d: 2.8 } as const;
export const STILTS = { x0: 20.4, y0: 17.2, x1: 24.4, y1: 20.8, top: 2.4 } as const;
export const BUS = { x0: 9, y0: 22.4, x1: 18.4, y1: 25.4, deck: 0.22 } as const;
export const SHREDDER = { x0: 24.5, y0: 22.5, x1: 30.5, y1: 25 } as const;
export const DOGHOUSE = { x: 12.8, y: 17.4, chain: 4.2 } as const;
/** The tall one. It comes down across the gate a minute in, or whenever somebody has hit it enough. */
export const TOWER = { x: 19, y: 3.25, w: 2.3, d: 1.2, h: 6 * CAR } as const;
const SIDE = { look: 'bus', paint: '#ffc23b', thick: 0.24, h: 1.15, z: BUS.deck } as const;
const WINDOW: Partial<Placed> = { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } };
const seat = (x: number, y: number) => slab('deck', x, y, BUS.deck, 0.5, 0.95, 0.62, { look: 'bus', paint: '#3f8f7a' });

export const YARD: readonly Placed[] = [
  /* ---------- what was here first ---------- */
  at('bouncer', 2.9, 1),
  // The site office, its upstairs, and a tank nobody has checked.
  slab('deck', 11.5, 1.55, 0, 5, 2.7, 2.4, { look: 'office', paint: '#d8705a' }),
  slab('deck', 12.7, 1.05, 2.4, 2.4, 1.7, 1.3, { look: 'office', paint: '#e5a24d' }),
  slab('deck', 13.25, 0.85, 3.7, 1.3, 1.3, 1.2, { look: 'container', paint: '#5a8fd6' }),
  slab('ramp', 6.75, 1.5, 0, 4.5, 1.4, 0, { slope: { x: 2.4 / 4.5, y: 0 }, look: 'boards' }),
  slab('lift', 14.95, 1.7, 0, 1.7, 1.7, 0.25, { path: { z: 2.15, go: 2.2, wait: 1.6 } }),
  // Over everybody's head.
  slab('deck', 10.2, 5.05, 2.15, 1.5, 4.5, 0.25, { look: 'bridge' }),
  // Scaffolding, on four legs, for now.
  slab('scaffold', 10.2, 8.7, 2.15, 3.4, 2.8, 0.25, { stands: 'a', look: 'boards' }),
  leg(8.75, 7.55, 'a'),
  leg(11.65, 7.55, 'a'),
  leg(8.75, 9.85, 'a'),
  leg(11.65, 9.85, 'a'),
  slab('ramp', 6.75, 8.9, 0, 3.5, 1.3, 0, { slope: { x: 2.4 / 3.5, y: 0 }, look: 'stairs' }),
  // Something to climb: a car, a container, and the one on top of that.
  at('car', 13.55, 8.6),
  slab('deck', 15.95, 8.3, 0, 1.9, 4.4, 2.1, { look: 'container', paint: '#3f9f8c' }),
  slab('deck', 16.05, 7, 2.1, 1.6, 1.7, 1.25, { look: 'container', paint: '#c9566b' }),
  // A girder on a crane that somebody left running.
  slab('lift', 13.4, 11.7, 1.85, 2.4, 1.1, 0.2, { path: { x: -7.2, go: 4.2, wait: 1.2 }, look: 'beam' }),
  slab('deck', 3.2, 11.2, 0, 2.6, 1.9, 1.2, { look: 'container', paint: '#d9a441' }),
  // Goes to the skip, whatever is on it.
  slab('deck', 9.6, 12.5, 0, 9, 0.9, 0.26, { look: 'belt', belt: { x: 3.4, y: 0 } }),
  at('dumpster', 15.7, 11.9),
  at('vending', 0.5, 8.3),
  at('lamp', 3.4, 4.5),
  at('lamp', 13.9, 4.5),
  at('hydrant', 1.5, 6.4),
  at('bench', 4.1, 7),
  at('vending', 9.6, 0.65, { z: 2.4 }),

  /* ---------- where it stops ---------- */
  pit(0, 20, 7.5, 28),
  pit(20.5, 26, 36, 28),
  pit(33.25, 20.5, 36, 26),
  pit(33.75, 0, 36, 5.5),

  /* ---------- the fence, which is cars ---------- */
  cars(19, 1.4, 2, 'y'),
  // Six of them, next to the gate, and nobody has ever checked. It says on the ground which way it goes.
  slab('gate', TOWER.x, TOWER.y, 0, TOWER.w, TOWER.d, TOWER.h, { look: 'scrap', paint: '#c9566b', gives: { on: 'hit', name: 'stack', hp: 80, after: 2.4, lasts: Infinity, topples: [0, TOWER.h], slow: 0.95, hurts: 120 } }),
  cars(19, 9.5, 2, 'y'),
  cars(19, 11.8, 1, 'y'),
  // Along the back, going down, for anybody who can count.
  cars(22.4, 0.9, 3),
  cars(24.7, 0.9, 2),
  cars(27, 0.9, 1),
  // In the way.
  cars(22.7, 4.3, 1),
  cars(25, 4.3, 2),
  cars(20.5, 2.3, 1, 'y'),
  cars(29, 7.6, 2, 'y'),
  cars(30.9, 6.3, 1),
  cars(34.6, 7.4, 3, 'y'),
  cars(34.6, 9.7, 2, 'y'),
  cars(34.6, 12, 1, 'y'),
  // Hit the first one.
  wobbly(22, 11.6),
  wobbly(24.4, 11.6),
  wobbly(26.8, 11.6),
  // Off a digger, off a tractor, and off something nobody has identified.
  slab('deck', 31.6, 2.6, 0, 3.6, 3.6, 0.55, { look: 'tires', round: true, spring: 9 }),
  slab('deck', 31.6, 2.6, 0.55, 2, 2, 0.5, { look: 'tires', round: true, spring: 12.5 }),

  /* ---------- the press ---------- */
  slab('deck', 25.5, 15.2, 0, 8.4, 1.2, 0.26, { look: 'belt', belt: { x: 3.2, y: 0 } }),
  ...along(28.7, 13.4, 17, [[14.5, 15.9]], PEN),
  ...across(13.6, 28.9, 32.3, [], PEN),
  ...along(32.1, 13.8, 17, [], PEN),

  /* ---------- the office, since the last office ---------- */
  floor(STILTS.x0, STILTS.y0, STILTS.x1, STILTS.y1, STILTS.top, 'bridge'),
  ...[[20.7, 17.5], [24.1, 17.5], [20.7, 20.5], [24.1, 20.5]].map(([x, y]) => block(x! - 0.15, y! - 0.15, x! + 0.15, y! + 0.15, 2.15, 'girder', '#e8703c')),
  ramp(24.4, 18.2, 28, 19.8, 0, 2.4, '-x', 'stairs'),
  block(20.5, 17.3, 22, 18.7, 3.4, 'office', '#4a8ad0', STILTS.top),
  at('lever', 23.7, 17.7, { z: STILTS.top, pulls: 'magnet' }),
  at('lever', 20.9, 7.3, { pulls: 'magnet' }),

  /* ---------- the dog's ---------- */
  slab('deck', 11.2, 15, 0, 1.6, 1.5, 1.15, { look: 'kennel', paint: '#d8705a' }),
  cars(17.9, 15, 1, 'y'),
  cars(17.9, 17.4, 2, 'y'),
  cars(5.4, 14.7, 1),

  /* ---------- do not sit in it ---------- */
  slab('deck', 2.7, 17, 0, 2.6, 1.3, 0.6, { look: 'scrap', paint: '#e8485e' }),
  slab('deck', 2.5, 17, 0.6, 0.95, 0.95, 0.14, { look: 'ejector' }),

  /* ---------- the bus ---------- */
  floor(BUS.x0, BUS.y0, BUS.x1, BUS.y1, BUS.deck, 'bus', { paint: '#6a6f8f' }),
  ...across(BUS.y0, BUS.x0, BUS.x1, [[9.6, 11.4, WINDOW], [12, 13.8, WINDOW], [15.4, 17, 'open']], SIDE),
  ...across(BUS.y1, BUS.x0, BUS.x1, [[9.6, 11.4, WINDOW], [12, 13.8, WINDOW], [14.4, 16.2, WINDOW]], { ...SIDE, h: 0.8 }),
  ...along(BUS.x0, BUS.y0, BUS.y1, [[23.3, 24.5]], SIDE),
  ...along(BUS.x1, BUS.y0, BUS.y1, [[22.8, 25, WINDOW]], SIDE),
  ...[10.8, 12.6, 14.4].flatMap((x) => [seat(x, 23.05), seat(x, 24.75)]),
  at('lever', 17.5, 24.5, { z: BUS.deck, pulls: 'horn' }),

  /* ---------- the shredder ---------- */
  pit(SHREDDER.x0, SHREDDER.y0, SHREDDER.x1, SHREDDER.y1),
  slab('deck', 22, 23.7, 0, 5.2, 1.3, 0.26, { look: 'belt', belt: { x: 3, y: 0 } }),

  /* ---------- everything else ---------- */
  at('lamp', 20.6, 9.6),
  at('lamp', 32.6, 11.4),
  at('lamp', 8, 21.4),
  at('lamp', 19.4, 21.6),
  at('lamp', 31.8, 21),
  at('hydrant', 7.4, 16.6),
  at('car', 23.4, 7.7),
  at('sign', 28.4, 5.2, { text: 'PIZZA' }),
  at('dumpster', 30.2, 11.2),
  loose('trash', 4.75, 3.2),
  loose('trash', 12.3, 11.2),
  loose('cone', 7.6, 6.4),
  loose('cone', 13.6, 6.6),
  loose('mailbox', 17.2, 3.4),
  loose('table', 10.9, 2.1, 2.4),
  loose('trash', 13, 2.4, 2.4),
  loose('cone', 11.4, 8, 2.4),
  loose('mailbox', 15.7, 9.9, 2.1),
  // What the magnet is for.
  loose('mailbox', 25.4, 8.2),
  loose('mailbox', 26.8, 9.3),
  loose('trash', 26.6, 7.4),
  loose('trash', 24.6, 9.4),
  loose('barrel', 31.4, 8.6),
  loose('barrel', 21.4, 13.6),
  loose('barrel', 25.8, 20.9),
  loose('barrel', 34.6, 12, CAR),
  loose('trash', 14.6, 20.6),
  loose('cone', 15.4, 14.2),
  loose('cone', 5, 18.6),
  loose('mailbox', 19.4, 19.4),
  loose('trash', 29.6, 20.8),
  loose('cone', 32.2, 24.4),
  loose('crate', 24.7, 0.9, 2 * CAR),
  // What is left of the tall one, once it is lying down: a wall where the gate was, a way up on to everything beside it, and a gap where it stood.
  slab('gate', TOWER.x, TOWER.y + TOWER.d / 2 + 2.3, 0, TOWER.w, 4.6, 1.2, { look: 'scrap', paint: '#c9566b', gives: { on: 'fallen', name: 'stack', lasts: Infinity } }),
  // Somebody sold them this.
  at('loo', 12.9, 14.7),
];

export const YARD_GIGS: Gigs = {
  ball: { x: 5.2, y: 5.9, rope: 7.4, way: 'x' },
  press: { ...PRESSED, every: 9, from: 0, out: [30.4, 18, 0], v: [2.2, 8.5, 9], feed: [22.4, 15.2, 0.26] },
  dog: { x: DOGHOUSE.x, y: DOGHOUSE.y, chain: DOGHOUSE.chain, kennel: [11.3, 16.5] },
  magnet: { name: 'magnet', way: [[25.8, 8.4], [30.4, 15.2]], z: 3.7, r: 2.1 },
  // A minute in. Rounds are not long enough for there to be a next time.
  clock: [{ name: 'magnet', every: 31, from: 12 }, { name: 'stack', every: 900, from: 840 }],
  spinners: [
    { x: 26, y: 23.75, z: -0.75, r: 1.25, arms: 6, pace: 4, look: 'teeth' },
    { x: 29, y: 23.75, z: -0.75, r: 1.25, arms: 6, pace: -4, look: 'teeth' },
  ],
  // It works. It is the only thing on that car that does.
  passages: [{ at: [2.5, 17, 0.7], r: 0.42, to: [2.5, 17, 1], v: [11, -17, 16], look: 'ejector' }],
  rides: [
    // From the tank, over the lot, to the tires.
    { a: [14.3, 1.2, 3.7], b: [29.2, 3.4, 0.1], secs: 2.9, sag: 0.3, look: 'wire', once: true },
    // Over the dog. It has noticed.
    { a: [20.3, 19.6, 2.4], b: [8.4, 14.2, 0], secs: 2.1, sag: 0.3, look: 'wire', once: true },
  ],
};
export const YARD_HOLES: readonly Spot[] = [[7.4, 5.6], [13, 10.4], [21.4, 9], [30.4, 19.4], [16.6, 20.6]];
export const YARD_SPAWNS: readonly Spot[] = [
  [4.4, 3.8], [16.8, 5], [9.3, 2.2, 2.4], [1.2, 11.9], [11, 9.2, 2.4], [15.9, 9.4, 2.1], [6.2, 10.9], [12.6, 6.8], [1.6, 8], [13.3, 2.35, 2.4], [7.4, 4.3], [17.4, 11.2],
  [22.6, 6], [31.8, 9.8], [27.8, 3], [33.4, 14.6], [22.8, 19.8, 2.4], [19.6, 14.2], [31, 20.2], [16.8, 23.9, 0.22], [2.6, 14.6], [22, 21.8], [32, 23.4], [25, 0.9, 1.9],
];
