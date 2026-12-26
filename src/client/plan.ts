/**
 * What is painted on the ground of The Roost District, and what stands behind
 * it: the parts nobody can touch. Both views draw it from here. It is a
 * greybox, so it is rectangles. The old corner and The Strip have their own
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
}
/** Behind the kitchen, and down the wall past the cinema. */
export const BACKDROPS: readonly Backdrop[] = [
  { x: 30.2, y: -3.9, w: 4.6, d: 3.9, h: 4.6, color: '#4f63b8', rows: 3 },
  { x: 34.9, y: -3.9, w: 5.1, d: 3.9, h: 3.4, color: '#b4566f', rows: 2 },
  { x: -3.9, y: 20.5, w: 3.9, d: 5.4, h: 4.2, color: '#3f8f8a', rows: 3 },
  { x: -3.9, y: 26, w: 3.9, d: 6, h: 3.1, color: '#a5614a', rows: 2 },
];
