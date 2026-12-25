import { thingSpec } from '../../shared/sim/chaos/things.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import type { Threat } from './animator.ts';

/** Things an owl with any sense would be looking at. */
export function threatsIn(world: WorldView): Array<Threat & { r: number }> {
  const out: Array<Threat & { r: number }> = [];
  if (!world.things) return out;
  for (const t of world.things) {
    // Four metres of duck in the air is everybody's business.
    if (t.kind === 'statue' && t.z > 0.6) out.push({ x: t.x, y: t.y, eta: 0.6, r: 10 });
    else if (t.fuse > 0) out.push({ x: t.x, y: t.y, eta: t.fuse, r: 3.1 });
    else if (t.z > 2 && thingSpec(t.kind).mass > 2) out.push({ x: t.x, y: t.y, eta: Math.sqrt((2 * t.z) / (22 * Math.max(0.3, world.gravity))), r: 1.2 });
  }
  return out;
}
/** The one this owl should be worried about, if any. */
export function nearestThreat(o: OwlView, all: Array<Threat & { r: number }>, world: WorldView): Threat | null {
  let best: Threat | null = null;
  for (const t of all) if (Math.hypot(t.x - o.x, t.y - o.y) < t.r && (!best || t.eta < best.eta)) best = t;
  for (const t of world.things ?? []) {
    const v = Math.hypot(t.vx, t.vy);
    const big = t.kind === 'statue' ? 2 : t.kind === 'van' ? 1.3 : 0.9;
    if (v < (big > 0.9 ? 4 : 7)) continue;
    // Heading this way?
    const dx = o.x - t.x;
    const dy = o.y - t.y;
    const along = (dx * t.vx + dy * t.vy) / v;
    if (along < 0 || along > 9 || Math.abs(dx * t.vy - dy * t.vx) / v > big) continue;
    const eta = along / v;
    if (!best || eta < best.eta) best = { x: t.x, y: t.y, eta };
  }
  return best;
}
/** Company, for sideways glances. */
export function nearestOwl(o: OwlView, all: readonly OwlView[]): { x: number; y: number } | null {
  let best: OwlView | null = null;
  let d = 4.5;
  for (const p of all) {
    const q = Math.hypot(p.x - o.x, p.y - o.y);
    if (p !== o && p.dead <= 0 && q < d) [best, d] = [p, q];
  }
  return best;
}
