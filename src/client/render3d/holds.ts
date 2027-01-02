import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';

/** The body it has to fit. Tiles, as the model stands. */
export interface Frame {
  /** Middle to shoulder, height of the shoulder, half as deep as they are, and shoulder to hand. */
  wide: number;
  high: number;
  deep: number;
  arm: number;
}
/** Where the hand on it is, from the middle of the owl: right is minus, as the models have it. And how it is turned: up, left, over. */
export interface Place {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
  roll: number;
}
/** What the rest of them does about it. Radians, on top of however they were standing. */
export interface Stance {
  hipX: number;
  hipY: number;
  spineX: number;
  spineY: number;
  spineZ: number;
  chestX: number;
  headX: number;
  headY: number;
  headZ: number;
  /** One foot in front of the other: more than nothing is the left one. */
  legs: number;
  /** Tiles lower. */
  crouch: number;
  /** Where the free arm goes, if there is one: how far out from the side. */
  spare: number;
}
export const still = (): Stance => ({ hipX: 0, hipY: 0, spineX: 0, spineY: 0, spineZ: 0, chestX: 0, headX: 0, headY: 0, headZ: 0, legs: 0, crouch: 0, spare: 0 });
export interface Hold {
  /** Next to how big it was modelled. */
  size: number;
  /** Where on it the hands go, in the model. `other` is left out for things held in one hand. */
  main: readonly [number, number, number];
  other?: readonly [number, number, number];
  /** Which hand has hold of it. */
  hand: 'L' | 'R';
  /** Waiting, running with it, and using it. */
  ready(f: Frame): Place;
  run(f: Frame): Place;
  aim(f: Frame): Place;
  stance: Partial<Stance>;
  using: Partial<Stance>;
  /** Which way each elbow goes, right and left. */
  elbows: readonly [readonly [number, number, number], readonly [number, number, number]];
  /** Where what comes out of it comes out, in the model. */
  muzzle: readonly [number, number, number];
  /** It leaves altogether: over the shoulder with one hand, or over the head with both. */
  lob?: 'one' | 'both';
}
const at = (x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0): Place => ({ x, y, z, pitch, yaw, roll });
/** Clear of the coat, whoever is in it, and far enough out to be seen from behind them, if both arms go that far. */
const beside = (f: Frame) => Math.min(0.25 + f.deep * 0.62, 0.1 + f.arm * 0.72);

/** One arm, held out. */
const pistol: Omit<Hold, 'main' | 'muzzle' | 'size'> = {
  hand: 'R',
  ready: (f) => at(-f.wide - 0.2, f.high - f.arm * 0.36, f.deep * 0.4 + f.arm * 0.6, 0.06, 0.04),
  run: (f) => at(-f.wide - 0.2, f.high - f.arm * 0.1, f.deep * 0.3 + f.arm * 0.4, 0.85, 0),
  aim: (f) => at(-f.wide - 0.2, f.high + f.arm * 0.2, f.deep * 0.3 + f.arm * 0.9),
  stance: { spineY: 0.16, headY: -0.14, legs: -0.1 },
  using: { spineY: 0.2, spineX: 0.04, headY: -0.2, legs: -0.22, crouch: 0.02, spare: 0.45 },
  elbows: [[-0.55, -0.8, 0], [0.7, -0.5, -0.5]],
};
/** Two hands, and a shoulder behind it. */
const rifle: Omit<Hold, 'main' | 'other' | 'muzzle' | 'size'> = {
  hand: 'R',
  ready: (f) => at(-beside(f), f.high - f.arm * 0.5, f.deep * 0.6 + f.arm * 0.36, -0.16, 0.22, 0.06),
  run: (f) => at(-beside(f), f.high - f.arm * 0.42, f.deep * 0.7 + f.arm * 0.3, 0.42, 0.75, -0.12),
  aim: (f) => at(-beside(f), f.high - f.arm * 0.2, f.deep * 0.6 + f.arm * 0.4),
  stance: { spineY: -0.28, headY: 0.24, legs: 0.12 },
  using: { hipY: -0.14, spineY: -0.52, spineX: 0.09, headY: 0.6, headX: 0.05, headZ: -0.14, legs: 0.26, crouch: 0.035 },
  elbows: [[-0.85, -0.6, -0.1], [0.45, -0.9, 0.1]],
};

/** Sitting on the flat of one hand, up by the shoulder, waiting to be somewhere else. */
const lob: Omit<Hold, 'main' | 'size'> = {
  hand: 'R', lob: 'one', muzzle: [0, 0.2, 0],
  ready: (f) => at(-f.wide - 0.2, f.high - f.arm * 0.34, f.deep * 0.45 + f.arm * 0.42, 0, 0.12, -0.08),
  run: (f) => at(-f.wide - 0.2, f.high - f.arm * 0.28, f.deep * 0.4 + f.arm * 0.36, 0.1, 0.12, -0.14),
  aim: (f) => at(-f.wide - 0.2, f.high - f.arm * 0.16, f.deep * 0.4 + f.arm * 0.4, 0.08, 0.05, -0.1),
  stance: { spineY: -0.14, headY: 0.12, legs: 0.1, spare: 0.12 },
  using: { spineY: -0.22, headY: 0.2, legs: 0.2, spare: 0.4, crouch: 0.02 },
  elbows: [[-0.7, -0.75, -0.1], [0.7, -0.5, -0.4]],
};
export const HOLDS: Partial<Record<WeaponId, Hold>> = {
  magnum: { ...pistol, size: 0.88, main: [0, 0.12, -0.13], muzzle: [0, 0.36, 0.74] },
  sniper: { ...rifle, size: 0.98, main: [0, 0.14, -0.04], other: [0, 0.2, 0.42], muzzle: [0, 0.345, 1.24] },
  aurum: { ...rifle, size: 0.98, main: [0, 0.14, -0.04], other: [0, 0.16, 0.3], muzzle: [0, 0.33, 0.76] },
  /** Up on the shoulder, because nothing else about them could hold it. */
  lance: {
    size: 1.12, main: [0, 0.12, -0.05], other: [0.03, 0.22, 0.3], hand: 'R', muzzle: [0, 0.378, 0.98],
    ready: (f) => at(-f.wide * 0.98, f.high - 0.17, f.deep * 0.25 + f.arm * 0.4, -0.13, 0.12, 0.05),
    run: (f) => at(-f.wide * 0.98, f.high - 0.13, f.deep * 0.25 + f.arm * 0.34, 0.14, 0.2, 0.08),
    aim: (f) => at(-f.wide * 0.96, f.high - 0.13, f.deep * 0.3 + f.arm * 0.42),
    stance: { hipX: 0.04, spineY: -0.2, spineZ: 0.07, headY: 0.18, headZ: 0.1, legs: 0.12, crouch: 0.03 },
    using: { hipX: 0.1, hipY: -0.16, spineY: -0.34, spineX: 0.13, headY: 0.42, headZ: 0.12, headX: -0.1, legs: 0.42, crouch: 0.09 },
    elbows: [[-0.7, -0.75, 0], [0.5, -0.85, 0.1]],
  },
  /** The arm that holds it is the other one. */
  bow: {
    size: 1, main: [0, 0.28, 0.31], hand: 'L', muzzle: [0, 0.28, 0.62],
    ready: (f) => at(f.wide * 0.5, f.high - f.arm * 0.5, f.deep * 0.55 + f.arm * 0.6, 0, 0.25, -0.35),
    run: (f) => at(f.wide * 0.9, f.high - f.arm * 0.55, f.deep * 0.5 + f.arm * 0.45, -0.3, 0.3, -0.9),
    // As far across themselves as the arm that is holding it goes.
    aim: (f) => at(f.wide - f.arm * 1.05, f.high + 0.02, f.deep * 0.5 + f.arm * 0.85, 0, 0, -0.2),
    stance: { spineY: -0.3, headY: 0.26, legs: 0.12 },
    using: { hipY: -0.35, spineY: -0.7, headY: 0.95, legs: 0.34, spineX: -0.03 },
    elbows: [[-0.6, 0.45, -0.6], [0.5, -0.8, 0]],
  },
  graviton: {
    ...rifle, size: 1.02, main: [0, 0.14, -0.04], other: [0, 0.5, 0.1], muzzle: [0, 0.355, 0.62],
    ready: (f) => at(-beside(f), f.high - f.arm * 0.68, f.deep * 0.6 + f.arm * 0.34, -0.08, 0.16),
    aim: (f) => at(-beside(f), f.high - f.arm * 0.6, f.deep * 0.65 + f.arm * 0.4, 0.02),
    using: { hipX: 0.05, spineY: -0.3, spineX: 0.14, headY: 0.3, legs: 0.34, crouch: 0.07 },
  },
  piston: {
    ...pistol, size: 1, main: [0, 0.14, -0.05], muzzle: [0, 0.34, 0.42],
    ready: (f) => at(-f.wide * 0.95, f.high - f.arm * 0.45, f.deep * 0.5 + f.arm * 0.4, 0.1, 0.1),
    aim: (f) => at(-f.wide * 0.8, f.high - f.arm * 0.22, f.deep * 0.4 + f.arm * 0.85),
    using: { spineY: 0.5, spineX: 0.12, headY: -0.46, legs: -0.3, crouch: 0.05, spare: 0.4 },
  },
  comet: { ...lob, size: 1, main: [0, 0.03, -0.03] },
  duck: { ...lob, size: 0.98, main: [0, 0.03, -0.02] },
  soda: { ...lob, size: 0.98, main: [0, 0.12, -0.05] },
  disco: { ...lob, size: 0.98, main: [0, 0.03, -0.02] },
  /** Both hands, well away from the holes in it. */
  hive: {
    size: 0.98, main: [-0.17, 0.12, -0.05], other: [0.17, 0.12, -0.05], hand: 'R', lob: 'both', muzzle: [0, 0.27, 0.2],
    ready: (f) => at(-0.17, f.high - f.arm * 0.66, f.deep * 0.75 + f.arm * 0.5, 0.05),
    run: (f) => at(-0.17, f.high - f.arm * 0.56, f.deep * 0.75 + f.arm * 0.46, 0.14),
    aim: (f) => at(-0.17, f.high - f.arm * 0.56, f.deep * 0.75 + f.arm * 0.56, 0.05),
    // As far from their face as it goes.
    stance: { spineX: -0.09, headX: -0.06, legs: 0.08, crouch: 0.02 },
    using: { spineX: -0.09, legs: 0.2, crouch: 0.03 },
    elbows: [[-0.8, -0.6, -0.1], [0.8, -0.6, -0.1]],
  },
  /** The head of it lives behind the shoulder. Its swing is worked out in handling.ts. */
  maul: {
    size: 1.2, main: [0, 0.2, 0], other: [0, -0.12, 0], hand: 'R', muzzle: [0, 0.82, 0],
    ready: (f) => at(-f.wide * 0.1, f.high - f.arm * 0.36, f.deep * 0.75 + f.arm * 0.26, 2.2, -0.1, -0.42),
    run: (f) => at(-f.wide * 0.08, f.high - f.arm * 0.26, f.deep * 0.72 + f.arm * 0.24, 2.35, -0.1, -0.5),
    aim: (f) => at(-f.wide * 0.4, f.high - f.arm * 0.3, f.deep * 0.7 + f.arm * 0.35, 1.9),
    stance: { hipX: 0.03, spineY: 0.16, spineX: 0.02, spineZ: -0.1, headY: -0.12, headZ: 0.06, legs: 0.16, crouch: 0.03 },
    using: { legs: 0.4 },
    elbows: [[-0.9, -0.5, 0.1], [0.6, -0.8, 0.2]],
  },
};
