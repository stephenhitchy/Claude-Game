import { type Placed, slab } from './things.ts';

/** Words for writing floor plans with. Every map with more than one floor is written in these. */
/** How thick a floor is. */
export const T = 0.25;
/** Floors are given by their corners here, and by the height you stand at. It is a floor plan. */
export const floor = (x0: number, y0: number, x1: number, y1: number, top: number, look: Placed['look'], more: Partial<Placed> = {}) => slab('deck', (x0 + x1) / 2, (y0 + y1) / 2, top - T, x1 - x0, y1 - y0, T, { look, ...more });
/** All the way down to what it stands on. */
export const block = (x0: number, y0: number, x1: number, y1: number, top: number, look: Placed['look'], paint: string, from = 0) => slab('deck', (x0 + x1) / 2, (y0 + y1) / 2, from, x1 - x0, y1 - y0, top - from, { look, paint });
/** From one height to another, uphill towards x or y, or away from it. */
export const ramp = (x0: number, y0: number, x1: number, y1: number, lo: number, hi: number, way: 'x' | 'y' | '-x' | '-y', look: Placed['look'] = 'boards') => {
  const [w, d] = [x1 - x0, y1 - y0];
  const [k, back] = [(hi - lo) / (way.endsWith('x') ? w : d), way.startsWith('-')];
  return slab('ramp', (x0 + x1) / 2, (y0 + y1) / 2, lo, w, d, back ? hi - lo : 0, { slope: way.endsWith('x') ? { x: back ? -k : k, y: 0 } : { x: 0, y: back ? -k : k }, look });
};
