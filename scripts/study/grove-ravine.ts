/**
 * B. The Ravine. The walk along the north rim has a second, sheltered route
 * directly underneath. Twin trees reach across to it from the dry river bed.
 * A floor study only. North is y = 0.
 */
import { across, along, block, deck, furnished, type Placed, ramp, slab, type Spot } from './words.ts';
import type { Room, Study } from './types.ts';

const w = 69, d = 45, H = 3.6;
const cliff = { h: 10, thick: 0.4 };
const ledge = (x: number, y: number, x1: number, y1: number) => deck(x, y, x1, y1, H, { look: 'stone' });
const hut = (x: number, y: number, x1: number, y1: number) => deck(x, y, x1, y1, H, { look: 'boards' });
const rock = (x: number, y: number, x1: number, y1: number, top = 8) =>
  block(x, y, x1, y1, top, 'stone', '#475166');
const tree = (x: number, y: number, r: number) =>
  slab('deck', x, y, 0, r * 2, r * 2, 10, { look: 'trunk', round: true });
const layout: Placed[] = [
  ...across(0, 0, w, [], cliff), ...across(d, 0, w, [], cliff),
  ...along(0, 0, d, [], cliff), ...along(w, 0, d, [], cliff),

  // Luminous quartz marks each break in the scarp. The three wide mouths
  // in the south face are offset from the supporting columns inside.
  ledge(8, 0, 22, 13), ledge(22, 0, 35, 10), ledge(35, 0, 48, 12),
  rock(8, 0, 9, 8, H), rock(8, 11.5, 12, 13, H),
  rock(15.5, 11, 22, 13, H), rock(19, 9, 24, 11, H),
  rock(21, 0, 24, 4, H), rock(27.5, 8, 36, 10, H), rock(34, 9, 38, 12, H),
  rock(41.5, 10, 48, 12, H), rock(47, 0, 48, 6.5, H),
  rock(12, 4, 15, 6, H), rock(29, 0, 32, 4, H), rock(40, 4, 44, 6, H),
  rock(19, 7.5, 22, 9, H), rock(35, 3, 37, 6, H),
  // Only two slopes reach the rim itself. The other approaches are over the
  // bridges, so a fight on the high trail can be cut off at either end.
  ramp(2, 2, 8, 6, 0, H, 'x'), ramp(48, 1, 54, 5, 0, H, '-x'),
  tree(18, 3, 1.8), tree(33.5, 6, 1.6),
  rock(19, 9, 22, 12), rock(29, 0, 32, 3), rock(41, 4, 44, 6),

  // Irregular plank floors around the two big trunks. Each doorway has a
  // blind side. The trees interrupt fire between the two houses below as well.
  deck(11, 13, 15, 20, H), hut(9, 20, 19, 31), hut(7, 23, 9, 29), hut(19, 22, 21, 28),
  tree(14, 25, 2), ramp(14, 31, 18, 37, 0, H, '-y'),
  ...across(22, 15.5, 19, [], { z: H, h: 3.4 }), ...along(18.9, 22, 25, [], { z: H, h: 3.4 }),
  ...along(9, 26, 31, [], { z: H, h: 3.4 }),
  deck(43, 12, 47, 18, H), hut(40, 18, 50, 30), hut(38, 20, 40, 25), hut(50, 21, 52, 28),
  tree(45, 24, 2.2), ramp(52, 24, 58, 28, 0, H, '-x'),
  ...across(27.8, 40, 44, [], { z: H, h: 3.4 }), ...along(49.9, 18, 23, [], { z: H, h: 3.4 }),

  // Dry river bed. Alternating stone spurs force a dogleg between the trees.
  // The south bank curls back on itself and hides a path past both houses.
  tree(2, 17, 2.2), tree(9, 17, 1.45), rock(0, 27, 5, 31), rock(4, 27, 8, 29),
  rock(6, 13, 9, 16), tree(19, 16, 1.5),
  rock(21, 18, 25, 24), rock(24, 17, 29, 20), tree(33, 14, 1.7),
  tree(34, 26, 2.7), rock(29, 27, 34, 30), rock(28, 29, 30, 34),
  tree(9, 38, 2.2), rock(19, 31, 23, 34), tree(21, 43, 2.6),
  tree(39, 36, 2.1), rock(44, 31, 51, 34), rock(48, 33, 53, 36),
  tree(40, 17, 1.8), rock(37, 19, 39, 23, H),
  rock(29, 38, 32, 42), tree(47, 43, 2),

  // Fan of giant mushroom stems and short outcroppings around the far spring.
  rock(53, 9, 57, 16), rock(51, 13, 55, 18), tree(61, 5, 2.4),
  rock(65, 10, 69, 14), tree(61, 18, 1.7), rock(59, 22, 65, 25),
  tree(57, 32, 1.8), tree(66, 29, 2.3), rock(61, 34, 64, 39),
];

const pads: Spot[] = [
  [18, 6, 0], [12.5, 11, H], [38.5, 3, 0], [55, 6.5, 0],
  [8, 23, 0], [24, 26, 0], [48, 20, H], [66, 17, 0],
  [16, 38.5, 0], [35, 38, 0], [55, 38, 0], [26, 3, H],
];
const food: Spot[] = [
  [26, 2, 0], [11, 28, 0], [43, 13.5, 0], [66, 3, 0],
  [4, 36, 0], [30, 13, 0], [44, 38, 0], [61, 28, 0],
];
const feast: Spot = [65.5, 36, 0];
const spawns: Spot[] = [
  [3, 8, 0], [30, 6, 0], [64, 9, 0], [66, 41, 0],
  [32, 32, 0], [3, 25, 0], [17, 28, H], [42, 21, H],
  [11, 3, H], [46, 9, H], [45, 8, 0], [58, 2, 0],
  [3, 42, 0], [23, 38, 0], [41, 28, 0], [59, 14, 0],
  [19, 27, 0], [30, 21, 0], [50, 15, 0], [52, 43, 0],
  [27, 8, H], [10, 22, H], [40, 43, 0], [67, 21, 0],
];
type Rect = readonly [number, number, number, number];
const zone = (name: string, level: number, ...at: Rect[]): Room =>
  ({ id: name.toLowerCase().replaceAll(' ', '-'), name, level, at, z: level ? [1.8, H + 0.3] : [0, 1.79] });

export const study: Study = {
  map: {
    id: 'grove-ravine', name: 'The Ravine', blurb: '', w, d, pads, food, feast, spawns,
    layout: furnished(layout, pads, food, feast), solids: [], holes: [[9, 34, 0], [32, 20, 0]],
    tall: true, shut: true, away: true, storeys: true,
  },
  rooms: [
    zone('Quartz cave', 0, [8, 0, 22, 13], [22, 0, 35, 10], [35, 0, 48, 12]),
    zone('Seep', 0, [0, 0, 8, 13]), zone('West roots', 0, [0, 13, 21, 31]),
    zone('River bed', 0, [21, 10, 38, 31]), zone('East roots', 0, [38, 12, 58, 31]),
    zone('Moss gate', 0, [48, 0, w, 12]), zone('Cap trail', 0, [58, 12, w, 31]),
    zone('Fern bank', 0, [0, 31, 28, d]), zone('Dry falls', 0, [28, 31, 48, d]),
    zone('Spring', 0, [48, 31, w, d]),
    zone('West rim', 1, [8, 0, 22, 13], [2, 2, 8, 6]),
    zone('Saddle', 1, [22, 0, 35, 10]), zone('East rim', 1, [35, 0, 48, 12], [48, 1, 54, 5]),
    zone('Oak house', 1, [7, 20, 21, 31], [11, 13, 15, 20], [14, 31, 18, 37]),
    zone('Pine house', 1, [38, 18, 52, 30], [43, 12, 47, 18], [52, 24, 58, 28]),
  ],
};
