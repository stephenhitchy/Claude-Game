import { Caster, occlude } from './bake.ts';
import { facing } from './floors.ts';
import type { Part } from './glb.ts';
import type { Kit } from './kit.ts';

/** Shade everything where it stands, then throw away whatever faces away from the only camera there is. */
export function finish(id: string, parts: Record<string, Kit>, whole: readonly string[] = []): Part[] {
  const still = Object.entries(parts).filter(([n]) => n !== 'far' && !/^(slab|prop)/.test(n));
  const shade = new Caster(still.map(([, k]) => k.geo));
  return Object.entries(parts).map(([name, k]) => {
    // Anything that turns round, or gets thrown, is seen from every side.
    const geo = whole.includes(name) ? k.geo : facing(k.geo);
    if (/^(slab|prop)/.test(name)) occlude([geo], new Caster([k.geo]), 0.7, 0.7);
    else if (name !== 'far') occlude([geo], shade, 1.25, 1);
    return { name: `${id}_${name}`, geo };
  });
}
