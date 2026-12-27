import type { Body } from './movement.ts';

/**
 * What a taut rope does to an owl, for one tick. The server uses it as the truth and your own screen uses it to
 * predict, so it depends on nothing but what it is given: where the other end is, how fast it is going, and how
 * much of the argument is yours to lose.
 */
export interface Pull {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Tiles of rope. Nearer than that, it is only decoration. */
  rest: number;
  /** 0 to 1: how much of the difference this end makes up. Tied to a wall it is all of it, tied to a can hardly any. */
  share: number;
  /** There is a floor up there, and this is the way to it: feet first over the edge, not face first into the wall under it. */
  climb?: boolean;
}
/** Speed a second for each tile it is stretched, how quickly a bounce dies away, and the most one tick may do. */
const SPRING = 60;
const DAMP = 7;
const MOST = 170;
/** A rope never makes anybody faster than this. Whatever they were doing already is their business. */
const FASTEST = 22;
/** Tiles past its length where it stops being elastic, and where it stops being a rope. */
export const STRETCH = 1.6;
export const SNAPS = 3.4;
/** The most it may move anybody in a tick by itself, so nobody is pulled through anything. */
const HAUL = 0.28;
/** Climbing: the fastest it takes anybody up, and how far over the edge feet have to be. */
const CLIMB = 12.5;
const OVER = 0.3;
/** Where on an owl it is stuck. */
export const CHEST = 0.55;

export interface Tugged { x: number; y: number; z: number; vx: number; vy: number; vz: number }
/** Changes the speed of `b`, and past the end of the elastic its place. Returns how hard it pulled upward, a second. `up` is how far above `b.z` the rope is tied. */
export function tug(b: Tugged, p: Pull, up: number, dt: number, feet: boolean): number {
  const [dx, dy, dz] = [p.x - b.x, p.y - b.y, p.z - b.z - up];
  const d = Math.hypot(dx, dy, dz);
  const over = d - p.rest;
  if (over <= 0 || d < 1e-6 || p.share <= 0) return 0;
  const [nx, ny, nz] = [dx / d, dy / d, dz / d];
  const fast = Math.max(FASTEST, Math.hypot(b.vx, b.vy));
  /** How fast they are getting farther apart. */
  const apart = (p.vx - b.vx) * nx + (p.vy - b.vy) * ny + (p.vz - b.vz) * nz;
  const a = Math.min(MOST, SPRING * over + DAMP * Math.max(0, apart)) * p.share;
  b.vx += nx * a * dt;
  b.vy += ny * a * dt;
  // Somebody with both feet on the floor is only lifted by something that could lift them.
  const lift = nz * a;
  if (!feet || lift > 26) b.vz += lift * dt;
  if (over > STRETCH) {
    // As long as it gets. Whatever was still pulling it longer stops, and the slack is taken in, a bit at a time.
    const still = Math.max(0, (p.vx - b.vx) * nx + (p.vy - b.vy) * ny + (p.vz - b.vz) * nz) * p.share;
    b.vx += nx * still;
    b.vy += ny * still;
    if (!feet || lift > 26) b.vz += nz * still;
    const by = Math.min(HAUL, over - STRETCH) * p.share;
    b.x += nx * by;
    b.y += ny * by;
  }
  const v = Math.hypot(b.vx, b.vy);
  if (v > fast) {
    b.vx *= fast / v;
    b.vy *= fast / v;
  }
  return lift;
}

/** The same for an owl, who has feet, wings and opinions. */
export function dragOwl(b: Body, p: Pull, dt: number, standing: boolean): void {
  if (p.climb) {
    const far = Math.hypot(p.x - b.x, p.y - b.y);
    const up = p.z + OVER - b.z;
    tug(b, p, CHEST, dt, false);
    const v = Math.hypot(b.vx, b.vy);
    // Along no faster than up allows, and up in time to be over it on arrival.
    const most = up > 0.15 && far < 1.5 ? 4.5 : 12.5;
    if (v > most) {
      b.vx *= most / v;
      b.vy *= most / v;
    }
    if (up > 0) b.vz = Math.max(b.vz, Math.min(CLIMB, up / Math.max(0.12, (far - 0.6) / Math.max(5, Math.min(v, most))) + 1.5));
    b.hop = true;
    return;
  }
  const lift = tug(b, p, CHEST, dt, standing);
  // Off the ground, and not by choice: swinging, not steering.
  if (lift > 26 && b.vz > 0) b.hop = false;
}
