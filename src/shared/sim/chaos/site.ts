import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, ramp, rotten } from './build.ts';
import type { Spot } from './maps.ts';
import { at, leg, loose, type Placed, slab } from './things.ts';

/**
 * The Building Site: they dug all the way round it before anybody told them to
 * stop. At the back, three floors of an office block with the floors half in.
 * At the front, a show home, in which everything is plasterboard, the walls
 * most of all.
 *
 *        0       5      10     14.5   19        27    34
 *     0  TOP 7.2 == 4.8 == beam ==stairs         +
 *        4.8     hole    beam      dumper goes  .+--+
 *     6  2.4   [ lift ]            round  MIXER  .   |  scaffold 2.4, 4.8
 *        4.8 beam  2.4    (ball)   and cement    .
 *    12  +--------------+          round again      |
 *        stairs  loos    DIGGER                     |
 *    15  -----------+~~~+--------- SHOW HOME -------+
 *        pipes      |   |   lounge | kitchen        |
 *    20  --+  loos  | = |  ---stud walls---      +--+
 *          |        |   |   bed    | bath        |
 *    28    +--------+   +------------------------+
 */
const ONE = 2.4;
const TWO = 4.8;
export const TOP = 7.2;
const GREY = '#a9a6b8';
export const TRENCH = { x0: 15, y0: 15, x1: 17.5, y1: 28 } as const;
export const HOME = { x0: 18.6, y0: 14.4, x1: 29.8, y1: 23 } as const;
export const MIXER = { x: 23.6, y: 8.6, r: 1.6, top: 0.8 } as const;
/** Two sheets of paper with some chalk between them. */
const STUD: Partial<Placed> = { look: 'stud', gives: { on: 'hit', hp: 13, lasts: 18 } };
const PLASTER = { look: 'stud', paint: '#efe6d8', thick: 0.22, h: 2 } as const;
/** Nothing in it holds anything up. */
const sheets = (from: number, to: number, gaps: readonly Gap[] = []): Gap[] => {
  const out: Gap[] = [];
  let a = from;
  for (const [g0, g1, what] of [...gaps, [to, to] as Gap]) {
    const n = Math.max(1, Math.round((g0 - a) / 1.9));
    if (g0 - a > 0.1) for (let i = 0; i < n; i++) out.push([a + ((g0 - a) * i) / n, a + ((g0 - a) * (i + 1)) / n, STUD]);
    if (g1 > g0) out.push([g0, g1, what]);
    a = g1;
  }
  return out;
};
const post = (x: number, y: number, h: number) => block(x - 0.25, y - 0.25, x + 0.25, y + 0.25, h, 'slab', GREY);
const beam = (x0: number, y0: number, x1: number, y1: number, top: number) => floor(x0, y0, x1, y1, top, 'girder', { paint: '#e8703c' });
/** A concrete pipe on its side. You can go through it, over it, or into it by mistake. */
const pipe = (x: number, y: number, long: number, z = 0): Placed[] => [
  slab('deck', x - 0.7, y, z, 0.2, long, 1.35, { look: 'slab', paint: '#b8b2c4' }),
  slab('deck', x + 0.7, y, z, 0.2, long, 1.35, { look: 'slab', paint: '#b8b2c4' }),
  slab('deck', x, y, z + 1.35, 1.6, long, 0.22, { look: 'slab', paint: '#b8b2c4' }),
];

const loo = (x: number, y: number) => ({ x, y });
/** Three of them. They are all the same one. */
export const LOOS = [loo(8.6, 13.5), loo(6.3, 21.9), loo(25.6, 24.7)] as const;

export const SITE: readonly Placed[] = [
  pit(27, 0, 34, 3),
  pit(31, 3, 34, 6.4),
  pit(0, 23.4, 5.4, 28),
  pit(0, 19.6, 2.8, 23.4),
  pit(TRENCH.x0, TRENCH.y0, TRENCH.x1, TRENCH.y1),
  pit(27.6, 24.8, 34, 28),
  pit(31, 20.6, 34, 24.8),

  /* ---------- the office block ---------- */
  post(0.6, 6.4, ONE - 0.25), post(5, 12, ONE - 0.25), post(0.6, 12, ONE - 0.25), post(9.5, 6.2, ONE - 0.25), post(14.2, 6.4, TWO - 0.25), post(9.5, 12, ONE - 0.25), post(14.2, 3, ONE - 0.25),
  floor(0.3, 0.3, 9.7, 6.4, ONE, 'slab', { paint: GREY }),
  floor(0.3, 6.4, 5.2, 12.2, ONE, 'slab', { paint: GREY }),
  floor(5.2, 9.4, 9.7, 12.2, ONE, 'slab', { paint: GREY }),
  floor(9.7, 0.3, 14.5, 3.2, ONE, 'slab', { paint: GREY }),
  // Not in the drawings, and not for long.
  { ...rotten(5.2, 7.2, 9.7, 8.4, { after: 0.45, lasts: 7 }, ONE), look: 'rotten' },
  floor(0.3, 0.3, 5, 7, TWO, 'slab', { paint: GREY }),
  floor(5, 0.3, 9.7, 3.1, TWO, 'slab', { paint: GREY }),
  post(0.6, 11.9, TWO - 0.25), post(4.7, 6.7, TWO - 0.25), post(9.4, 2.9, TWO - 0.25),
  // Whoever was laying these went for lunch.
  beam(9.7, 0.4, 14.5, 1, TWO),
  beam(9.7, 2.5, 14.5, 3.1, TWO),
  beam(13.9, 3.1, 14.5, 6.7, TWO),
  beam(0.3, 7, 0.9, 12.2, TWO),
  beam(0.9, 11.6, 9.6, 12.2, TWO),
  post(9.4, 11.9, TWO - 0.25),
  floor(0.3, 0.3, 3.2, 3.4, TOP, 'boards'),
  ramp(3.2, 0.5, 7.4, 1.8, TWO, TOP, '-x'),
  ramp(14.5, 1, 18.6, 2.4, 0, ONE, '-x', 'stairs'),
  ramp(5, 4.4, 9.2, 5.8, ONE, TWO, '-x', 'stairs'),
  ramp(0.5, 12.2, 1.9, 16.2, 0, ONE, '-y', 'stairs'),
  // Goods only. You are goods.
  slab('lift', 11.8, 4.7, 0, 2.4, 2.6, 0.25, { path: { z: 4.55, go: 3, wait: 1.8 }, look: 'grate' }),
  // Inside, on the first floor, somebody has started on the walls.
  ...along(5.2, 9.5, 12.1, sheets(9.5, 12.1), { ...PLASTER, z: ONE }),
  ...across(9.5, 0.9, 4.9, sheets(0.9, 4.9, [[2.4, 3.6]]), { ...PLASTER, z: ONE }),
  ...along(9.2, 0.6, 3.1, sheets(0.6, 3.1), { ...PLASTER, z: ONE }),
  // Hanging off a crane, going somewhere, in its own time.
  slab('lift', 11.6, 11, TWO - 0.2, 2.6, 1.1, 0.2, { look: 'beam', path: { x: 9.4, go: 5, wait: 1.4 } }),

  /* ---------- where the noise comes from ---------- */
  slab('deck', MIXER.x, MIXER.y, 0, 5.4, 3.8, 0.03, { look: 'cement', paint: '#a8a4b4', fill: 0.22, slow: 0.42 }),
  slab('gate', MIXER.x, MIXER.y, 0, MIXER.r * 2, MIXER.r * 2, MIXER.top, { look: 'mixer', paint: '#e8963a', round: true, turns: 2.2, gives: { on: 'pull', name: 'mixer', after: 0.3, lasts: 6 }, opens: { turns: 6.5 } }),
  // It has two settings. One of them is painted over.
  at('lever', 23.6, 13.35, { pulls: 'mixer' }),
  slab('lift', 0, 0, 0.1, 1.5, 1.5, 0.85, { look: 'cart', paint: '#ffcb45', path: { go: 1, wait: 0, loop: [[19.6, 5.4], [28.4, 5.4], [28.4, 11.8], [19.6, 11.8]], pace: 4.6 } }),
  slab('lift', 0, 0, 0.1, 1.5, 1.5, 0.85, { look: 'cart', paint: '#ff8a3c', path: { go: 1, wait: 0, from: 3.3, loop: [[19.6, 5.4], [28.4, 5.4], [28.4, 11.8], [19.6, 11.8]], pace: 4.6 } }),
  // Scaffolding, two lifts of it, and what it was meant to be next to.
  slab('scaffold', 32, 10, ONE - 0.25, 3.4, 3.6, 0.25, { stands: 'low', look: 'boards' }),
  leg(30.6, 8.5, 'low'), leg(33.4, 8.5, 'low'), leg(30.6, 11.5, 'low'), leg(33.4, 11.5, 'low'),
  slab('ramp', 32, 13.8, 0, 1.4, 4, ONE, { slope: { x: 0, y: -ONE / 4 }, look: 'boards' }),
  block(31, 16.4, 33.5, 18.6, 2, 'container', '#c9566b'),
  block(32.3, 16.5, 33.5, 18.5, 3, 'crate', '#a87a4a', 2),
  block(31, 18.6, 32.4, 20.1, 1, 'crate', '#b98a5a'),

  /* ---------- the show home ---------- */
  ...across(HOME.y0, HOME.x0, HOME.x1, sheets(HOME.x0, HOME.x1, [[20.4, 21.9, 'door']]), PLASTER),
  ...across(HOME.y1, HOME.x0, HOME.x1, sheets(HOME.x0, HOME.x1, [[22, 23.8, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }], [27, 28.4, 'door']]), PLASTER),
  ...along(HOME.x0, HOME.y0 + 0.11, HOME.y1 - 0.11, sheets(HOME.y0 + 0.11, HOME.y1 - 0.11, [[17.2, 18.9]]), PLASTER),
  ...along(HOME.x1, HOME.y0 + 0.11, HOME.y1 - 0.11, sheets(HOME.y0 + 0.11, HOME.y1 - 0.11, [[15.4, 17, { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } }]]), PLASTER),
  ...along(24.6, HOME.y0 + 0.11, HOME.y1 - 0.11, sheets(HOME.y0 + 0.11, HOME.y1 - 0.11, [[16.4, 17.9, 'door']]), PLASTER),
  ...across(18.8, HOME.x0 + 0.11, 24.49, sheets(HOME.x0 + 0.11, 24.49, [[21, 22.4, 'door']]), PLASTER),
  ...across(19.4, 24.71, HOME.x1 - 0.11, sheets(24.71, HOME.x1 - 0.11, [[27.6, 28.9]]), PLASTER),
  slab('deck', 20.6, 21.3, 0, 2.2, 2.4, 0.5, { look: 'bed', paint: '#6fd08a', spring: 11 }),
  block(26, 14.6, 29.4, 15.4, 0.95, 'stove', '#dfe6ff'),
  slab('deck', 26.4, 21.6, 0, 2.6, 1.8, 0.03, { look: 'bath', fill: 0.3, slow: 0.7 }),

  ...LOOS.map(({ x, y }) => slab('deck', x, y - 0.62, 0, 1.05, 0.95, 2, { look: 'loo', paint: '#3f7fc4' })),
  slab('deck', 11, 20.8, 0, 1.9, 1.6, 0.44, { look: 'digger', paint: '#ffcb45' }),

  /* ---------- everything else they had delivered ---------- */
  ...pipe(7, 18.4, 3.4),
  ...pipe(8.6, 18.4, 3.4),
  ...pipe(7.8, 18.5, 3, 1.57),
  block(4.6, 17.5, 6.15, 19, 0.8, 'crate', '#b98a5a'),
  block(10.3, 24.2, 13.6, 27.4, 1, 'crate', '#b98a5a'),
  block(11.8, 25.4, 13.6, 27.4, 2, 'crate', '#a87a4a', 1),
  block(3.4, 13.2, 6.6, 15.2, 2.2, 'container', '#5a8fd6'),
  // It is a hole. There is a plank. There was a plank.
  rotten(14.9, 16.9, 17.6, 18, { after: 0.5, lasts: 6 }),
  floor(14.9, 21, 17.6, 21.7, 0.12, 'beam'),
  rotten(14.9, 25, 17.6, 26.2, { after: 0.5, lasts: 6 }),
  slab('deck', 21.4, 26.7, 0, 1.9, 1.9, 0.05, { look: 'blowhole', gust: { up: 5, every: 7, lasts: 1.5 } }),

  at('lamp', 17, 4),
  at('lamp', 17.6, 12.8),
  at('lamp', 25, 3.6),
  at('lamp', 29.8, 13.4),
  at('lamp', 6.8, 13.6),
  at('lamp', 3.6, 18.4),
  at('lamp', 13.6, 22.4),
  at('lamp', 7, 26.6),
  at('lamp', 19.4, 26.6),
  at('lamp', 33.2, 19.6),
  at('lamp', 24, 15),
  at('lamp', 19.2, 18.2),
  at('lamp', 28.2, 20),
  at('lamp', 4, 9, { z: ONE }),
  at('lamp', 9, 11.6, { z: ONE }),
  at('lamp', 13.8, 0.8, { z: ONE }),
  at('lamp', 6.4, 2.6, { z: TWO }),
  at('lamp', 2.8, 0.7, { z: TOP }),
  at('dumpster', 19, 9),
  at('vending', 12.4, 13.4),
  at('hydrant', 30.2, 4.6),
  at('bench', 23, 15.2),
  at('tree', 23.4, 17.8),
  at('planter', 23.6, 13.5),
  at('car', 21.8, 24.6),

  loose('barrel', 12.8, 16),
  loose('barrel', 29.6, 24),
  loose('barrel', 6.2, 3.2, ONE),
  loose('barrel', 3.4, 5.4, TWO),
  loose('barrel', 32.2, 9.4, ONE),
  loose('cone', 18.4, 14),
  loose('cone', 14.4, 16.2),
  loose('cone', 14.4, 19.6),
  loose('cone', 18, 24.6),
  loose('cone', 26.6, 3.6),
  loose('cone', 30.4, 15.6),
  loose('cone', 1.4, 5.6, TWO),
  loose('trash', 11, 9.4),
  loose('trash', 20.2, 3),
  loose('trash', 2.4, 7.6, ONE),
  loose('trash', 12.2, 1.4, ONE),
  loose('table', 7, 10.8, ONE),
  loose('table', 20.4, 16.8),
  loose('table', 26.6, 17.6),
  loose('toaster', 27.2, 15, 0.95),
  loose('pot', 28.6, 15, 0.95),
  loose('toaster', 24, 21.8),
  loose('piano', 23, 16.4),
  loose('mailbox', 18, 16.2),
  loose('mailbox', 4, 21.4),
  loose('crate', 12.6, 26.6, 2),
  loose('pot', 28.8, 22.2),
];
export const SITE_GIGS: Gigs = {
  ball: { x: 16.4, y: 8.6, rope: 7.6, way: 'x' },
  carts: SITE.flatMap((p, i) => (p.look === 'cart' ? [i] : [])),
  // The driver is at lunch as well.
  spinners: [{ x: 11, y: 20.8, z: 0.45, r: 3.5, arms: 1, pace: 1, boost: 3, every: 11, lasts: 5, from: 0, look: 'arm' }],
  passages: [
    ...LOOS.map((a, i) => ({ at: [a.x, a.y + 0.22, 0] as const, r: 0.42, to: [LOOS[(i + 1) % 3]!.x, LOOS[(i + 1) % 3]!.y + 1.1, 0] as const, v: [0, 3, 5] as const, look: 'loo' as const })),
    // Rubbish only.
    { at: [9.2, 1.7, TWO], r: 0.45, to: [15.6, 4.7, 0.8], v: [8, 3.5, 5], look: 'chute' },
  ],
  rides: [
    { a: [2.9, 2.9, TOP + 0.4], b: [22.6, 13.2, 1], secs: 2.6, sag: 0.7, look: 'wire', once: true },
    { a: [30.9, 9.4, ONE + 0.5], b: [15.4, 13.8, 0.8], secs: 2, sag: 0.3, look: 'wire', once: true },
  ],
};
export const SITE_HOLES: readonly Spot[] = [[12.6, 8.2], [30, 7], [20.2, 13.2], [13.8, 23]];
export const SITE_SPAWNS: readonly Spot[] = [
  [1.4, 1.4, TOP], [3, 5.4, TWO], [8.4, 1.4, TWO], [2.2, 8.2, ONE], [7.4, 10.6, ONE], [11.2, 1.4, ONE], [11.2, 7.6], [16.4, 3.4], [22.4, 3.2], [30, 7.8], [32, 11, ONE], [13, 11.8], [8, 15.6], [2, 17.8], [6.4, 25], [9, 24.6], [12.6, 16.8],
  [21, 13], [22.4, 17.6], [28.4, 18.2], [23, 21.4], [28.8, 20.8], [19.2, 24.4], [32.9, 17.4, 3],
];
export const SITE_FOOD: readonly Spot[] = [
  [4.2, 6.2, TWO], [3.4, 11, ONE], [13.4, 1.4, ONE], [MIXER.x, MIXER.y, MIXER.top], [32.4, 8.8, ONE], [19.8, 15.6], [27.4, 18.4], [12.9, 26, 2], [8, 25], [29.2, 23.8],
];
