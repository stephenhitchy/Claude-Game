import { ARENA } from './arena.ts';

export const BODY_RADIUS = 0.4;
export const RUN_SPEED = 5.4;
const ACCEL = 42;
const STUN_DRAG = 9;
export const DASH_SPEED = 13.5;
export const DASH_TIME = 0.17;
export const DASH_COOLDOWN = 1.8;

/** Everything needed to predict one owl. Kept flat so it is cheap to copy. */
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Facing angle in world space, radians. */
  a: number;
  /** Seconds left of the current dash. */
  dash: number;
  /** Seconds until the next dash is allowed. */
  cool: number;
  /** Seconds left with no control after being hit. */
  stun: number;
}

/** What a player is holding down this tick. Never contains a position. */
export interface Input {
  x: number;
  y: number;
  dash: boolean;
}

export const NO_INPUT: Input = { x: 0, y: 0, dash: false };

export function makeBody(x: number, y: number, a = Math.PI / 4): Body {
  return { x, y, vx: 0, vy: 0, a, dash: 0, cool: 0, stun: 0 };
}

/**
 * Advance one owl by dt. Runs on the server as the truth and on the client as
 * a prediction, so it must depend only on its arguments and the static arena.
 */
export function stepBody(b: Body, input: Input, dt: number): void {
  let ix = Number.isFinite(input.x) ? input.x : 0;
  let iy = Number.isFinite(input.y) ? input.y : 0;
  const mag = Math.hypot(ix, iy);
  // The stick may ask for less than full speed but never for more.
  if (mag > 1) {
    ix /= mag;
    iy /= mag;
  }

  b.cool = Math.max(0, b.cool - dt);
  if (b.stun > 0) {
    b.stun = Math.max(0, b.stun - dt);
    const k = Math.exp(-STUN_DRAG * dt);
    b.vx *= k;
    b.vy *= k;
  } else {
    if (input.dash && b.cool <= 0 && b.dash <= 0) {
      if (mag > 0.15) b.a = Math.atan2(iy, ix);
      b.dash = DASH_TIME;
      b.cool = DASH_COOLDOWN;
    }
    if (b.dash > 0) {
      b.dash = Math.max(0, b.dash - dt);
      b.vx = Math.cos(b.a) * DASH_SPEED;
      b.vy = Math.sin(b.a) * DASH_SPEED;
    } else {
      const dx = ix * RUN_SPEED - b.vx;
      const dy = iy * RUN_SPEED - b.vy;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, ACCEL * dt);
      if (d > 1e-6) {
        b.vx += (dx / d) * step;
        b.vy += (dy / d) * step;
      }
      if (mag > 0.15) b.a = Math.atan2(iy, ix);
    }
  }

  // Sub-step so a fast body cannot skip through a lamp post.
  const dist = Math.hypot(b.vx, b.vy) * dt;
  const n = Math.max(1, Math.ceil(dist / 0.2));
  for (let i = 0; i < n; i++) {
    b.x += (b.vx * dt) / n;
    b.y += (b.vy * dt) / n;
    resolveStatics(b);
  }
}

/** Push a body out of walls and props, cancelling velocity into them. */
export function resolveStatics(b: Body): void {
  const r = BODY_RADIUS;
  for (const s of ARENA.solids) {
    let nx: number;
    let ny: number;
    let depth: number;
    if (s.kind === 'circle') {
      const dx = b.x - s.x;
      const dy = b.y - s.y;
      const d = Math.hypot(dx, dy);
      depth = s.r + r - d;
      if (depth <= 0) continue;
      nx = d > 1e-6 ? dx / d : 1;
      ny = d > 1e-6 ? dy / d : 0;
    } else {
      const cx = Math.max(s.x, Math.min(b.x, s.x + s.w));
      const cy = Math.max(s.y, Math.min(b.y, s.y + s.d));
      const dx = b.x - cx;
      const dy = b.y - cy;
      const d = Math.hypot(dx, dy);
      if (d > 1e-6) {
        depth = r - d;
        if (depth <= 0) continue;
        nx = dx / d;
        ny = dy / d;
      } else {
        // Centre is inside the box: leave by the nearest side.
        const l = b.x - s.x;
        const rr = s.x + s.w - b.x;
        const t = b.y - s.y;
        const bt = s.y + s.d - b.y;
        const m = Math.min(l, rr, t, bt);
        nx = m === l ? -1 : m === rr ? 1 : 0;
        ny = nx !== 0 ? 0 : m === t ? -1 : 1;
        depth = m + r;
      }
    }
    b.x += nx * depth;
    b.y += ny * depth;
    const into = b.vx * nx + b.vy * ny;
    if (into < 0) {
      b.vx -= into * nx;
      b.vy -= into * ny;
    }
  }
  const x = Math.max(r, Math.min(ARENA.w - r, b.x));
  const y = Math.max(r, Math.min(ARENA.d - r, b.y));
  if (x !== b.x) b.vx = 0;
  if (y !== b.y) b.vy = 0;
  b.x = x;
  b.y = y;
}
