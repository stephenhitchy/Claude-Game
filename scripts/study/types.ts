/**
 * Design studies: floor plans that are measured and thrown away. Nothing here is a map. None of it is registered in
 * `maps.ts`, nothing in the game imports it, and no player can choose it. DEAD_LETTER.md says what it is for.
 */
import type { StreetMap } from '../../src/shared/sim/chaos/maps.ts';

/** A named part of the plan. Level 0 is the main floor, 1 and 2 are upstairs, -1 is below. */
export interface Room {
  id: string;
  name: string;
  level: number;
  /** One or more rectangles: x0, y0, x1, y1. */
  at: ReadonlyArray<readonly [number, number, number, number]>;
  /** Feet between these heights count as in here. */
  z: readonly [number, number];
}
export interface Study {
  map: Omit<StreetMap, 'id'> & { id: string };
  rooms: readonly Room[];
}
export const roomAt = (s: Study, x: number, y: number, z: number): Room | undefined =>
  s.rooms.find((r) => z >= r.z[0] - 0.1 && z <= r.z[1] + 0.1 && r.at.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d));
