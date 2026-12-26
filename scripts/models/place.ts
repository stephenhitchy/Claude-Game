import { Caster, occlude } from './bake.ts';
import { facing } from './floors.ts';
import type { Part } from './glb.ts';
import type { Kit } from './kit.ts';

/** Shade everything where it stands, then throw away whatever faces away from the only camera there is. */
export function finish(id: string, parts: Record<string, Kit>): Part[] {
  const still = Object.entries(parts).filter(([n]) => n !== 'far' && !n.startsWith('slab'));
  const shade = new Caster(still.map(([, k]) => k.geo));
  return Object.entries(parts).map(([name, k]) => {
    const geo = facing(k.geo);
    if (name.startsWith('slab')) occlude([geo], new Caster([k.geo]), 0.7, 0.7);
    else if (name !== 'far') occlude([geo], shade, 1.25, 1);
    return { name: `${id}_${name}`, geo };
  });
}
