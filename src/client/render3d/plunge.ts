import { gone } from '../../shared/sim/movement.ts';
import type { MapId } from '../../shared/sim/chaos/maps.ts';
import type { OwlView } from '../net/game.ts';
import { PLANS } from '../plan.ts';

/**
 * The way down, as arithmetic. The rules let go of somebody and they drop at one speed for two and a half seconds, on
 * every map. What is down there is a city, or the dark, at a different depth each time, or the sea, which is not far at
 * all. So nobody is drawn as deep as they are: they go nearly to the bottom and get smaller, which from above is the
 * same thing as going a great deal farther.
 */
const CITY = 13;
/** From where the eye is, over the edge, to the edge. */
export const PERCH = 3;
export interface Drop {
  z: number;
  /** How big they look, next to how big they are. */
  size: number;
  /** In the water, and how long ago that was in tiles they would have gone. */
  wet: number;
}
export const depthOf = (map: MapId): number => PLANS[map]?.skin.down ?? CITY;
export const isSea = (map: MapId): boolean => PLANS[map]?.past === 'water';

export function dropped(z: number, map: MapId): Drop {
  if (!gone({ z })) return { z, size: 1, wet: 0 };
  const [d, deep] = [-z, depthOf(map)];
  // Down to the water, up to the neck in it for a moment, and then under.
  if (isSea(map)) {
    if (d < deep) return { z, size: 1, wet: 0 };
    const wet = d - deep;
    return { z: -deep - 0.35 - 0.16 * Math.sin(wet * 0.9) - Math.max(0, wet - 11) * 0.17, size: 1, wet };
  }
  const floor = deep - 0.7;
  const shown = floor * (1 - Math.exp(-d / floor));
  return { z: -shown, size: (PERCH + shown) / (PERCH + d * 1.35), wet: 0 };
}
/** Everybody who has gone over, put where they look best. */
export function sinking<W extends { owls: readonly OwlView[] }>(world: W, map: MapId, sizes: Map<number, Drop>): W {
  sizes.clear();
  if (!world.owls.some((o) => gone(o))) return world;
  return {
    ...world,
    owls: world.owls.map((o) => {
      if (!gone(o)) return o;
      const drop = dropped(o.z, map);
      sizes.set(o.slot, drop);
      return { ...o, z: drop.z, ground: drop.z - 2 };
    }),
  };
}
