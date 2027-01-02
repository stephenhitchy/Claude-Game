import { across, along, block, floor, ramp } from './build.ts';
import type { Spot } from './maps.ts';
import { type Placed, slab } from './things.ts';

/** Bellcap Hollow, Lantern Bend greybox. The western creek and the eastern
 * cavern share ground level. The ridge above the cave is S, the three
 * treehouses and both spans are T. The prize stays under the ridge. */
export const S = 3.6, T = 7.2;
const deck = (a: number, b: number, c: number, d: number, z: number) => floor(a, b, c, d, z, 'bridge');
// Keep the full rim inside the bounds, with the same 0.2 clearance as the plan.
const rim = { h: 14, thick: 0.2 };
const rock = { h: S - 0.25, thick: 0.8 };
const bark = { z: T, h: 3.6, thick: 0.35 };
const tree = (x: number, y: number, diameter: number, z = 0) =>
  slab('deck', x, y, z, diameter, diameter, 14 - z, { round: true, look: 'trunk' });
const stone = (x: number, y: number, diameter: number) =>
  slab('deck', x, y, 0, diameter, diameter, S - 0.25, { round: true, look: 'ruin' });
// Timber supports finish flush with the planks. Full-height cedars block the turn above.
const pier = (x: number, y: number, diameter: number) =>
  slab('deck', x, y, 0, diameter, diameter, T, { round: true, look: 'trunk' });
const fin = (a: number, b: number, c: number, d: number, z = 0) => block(a, b, c, d, z + 3.4, 'container', '#6b7a86', z);
// Only bell caps use the existing spring rule. Walking past one is safe.
const bell = (x: number, y: number, z: number) =>
  slab('deck', x, y, z, 3, 3, 0.24, { look: 'mushroom', round: true, spring: 16, paint: '#ff8061' });
const shelf = (x: number, y: number, top: number) =>
  slab('deck', x, y, top - 0.25, 4, 4, 0.25, { look: 'mushroom', round: true, paint: '#78bfff' });
export const GEODE_ROOF = [
  deck(28, 0, 52, 14, S), deck(31, 14, 52, 29, S), deck(28, 29, 52, 44, S),
];
export const LANTERN: readonly Placed[] = [
  // Impassable rock faces around the valley. No automatic falls behind a spawn.
  ...across(0.1, 0, 52, [], rim), ...across(43.9, 0, 52, [], rim),
  ...along(0.1, 0, 44, [], rim), ...along(51.9, 0, 44, [], rim),
  // The western path winds behind the roots. The glade has a clear bat run.
  tree(2, 2, 4), tree(8, 7, 4.4), tree(18, 2, 4), tree(16, 10, 3.6),
  tree(4, 16, 4.6), tree(15, 18, 4.8), tree(8, 23, 3.6), tree(1.9, 28, 3.8),
  pier(18, 29, 4.2), tree(13, 39, 5), tree(2.25, 41.75, 4.5), tree(23, 42.5, 3),
  fin(7.6, 7, 8.4, 13), fin(0, 19.6, 5, 20.4), fin(14.6, 18, 15.4, 23.8),
  fin(17.6, 29, 18.4, 35.5), fin(12.8, 38.6, 17.3, 39.4),
  tree(23.5, 14.4, 4), tree(9, 1.5, 3), tree(3, 34, 3.6),
  pier(20.5, 27.8, 3.4), tree(2, 12.8, 3.4),
  // A low roof under the east shelf. Three entrances, offset from the prize.
  ...along(28, 0, 14, [[9.2, 12.8]], rock), ...across(14, 28, 31, [], rock),
  ...along(31, 14, 29, [[23.5, 27.1]], rock), ...across(29, 28, 31, [], rock),
  ...along(28, 29, 44, [[31, 34.6]], rock),
  ...across(14, 31, 52, [[34, 37.6], [46, 49.6]], rock),
  ...across(29, 31, 52, [[32, 35.6], [42.5, 46.1]], rock),
  stone(34.5, 6, 3.6), stone(42, 11.5, 4.9), stone(50, 2, 4),
  stone(36.5, 21.7, 4.2), stone(45.8, 19, 3.5), stone(50, 27, 4),
  stone(38, 34.5, 4), stone(47, 39, 3.8), stone(30, 42.4, 3.2),
  fin(41.6, 0, 42.4, 5), fin(38, 34, 38.8, 39.5), fin(46.5, 24, 51.5, 24.8),
  // Three rises to the forest above the cave. The long one in the centre
  // runs beside the cave mouth. The other two arrive behind the east cedars.
  ...GEODE_ROOF,
  ramp(22, 4, 28, 8, 0, S, 'x'), ramp(25, 17, 31, 21, 0, S, 'x'), ramp(22, 36, 28, 40, 0, S, 'x'),
  tree(35, 8, 4, S), tree(44, 2.25, 4.5, S), tree(49.8, 12.5, 4.4, S), fin(43.6, 2, 44.4, 5.9, S),
  tree(37, 18, 3.4, S), tree(42.5, 25, 5, S), tree(31.5, 30, 3.5, S),
  tree(37.5, 35, 4.4, S), tree(49.7, 37, 4.6, S), tree(30, 42.2, 3.6, S),
  fin(34.6, 8, 35.4, 13.5, S), fin(42.6, 12.1, 50, 12.9, S),
  fin(31, 23.4, 36, 24.2, S), fin(42.1, 25, 42.9, 29.8, S), fin(37, 34.6, 42, 35.4, S),
  // Switchback through the west cedar. Both flights have a real landing.
  deck(5, 24, 15, 31, S), deck(9.5, 31, 15, 33.5, S), ramp(5.5, 31, 9.5, 37, 0, S, '-y'),
  ...along(14.85, 30, 33.5, [], { ...bark, z: S }),
  ramp(10.5, 24, 14.5, 30, S, T, '-y'),
  // Three houses, two timber spans, open at the creek. Drop to leave early.
  deck(10, 13, 21, 24, T), deck(16, 9, 31, 13, T), deck(31, 3, 42, 14, T),
  deck(16, 24, 21, 30, T), deck(21, 26, 32, 30, T), deck(32, 26, 43, 39, T),
  ramp(42, 6, 48, 10, S, T, '-x'), ramp(43, 31, 49, 35, S, T, '-x'),
  ...along(20.8, 13, 24, [[15.7, 19.3]], bark),
  ...across(13.2, 10, 21, [[16.4, 20.4]], bark),
  ...across(13.8, 31, 42, [[37.3, 40.9]], bark),
  ...along(31.2, 3, 14, [[9, 13]], bark),
  ...along(32.2, 26, 39, [[26, 30], [34, 37.6]], bark),
  ...across(26.2, 32, 43, [[33, 36.6]], bark),
  // From the bank to the orchard, or from the ridge to the observatory.
  bell(23, 32.8, 0), bell(39.3, 17.6, S),
  // Gliding over the stream can stop here. Both shelves have a short hop to dry land.
  shelf(25.2, 10.5, 2.5), shelf(27.8, 24.5, 2.5),
];

export const LANTERN_HOLES: readonly Spot[] = [[11, 16], [32, 32]];
export const LANTERN_SPAWNS: readonly Spot[] = [
  [3, 6.5], [20, 35.5], [40, 3], [46.5, 41.5], [49, 22, S], [15.5, 15, T], [40, 31.5, T], [30.5, 5, S],
  [12, 11], [4, 30], [7.5, 20.5], [21.5, 23], [17.5, 41], [29.5, 8.5], [49, 16],
  [31, 36], [22.5, 3], [39, 10, S], [39, 21, S], [30.5, 35, S], [48, 29.5, S],
  [7, 30, S], [34, 4.5, T], [35, 30.5, T],
];
