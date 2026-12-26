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
import { STRIP, STRIP_FOOD, STRIP_GIGS, STRIP_HOLES, STRIP_SPAWNS } from './strip.ts';
import { YARD, YARD_FOOD, YARD_GIGS, YARD_HOLES, YARD_SPAWNS } from './yard.ts';
import { at, LAYOUT, MAYHEM_SPAWNS, type Placed, slab } from './things.ts';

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
    id: 'strip', name: 'The Strip', blurb: 'Casino, park, car park, and a way over the road', w: 30, d: 20.4, layout: STRIP, strip: true, tall: true, duck: true, gigs: STRIP_GIGS, solids: [], holes: STRIP_HOLES,
    spawns: STRIP_SPAWNS, food: STRIP_FOOD, feast: [13.8, 7.2],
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
  many: ['casino', 'yard', 'desert', 'airport', 'district', 'canal', 'site', 'forest', 'penthouse', 'mine', 'manor', 'strip'],
};
/** `round` is how many have been played already. */
export function chooseMap(choice: MapChoice, players: number, round = 0): MapId {
  if (choice !== 'auto') return choice;
  const turns = TURNS[players >= MOB ? 'many' : players >= CROWD ? 'some' : 'few'];
  return turns[round % turns.length]!;
}
