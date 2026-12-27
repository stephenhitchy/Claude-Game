/**
 * Concept A, THE LOOP. A sorter that goes round, over a pit that everything valuable falls into.
 * Heights: yard and pit 0, floor 1, sorter 1.9, upstairs 4.6, crane 6.7.
 */
import { across, along, base, belt, cover, deck, furnished, pane, type Placed, ramp, type Spot } from './words.ts';
import type { Study } from './types.ts';

const F = 1, S = 1.9, M = 4.6, C = 6.7;
const wall = { h: 3.35, z: F, thick: 0.3 } as const, up = { h: 3, z: M, thick: 0.25 } as const;
const V = 3.4;
const layout: Placed[] = [
  /* ---------- the ground, with the pit and two trenches left out of it ---------- */
  base(0, 0, 38, 12.5, F),
  base(0, 12.5, 2.5, 21, F), base(2.5, 12.5, 15.5, 14, F), base(2.5, 16, 15.5, 21, F),
  base(15.5, 12.5, 15.5, 12.5, F),
  base(22.5, 12.5, 38, 13.5, F), base(25, 13.5, 38, 15.5, F), base(22.5, 15.5, 38, 16.5, F),
  base(15.5, 16.5, 18, 21, F), base(20, 16.5, 38, 21, F),
  base(0, 21, 18, 24.5, F), base(20, 21, 35, 24.5, F),
  ramp(22.5, 13.5, 25, 15.5, 0, F, 'x'), ramp(35, 21, 38, 24.5, 0, F, '-y'),
  /* ---------- the sorter ---------- */
  belt(11, 9.5, 25, 11.5, S, V, 0), belt(25, 9.5, 27, 17.5, S, 0, V), belt(13, 17.5, 27, 19.5, S, -V, 0), belt(11, 11.5, 13, 19.5, S, 0, -V),
  ramp(15, 8, 17, 9.5, F, S, 'y'), ramp(20, 19.5, 22, 21, F, S, '-y'), ramp(27, 11, 28.5, 13, F, S, '-x'), ramp(9.5, 17, 11, 19, F, S, 'x'),
  // The scanner it goes through. The packing machine would stand here.
  cover(18, 9.2, 21.5, 9.5, F, 3), cover(18, 11.5, 21.5, 11.8, F, 3), deck(18, 9.2, 21.5, 11.8, 4),
  /* ---------- the line of the hall ---------- */
  ...across(8, 0, 38, [[2, 4.5], [9, 12.5], [14.5, 17.5], [22, 25], [31, 34]], wall),
  ...along(9, 8, 21, [[8.6, 11.5], [13.5, 16.5], [17.5, 21]], wall),
  ...along(29, 8, 21, [[8.2, 12.5], [13.5, 15.5], [17, 21]], wall),
  /* ---------- north, downstairs: lockers, hand sorting, customs ---------- */
  ...along(11, 0, 8, [[3, 6]], wall), ...along(24.5, 0, 8, [[4, 7]], wall),
  cover(3, 1.5, 3.8, 5, F, 1.6), cover(6, 3, 6.8, 6.5, F, 1.6),
  cover(14, 4, 18, 4.7, F, 1.5), cover(20, 2, 20.7, 5.5, F, 1.5),
  cover(32, 3.5, 33, 7, F, 2.2), cover(35, 5.5, 38, 6.2, F, 1.6),
  /* ---------- west: the workshop. It has a pit of its own, and that is the trench ---------- */
  cover(0, 11, 3, 12, F, 1.4), cover(5, 18, 6.5, 20, F, 1.8),
  /* ---------- east: plant. The overflow belt leaves the building ---------- */
  belt(31, 13.5, 38, 15.5, F + 0.08, 3.2, 0, 0.08), cover(33, 9.5, 36, 11, F, 2), cover(32, 17.5, 34, 18.7, F, 1.3), cover(36.9, 8, 38, 13, F, 2.2), cover(36.9, 16.5, 38, 21, F, 2.2),
  /* ---------- south: the dock line, the doors, trailers and the yard ---------- */
  ...across(24.5, 0, 35, [[4.5, 7.5], [11, 14], [17.5, 20.5], [24, 27], [30, 33]], wall),
  base(4.5, 24.5, 7.5, 29.5, F), cover(4.2, 24.6, 4.5, 29.5, F, 2.6), cover(7.5, 24.6, 7.8, 28, F, 2.6), deck(4.2, 24.6, 7.8, 29.5, 3.8),
  base(24, 24.5, 27, 29.5, F), cover(23.7, 24.6, 24, 29.5, F, 2.6), cover(27, 24.6, 27.3, 27.5, F, 2.6), deck(23.7, 24.6, 27.3, 29.5, 3.8),
  cover(12, 27, 15.5, 28.6, 0, 1.9), cover(20.6, 26, 21.8, 27.2, 0, 1.2), cover(31, 27.5, 34.5, 29, 0, 1.9), cover(9, 30.2, 20, 31, 0, 1.1), cover(27.5, 30.2, 34, 31, 0, 1.1),
  cover(13.5, 21.6, 15, 22.6, F, 1.2), cover(28, 21.6, 29.5, 22.6, F, 1.2),
  /* ---------- upstairs: break room, control, and a gallery all the way round ---------- */
  deck(0, 0, 24.5, 7.5, M), deck(0, 7.5, 6, 21, M), deck(6, 10, 8.8, 12, M), deck(27, 7.5, 29, 24.3, M), deck(24.5, 5.5, 29, 7.5, M), deck(4, 21, 12, 24.3, M), deck(12, 22, 17, 24.3, M), deck(20, 22, 27, 24.3, M),
  { ...deck(17, 22, 20, 24.3, M), kind: 'gate', ...pane(20, 12) },
  ...along(10, 0, 7.5, [[2.5, 5]], up), ...along(24.4, 0, 7.5, [[5.5, 7.5]], up),
  ...across(7.4, 10, 24.5, [[12, 14.5, pane()], [15.5, 18.5, pane()], [19.5, 22, pane()]], up),
  cover(13, 3, 15.5, 4, M, 1), cover(19.5, 3, 22, 4, M, 1), cover(4.5, 3, 6, 5, M, 1), cover(2.5, 13, 3.5, 16, M, 1.4), cover(27, 17.5, 28, 18.7, M, 1.1),
  ramp(6.3, 12, 8.3, 18, F, M, '-y'), ramp(29.3, 15.5, 31.3, 21, F, M, '-y'), deck(29, 13.5, 31.3, 15.5, M), ramp(24.5, 1, 30.5, 3, F, M, '-x'), ramp(0.4, 15, 2.2, 21, F, M, '-y'),
  /* ---------- the crane ---------- */
  deck(9.5, 13.6, 25.5, 15.4, C), ramp(6, 13.6, 9.5, 15.4, M, C, 'x'), ramp(25.5, 13.6, 27.2, 15.4, C - 1.2, C, '-x'), cover(16.5, 13.6, 18, 14.5, C, 1.2),
];
const pads: Spot[] = [[19, 14.5, 0], [13.5, 2.2, F], [6, 28, F], [35, 19.4, F], [17.3, 2, M], [29, 28, 0]];
const food: Spot[] = [[2.2, 2, M], [1.4, 9.8, F], [33.5, 23, F], [22.5, 6.5, F]];
const feast: Spot = [35.8, 2.5, F];
const spawns: Spot[] = [[1.5, 6.5, F], [36, 7.4, F], [2, 28, 0], [36.5, 26, 0], [8, 6.5, F], [31, 12, F], [10, 23, F], [23, 23, F], [2, 5.5, M], [22, 5.5, M], [3.6, 19.5, F], [35, 12, F], [17, 29.4, 0], [28, 9, M], [18.5, 6.5, F], [5, 23, M]];
const all = (z0: number, z1: number) => [z0, z1] as const;
export const study: Study = {
  map: { id: 'loop', name: 'A. The Loop', blurb: '', w: 38, d: 31, pads, food, feast, spawns, layout: furnished(layout, pads, food, feast), solids: [], holes: [], tall: true, shut: true, away: true },
  rooms: [
    { id: 'crane', name: 'Crane', level: 2, at: [[6, 13, 27.2, 16]], z: all(5.2, 9) },
    { id: 'control', name: 'Control', level: 1, at: [[10, 0, 24.5, 7.5]], z: all(4, 6.5) }, { id: 'break', name: 'Break room', level: 1, at: [[0, 0, 10, 7.5]], z: all(4, 6.5) },
    { id: 'wgal', name: 'West gallery', level: 1, at: [[0, 7.5, 9, 21]], z: all(4, 6.5) }, { id: 'sgal', name: 'Dock gallery', level: 1, at: [[0, 21, 27, 24.5]], z: all(4, 6.5) }, { id: 'egal', name: 'East gallery', level: 1, at: [[24.5, 3, 32, 24.5]], z: all(4, 6.5) },
    { id: 'pit', name: 'The pit', level: 0, at: [[15.5, 12.5, 22.5, 16.5]], z: all(0, 1) }, { id: 'trench', name: 'Trenches', level: 0, at: [[2.5, 13.9, 15.5, 16.1], [18, 16.5, 20, 24.5]], z: all(0, 1) },
    { id: 'hall', name: 'Sorting hall', level: 0, at: [[9, 8, 29, 21]], z: all(0, 4) },
    { id: 'lock', name: 'Lockers', level: 0, at: [[0, 0, 11, 8]], z: all(1, 4) }, { id: 'mail', name: 'Hand sorting', level: 0, at: [[11, 0, 24.5, 8]], z: all(1, 4) }, { id: 'customs', name: 'Customs', level: 0, at: [[24.5, 0, 38, 8]], z: all(1, 4) },
    { id: 'shop', name: 'Workshop', level: 0, at: [[0, 8, 9, 21]], z: all(1, 4) }, { id: 'plant', name: 'Plant', level: 0, at: [[29, 8, 38, 21]], z: all(1, 4) },
    { id: 'dock', name: 'Dock line', level: 0, at: [[0, 21, 38, 24.5]], z: all(0, 4) }, { id: 'yard', name: 'Yard', level: 0, at: [[0, 24.5, 38, 31]], z: all(0, 4.2) },
  ],
};
