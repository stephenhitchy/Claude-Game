import { TICK_DT } from '../constants.ts';
import { ARENA, type Beat, type Gust, type RectSolid, type Ride, type Solid } from './arena.ts';
import { dragOwl, type Pull } from './rope.ts';
import { blocksAt, ceiling, type Footing, footing, OWL_HEIGHT, STICK, topOf } from './ground.ts';

export const BODY_RADIUS = 0.4;
export const RUN_SPEED = 5.4;
const ACCEL = 42;
const STUN_DRAG = 9;
export const DASH_SPEED = 13.5;
export const DASH_TIME = 0.17;
export const DASH_COOLDOWN = 1.8;

/** Upward speed of a jump. With ordinary gravity: 1.9 tiles up, 0.9 seconds, 4.9 tiles at a run (`npm run jump`). */
export const JUMP_SPEED = 9.5;
/**
 * Panic Flap: the second press, in the air, once until you land. Added to whatever is left of the way up as energy and
 * not as speed, so it is worth the same height whenever you press it, and falling costs nothing but the fall.
 */
export const PANIC = 6.5;
/** How much of a flap goes sideways, tiles a second, toward wherever you are pointing. */
const PANIC_TURN = 3.2;
/** Ticks after leaving a ledge when a jump still counts (this one runs out as it is used, so one fewer), and ticks a press waits for the ground. */
export const COYOTE = 4;
export const BUFFER = 4;
/** Steering in the air: toward the speed you ask for, and down from one you did not. */
const AIR_ACCEL = 31;
const AIR_BRAKE = 15;
/** And when you ask for nothing: whatever you left with, for a while. */
const AIR_DRIFT = 7;
/** What is left of a dash once you jump out of it, or once one up here has run out. */
const LEAP = 9;
/** The most that a dash in the air changes the mind of somebody who was sent there, or who is on the end of a rope. */
const SAVE = 5;
/** A glide: how fast you still fall, how hard the wings bite, and how many ticks of it there are. */
export const GLIDE_FALL = 2.3;
const FLAP = 78;
export const GLIDE = 26;
/** Anybody going faster than this through the air is being thrown, and air pushes back. */
const FLUNG = 8;
/**
 * Up like a shot, down like a feather, more or less: the share of gravity that applies once you are on your way back.
 * People who were sent hang about the longest, because everybody is watching.
 */
export const FALL = { jumped: 0.82, sent: 0.65 } as const;
/** Air resistance for people who were sent: how much a second, by how fast, on the way up and on the way down. Down is dearer, or a slower fall would be a longer flight. */
const DRAG = { up: [0.35, 1.15], down: [0.95, 1.7] } as const;
export const fallOf = (hop: boolean, vz: number): number => (vz > 0 ? 1 : hop ? FALL.jumped : FALL.sent);
export const dragOf = (speed: number, vz: number): number => DRAG[vz > 0 ? 'up' : 'down'][speed > FLUNG ? 1 : 0];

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
  /** Absolute height of the feet and upward speed. Always 0 in Classic. */
  z: number;
  vz: number;
  /** The height of whatever is underneath, worked out from where you are. Never sent. */
  floor: number;
  /** Ticks left to jump after walking off something, and ticks left of a press made too early. */
  coyote: number;
  buffer: number;
  /** Ticks of glide left. Landing fills it up again. */
  glide: number;
  /** The one panic flap has been spent. Landing gives it back. */
  spent: boolean;
  /** So has the one dash in the air. A floor gives it back, and nothing else does: not a wall, not a bounce, not a wire. */
  dashed: boolean;
  /** Off the ground on purpose: steers, lands on its feet, and does not leave over the railing. */
  hop: boolean;
  /** The jump button was down last tick. */
  held: boolean;
  /** Wings out, this tick. */
  wings: boolean;
  /** Holding on to something: which, doubled, plus one, and one more if it is going back. 0 is nothing. */
  ride: number;
  /** Ticks since taking hold, and ticks until it is worth trying again. */
  rode: number;
  rest: number;
}
/** Off the ground, or about to be. */
export const aloft = (b: Body): boolean => b.z > b.floor + 0.015 || b.vz !== 0;
/** How far the feet are from the floor. Not the same as z on a roof. */
export const height = (b: Body): number => Math.max(0, b.z - b.floor);
/** Dashing with their feet on the ground, which is the kind that goes through people. The kind in the air is for getting out of the way. */
export const charging = (b: Body): boolean => b.dash > 0 && !b.dashed;
/** Off the ground by enough that a bare-winged attack is a belly flop. */
export const HIGH = 0.85;
/** Get it off the floor by at least this much, for whatever happens next. */
export function boost(b: Body, by = 0.02): void {
  b.z = Math.max(b.z, b.floor + by);
}

/** This far past the end of the ground there is no more ground. */
export const LIP = 0.35;
/** Where the floor is when there is not one. */
export const ABYSS = -40;
/** The fastest anybody goes down, and how soon they stop going along. */
const PLUMMET = 11;
const FLAIL = 1.7;
/** Off the edge, or over a hole: is there nothing at all here? */
export function gap(env: Pick<MoveEnv, 'solids' | 'size'>, x: number, y: number): boolean {
  const { w, d } = env.size ?? ARENA;
  return x > w + LIP || y > d + LIP || !!footing(env.solids, x, y, 0.02, 0).on?.pit;
}
/** Too late for wings. Past here it is only a matter of time. */
export const gone = (b: { z: number }): boolean => b.z < -0.05;
/** What is under your feet, allowing for there being nothing. */
export function beneath(env: Pick<MoveEnv, 'solids' | 'size' | 'open'>, x: number, y: number, z: number, ...rest: [r?: number, rests?: number]): ReturnType<typeof footing> {
  const f = footing(env.solids, x, y, z, ...rest);
  return env.open && f.z <= 0.02 && gap(env, x, y) ? { z: ABYSS, on: null } : f;
}
/** All the way down. The stick does nothing, and neither does anything else. */
function plummet(b: Body, dt: number, env: MoveEnv): void {
  const k = Math.exp(-FLAIL * dt);
  b.vx *= k;
  b.vy *= k;
  // The side of the block is a wall from here.
  if (gap(env, b.x + b.vx * dt, b.y)) b.x += b.vx * dt;
  else b.vx = 0;
  if (gap(env, b.x, b.y + b.vy * dt)) b.y += b.vy * dt;
  else b.vy = 0;
  const { w, d } = env.size ?? ARENA;
  b.x = Math.max(BODY_RADIUS, Math.min(w + FAR, b.x));
  b.y = Math.max(BODY_RADIUS, Math.min(d + FAR, b.y));
  b.vz = Math.max(-PLUMMET, b.vz - env.gravity * dt);
  b.z += b.vz * dt;
  Object.assign(b, { floor: ABYSS, stun: Math.max(b.stun, 0.2), dash: 0, hop: false, wings: false, ride: 0, buffer: 0, coyote: 0 });
}

/** The parts of a body that only its own screen needs, in one number. */
export function packAir(b: Body): number {
  return b.coyote | (b.buffer << 3) | (b.glide << 6) | ((b.hop ? 1 : 0) << 12) | ((b.held ? 1 : 0) << 13) | ((b.wings ? 1 : 0) << 14) | (b.ride << 15) | (b.rode << 20) | (b.rest << 27) | (b.spent ? SPENT : 0);
}
export function unpackAir(b: Body, n: number): void {
  b.coyote = n & 7;
  b.buffer = (n >> 3) & 7;
  b.glide = (n >> 6) & 63;
  b.hop = (n & 4096) !== 0;
  b.held = (n & 8192) !== 0;
  b.wings = (n & 16384) !== 0;
  b.ride = (n >> 15) & 31;
  b.rode = (n >> 20) & 127;
  b.rest = (n >> 27) & 15;
  b.spent = (n & SPENT) !== 0;
}
/** The last of the thirty-two bits. It makes the number negative, which nobody minds. */
export const SPENT = 1 << 31;
export const WINGS = 16384;
export const HOPS = 4096;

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
export const BUTTON = { attack: 1, alt: 2, interact: 4, item: 8, taunt: 16, jump: 32, reload: 64 } as const;

/** What the street is like right now. Client and server must agree on it. */
export interface MoveEnv {
  solids: readonly Solid[];
  gravity: number;
  /** Flying owls leave the block over the railings. Off in Classic. */
  open?: boolean;
  /** Pressing jump again in the air does something. The host can turn it off. */
  flap?: boolean;
  /** Dashing in the air goes along instead of down, once. Free-for-all. */
  airdash?: boolean;
  /** Whoever this is has an umbrella, and holding the other button puts it up. */
  brolly?: boolean;
  /** The buttons that slow them down while they are held: a scope, a bow, something that takes a moment. */
  steady?: number;
  /** How big the street is. The corner, unless told otherwise. */
  size?: { w: number; d: number };
  /** What the round's clock says, for floors that do things on time. */
  tick?: number;
  /** Things to swing from. */
  rides?: readonly Ride[];
  /** What this body is tied to at the moment. Two at the most. */
  pulls?: readonly Pull[];
  /** Told when a floor threw somebody back up, and how fast. */
  onSpring?: (speed: number) => void;
  /** Told when a body is stopped by something, with the speed it lost. No direction means a ceiling. */
  onImpact?: (speed: number, nx: number, ny: number) => void;
}
export const GRAVITY = 22;
export const CLASSIC_ENV: MoveEnv = { solids: ARENA.solids, gravity: GRAVITY };

export const NO_INPUT: Input = { x: 0, y: 0, dash: false };

export function makeBody(x: number, y: number, a = Math.PI / 4): Body {
  return { x, y, vx: 0, vy: 0, a, dash: 0, cool: 0, stun: 0, z: 0, vz: 0, floor: 0, coyote: 0, buffer: 0, glide: GLIDE, spent: false, dashed: false, hop: false, held: false, wings: false, ride: 0, rode: 0, rest: 0 };
}

/**
 * Advance one owl by dt. Runs on the server as the truth and on the client as
 * a prediction, so it must depend only on its arguments and the static arena.
 */
export function stepBody(b: Body, input: Input, dt: number, env: MoveEnv = CLASSIC_ENV): void {
  if (env.open && gone(b)) return plummet(b, dt, env);
  let ix = Number.isFinite(input.x) ? input.x : 0;
  let iy = Number.isFinite(input.y) ? input.y : 0;
  const mag = Math.hypot(ix, iy);
  // The stick may ask for less than full speed but never for more.
  if (mag > 1) {
    ix /= mag;
    iy /= mag;
  }

  b.cool = Math.max(0, b.cool - dt);
  const jump = !!env.open && ((input.buttons ?? 0) & BUTTON.jump) !== 0;
  if (jump && !b.held) b.buffer = BUFFER;
  else if (b.buffer > 0) b.buffer--;
  const fresh = jump && !b.held;
  const brolly = !!env.brolly && b.stun <= 0 && ((input.buttons ?? 0) & BUTTON.alt) !== 0;
  b.held = jump;
  b.wings = false;
  if (env.rides && swinging(b, env, dt, fresh)) return;

  if (env.pulls) for (const p of env.pulls) dragOwl(b, p, dt, !aloft(b));

  let up = false;
  /** Some floors are harder going than others. */
  let wade = 1;
  let grip = 1;
  if (env.open) {
    let under: Footing | null = null;
    if (!aloft(b)) {
      // Floors move, and floors go away. Find out which before anything else.
      under = beneath(env, b.x, b.y, b.z);
      const on = under.on?.kind === 'rect' ? under.on : undefined;
      if (on?.vel && running(on, env.tick ?? 0)) {
        b.x += on.vel.x * dt;
        b.y += on.vel.y * dt;
      }
      wade = on?.slow ?? 1;
      grip = under.on?.slip ?? 1;
      if (under.on?.turns && running(under.on, env.tick ?? 0)) {
        const [cx, cy] = middle(under.on);
        const [s, c, dx, dy] = [Math.sin(under.on.turns * dt), Math.cos(under.on.turns * dt), b.x - cx, b.y - cy];
        // Past a certain speed you are not so much on it as leaving it.
        const out = 1 + Math.max(0, Math.abs(under.on.turns) - 2.4) * 1.1 * dt;
        b.x = cx + (dx * c - dy * s) * out;
        b.y = cy + (dx * s + dy * c) * out;
      }
      if (under.z >= b.z - STICK) b.z = under.z;
      b.floor = under.z;
      if (on?.gust?.up && !sideways(on.gust) && blowing(on.gust, env.tick ?? 0)) {
        b.vz = 7;
        b.hop = b.stun <= 0;
      }
    }
    // Something large is breathing out.
    for (const s of env.solids) if (s.kind === 'rect' && s.gust && sideways(s.gust)) shoved(b, s, s.gust, dt * (brolly ? SAIL : 1), env.tick ?? 0);
    if (brolly) wade *= SHELTER.walk;
    if (env.steady && b.stun <= 0 && (input.buttons ?? 0) & env.steady) wade *= STEADY;
    if (!aloft(b)) {
      b.coyote = COYOTE;
      b.glide = GLIDE;
      b.spent = false;
      // One that was still going when the floor arrived is finished on foot. It still goes through nobody.
      if (b.dash <= 0) b.dashed = false;
    } else b.coyote = b.vz > 0 ? 0 : Math.max(0, b.coyote - 1);
    if (b.buffer > 0 && b.coyote > 0 && b.stun <= 0) {
      const on = under?.on?.kind === 'rect' ? under.on : undefined;
      const go = on && running(on, env.tick ?? 0) ? on.vel : undefined;
      if (b.dash > 0) {
        const v = Math.hypot(b.vx, b.vy) || 1;
        b.vx *= Math.min(1, LEAP / v);
        b.vy *= Math.min(1, LEAP / v);
        b.dash = 0;
      }
      // Off a floor, that is another one. Off nothing, in the moment after a ledge, it is the same time in the air.
      if (!aloft(b)) b.dashed = false;
      if (go) {
        b.vx += go.x;
        b.vy += go.y;
      }
      b.vz = JUMP_SPEED + Math.max(0, go?.z ?? 0) + (on?.spring ?? 0) * 0.3;
      b.buffer = b.coyote = 0;
      b.hop = true;
    }
    up = aloft(b);
    if (up && env.flap && b.buffer > 0 && b.coyote <= 0 && b.stun <= 0 && !b.spent && !(b.vz <= 0 && b.z - b.floor <= NEARLY)) panic(b, ix, iy);
  }

  if (up) {
    if (!b.dashed || b.stun > 0) b.dash = 0;
    if (env.airdash && input.dash && b.stun <= 0 && !b.dashed && !brolly) sidestep(b, ix, iy, mag, input.aim, env);
    b.stun = Math.max(0, b.stun - dt);
    // Not in the last half a tile. Down there the button means the next jump.
    b.wings = jump && b.stun <= 0 && b.vz <= 0 && b.glide > 0 && b.z - b.floor > NEARLY;
    const speed = Math.hypot(b.vx, b.vy);
    // It takes most of the hurry out of being thrown, and then you are only somebody with an umbrella.
    if (brolly && !b.hop && speed < FLUNG) b.hop = true;
    const going = b.dash > 0;
    if (going) b.dash = Math.max(0, b.dash - dt);
    if (going && b.hop && !env.pulls?.length) {
      const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
      const along = Math.max(DASH_SPEED, b.vx * c + b.vy * s);
      // Over. What is left of it is what is left of the other kind when you jump.
      const v = b.dash > 0 || along > DASH_SPEED + 0.01 ? along : LEAP;
      b.vx = c * v;
      b.vy = s * v;
    } else if ((b.hop || b.wings || brolly) && b.stun <= 0) {
      // Up here on purpose, so the stick still means something.
      const dx = ix * RUN_SPEED - b.vx;
      const dy = iy * RUN_SPEED - b.vy;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, (mag < 0.15 ? AIR_DRIFT : speed > RUN_SPEED + 0.2 ? AIR_BRAKE : AIR_ACCEL) * dt);
      if (d > 1e-6) {
        b.vx += (dx / d) * step;
        b.vy += (dy / d) * step;
      }
      if (mag > 0.15) b.a = Math.atan2(iy, ix);
    } else {
      // Thrown: gravity steers, and the stick only nudges. The first moment is the violent one.
      const k = Math.exp(-dragOf(speed, b.vz) * dt);
      b.vx = b.vx * k + (b.stun > 0 ? 0 : ix * 9 * dt);
      b.vy = b.vy * k + (b.stun > 0 ? 0 : iy * 9 * dt);
    }
    const g = env.gravity * (env.open ? fallOf(b.hop, b.vz) : 1);
    b.vz -= g * dt;
    for (const s of env.solids) if (s.kind === 'rect' && s.gust && !sideways(s.gust)) waft(b, s, brolly ? { ...s.gust, up: s.gust.up * SAIL } : s.gust, dt, env.tick ?? 0);
    if (b.wings) {
      b.glide--;
      if (b.vz < -GLIDE_FALL) b.vz = Math.min(-GLIDE_FALL, b.vz + (g + FLAP) * dt);
    }
    if (brolly && b.vz < -SHELTER.fall) b.vz = Math.min(-SHELTER.fall, b.vz + (g + FLAP) * dt);
  } else if (b.stun > 0) {
    b.stun = Math.max(0, b.stun - dt);
    const k = Math.exp(-STUN_DRAG * dt);
    b.vx *= k;
    b.vy *= k;
  } else {
    if (input.dash && b.cool <= 0 && b.dash <= 0 && !brolly) {
      if (mag > 0.15) b.a = Math.atan2(iy, ix);
      else if (env.airdash && Number.isFinite(input.aim)) b.a = input.aim!;
      b.dash = DASH_TIME;
      b.cool = DASH_COOLDOWN;
    }
    if (b.dash > 0) {
      b.dash = Math.max(0, b.dash - dt);
      b.vx = Math.cos(b.a) * DASH_SPEED * Math.sqrt(wade);
      b.vy = Math.sin(b.a) * DASH_SPEED * Math.sqrt(wade);
    } else {
      const dx = ix * RUN_SPEED * wade - b.vx;
      const dy = iy * RUN_SPEED * wade - b.vy;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, ACCEL * grip * dt);
      if (d > 1e-6) {
        b.vx += (dx / d) * step;
        b.vy += (dy / d) * step;
      }
      if (mag > 0.15) b.a = Math.atan2(iy, ix);
    }
  }

  // Sub-step so a fast body cannot skip through a lamp post, or a floor.
  const dist = Math.hypot(b.vx, b.vy) * dt;
  const n = Math.max(1, Math.ceil(dist / 0.2));
  for (let i = 0; i < n; i++) {
    b.x += (b.vx * dt) / n;
    b.y += (b.vy * dt) / n;
    if (up) up = rise(b, dt / n, env);
    resolveStatics(b, env);
    if (!env.open || up) continue;
    // Feet follow the floor, up a ramp and down a kerb, until there is not one.
    const f = beneath(env, b.x, b.y, b.z);
    b.floor = f.z;
    if (b.vz > 0) up = true;
    else if (f.z >= b.z - STICK) b.z = f.z;
    else {
      up = true;
      b.hop = b.stun <= 0;
    }
  }
}

/** Holding on to a bottle: for how long, how fast it goes, how hard it lifts, how much it wanders, and how hard it pushes something with wheels. */
export const CLING = { seconds: 0.95, fast: 13.5, up: 6.6, wild: 0.3, push: 24 } as const;
/** Which way it is pointing just now. It has opinions, but you are the heavy end. */
export const fizzWay = (aim: number, tick: number, slot: number): number => aim + Math.sin(tick * 0.7 + slot * 2) * CLING.wild;
/** One tick of it, for somebody with nothing under them. Before their legs get a say. */
export function fizzed(b: Body, a: number, left: number, gravity: number, dt: number): void {
  b.vx += (Math.cos(a) * CLING.fast - b.vx) * 0.22;
  b.vy += (Math.sin(a) * CLING.fast - b.vy) * 0.22;
  // Held up, and then not quite held up.
  b.vz = Math.max(b.vz, CLING.up * (left / CLING.seconds) - 0.6) + gravity * 0.55 * dt;
  if (b.stun <= 0) b.hop = true;
}

/** Under an umbrella: how fast you still fall, how much of a hurry you can be in, and how much more the wind has to hold on to. */
export const SHELTER = { fall: 1.9, walk: 0.62 } as const;
const SAIL = 1.7;
/** How fast somebody walks who is trying to keep something straight. */
export const STEADY = 0.55;

/** This near the floor, and coming down, the button means the next jump. */
const NEARLY = 0.5;
/**
 * Both wings, once, as hard as they go. Up, and a bit toward where you would rather be. Somebody who was sent keeps
 * flying: it is a way to miss the wall, not a way to not have been hit. Slow enough, and it gives them their feet back.
 */
function panic(b: Body, ix: number, iy: number): void {
  b.vz = Math.hypot(Math.max(0, b.vz), PANIC);
  if (Math.hypot(ix, iy) > 0.15) {
    const [dx, dy] = [ix * RUN_SPEED - b.vx, iy * RUN_SPEED - b.vy];
    const k = Math.min(1, (PANIC_TURN * (b.hop ? 1 : 0.6)) / (Math.hypot(dx, dy) || 1));
    b.vx += dx * k;
    b.vy += dy * k;
    b.a = Math.atan2(iy, ix);
  }
  if (Math.hypot(b.vx, b.vy) < RUN_SPEED * 0.8) b.hop = true;
  b.spent = true;
  b.buffer = 0;
  // Those are the same wings. Half the glide is gone, or the two together would be flying.
  b.glide = Math.min(b.glide, GLIDE / 2);
}

/**
 * Shift, with nothing underneath: the way you are going, or the way you are looking if you are not going anywhere. Along, and
 * never up or down. Somebody who jumped goes where they said. Somebody who was sent has some of it taken off them and is
 * still on their way, and so is anybody on a rope, because the other end of it has not gone anywhere.
 */
function sidestep(b: Body, ix: number, iy: number, mag: number, aim: number | undefined, env: MoveEnv): void {
  b.a = mag > 0.15 ? Math.atan2(iy, ix) : Number.isFinite(aim) ? aim! : b.a;
  b.dash = DASH_TIME;
  b.dashed = true;
  if (b.hop && !env.pulls?.length) return;
  const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
  const along = Math.max(DASH_SPEED, b.vx * c + b.vy * s);
  const [dx, dy] = [c * along - b.vx, s * along - b.vy];
  const k = Math.min(1, SAVE / (Math.hypot(dx, dy) || 1));
  b.vx += dx * k;
  b.vy += dy * k;
  if (Math.hypot(b.vx, b.vy) < RUN_SPEED * 0.8) b.hop = true;
}

/** The middle of a floor, whatever shape it is. */
export const middle = (s: Solid): readonly [number, number] => (s.kind === 'rect' ? [s.x + s.w / 2, s.y + s.d / 2] : [s.x, s.y]);
/** Does this floor go anywhere at the moment? */
export const running = (s: { when?: Beat }, tick: number): boolean => !s.when || blowing(s.when, tick);
export const sideways = (g: Gust): boolean => !!(g.x || g.y);
/** Is it blowing at this tick? */
export const blowing = (g: Beat, tick: number): boolean => g.every <= 0 || (tick * TICK_DT + (g.from ?? 0)) % g.every < g.lasts;
/** Seconds until it next blows. 0 while it does. */
export const untilGust = (g: Beat, tick: number): number => (blowing(g, tick) ? 0 : g.every - ((tick * TICK_DT + (g.from ?? 0)) % g.every));
/** The most any floor gives back. */
const SPRING_MOST = 17;
/** Air coming up. It pushes hardest near the bottom and holds you at the top. */
function waft(b: Body, s: RectSolid, g: Gust, dt: number, tick: number): void {
  if (b.x < s.x || b.y < s.y || b.x > s.x + s.w || b.y > s.y + s.d || !blowing(g, tick)) return;
  const h = b.z - topOf(s, b.x, b.y);
  if (h < -0.1 || h > g.up + 1) return;
  const want = Math.min(11, (g.up - h) * 3.2);
  if (b.vz < want) b.vz = Math.min(want, b.vz + 95 * dt);
}

/** Air going past. Your feet have views about it, but not enough. */
function shoved(b: Body, s: RectSolid, g: Gust, dt: number, tick: number): void {
  if (b.x < s.x || b.y < s.y || b.x > s.x + s.w || b.y > s.y + s.d || !blowing(g, tick)) return;
  const h = b.z - topOf(s, b.x, b.y);
  if (h < -0.4 || h > g.up) return;
  b.x += (g.x ?? 0) * dt;
  b.y += (g.y ?? 0) * dt;
}

/** How near your hands have to be. */
const GRIP = 0.85;
const REST = 15;
/** Where somebody holding on would be, `k` of the way along. */
export function rideAt(r: Ride, back: boolean, k: number): { x: number; y: number; z: number } {
  const [a, c] = back ? [r.b, r.a] : [r.a, r.b];
  // Slow to start, quick through the middle: it is a swing, or a wire with somebody on it.
  const u = r.look !== 'wire' ? 0.5 - 0.5 * Math.cos(k * Math.PI) : k * k * (1.6 - 0.6 * k);
  return { x: a[0] + (c[0] - a[0]) * u, y: a[1] + (c[1] - a[1]) * u, z: a[2] + (c[2] - a[2]) * u - r.sag * 4 * u * (1 - u) };
}
/** Takes hold, holds on, lets go. True while it is the vine's business where you are. */
function swinging(b: Body, env: MoveEnv, dt: number, fresh: boolean): boolean {
  if (b.rest > 0) b.rest--;
  if (!b.ride) {
    if (b.stun > 0 || b.rest > 0 || !aloft(b)) return false;
    const near = (p: readonly [number, number, number]) => Math.hypot(p[0] - b.x, p[1] - b.y) < GRIP && Math.abs(p[2] - b.z) < 1;
    const i = env.rides!.findIndex((r) => near(r.a) || (!r.once && near(r.b)));
    if (i < 0) return false;
    b.ride = i * 2 + (near(env.rides![i]!.a) ? 1 : 2);
    b.rode = 0;
  }
  const r = env.rides![(b.ride - 1) >> 1];
  if (!r || b.stun > 0) {
    b.ride = 0;
    b.rest = REST;
    return false;
  }
  const back = b.ride % 2 === 0;
  const all = Math.min(120, Math.round(r.secs / dt));
  b.rode++;
  const [was, now] = [rideAt(r, back, (b.rode - 1) / all), rideAt(r, back, b.rode / all)];
  Object.assign(b, now, { vx: (now.x - was.x) / dt, vy: (now.y - was.y) / dt, vz: (now.z - was.z) / dt || 0.01, dash: 0, hop: true, coyote: 0, glide: GLIDE, spent: false });
  b.a = Math.atan2(b.vy, b.vx);
  b.floor = footing(env.solids, b.x, b.y, b.z).z;
  if (b.rode < all && !(fresh && b.rode > 6)) return true;
  // Off the end, or off now: with whatever it had, and some to spare.
  const [ax, ay] = [r.b[0] - r.a[0], r.b[1] - r.a[1]];
  const far = Math.hypot(ax, ay) || 1;
  const s = (back ? -1 : 1) / far;
  const v = Math.max(6.5, Math.hypot(b.vx, b.vy));
  Object.assign(b, { vx: ax * s * v, vy: ay * s * v, vz: Math.max(5.5, b.vz + 4), ride: 0, rode: 0, rest: REST, buffer: 0 });
  return true;
}

/** The vertical part of a moment in the air. Returns whether it is still in it. */
function rise(b: Body, dt: number, env: MoveEnv): boolean {
  const from = b.z;
  b.z += b.vz * dt;
  if (b.vz > 0) {
    const top = ceiling(env.solids, b.x, b.y, from) - OWL_HEIGHT;
    if (b.z > top) {
      b.z = Math.max(from, top);
      env.onImpact?.(b.vz, 0, 0);
      b.vz *= -0.15;
    }
    b.floor = beneath(env, b.x, b.y, b.z, undefined, 0).z;
    return true;
  }
  const f = beneath(env, b.x, b.y, from);
  b.floor = f.z;
  if (b.z > f.z) return true;
  b.z = f.z;
  const spring = f.on?.spring;
  if (spring && b.vz < -3) {
    // Hold jump to keep going. Let go and it dies away. Nobody asks you if you are being thrown about.
    const back = -b.vz * (b.held || b.stun > 0 ? 0.92 : 0.7);
    b.vz = Math.min(SPRING_MOST, b.held || b.stun > 0 ? Math.max(spring, back) : back);
    if (b.vz > 3.4) {
      b.glide = GLIDE;
      b.spent = false;
      b.hop = b.stun <= 0;
      env.onSpring?.(b.vz);
      return true;
    }
  }
  // On purpose, you land on your feet. Otherwise you land.
  if (b.hop && b.stun <= 0) b.vz = 0;
  else {
    // A slower fall must not make a duller landing.
    b.vz = b.vz < -6.4 ? -b.vz * 0.4 : 0;
    b.vx *= 0.72;
    b.vy *= 0.72;
  }
  b.hop = false;
  return b.vz > 0;
}

/** Push a body out of walls and props, cancelling velocity into them. */
export function resolveStatics(b: Body, env: MoveEnv = CLASSIC_ENV): void {
  const r = BODY_RADIUS;
  // Owls that are out of control rebound. Owls that are walking just stop.
  const spring = env.open && b.stun > 0 ? 0.5 : 0;
  for (const s of env.solids) {
    // Over it, onto it or under it.
    if (env.open && !blocksAt(s, b.x, b.y, b.z)) continue;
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
  // Nobody jumps off the block by accident. Other people have to do it for them.
  const { w, d } = env.size ?? ARENA;
  // Once they are out there they are out there, whatever it was that they meant.
  const past = b.x > w + LIP || b.y > d + LIP;
  // Backwards over the railing, if it was a proper hit. It is only waist high.
  const tipped = b.stun > 0 && ((b.x > w - r && b.vx > TIPS) || (b.y > d - r && b.vy > TIPS));
  if (env.open && tipped && b.z < RAILING) b.vz = Math.max(b.vz, 5.2);
  const flying = env.open && (past || tipped || (b.z > RAILING && aloft(b) && (b.x > w || b.y > d || !(b.hop && b.stun <= 0))));
  const x = Math.max(r, Math.min(flying ? w + FAR : w - r, b.x));
  const y = Math.max(r, Math.min(flying ? d + FAR : d - r, b.y));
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
/** As far out as anybody gets, however hard they were hit. */
const FAR = 14;
/** How fast somebody has to be going when they meet the railing for it to be the wrong height. */
const TIPS = 9;
/** Anything higher than this clears the railing at the front of the block. */
export const RAILING = 0.7;

/** Somebody is actually doing something, as opposed to standing there being an owl. */
export const busy = (i: Input): boolean => i.x !== 0 || i.y !== 0 || i.dash || !!i.buttons;
