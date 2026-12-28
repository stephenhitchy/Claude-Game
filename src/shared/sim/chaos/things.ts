import { TICK_DT } from '../../constants.ts';
import { ARENA, type Beat, type Gust, type Solid } from '../arena.ts';
import { weapon, type WeaponId } from './weapons.ts';

/**
 * Physical properties of every object in the street. The world has no special
 * cases for "taxi hits hydrant": things have mass, bounce and toughness, and
 * a few have something to say when they break.
 */
export interface ThingSpec {
  /** With its article, for sentences: "a vending machine". */
  a: string;
  mass: number;
  radius: number;
  height: number;
  /** 0 thuds, 1 bounces forever. */
  bounce: number;
  /** Ground drag, tiles per second squared. Low means it rolls. */
  drag: number;
  /** Punishment it takes before breaking. Infinity never breaks. */
  hp: number;
  /** Repair bill in dollars. */
  value: number;
  /** Multiplies the damage it does to an owl it hits. */
  hurt: number;
  /** Seconds before a loose one is tidied away. */
  ttl?: number;
  /** Footprint when it cannot be walked through. Circles use `radius`. */
  rect?: { w: number; d: number };
  onBreak?: 'glass' | 'garbage' | 'geyser' | 'cans' | 'wreck' | 'sparks' | 'rubble' | 'food' | 'gear' | 'collapse' | 'feathers' | 'parcel';
  /** Part of the ground: walked on, slept under, and never picked up. Its size is on the map. */
  slab?: boolean;
  /** Carries current. Stand it in something live and it is live too. */
  metal?: boolean;
  /** Catches fire, and passes it on. */
  burns?: boolean;
  /** Something falls out when it is hit hard enough. See block.ts. */
  holds?: 'snacks' | 'rubbish' | 'mess';
  /** Complains, loudly, about being touched. */
  alarm?: boolean;
  /** Does something when it is hit. */
  machine?: boolean;
  /** Still in the way after breaking. */
  stands?: boolean;
  weapon?: WeaponId;
  explosive?: boolean;
  /** Goes the way it points, hardly slows down, and leaves by itself on a slope. Anything done from on top of it pushes it the other way. */
  wheels?: boolean;
  /** Somebody can get in: how high up they sit, and how many of them there is room for. */
  seat?: { up: number; room: number };
  /** Goes any way it is pushed, and turns round while it does. */
  castors?: boolean;
  /** The weapon this was, a moment ago. What it is called, what it sounds like and who is to blame go by that. */
  was?: WeaponId;
}

export const THINGS = {
  truck: { a: 'a pizza truck', mass: 60, radius: 1.5, height: 2.1, bounce: 0.3, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 4.2, d: 1.8 }, stands: true, metal: true },
  dumpster: { a: 'a dumpster', mass: 40, radius: 1, height: 1.1, bounce: 0.35, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 2, d: 1.2 }, stands: true, metal: true, holds: 'rubbish' },
  planter: { a: 'a planter', mass: 14, radius: 0.8, height: 1, bounce: 0.2, drag: 20, hp: 80, value: 260, hurt: 1, rect: { w: 2, d: 0.9 }, onBreak: 'rubble', burns: true },
  newsstand: { a: 'a newsstand', mass: 12, radius: 0.8, height: 1.6, bounce: 0.2, drag: 20, hp: 60, value: 900, hurt: 1, rect: { w: 1.3, d: 1.3 }, onBreak: 'rubble', burns: true },
  bench: { a: 'a park bench', mass: 6, radius: 0.7, height: 0.8, bounce: 0.3, drag: 16, hp: 45, value: 340, hurt: 1, rect: { w: 2.2, d: 0.8 }, onBreak: 'rubble', burns: true },
  car: { a: 'an illegally parked car', mass: 30, radius: 1, height: 1.1, bounce: 0.3, drag: 20, hp: 70, value: 8400, hurt: 1, rect: { w: 2.4, d: 1.1 }, onBreak: 'wreck', stands: true, explosive: true, metal: true, alarm: true },
  vending: { a: 'a vending machine', mass: 16, radius: 0.5, height: 1.8, bounce: 0.2, drag: 20, hp: 42, value: 3200, hurt: 1.2, rect: { w: 0.95, d: 0.8 }, onBreak: 'cans', stands: true, metal: true, holds: 'snacks' },
  lamp: { a: 'a street light', mass: 20, radius: 0.22, height: 3, bounce: 0.5, drag: 20, hp: 48, value: 1900, hurt: 1, onBreak: 'sparks', stands: true, metal: true },
  hydrant: { a: 'a fire hydrant', mass: 20, radius: 0.28, height: 0.8, bounce: 0.4, drag: 20, hp: 38, value: 1400, hurt: 1, onBreak: 'geyser', metal: true },
  sign: { a: 'a hanging sign', mass: 8, radius: 0.75, height: 0.6, bounce: 0.15, drag: 14, hp: 60, value: 700, hurt: 2.4, onBreak: 'rubble', ttl: 9 },
  window: { a: 'a shop window', mass: 2, radius: 0.75, height: 1.6, bounce: 0, drag: 10, hp: 8, value: 450, hurt: 1, onBreak: 'glass' },

  trash: { a: 'a trash can', mass: 1.3, radius: 0.34, height: 0.8, bounce: 0.45, drag: 4.5, hp: 22, value: 60, hurt: 1.5, onBreak: 'garbage', burns: true },
  mailbox: { a: 'a mailbox', mass: 2.2, radius: 0.36, height: 1, bounce: 0.3, drag: 7, hp: 46, value: 380, hurt: 1.7, onBreak: 'rubble', metal: true },
  table: { a: 'a restaurant table', mass: 1.6, radius: 0.5, height: 0.8, bounce: 0.3, drag: 6, hp: 20, value: 210, hurt: 1.4, onBreak: 'rubble', burns: true },
  cone: { a: 'a traffic cone', mass: 0.4, radius: 0.24, height: 0.6, bounce: 0.6, drag: 5, hp: 40, value: 25, hurt: 1.1 },

  taxi: { a: 'a taxi', mass: 26, radius: 0.95, height: 1.2, bounce: 0.45, drag: 6.5, hp: 95, value: 12_000, hurt: 1.5, ttl: 6, onBreak: 'wreck', explosive: true, metal: true },
  tire: { a: 'a loose tire', mass: 1.8, radius: 0.34, height: 0.7, bounce: 0.82, drag: 0.7, hp: Infinity, value: 0, hurt: 2.3, ttl: 11 },
  can: { a: 'a can of soda', mass: 0.35, radius: 0.15, height: 0.3, bounce: 0.6, drag: 3, hp: Infinity, value: 0, hurt: 2.2, ttl: 7 },
  fridge: { a: 'a refrigerator', mass: 11, radius: 0.6, height: 1.7, bounce: 0.18, drag: 12, hp: 60, value: 1100, hurt: 1.7, ttl: 14, onBreak: 'food', metal: true },
  peel: { a: 'a banana peel', mass: 0.1, radius: 0.3, height: 0.1, bounce: 0.1, drag: 6, hp: Infinity, value: 0, hurt: 0, ttl: 25 },
  raccoon: { a: 'a raccoon', mass: 0.9, radius: 0.32, height: 0.6, bounce: 0.4, drag: 9, hp: 24, value: 0, hurt: 1, ttl: 10 },

  pan: { a: 'a frying pan', mass: 1, radius: 0.3, height: 0.3, bounce: 0.94, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'pan' },
  bat: { a: 'a baseball bat', mass: 0.9, radius: 0.34, height: 0.3, bounce: 0.6, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'bat' },
  duck: { a: 'a rubber duck', mass: 0.6, radius: 0.28, height: 0.5, bounce: 0.74, drag: 3.2, hp: Infinity, value: 0, hurt: 0.4, ttl: 24, weapon: 'duck', explosive: true },
  button: { a: 'a mystery button', mass: 0.6, radius: 0.3, height: 0.3, bounce: 0.4, drag: 6, hp: Infinity, value: 0, hurt: 0.5, ttl: 24, weapon: 'button' },

  // Technically furniture. Do not tell him.
  bouncer: { a: 'the bouncer', mass: 90, radius: 0.55, height: 2.2, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true },
  fountain: { a: 'a fountain', mass: 90, radius: 1.45, height: 0.75, bounce: 0.3, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true },
  tree: { a: 'a tree', mass: 24, radius: 0.3, height: 2.9, bounce: 0.35, drag: 20, hp: 64, value: 800, hurt: 1, onBreak: 'rubble', stands: true, burns: true },
  van: { a: 'the cash van', mass: 90, radius: 1.3, height: 1.7, bounce: 0.3, drag: 30, hp: 240, value: 9000, hurt: 1, rect: { w: 3.1, d: 1.5 }, stands: true, metal: true },
  statue: { a: 'a giant golden duck', mass: 60, radius: 1.15, height: 2.3, bounce: 0.6, drag: 1.05, hp: Infinity, value: 0, hurt: 2.4, stands: true },

  // Deliveries, and what the neighbours had to hand.
  crate: { a: 'a delivery', mass: 5, radius: 0.5, height: 0.9, bounce: 0.2, drag: 12, hp: 12, value: 90, hurt: 0.6, onBreak: 'gear', burns: true, ttl: 40 },
  lid: { a: 'a manhole cover', mass: 3, radius: 0.42, height: 0.16, bounce: 0.72, drag: 3.4, hp: Infinity, value: 0, hurt: 2, metal: true, ttl: 14 },
  boot: { a: 'a boot', mass: 0.7, radius: 0.26, height: 0.4, bounce: 0.55, drag: 6, hp: Infinity, value: 0, hurt: 1.9, burns: true, ttl: 12 },
  pot: { a: 'a flowerpot', mass: 1.4, radius: 0.3, height: 0.6, bounce: 0.1, drag: 9, hp: 7, value: 45, hurt: 1.6, onBreak: 'rubble', ttl: 12 },
  toaster: { a: 'a toaster', mass: 1.1, radius: 0.28, height: 0.4, bounce: 0.3, drag: 7, hp: 9, value: 70, hurt: 1.7, onBreak: 'sparks', metal: true, ttl: 12 },
  piano: { a: 'a piano', mass: 18, radius: 0.8, height: 1.2, bounce: 0.1, drag: 14, hp: 50, value: 14_000, hurt: 1.5, onBreak: 'rubble', burns: true, ttl: 16 },

  plunger: { a: 'a double plunger', mass: 0.8, radius: 0.3, height: 0.3, bounce: 0.6, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'plunger' },
  soda: { a: 'a shaken bottle of soda', mass: 0.7, radius: 0.24, height: 0.4, bounce: 0.9, drag: 5, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'soda' },
  mic: { a: 'a karaoke mic', mass: 0.5, radius: 0.26, height: 0.3, bounce: 0.5, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'mic' },
  disco: { a: 'a disco grenade', mass: 0.8, radius: 0.3, height: 0.5, bounce: 0.55, drag: 5, hp: Infinity, value: 0, hurt: 0.6, ttl: 24, weapon: 'disco' },
  balloons: { a: 'a bunch of party balloons', mass: 0.3, radius: 0.3, height: 0.9, bounce: 0.5, drag: 9, hp: Infinity, value: 0, hurt: 0.2, ttl: 24, weapon: 'balloons' },
  eyes: { a: 'a pair of googly eyes', mass: 0.4, radius: 0.28, height: 0.3, bounce: 0.6, drag: 7, hp: Infinity, value: 0, hurt: 0.5, ttl: 30, weapon: 'eyes' },
  drink: { a: 'an expired energy drink', mass: 0.4, radius: 0.24, height: 0.4, bounce: 0.6, drag: 6, hp: Infinity, value: 0, hurt: 0.5, ttl: 30, weapon: 'drink' },

  // Terrain. How big each one is, and how high, is on the map (Placed.size).
  deck: { a: 'a roof', mass: 90, radius: 1, height: 0.25, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, slab: true },
  ramp: { a: 'a ramp', mass: 90, radius: 1, height: 0.25, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, slab: true },
  lift: { a: 'a lift', mass: 90, radius: 1, height: 0.25, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, slab: true },
  scaffold: { a: 'some scaffolding', mass: 40, radius: 1, height: 0.25, bounce: 0.2, drag: 30, hp: 150, value: 2600, hurt: 1, onBreak: 'collapse', slab: true },
  post: { a: 'a scaffolding pole', mass: 14, radius: 0.16, height: 2.1, bounce: 0.3, drag: 20, hp: 34, value: 90, hurt: 1, onBreak: 'rubble', metal: true },
  plank: { a: 'a plank', mass: 2.6, radius: 0.42, height: 0.2, bounce: 0.25, drag: 9, hp: 30, value: 20, hurt: 1.5, onBreak: 'rubble', burns: true, ttl: 16 },

  // Each street's own. The first four are for hitting (gigs.ts); the last two are never in anybody's way, only over them.
  cabinet: { a: 'an arcade machine', mass: 40, radius: 0.6, height: 1.9, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 0.9, d: 1 }, stands: true, metal: true, machine: true },
  slots: { a: 'a slot machine', mass: 50, radius: 0.9, height: 2.6, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 1.7, d: 0.9 }, stands: true, metal: true, machine: true },
  speaker: { a: 'a very large speaker', mass: 50, radius: 0.7, height: 2, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 1.1, d: 1.1 }, stands: true, machine: true },
  ticket: { a: 'a ticket machine', mass: 40, radius: 0.4, height: 1.5, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 0.7, d: 0.6 }, stands: true, metal: true, machine: true },
  claw: { a: 'the claw', mass: 90, radius: 0.7, height: 1, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },
  ball: { a: 'a wrecking ball', mass: 90, radius: 0.8, height: 1.6, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },

  // What the big events bring with them (shows.ts).
  egg: { a: 'a goose egg', mass: 0.6, radius: 0.28, height: 0.6, bounce: 0, drag: 5, hp: Infinity, value: 0, hurt: 0.6, ttl: 9, explosive: true },
  pigeon: { a: 'a zombie pigeon', mass: 1, radius: 0.34, height: 0.8, bounce: 0.4, drag: 7, hp: 20, value: 0, hurt: 1.2, ttl: 40, onBreak: 'feathers' },
  parcel: { a: 'a care package', mass: 90, radius: 0.85, height: 1.5, bounce: 0.12, drag: 16, hp: 100, value: 0, hurt: 1, ttl: 60, onBreak: 'parcel' },

  // Further out: the mine, the forest and the house. Three are for hitting, one is waiting to be fed, and one is overhead.
  barrel: { a: 'a barrel of something', mass: 3, radius: 0.4, height: 0.9, bounce: 0.35, drag: 5, hp: 6, value: 120, hurt: 1.6, explosive: true, onBreak: 'wreck' },
  rock: { a: 'part of the ceiling', mass: 5, radius: 0.45, height: 0.8, bounce: 0.15, drag: 11, hp: 20, value: 0, hurt: 2.1, onBreak: 'rubble', ttl: 9 },
  ore: { a: 'a seam of gold', mass: 60, radius: 0.8, height: 1.5, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 1.6, d: 1 }, stands: true, machine: true },
  bell: { a: 'a bell pull', mass: 40, radius: 0.35, height: 2.2, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, machine: true },
  flytrap: { a: 'a very large plant', mass: 60, radius: 0.55, height: 1.3, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true },
  chandelier: { a: 'the chandelier', mass: 90, radius: 0.8, height: 1.2, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },
  gate: { a: 'a door', mass: 90, radius: 1, height: 0.25, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, slab: true, machine: true },
  lever: { a: 'a lever', mass: 40, radius: 0.32, height: 1.1, bounce: 0.2, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, machine: true },
  armor: { a: 'an empty suit of armor', mass: 60, radius: 0.42, height: 2, bounce: 0.1, drag: 30, hp: Infinity, value: 0, hurt: 1, stands: true, machine: true },
  boulder: { a: 'a boulder', mass: 200, radius: 0.95, height: 1.9, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },
  // The scrapyard's (scrap.ts). Neither is ever in anybody's way. They come to you.
  dog: { a: 'the dog', mass: 60, radius: 0.55, height: 1, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },
  magnet: { a: 'a very large magnet', mass: 200, radius: 1, height: 0.7, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1 },

  umbrella: { a: 'a suspicious umbrella', mass: 0.7, radius: 0.3, height: 0.3, bounce: 0.5, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'umbrella', metal: true },
  /** Waiting to be somebody's. Once it is on the road it is a `basket`, and anybody's. */
  trolley: { a: 'a shopping cart', mass: 2, radius: 0.45, height: 0.9, bounce: 0.3, drag: 9, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'trolley', metal: true },
  basket: { a: 'a shopping cart', mass: 7, radius: 0.62, height: 1.1, bounce: 0.4, drag: 0.85, hp: 80, value: 180, hurt: 1.1, ttl: 24, onBreak: 'rubble', metal: true, wheels: true, seat: { up: 0.46, room: 2 }, was: 'trolley' },
  loo: { a: 'a portable toilet', mass: 12, radius: 0.55, height: 2, bounce: 0.2, drag: 18, hp: 55, value: 650, hurt: 1.4, rect: { w: 1.05, d: 1.05 }, onBreak: 'geyser', holds: 'mess' },
  /** The same again: a `chair` is waiting to be somebody's, and a `swivel` is anybody's. A `goose` is in a box. A `honker` is not. */
  chair: { a: 'an office chair', mass: 1.8, radius: 0.4, height: 0.9, bounce: 0.35, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'chair' },
  swivel: { a: 'an office chair', mass: 3.4, radius: 0.5, height: 1.05, bounce: 0.55, drag: 1.5, hp: 46, value: 140, hurt: 1.15, ttl: 24, onBreak: 'rubble', wheels: true, castors: true, seat: { up: 0.5, room: 1 }, was: 'chair' },
  label: { a: 'a return label', mass: 0.3, radius: 0.28, height: 0.3, bounce: 0.3, drag: 7, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'label' },
  goose: { a: 'an emotional support goose', mass: 1.6, radius: 0.36, height: 0.9, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'goose' },
  honker: { a: 'a goose with opinions', mass: 1.9, radius: 0.38, height: 1.05, bounce: 0.3, drag: 6, hp: 420, value: 0, hurt: 0.3, onBreak: 'feathers', was: 'goose' },
  // The Hall of Fame. Each is waiting to be somebody's. The last three are what comes out of some of them.
  maul: { a: 'a thunder maul', mass: 2.2, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'maul' },
  lance: { a: 'a sunlance', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'lance', metal: true },
  comet: { a: 'a comet charge', mass: 0.4, radius: 0.24, height: 0.35, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'comet' },
  sniper: { a: 'a Longwatch rifle', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'sniper', metal: true },
  gunship: { a: 'a gunship', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'gunship', metal: true },
  zerohour: { a: 'Zero Hour', mass: 1.2, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'zerohour', metal: true },
  bow: { a: 'a moonstring bow', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'bow' },
  veil: { a: 'a veil potion', mass: 0.3, radius: 0.3, height: 0.35, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'veil' },
  magnum: { a: 'a Midnight magnum', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'magnum' },
  graviton: { a: 'a graviton caster', mass: 1.6, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'graviton', metal: true },
  aurum: { a: 'a gold rifle', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'aurum', metal: true },
  aegis: { a: 'an aegis flask', mass: 0.5, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'aegis' },
  piston: { a: 'a piston fist', mass: 0.9, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'piston' },
  hive: { a: 'a hornet nest', mass: 0.7, radius: 0.3, height: 0.5, bounce: 0.3, drag: 8, hp: Infinity, value: 0, hurt: 1, ttl: 24, weapon: 'hive' },
  arrow: { a: 'an arrow', mass: 0.12, radius: 0.08, height: 0.1, bounce: 0, drag: 9, hp: Infinity, value: 0, hurt: 0, ttl: 8, was: 'bow' },
  bees: { a: 'a swarm of hornets', mass: 0.1, radius: 0.3, height: 0.7, bounce: 0, drag: 0, hp: Infinity, value: 0, hurt: 0, was: 'hive' },
  chopper: { a: 'a gunship', mass: 200, radius: 0.4, height: 0.1, bounce: 0, drag: 0, hp: Infinity, value: 0, hurt: 0, was: 'gunship' },
  /** What is on the end of a crane (cargo.ts). */
  load: { a: 'a pallet of mail', mass: 200, radius: 1.3, height: 1.95, bounce: 0, drag: 30, hp: Infinity, value: 0, hurt: 1, rect: { w: 3, d: 2.2 } },
} as const satisfies Record<string, ThingSpec>;

export type ThingKind = keyof typeof THINGS;
/** Order is the wire format: append, never reorder without a protocol bump. */
export const THING_KINDS = Object.keys(THINGS) as ThingKind[];
export const thingSpec = (k: ThingKind): ThingSpec => THINGS[k];
export const kindCode = (k: ThingKind): number => THING_KINDS.indexOf(k);

export interface Placed {
  kind: ThingKind;
  /** Centre of the footprint. */
  x: number;
  y: number;
  /** How high its bottom is. Omitted means the ground. */
  z?: number;
  /** Terrain only: tiles along x and y, and how thick or tall it is. */
  size?: { w: number; d: number; h: number };
  /** Rise per tile along x or y. `size.h` is then the height at the low x, low y corner. */
  slope?: { x: number; y: number };
  /** There and back again, for ever. Everybody works out where it is from the clock. */
  path?: Path;
  /** Terrain that does something. Bounces you, carries you, blows you upwards, or slows you down. */
  spring?: number;
  belt?: { x: number; y: number };
  /** The belt only runs some of the time. */
  when?: Beat;
  gust?: Gust;
  slow?: number;
  /** As slippery as this, and going round this fast. */
  slip?: number;
  turns?: number;
  /** For things with `gives`: what it does instead, for as long as it is open. A wave, a fan, a floor that has let go. */
  opens?: Pick<Partial<Placed>, 'belt' | 'gust' | 'slow' | 'slip' | 'turns' | 'spring'>;
  /** How deep the water on it is. Owls stand on the bottom. */
  fill?: number;
  /** As wide as `size.w`, and round: a mushroom, a tree stump. */
  round?: boolean;
  /** There is no floor here. There has not been one for some time. */
  pit?: boolean;
  /** It is not always there. Doors, trapdoors, rotten boards, walls with something behind them. */
  gives?: Gives;
  /** Hitting this, or standing on it if it is a floor, sets off whatever answers to the name. */
  pulls?: string;
  /** Which way it faces, for things that swing. 0 is along +x. */
  turn?: number;
  /** `leg` holds up whatever has the same name in `stands`. Lose half the legs and it comes down. */
  leg?: string;
  stands?: string;
  /** What it is made to look like. */
  look?: 'grey' | 'office' | 'container' | 'bridge' | 'stairs' | 'boards' | 'beam' | 'parking' | 'stone' | 'pillar' | 'billboard' | 'grate' | 'fan' | 'water' | 'board' | 'float' | 'awning' | 'belt' | 'tile' | 'quay' | 'hull' | 'pit' | 'mushroom' | 'log' | 'trunk' | 'ruin' | 'thatch' | 'rock' | 'cart' | 'shack' | 'panel' | 'gallery' | 'shelf' | 'dining' | 'conservatory' | 'bed' | 'wall' | 'door' | 'crack' | 'trapdoor' | 'rotten' | 'plate' | 'glass' | 'hedge' | 'shingle' | 'bath' | 'stove' | 'crate' | 'girder' | 'totem' | 'idol' | 'root' | 'nugget' | 'tin' | 'leaf' | 'blowhole' | 'flags' | 'mire' | 'ice' | 'lock' | 'sand' | 'slide' | 'castle' | 'stud' | 'slab' | 'cement' | 'mixer' | 'digger' | 'loo' | 'plane' | 'wing' | 'engine' | 'seat' | 'tower' | 'apron' | 'butte' | 'sandstone' | 'dust' | 'quicksand' | 'grave' | 'bull' | 'well' | 'trestle' | 'rockstep' | 'chip' | 'felt' | 'rail' | 'marble' | 'vault' | 'gold' | 'roulette' | 'playfield' | 'bumper' | 'target' | 'phone' | 'wash' | 'scrap' | 'tires' | 'bus' | 'kennel' | 'ejector' | 'gondola' | 'pad' | 'med';
  paint?: string;
  /** Starts fixed to the ground or a wall. */
  fixed: boolean;
  /** Which way a wall fitting faces. */
  wall?: 'x' | 'y';
  text?: string;
  /** Windows only: top edge, width and height of the pane, for drawing. */
  glass?: readonly [top: number, wide: number, tall: number];
}

export interface Gives {
  /** Somebody coming near, somebody standing on it, somebody hitting it, or whatever pulls `name`. `fallen` is the other way round: not there at all until something of that name has come down, and there for good after that. */
  on: 'near' | 'stood' | 'hit' | 'pull' | 'fallen';
  name?: string;
  /** Seconds of warning, and how long it is gone for. */
  after?: number;
  lasts: number;
  /** How much hitting. */
  hp?: number;
  /** It does not vanish, it falls over, this way and this far. */
  topples?: readonly [x: number, y: number];
  /** For what is `fallen`: it comes up out of the floor, and whoever is standing there goes up with it. */
  rises?: boolean;
  /** Something big: seconds on its way down, and what it does to whoever is under it. */
  slow?: number;
  hurts?: number;
}

/** For writing layouts with: bolted down, not bolted down, a piece of terrain by its middle, a leg to stand one on. */
export const at = (kind: ThingKind, x: number, y: number, more: Partial<Placed> = {}): Placed => ({ kind, x, y, fixed: true, ...more });
export const loose = (kind: ThingKind, x: number, y: number, z?: number): Placed => ({ kind, x, y, fixed: false, ...(z ? { z } : {}) });
export const slab = (kind: ThingKind, x: number, y: number, z: number, w: number, d: number, h: number, more: Partial<Placed> = {}): Placed => ({ kind, x, y, z, fixed: true, size: { w, d, h }, ...more });
export const leg = (x: number, y: number, name: string): Placed => ({ kind: 'post', x, y, fixed: true, leg: name });

/** How far it goes, seconds to get there, and seconds it waits at each end. */
export interface Path {
  x?: number;
  y?: number;
  z?: number;
  go: number;
  wait: number;
  /** Seconds into its round trip that it starts. */
  from?: number;
  /** Round and round instead: corners, from where the map put it, and tiles a second. `go` and `wait` are then not used. */
  loop?: ReadonlyArray<readonly [x: number, y: number]>;
  pace?: number;
  /** Part of a line that can be sent the other way: the name of the gate whose belts it is sitting on. Only for a `loop`. */
  line?: string;
  /** Round and round the other way: a wheel this big, standing on its edge along y, starting from the bottom. `pace` is then radians a second. */
  wheel?: number;
}
/** How far round each corner of a loop is, and all the way round. */
const rounds = new WeakMap<object, number[]>();
function roundAbout(p: Path, tick: number): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
  const { loop, pace = 4 } = p as Required<Pick<Path, 'loop'>> & Path;
  let far = rounds.get(loop);
  if (!far) {
    far = [0];
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % loop.length]!;
      far!.push(far![i]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
    });
    rounds.set(loop, far);
  }
  const all = far.at(-1)!;
  // A line that has spent long enough in reverse is somewhere before it started.
  const at = ((((tick * TICK_DT + (p.from ?? 0)) * pace) % all) + all) % all;
  let i = 0;
  while (at >= far[i + 1]!) i++;
  const [a, b] = [loop[i]!, loop[(i + 1) % loop.length]!];
  const long = far[i + 1]! - far[i]!;
  const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  return { x: a[0] + dx * (at - far[i]!), y: a[1] + dy * (at - far[i]!), z: 0, vx: dx * pace, vy: dy * pace, vz: 0 };
}
/** Where a moving floor has got to at this tick, from where the map put it, and how fast it is going. */
export function along(p: Path, tick: number): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
  if (p.loop) return roundAbout(p, tick);
  if (p.wheel) {
    const { wheel: r, pace = 0.5 } = p;
    const a = (tick * TICK_DT + (p.from ?? 0)) * pace;
    return { x: 0, y: r * Math.sin(a), z: r * (1 - Math.cos(a)), vx: 0, vy: r * pace * Math.cos(a), vz: r * pace * Math.sin(a) };
  }
  const at = (n: number) => {
    const t = (n * TICK_DT + (p.from ?? 0)) % ((p.go + p.wait) * 2);
    const k = t < p.wait ? 0 : t < p.wait + p.go ? (t - p.wait) / p.go : t < p.wait * 2 + p.go ? 1 : 1 - (t - p.wait * 2 - p.go) / p.go;
    return k * k * (3 - 2 * k);
  };
  const [k, was] = [at(tick), at(tick - 1)];
  const v = (k - was) / TICK_DT;
  const [x, y, z] = [p.x ?? 0, p.y ?? 0, p.z ?? 0];
  return { x: x * k, y: y * k, z: z * k, vx: x * v, vy: y * v, vz: z * v };
}

/** Which way a line is going, how many ticks ahead of the clock it is, and as of when. Backwards is one thing happening, so it is sent once. */
export interface Line {
  shift: number;
  at: number;
  dir: 1 | -1;
}
export const lineAt = (l: Line, tick: number): number => l.shift - (l.dir < 0 ? 2 * (tick - l.at) : 0);
/** The same as `along`, for something that may be on a line. */
export function carried(p: Path, tick: number, line?: Line | null): ReturnType<typeof along> {
  if (!p.line || !line) return along(p, tick);
  const m = along(p, tick + lineAt(line, tick));
  return line.dir < 0 ? { ...m, vx: -m.vx, vy: -m.vy, vz: -m.vz } : m;
}

/** Heavy, and only attached to the street because nobody has been rude enough yet. */
export const ROOTED: ReadonlySet<ThingKind> = new Set<ThingKind>(['dumpster', 'planter', 'newsstand', 'bench', 'car', 'vending', 'lamp', 'hydrant', 'tree', 'loo']);

/** How far a bang reaches when one of these goes off, before the house rules stretch it. 0 if it does not. */
export function blastOf(kind: ThingKind, giant: boolean): number {
  if (kind === 'duck') return weapon('duck').range * (giant ? 1.35 : 1);
  return thingSpec(kind).explosive ? 2.9 : 0;
}

/**
 * The street at the start of a Mayhem round. The index is the thing's id, on
 * the server and on every client, so an untouched street costs no bandwidth.
 */
export const LAYOUT: readonly Placed[] = [
  at('truck', 11.7, 1.8),
  at('planter', 6.2, 2.95),
  at('newsstand', 16.05, 3.05),
  at('bench', 3.7, 10.8),
  at('planter', 9.1, 10.75),
  at('dumpster', 14.2, 11.2),
  at('car', 11.2, 4.25),
  at('vending', 14.35, 0.45),
  at('vending', 0.5, 10.1),
  at('lamp', 3.4, 4.5),
  at('lamp', 13.9, 4.5),
  at('lamp', 6.4, 9.5),
  at('lamp', 11.9, 9.5),
  at('hydrant', 1.5, 9.35),
  at('hydrant', 15.3, 4.75),
  at('sign', 8.9, 0.5, { z: 1.85, wall: 'y', text: 'PIZZA' }),
  at('sign', 16.6, 0.5, { z: 1.85, wall: 'y', text: 'SING' }),
  at('sign', 0.5, 2.5, { z: 1.95, wall: 'x', text: 'ROOMS' }),
  at('window', 6.85, 0, { z: 0.55, wall: 'y', glass: [1.03, 1.9, 0.8] }),
  at('window', 15.3, 0, { z: 0.55, wall: 'y', glass: [1.25, 1.9, 0.8] }),
  at('window', 0, 11.85, { z: 0.55, wall: 'x', glass: [1.18, 1.6, 0.9] }),
  at('window', 1.33, 0, { z: 0.55, wall: 'y', glass: [1.25, 0.95, 0.8] }),
  loose('trash', 4.75, 0.75),
  loose('trash', 14.9, 3.4),
  loose('trash', 11.4, 12.2),
  loose('trash', 1, 4.4),
  loose('mailbox', 17.2, 10.2),
  loose('mailbox', 8.9, 3.9),
  loose('table', 7.3, 1.5),
  loose('table', 5.6, 1.35),
  loose('cone', 8.2, 4.6),
  loose('cone', 16.6, 9.7),
  loose('cone', 10.2, 12),
  at('bouncer', 2.9, 1),
];
/** Ids from here up are things that appeared during the round. */
export const FIRST_LOOSE_ID = 300;

export function footprint(p: Pick<Placed, 'kind' | 'x' | 'y'> & Partial<Placed>): Solid {
  const s = thingSpec(p.kind);
  const rect = p.size ?? s.rect;
  const z = p.z ? { z: p.z } : {};
  if (p.size && p.round) return { kind: 'circle', prop: 'lamp', x: p.x, y: p.y, r: p.size.w / 2, h: p.size.h, ...z, ...(p.spring ? { spring: p.spring } : {}), ...(p.pit ? { pit: true } : {}), ...(p.slip ? { slip: p.slip } : {}), ...(p.turns ? { turns: p.turns } : {}), ...(p.when ? { when: p.when } : {}) };
  // `prop` is only used by the Classic renderer; Mayhem draws from the thing.
  if (rect) return { kind: 'rect', prop: 'planter', x: p.x - rect.w / 2, y: p.y - rect.d / 2, w: rect.w, d: rect.d, h: p.size?.h ?? s.height, ...z, ...(p.slope ? { slope: p.slope } : {}), ...tricksOf(p) };
  return { kind: 'circle', prop: 'lamp', x: p.x, y: p.y, r: s.radius, h: p.size?.h ?? s.height, ...z };
}
const tricksOf = (p: Partial<Placed>) => ({
  ...(p.look === 'glass' ? { clear: true } : {}),  ...(p.pit ? { pit: true } : {}), ...(p.spring ? { spring: p.spring } : {}), ...(p.belt ? { vel: { ...p.belt, z: 0 } } : {}), ...(p.when ? { when: p.when } : {}), ...(p.gust ? { gust: p.gust } : {}), ...(p.slow ? { slow: p.slow } : {}), ...(p.slip ? { slip: p.slip } : {}), ...(p.turns ? { turns: p.turns } : {}),
});
/** The moving floors of a street, where they are at this tick. */
export function movers(layout: readonly Placed[], tick: number, line?: Line | null): Solid[] {
  const out: Solid[] = [];
  for (const p of layout) {
    if (!p.path) continue;
    const m = carried(p.path, tick, line);
    const s = footprint({ ...p, x: p.x + m.x, y: p.y + m.y, z: (p.z ?? 0) + m.z });
    if (s.kind === 'rect') s.vel = { x: m.vx, y: m.vy, z: m.vz };
    out.push(s);
  }
  return out;
}

/** Is this fixed thing something an owl can walk into, or onto? Moving floors are handled by the clock. */
export const blocks = (p: { kind: ThingKind; path?: Path; opens?: Placed['opens'] }, broken: boolean): boolean =>
  p.kind !== 'window' && p.kind !== 'sign' && !p.path && (!broken || !!p.opens || !!thingSpec(p.kind).stands);
/** What it is at the moment, for things that are something else while they are open. */
export const asIs = <P extends Partial<Placed>>(p: P, broken: boolean): P => (broken && p.opens ? { ...p, ...p.opens } : p);

/** The street as somebody planning a walk should think of it: every door open, and every rotten board still there. */
export const planned = (layout: readonly Placed[]): Solid[] => layout.filter((p) => p.fixed && blocks(p, false) && p.gives?.on !== 'near' && p.gives?.on !== 'fallen').map((p) => footprint(p));

/** Solids for movement, given which layout things are gone or broken. */
export function layoutSolids(state: (id: number) => 'ok' | 'broken' | 'gone', layout: readonly Placed[] = LAYOUT): Solid[] {
  const out: Solid[] = [];
  layout.forEach((p, id) => {
    if (!p.fixed) return;
    const s = state(id);
    if (s !== 'gone' && blocks(p, s === 'broken')) out.push(footprint(asIs(p, s === 'broken')));
  });
  return out;
}

export const MAYHEM_SPAWNS: ReadonlyArray<readonly [number, number]> = [
  [4.4, 3.4], [16.2, 11.8], [17, 1.4], [1.8, 11.9], [8.4, 2.6], [11.4, 11], [2.2, 3.6], [17, 5.8], [5, 11.9], [7.6, 6.9], [14.6, 9.7], [12.6, 6.9],
];
export const WALL_HEIGHT = 2.4;
export { ARENA };
