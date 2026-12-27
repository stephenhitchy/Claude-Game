/**
 * DEAD LETTER, the recommended layout ("The Well"). It started as concept A and took the open hall from the supplied kit,
 * the trailers from B and the small footprint from C. A study, not a map: see types.ts.
 *
 * Heights: yard, well and trenches 0; floor 1; sorter 1.28, which is as high as anybody steps without jumping; upstairs
 * 4.6; crane 6.7. North is y = 0. The building is shut on every side but the doors. Past the yard there is a railway cutting.
 */
import { across, along, base, belt, block, cover, deck, furnished, pane, type Placed, ramp, slab, type Spot } from './words.ts';
import type { Study } from './types.ts';

export const F = 1, S = 1.28, M = 4.6, C = 6.7, ROOF = 12;
const HEAD = M - 0.25;
const wall = { h: HEAD - F, z: F, thick: 0.3 } as const, up = { h: 2.9, z: M, thick: 0.25 } as const;
const V = 3.4;
const shell = (x0: number, y0: number, x1: number, y1: number, from: number, to = ROOF) => block(x0, y0, x1, y1, to, 'wall', '#465563', from);
/** Two players do not need all of it. */
const SMALL = process.argv.includes('small');
export const layout: Placed[] = [
  /* ---------- the floor, with the well, two trenches and a ramp left out of it ---------- */
  base(0, 0, 34, 10.5, F),
  base(0, 10.5, 3, 24, F), base(3, 10.5, 12.5, 13.8, F), base(3, 15.8, 12.5, 24, F),
  base(12.5, 10.5, 22.5, 12.5, F), base(12.5, 17, 16.5, 24, F), base(18.5, 17, 22.5, 24, F),
  base(22.5, 10.5, 34, 13.8, F), base(27.6, 13.8, 34, 15.8, F), base(22.5, 15.8, 30.5, 24, F), base(30.5, 15.8, 34, 21, F),
  ramp(24.6, 13.8, 27.6, 15.8, 0, F, 'x'), ramp(30.5, 21, 33.7, 24, 0, F, '-y'),
  /* ---------- the sorter, clockwise from the north west ---------- */
  belt(10.5, 10.5, 22.5, 12.5, S, V, 0, 0.15), belt(22.5, 10.5, 24.5, 17, S, 0, V, 0.15), belt(12.5, 17, 24.5, 19, S, -V, 0, 0.15), belt(10.5, 12.5, 12.5, 19, S, 0, -V, 0.15),
  // The scanner. The packing machine would stand here.
  cover(14.8, 10.2, 18.6, 10.5, F, 3), cover(14.8, 12.5, 18.6, 12.8, 0, 4), deck(14.8, 10.2, 18.6, 12.8, 4.1),
  // What has been in the well longest.
  cover(13.6, 15.2, 14.9, 16.3, 0, 1.3), cover(20, 13.3, 21.3, 14.4, 0, 1.3),
  /* ---------- the line of the hall ---------- */
  ...across(8, 0, 33.7, [[2, 5], [9, 12.6], [15.2, 18.8], [23.2, 26.6], [29.4, 32.6]], wall),
  ...along(8, 8, 24, [[8.2, 11.6], [13.4, 16.2], [18.4, 23.8]], wall),
  ...along(27, 8, 17, [[8.6, 12], [13.4, 16.2]], wall),
  /* ---------- north, downstairs: lockers, hand sorting, customs ---------- */
  ...along(8, 0, 8, [[3, 6.4]], wall), ...along(20.5, 0, 8, [[4.2, 7.6]], wall),
  cover(4.4, 1.2, 5.1, 4.4, F, 1.7), cover(11.4, 4.2, 15.4, 4.9, F, 1.4), cover(17.6, 1.4, 18.3, 4.4, F, 1.4), cover(29.2, 3.6, 30, 6.8, F, 1.9),
  /* ---------- west: the workshop, and the pit under the forklift ---------- */
  cover(0, 11.6, 2.6, 12.6, F, 1.3), cover(4.4, 19.8, 6, 21.6, F, 1.9),
  /* ---------- east: plant, and the overflow line out through the wall ---------- */
  slab('deck', 31.4, 11.5, F, 5.2, 1.8, 0.08, { look: 'belt', belt: { x: 3, y: 0 } }), cover(29.6, 17.8, 31.2, 19, F, 1.3),
  /* ---------- the building ---------- */
  shell(33.7, 0, 34, 10.6, F), shell(33.7, 12.4, 34, 24, F), shell(33.7, 10.6, 34, 12.4, 3.6),
  ...across(24, 0, 34, SMALL ? [] : [[1, 3.2], [4.3, 6.7], [10, 13.6], [16, 19], [20.8, 23.2], [26.2, 29.2], [30.5, 33.7]], wall),
  // Over the doors, with a window out of it above the second trailer.
  shell(0, 23.85, 20.6, 24.15, HEAD), shell(23.4, 23.85, 34, 24.15, HEAD), shell(20.6, 23.85, 23.4, 24.15, 7.2),
  /* ---------- south: dock line, trailers, yard, fence ---------- */
  cover(9.6, 21, 11.4, 22.2, F, 1.2), cover(24, 20.6, 25.4, 22.4, F, 1.2),
  base(4, 24, 7, 27.3, F), cover(3.7, 24.1, 4, 27.3, F, 2.5), cover(7, 24.1, 7.3, 25.8, F, 2.5), deck(3.7, 24.1, 7.3, 27.3, 3.75),
  base(20.5, 24, 23.5, 27.3, F), cover(20.2, 24.1, 20.5, 25.8, F, 2.5), cover(23.5, 24.1, 23.8, 27.3, F, 2.5), deck(20.2, 24.1, 23.8, 27.3, 3.75),
  cover(10.6, 25.8, 13.4, 27.2, 0, 1.9), cover(24.8, 26, 27.4, 27.4, 0, 1.9),
  cover(0, 28.7, 28.4, 29, 0, 2.6), cover(31, 28.7, 34, 29, 0, 2.6), cover(33.7, 24.2, 34, 28.7, 0, 2.6),
  /* ---------- upstairs ---------- */
  deck(0, 0, 22.5, 7.7, M), deck(4, 7.7, 8, 20, M), deck(0, 12.2, 4, 14, M), deck(22.5, 4, 28.6, 7.7, M), deck(25, 7.7, 28.6, 17, M),
  ...along(8, 0, 7.7, [[2.6, 5.4]], up), ...along(22.4, 0, 7.7, [[0.3, 2.7], [4.4, 7.4]], up),
  ...across(7.6, 8, 22.5, [[9.4, 12, pane()], [13.4, 17, pane()], [18.4, 21, pane()]], up),
  cover(11, 3.4, 13.5, 4.4, M, 1), cover(17, 3.4, 19.5, 4.4, M, 1), cover(3.4, 3.2, 5, 4.8, M, 1), cover(4, 9.4, 5, 11.2, M, 1.3),
  ramp(0.4, 14, 2.4, 20, F, M, '-y'), ramp(26.8, 17, 28.7, 23, F, M, '-y'), ramp(22.5, 0.5, 28.5, 2.5, F, M, '-x'),
  /* ---------- the crane ---------- */
  deck(6.2, 13.8, 26.8, 15.7, C), ramp(6.2, 15.7, 8, 19.5, M, C, '-y'), ramp(25, 10, 26.8, 13.8, M, C, 'y'), cover(16.4, 13.8, 18.6, 14.5, C, 1.2),
  ...(SMALL ? [shell(26.9, 8, 27.1, 24, F, HEAD)] : []),
];
const every: Record<'pads' | 'food' | 'spawns' | 'rings', Spot[]> = {
  pads: [[17.5, 14.8, 0], [2, 2.2, F], [5.5, 26.2, F], [31.2, 14.6, F], [15.2, 1.8, M], [29.2, 26.2, 0]],
  food: [[1.6, 1.8, M], [13.4, 2.2, F], [31.2, 20.2, F], [15, 26.4, 0]],
  spawns: [
    [2, 6, F], [32, 17.4, F], [1.6, 26.6, 0], [32, 6.2, F], [2.4, 6.4, M], [21.6, 22.4, F], [18.8, 6.4, F], [3, 22.6, F],
    [24.4, 6, M], [18, 26.4, 0], [6.8, 12.4, M], [32.4, 26.6, 0], [28.6, 9.4, F], [13.2, 22.4, F], [20.6, 6, M], [6.4, 9.8, F], [27.4, 15.6, M], [8.8, 25.6, 0],
  ],
  /** Where the capture ring may land, if a map were allowed to say. */
  rings: [[13.6, 21.4, F], [21.4, 21.6, F], [17.5, 26.6, 0], [31.7, 5.4, F]],
};
const near = ([x, y]: Spot) => !SMALL || (y < 24 && x < 27);
export const pads = every.pads.filter(near), food = every.food.filter(near), spawns = every.spawns.filter(near), rings = every.rings.filter(near);
export const feast: Spot = [32, 2, F];
export const study: Study & { rings: Spot[] } = {
  rings,
  map: { id: 'deadletter', name: `Dead Letter, recommended (The Well)${SMALL ? ', with the yard and plant shut' : ''}`, blurb: '', w: 34, d: 29, pads, food, feast, spawns, layout: furnished(layout, pads, food, feast), solids: [], holes: [[9.4, 20.2, F], [28.4, 3.4, F]], tall: true, shut: true, away: true },
  rooms: [
    { id: 'crane', name: 'Crane', level: 2, at: [[6, 9.9, 27, 19.6]], z: [5, 9] },
    { id: 'control', name: 'Control', level: 1, at: [[8, 0, 22.5, 7.7]], z: [4, 6.5] }, { id: 'break', name: 'Break room', level: 1, at: [[0, 0, 8, 7.7]], z: [4, 6.5] },
    { id: 'wgal', name: 'West gallery', level: 1, at: [[0, 7.7, 8.2, 20]], z: [3.6, 6.5] }, { id: 'egal', name: 'East gallery', level: 1, at: [[22.5, 0, 29, 20]], z: [3.6, 6.5] },
    { id: 'well', name: 'The Well', level: 0, at: [[12.4, 12.5, 22.6, 17]], z: [0, 0.95] }, { id: 'trench', name: 'Trenches', level: 0, at: [[3, 13.7, 12.4, 15.9], [16.4, 17, 18.6, 24], [22.6, 13.7, 27.6, 15.9]], z: [0, 0.95] },
    { id: 'sorter', name: 'Sorter', level: 0, at: [[10.4, 10.4, 24.6, 19.1]], z: [1.2, 4.2] },
    { id: 'lock', name: 'Lockers', level: 0, at: [[0, 0, 8, 8]], z: [0.9, 4] }, { id: 'mail', name: 'Hand sorting', level: 0, at: [[8, 0, 20.5, 8]], z: [0.9, 4] }, { id: 'customs', name: 'Customs', level: 0, at: [[20.5, 0, 34, 8]], z: [0.9, 4] },
    { id: 'shop', name: 'Workshop', level: 0, at: [[0, 8, 8, 24]], z: [0.9, 4] }, { id: 'plant', name: 'Plant', level: 0, at: [[27, 8, 34, 24]], z: [0, 4] },
    { id: 'hall', name: 'Sorting hall', level: 0, at: [[8, 8, 27, 24]], z: [0.9, 4.2] },
    { id: 'yard', name: 'Yard', level: 0, at: [[0, 24, 34, 29]], z: [0, 4.4] },
  ],
};
