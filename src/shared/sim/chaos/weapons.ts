/**
 * Every weapon is data. Shared behaviours read these numbers, so a new melee
 * weapon usually needs an entry here and a drawing. What the odd ones do to
 * people and to furniture is in tricks.ts.
 */
/** The Aurum has unlimited reserve ammunition in free-for-all. Reload time is in seconds. */
export const AURUM = { magazine: 32, reload: 2 } as const;
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];
/** `color` is the light round it, wherever it is. */
export const RARITY: Record<Rarity, { name: string; color: string }> = {
  common: { name: 'Common', color: '#cfd8f5' },
  uncommon: { name: 'Uncommon', color: '#6ff2cf' },
  rare: { name: 'Rare', color: '#5fb8ff' },
  epic: { name: 'Epic', color: '#c77dff' },
  legendary: { name: 'Legendary', color: '#ffb52e' },
};
/** Chances in a hundred, in the order of RARITIES, at a few settings of `weirdness`. */
const ODDS: ReadonlyArray<readonly [number, readonly number[]]> = [
  [0, [40, 25, 20, 11, 4]],
  [0.14, [20, 16, 30, 22, 12]],
  [0.5, [8, 10, 30, 30, 22]],
];
export function rarityOdds(weirdness: number): number[] {
  const w = Math.max(0, Math.min(0.5, weirdness));
  const i = w <= 0.14 ? 0 : 1;
  const [[from, a], [to, b]] = [ODDS[i]!, ODDS[i + 1]!];
  const k = (w - from) / (to - from);
  return a.map((v, n) => v + (b[n]! - v) * k);
}
export type DamageKind =
  | 'slap' | 'clang' | 'crack' | 'blast' | 'vehicle' | 'object' | 'crush' | 'shock' | 'burn' | 'wall' | 'edge' | 'bite';

export interface WeaponSpec {
  id: string;
  name: string;
  /** With its article, for sentences: "a frying pan". */
  a: string;
  description: string;
  /** What to do with it, shown the first few times somebody picks one up. */
  hint: string;
  counterplay: string;
  rarity: Rarity;
  /** Questionable Decisions are marked on the street before anyone picks them up. */
  category: 'standard' | 'questionable';
  /** Weapons go in the hand (left click). Items are used with Q. */
  slot: 'weapon' | 'item';
  /** `stick` puts something on whatever is in front of you, `tether` ties two things together, `blare` is a cone of noise, `ride` gets you in it, `roll` sends it
   * off to get somebody, `sign` puts it on yourself, `free` lets it go and hopes for the best. `shoot` is a straight line, `charge` is a
   * very straight one after `windup` seconds of holding the button, `draw` lets go when you do, `slam` is everybody round you, and `punt` is a draught. */
  primary: 'swing' | 'lob' | 'press' | 'stick' | 'tether' | 'blare' | 'ride' | 'roll' | 'sign' | 'free' | 'shoot' | 'charge' | 'draw' | 'slam' | 'punt';
  /**
   * `pump` is held down, and does something when it is let go: a tap is one thing and a hold is another. `shelter` is held as well, for as long as you
   * like. The rest happen on the click: `self` does it to yourself, `cling` holds on instead of letting go, `shove` sends it off without you, `sit` is the
   * other way about, `address` puts it on somebody else, `sic` lets it go at somebody. `scope` is held: slower, and straighter. `suck` is held until something comes.
   */
  secondary: 'throw' | 'waddle' | 'pump' | 'shelter' | 'self' | 'cling' | 'shove' | 'sit' | 'address' | 'sic' | 'scope' | 'suck' | null;
  /** What the primary uses up, if not one. */
  costs?: number;
  damage: number;
  /** Direct hit when thrown. */
  thrown: number;
  kind: DamageKind;
  /** Tiles per second given to an owl, and upward speed. */
  knockback: number;
  lift: number;
  stun: number;
  /** Force on props: their speed is this over the root of their mass. */
  shove: number;
  range: number;
  /** Swing width, radians. */
  arc: number;
  /** An uppercut: it is swung from the knees to the sky, and so is whoever it meets. Drawing only. The numbers above do the work. */
  upward?: boolean;
  /** Seconds between the click and the hit. The wind-up is the warning. */
  windup: number;
  cooldown: number;
  charges: number;
  /** For the ones that shoot (guns.ts). Angles are radians either side. */
  gun?: {
    spread: number;
    /** Through the scope, once it has been up for `settle` seconds, and what that is worth in damage. */
    steady?: number;
    settle?: number;
    scoped?: number;
    /** What a shot adds to `bloom`, 0 to 1, and how far all of it opens the spread. */
    heats?: number;
    bloom?: number;
    /** How many it goes through first. */
    pierce?: number;
    /** Half as wide as this. A fist is wider than a bullet. */
    fat?: number;
    /** What it does to whoever is holding it. */
    kick: number;
    loud?: number;
    /** More for somebody with their feet off the ground. */
    crits?: boolean;
    /** How much closer the scope brings everything. */
    zoom?: number;
  };
  /** The buttons that slow you down while they are held. */
  steady?: number;
  throwSpeed: number;
  /** Relative chance of appearing, among others as rare. 0 never does. */
  weight: number;
  /** Which mutations make sense for it, if not whatever its primary would suggest. */
  muts?: readonly Mutation[];
  modes: readonly string[];
}

const FISTS_ARC = 1.5;
export const WEAPONS = {
  wing: {
    id: 'wing', name: 'Wing', a: 'a bare wing',
    description: 'What you have when you have nothing.',
    hint: 'Slap somebody.',
    counterplay: 'Anything at all.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: null,
    damage: 9, thrown: 0, kind: 'slap', knockback: 6.5, lift: 2.4, stun: 0.14, shove: 7,
    range: 1.15, arc: FISTS_ARC, windup: 0.05, cooldown: 0.38, charges: Infinity, throwSpeed: 0, weight: 0, modes: ['mayhem'],
  },
  pan: {
    id: 'pan', name: 'Frying Pan', a: 'a frying pan',
    description: 'An uppercut with a handle. Straight up they go. Thrown, it ricochets, and it does not remember whose side it is on.',
    hint: 'Swings upward. So do they.',
    counterplay: 'Short reach. Bat it back, or stand behind something.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: 'throw',
    damage: 24, thrown: 28, kind: 'clang', knockback: 2.6, lift: 14, stun: 0.55, shove: 13,
    range: 1.45, arc: 1.7, upward: true, windup: 0.1, cooldown: 0.55, charges: 8, throwSpeed: 15, weight: 10, modes: ['mayhem'],
  },
  bat: {
    id: 'bat', name: 'Baseball Bat', a: 'a baseball bat',
    description: 'A slow swing that sends owls, ducks and vending machines somewhere else.',
    hint: 'Slow. Then they are in another postcode.',
    counterplay: 'The wind-up is huge. Dash through it.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'swing', secondary: 'throw',
    damage: 24, thrown: 18, kind: 'crack', knockback: 17.5, lift: 11, stun: 0.75, shove: 30,
    range: 1.75, arc: 1.9, windup: 0.27, cooldown: 0.95, charges: 7, throwSpeed: 12, weight: 9, modes: ['mayhem'],
  },
  duck: {
    id: 'duck', name: 'Explosive Rubber Duck', a: 'a rubber duck',
    description: 'Throw it, or set it down and let it waddle to the nearest owl. That may be you.',
    hint: 'Throw it, or let it walk.',
    counterplay: 'It squeaks for two seconds. Kick it, bat it, or leave.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'lob', secondary: 'waddle',
    damage: 74, thrown: 3, kind: 'blast', knockback: 17, lift: 13.5, stun: 0.65, shove: 23,
    range: 2.7, arc: 0, windup: 0.08, cooldown: 0.7, charges: 2, throwSpeed: 9.5, weight: 7, modes: ['mayhem'],
  },
  button: {
    id: 'button', name: 'Mystery Button', a: 'a mystery button',
    description: 'Something happens. Nobody can say what, including the manufacturer.',
    hint: 'Press it and see.',
    counterplay: 'Watch who is holding it. Then watch the sky.',
    rarity: 'rare', category: 'questionable', slot: 'item', primary: 'press', secondary: null,
    damage: 0, thrown: 0, kind: 'object', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 0, arc: 0, windup: 0.45, cooldown: 1.2, charges: 2, throwSpeed: 0, weight: 9, modes: ['mayhem'],
  },
  plunger: {
    id: 'plunger', name: 'The Double Plunger', a: 'a double plunger',
    description: 'Two plungers. One rope. A legally complicated situation.',
    hint: 'Click ties two things together. Right click: tap to climb, hold for water.',
    counterplay: 'Pull it tight and dash, twice. Or stand near somebody else\u2019s explosion.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'tether', secondary: 'pump', costs: 2,
    damage: 8, thrown: 0, kind: 'object', knockback: 0, lift: 0, stun: 0.12, shove: 9,
    range: 12, arc: 0, windup: 0.14, cooldown: 0.7, charges: 8, throwSpeed: 36, weight: 10, modes: ['mayhem'],
  },
  soda: {
    id: 'soda', name: 'Shaken Soda', a: 'a shaken bottle of soda',
    description: 'Two litres, well shaken. Take the cap off and it goes wherever it likes. Hold on, and so do you.',
    hint: 'Click lets go of it. Right click does not.',
    counterplay: 'It has no idea where you are. Neither does whoever let go of it.',
    rarity: 'rare', category: 'questionable', slot: 'weapon', primary: 'lob', secondary: 'cling',
    damage: 0, thrown: 17, kind: 'object', knockback: 15, lift: 8, stun: 0.45, shove: 16,
    range: 1.9, arc: 0, windup: 0.2, cooldown: 0.8, charges: 2, throwSpeed: 12, weight: 9, modes: ['mayhem'],
  },
  mic: {
    id: 'mic', name: 'Karaoke Mic', a: 'a karaoke mic',
    description: 'One held note. Glass breaks, fire moves, everybody in front of you leaves.',
    hint: 'Sing at people. And at windows.',
    counterplay: 'You can hear the breath in. Get behind the singer.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'blare', secondary: null,
    damage: 6, thrown: 0, kind: 'blast', knockback: 20, lift: 7, stun: 0.45, shove: 30,
    range: 5.6, arc: 1.05, windup: 0.32, cooldown: 1.15, charges: 4, throwSpeed: 0, weight: 10, modes: ['mayhem'],
  },
  disco: {
    id: 'disco', name: 'Disco Grenade', a: 'a disco grenade',
    description: 'Wherever it lands is a dance floor. Dancing is not optional.',
    hint: 'Throw it at a crowd.',
    counterplay: 'Leave before the beat drops. A slap also ends the song.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'lob', secondary: null,
    damage: 0, thrown: 4, kind: 'object', knockback: 3, lift: 0, stun: 0, shove: 0,
    range: 3, arc: 0, windup: 0.1, cooldown: 0.9, charges: 1, throwSpeed: 9.5, weight: 9, modes: ['mayhem'],
  },
  balloons: {
    id: 'balloons', name: 'Party Balloons', a: 'a bunch of party balloons',
    description: 'Tie them to an owl, a car, a street light or yourself. It goes up. Then it does not.',
    hint: 'Click ties them to somebody or something. Right click: to you, or what you stand on.',
    counterplay: 'You can still steer up there. Attack to pop them and land on somebody.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'stick', secondary: 'self',
    damage: 2, thrown: 0, kind: 'slap', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 1.7, arc: 1.8, windup: 0.12, cooldown: 0.6, charges: 3, throwSpeed: 0, weight: 10, modes: ['mayhem'],
  },
  eyes: {
    id: 'eyes', name: 'Googly Eyes', a: 'a pair of googly eyes',
    description: 'Stick them on anything. It can see now, and it does not like what it sees.',
    hint: 'Stick them on something heavy.',
    counterplay: 'Hit it and it changes sides.',
    rarity: 'legendary', category: 'standard', slot: 'weapon', primary: 'stick', secondary: null,
    damage: 1, thrown: 0, kind: 'slap', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 2.2, arc: 2.2, windup: 0.15, cooldown: 0.8, charges: 3, throwSpeed: 0, weight: 10, modes: ['mayhem'],
  },
  drink: {
    id: 'drink', name: 'Expired Energy Drink', a: 'an expired energy drink',
    description: 'You become enormous. You can pick up a car. It wears off all at once.',
    hint: 'Drink it, then pick up a car.',
    counterplay: 'Seven seconds. Be somewhere else, then be right there.',
    rarity: 'legendary', category: 'standard', slot: 'item', primary: 'press', secondary: null,
    damage: 0, thrown: 0, kind: 'object', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 0, arc: 0, windup: 0.4, cooldown: 1.2, charges: 1, throwSpeed: 0, weight: 9, modes: ['mayhem'],
  },
  umbrella: {
    id: 'umbrella', name: 'Suspicious Umbrella', a: 'a suspicious umbrella',
    description: 'Closed, it is a stick with a point on it. Open, nothing gets in from the front, and the wind has opinions about you.',
    hint: 'Click pokes. Hold right click: nothing gets in from the front.',
    counterplay: 'It only covers the front. Go round the back.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'swing', secondary: 'shelter',
    damage: 16, thrown: 0, kind: 'object', knockback: 9, lift: 3.5, stun: 0.3, shove: 12,
    range: 1.95, arc: 0.95, windup: 0.09, cooldown: 0.5, charges: 9, throwSpeed: 0, weight: 7, muts: ['giant'], modes: ['mayhem'],
  },
  trolley: {
    id: 'trolley', name: 'Shopping Cart', a: 'a shopping cart',
    description: 'One bad wheel and no brakes. Get in, or send it to somebody who was not expecting it. Whoever it meets is now in it.',
    hint: 'Click gets in and goes. Right click sends it off without you. Jump gets out.',
    counterplay: 'It cannot turn and it cannot stop. Step aside, or give it a wall.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'ride', secondary: 'shove',
    damage: 12, thrown: 0, kind: 'vehicle', knockback: 14, lift: 7, stun: 0.35, shove: 0,
    range: 0.9, arc: 0, windup: 0.16, cooldown: 0.6, charges: 1, throwSpeed: 14, weight: 9, muts: ['giant', 'triplets'], modes: ['mayhem'],
  },
  chair: {
    id: 'chair', name: 'Office Chair', a: 'an office chair',
    description: 'Five wheels, and none of them agree. Send it at somebody and they are in a meeting. Sit in it, and everything you do pushes you the other way.',
    hint: 'Click sends it at somebody. Right click: sit down. Jump gets out.',
    counterplay: 'It is light. Slap it and it spins, or jump out as soon as you are in.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'roll', secondary: 'sit',
    damage: 8, thrown: 0, kind: 'object', knockback: 10, lift: 5, stun: 0.2, shove: 0,
    range: 0.9, arc: 0, windup: 0.12, cooldown: 0.5, charges: 1, throwSpeed: 13, weight: 8, muts: ['giant', 'triplets'], modes: ['mayhem'],
  },
  label: {
    id: 'label', name: 'Return Label', a: 'a return label',
    description: 'Put it on yourself, and the next thing that hits you goes back to whoever sent it. Nobody sent it? Then it is left with a neighbour.',
    hint: 'Click puts it on you. Right click: on somebody, or on a car.',
    counterplay: 'It shows. Hit them with something small first.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'sign', secondary: 'address',
    damage: 1, thrown: 0, kind: 'slap', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 1.8, arc: 1.8, windup: 0.12, cooldown: 0.5, charges: 2, throwSpeed: 0, weight: 9, muts: [], modes: ['mayhem'],
  },
  goose: {
    id: 'goose', name: 'Emotional Support Goose', a: 'an emotional support goose',
    description: 'It is here for you. It is against something else every few seconds, and it wears a sign that says what. Sometimes the sign says you.',
    hint: 'Click lets it out. Right click: at somebody. Read the sign.',
    counterplay: 'Do not be what is on the sign. Slap it and it thinks again.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'free', secondary: 'sic',
    damage: 13, thrown: 0, kind: 'bite', knockback: 9, lift: 4.5, stun: 0.12, shove: 0,
    range: 1, arc: 0, windup: 0.14, cooldown: 0.6, charges: 1, throwSpeed: 10, weight: 9, muts: ['giant', 'triplets'], modes: ['mayhem'],
  },
  // The Hall of Fame (HALL_OF_FAME.md): how fourteen of the most famous things anybody ever picked up in a game feel. The names and the designs are ours.
  maul: {
    id: 'maul', name: 'Thunder Maul', a: 'a thunder maul',
    description: 'A war hammer with a storm shut inside its head. It clears the ground around you, and turns back anything in the air.',
    hint: 'Click to slam. Everything near you is thrown. Slam while you are in the air to launch yourself.',
    counterplay: 'It takes nearly half a second to land. Jump over the wave, or stay out of reach.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'slam', secondary: null,
    damage: 64, thrown: 0, kind: 'crack', knockback: 21, lift: 12, stun: 0.6, shove: 30,
    range: 3.1, arc: 0, windup: 0.4, cooldown: 0.85, charges: 6, throwSpeed: 0, weight: 9, muts: ['giant'], modes: ['mayhem'],
  },
  lance: {
    id: 'lance', name: 'Sunlance', a: 'a sunlance',
    description: 'A shoulder cannon that takes a second and a half to charge, and then burns through everything in front of it.',
    hint: 'Hold click until it fires. It goes through people, cars and whatever is behind them.',
    counterplay: 'A line of light marks the target while it charges. Break the line, or hit them first.',
    rarity: 'legendary', category: 'standard', slot: 'weapon', primary: 'charge', secondary: null,
    damage: 190, thrown: 0, kind: 'blast', knockback: 23, lift: 8, stun: 0.7, shove: 60,
    range: 34, arc: 0, windup: 1.5, cooldown: 0.9, charges: 3, throwSpeed: 0, weight: 8, muts: [], modes: ['mayhem'],
    gun: { spread: 0, fat: 0.22, kick: 9, loud: 6 }, steady: 1,
  },
  comet: {
    id: 'comet', name: 'Comet Charge', a: 'a comet charge',
    description: 'Burns onto whatever it touches and goes with it. The blast follows in less than two seconds.',
    hint: 'Throw it. It sticks to people, vehicles and walls.',
    counterplay: 'If it is on you, get to water, or take it back to whoever threw it.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'lob', secondary: null,
    damage: 78, thrown: 0, kind: 'blast', knockback: 16, lift: 12, stun: 0.5, shove: 22,
    range: 2.5, arc: 0, windup: 0.1, cooldown: 0.65, charges: 3, throwSpeed: 17, weight: 9, muts: ['giant', 'triplets'], modes: ['mayhem'],
  },
  sniper: {
    id: 'sniper', name: 'Longwatch Rifle', a: 'a Longwatch rifle',
    description: 'A bolt-action rifle with the reach of the whole map. Two clean hits through the scope end a fight.',
    hint: 'Hold right click to use the scope. Click to fire. Each shot needs a new round in the chamber.',
    counterplay: 'The scope glints when it is up. Close the distance and it is at its worst.',
    rarity: 'epic', category: 'standard', slot: 'weapon', primary: 'shoot', secondary: 'scope',
    damage: 100, thrown: 0, kind: 'crack', knockback: 17, lift: 6, stun: 0.45, shove: 26,
    range: 44, arc: 0, windup: 0.03, cooldown: 1.25, charges: 5, throwSpeed: 0, weight: 9, muts: [], modes: ['mayhem'],
    gun: { spread: 0.075, steady: 0, settle: 0.17, scoped: 1.65, pierce: 1, kick: 5, loud: 4, crits: true, zoom: 2.6 }, steady: 2,
  },
  gunship: {
    id: 'gunship', name: 'Nightjar Gunship', a: 'a gunship',
    description: 'Calls a gunship over the battlefield. You are on its cannon for nine seconds.',
    hint: 'Q calls it. Move to aim, hold click to fire. You cannot move your body while you do.',
    counterplay: 'Get under a roof. Or find whoever called it, and hit them.',
    rarity: 'legendary', category: 'standard', slot: 'item', primary: 'press', secondary: null,
    damage: 25, thrown: 0, kind: 'object', knockback: 2.6, lift: 2.4, stun: 0.05, shove: 12,
    range: 1.35, arc: 0, windup: 0.7, cooldown: 1.2, charges: 1, throwSpeed: 0, weight: 6, muts: [], modes: ['mayhem'],
  },
  zerohour: {
    id: 'zerohour', name: 'Zero Hour', a: 'Zero Hour',
    description: 'Ten seconds after it is set off, nobody else is left standing.',
    hint: 'Q starts the countdown. Stay alive until it ends.',
    counterplay: 'Everybody can see who started it. Knock them out before zero and it stops.',
    rarity: 'legendary', category: 'standard', slot: 'item', primary: 'press', secondary: null,
    damage: 420, thrown: 0, kind: 'blast', knockback: 27, lift: 17, stun: 1, shove: 26,
    range: 60, arc: 0, windup: 0.9, cooldown: 1.2, charges: 1, throwSpeed: 0, weight: 4, muts: [], modes: ['mayhem'],
  },
  bow: {
    id: 'bow', name: 'Moonstring Bow', a: 'a moonstring bow',
    description: 'A recurve bow with a string of cold light. The longer the draw, the harder and straighter it flies.',
    hint: 'Hold click to draw. Let go to loose. A full draw hits hardest.',
    counterplay: 'You can see the draw. Sidestep the arrow, or send it back.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'draw', secondary: null,
    damage: 66, thrown: 0, kind: 'object', knockback: 13, lift: 4.5, stun: 0.25, shove: 16,
    range: 22, arc: 0, windup: 0.85, cooldown: 0.22, charges: 10, throwSpeed: 29, weight: 9, muts: ['triplets'], modes: ['mayhem'],
    gun: { spread: 0, kick: 0 }, steady: 1,
  },
  veil: {
    id: 'veil', name: 'Veil Potion', a: 'a veil potion',
    description: 'Drink it and your body disappears. What you wear and what you carry do not.',
    hint: 'Q to drink. Nobody can see you for nine seconds. Attacking gives you away for a moment.',
    counterplay: 'Watch for a weapon with nobody behind it, and for dust and splashes.',
    rarity: 'rare', category: 'standard', slot: 'item', primary: 'press', secondary: null,
    damage: 0, thrown: 0, kind: 'slap', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 0, arc: 0, windup: 0.45, cooldown: 1, charges: 1, throwSpeed: 0, weight: 9, muts: [], modes: ['mayhem'],
  },
  magnum: {
    id: 'magnum', name: 'Midnight Magnum', a: 'a Midnight magnum',
    description: 'It kicks like nothing else its size.',
    hint: 'Click to fire a heavy shot.',
    counterplay: 'Use the gap between shots to close in.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'shoot', secondary: null,
    damage: 56, thrown: 0, kind: 'crack', knockback: 12.5, lift: 5, stun: 0.25, shove: 24,
    range: 16, arc: 0, windup: 0.04, cooldown: 0.56, charges: 6, throwSpeed: 0, weight: 9, muts: ['giant'], modes: ['mayhem'],
    gun: { spread: 0.018, heats: 0.5, bloom: 0.09, kick: 4.5, loud: 4, crits: true },
  },
  graviton: {
    id: 'graviton', name: 'Graviton Caster', a: 'a graviton caster',
    description: 'Bends gravity. Take hold of anything loose, keep it in front of you, and launch it.',
    hint: 'Hold right click to pull something in. Click to launch it.',
    counterplay: 'What they are holding covers their front, and only their front. Flank them.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'punt', secondary: 'suck',
    damage: 12, thrown: 0, kind: 'blast', knockback: 15, lift: 6, stun: 0.3, shove: 36,
    range: 2.7, arc: 1.1, windup: 0.05, cooldown: 0.5, charges: 10, throwSpeed: 27, weight: 10, muts: [], modes: ['mayhem'],
  },
  aurum: {
    id: 'aurum', name: 'Aurum Rifle', a: 'a gold rifle',
    description: 'Solid gold, fully automatic, and as accurate as whoever is holding it.',
    hint: 'Hold click to fire. Hold right click to steady it.',
    counterplay: 'It climbs the longer they hold it down. Break the line of sight, and count to thirty-two.',
    rarity: 'rare', category: 'standard', slot: 'weapon', primary: 'shoot', secondary: 'scope',
    damage: 15, thrown: 0, kind: 'object', knockback: 1.5, lift: 0, stun: 0, shove: 5,
    range: 17, arc: 0, windup: 0.01, cooldown: 0.105, charges: AURUM.magazine, throwSpeed: 0, weight: 9, muts: [], modes: ['mayhem'],
    gun: { spread: 0.02, steady: 0.008, settle: 0.12, scoped: 1.1, heats: 0.13, bloom: 0.12, kick: 0.35, loud: 1.5, zoom: 1.5 }, steady: 2,
  },
  aegis: {
    id: 'aegis', name: 'Aegis Flask', a: 'an aegis flask',
    description: 'Puts a shield round you that breaks before you do. Two draughts, and they add up.',
    hint: 'Q to drink, and hold still for a moment. A shield on top of your health.',
    counterplay: 'It takes over a second to drink. One good hit stops it.',
    rarity: 'uncommon', category: 'standard', slot: 'item', primary: 'press', secondary: null,
    damage: 0, thrown: 0, kind: 'slap', knockback: 0, lift: 0, stun: 0, shove: 0,
    range: 0, arc: 0, windup: 1.2, cooldown: 0.4, charges: 2, throwSpeed: 0, weight: 9, muts: [], modes: ['mayhem'],
  },
  piston: {
    id: 'piston', name: 'Piston Fist', a: 'a piston fist',
    description: 'A steel fist on a coiled spring. It hits something five metres away as if you were standing next to it.',
    hint: 'Click to punch. Punch a wall or the ground to launch yourself.',
    counterplay: 'It goes out in a straight line, and it has to come all the way back.',
    rarity: 'common', category: 'standard', slot: 'weapon', primary: 'shoot', secondary: null,
    damage: 24, thrown: 0, kind: 'object', knockback: 16, lift: 6.5, stun: 0.4, shove: 30,
    range: 5.6, arc: 0, windup: 0.13, cooldown: 0.85, charges: 8, throwSpeed: 0, weight: 9, muts: ['giant'], modes: ['mayhem'],
    gun: { spread: 0, fat: 0.24, kick: 0.5, loud: 1.5 },
  },
  hive: {
    id: 'hive', name: 'Hornet Nest', a: 'a hornet nest',
    description: 'Break it, and the swarm hunts whoever is closest.',
    hint: 'Throw it, and get clear.',
    counterplay: 'Water and smoke drive them off. Or run past somebody else.',
    rarity: 'uncommon', category: 'standard', slot: 'weapon', primary: 'lob', secondary: null,
    damage: 12, thrown: 0, kind: 'bite', knockback: 0, lift: 0, stun: 0, shove: 8,
    range: 11, arc: 0, windup: 0.14, cooldown: 0.8, charges: 1, throwSpeed: 13, weight: 8, muts: ['giant', 'triplets'], modes: ['mayhem'],
  },
} as const satisfies Record<string, WeaponSpec>;

export type WeaponId = keyof typeof WEAPONS;
/** Order is the wire format: append, never reorder without a protocol bump. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const weapon = (id: WeaponId): WeaponSpec => WEAPONS[id];
/** The fourteen that are not a joke (HALL_OF_FAME.md). Nothing says BONK when one of them lands. */
const SERIOUS: ReadonlySet<string> = new Set(['maul', 'lance', 'comet', 'sniper', 'gunship', 'zerohour', 'bow', 'veil', 'magnum', 'graviton', 'aurum', 'aegis', 'piston', 'hive']);
export const serious = (what: string | null | undefined): boolean => !!what && SERIOUS.has(what);
/** Pointed at people, and not swung at them. It stays pointed where they are looking. */
export const aimed = (id: string | null | undefined): boolean => !!id && ['shoot', 'charge', 'draw', 'punt'].includes(weapon(id as WeaponId).primary);
export const weaponCode = (id: WeaponId | null | undefined): number => (id ? WEAPON_IDS.indexOf(id) + 1 : 0);
export const weaponFromCode = (n: number): WeaponId | null => WEAPON_IDS[n - 1] ?? null;

/** Mutations turn up more often as weirdness rises. */
export const MUTATIONS = ['none', 'giant', 'triplets'] as const;
export type Mutation = (typeof MUTATIONS)[number];
