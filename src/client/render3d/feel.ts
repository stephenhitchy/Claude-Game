import { type WeaponId, WEAPONS } from '../../shared/sim/chaos/weapons.ts';

/**
 * What it is like to use each thing. No rules in here: how hard something hits, how often and how far is in `weapons.ts`.
 * This is how heavy it looks, how it kicks, what the picture does about it, and how long the moment of contact lasts.
 *
 * Everything that comes back comes back on a spring (`spring.ts`), so a kick is a number of tiles or radians, and a speed.
 * Change a number here and look at it in the range: `npm run portable -- --range`.
 */
export interface Feel {
  /** 0 is a feather, 1 is something nobody should be carrying. Slows the walk down to match, and drags behind a turn. */
  heft: number;
  /** The weapon itself: tiles back, radians up, sideways either way, over on its side. `hz` and `ring` are the spring. */
  kick: { back: number; up: number; side: number; roll: number; hz: number; ring: number };
  /** Whoever is holding it: chest back, shoulder round, and how far the whole of them rocks. */
  body: { chest: number; shoulder: number; rock: number };
  /** The picture: degrees up and either side, tilt, degrees wider, tiles back, and its spring. Then the shaking on top: how much, and how fast. */
  view: { up: number; side: number; roll: number; wide: number; back: number; hz: number; ring: number; shake: number; speed: number };
  /** While it is being held back: tiles back, degrees narrower, trembling. */
  brace: { back: number; tight: number; shake: number };
  /** Milliseconds that everything about the blow stops for, on this screen only: it landed, it landed well, it finished somebody. */
  pause: { hit: number; crit: number; out: number };
  /** The light it throws on whoever fired it and on the pavement. */
  light: { color: string; power: number; reach: number; life: number };
  /** The flash at the end of it, in tiles, and how much smoke is left hanging. */
  flash: number;
  smoke: number;
  /** How much the air bends, 0 to 1. */
  wave: number;
  /** Seconds before they look ready again. */
  rest: number;
}

const base = (k: Partial<Feel> = {}): Feel => ({
  heft: 0.15,
  kick: { back: 0.05, up: 0.12, side: 0.03, roll: 0.03, hz: 5, ring: 0.55 },
  body: { chest: 0.05, shoulder: 0.05, rock: 0.02 },
  view: { up: 0.3, side: 0.1, roll: 0.15, wide: 0, back: 0, hz: 4.5, ring: 0.7, shake: 0.12, speed: 14 },
  brace: { back: 0, tight: 0, shake: 0 },
  pause: { hit: 12, crit: 18, out: 30 },
  light: { color: '#ffd9a0', power: 0, reach: 4, life: 0.08 },
  flash: 0, smoke: 0, wave: 0, rest: 0.3,
  ...k,
});

const SPECIAL: Partial<Record<WeaponId, Partial<Feel>>> = {
  /* The guns. */
  magnum: {
    heft: 0.25,
    kick: { back: 0.13, up: 0.95, side: 0.1, roll: 0.16, hz: 3.1, ring: 0.62 },
    body: { chest: 0.2, shoulder: 0.42, rock: 0.1 },
    view: { up: 2.6, side: 0.55, roll: 0.9, wide: 2.2, back: 0.14, hz: 3.4, ring: 0.72, shake: 0.34, speed: 17 },
    pause: { hit: 28, crit: 45, out: 60 },
    light: { color: '#ffb35c', power: 1, reach: 7, life: 0.11 },
    flash: 0.95, smoke: 1, wave: 0.18, rest: 0.42,
  },
  sniper: {
    heft: 0.45,
    kick: { back: 0.24, up: 0.3, side: 0.04, roll: 0.07, hz: 2.6, ring: 0.75 },
    body: { chest: 0.24, shoulder: 0.3, rock: 0.14 },
    view: { up: 3.6, side: 0.4, roll: 0.7, wide: 3, back: 0.12, hz: 2.8, ring: 0.8, shake: 0.42, speed: 15 },
    brace: { back: 0, tight: 0, shake: 0.02 },
    pause: { hit: 34, crit: 55, out: 70 },
    light: { color: '#9fdcff', power: 0.9, reach: 7, life: 0.1 },
    flash: 0.85, smoke: 0.7, wave: 0.3, rest: 0.95,
  },
  aurum: {
    heft: 0.35,
    kick: { back: 0.055, up: 0.07, side: 0.05, roll: 0.05, hz: 8, ring: 0.5 },
    body: { chest: 0.035, shoulder: 0.05, rock: 0.02 },
    view: { up: 0.55, side: 0.32, roll: 0.22, wide: 0.5, back: 0.02, hz: 6, ring: 0.6, shake: 0.12, speed: 19 },
    pause: { hit: 0, crit: 14, out: 48 },
    light: { color: '#ffd45c', power: 0.5, reach: 5, life: 0.05 },
    flash: 0.5, smoke: 0.18, wave: 0, rest: 0.35,
  },
  lance: {
    heft: 0.85,
    kick: { back: 0.5, up: 0.5, side: 0.05, roll: 0.12, hz: 1.9, ring: 0.8 },
    body: { chest: 0.5, shoulder: 0.35, rock: 0.42 },
    view: { up: 4.2, side: 0.5, roll: 1.4, wide: 9, back: 0.6, hz: 2.1, ring: 0.78, shake: 0.85, speed: 13 },
    brace: { back: 0.55, tight: 4, shake: 0.12 },
    pause: { hit: 60, crit: 70, out: 70 },
    light: { color: '#ffc46a', power: 2.4, reach: 15, life: 0.5 },
    flash: 1.3, smoke: 1, wave: 1, rest: 0.9,
  },
  bow: {
    heft: 0.15,
    kick: { back: -0.07, up: 0.12, side: 0.06, roll: 0.14, hz: 5, ring: 0.35 },
    body: { chest: 0.06, shoulder: 0.14, rock: 0.03 },
    view: { up: 0.5, side: 0.2, roll: 0.3, wide: 1, back: 0, hz: 5, ring: 0.6, shake: 0.08, speed: 16 },
    brace: { back: 0.1, tight: 3, shake: 0.03 },
    pause: { hit: 14, crit: 28, out: 45 },
    light: { color: '#bfe4ff', power: 0.25, reach: 4, life: 0.1 },
    wave: 0, rest: 0.25,
  },
  graviton: {
    heft: 0.5,
    kick: { back: 0.26, up: 0.22, side: 0.04, roll: 0.06, hz: 2.6, ring: 0.7 },
    body: { chest: 0.24, shoulder: 0.16, rock: 0.16 },
    view: { up: 1.5, side: 0.3, roll: 0.6, wide: 4, back: 0.25, hz: 2.8, ring: 0.7, shake: 0.35, speed: 12 },
    brace: { back: 0.2, tight: 1.5, shake: 0.05 },
    pause: { hit: 22, crit: 30, out: 50 },
    light: { color: '#7fe0ff', power: 0.8, reach: 6, life: 0.16 },
    flash: 0.4, smoke: 0, wave: 0.55, rest: 0.4,
  },
  piston: {
    heft: 0.4,
    kick: { back: 0.2, up: 0.1, side: 0.05, roll: 0.08, hz: 4, ring: 0.5 },
    body: { chest: 0.22, shoulder: -0.3, rock: -0.12 },
    view: { up: 0.6, side: 0.3, roll: 0.6, wide: 3, back: -0.12, hz: 4, ring: 0.65, shake: 0.3, speed: 13 },
    pause: { hit: 30, crit: 40, out: 55 },
    light: { color: '#ff9a4a', power: 0.5, reach: 4, life: 0.1 },
    flash: 0.3, smoke: 0.4, wave: 0.15, rest: 0.45,
  },
  /* The one that is swung, and should not be. */
  maul: {
    heft: 1,
    kick: { back: 0, up: -0.16, side: 0.05, roll: 0.09, hz: 5.5, ring: 0.28 },
    body: { chest: 0.12, shoulder: 0, rock: -0.1 },
    view: { up: -3.4, side: 0.4, roll: 1.6, wide: 5, back: 0.25, hz: 3, ring: 0.5, shake: 1, speed: 11 },
    brace: { back: 0.28, tight: 0, shake: 0 },
    pause: { hit: 62, crit: 70, out: 75 },
    light: { color: '#a98bff', power: 1.8, reach: 11, life: 0.3 },
    flash: 0, smoke: 0, wave: 0.9, rest: 0.85,
  },
  comet: { pause: { hit: 20, crit: 30, out: 50 }, wave: 0.5, heft: 0.2, view: { up: -1, side: 0.4, roll: 0.6, wide: 1.2, back: 0, hz: 4, ring: 0.55, shake: 0.08, speed: 10 } },
  hive: { pause: { hit: 0, crit: 0, out: 30 }, heft: 0.25, view: { up: -1.4, side: 0, roll: 0, wide: 1, back: 0, hz: 3.4, ring: 0.55, shake: 0.06, speed: 8 } },
  gunship: { pause: { hit: 8, crit: 12, out: 40 }, view: { up: 0.5, side: 0.4, roll: 0.3, wide: 0.6, back: 0, hz: 6, ring: 0.6, shake: 0.18, speed: 18 } },
  zerohour: { pause: { hit: 0, crit: 0, out: 0 }, wave: 1, view: { up: 0, side: 0, roll: 0, wide: 12, back: 0, hz: 1.2, ring: 0.7, shake: 1, speed: 9 } },
  /* The rest of the street. They were always funny. Now they are funny and heavy. `view` is what you get for connecting, or for letting go. */
  // What the bat does to people is as it was, and so is what it does to the picture.
  bat: { heft: 0.3, pause: { hit: 45, crit: 60, out: 65 } },
  pan: { heft: 0.3, pause: { hit: 38, crit: 50, out: 60 }, view: { up: 1.6, side: 0.7, roll: 1.1, wide: 1.5, back: 0, hz: 5.5, ring: 0.42, shake: 0.32, speed: 19 } },
  umbrella: { heft: 0.2, pause: { hit: 18, crit: 25, out: 40 }, view: { up: 0.5, side: 0.9, roll: 0.7, wide: 0.6, back: 0, hz: 5, ring: 0.55, shake: 0.16, speed: 15 } },
  // Suction one way, and then the other.
  plunger: { heft: 0.3, pause: { hit: 15, crit: 20, out: 35 }, view: { up: 1.1, side: 0.2, roll: 0.5, wide: -1.4, back: 0.08, hz: 3.8, ring: 0.45, shake: 0.18, speed: 11 } },
  // Everything goes backwards except the noise.
  mic: { heft: 0.2, pause: { hit: 12, crit: 18, out: 35 }, view: { up: 0.4, side: 0.2, roll: 0.5, wide: 5.5, back: 0.32, hz: 2.4, ring: 0.6, shake: 0.42, speed: 22 }, wave: 0.8 },
  trolley: { heft: 0.6, pause: { hit: 30, crit: 40, out: 55 }, view: { up: 0.8, side: 0.4, roll: 0.8, wide: 1.6, back: -0.1, hz: 3.6, ring: 0.5, shake: 0.36, speed: 13 } },
  chair: { heft: 0.4, pause: { hit: 25, crit: 35, out: 50 }, view: { up: 0.6, side: 0.6, roll: 1, wide: 1, back: 0, hz: 3.8, ring: 0.45, shake: 0.26, speed: 12 } },
  duck: { heft: 0.12, view: { up: -0.5, side: 0.2, roll: 0.3, wide: 0.4, back: 0, hz: 4, ring: 0.6, shake: 0.03, speed: 9 } },
  soda: { heft: 0.2, view: { up: -0.7, side: 0.3, roll: 0.5, wide: 0.5, back: 0, hz: 4, ring: 0.55, shake: 0.05, speed: 10 } },
  disco: { heft: 0.25, view: { up: -0.7, side: 0.3, roll: 0.4, wide: 0.6, back: 0, hz: 3.6, ring: 0.55, shake: 0.05, speed: 9 } },
  balloons: { heft: 0, pause: { hit: 8, crit: 12, out: 25 } },
  eyes: { heft: 0, pause: { hit: 14, crit: 18, out: 30 } },
  label: { heft: 0, pause: { hit: 18, crit: 24, out: 35 } },
  goose: { heft: 0.3, pause: { hit: 14, crit: 20, out: 35 } },
};
export const FEEL = Object.fromEntries((Object.keys(WEAPONS) as WeaponId[]).map((id) => [id, base(SPECIAL[id])])) as Record<WeaponId, Feel>;
/** For blows that did not come from anything anybody was holding. */
export const PLAIN: Feel = base();
