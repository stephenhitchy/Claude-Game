import { ARENA, type Solid } from '../arena.ts';
import type { Gigs } from './gigs.ts';
import { AIRPORT, AIRPORT_GIGS, AIRPORT_HOLES, AIRPORT_SPAWNS } from './airport.ts';
import { CANAL, CANAL_GIGS, CANAL_HOLES, CANAL_SPAWNS } from './canal.ts';
import { CASINO, CASINO_GIGS, CASINO_HOLES, CASINO_SPAWNS } from './casino.ts';
import { DEADLETTER, DEADLETTER_GIGS, DEADLETTER_HOLES, DEADLETTER_SPAWNS } from './deadletter.ts';
import { DESERT, DESERT_GIGS, DESERT_HOLES, DESERT_SPAWNS } from './desert.ts';
import { DISTRICT, DISTRICT_GIGS, DISTRICT_SPAWNS } from './district.ts';
import { FOREST, FOREST_GIGS, FOREST_HOLES, FOREST_SPAWNS } from './forest.ts';
import { MANOR, MANOR_GIGS, MANOR_HOLES, MANOR_SPAWNS } from './manor.ts';
import { MINE, MINE_GIGS, MINE_HOLES, MINE_SPAWNS } from './mine.ts';
import { PLACES, plinth, SPARE, station } from './pads.ts';
import { PENTHOUSE, PENTHOUSE_GIGS, PENTHOUSE_HOLES, PENTHOUSE_SPAWNS } from './penthouse.ts';
import { SITE, SITE_GIGS, SITE_HOLES, SITE_SPAWNS } from './site.ts';
import { STRIP, STRIP_GIGS, STRIP_HOLES, STRIP_SPAWNS } from './strip.ts';
import { YARD, YARD_GIGS, YARD_HOLES, YARD_SPAWNS } from './yard.ts';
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
  /** Where the items are: one platform each, and the first one listed is the good one. The same places every round. */
  pads: ReadonlyArray<Spot>;
  /** Where health is, and where all of it is. */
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
  /** The things that only happen here. */
  gigs?: Gigs;
  /** The casino still has its duck. */
  duck?: boolean;
  /** The shapes are meant and the surfaces are not. Not for Auto, and not finished. */
  greybox?: boolean;
  /** Floors above floors: the overhead camera takes off the ones above you. */
  storeys?: boolean;
  /** How many it was made for. Any number may still come. */
  best?: number;
}
export type Spot = readonly [x: number, y: number, z?: number];
export const MAP_IDS = ['corner', 'strip', 'yard', 'district', 'penthouse', 'canal', 'mine', 'forest', 'manor', 'site', 'airport', 'desert', 'casino', 'deadletter'] as const;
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

const places = (id: MapId): Pick<StreetMap, 'pads' | 'food' | 'feast'> => ({ pads: PLACES[id].items, food: PLACES[id].health, feast: PLACES[id].full });
export const MAPS: Record<MapId, StreetMap> = {
  yard: {
    id: 'yard', name: 'The Scrapyard', blurb: 'Mind the dog. Mind the magnet. Mind', away: true, w: 36, d: 28, layout: YARD, solids: [], holes: YARD_HOLES, shut: true, tall: true, gigs: YARD_GIGS,
    spawns: YARD_SPAWNS, ...places('yard'),
  },
  site: {
    id: 'site', name: 'The Building Site', blurb: 'Three floors, half of them in, and a show home made of plasterboard', w: 34, d: 28, layout: SITE, solids: [], away: true, tall: true, shut: true, gigs: SITE_GIGS,
    holes: SITE_HOLES, spawns: SITE_SPAWNS, ...places('site'),
  },
  airport: {
    id: 'airport', name: 'Gate 13', blurb: 'One airplane, one engine, and an emergency slide that ends in it', w: 38, d: 30, layout: AIRPORT, solids: [], away: true, tall: true, shut: true, gigs: AIRPORT_GIGS,
    holes: AIRPORT_HOLES, spawns: AIRPORT_SPAWNS, ...places('airport'),
  },
  desert: {
    id: 'desert', name: 'High Noon', blurb: 'A saloon, a tomb, a canyon, and a train that does not stop', w: 38, d: 30, layout: DESERT, solids: [], away: true, tall: true, shut: true, gigs: DESERT_GIGS,
    holes: DESERT_HOLES, spawns: DESERT_SPAWNS, ...places('desert'),
  },
  casino: {
    id: 'casino', name: 'All In', blurb: 'Inside the Lucky Duck: roulette to stand on, and a pinball machine that needs a ball', w: 36, d: 30, layout: CASINO, solids: [], away: true, tall: true, shut: true, gigs: CASINO_GIGS,
    holes: CASINO_HOLES, spawns: CASINO_SPAWNS, ...places('casino'),
  },
  deadletter: {
    id: 'deadletter', name: 'Dead Letter', blurb: 'A sorting depot, at night. A greybox: the shapes are real and nothing else is', w: 34, d: 29, layout: DEADLETTER, solids: [], away: true, tall: true, shut: true, greybox: true, storeys: true, best: 4, gigs: DEADLETTER_GIGS,
    holes: DEADLETTER_HOLES, spawns: DEADLETTER_SPAWNS, ...places('deadletter'),
  },
  corner: {
    id: 'corner', name: 'The Corner', blurb: 'One street, close quarters', w: ARENA.w, d: ARENA.d, layout: CORNER, spawns: MAYHEM_SPAWNS, gigs: { claw: { x0: 1.5, y0: 4.6, x1: 10, y1: 12.3, home: [1, 11.4] }, passages: PHONES.map(([x, y], i) => ({ at: [x, y - 0.68, 0], r: 0.42, to: [PHONES[1 - i]![0], PHONES[1 - i]![1] - 1.6, 0], v: [0, -4, 5], look: 'phone' })) }, solids: ARENA.solids, holes: [[12.6, 7.9], [4.4, 6.1]],
    ...places('corner'),
  },
  strip: {
    id: 'strip', name: 'The Strip', blurb: 'Casino, park, car park, and a way over the road', w: 30, d: 20.4, layout: STRIP, strip: true, tall: true, duck: true, gigs: STRIP_GIGS, solids: [], holes: STRIP_HOLES,
    spawns: STRIP_SPAWNS, ...places('strip'),
  },
  district: {
    id: 'district', name: 'The Roost District', blurb: 'Plaza, car park, rooftops, and room for everybody', w: 40, d: 32, layout: DISTRICT, solids: [], strip: true, tall: true, gigs: DISTRICT_GIGS,
    holes: [[12.6, 7.9], [4.4, 6.1], [23.4, 6.1], [33.2, 7.9], [13.9, 22.4], [31.6, 23.4]], spawns: DISTRICT_SPAWNS, ...places('district'),
  },
  penthouse: {
    id: 'penthouse', name: 'The Penthouse', blurb: 'Two towers, a helipad, and a pool with one side missing', w: 36, d: 28, layout: PENTHOUSE, solids: [], away: true, tall: true, shut: true, gigs: PENTHOUSE_GIGS,
    holes: PENTHOUSE_HOLES, spawns: PENTHOUSE_SPAWNS, ...places('penthouse'),
  },
  canal: {
    id: 'canal', name: 'The Canal', blurb: 'Three quays, a lock, a pub, and a ride at the end of the pier', w: 36, d: 30, layout: CANAL, solids: [], away: true, tall: true, shut: true, gigs: CANAL_GIGS,
    holes: CANAL_HOLES, spawns: CANAL_SPAWNS, ...places('canal'),
  },
  mine: {
    id: 'mine', name: 'Fool\'s Gold', blurb: 'Three levels, runaway carts and a nervous ceiling', w: 36, d: 28, layout: MINE, solids: [], away: true, tall: true, shut: true, gigs: MINE_GIGS,
    holes: MINE_HOLES, spawns: MINE_SPAWNS, ...places('mine'),
  },
  forest: {
    id: 'forest', name: 'The Understory', blurb: 'A river, a road through the treetops, and one boulder', w: 36, d: 30, layout: FOREST, solids: [], away: true, tall: true, shut: true, gigs: FOREST_GIGS,
    holes: FOREST_HOLES, spawns: FOREST_SPAWNS, ...places('forest'),
  },
  manor: {
    id: 'manor', name: 'Quiet Hours', blurb: 'A haunted guest house, secret ways and all', w: 34, d: 28, layout: MANOR, solids: [], away: true, tall: true, shut: true, gigs: MANOR_GIGS,
    holes: MANOR_HOLES, spawns: MANOR_SPAWNS, ...places('manor'),
  },
};
// The platforms are part of the floor, so everybody agrees about where they are, including people's feet.
for (const map of Object.values(MAPS)) Object.assign(map, { layout: [...map.layout, ...map.pads.map(plinth), ...map.food.map(station), ...(map.feast ? [station(map.feast)] : [])] });

/** The same place with the spare platforms put out. They come after everything else, so nothing that was already there is called anything different. */
const ROOMIER = new Map<MapId, StreetMap>(Object.entries(SPARE).map(([id, more]) => {
  const map = MAPS[id as MapId];
  return [id as MapId, { ...map, pads: [...map.pads, ...more], layout: [...map.layout, ...more.map(plinth)] }];
}));
/** Could there be more platforms here than there usually are? */
export const roomFor = (id: MapId): boolean => ROOMIER.has(id);
/** What a round is on. Everybody asks here, with the same two answers from the room, so that a screen and the server never have different floors. */
export const streetOf = (id: MapId, spare = false): StreetMap => (spare && ROOMIER.get(id)) || MAPS[id];

/** Enough people to fill the bigger ones. */
export const CROWD = 4;
export const MOB = 6;
/** Where a night goes, by how many came. A different street every round, and round again after the last. */
const TURNS: Record<'few' | 'some' | 'many', readonly MapId[]> = {
  few: ['corner', 'yard', 'manor', 'penthouse', 'site', 'mine', 'airport', 'canal', 'desert', 'casino', 'forest'],
  some: ['strip', 'casino', 'yard', 'desert', 'airport', 'site', 'manor', 'canal', 'penthouse', 'mine', 'forest'],
  many: ['casino', 'yard', 'desert', 'airport', 'district', 'canal', 'site', 'forest', 'penthouse', 'mine', 'manor', 'strip'],
};
/** Which sizes of crowd Auto would bring here. */
export const goodWith = (id: MapId): Array<keyof typeof TURNS> => (['few', 'some', 'many'] as const).filter((k) => TURNS[k].includes(id));
/** `round` is how many have been played already. */
export function chooseMap(choice: MapChoice, players: number, round = 0): MapId {
  if (choice !== 'auto') return choice;
  const turns = TURNS[players >= MOB ? 'many' : players >= CROWD ? 'some' : 'few'];
  return turns[round % turns.length]!;
}
