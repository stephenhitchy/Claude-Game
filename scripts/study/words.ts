/** The words the studies are written in: the game's own (`build.ts`), and a few that a depot needs. */
import { across, along, block, floor, ramp } from '../../src/shared/sim/chaos/build.ts';
import { plinth, station } from '../../src/shared/sim/chaos/pads.ts';
import { type Placed, slab } from '../../src/shared/sim/chaos/things.ts';
import type { Spot } from '../../src/shared/sim/chaos/maps.ts';

export { across, along, block, floor, ramp, slab };
export type { Placed, Spot };
/** Solid all the way down to the yard. */
export const base = (x0: number, y0: number, x1: number, y1: number, top: number): Placed => block(x0, y0, x1, y1, top, 'stone', '#5d6166');
export const deck = (x0: number, y0: number, x1: number, y1: number, top: number, more: Partial<Placed> = {}): Placed => floor(x0, y0, x1, y1, top, 'bridge', more);
/** Something to hide behind, this tall, standing on that. */
export const cover = (x0: number, y0: number, x1: number, y1: number, on: number, tall: number): Placed => block(x0, y0, x1, y1, on + tall, 'container', '#6b7a86', on);
/** A length of conveyor. A `gate`, because somebody may turn it round: see `opens`. */
export const belt = (x0: number, y0: number, x1: number, y1: number, top: number, vx: number, vy: number, thick = 0.3): Placed =>
  slab('gate', (x0 + x1) / 2, (y0 + y1) / 2, top - thick, x1 - x0, y1 - y0, thick, { look: 'belt', belt: { x: vx, y: vy }, gives: { on: 'pull', name: 'sorter', after: 1, lasts: 6 }, opens: { belt: { x: -vx, y: -vy } } });
export const pane = (hp = 16, lasts = 14): Partial<Placed> => ({ look: 'glass', gives: { on: 'hit', hp, lasts } });
export const furnished = (layout: Placed[], pads: Spot[], food: Spot[], feast: Spot): Placed[] => [...layout, ...pads.map(plinth), ...food.map(station), station(feast)];
