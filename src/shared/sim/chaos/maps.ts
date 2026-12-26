import { ARENA, type Solid } from '../arena.ts';
import type { Gigs } from './gigs.ts';
import { AIRPORT, AIRPORT_FOOD, AIRPORT_GIGS, AIRPORT_HOLES, AIRPORT_SPAWNS } from './airport.ts';
import { CANAL, CANAL_FOOD, CANAL_GIGS, CANAL_HOLES, CANAL_SPAWNS } from './canal.ts';
import { CASINO, CASINO_FOOD, CASINO_GIGS, CASINO_HOLES, CASINO_SPAWNS } from './casino.ts';
import { DESERT, DESERT_FOOD, DESERT_GIGS, DESERT_HOLES, DESERT_SPAWNS } from './desert.ts';
import { DISTRICT, DISTRICT_FOOD, DISTRICT_GIGS, DISTRICT_SPAWNS } from './district.ts';
import { FOREST, FOREST_FOOD, FOREST_GIGS, FOREST_HOLES, FOREST_SPAWNS } from './forest.ts';
import { MANOR, MANOR_FOOD, MANOR_GIGS, MANOR_HOLES, MANOR_SPAWNS } from './manor.ts';
import { MINE, MINE_FOOD, MINE_GIGS, MINE_HOLES, MINE_SPAWNS } from './mine.ts';
import { PENTHOUSE, PENTHOUSE_FOOD, PENTHOUSE_GIGS, PENTHOUSE_HOLES, PENTHOUSE_SPAWNS } from './penthouse.ts';
import { SITE, SITE_FOOD, SITE_GIGS, SITE_HOLES, SITE_SPAWNS } from './site.ts';
import { YARD, YARD_FOOD, YARD_GIGS, YARD_HOLES, YARD_SPAWNS } from './yard.ts';
import { at, LAYOUT, loose, MAYHEM_SPAWNS, type Placed, slab } from './things.ts';

/** A street to fight on. The server, every client and both renderers read the same one. */
export interface StreetMap {
  id: MapId;
  name: string;
  /** For the host, choosing. */
  blurb: string;
  /** Tiles along the shops, and tiles from the shop fronts to the railing. */
  w: number;
  d: number;
  /** Everything there at the start. The index is the thing's id, so there is a limit: `FIRST_LOOSE_ID`. */
  layout: readonly Placed[];
  /** x, y, and how high up if not on the ground. */
  spawns: ReadonlyArray<Spot>;
  /** Places coins may not land besides wherever something is standing. */
  solids: readonly Solid[];
  /** Manholes. Whatever goes down one comes up another. */
  holes: ReadonlyArray<Spot>;
  /** Where food turns up, and where the good one does. */
  food: ReadonlyArray<Spot>;
  feast?: Spot;
  /** The road is shut: no taxis, no cash van. */
  shut?: boolean;
  /** Has more than one floor, so bots plan their way about. */
  tall?: boolean;
  /** Goes past the corner: the casino, the diner, the cinema and the park are there too. */
  strip?: boolean;
  /** Nowhere near the corner. It has its own ground and its own view, and everybody waits for it outside The Roost. */
  away?: boolean;
  /** What going over the edge costs, if it is farther down than usual. */
  drop?: number;
  /** The things that only happen here. */
  gigs?: Gigs;
  /** The casino still has its duck. */
  duck?: boolean;
}
export type Spot = readonly [x: number, y: number, z?: number];
export const MAP_IDS = ['corner', 'strip', 'yard', 'district', 'penthouse', 'canal', 'mine', 'forest', 'manor', 'site', 'airport', 'desert', 'casino'] as const;
export type MapId = (typeof MAP_IDS)[number];
/** What a host may choose. `auto` goes somewhere else every round, and looks at how many people turned up. */
export const MAP_CHOICES = ['auto', ...MAP_IDS] as const;
export type MapChoice = (typeof MAP_CHOICES)[number];


/** Over the night train. It goes by every thirteen seconds, and so does whatever was standing on it. */
const TRAIN = { up: 4.6, every: 13, lasts: 1.3, from: 6 } as const;
const grate = (x: number, y: number, w: number, d: number) => slab('deck', x, y, 0, w, d, 0.03, { look: 'grate', gust: TRAIN });
/** Two of them, on the same line. */
const PHONES = [[7.2, 12.4], [17.4, 12.4]] as const;
/** What the corner has that nobody else does: the train underneath, and the arcade's idea of a prize. */
const CORNER: readonly Placed[] = [
  ...LAYOUT,
  grate(6.4, 11.1, 1.6, 1.1),
  grate(14.6, 1.95, 1.2, 1.1),
  grate(12.95, 9.65, 1.3, 1),
  at('cabinet', 0.6, 12.4),
  // The awnings have been repaired. With what, nobody has asked.
  slab('deck', 6.9, 0.8, 1.6, 2.8, 1.4, 0.16, { look: 'awning', paint: '#c93a2c', spring: 10.5 }),
  slab('deck', 15.2, 0.8, 1.6, 2.4, 1.4, 0.16, { look: 'awning', paint: '#2f9a8a', spring: 10.5 }),
  // They still work. Nobody knows who is paying for them.
  ...PHONES.map(([x, y]) => slab('deck', x, y, 0, 0.95, 0.8, 1.95, { look: 'phone', paint: '#5a3fc0' })),
  at('lever', 10.4, 9.35, { pulls: 'taxi' }),
];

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
  loose('cone', 29.2, 15.1),
  loose('mailbox', 15.4, 9.8),
  // Outside the casino, for people who were not going to make it to the door.
  at('slots', 19.6, 2.95),
  // For children, until ten, and for everybody else after that.
  slab('deck', 2.5, 16.7, 0, 2.6, 2.6, 0.16, { look: 'tile', paint: '#5fd0ff', round: true, turns: 2 }),
  // In one end, through the brushes, and out of the other. It does not check that you are a car.
  slab('deck', 25.4, 15.1, 0, 5, 1.9, 0.05, { look: 'wash', slip: 0.2, belt: { x: 3, y: 0 }, gust: { up: 2.6, every: 6, lasts: 0.8 } }),
  slab('deck', 25.4, 14.05, 0, 5, 0.2, 1.1, { look: 'wash', paint: '#3f8fd8' }),
  slab('deck', 25.4, 16.15, 0, 5, 0.2, 1.1, { look: 'wash', paint: '#3f8fd8' }),
  at('lever', 11, 13.1, { pulls: 'taxi' }),
];

export const MAPS: Record<MapId, StreetMap> = {
  yard: {
    id: 'yard', name: 'The Scrapyard', blurb: 'Mind the dog. Mind the magnet. Mind', away: true, w: 36, d: 28, layout: YARD, solids: [], holes: YARD_HOLES, shut: true, tall: true, gigs: YARD_GIGS,
    spawns: YARD_SPAWNS, food: YARD_FOOD, feast: [9.4, 15.2],
  },
  site: {
    id: 'site', name: 'The Building Site', blurb: 'Three floors, half of them in, and a show home made of plasterboard', w: 34, d: 28, layout: SITE, solids: [], away: true, tall: true, shut: true, drop: 120, gigs: SITE_GIGS,
    holes: SITE_HOLES, spawns: SITE_SPAWNS, food: SITE_FOOD, feast: [1.6, 2.4, 7.2],
  },
  airport: {
    id: 'airport', name: 'Gate 13', blurb: 'One airplane, one engine, and an emergency slide that ends in it', w: 38, d: 30, layout: AIRPORT, solids: [], away: true, tall: true, shut: true, drop: 110, gigs: AIRPORT_GIGS,
    holes: AIRPORT_HOLES, spawns: AIRPORT_SPAWNS, food: AIRPORT_FOOD, feast: [34.6, 14.9, 5.6],
  },
  desert: {
    id: 'desert', name: 'High Noon', blurb: 'A saloon, a tomb, a canyon, and a train that does not stop', w: 38, d: 30, layout: DESERT, solids: [], away: true, tall: true, shut: true, drop: 120, gigs: DESERT_GIGS,
    holes: DESERT_HOLES, spawns: DESERT_SPAWNS, food: DESERT_FOOD, feast: [19, 2.2],
  },
  casino: {
    id: 'casino', name: 'All In', blurb: 'Inside the Lucky Duck: roulette to stand on, and a pinball machine that needs a ball', w: 36, d: 30, layout: CASINO, solids: [], away: true, tall: true, shut: true, drop: 110, gigs: CASINO_GIGS,
    holes: CASINO_HOLES, spawns: CASINO_SPAWNS, food: CASINO_FOOD, feast: [28, 2.6, 0.6],
  },
  corner: {
    id: 'corner', name: 'The Corner', blurb: 'One street, close quarters', w: ARENA.w, d: ARENA.d, layout: CORNER, spawns: MAYHEM_SPAWNS, gigs: { claw: { x0: 1.5, y0: 4.6, x1: 10, y1: 12.3, home: [1, 11.4] }, passages: PHONES.map(([x, y], i) => ({ at: [x, y - 0.68, 0], r: 0.42, to: [PHONES[1 - i]![0], PHONES[1 - i]![1] - 1.6, 0], v: [0, -4, 5], look: 'phone' })) }, solids: ARENA.solids, holes: [[12.6, 7.9], [4.4, 6.1]],
    food: [[5.6, 2.1], [1.3, 11], [16.6, 6.2], [10.4, 11.2]], feast: [9, 6.4],
  },
  strip: {
    id: 'strip', name: 'The Strip', blurb: 'Casino, park and car park', w: 30, d: 20.4, layout: STRIP, strip: true, duck: true, gigs: { spinners: [{ x: 24.4, y: 14.75, z: 0.15, r: 0.75, arms: 4, pace: 5, look: 'brush' }, { x: 26.2, y: 15.5, z: 0.15, r: 0.75, arms: 4, pace: -5, look: 'brush' }] }, solids: [], holes: [[12.6, 7.9], [4.4, 6.1], [23.4, 6.1], [22.2, 16.6]],
    food: [[5.6, 2.1], [1.3, 11], [16.6, 6.2], [10.4, 11.2], [21, 2.2], [27.4, 9.6], [4, 18.4], [18.4, 15.4]], feast: [14.6, 7.2],
    spawns: [
      [4.4, 3.4], [16.2, 11.8], [17, 1.4], [1.8, 11.9], [8.4, 2.6], [22, 2.4], [28.6, 3], [27.6, 7], [4.4, 16.6], [10.4, 17], [15.6, 16.4], [22.2, 11.2], [20.4, 15.1], [28.8, 19.2], [18.6, 7], [7.6, 6.9], [1.2, 19.4], [12.6, 11.4],
    ],
  },
  district: {
    id: 'district', name: 'The Roost District', blurb: 'Plaza, car park, rooftops, and room for everybody', w: 40, d: 32, layout: DISTRICT, solids: [], strip: true, tall: true, gigs: DISTRICT_GIGS,
    holes: [[12.6, 7.9], [4.4, 6.1], [23.4, 6.1], [33.2, 7.9], [13.9, 22.4], [31.6, 23.4]], spawns: DISTRICT_SPAWNS, food: DISTRICT_FOOD, feast: [8.6, 26, 0.14],
  },
  penthouse: {
    id: 'penthouse', name: 'The Penthouse', blurb: 'Two towers, a helipad, and a pool with one side missing', w: 36, d: 28, layout: PENTHOUSE, solids: [], away: true, tall: true, shut: true, drop: 190, gigs: PENTHOUSE_GIGS,
    holes: PENTHOUSE_HOLES, spawns: PENTHOUSE_SPAWNS, food: PENTHOUSE_FOOD, feast: [34.6, 15.4],
  },
  canal: {
    id: 'canal', name: 'The Canal', blurb: 'Three quays, a lock, a pub, and a ride at the end of the pier', w: 36, d: 30, layout: CANAL, solids: [], away: true, tall: true, shut: true, gigs: CANAL_GIGS,
    holes: CANAL_HOLES, spawns: CANAL_SPAWNS, food: CANAL_FOOD, feast: [25.9, 6.3, 1.2],
  },
  mine: {
    id: 'mine', name: 'Fool\'s Gold', blurb: 'Three levels, runaway carts and a nervous ceiling', w: 36, d: 28, layout: MINE, solids: [], away: true, tall: true, shut: true, drop: 120, gigs: MINE_GIGS,
    holes: MINE_HOLES, spawns: MINE_SPAWNS, food: MINE_FOOD, feast: [30, 16.4],
  },
  forest: {
    id: 'forest', name: 'The Understory', blurb: 'A river, a road through the treetops, and one boulder', w: 36, d: 30, layout: FOREST, solids: [], away: true, tall: true, shut: true, drop: 120, gigs: FOREST_GIGS,
    holes: FOREST_HOLES, spawns: FOREST_SPAWNS, food: FOREST_FOOD, feast: [26.8, 6.7, 1.2],
  },
  manor: {
    id: 'manor', name: 'Quiet Hours', blurb: 'A haunted guest house, secret ways and all', w: 34, d: 28, layout: MANOR, solids: [], away: true, tall: true, shut: true, gigs: MANOR_GIGS,
    holes: MANOR_HOLES, spawns: MANOR_SPAWNS, food: MANOR_FOOD, feast: [10.5, 6.9],
  },
};
/** Enough people to fill the bigger ones. */
export const CROWD = 4;
export const MOB = 6;
/** Where a night goes, by how many came. A different street every round, and round again after the last. */
const TURNS: Record<'few' | 'some' | 'many', readonly MapId[]> = {
  few: ['corner', 'yard', 'manor', 'penthouse', 'site', 'mine', 'airport', 'canal', 'desert', 'casino', 'forest'],
  some: ['strip', 'casino', 'yard', 'desert', 'airport', 'site', 'manor', 'canal', 'penthouse', 'mine', 'forest'],
  many: ['district', 'casino', 'desert', 'airport', 'canal', 'site', 'forest', 'penthouse', 'mine', 'manor', 'strip'],
};
/** `round` is how many have been played already. */
export function chooseMap(choice: MapChoice, players: number, round = 0): MapId {
  if (choice !== 'auto') return choice;
  const turns = TURNS[players >= MOB ? 'many' : players >= CROWD ? 'some' : 'few'];
  return turns[round % turns.length]!;
}
