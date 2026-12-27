/** What each part of Dead Letter is called, for anybody counting who goes there. First match wins. */
export interface Room { id: string; name: string; level: 0 | 1 | 2; at: ReadonlyArray<readonly [x0: number, y0: number, x1: number, y1: number]>; z: readonly [number, number] }
export const ROOMS: Record<string, readonly Room[]> = {
  deadletter: [
    { id: 'crane', name: 'Crane walk', level: 2, at: [[6, 8.4, 27, 17.9]], z: [6.2, 12] },
    { id: 'control', name: 'Control', level: 1, at: [[8, 0, 22.5, 7.8]], z: [4.9, 8] },
    { id: 'break', name: 'Break room', level: 1, at: [[0, 0, 8, 7.7]], z: [4.9, 8] },
    { id: 'wgal', name: 'West gallery', level: 1, at: [[0, 7.7, 8.2, 20.2]], z: [4.2, 8] },
    { id: 'egal', name: 'East gallery', level: 1, at: [[22.5, 0, 29, 20]], z: [4.2, 8] },
    { id: 'well', name: 'The Well', level: 0, at: [[12.5, 12.5, 22.5, 17.5]], z: [-0.1, 1.85] },
    { id: 'trench', name: 'Trenches', level: 0, at: [[3, 13.5, 12.5, 16.1], [16.1, 17.5, 18.9, 24], [22.5, 13.5, 27.6, 16.1]], z: [-0.1, 1.85] },
    { id: 'sorter', name: 'Sorter', level: 0, at: [[10.4, 10.4, 24.6, 19.6]], z: [1.85, 5.2] },
    { id: 'lock', name: 'Lockers', level: 0, at: [[0, 0, 8, 8]], z: [1.8, 4.9] },
    { id: 'mail', name: 'Hand sorting', level: 0, at: [[8, 0, 20.5, 8]], z: [1.8, 4.9] },
    { id: 'customs', name: 'Customs', level: 0, at: [[20.5, 0, 34, 8]], z: [1.8, 4.9] },
    { id: 'shop', name: 'Workshop', level: 0, at: [[0, 8, 8, 24]], z: [1.8, 4.9] },
    { id: 'plant', name: 'Plant room', level: 0, at: [[27, 8, 34, 24]], z: [0.8, 4.9] },
    { id: 'hall', name: 'Sorting hall', level: 0, at: [[8, 8, 27, 24]], z: [1.8, 5.2] },
    { id: 'yard', name: 'Yard', level: 0, at: [[0, 24, 35, 30]], z: [-0.1, 5.4] },
  ],
};
export function roomAt(rooms: readonly Room[], x: number, y: number, z: number): string {
  for (const r of rooms) if (z >= r.z[0] && z < r.z[1] && r.at.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d)) return r.id;
  return z < -0.2 ? 'gone' : 'air';
}
