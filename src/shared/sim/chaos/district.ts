import type { Spot } from './maps.ts';
import type { Gigs } from './gigs.ts';
import { block, floor, pit, ramp, rotten, T } from './build.ts';
import { at, LAYOUT, leg, loose, type Placed, slab } from './things.ts';

/**
 * The Roost District: where everything goes. What it looks like is sculpted
 * from this list (scripts/models/district.ts). It grows out of The Strip
 * the way The Strip grew out of the corner, at the same coordinates.
 *
 *        0         10        17            30        40
 *     0  shops, The Roost    casino        kitchen roof
 *     5  ============== the road, one bridge over it =====
 *    10  fountain            GARAGE        THE PERCH
 *        park                three floors  three steps up, and a sign
 *    21  ---------------------------------------------------
 *        plaza: stage,       container     building site
 *        dance floor         market
 *    32
 *
 * Three heights that matter: 1.2 is one jump up, 2.4 is upstairs, 4.8 is the
 * roof. Everything at 2.4 or higher has at least two ways up to it.
 */
const UP = 2.4;
const ROOF = 4.8;
/** In the middle of the dance floor, where the middle of the dance floor was. */
export const RECORD = { x: 8.6, y: 26, r: 2.3 } as const;
/** Down here, up there. */
export const SUBWAY = [[13.7, 30.3], [31, 10.2], [33.2, 21.4]] as const;
const pillar = (x: number, y: number, from = 0) => slab('deck', x, y, from, 0.5, 0.5, UP - T, { look: 'pillar' });

/** The corner keeps everything that is not in the way of the ramp. */
const CORNER = LAYOUT.filter((p) => p.kind !== 'dumpster' && !(p.kind === 'cone' && p.x > 16) && !(p.kind === 'mailbox' && p.x > 16) && !(p.kind === 'trash' && p.y > 12));

export const DISTRICT: readonly Placed[] = [
  ...CORNER,
  // Along the shops.
  at('planter', 19.7, 1.05),
  at('planter', 23.9, 1.05),
  at('lamp', 20.4, 4.5),
  at('hydrant', 25.2, 4.6),
  at('car', 22.6, 4.25),
  at('vending', 25.55, 0.45),
  at('window', 27.35, 0, { z: 0.55, wall: 'y', glass: [1.18, 2.1, 0.9] }),
  loose('trash', 18.3, 0.75),
  loose('table', 26.9, 1.7),

  // The kitchen: a flat roof with stairs up from the diner, and a bridge over the traffic.
  block(31, 0.1, 38.4, 4.6, UP, 'office', '#a8597a'),
  ramp(27.4, 3, 31, 4.4, 0, UP, 'x', 'stairs'),
  floor(35.8, 4.6, 37.6, 8.8, UP, 'bridge'),
  floor(35.8, 8.8, 37.6, 12, UP, 'bridge'),
  at('vending', 31.7, 0.7, { z: UP }),
  loose('table', 33.6, 1.4, UP),
  loose('table', 36.4, 2.6, UP),
  loose('trash', 38, 0.6, UP),

  // The park, and what the city calls a plaza.
  at('fountain', 7.2, 16.7),
  at('bench', 3.6, 14.4),
  at('bench', 7.2, 19.3),
  at('tree', 14.2, 16.9),
  at('tree', 3.2, 18.6),
  at('tree', 11.7, 18.9),
  at('lamp', 5, 13.4),
  at('lamp', 9.6, 13.4),
  at('planter', 1.7, 13.35),
  loose('trash', 9.4, 19.2),
  // The record. It has been playing since they opened, and there is a lever for people who like it faster.
  slab('gate', RECORD.x, RECORD.y, 0, RECORD.r * 2, RECORD.r * 2, 0.14, { look: 'tile', paint: '#1a1430', round: true, turns: 0.75, gives: { on: 'pull', name: 'faster', after: 0.4, lasts: 6 }, opens: { turns: 3.9 } }),
  at('lever', 1.2, 24.2, { z: 1.2, pulls: 'faster' }),
  // It is only held up by the one string.
  at('lever', 0.7, 28.6, { z: 1.2, pulls: 'disco' }),
  // A stage along the wall, a floor to dance on, and somewhere to watch from.
  block(0, 22.6, 3.4, 30, 1.2, 'boards', '#7c4fd0'),
  at('speaker', 2.7, 23.3, { z: 1.2 }),
  at('speaker', 2.7, 29.4, { z: 1.2 }),
  at('ticket', 11.7, 12.9),
  at('lamp', 4.6, 21.6),
  at('lamp', 4.6, 30.8),
  at('lamp', 12.6, 30.8),
  at('planter', 8.6, 21.7),
  at('planter', 8.6, 30.6),
  at('bench', 13.7, 28.4),
  at('vending', 0.5, 21.8),
  loose('table', 6.2, 22.8),
  loose('table', 11.6, 23.2),
  loose('table', 11.9, 29.3),
  loose('trash', 5.2, 29.6),
  loose('cone', 1.6, 26.4, 1.2),
  loose('mailbox', 15.2, 21.6),

  // The garage. Ground floor: cars and pillars.
  pillar(17.4, 13.4), pillar(21.2, 13.4), pillar(17.4, 20.2), pillar(21.2, 17.9),
  pillar(26.3, 13.4), pillar(29.6, 11), pillar(26.3, 17.9), pillar(29.6, 20.2),
  at('car', 19.3, 19),
  at('car', 28, 15.6),
  at('dumpster', 20.2, 11.4),
  loose('cone', 24, 11.6),
  loose('cone', 21.6, 20),
  loose('trash', 28.9, 12.2),
  // First floor, round a hole with a lift in it.
  floor(17, 10.6, 21.5, 15.6, UP, 'parking'),
  floor(17, 15.6, 21.5, 20.6, UP, 'parking'),
  floor(26, 10.6, 30, 15.6, UP, 'parking'),
  floor(26, 15.6, 30, 20.6, UP, 'parking'),
  floor(21.5, 10.6, 26, 13.6, UP, 'parking'),
  floor(21.5, 17.6, 26, 20.6, UP, 'parking'),
  slab('lift', 23.75, 15.6, 0, 3.4, 3, T, { path: { z: ROOF - T, go: 3.6, wait: 1.8 } }),
  pillar(17.4, 11, UP), pillar(21.2, 13.2, UP), pillar(26.3, 13.2, UP), pillar(29.6, 11, UP), pillar(29.6, 15.6, UP), pillar(29.6, 20.2, UP),
  at('car', 28.1, 11.9, { z: UP }),
  at('car', 28.1, 18.1, { z: UP }),
  at('vending', 21, 15.2, { z: UP }),
  loose('cone', 19, 19.4, UP),
  loose('trash', 24, 11.4, UP),
  // The roof, over half of it.
  floor(17, 10.6, 21.5, 13.6, ROOF, 'parking'),
  floor(21.5, 10.6, 26, 13.6, ROOF, 'parking'),
  floor(26, 10.6, 30, 15.6, ROOF, 'parking'),
  floor(26, 15.6, 30, 20.6, ROOF, 'parking'),
  at('car', 23.6, 11.5, { z: ROOF }),
  at('car', 28.3, 19.6, { z: ROOF }),
  loose('mailbox', 18.2, 11.4, ROOF),
  loose('cone', 26.8, 16.6, ROOF),
  // Ways up: from the street, from the market, from the Perch, and then two more to the roof.
  ramp(12.4, 10.8, 17, 12.4, 0, UP, 'x'),
  ramp(17.4, 20.6, 22, 22.2, 0, UP, 'x'),
  floor(22, 20.6, 24, 22.2, UP, 'parking'),
  ramp(30, 15.4, 31.5, 19.4, 0, UP, '-y', 'stairs'),
  floor(30, 13.4, 31.5, 15.4, UP, 'parking'),
  ramp(21.5, 18.9, 26, 20.4, UP, ROOF, 'x'),
  ramp(17.2, 13.6, 18.8, 17.2, UP, ROOF, '-y', 'stairs'),

  // The Perch: three big steps, a sign you can see from everywhere, and nowhere to hide.
  block(33, 12, 40, 20.4, 1.2, 'stone', '#8a6fb8'),
  block(34.8, 12, 40, 18.9, UP, 'stone', '#9a7cc8', 1.2),
  block(36.2, 13.4, 40, 17.2, ROOF, 'stone', '#b08ae0', UP),
  ramp(35, 17.2, 38.6, 18.6, UP, ROOF, 'x', 'stairs'),
  floor(30, 14, 36.2, 15.6, ROOF, 'bridge'),
  slab('deck', 38.1, 13.6, ROOF, 3.6, 0.35, 2.4, { look: 'billboard' }),
  loose('trash', 39.4, 12.6, UP),
  loose('cone', 33.7, 19.6, 1.2),
  loose('table', 33.8, 13, 1.2),

  // The container market. Every step is a jump, every gap is a longer one.
  block(15.6, 24.6, 18.4, 27.4, 1.2, 'container', '#d9a441'),
  block(18.4, 25.2, 22.8, 27.4, UP, 'container', '#3f9f8c'),
  block(24, 24.4, 28.8, 26.8, UP, 'container', '#c9566b'),
  block(25.2, 24.6, 27.4, 26.4, 3.6, 'container', '#5a8fd6', UP),
  ramp(27.4, 26.8, 28.8, 30.4, 0, UP, '-y', 'stairs'),
  slab('lift', 30.2, 25.6, UP - T, 2.2, 1.2, T, { path: { x: 3.2, go: 2.6, wait: 1.4 }, look: 'beam' }),
  at('truck', 21, 30.4),
  at('vending', 24.4, 28.6),
  at('lamp', 16.6, 29.8),
  at('lamp', 26, 29.8),
  at('hydrant', 24, 23.2),
  loose('table', 18.8, 28.8),
  loose('table', 22.8, 28.4),
  loose('trash', 17, 23.2),
  loose('mailbox', 29.9, 28.4),

  // The building site. The floor is up to you, and so are its legs.
  slab('scaffold', 36.9, 26.4, UP - T, 4.2, 4, T, { stands: 'site', look: 'boards' }),
  leg(35.1, 24.7, 'site'), leg(38.7, 24.7, 'site'), leg(35.1, 28.1, 'site'), leg(38.7, 28.1, 'site'),
  ramp(31, 28.8, 34.8, 30.2, 0, UP, 'x'),
  floor(34.8, 28.4, 36.4, 30.2, UP, 'boards'),
  // The corner of the site has gone. So have the boards that were over it, now and then.
  pit(36.4, 28.6, 40, 32),
  pit(33.6, 30.4, 36.4, 32),
  { ...rotten(36.4, 28.4, 38.9, 30.2, { after: 0.5, lasts: 6 }, UP) },
  floor(38.7, 24.6, 39.9, 28.4, UP, 'boards'),
  ramp(38.4, 20.4, 39.8, 24.4, 1.2, UP, 'y'),
  at('dumpster', 32.6, 22),
  at('lamp', 32.2, 31.2),
  loose('cone', 33.6, 27.4),
  loose('trash', 35.8, 22.6),
  loose('cone', 36.4, 27, UP),
];

export const DISTRICT_GIGS: Gigs = {
  bass: { x: 8.6, y: 26, r: 6 },
  valet: { x: 16.5, y: 12, z: 5.1, vx: -11, vy: 9.5, vz: 3 },
  // You can see it from the whole street. You can feel it from about here.
  spinners: [{ x: 38.1, y: 15.4, z: ROOF + 0.45, r: 1.9, arms: 2, pace: 0.8, boost: 3.4, every: 12, lasts: 5, from: 3, look: 'signpost' }],
  // One pull, one ball, one way out.
  boulder: { name: 'disco', what: 'discoball', pace: 8.4, way: [[1.2, 26.4, 1.2], [3.5, 26.4, 1.2], [4.5, 26.4, 0], [14.2, 26.4, 0], [14.2, 31.6, 0], [14.2, 34, -4]] },
  passages: SUBWAY.map(([x, y], i) => {
    const [a, b] = SUBWAY[(i + 1) % SUBWAY.length]!;
    return { at: [x, y, 0], r: 0.6, to: [a + 0.2, b + (i === 2 ? -1.1 : 1.1), 0], v: [0, i === 2 ? -4 : 4, 6], look: 'hatch' };
  }),
  rides: [
    { a: [36.7, 17, ROOF + 0.5], b: [32, 24.6, 0.9], secs: 1.9, sag: 0.3, look: 'wire', once: true },
    { a: [17.6, 13.2, ROOF + 0.5], b: [9.4, 21.4, 0.9], secs: 2.3, sag: 0.4, look: 'wire', once: true },
    { a: [29.4, 20.2, ROOF + 0.5], b: [19.6, 26.4, UP + 0.6], secs: 2.1, sag: 0.4, look: 'wire', once: true },
  ],
};
/** All over, on every floor, and none of them looking down at another. */
export const DISTRICT_SPAWNS: readonly Spot[] = [
  [4.4, 3.4], [17, 2], [8.4, 2.6], [22, 2.4], [33, 3.6, UP], [28.6, 9.7], [2, 16.6], [10.4, 15], [15.4, 19], [6, 24.4], [11.4, 27.4], [1.4, 27.6, 1.2], [23.4, 21.4, UP], [19.4, 14.4, UP], [27.6, 16.8, UP],
  [24.4, 12.8, ROOF], [33.6, 17, 1.2], [38.6, 11, 0], [20.6, 26.3, UP], [20, 23.4], [30.4, 31], [33.6, 25.4], [32.6, 24.2], [11.2, 31],
];
/** Fewer than there is room for. With twice as many, nobody was ever knocked out. */
export const DISTRICT_FOOD: readonly Spot[] = [
  [7.6, 1.9], [21, 2.6], [34.6, 2.4, UP], [13.4, 21.4], [1.4, 24.8, 1.2], [20.4, 11.4, UP], [31.8, 10.4], [38.4, 15.6, ROOF], [26.6, 28.4],
];
