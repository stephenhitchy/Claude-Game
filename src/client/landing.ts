import { dragOf, fallOf, GLIDE_FALL, GRAVITY } from '../shared/sim/movement.ts';
import { lifted, type OwlView, type WorldView } from './net/game.ts';

export interface Landing {
  x: number;
  y: number;
  z: number;
  /** Seconds from now, and how fast they will be falling. */
  t: number;
  speed: number;
}
const STEP = 0.05;

/** Where somebody in the air comes down if they do nothing about it. Null if they are not in the air. */
export function landing(o: OwlView, world: Pick<WorldView, 'gravity' | 'floorAt' | 'wallAt'>): Landing | null {
  if (lifted(o) < 0.35 || o.vz === undefined || o.floating) return null;
  const floorAt = world.floorAt ?? (() => 0);
  let [x, y, z, vz, vx, vy] = [o.x, o.y, o.z, o.vz, o.vx, o.vy];
  const wall = world.wallAt?.(x, y, z) ? undefined : world.wallAt;
  for (let t = STEP; t < 3; t += STEP) {
    const willing = !!o.hopping || !!o.gliding;
    if (!willing) {
      const k = Math.exp(-dragOf(Math.hypot(vx, vy), vz) * STEP);
      vx *= k;
      vy *= k;
    }
    vz -= GRAVITY * world.gravity * fallOf(willing, vz) * STEP;
    if (o.gliding && t <= (o.wind ?? 0)) vz = Math.max(vz, -GLIDE_FALL);
    const from = z;
    z += vz * STEP;
    // A wall sends you back about half as fast.
    if (wall?.(x + vx * STEP, y, z)) vx *= -0.45;
    if (wall?.(x, y + vy * STEP, z)) vy *= -0.45;
    x += vx * STEP;
    y += vy * STEP;
    const floor = floorAt(x, y, from);
    // They are not coming down anywhere. No ring is what says so.
    if (z < -0.5) return null;
    if (vz <= 0 && z <= floor) return { x, y, z: floor, t, speed: -vz };
  }
  return null;
}
