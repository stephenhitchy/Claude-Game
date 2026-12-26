import type { StreetMap } from './maps.ts';
import { footprint } from './things.ts';

/** Something on a street that does something when it is hit: where it is, and where to stand to do it. */
export interface Toy {
  x: number;
  y: number;
  z: number;
  /** How far it is from its middle to the outside of it. */
  r: number;
}
const known = new WeakMap<StreetMap, readonly Toy[]>();
/** Anything with a handle, a bell, a coin slot or a wall that sounds hollow. Everybody can see them. Nobody can leave them alone. */
export function toysOf(map: StreetMap): readonly Toy[] {
  let all = known.get(map);
  if (all) return all;
  const out: Toy[] = [];
  for (const p of map.layout) {
    const wall = p.gives?.on === 'hit' && p.look !== 'glass' && p.look !== 'stud' ? p.size : undefined;
    if (p.kind === 'lever' || p.kind === 'bell' || p.kind === 'cabinet' || p.kind === 'slots' || p.kind === 'speaker' || p.kind === 'ticket' || p.kind === 'ore') {
      const s = footprint(p);
      out.push({ x: p.x, y: p.y, z: p.z ?? 0, r: s.kind === 'circle' ? s.r : Math.max(s.w, s.d) / 2 });
    } else if (wall) out.push({ x: p.x, y: p.y, z: p.z ?? 0, r: Math.min(wall.w, wall.d) / 2 });
  }
  known.set(map, (all = out));
  return all;
}
