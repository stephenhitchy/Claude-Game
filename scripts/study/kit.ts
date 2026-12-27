/**
 * ChatGPT's kit, as supplied: `dead-letter.mjs`, with the same numbers. Only the types and the room names are added.
 * `kit` is exactly what its own checks ran on. `kitfix` is what it meant: see `wall`.
 */
import { block, floor, ramp } from '../../src/shared/sim/chaos/build.ts';
import { plinth, station } from '../../src/shared/sim/chaos/pads.ts';
import { type Placed, slab } from '../../src/shared/sim/chaos/things.ts';
import type { Spot } from '../../src/shared/sim/chaos/maps.ts';
import type { Study } from './types.ts';

const layout: Placed[] = [];
const fl = (z: number, x: number, y: number, X: number, Y: number) => layout.push(floor(x, y, X, Y, z, 'gallery' as never));
/** `block` wants the height of the top. The kit gives it the height of the wall, so upstairs its walls are less than nothing tall. */
const MEANT = process.argv[2] === 'kitfix';
const wall = (x: number, y: number, X: number, Y: number, z = 0, h = 2.55) => layout.push(block(x, y, X, Y, MEANT ? z + h : h, 'wall', '#374154', z));
const both = (list: number[][], z = 0, h = 2.55) => { for (const [x, y, X, Y] of list as [number, number, number, number][]) { wall(x, y, X, Y, z, h); wall(42 - X, y, 42 - x, Y, z, h); } };
for (const f of [[0, 4, 12, 11], [30, 4, 42, 11], [1, 11, 5, 24], [37, 11, 41, 24], [12, 4, 19.5, 7], [22.5, 4, 30, 7], [0, 24, 12, 31], [30, 24, 42, 31]] as const) fl(2.8, ...f);
fl(5.6, 12, 24, 30, 28);
both([[0, 11, 1, 11.4], [4, 11, 9, 11.4], [11.6, 11, 12, 11.4], [12, 0, 12.4, 3], [12, 6, 12.4, 11.4], [0, 23.6, 2, 24], [5, 23.6, 12, 24], [12, 23.6, 12.4, 26], [12, 29, 12.4, 32], [7, 13.5, 7.5, 18.5], [3, 14, 3.8, 16.7], [6, 3, 7, 7], [5.4, 26.5, 7, 29], [14, 12, 16, 15], [10, 19.5, 14.5, 21], [16.5, 4.5, 19, 6.5], [0, 17.6, 2.8, 18.1], [3, 9, 5.6, 9.5], [6, 20.8, 7.5, 21.4], [15, 25.5, 18, 27.5]]);
both([[8, 6, 10, 8], [3.8, 14, 5, 17], [7, 25.5, 8, 27], [15, 4, 16, 5.5]], 2.8, 2.3);
const rp = (way: 'x' | '-x', z: number, x: number, y: number, X: number, Y: number, h: number) => layout.push(ramp(x, y, X, Y, z, h, way, 'stairs'));
rp('-x', 0, 12, 8, 18, 10.5, 2.8); rp('x', 0, 24, 8, 30, 10.5, 2.8); rp('-x', 0, 12, 29.25, 18, 31.75, 2.8); rp('x', 0, 24, 29.25, 30, 31.75, 2.8);
rp('x', 2.8, 4, 28.25, 10, 30.75, 5.6); rp('-x', 2.8, 32, 28.25, 38, 30.75, 5.6);
fl(5.6, 10, 24, 12, 30.75); fl(5.6, 30, 24, 32, 30.75);
wall(20, 13.9, 22, 15.4, 0, 4.4); wall(16, 24, 17.5, 26.5, 5.6, 2.4); wall(24.5, 25.5, 26, 28, 5.6, 2.4); wall(19.5, 10, 22.5, 12); wall(19.5, 20, 22.5, 22);
layout.push(slab('gate', 21, 5.5, 2.55, 3, 3, 0.25, { look: 'glass', gives: { on: 'hit', hp: 24, lasts: 8 } }));
for (const [x, dir] of [[12, 1], [30, -1]] as const) layout.push(slab('deck', x, 16.75, 0, 8, 2, 0.06, { look: 'belt', belt: { x: dir * 3.6, y: 0 } }));
const pads: Spot[] = [[21, 26, 5.6], [9.6, 5], [32.4, 5], [9.5, 26], [32.5, 26], [21, 17]];
const food: Spot[] = [[2.2, 20], [39.8, 20], [5.5, 7, 2.8], [36.5, 7, 2.8]];
const feast: Spot = [21, 2, 0];
const spawns: Spot[] = [[9, 14], [33, 14], [2, 30], [40, 30], [2, 2], [40, 2], [2.5, 15, 2.8], [39.5, 15, 2.8], [3, 8], [39, 8], [10, 22], [32, 22], [14, 27.5], [28, 27.5], [2, 25, 2.8], [40, 25, 2.8]];
const G = [0, 1.3] as const, U = [1.3, 4.6] as const, T = [4.6, 9] as const;
export const study: Study = {
  map: { id: MEANT ? 'kitfix' : 'kit', name: MEANT ? 'The kit, with its upstairs walls standing up' : 'The kit, as supplied', blurb: '', w: 42, d: 32, pads, food, feast, spawns, layout: [...layout, ...pads.map(plinth), ...food.map(station), station(feast)], solids: [], holes: [], tall: true, shut: true, away: true },
  rooms: [
    { id: 'intake', name: 'Intake', level: 0, at: [[0, 0, 12.2, 11.2]], z: G }, { id: 'returns', name: 'Returns', level: 0, at: [[29.8, 0, 42, 11.2]], z: G },
    { id: 'aid', name: 'First Aid', level: 0, at: [[12.2, 0, 29.8, 11.2]], z: G },
    { id: 'west', name: 'West aisle', level: 0, at: [[0, 11.2, 7.2, 23.8]], z: G }, { id: 'east', name: 'East aisle', level: 0, at: [[34.8, 11.2, 42, 23.8]], z: G },
    { id: 'sort', name: 'Sorting floor', level: 0, at: [[7.2, 11.2, 34.8, 23.8]], z: G },
    { id: 'load', name: 'Loading', level: 0, at: [[0, 23.8, 12.2, 32]], z: G }, { id: 'outb', name: 'Outbound', level: 0, at: [[29.8, 23.8, 42, 32]], z: G }, { id: 'freight', name: 'Freight hall', level: 0, at: [[12.2, 23.8, 29.8, 32]], z: G },
    { id: 'disp', name: 'Dispatch', level: 1, at: [[0, 0, 19.5, 11.2]], z: U }, { id: 'ctrl', name: 'Control', level: 1, at: [[22.5, 0, 42, 11.2]], z: U }, { id: 'glass', name: 'Glass bridge', level: 1, at: [[19.5, 0, 22.5, 11.2]], z: U },
    { id: 'wbal', name: 'West balcony', level: 1, at: [[0, 11.2, 21, 23.8]], z: U }, { id: 'ebal', name: 'East balcony', level: 1, at: [[21, 11.2, 42, 23.8]], z: U },
    { id: 'wgal', name: 'West gallery', level: 1, at: [[0, 23.8, 21, 32]], z: U }, { id: 'egal', name: 'East gallery', level: 1, at: [[21, 23.8, 42, 32]], z: U },
    { id: 'rail', name: 'Express rail', level: 2, at: [[4, 23.8, 38, 32]], z: T },
  ],
};
