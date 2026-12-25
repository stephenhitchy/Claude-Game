import { ARENA, type Solid } from './arena.ts';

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
  /** Height off the ground and upward speed. Always 0 in Classic. */
  z: number;
  vz: number;
}

/** What a player is holding down this tick. Never contains a position. */
export interface Input {
  x: number;
  y: number;
  dash: boolean;
  /** Where the mouse points, world angle. Defaults to the way you face. */
  aim?: number;
  /** BUTTON bits held this tick. */
  buttons?: number;
  /** How far in the past this player sees others, ms. Capped by the server. */
  lag?: number;
}
export const BUTTON = { attack: 1, alt: 2, interact: 4, item: 8, taunt: 16 } as const;

/** What the street is like right now. Client and server must agree on it. */
export interface MoveEnv {
  solids: readonly Solid[];
  gravity: number;
  /** Flying owls leave the block over the railings. Off in Classic. */
  open?: boolean;
  /** How big the street is. The corner, unless told otherwise. */
  size?: { w: number; d: number };
  /** Told when a body is stopped by something, with the speed it lost. */
  onImpact?: (speed: number, nx: number, ny: number) => void;
}
export const GRAVITY = 22;
export const CLASSIC_ENV: MoveEnv = { solids: ARENA.solids, gravity: GRAVITY };

export const NO_INPUT: Input = { x: 0, y: 0, dash: false };

export function makeBody(x: number, y: number, a = Math.PI / 4): Body {
  return { x, y, vx: 0, vy: 0, a, dash: 0, cool: 0, stun: 0, z: 0, vz: 0 };
}

/**
 * Advance one owl by dt. Runs on the server as the truth and on the client as
 * a prediction, so it must depend only on its arguments and the static arena.
 */
export function stepBody(b: Body, input: Input, dt: number, env: MoveEnv = CLASSIC_ENV): void {
  let ix = Number.isFinite(input.x) ? input.x : 0;
  let iy = Number.isFinite(input.y) ? input.y : 0;
  const mag = Math.hypot(ix, iy);
  // The stick may ask for less than full speed but never for more.
  if (mag > 1) {
    ix /= mag;
    iy /= mag;
  }

  b.cool = Math.max(0, b.cool - dt);
  if (b.z > 0 || b.vz > 0) {
    // Airborne: gravity steers, and the stick only nudges.
    b.dash = 0;
    b.stun = Math.max(0, b.stun - dt);
    const k = Math.exp(-0.35 * dt);
    b.vx = b.vx * k + (b.stun > 0 ? 0 : ix * 9 * dt);
    b.vy = b.vy * k + (b.stun > 0 ? 0 : iy * 9 * dt);
    b.vz -= env.gravity * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = b.vz < -8 ? -b.vz * 0.32 : 0;
      b.vx *= 0.72;
      b.vy *= 0.72;
    }
  } else if (b.stun > 0) {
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
    resolveStatics(b, env);
  }
}

/** Push a body out of walls and props, cancelling velocity into them. */
export function resolveStatics(b: Body, env: MoveEnv = CLASSIC_ENV): void {
  const r = BODY_RADIUS;
  // Owls that are out of control rebound. Owls that are walking just stop.
  const spring = env.open && b.stun > 0 ? 0.5 : 0;
  for (const s of env.solids) {
    if (b.z > 0 && b.z >= (s.h ?? Infinity)) continue;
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
      env.onImpact?.(-into, nx, ny);
      b.vx -= into * nx * (1 + spring);
      b.vy -= into * ny * (1 + spring);
    }
  }
  const flying = env.open && b.z > RAILING;
  const { w, d } = env.size ?? ARENA;
  const x = Math.max(r, Math.min(flying ? w + 4 : w - r, b.x));
  const y = Math.max(r, Math.min(flying ? d + 4 : d - r, b.y));
  if (x !== b.x) {
    env.onImpact?.(Math.abs(b.vx), Math.sign(x - b.x), 0);
    b.vx *= -spring;
  }
  if (y !== b.y) {
    env.onImpact?.(Math.abs(b.vy), 0, Math.sign(y - b.y));
    b.vy *= -spring;
  }
  b.x = x;
  b.y = y;
}
/** Anything higher than this clears the railing at the front of the block. */
export const RAILING = 0.7;

/** Somebody is actually doing something, as opposed to standing there being an owl. */
export const busy = (i: Input): boolean => i.x !== 0 || i.y !== 0 || i.dash || !!i.buttons;
