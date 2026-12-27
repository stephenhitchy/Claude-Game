import type { Solid } from './arena.ts';
import { bottomOf, outside, topOf } from './ground.ts';

type At = readonly [x: number, y: number, z: number];
/** Something here that nobody can see past. Windows are not, and neither are lamp posts. */
const blind = (s: Solid, x: number, y: number, z: number): boolean =>
  !s.pit && !(s.kind === 'rect' && s.clear) && (s.kind === 'circle' ? s.r > 0.7 : Math.max(s.w, s.d) > 1.1) && outside(s, x, y) < 0.02 && bottomOf(s) - 0.1 < z && topOf(s, x, y) + 0.1 > z;
/** Is there nothing big enough to hide behind between these two? `about` is whatever is near a place. */
export function sees(about: (x: number, y: number) => readonly Solid[], a: At, b: At, step = 0.45): boolean {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const n = Math.ceil(Math.hypot(dx, dy, dz) / step);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const [x, y] = [a[0] + dx * k, a[1] + dy * k];
    const z = a[2] + dz * k;
    if (about(x, y).some((s) => blind(s, x, y, z))) return false;
  }
  return true;
}
/** The height eyes are at, over the feet. */
export const EYES = 1.05;
