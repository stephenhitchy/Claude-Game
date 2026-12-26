import type { Gigs } from './gigs.ts';
import { across, along, block, floor, type Gap, pit, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { at, loose, type Placed, slab } from './things.ts';

/**
 * All In: the inside of the Lucky Duck, where everything is bigger than it
 * should be, including the odds. The roulette wheel is a floor, the chips are
 * a staircase, the dice are a hazard, and in the pinball machine you are the
 * ball.
 *
 *          0         10        19      24      32 36
 *     0  STAGE 1.2  | VIP 2.4 [HOUSE 4.4]| VAULT  +
 *        magic box  |   stairs           | (crack)|
 *     7  ------------- slots slots slots ---door--+
 *        (ROULETTE)     poker   ||   CRAPS: dice  |
 *    13  (  wheel  )   (chand-  ||   roll >>>>>>  |
 *        (        )     elier)  ||                |
 *    17  chips  +---- PINBALL ----+   LOUNGE      |
 *    21  o O 0  |  o   o   o    | |   pool, bar   |
 *    24  +--+   |    o   o      | |               +
 *    30     +---|  \\_ drain _/   |^|---------------+
 */
const VIP = 2.4;
export const HOUSE = 4.4;
export const WHEEL = { x: 5.6, y: 12.6, r: 3.4 } as const;
export const PIN = { x0: 12.8, y0: 17.4, x1: 23, y1: 29.4 } as const;
export const LANE = 21.9;
export const BUMPS = [[15.2, 20.4, 0.75], [18.6, 20, 0.75], [16.9, 22.7, 0.75], [20, 23, 0.6], [14.4, 23.4, 0.6]] as const;
const CHIPS = ['#e8485e', '#3f7fd8', '#2f9a6a', '#1f1f34', '#8a4fc0'];
/** Worth a great deal. Nobody will say how much. */
const chips = (x: number, y: number, top: number, wide: number, hue: number) => slab('deck', x, y, 0, wide, wide, top, { look: 'chip', paint: CHIPS[hue]!, round: true });
const GOLDEN = { look: 'panel', paint: '#a8324f', thick: 0.28, h: 2 } as const;
const STEEL = { look: 'wall', paint: '#8f8ca4', thick: 0.4, h: 2.1 } as const;
/** The side of a pinball table. */
const rail = (x0: number, y0: number, x1: number, y1: number) => block(x0, y0, x1, y1, 0.8, 'rail', '#ffb13b');
const GLASS: Partial<Placed> = { look: 'glass', gives: { on: 'hit', hp: 12, lasts: 16 } };
const pane = (from: number, to: number): Gap => [from, to, GLASS];
const table = (x: number, y: number) => slab('deck', x, y, 0, 2.6, 2.6, 0.95, { look: 'felt', paint: '#1f7a55', round: true });

export const CASINO: readonly Placed[] = [
  pit(0, 24.4, 5.4, 30),
  pit(0, 21.2, 2.6, 24.4),
  pit(31.4, 25, 36, 30),
  pit(33.8, 21.6, 36, 25),
  pit(32.4, 0, 36, 3.6),
  pit(5.4, 28, 11.4, 30),

  /* ---------- the stage ---------- */
  block(0.2, 0.2, 9.8, 4.2, 1.2, 'boards', '#7c4fd0'),
  ramp(7, 4.2, 8.6, 6.2, 0, 1.2, '-y', 'stairs'),
  // Sawing somebody in half, twice nightly. It goes down through the floor.
  slab('gate', 5, 2.4, 1.2, 1.8, 1.8, 0.04, { look: 'trapdoor', gives: { on: 'pull', name: 'saw', after: 0.4, lasts: 3 } }),
  at('lever', 7.6, 1, { z: 1.2, pulls: 'saw' }),

  /* ---------- upstairs ---------- */
  block(9.8, 0.2, 23.8, 4.4, VIP, 'marble', '#6a4f9a'),
  block(14.6, 0.2, 19, 2.4, HOUSE, 'office', '#b4566f', VIP),
  ramp(10.6, 4.4, 12.2, 7.6, 0, VIP, '-y', 'stairs'),
  ramp(20, 0.4, 23.6, 1.8, VIP, HOUSE - 0.6, '-x', 'stairs'),
  floor(19, 0.4, 20, 1.8, HOUSE - 0.6, 'marble', { paint: '#6a4f9a' }),
  ...across(4.3, 13, 23.8, [pane(13.4, 15.6), [16.4, 18.2], pane(19, 21.2)], { ...GOLDEN, z: VIP, h: 1 }),
  floor(16.2, 4.4, 18.4, 6.2, VIP, 'glass'),

  /* ---------- the machines ---------- */
  at('slots', 14.2, 6.4),
  at('slots', 16.2, 6.4),
  at('slots', 18.2, 6.4),
  at('slots', 20.2, 6.4),
  at('slots', 22.2, 6.4),

  /* ---------- the vault ---------- */
  ...along(24, 0.2, 7, [], STEEL),
  ...along(32.2, 0.2, 7, [[4.2, 5.8, { look: 'crack', paint: '#8f8ca4', gives: { on: 'hit', hp: 55, lasts: 24 } }]], STEEL),
  ...across(6.9, 24.2, 32, [[27, 29, { look: 'vault', gives: { on: 'pull', name: 'vault', after: 0.8, lasts: 7 } }]], STEEL),
  // The key is where nobody would look, which is behind the bar.
  at('lever', 33.2, 17.4, { pulls: 'vault' }),
  slab('deck', 28, 2.6, 0, 3, 3, 0.6, { look: 'gold', paint: '#ffcf4a', round: true }),

  /* ---------- roulette ---------- */
  slab('gate', WHEEL.x, WHEEL.y, 0, WHEEL.r * 2, WHEEL.r * 2, 0.22, { look: 'roulette', paint: '#8a3a2a', round: true, turns: 0.8, gives: { on: 'pull', name: 'spin', after: 0.4, lasts: 6 }, opens: { turns: 4 } }),
  at('lever', 9.9, 10, { pulls: 'spin' }),
  slab('deck', WHEEL.x, WHEEL.y, 0.22, 1, 1, 1, { look: 'pillar', round: true }),

  /* ---------- craps ---------- */
  block(24.6, 9.6, 34.4, 13, 0.9, 'felt', '#1f7a55'),
  block(24.6, 9.6, 34.4, 9.9, 1.35, 'rail', '#8a4630', 0.9),
  at('lever', 24, 13.8, { pulls: 'dice' }),
  ramp(35, 9.8, 36, 12.8, 0, 0.9, '-y', 'stairs'),

  /* ---------- poker ---------- */
  table(13.4, 11),
  table(19.6, 12.4),
  chips(13.4, 11, 0.95 + 0.5, 0.9, 0),
  at('bell', 16.6, 14.6),

  /* ---------- the chips ---------- */
  chips(3.2, 18.6, 0.8, 2.2, 0),
  chips(5.4, 19.9, 1.6, 2.2, 1),
  chips(7.6, 18.7, 2.4, 2.2, 2),
  chips(9.4, 20.6, 3.2, 2.2, 3),
  chips(7.4, 22.6, 4, 2.4, 4),
  chips(9.8, 24.6, 1.2, 2.4, 1),
  chips(7.4, 26, 0.6, 1.8, 0),

  /* ---------- pinball ---------- */
  // Everything goes downhill, and downhill is that way.
  slab('deck', (PIN.x0 + LANE - 0.6) / 2, (PIN.y0 + PIN.y1) / 2, 0, LANE - 0.6 - PIN.x0, PIN.y1 - PIN.y0, 0.05, { look: 'playfield', paint: '#2a2f7a', belt: { x: 0, y: 1.9 } }),
  slab('deck', LANE + 0.25, (PIN.y0 + 1.3 + PIN.y1) / 2, 0, 1.7, PIN.y1 - PIN.y0 - 1.3, 0.05, { look: 'playfield', paint: '#7a2a5a', belt: { x: 0, y: -4 } }),
  slab('deck', LANE + 0.25, PIN.y0 + 0.65, 0, 1.7, 1.3, 0.05, { look: 'playfield', paint: '#7a2a5a', belt: { x: -6, y: 0 } }),
  rail(PIN.x0 - 0.3, PIN.y0 - 0.3, PIN.x1 + 0.3, PIN.y0),
  rail(PIN.x0 - 0.3, PIN.y0 + 2, PIN.x0, PIN.y1),
  rail(PIN.x1, PIN.y0, PIN.x1 + 0.3, PIN.y1),
  rail(LANE - 0.6, PIN.y0 + 3, LANE - 0.4, PIN.y1),
  rail(PIN.x0 - 0.3, PIN.y1, 15.2, PIN.y1 + 0.3),
  rail(18.8, PIN.y1, PIN.x1 + 0.3, PIN.y1 + 0.3),
  // The guides, which funnel you.
  rail(PIN.x0, 26.6, 14.6, 26.9),
  rail(19.6, 26.6, LANE - 0.6, 26.9),
  ...BUMPS.map(([x, y, r], i) => slab('deck', x, y, 0.05, r * 2, r * 2, 0.7, { look: 'bumper', paint: ['#ff5d98', '#5fd0ff', '#ffd45c', '#6ff2cf', '#b06bff'][i]!, round: true })),
  slab('gate', 17, 18.4, 0.05, 1.6, 0.5, 0.75, { look: 'target', paint: '#ff5d6e', gives: { on: 'hit', hp: 8, lasts: 6, name: 'target' } }),

  /* ---------- the lounge ---------- */
  slab('deck', 28.2, 21.6, 0, 5, 4, 0.04, { look: 'water', paint: '#ff9a4a', slow: 0.6, fill: 0.5 }),
  block(25.4, 19.3, 31, 19.6, 0.8, 'marble', '#c9a0c8'), block(25.4, 23.6, 27.4, 23.9, 0.8, 'marble', '#c9a0c8'), block(29, 23.6, 31, 23.9, 0.8, 'marble', '#c9a0c8'), ramp(27.4, 23.2, 29, 24.4, 0.04, 0.1, 'y', 'stairs'), block(25.4, 19.6, 25.7, 23.6, 0.8, 'marble', '#c9a0c8'), block(30.7, 19.6, 31, 23.6, 0.8, 'marble', '#c9a0c8'),
  slab('deck', 28.2, 21.6, 0.04, 1.4, 1.4, 1.1, { look: 'marble', paint: '#c9a0c8', round: true, spring: 11 }),
  block(26, 15.6, 32, 16.6, 1, 'crate', '#7a3a56'),
  slab('deck', 26.6, 27, 0, 2.6, 2.2, 0.45, { look: 'bed', paint: '#a8324f', spring: 10 }),

  at('lamp', 0.8, 5),
  at('lamp', 10.6, 8.6),
  at('lamp', 1, 17),
  at('lamp', 24.4, 8.4),
  at('lamp', 33.2, 8.2),
  at('lamp', 15.8, 16.4),
  at('lamp', 11.6, 16.4),
  at('lamp', 24.6, 18),
  at('lamp', 32.6, 20.4),
  at('lamp', 24.2, 28.6),
  at('lamp', 30.6, 28.8),
  at('lamp', 11.2, 26.8),
  at('lamp', 10.6, 0.9, { z: VIP }),
  at('lamp', 23.2, 3.8, { z: VIP }),
  at('lamp', 25, 5.8),
  at('lamp', 31, 1),
  at('vending', 0.5, 7.6),
  at('vending', 12.6, 0.7, { z: VIP }),
  at('planter', 1.6, 8),
  at('planter', 34, 14.6),
  at('tree', 23.6, 15.6),
  at('tree', 9.8, 16),
  at('tree', 29.4, 28.4),
  at('bench', 28.6, 17.8),
  at('speaker', 0.9, 3.4, { z: 1.2 }),

  loose('piano', 2.4, 1.2, 1.2),
  loose('table', 12.8, 3, VIP),
  loose('table', 21.6, 3.2, VIP),
  loose('trash', 17.4, 1.2, HOUSE),
  loose('table', 11.6, 13.4),
  loose('table', 21.8, 10.2),
  loose('trash', 23.2, 8.4),
  loose('pot', 28, 16, 1),
  loose('toaster', 30, 16, 1),
  loose('toaster', 27, 25.2),
  loose('trash', 32.6, 23.8),
  loose('barrel', 33.6, 19),
  loose('barrel', 9.6, 24.6, 1.2),
  loose('barrel', 25.4, 1.4),
  loose('mailbox', 17, 9),
  loose('cone', 12, 28.8),
  loose('crate', 30.4, 5.4),
  loose('crate', 25.6, 4.6),
  loose('pot', 26, 12, 0.9),
];
const BOXES = [[2.6, 2.2, 1.2], [33.6, 15.8, 0], [22.8, 2.8, VIP]] as const;
/** Three cabinets. One assistant. */
export const MAGIC = BOXES;
export const CASINO_GIGS: Gigs = {
  chandelier: { x: 16.6, y: 11.6, z: 5, r: 1.7 },
  // Two of them, and they are both sixes, until they stop.
  boulder: { name: 'dice', what: 'dice', pace: 8, way: [[25.6, 11.4, 0.9], [33.6, 11.4, 0.9], [34.7, 11.8, 0], [34.7, 17, 0], [34.7, 19.8, 0], [36.9, 19.8, -4]] },
  bumpers: BUMPS.map(([x, y, r]) => ({ x, y, z: 0.05, r })),
  spinners: [
    { x: 14.8, y: 27.9, z: 0.3, r: 1.5, arms: 1, pace: 1.2, boost: 5, every: 4, lasts: 1.6, from: 0, look: 'flipper' },
    { x: 19.2, y: 27.9, z: 0.3, r: 1.5, arms: 1, pace: -1.2, boost: -5, every: 4, lasts: 1.6, from: 2, look: 'flipper' },
  ],
  passages: [
    ...BOXES.map((a, i) => {
      const [x, y, z] = BOXES[(i + 1) % 3]!;
      return { at: a, r: 0.5, to: [x, y + 1.15, z] as const, v: [0, 3, 5] as const, look: 'magic' as const };
    }),
    // Down the drain, and round again. It is what the machine is for.
    { at: [17, 29.1, 0], r: 1, to: [LANE + 0.25, 28.4, 0.1], v: [0, -19, 4], look: 'hatch' },
    { at: [5, 2.4, 1.2], r: 0.9, to: [27, 9, 0.2], v: [0, 0, 11], look: 'hatch', behind: 'saw' },
  ],
  rides: [
    { a: [7.4, 21.6, 4.5], b: [5.2, 6, 2.2], secs: 1.7, sag: 0.9, look: 'trapeze' },
    { a: [18.4, 1.8, HOUSE + 0.5], b: [30, 14.4, 1.4], secs: 2.3, sag: 0.4, look: 'wire', once: true },
  ],
};
export const CASINO_HOLES: readonly Spot[] = [[11.6, 9.4], [22.8, 14.4], [4.2, 22.4], [30.6, 26.4]];
export const CASINO_SPAWNS: readonly Spot[] = [
  [8.6, 2, 1.2], [3.6, 3.6, 1.2], [12, 2, VIP], [21, 3.4, VIP], [16, 1.2, HOUSE], [3, 6.6], [11.8, 7.8], [17.2, 8.2], [22.8, 9.2], [26, 8.2], [30.4, 11.4, 0.9], [27, 11, 0.9], [7.6, 14, 0.22], [3.6, 11.4, 0.22], [16, 13.6], [21.4, 15.2],
  [5.4, 19.9, 1.6], [9.4, 20.6, 3.2], [6.8, 24.6], [32.6, 22.4], [26.8, 18.2], [24.6, 26], [29, 25.4], [18.4, 24.6, 0.05],
];
export const CASINO_FOOD: readonly Spot[] = [
  [6.6, 3.4, 1.2], [17.4, 3.4, VIP], [WHEEL.x + 2, WHEEL.y, 0.22], [7.4, 22.6, 4], [32, 11.4, 0.9], [19.6, 12.4, 0.95], [16.4, 25.4, 0.05], [28.6, 14.6], [24.8, 24.6], [12, 27.4],
];
