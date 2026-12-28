/**
 * Concept B, CROSS-DOCK. In one side and out of the other: three lanes from inbound to outbound, two belts down the middle.
 * Heights: yard 0, floor 1, belts 1.5, upstairs 4.6.
 */
import { across, along, base, belt, cover, deck, furnished, pane, type Placed, ramp, type Spot } from './words.ts';
import type { Study } from './types.ts';

const F = 1, B = 1.5, M = 4.6;
const wall = { h: 3.35, z: F, thick: 0.3 } as const, up = { h: 3, z: M, thick: 0.25 } as const;
const layout: Placed[] = [
  base(0, 0, 44, 20.5, F), ramp(40.5, 20.5, 43.5, 23, 0, F, '-y'), ramp(0.5, 20.5, 3.5, 23, 0, F, '-y'),
  /* ---------- the belts, and the scanner they both go through ---------- */
  belt(5, 9, 39, 11, B, 3.4, 0, 0.5), belt(5, 13.5, 39, 15.5, B, -3.4, 0, 0.5),
  cover(19.5, 8.6, 24.5, 9, F, 3.35), cover(19.5, 11, 24.5, 11.6, F, 3.35), cover(19.5, 12.9, 24.5, 13.5, F, 3.35), cover(19.5, 15.5, 24.5, 15.9, F, 3.35), deck(19, 7.5, 25, 17, M),
  cover(12, 11.8, 14, 12.7, F, 1.3), cover(30, 11.8, 32, 12.7, F, 1.3), cover(9, 16.5, 11, 17.3, F, 1.3), cover(33, 16.5, 35, 17.3, F, 1.3),
  /* ---------- the office side ---------- */
  ...across(7.5, 0, 44, [[2, 5], [8, 10.5], [13, 16], [20.5, 23.5], [28, 31], [34, 36.5], [39.5, 42]], wall),
  ...along(11.5, 0, 7.5, [[2.5, 5]], wall), ...along(18, 0, 7.5, [[2.5, 5]], wall), ...along(26, 0, 7.5, [[2.5, 5]], wall), ...along(33, 0, 7.5, [[2.5, 5]], wall),
  cover(4, 2.5, 7, 3.3, F, 1.6), cover(14, 1.5, 14.7, 4.5, F, 1.6), cover(29, 1.5, 29.7, 4.5, F, 1.6), cover(37, 2.5, 40, 3.3, F, 1.6),
  deck(7, 0, 37, 7.2, M), ...along(17, 0, 7.2, [[2.5, 5]], up), ...along(27, 0, 7.2, [[2.5, 5]], up), ...across(7.1, 7, 19, [[8, 11, pane()], [12.5, 15.5, pane()]], up), ...across(7.1, 25, 37, [[28.5, 31.5, pane()], [33, 36, pane()]], up),
  ramp(1, 5, 7, 7, F, M, 'x'), ramp(37, 5, 43, 7, F, M, '-x'),
  /* ---------- the dock side ---------- */
  ...across(20.5, 3.5, 40.5, [[6, 9], [13, 16], [20.5, 23.5], [28, 31], [35, 38]], wall),
  deck(10, 17, 34, 19.6, M), ramp(4, 17.6, 10, 19.6, F, M, 'x'), ramp(34, 17.6, 40, 19.6, F, M, '-x'),
  base(6, 20.5, 9, 25.5, F), cover(5.7, 20.6, 6, 25.5, F, 2.6), cover(9, 20.6, 9.3, 24, F, 2.6), deck(5.7, 20.6, 9.3, 25.5, 3.8),
  base(35, 20.5, 38, 25.5, F), cover(34.7, 20.6, 35, 25.5, F, 2.6), cover(38, 20.6, 38.3, 24, F, 2.6), deck(34.7, 20.6, 38.3, 25.5, 3.8),
  cover(17, 23, 20, 24.5, 0, 1.9), cover(25, 23, 28, 24.5, 0, 1.9),
];
const pads: Spot[] = [[22, 12.2, M], [2.2, 10, F], [41.8, 14.5, F], [22, 3, F], [12, 23.5, 0], [31.5, 3.5, M]];
const food: Spot[] = [[8.5, 2, F], [36, 2, F], [12, 3, M], [32, 24, 0]];
const feast: Spot = [22, 23.8, 0];
const spawns: Spot[] = [[2, 2, F], [42, 2, F], [2, 19, F], [42, 19, F], [22, 5.5, F], [22, 19, F], [9, 5.5, M], [35, 1.5, M], [3, 13, F], [41, 11, F], [15, 6, F], [29, 6, F], [3, 24.5, 0], [41, 24.5, 0], [13, 18.3, M], [31, 18.3, M]];
export const study: Study = {
  map: { id: 'crossdock', name: 'B. Cross-Dock', blurb: '', w: 44, d: 26, pads, food, feast, spawns, layout: furnished(layout, pads, food, feast), solids: [], holes: [], tall: true, shut: true, away: true },
  rooms: [
    { id: 'office', name: 'Offices', level: 1, at: [[7, 0, 37, 7.5]], z: [4, 6.5] }, { id: 'scan', name: 'Scanner roof', level: 1, at: [[19, 7.5, 25, 17]], z: [4, 6.5] }, { id: 'cat', name: 'Dock catwalk', level: 1, at: [[10, 17, 34, 20.5]], z: [4, 6.5] },
    { id: 'n1', name: 'Lockers', level: 0, at: [[0, 0, 11.5, 7.5]], z: [0.9, 4] }, { id: 'n2', name: 'Hand sorting', level: 0, at: [[11.5, 0, 26, 7.5]], z: [0.9, 4] }, { id: 'n3', name: 'Canteen', level: 0, at: [[26, 0, 44, 7.5]], z: [0.9, 4] },
    { id: 'midw', name: 'Inbound floor', level: 0, at: [[0, 7.5, 22, 16.5]], z: [0.9, 4] }, { id: 'mide', name: 'Outbound floor', level: 0, at: [[22, 7.5, 44, 16.5]], z: [0.9, 4] },
    { id: 'dock', name: 'Dock line', level: 0, at: [[0, 16.5, 44, 20.5]], z: [0.5, 4] }, { id: 'yard', name: 'Yard', level: 0, at: [[0, 20.5, 44, 26]], z: [0, 4.2] },
  ],
};
