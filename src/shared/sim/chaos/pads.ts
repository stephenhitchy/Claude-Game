import type { MapId, Spot } from './maps.ts';
import { type Placed, slab } from './things.ts';

/**
 * Where things are. Every item you can pick up comes from one of these, in the same place every round, and so does every
 * bit of health. A platform is a low step in the floor, so that nobody bumps into one and everybody can see it.
 */
export const PAD = { item: { r: 0.82, h: 0.2 }, health: { r: 0.66, h: 0.16 } } as const;
/** How far over the platform what is on it floats. */

export const plinth = ([x, y, z = 0]: Spot): Placed => slab('deck', x, y, z, PAD.item.r * 2, PAD.item.r * 2, PAD.item.h, { look: 'pad', round: true });
export const station = ([x, y, z = 0]: Spot): Placed => slab('deck', x, y, z, PAD.health.r * 2, PAD.health.r * 2, PAD.health.h, { look: 'med', round: true });

export interface Places {
  /** One platform each. The first is the good one: never anything common on it, a longer wait, and further to go. */
  items: readonly Spot[];
  /** A cross each, and the one that is all of it. */
  health: readonly Spot[];
  full: Spot;
}
/**
 * Two more for the supply trial on Dead Letter (COMBAT_C2.md, C2B): one in the workshop, which had none, and one in customs,
 * which had none either. Nothing has them unless a host asks. `scripts/ffa/shelves.ts` measured both spots against the rest of those rooms.
 */
export const SPARE: Partial<Record<MapId, readonly Spot[]>> = { deadletter: [[3.6, 18.3, 1.9], [26.8, 3.85, 1.9]] };
/**
 * The same every round, on purpose: knowing where things are is the first thing anybody gets good at.
 * `npm run pads -- check` says whether each of these is level, clear and somewhere you can walk to.
 */
export const PLACES: Record<MapId, Places> = {
  corner: {
    items: [[7, 4.3], [3, 2.8], [11.6, 11.1], [16.2, 11]],
    health: [[1.5, 11.2], [17.08, 1.4]], full: [9, 12.05],
  },
  strip: {
    items: [[26.2, 11.5, 2.1], [3.1, 19.3], [7, 4.3], [19.9, 19.3], [27.4, 2.8], [2.2, 4.3], [17.9, 11.7]],
    health: [[4.3, 1.6], [10.9, 10.6], [23.8, 2.2], [27.1, 7.3, 2.5], [13.6, 16.9], [20.8, 18.7, 2.4], [28.9, 16.6]], full: [14.2, 9.7],
  },
  yard: {
    items: [[12.1, 17.2], [26.2, 16.9], [17.2, 1.3], [1.3, 1.3], [29.5, 4.6], [19.3, 26.8], [1.3, 18.7], [9.1, 6.4], [34.9, 15.4]],
    health: [[1.6, 5.2], [12.4, 4], [22, 2.8], [27.4, 21.4], [11.8, 26.5], [23.5, 9.4], [33.4, 19.3]], full: [9.4, 15.1],
  },
  district: {
    items: [[19.6, 11.5, 4.8], [27.7, 21.1], [10, 20.2], [36.7, 7.6, 2.4], [2.2, 4.3], [37.3, 23.5], [17.8, 30.7], [25.3, 2.5], [5.8, 30.7], [13.9, 9.7]],
    health: [[7.3, 4.3], [20.2, 2.5], [34.6, 2.5, 2.4], [20.5, 11.5, 2.4], [31.9, 10.3], [38.5, 15.7, 4.8], [26.5, 28.3]], full: [5.2, 26.2],
  },
  penthouse: {
    items: [[27.1, 13.3, 2.6], [9.4, 5.8, 0.9], [2.5, 18.4, 2.5], [13, 17.8], [1.6, 10.3], [1.3, 3.7], [13.3, 1.3], [26.5, 17.5], [7.3, 17.2]],
    health: [[6.1, 3.1], [32.5, 13.6, 2.6], [1.6, 14.5, 2.5], [13.3, 6.1, 0.9], [18.4, 3.1], [27.1, 22]], full: [32.2, 16],
  },
  canal: {
    items: [[12.7, 16.3, 1.2], [24.7, 6.4, 3.4], [27.7, 21.1, 1.2], [12.1, 1.9, 1.2], [1.3, 20.2, 1.2], [7.6, 23.8, 1.2], [19, 5.5, 1.2], [10.3, 7.3, 1.2], [5.5, 19, 1.2]],
    health: [[2.2, 1.3, 3.6], [16, 7.6, 1.2], [9.1, 21.7, 3.2], [22, 24.7, 1.2], [27.7, 17.5, 3.4], [29.8, 25.6, 1.2], [22, 18.1, 1.2]], full: [25.9, 4, 1.2],
  },
  mine: {
    items: [[16.3, 1.9, 4.8], [17.2, 19.3], [1.3, 10.9, 2.4], [26.5, 7.9], [5.5, 24.4], [9.7, 5.5], [34.9, 14.2, 1.2], [25.9, 22], [7.9, 15.7]],
    health: [[13, 14.5], [2.5, 1.6, 4.8], [4.9, 12.7, 2.4], [29.2, 2.8], [34.9, 19.3, 1.2], [14.8, 25.3], [10.9, 25.9, 2.6]], full: [30.1, 16.3],
  },
  forest: {
    items: [[21.1, 2.8, 2.6], [14.2, 28.9], [7.6, 1.3], [29.2, 25], [5.8, 17.5, 0.9], [34.6, 1.9], [34.6, 10.6], [17.2, 12.7], [5.2, 28]],
    health: [[3.7, 7.9], [16.6, 4, 2.6], [22.6, 25.9, 2.45], [4.6, 21.7], [11.5, 26.5], [33.4, 22.6], [6.1, 1.3, 5]], full: [28.3, 6.7],
  },
  manor: {
    items: [[15.1, 12.7], [4.3, 4.9, 4.9], [1.3, 18.7], [28.6, 1.9], [26.2, 19], [12.4, 1.3], [6.1, 10.9], [20.8, 1.9, 2.6]],
    health: [[2.8, 1.3], [29.8, 1.3, 2.6], [29.8, 10.3], [22.6, 5.5], [4.3, 14.8], [10, 21.1], [20.5, 16]], full: [10.6, 6.7],
  },
  site: {
    items: [[16.9, 13.9], [4, 1.3], [23.2, 26.8], [27.4, 4.3], [4.3, 20.2], [14.2, 4.3], [7, 10.9], [26.5, 13]],
    health: [[3.4, 10.9, 2.4], [13.3, 1.9, 2.4], [23.5, 11.2], [29.5, 9.7], [27.4, 16.6], [12.4, 23.2], [26.5, 25.6]], full: [1.6, 2.5, 4.8],
  },
  airport: {
    items: [[23.5, 12.4], [12.4, 23.5, 1.6], [28.9, 28.9], [1.9, 11.2], [36.7, 10.9], [21.7, 22], [4.3, 26.8], [30.4, 5.8, 2.4], [17.8, 28.9], [28.9, 15.7, 2.4]],
    health: [[22.6, 4.3], [27.4, 3.4, 2.4], [35.8, 3.4, 2.4], [26.8, 21.1, 2.4], [10.3, 13.9, 1.6], [11.5, 9.7], [35.2, 19.3]], full: [34.6, 14.8, 5.6],
  },
  desert: {
    items: [[13.3, 22], [28, 21.7], [28, 5.5, 1.2], [10, 1.3, 2.4], [2.8, 15.7], [36.7, 14.8], [1.3, 6.1], [18.1, 28.9], [3.7, 23.2], [15.7, 15.7]],
    health: [[4.6, 1.3, 2.4], [8.8, 19], [27.1, 1.3, 3.6], [35.2, 5.2, 1.2], [27.1, 15.4, 3], [7.6, 26.5, 0.5], [22.6, 25.9]], full: [16.9, 4.3],
  },
  // In the Well; upstairs in the break room; in a trailer; the plant room; hand sorting; the yard. One heal in the lockers, one in the west trench, one out on the crane walk where everybody can see you eat it, one in the yard.
  deadletter: {
    items: [[17.5, 14.75, 0.95], [1.6, 1.6, 5.5], [5.5, 26.2, 1.9], [31.4, 13.6, 1.9], [19.2, 2.2, 1.9], [29.4, 26.2, 0.9]],
    health: [[1.6, 1.6, 1.9], [8.6, 14.75, 0], [11.6, 13.2, 7.6], [15.4, 26.4, 0.9]], full: [32, 2, 1.9],
  },
  casino: {
    items: [[11.5, 18.4], [34.9, 4.9], [20.8, 7.9], [31.9, 18.7], [5.2, 5.8], [1.3, 19.6], [19.6, 16], [22.9, 1.3, 2.4], [28.3, 8.5]],
    health: [[17.5, 3.4, 2.4], [10, 12.7], [7.3, 22.6, 4], [19.6, 12.4, 0.95], [28.6, 14.5], [24.4, 24.1], [9.7, 26.8]], full: [28, 2.5, 0.6],
  },
};
