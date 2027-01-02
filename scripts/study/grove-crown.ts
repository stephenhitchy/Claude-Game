/** C. A giant tree splits a shaft of moonlight. The roots below, the mushroom
 * forest and the canopy each offer a different route around the same trunk.
 * Phase A geometry only. North is y = 0.
 */
import { across, along, block, cover, deck, furnished, ramp, type Placed, type Spot } from './words.ts';
import type { Room, Study } from './types.ts';

const F = 3.6, H = 7.2;
const shell = { h: 13 };
const crag = (a: number, b: number, c: number, d: number) => block(a, b, c, d, 13, 'stone', '#465065');
const trunk = (a: number, b: number, c: number, d: number) => block(a, b, c, d, 13, 'wall', '#514235');
const layout: Placed[] = [
  // Stepped cliffs and quartz outcrops close the rim on both lower levels.
  ...across(0, 0, 50, [], shell), ...across(42, 0, 50, [], shell),
  ...along(0, 0, 42, [], shell), ...along(50, 0, 42, [], shell),
  crag(0, 0, 10, 2), crag(0, 2, 6, 5), crag(0, 5, 3, 11),
  crag(41, 0, 50, 3), crag(46, 3, 50, 9), crag(48, 9, 50, 17),
  crag(45, 35, 50, 42), crag(38, 39, 45, 42), crag(48, 31, 50, 35),
  crag(0, 34, 4, 42), crag(4, 37, 9, 42), crag(9, 40, 14, 42),
  crag(31, 0, 35, 3), crag(45, 23, 50, 26), crag(0, 22, 3, 26), crag(21, 39, 26, 42),
  crag(24, 0, 27, 4),
  // The taproot hides one flight from the other. Both treehouses wrap a living tree.
  trunk(21, 16, 28, 24), trunk(19, 21, 21, 23.5), trunk(28, 18, 30, 21),
  trunk(22, 14, 25, 16), trunk(24, 24, 26, 26),
  trunk(7, 19, 10, 22), trunk(37, 14, 40, 17), trunk(13, 32, 17, 35),
  trunk(34, 30, 37, 33), trunk(17, 6, 19, 9),

  // Caverns. Offset spurs leave the long route through the south chamber open.
  cover(11, 6, 11.7, 14, 0, F), cover(14, 10, 18, 10.7, 0, F),
  cover(26, 4, 26.7, 10, 0, F), cover(26, 10, 31, 10.7, 0, F),
  cover(37, 13.3, 44, 14, 0, F), cover(40, 20, 40.7, 26, 0, F),
  cover(40.7, 20, 44, 20.7, 0, F), cover(34, 26, 37, 26.7, 0, F),
  cover(29, 29, 29.7, 34, 0, F), cover(29.7, 29, 32, 29.7, 0, F),
  cover(13, 25.8, 20, 26.5, 0, F), cover(11, 28, 11.7, 32, 0, F),
  cover(3, 14.5, 7, 15.2, 0, F), cover(14, 18, 14.7, 22, 0, F),

  // Forest floor. Two sheltered climbs in opposite corners bypass the central shaft.
  deck(0, 0, 50, 5, F), deck(0, 5, 32, 8.5, F), deck(38, 5, 50, 8.5, F),
  deck(0, 8.5, 50, 12, F), deck(0, 12, 14, 16, F), deck(20, 12, 50, 14, F),
  deck(0, 16, 12, 22, F), deck(0, 22, 16, 27, F), deck(16, 25, 20, 27, F),
  deck(34, 14, 50, 17, F), deck(36, 17, 50, 26, F), deck(30, 26, 50, 33, F),
  deck(0, 27, 4, 33, F), deck(7.5, 27, 24, 33, F), deck(24, 29, 30, 33, F),
  deck(0, 33, 50, 42, F),
  ramp(16, 12, 19.5, 18, 0, F, '-y'), ramp(32, 20, 35.5, 26, 0, F, 'y'),
  ramp(4, 27, 7.5, 33, 0, F, 'y'), ramp(32, 5, 38, 8.5, 0, F, '-x'),
  // Stands of large fungi interrupt the view along the outer path.
  cover(12, 2, 12.7, 8, F, F), cover(12.7, 7.3, 14.5, 8, F, F),
  cover(23, 5, 23.7, 11, F, F), cover(23.7, 5, 27, 5.7, F, F),
  cover(31, 11, 35, 11.7, F, F), cover(44, 13, 44.7, 18, F, F),
  cover(41, 29, 45, 29.7, F, F), cover(41, 29.7, 41.7, 35, F, F),
  cover(29, 34, 29.7, 40, F, F), cover(18, 30, 22, 30.7, F, F),
  cover(11, 35, 11.7, 40, F, F), cover(3, 23.5, 6, 24.2, F, F),

  // Two treehouses, each with two ramps and a back entrance from the high branch.
  deck(5, 15, 14, 24, H), deck(14, 18, 17, 21, H),
  deck(12, 11, 19, 15, H), deck(19, 10, 30, 14, H), deck(30, 11, 35, 15, H),
  deck(35, 11, 46, 20, H), deck(32, 15, 35, 18, H),
  ramp(5, 9, 8.5, 15, F, H, 'y'), ramp(10, 24, 13.5, 30, F, H, '-y'),
  ramp(41.5, 5, 45, 11, F, H, 'y'), ramp(37, 20, 40.5, 26, F, H, '-y'),
  cover(9, 15, 11.5, 15.7, H, 3.6), cover(13.3, 21, 14, 24, H, 3.6),
  cover(22, 10, 26, 10.7, H, 3.6), cover(31, 14.3, 34.5, 15, H, 3.6),
  cover(42, 16, 42.7, 20, H, 3.6), cover(35, 18, 37, 18.7, H, 3.6),
];

const pads: Spot[] = [
  [32, 17, 0], [5, 9, 0], [21, 3, 0], [43, 9, 0], [8, 35, 0], [39, 31, 0],
  [16, 3, F], [42, 17, F], [32, 36, F], [20, 35, F], [5, 21, F], [6.5, 17, H],
];
const food: Spot[] = [
  [4, 19, 0], [29, 6, 0], [45, 17, 0], [22, 30, 0],
  [25, 8, F], [46.5, 14, F], [45, 32, F], [9, 32, F],
];
const feast: Spot = [9, 6, F];
const spawns: Spot[] = [
  [14, 3, 0], [29, 2, 0], [42, 5, 0], [11, 23, 0], [44, 28, 0], [3, 31, 0],
  [19, 38, 0], [36, 37, 0], [7, 13, 0], [14, 30, 0], [46, 22, 0],
  [4, 7, F], [21, 9, F], [38, 2, F], [10, 14, F], [43, 25, F], [6, 35, F],
  [18, 39, F], [37, 28, F], [43, 37, F], [9, 25, F], [29, 30, F],
  [6.5, 23, H], [44, 14, H],
];
const room = (level: number, name: string, ...at: Room['at']): Room => ({
  id: name.toLowerCase().replaceAll(' ', '-'), name, level, at, z: [level * F - 1.8, level * F + 1.8],
});
export const study: Study = {
  map: {
    id: 'grove-crown', name: 'The Crown', blurb: '', w: 50, d: 42, pads, food, feast, spawns,
    layout: furnished(layout, pads, food, feast), solids: [], holes: [[4, 25, 0], [23, 34, 0]],
    tall: true, shut: true, away: true, storeys: true,
  },
  rooms: [
    room(0, 'Crystal den', [0, 0, 17, 13]), room(0, 'Grotto', [17, 0, 31, 13]),
    room(0, 'Quartz stair', [31, 0, 50, 13]), room(0, 'Fungus farm', [0, 13, 16, 27]),
    room(0, 'Taproot', [16, 13, 36, 27]), room(0, 'Echo pool', [36, 13, 50, 26]),
    room(0, 'Spore beds', [0, 27, 17, 42]), room(0, 'Root hall', [17, 27, 32, 42]),
    room(0, 'Star cave', [32, 27, 50, 42], [36, 26, 50, 27]),
    room(1, 'Fern hollow', [0, 0, 15, 12]), room(1, 'Moss bridge', [15, 0, 32, 12]),
    room(1, 'Dewfall', [32, 0, 50, 12]), room(1, 'Morels', [0, 12, 16, 27]),
    room(1, 'East bank', [36, 12, 50, 26], [32, 12, 36, 26]),
    room(1, 'Spiral', [0, 27, 16, 42]), room(1, 'Moon shelf', [16, 27, 31, 42], [16, 25, 20, 27], [30, 26, 31, 27]),
    room(1, 'Glow caps', [31, 26, 50, 42]), room(1, 'Sun shaft', [16, 12, 32, 25]),
    room(2, 'West hut', [5, 15, 17, 24], [5, 9, 8.5, 15], [10, 24, 13.5, 30]),
    room(2, 'High branch', [12, 10, 35, 15]),
    room(2, 'East hut', [35, 11, 46, 20], [32, 15, 35, 18], [37, 20, 41, 26], [41.5, 5, 45.5, 11]),
  ],
};
