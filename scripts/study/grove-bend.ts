/** Keep the study's room names while measuring the actual playable ground. */
import { S } from '../../src/shared/sim/chaos/lantern.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import type { Room, Study } from './types.ts';

type Bounds = [number, number, number, number];
const room = (name: string, level: number, ...at: Bounds[]): Room => ({
  id: name.toLowerCase().replaceAll(' ', '-'), name, level, at, z: [level * S - 0.1, level * S + 3.3],
});
export const study: Study = {
  map: MAPS.lantern,
  rooms: [
    room('Bell grove', 0, [0, 0, 15, 14]), room('Falls', 0, [15, 0, 28, 14]),
    room('Roots', 0, [0, 14, 15, 31]), room('Moon creek', 0, [15, 14, 31, 29], [15, 29, 28, 31]),
    room('Spring', 0, [0, 31, 15, 44]), room('Fern bank', 0, [15, 31, 28, 44]),
    room('Drift', 0, [28, 0, 52, 14]), room('Geode', 0, [31, 14, 52, 29]), room('Echo pool', 0, [28, 29, 52, 44]),
    room('West stair', 1, [5, 24, 15, 31], [9.5, 31, 15, 33.5]), room('High moss', 1, [28, 0, 52, 14]),
    room('Ridge', 1, [31, 14, 52, 29]), room('Orchard', 1, [28, 29, 52, 44]),
    room('Lookout', 2, [10, 13, 21, 24]), room('North span', 2, [16, 9, 31, 13]),
    room('Observatory', 2, [31, 3, 42, 14]), room('South span', 2, [21, 26, 32, 30], [16, 24, 21, 30]),
    room('Lantern mill', 2, [32, 26, 43, 39]),
  ],
};
