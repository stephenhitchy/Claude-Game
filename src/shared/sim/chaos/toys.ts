import type { StreetMap } from './maps.ts';
import { outside } from '../ground.ts';
import { footprint } from './things.ts';

/** Something on a street that does something when it is hit: where it is, and where to stand to do it. */
export interface Toy {
  x: number;
  y: number;
  z: number;
  /** How far it is from its middle to the outside of it. */
  r: number;
  /** Is somebody standing where it matters? For levers that do something to a place. */
  over?: (x: number, y: number, z: number) => boolean;
}
/** Where a lever does what it does, if that is anywhere in particular. */
export const areaOf = (t: Toy): Toy['over'] => t.over;
function reach(map: StreetMap, name: string): Toy['over'] {
  const floors = map.layout.filter((p) => p.gives?.name === name && p.size).map((p) => ({ s: footprint(p), top: (p.z ?? 0) + p.size!.h }));
  const load = map.gigs?.chandelier;
  if (!floors.length && !(load && name === 'chandelier')) return undefined;
  return (x, y, z) => floors.some(({ s, top }) => outside(s, x, y) < 0.1 && Math.abs(z - top) < 0.6) || (!!load && name === 'chandelier' && Math.hypot(x - load.x, y - load.y) < load.r && z < load.z - 1);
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
      out.push({ x: p.x, y: p.y, z: p.z ?? 0, r: s.kind === 'circle' ? s.r : Math.max(s.w, s.d) / 2, ...(p.pulls && reach(map, p.pulls) ? { over: reach(map, p.pulls)! } : {}) });
    } else if (wall) out.push({ x: p.x, y: p.y, z: p.z ?? 0, r: Math.min(wall.w, wall.d) / 2 });
  }
  known.set(map, (all = out));
  return all;
}
