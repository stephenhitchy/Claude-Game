/**
 * Concept C, THE STACK. A small footprint and a lot of up: four floors round a shaft with a chute going down it.
 * Heights: 0, 3.6, 7.2, and a ledge at 1.8 and 5.4 half way.
 */
import { across, along, block, cover, deck, furnished, pane, type Placed, ramp, type Spot } from './words.ts';
import type { Study } from './types.ts';

const A = 3.6, T = 7.2;
const g = { h: 3.35, z: 0, thick: 0.3 } as const, u = { h: 3.35, z: A, thick: 0.25 } as const;
const layout: Placed[] = [
  /* ---------- the chute: once round the shaft for every floor ---------- */
  ramp(11, 10, 17.5, 12, 0, 1.8, 'x'), deck(17.5, 10, 19.5, 12, 1.8), ramp(17.5, 12, 19.5, 18.5, 1.8, A, 'y'),
  ramp(11, 18.5, 17.5, 20.5, A, 5.4, '-x'), deck(9, 18.5, 11, 20.5, 5.4), ramp(9, 12, 11, 18.5, 5.4, T, '-y'),
  block(13.6, 14.6, 14.9, 15.9, T, 'pillar', '#6b7a86'),
  /* ---------- first floor, all the way round the shaft ---------- */
  deck(0, 0, 28, 9, A), deck(0, 9, 8.6, 21, A), deck(20, 9, 28, 21, A), deck(4, 21, 24, 27, A), deck(17.5, 18.5, 20, 21, A),
  /* ---------- the top: two rooms and a bridge ---------- */
  deck(0, 0, 11, 9, T), deck(9, 9, 11, 12, T), deck(19, 0, 28, 9, T), { ...deck(11, 5, 19, 7.5, T), kind: 'gate', ...pane(20, 12) }, ramp(20.5, 9, 23, 15, A, T, '-y'),
  /* ---------- the ground ---------- */
  ...across(9, 0, 28, [[2, 5], [12.5, 16], [22, 25]], g), ...across(21, 0, 28, [[2, 5], [12, 16.5], [23, 26]], g), ...along(9, 9, 21, [[13.5, 17]], g), ...along(20, 9, 21, [[13, 16.5]], g), ...along(11.5, 0, 9, [[3, 6]], g), ...along(18.5, 0, 9, [[3, 6]], g),
  cover(3, 3, 6, 4, 0, 1.6), cover(22, 3, 25, 4, 0, 1.6), cover(3, 14, 4, 17, 0, 1.6), cover(24, 12, 25, 15, 0, 1.6), cover(8, 23.5, 11, 24.5, 0, 1.6), cover(18, 23.5, 21, 24.5, 0, 1.6),
  /* ---------- first floor rooms ---------- */
  ...along(9, 0, 9, [[3, 6]], u), ...along(19.5, 0, 9, [[3, 6]], u), ...across(9, 0, 8.6, [[2, 5]], u), ...across(21, 4, 17, [[6, 9], [11, 14, pane()]], u),
  cover(3, 3, 5, 4, A, 1.2), cover(13, 2, 15, 3, A, 1.2), cover(24, 4, 25, 6, A, 1.2), cover(3, 13, 4, 16, A, 1.2), cover(25, 13, 26, 16, A, 1.2), cover(12, 23, 14, 24, A, 1.2),
  ramp(0.5, 21.2, 3, 27, 0, A, '-y'), deck(0.5, 20, 3, 21.2, A), ramp(24.5, 21, 27, 27, 0, A, '-y'),
  cover(4, 4, 6, 5, T, 1.2), cover(23, 3, 24, 6, T, 1.2),
];
const pads: Spot[] = [[12.5, 16.5, 0], [2.5, 7, 0], [25.5, 7.2, 0], [14, 25, 0], [6, 19, A], [25, 7, T]];
const food: Spot[] = [[25.5, 18, 0], [2, 11, A], [22, 25, A], [2, 2, T]];
const feast: Spot = [2.2, 19, 0];
const spawns: Spot[] = [[1.5, 1.5, 0], [26.5, 1.5, 0], [6, 25.5, 0], [22.5, 25.5, 0], [1.5, 1.5, A], [26, 1.5, A], [26, 19, A], [6, 25.5, A], [15, 1.5, 0], [6, 11, 0], [22, 19, 0], [15, 7.5, A], [2, 18, A], [9.5, 1.5, T], [20.5, 1.5, T], [20, 25.5, A]];
export const study: Study = {
  map: { id: 'stack', name: 'C. The Stack', blurb: '', w: 28, d: 27, pads, food, feast, spawns, layout: furnished(layout, pads, food, feast), solids: [], holes: [], tall: true, shut: true, away: true },
  rooms: [
    { id: 'top', name: 'Top floor', level: 2, at: [[0, 0, 28, 12]], z: [6.6, 10] }, { id: 'chute', name: 'The chute', level: 1, at: [[9, 9, 20, 21]], z: [0.3, 7.3] },
    { id: 'n1', name: 'Records', level: 1, at: [[0, 0, 28, 9]], z: [3, 6] }, { id: 'w1', name: 'West floor', level: 1, at: [[0, 9, 9, 21]], z: [3, 6] }, { id: 'e1', name: 'East floor', level: 1, at: [[20, 9, 28, 21]], z: [3, 6] }, { id: 's1', name: 'South floor', level: 1, at: [[0, 21, 28, 27]], z: [3, 6] },
    { id: 'shaft', name: 'Shaft bottom', level: 0, at: [[9, 9, 20, 21]], z: [0, 0.3] }, { id: 'n0', name: 'Boiler side', level: 0, at: [[0, 0, 28, 9]], z: [0, 3] }, { id: 'w0', name: 'West store', level: 0, at: [[0, 9, 9, 21]], z: [0, 3] }, { id: 'e0', name: 'East store', level: 0, at: [[20, 9, 28, 21]], z: [0, 3] }, { id: 's0', name: 'Docks', level: 0, at: [[0, 21, 28, 27]], z: [0, 3] },
  ],
};
