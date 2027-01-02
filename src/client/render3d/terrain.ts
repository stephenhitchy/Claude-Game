import { BufferGeometry, Float32BufferAttribute } from 'three';
import { type Placed, thingSpec, type ThingKind } from '../../shared/sim/chaos/things.ts';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { PLANS } from '../plan.ts';
import { away, district, floors, part, type Shape, slab, stand } from './slabs.ts';

/** Terrain, handed to the graphics card. Each piece is built once, from its place on the map. */
const built = new WeakMap<Placed, BufferGeometry>();
const parts = new Map<string, BufferGeometry>();

function pack(s: Shape): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(s.position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(s.normal, 3));
  g.setAttribute('color', new Float32BufferAttribute(s.color, 3));
  g.setAttribute('_surface', new Float32BufferAttribute(s.surface, 4));
  g.setIndex(Array.from({ length: s.position.length / 3 }, (_, i) => i));
  return g;
}
export function slabGeometry(p: Placed): BufferGeometry {
  let g = built.get(p);
  if (!g) built.set(p, (g = pack(slab(p))));
  return g;
}
const whole = new WeakMap<StreetMap, BufferGeometry>();
/** All of a street's floors that stay put, in one piece. */
export function floorGeometry(map: StreetMap): BufferGeometry {
  let g = whole.get(map);
  if (!g) whole.set(map, (g = pack(floors(map.layout, map.id === 'lantern'))));
  return g;
}
export function districtGeometry(map: StreetMap): { ground: BufferGeometry; behind: BufferGeometry; lit: BufferGeometry } {
  const s = district(map.w, map.d);
  return { ground: pack(s.ground), behind: pack(s.behind), lit: pack(s.lit) };
}
/** Somewhere that is not on the corner: its ground, what is behind it, and what is past the edge. */
export function awayGeometry(map: StreetMap): { ground: BufferGeometry; behind: BufferGeometry; far: BufferGeometry } {
  const s = away(map.w, map.d, PLANS[map.id]!);
  return { ground: pack(s.ground), behind: pack(s.behind), far: pack(s.far) };
}
export function partGeometry(kind: 'post' | 'plank', h: number): BufferGeometry {
  const key = `${kind}${h}`;
  let g = parts.get(key);
  if (!g) parts.set(key, (g = pack(part(kind, h))));
  return g;
}
export const ROUGHLY: Partial<Record<ThingKind, string>> = { barrel: '#a0643a', rock: '#7a5a50', ore: '#c9963a', bell: '#d8a63f', flytrap: '#c93a62', chandelier: '#d8a63f', lever: '#ffcf4a', armor: '#a8b2d4', boulder: '#8f9f86', dog: '#c9925a', magnet: '#c93a3a', load: '#c98a3a' };
/** For things that only live in one place, while that place is still on its way. */
export function standIn(kind: ThingKind): BufferGeometry | null {
  const color = ROUGHLY[kind];
  if (!color) return null;
  let g = parts.get(kind);
  if (!g) {
    const { radius, height, rect } = thingSpec(kind);
    parts.set(kind, (g = pack(stand(rect?.w ?? radius * 1.4, rect?.d ?? radius * 1.4, height, color))));
  }
  return g;
}
