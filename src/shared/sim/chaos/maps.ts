import { ARENA, type Solid } from '../arena.ts';
import { LAYOUT, MAYHEM_SPAWNS, type Placed, type ThingKind } from './things.ts';

/** A street to fight on. The server, every client and both renderers read the same one. */
export interface StreetMap {
  id: MapId;
  name: string;
  /** For the host, choosing. */
  blurb: string;
  /** Tiles along the shops, and tiles from the shop fronts to the railing. */
  w: number;
  d: number;
  /** Everything there at the start. The index is the thing's id. At most 100. */
  layout: readonly Placed[];
  spawns: ReadonlyArray<readonly [number, number]>;
  /** Places coins may not land besides wherever something is standing. */
  solids: readonly Solid[];
  /** Manholes. Whatever goes down one comes up another. */
  holes: ReadonlyArray<readonly [number, number]>;
}
export const MAP_IDS = ['corner', 'strip'] as const;
export type MapId = (typeof MAP_IDS)[number];
/** What a host may choose. `auto` looks at how many people turned up. */
export const MAP_CHOICES = ['auto', ...MAP_IDS] as const;
export type MapChoice = (typeof MAP_CHOICES)[number];

const at = (kind: ThingKind, x: number, y: number, more: Partial<Placed> = {}): Placed => ({ kind, x, y, fixed: true, ...more });
const loose = (kind: ThingKind, x: number, y: number): Placed => ({ kind, x, y, fixed: false });

/**
 * The Strip is the corner and everything next to it, at the same coordinates:
 * on along the shops past the casino to the diner, and forward over what used
 * to be the railing into the park and the car park.
 */
const STRIP: readonly Placed[] = [
  ...LAYOUT,
  // Along the shops.
  at('planter', 19.7, 1.05),
  at('planter', 23.9, 1.05),
  at('lamp', 20.4, 4.5),
  at('lamp', 27, 4.5),
  at('hydrant', 25.2, 4.6),
  at('car', 22.6, 4.25),
  at('vending', 25.55, 0.45),
  at('window', 27.35, 0, { z: 0.55, wall: 'y', glass: [1.18, 2.1, 0.9] }),
  loose('trash', 18.3, 0.75),
  loose('table', 26.9, 1.7),
  loose('table', 28.6, 1.55),
  loose('mailbox', 29.2, 4.1),
  // The park.
  at('fountain', 7.2, 16.7),
  at('bench', 3.6, 14.4),
  at('bench', 10.6, 14.4),
  at('bench', 7.2, 19.3),
  at('tree', 14.2, 16.9),
  at('tree', 13.1, 15.4),
  at('tree', 3.2, 18.6),
  at('tree', 11.7, 18.9),
  at('lamp', 5, 13.4),
  at('lamp', 9.6, 13.4),
  at('planter', 1.7, 13.35),
  loose('trash', 9.4, 19.2),
  loose('trash', 13.6, 13.4),
  // The car park, where everything is one spark from everything else.
  at('lamp', 18.9, 9.5),
  at('lamp', 25.3, 9.5),
  at('lamp', 22.1, 15.1),
  at('car', 20.2, 12.9),
  at('car', 24, 12.9),
  at('car', 27.8, 12.9),
  at('car', 20.2, 17.3),
  at('car', 27.8, 17.3),
  at('hydrant', 16.2, 13.6),
  at('dumpster', 17.3, 18.9),
  at('newsstand', 29, 10.4),
  at('truck', 24.4, 18.9),
  loose('cone', 18.4, 15.1),
  loose('cone', 25.6, 15.2),
  loose('cone', 29.2, 15.1),
  loose('mailbox', 15.4, 9.8),
];

export const MAPS: Record<MapId, StreetMap> = {
  corner: {
    id: 'corner', name: 'The Corner', blurb: 'One street, close quarters', w: ARENA.w, d: ARENA.d, layout: LAYOUT, spawns: MAYHEM_SPAWNS, solids: ARENA.solids, holes: [[12.6, 7.9], [4.4, 6.1]],
  },
  strip: {
    id: 'strip', name: 'The Strip', blurb: 'Casino, park and car park', w: 30, d: 20.4, layout: STRIP, solids: [], holes: [[12.6, 7.9], [4.4, 6.1], [23.4, 6.1], [22.2, 16.6]],
    spawns: [
      [4.4, 3.4], [16.2, 11.8], [17, 1.4], [1.8, 11.9], [8.4, 2.6], [22, 2.4], [28.6, 3], [27.6, 7], [4.4, 16.6], [10.4, 17], [15.6, 16.4], [22.2, 11.2], [24, 15], [28.8, 19.2], [18.6, 7], [7.6, 6.9], [1.2, 19.4], [12.6, 11.4],
    ],
  },
};
/** Enough people to fill the bigger one. */
export const CROWD = 5;
export const chooseMap = (choice: MapChoice, players: number): MapId => (choice === 'auto' ? (players >= CROWD ? 'strip' : 'corner') : choice);
