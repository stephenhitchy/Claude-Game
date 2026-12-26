import type { Placed } from '../../src/shared/sim/chaos/things.ts';
import type { Hidden } from './floors.ts';

/**
 * The outline of a building that is not a rectangle. A map says where there is
 * no floor; this works out which edges of what is left the camera can see, so
 * that nobody has to list the outside walls of a house by hand.
 */
const STEP = 0.25;
export interface Side {
  /** 0 faces +z and runs along x, 1 faces +x and runs along z. */
  face: 0 | 1;
  at: number;
  from: number;
  to: number;
  /** Past the end of the map, or down a hole in the middle of it. */
  outer: boolean;
}
export interface Outline {
  /** Is there floor here? */
  solid(x: number, z: number): boolean;
  /** For `lay`: leave out whatever would be over a hole. */
  skip: Hidden;
  sides: Side[];
}
const inside = (p: Placed, x: number, z: number): boolean => (p.round ? Math.hypot(x - p.x, z - p.y) < p.size!.w / 2 : Math.abs(x - p.x) < p.size!.w / 2 && Math.abs(z - p.y) < p.size!.d / 2);

export function outline(layout: readonly Placed[], w: number, d: number): Outline {
  const pits = layout.filter((p) => p.pit);
  const solid = (x: number, z: number) => x > 0 && z > 0 && x < w && z < d && !pits.some((p) => inside(p, x, z));
  const runs = new Map<string, Side>();
  const sides: Side[] = [];
  const add = (face: 0 | 1, at: number, u: number, outer: boolean) => {
    const key = `${face},${at.toFixed(2)},${outer}`;
    const last = runs.get(key);
    if (last && Math.abs(last.to - u) < 1e-6) last.to = u + STEP;
    else {
      const s: Side = { face, at, from: u, to: u + STEP, outer };
      runs.set(key, s);
      sides.push(s);
    }
  };
  const [nx, nz] = [Math.round(w / STEP), Math.round(d / STEP)];
  const square = pits.filter((p) => !p.round);
  const flat = (x: number, z: number) => x > 0 && z > 0 && x < w && z < d && !square.some((p) => inside(p, x, z));
  // Edges are where the map says, not where the grid says, as long as they are on a quarter of a tile.
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {
    const [x, z] = [(i + 0.5) * STEP, j * STEP];
    if (flat(x, z - STEP / 2) && !flat(x, z + STEP / 2)) add(0, z, i * STEP, z >= d - 1e-6 || open(x, z, 0));
  }
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) {
    const [x, z] = [i * STEP, (j + 0.5) * STEP];
    if (flat(x - STEP / 2, z) && !flat(x + STEP / 2, z)) add(1, x, j * STEP, x >= w - 1e-6 || open(x, z, 1));
  }
  /** Does that hole go all the way out to the edge of the map, looking this way? */
  function open(x: number, z: number, face: 0 | 1): boolean {
    for (let q = STEP / 2; q < 60; q += STEP) {
      const [a, b] = face ? [x + q, z] : [x, z + q];
      if (a > w || b > d) return true;
      if (flat(a, b)) return false;
    }
    return true;
  }
  return {
    solid, sides,
    skip: (x, z, a, b) => [[-a, -b], [a, -b], [-a, b], [a, b], [0, 0]].every(([u, v]) => !solid(x + u! * 0.98, z + v! * 0.98)),
  };
}
