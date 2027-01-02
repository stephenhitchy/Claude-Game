import type { MapId } from '../shared/sim/chaos/maps.ts';

/**
 * What is painted on the ground of The Roost District, and what stands behind
 * it: the parts nobody can touch. The flat view draws it from here, and so does
 * the 3D view until its art has arrived (scripts/models/), so it is rectangles. The old corner and The Strip have their own
 * art, and this goes round them.
 */
export interface Patch {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  /** Lines across it, this far apart. */
  joints?: { every: number; color: string };
  /** Painted on something, this high up. */
  z?: number;
}
export const PATCHES: readonly Patch[] = [
  // Pavement for everything past The Strip, then the places on it.
  { x0: 30, y0: 0, x1: 40, y1: 5.2, color: '#5c6ba8', joints: { every: 1.5, color: '#5060a0' } },
  { x0: 30, y0: 8.8, x1: 40, y1: 32, color: '#5c6ba8', joints: { every: 1.5, color: '#5060a0' } },
  { x0: 0, y0: 20.4, x1: 30, y1: 32, color: '#5c6ba8', joints: { every: 1.5, color: '#5060a0' } },
  // The plaza, and the floor in the middle of it.
  { x0: 0.2, y0: 21, x1: 15, y1: 31.8, color: '#7a6fae', joints: { every: 1.35, color: '#6a609c' } },
  { x0: 5.2, y0: 23, x1: 12, y1: 29.4, color: '#2b2350' },
  // Round the garage.
  { x0: 16.2, y0: 10.4, x1: 32, y1: 22.6, color: '#3c4470' },
  { x0: 19.4, y0: 20.7, x1: 22, y1: 20.8, color: '#c3cdf0' },
  // The market, on boards, and the building site, on whatever that is.
  { x0: 15.4, y0: 23.4, x1: 30, y1: 31.8, color: '#4b4a80', joints: { every: 0.75, color: '#434276' } },
  { x0: 31.6, y0: 21.4, x1: 39.8, y1: 31.8, color: '#7d6652' },
  { x0: 32.6, y0: 24, x1: 35, y1: 26.2, color: '#6d5846' },
  { x0: 36, y0: 30.4, x1: 39.2, y1: 31.6, color: '#6d5846' },
];
/** The dance floor: squares that take turns. */
export const FLOOR = { x: 5.4, y: 23.2, size: 0.8, cols: 8, rows: 7.5 } as const;
export const DANCE = ['#ff5fa8', '#8f6bff', '#4fc3ff', '#5ff2c0', '#ffd45c'] as const;

export interface Backdrop {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  color: string;
  /** Rows of windows. */
  rows: number;
  /** Where the lowest row starts, if there is something in front of the bottom. */
  from?: number;
}
/** Behind the kitchen, and down the wall past the cinema. */
export const BACKDROPS: readonly Backdrop[] = [
  { x: 30.2, y: -3.9, w: 4.6, d: 3.9, h: 4.6, color: '#4f63b8', rows: 3 },
  { x: 34.9, y: -3.9, w: 5.1, d: 3.9, h: 3.4, color: '#b4566f', rows: 2 },
  { x: -3.9, y: 20.5, w: 3.9, d: 5.4, h: 4.2, color: '#3f8f8a', rows: 3 },
  { x: -3.9, y: 26, w: 3.9, d: 6, h: 3.1, color: '#a5614a', rows: 2 },
];

/**
 * Everything about a place that is nowhere near the corner, besides what can
 * be walked on: that is the map's business. The sculpted version takes its sizes from here.
 */
export interface Plan {
  patches: readonly Patch[];
  backdrops: readonly Backdrop[];
  /** What is past the edge: a very long way down to a city, or water. */
  past: 'city' | 'water' | 'dark';
  /** What the outside of it is made of, and how far down that goes. */
  skin: { color: string; down: number; windows?: boolean };
  /** A word in lights, on a wall or a roof that faces you. */
  sign?: { text: string; x: number; y: number; z: number; w: number; h: number; color: string };
  /** A hole in the left-hand wall that the water comes out of. */
  arch?: { y0: number; y1: number; h: number };
  /** A pipe in the left-hand wall. */
  pipe?: { y: number; z: number };
  /** Water that leaves over the right-hand edge. */
  fall?: { y0: number; y1: number; top: number };
}
const helipad = (x: number, y: number, z: number): Patch[] => [
  { x0: x - 1.1, y0: y - 1.2, x1: x - 0.7, y1: y + 1.2, color: '#ffd45c', z },
  { x0: x + 0.7, y0: y - 1.2, x1: x + 1.1, y1: y + 1.2, color: '#ffd45c', z },
  { x0: x - 0.7, y0: y - 0.2, x1: x + 0.7, y1: y + 0.2, color: '#ffd45c', z },
];
export const PLANS: Partial<Record<MapId, Plan>> = {
  penthouse: {
    past: 'city',
    skin: { color: '#4a4f96', down: 15, windows: true },
    patches: [
      { x0: 0, y0: 0, x1: 19.5, y1: 20, color: '#5d5a94', joints: { every: 1.3, color: '#534f87' } },
      { x0: 0, y0: 0, x1: 19.5, y1: 3, color: '#6a5f9c', joints: { every: 1, color: '#5e548e' } },
      { x0: 24, y0: 10, x1: 36, y1: 28, color: '#8a5f8c', joints: { every: 1, color: '#7d5580' } },
      { x0: 24.2, y0: 20.8, x1: 29.7, y1: 27.6, color: '#7a4a86' },
      { x0: 30, y0: 24.5, x1: 35.6, y1: 27.6, color: '#7fb4c8', joints: { every: 0.5, color: '#74a8bc' } },
      ...helipad(29.6, 4.6, 1.216),
    ],
    backdrops: [
      { x: 0, y: -4, w: 8.6, d: 4, h: 3.4, color: '#7a5fc0', rows: 2 },
      { x: 8.6, y: -4, w: 10.9, d: 4, h: 4.4, color: '#5a68c4', rows: 3 },
      { x: -4, y: -4, w: 4, d: 4, h: 6.4, color: '#4a57ac', rows: 4 },
      { x: -4, y: 0, w: 4, d: 6.6, h: 3.8, color: '#45589f', rows: 3 },
      { x: -4, y: 6.6, w: 4, d: 6.6, h: 2.9, color: '#9a5575', rows: 2 },
      { x: -4, y: 13.2, w: 4, d: 6.8, h: 4.2, color: '#5563bd', rows: 3 },
    ],
    sign: { text: 'HOOTEL', x: 9.9, y: -0.4, z: 4.7, w: 8.4, h: 1.9, color: '#ff5fa8' },
  },
  // Three floor colours for the blockout. The cold patches lie under the eastern ridge.
  lantern: {
    past: 'dark',
    skin: { color: '#263942', down: 9 },
    patches: [
      { x0: 0, y0: 0, x1: 52, y1: 44, color: '#516b65', joints: { every: 4, color: '#48605d' } },
      { x0: 28, y0: 0, x1: 52, y1: 14, color: '#435d70', z: .005 },
      { x0: 31, y0: 14, x1: 52, y1: 29, color: '#405573', z: .005 },
      { x0: 28, y0: 29, x1: 52, y1: 44, color: '#475f78', z: .005 },
    ],
    backdrops: [],
  },
  // Walls to stop at, and nothing on them. A greybox.
  deadletter: {
    past: 'dark',
    skin: { color: '#2b3138', down: 9 },
    patches: [{ x0: 0, y0: 0, x1: 34, y1: 29, color: '#5a6168' }],
    backdrops: [
      { x: -0.6, y: -0.6, w: 34.6, d: 0.6, h: 12.9, color: '#59636c', rows: 0 }, { x: -0.6, y: 0, w: 0.6, d: 24, h: 12.9, color: '#525c65', rows: 0 },
      { x: -0.6, y: 24, w: 0.6, d: 5, h: 3.5, color: '#4b545c', rows: 0 },
    ],
  },
  canal: {
    past: 'water',
    skin: { color: '#7d5148', down: 2.6 },
    patches: [{ x0: 0, y0: 9, x1: 36, y1: 15, color: '#1b3c66' }, { x0: 14, y0: 15, x1: 20, y1: 22.5, color: '#1b3c66' }],
    backdrops: [
      { x: 0, y: -4, w: 6.2, d: 4, h: 6, color: '#8f4f45', rows: 3, from: 1.7 },
      { x: 6.2, y: -4, w: 7, d: 4, h: 4.8, color: '#4a5ea8', rows: 2, from: 1.7 },
      { x: 13.2, y: -4, w: 7, d: 4, h: 5.6, color: '#a8654a', rows: 3, from: 1.7 },
      { x: 20.2, y: -4, w: 9.8, d: 4, h: 4.4, color: '#3f7f8a', rows: 2, from: 1.7 },
      { x: -4, y: -4, w: 4, d: 4, h: 7, color: '#5a4a86', rows: 4, from: 1.7 },
      { x: -4, y: 0, w: 4, d: 9, h: 5, color: '#6a5a9a', rows: 2, from: 2.9 },
      { x: -4, y: 15, w: 4, d: 13, h: 4.6, color: '#a4506a', rows: 2, from: 1.7 },
    ],
    sign: { text: 'LOCK 8', x: 13.9, y: -0.4, z: 5.9, w: 5.6, h: 1.1, color: '#6ff2cf' },
    arch: { y0: 9, y1: 15, h: 2.3 },
    pipe: { y: 8, z: 2.4 },
    fall: { y0: 9, y1: 15, top: 0.74 },
  },
  mine: {
    past: 'dark',
    skin: { color: '#4a3a3e', down: 7 },
    patches: [{ x0: 0, y0: 0, x1: 36, y1: 28, color: '#6b5548', joints: { every: 2.6, color: '#634e42' } }],
    backdrops: [
      { x: 0, y: -4, w: 36, d: 4, h: 5.6, color: '#54413f', rows: 0 },
      { x: -4, y: -4, w: 4, d: 32, h: 5.2, color: '#4d3c3c', rows: 0 },
    ],
    sign: { text: 'FOOLS GOLD', x: 8.6, y: 0.02, z: 3.5, w: 6.4, h: 1, color: '#ffcf4a' },
  },
  forest: {
    past: 'dark',
    skin: { color: '#3d4a3a', down: 8 },
    patches: [
      { x0: 0, y0: 0, x1: 36, y1: 30, color: '#3f6b4c' }, { x0: 3, y0: 14, x1: 5, y1: 25, color: '#7a6248' }, { x0: 3, y0: 7.6, x1: 18, y1: 8.8, color: '#7a6248' }, { x0: 23.4, y0: 11, x1: 24.8, y1: 16.5, color: '#7a6248' }, { x0: 6, y0: 21.4, x1: 33, y1: 22.6, color: '#7a6248' },
      { x0: 20.5, y0: 0.7, x1: 33, y1: 11, color: '#7f8f7a', joints: { every: 1, color: '#6a7a66' } },
    ],
    backdrops: [
      { x: 0, y: -4, w: 36, d: 4, h: 4.4, color: '#2f5a44', rows: 0 },
      { x: -4, y: -4, w: 4, d: 13, h: 4.8, color: '#2a5040', rows: 0 },
      { x: -4, y: 14, w: 4, d: 14, h: 3.6, color: '#2f5a44', rows: 0 },
    ],
  },
  yard: {
    past: 'city',
    skin: { color: '#6a5a5a', down: 5 },
    patches: [
      { x0: 0, y0: 0, x1: 36, y1: 28, color: '#8a7a74' }, { x0: 0, y0: 0, x1: 18.2, y1: 13, color: '#8f7660' },
      { x0: 8.6, y0: 13.2, x1: 17, y1: 21.6, color: '#a08a6c' }, { x0: 28.8, y0: 13.8, x1: 32, y1: 16.6, color: '#5a5668' },
    ],
    backdrops: [
      { x: 0, y: -1, w: 33.8, d: 1, h: 2.6, color: '#8f6a74', rows: 0 },
      { x: -1, y: -1, w: 1, d: 21, h: 2.6, color: '#7a5a68', rows: 0 },
    ],
  },
  site: {
    past: 'city',
    skin: { color: '#7a5f4c', down: 6 },
    patches: [
      { x0: 0, y0: 0, x1: 34, y1: 28, color: '#8f7660' }, { x0: 0.3, y0: 0.3, x1: 14.5, y1: 12.2, color: '#9a96a8', joints: { every: 2.4, color: '#8a8698' } },
      { x0: 18.6, y0: 14.4, x1: 29.8, y1: 23, color: '#d8b98a', joints: { every: 1, color: '#c9a878' } }, { x0: 18.6, y0: 4.4, x1: 29.4, y1: 12.8, color: '#7a6450' },
    ],
    backdrops: [
      { x: 0, y: -1, w: 27, d: 1, h: 2.2, color: '#3f7fc4', rows: 0 },
      { x: -1, y: -1, w: 1, d: 20.6, h: 2.2, color: '#3a74b8', rows: 0 },
    ],
  },
  airport: {
    past: 'water',
    skin: { color: '#4a5a7a', down: 2.6 },
    patches: [
      { x0: 0, y0: 0, x1: 38, y1: 30, color: '#5a6078' }, { x0: 0.2, y0: 0.2, x1: 24, y1: 9.7, color: '#c9d2ea', joints: { every: 1.2, color: '#b4bfdc' } },
      { x0: 0, y0: 25, x1: 30, y1: 28.8, color: '#3f4460' }, ...Array.from({ length: 9 }, (_, i) => ({ x0: 2 + i * 3, y0: 26.8, x1: 3.6 + i * 3, y1: 27.05, color: '#f4f6ff' })),
    ],
    backdrops: [
      { x: 0, y: -1, w: 24, d: 1, h: 4.4, color: '#5a6fb0', rows: 1, from: 1.4 },
      { x: 24, y: -1, w: 14, d: 1, h: 5, color: '#6a5fb0', rows: 1, from: 3 },
      { x: -1, y: -1, w: 1, d: 11, h: 4.4, color: '#4f63a0', rows: 1, from: 1.4 },
    ],
  },
  desert: {
    past: 'dark',
    skin: { color: '#a8653f', down: 8 },
    patches: [
      { x0: 0, y0: 0, x1: 38, y1: 30, color: '#d8a872' }, { x0: 0.2, y0: 0.2, x1: 11, y1: 8.3, color: '#8a5a3a', joints: { every: 0.6, color: '#7a4e32' } },
      { x0: 12.5, y0: 0.2, x1: 20.4, y1: 6.5, color: '#c98a6a', joints: { every: 0.9, color: '#b87a5c' } }, { x0: 19.4, y0: 24.2, x1: 34.4, y1: 29.7, color: '#7fb4a8', joints: { every: 0.9, color: '#70a498' } },
      { x0: 0, y0: 21, x1: 38, y1: 22.8, color: '#8a6a58' },
    ],
    backdrops: [
      { x: 0, y: -1, w: 20.4, d: 1, h: 4.6, color: '#8a5a3a', rows: 1, from: 2.6 },
      { x: -1, y: -1, w: 1, d: 9.4, h: 4.6, color: '#7a4e32', rows: 1, from: 1.4 },
    ],
  },
  casino: {
    past: 'city',
    skin: { color: '#6a2a5a', down: 8, windows: true },
    patches: [
      { x0: 0, y0: 0, x1: 36, y1: 30, color: '#8a2a4a', joints: { every: 1.4, color: '#7a2442' } }, { x0: 24.2, y0: 0.2, x1: 32, y1: 6.9, color: '#7a7890', joints: { every: 0.8, color: '#6a6880' } },
      { x0: 24.4, y0: 17.4, x1: 33.6, y1: 29.8, color: '#4a3a8a', joints: { every: 1, color: '#42347c' } },
    ],
    backdrops: [
      { x: 0, y: -1, w: 32.4, d: 1, h: 5, color: '#7a2a5a', rows: 1, from: 3.4 },
      { x: -1, y: -1, w: 1, d: 22.2, h: 5, color: '#6a2450', rows: 1, from: 1.6 },
    ],
  },
  manor: {
    past: 'dark',
    skin: { color: '#3b3560', down: 3 },
    patches: [
      { x0: 0, y0: 0, x1: 34, y1: 28, color: '#7a4f3a', joints: { every: 1, color: '#6d4533' } },
      { x0: 9, y0: 3, x1: 18.4, y1: 14.8, color: '#d9cbb8', joints: { every: 1, color: '#4a3a5c' } },
      { x0: 0.2, y0: 19, x1: 8.2, y1: 27.8, color: '#4f6a7a' },
      { x0: 21.6, y0: 15.4, x1: 29.4, y1: 27.8, color: '#6f8f80', joints: { every: 1.2, color: '#64826f' } },
    ],
    backdrops: [
      { x: 0, y: -1, w: 34, d: 1, h: 7.2, color: '#7a4f7a', rows: 1, from: 1.6 },
      { x: -1, y: -1, w: 1, d: 29, h: 7.2, color: '#6d4570', rows: 1, from: 1.6 },
    ],
  },
};
