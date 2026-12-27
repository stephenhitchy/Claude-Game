import type { Cause } from './causes.ts';
import { THINGS, type ThingKind } from './things.ts';
import { WEAPONS, type WeaponId } from './weapons.ts';

const OTHER: Record<string, string> = {
  owl: 'another owl', edge: 'the edge of the street', wall: 'a wall', pavement: 'the pavement', railing: 'a railing', shoulder: 'a shoulder', fire: 'an unattended fire',
  sparks: 'exposed wiring', 'live puddle': 'a live puddle', fate: 'an act of God', hydrant: 'a fire hydrant', peel: 'a banana peel', button: 'a mystery button', hole: 'the sewer', flop: 'a belly flop', neighbour: 'a neighbour', lid: 'a manhole cover', nothing: 'nothing in particular',
  claw: 'the claw', ball: 'a wrecking ball', bass: 'the bass', valet: 'the valet', pool: 'a swimming pool', weir: 'the weir', bridge: 'a drawbridge', cannonball: 'a cannonball', barge: 'a barge',
  pit: 'a very deep hole', cart: 'a mine cart', flytrap: 'something with a very large mouth', chandelier: 'the chandelier', ghost: 'somebody who used to live here',
  rotor: 'a parked helicopter', jib: 'the crane', signpost: 'a very large sign', mill: 'a water wheel', arm: 'something going round', radar: 'the radar', flipper: 'a flipper', brush: 'a car wash', bumper: 'a bumper', dice: 'a very large die',
  discoball: 'the disco ball', tumbleweed: 'a tumbleweed', door: 'a door', shelf: 'a bookcase', floor: 'the floor', plate: 'a loose stone', gas: 'the air', spring: 'the springs',
  geese: 'the geese', laser: 'the laser show', pigeons: 'the pigeons', slipper: 'his mother\'s slipper',
  press: 'the compactor', dog: 'the dog', magnet: 'a very large magnet', teeth: 'the shredder', horn: 'a school bus', wild: 'the machines', jet: 'a pressure washer',
};
/** "a frying pan", for sentences. */
export function phrase(what: string): string {
  return OTHER[what] ?? WEAPONS[what as WeaponId]?.a ?? THINGS[what as ThingKind]?.a ?? what;
}

/** For the ones that nobody swings. */
const SHOTS: Record<string, string> = {
  'a laser pointer': 'made a point', 'a birdwatching scope': 'did some birdwatching', 'a magnum': 'opened a magnum', 'a vacuum cleaner': 'reversed a vacuum cleaner',
  'the golden stapler': 'did some filing', 'a boxing glove on a spring': 'pressed the button on a boxing glove', 'a very large gavel': 'called for order',
};
const VERB: Partial<Record<Cause['kind'], (w: string) => string>> = {
  throw: (w) => (w === 'a coat hanger bow' ? 'let go of a pencil' : w === 'a return label' ? 'posted something' : w === 'an emotional support goose' ? 'let a goose out' : w === 'an office chair' ? 'called a meeting' : `threw ${w}`),
  drop: (w) => `set down ${w}`,
  swing: (w) => (SHOTS[w] ?? `swung ${w}`),
  press: (w) => (w === 'the closing time bell' ? 'rang the bell' : w === 'a news helicopter' ? 'phoned the news' : w === 'a door' ? 'came through a door' : w === 'a loose stone' ? 'stood on the wrong stone' : 'pressed a mystery button'),
  bounce: (w) => `sent it back with ${w}`,
  dash: (w) => (w === 'a shopping cart' ? 'got in a shopping cart' : w === 'an office chair' ? 'sat down in an office chair' : w === 'a shaken bottle of soda' ? 'held on to a shaken bottle of soda' : w === 'a belly flop' ? 'jumped on someone' : w === 'a cannonball' ? 'got in the water, all at once' : 'dashed into someone'),
  kick: (w) => `kicked ${w}`,
};
const who = (c: Cause) => (c.owl >= 0 ? `{${c.owl}}` : 'another owl');
/** What was hit: a player by name, or a thing. */
const target = (c: Cause) => (c.to === 'owl' && c.what !== 'owl' ? who(c) : c.to ? phrase(c.to) : 'something');
const EVENT: Partial<Record<Cause['kind'], (w: string, c: Cause) => string>> = {
  blast: (w) => `${w} exploded`,
  break: (w, c) => (c.what === 'slots' ? 'the slot machine paid out' : c.what === 'ore' ? 'some of the mine came loose' : c.what === 'floor' ? 'the floor gave way' : c.what === 'shelf' ? 'a bookcase went over' : c.what === 'wall' ? 'a wall turned out to be hollow' : c.what === 'sign' ? 'a hanging sign came down' : c.what === 'hydrant' ? 'a fire hydrant burst' : c.what === 'lid' ? 'a manhole cover left' : `${w} broke`),
  bounce: (w) => `it bounced off ${w}`,
  hit: (w, c) => (c.what === 'owl' ? `${who(c)} flew into ${c.to === 'owl' ? 'another owl' : target(c)}` : `${w} hit ${target(c)}`),
  crash: (w, c) => (c.to ? `${w} hit ${target(c)}` : `collision with ${w}`),
  slip: (_w, c) => `${target(c)} found a banana peel`,
  spray: (_w, c) => (c.what === 'weir' ? `${target(c)} went over the weir and out of a pipe` : c.what === 'hole' ? `${target(c)} went down one manhole and up another` : `the ${c.what === 'soda' ? 'soda' : 'water'} launched ${target(c)}`),
  shock: (w) => `${w} electrified the area`,
  burn: (w) => `${w} spread`,
  bite: (w) => `${w} got angry`,
  drop: (w, c) => (c.what === 'valet' ? 'the valet brought the car round' : `${w} came down`),
  press: (w, c) => (c.what === 'boulder' ? 'a boulder started rolling' : c.what === 'discoball' ? 'somebody brought down the disco ball' : c.what === 'tumbleweed' ? 'the wind got up' : c.what === 'dice' ? 'somebody rolled the dice' : c.what === 'armor' ? 'an empty suit of armor moved' : c.what === 'lamp' ? 'a lamp was too close' : c.what === 'magnet' ? 'somebody switched the magnet on' : `somebody pressed ${w}`),
  event: (_w, c) => (c.what === 'neighbour' ? 'the neighbours complained' : c.what === 'geese' ? 'geese flew over' : c.what === 'laser' ? 'somebody aimed the laser show' : c.what === 'pigeons' ? 'the pigeons came back' : c.what === 'slipper' ? 'somebody woke his mother' : c.what === 'parcel' ? 'a care package was sent' : c.what === 'gas' ? 'something started to smell' : c.what === 'wild' ? 'the machines had had enough' : 'fate intervened'),
};
/** One link of a chain in plain words. {0}-{7} stand for player slots. */
export function describe(c: Cause): string {
  const w = phrase(c.what);
  if (c.by >= 0) return `{${c.by}} ${VERB[c.kind]?.(w) ?? `used ${w}`}`;
  return EVENT[c.kind]?.(w, c) ?? w;
}
