import { type Gives, type Placed, slab } from './things.ts';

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

/* ---------- rooms ---------- */

/** What a gap in a wall is filled with. `open` is an archway. Anything else is a gate, and says how it behaves. */
export type Gap = readonly [from: number, to: number, what?: 'open' | 'door' | Partial<Placed>];
const THICK = 0.3;
const DOOR: Partial<Placed> = { look: 'door', gives: { on: 'near', lasts: 0.5 } };
/** Where the wall is, and where it is not. */
function run(from: number, to: number, gaps: readonly Gap[], piece: (a: number, b: number, more?: Partial<Placed>) => Placed): Placed[] {
  const out: Placed[] = [];
  let at = from;
  for (const [a, b, what = 'open'] of gaps) {
    if (a > at + 0.05) out.push(piece(at, a));
    if (what !== 'open') out.push(piece(a, b, what === 'door' ? DOOR : what));
    at = b;
  }
  if (to > at + 0.05) out.push(piece(at, to));
  return out;
}
interface Wall {
  h?: number;
  z?: number;
  paint?: string;
  look?: Placed['look'];
  thick?: number;
}
const piece = (x0: number, y0: number, x1: number, y1: number, { h = 2.2, z = 0, paint = '#5d3b63', look = 'wall' }: Wall, more?: Partial<Placed>): Placed =>
  slab(more ? 'gate' : 'deck', (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, h, { look, paint, ...more });
/** A wall along x, at this y, and one along y, at this x. */
export const across = (y: number, x0: number, x1: number, gaps: readonly Gap[] = [], w: Wall = {}): Placed[] => run(x0, x1, gaps, (a, b, more) => piece(a, y - (w.thick ?? THICK) / 2, b, y + (w.thick ?? THICK) / 2, w, more));
export const along = (x: number, y0: number, y1: number, gaps: readonly Gap[] = [], w: Wall = {}): Placed[] => run(y0, y1, gaps, (a, b, more) => piece(x - (w.thick ?? THICK) / 2, a, x + (w.thick ?? THICK) / 2, b, w, more));
/** No floor from here to here. Along an edge of the map it is the shape of the building; in the middle it is a hole. */
export const pit = (x0: number, y0: number, x1: number, y1: number): Placed => slab('deck', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, 0.01, { look: 'pit', pit: true });
/** Boards over a hole, that will take you once. */
export const rotten = (x0: number, y0: number, x1: number, y1: number, gives: Partial<Gives> = {}, top = 0.06): Placed => slab('gate', (x0 + x1) / 2, (y0 + y1) / 2, Math.max(0, top - 0.25), x1 - x0, y1 - y0, Math.min(0.25, top), { look: 'rotten', gives: { on: 'stood', after: 0.55, lasts: 7, ...gives } });
/** A stone that is not quite level with the others. */
export const plate = (x: number, y: number, pulls: string, z = 0, wide = 1): Placed => slab('gate', x, y, z, wide, wide, 0.07, { look: 'plate', pulls });
