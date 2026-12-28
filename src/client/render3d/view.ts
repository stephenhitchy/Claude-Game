/**
 * The camera, as arithmetic. No Three.js in here, so aiming and framing can be
 * tested without a screen.
 *
 * The simulation is a flat map (x, y) with a height (z). The scene is x right
 * along the shops, y up, z toward the viewer: sim (x, y, z) is scene (x, z, y).
 * The camera never turns. It looks down the diagonal, the way the old one did,
 * so "up" on the keyboard still means what it always meant.
 */
export const ELEVATION = (40 * Math.PI) / 180;
const S = Math.SQRT1_2;
const [SIN, COS] = [Math.sin(ELEVATION), Math.cos(ELEVATION)];

/** How much of the world is on screen, in tiles from top to bottom. */
export const ZOOMS = { close: 6.6, medium: 7.8, wide: 9.8 } as const;
export type ZoomId = keyof typeof ZOOMS;
export const ZOOM_RANGE = { min: 5.8, max: 14 } as const;
export const clampZoom = (tiles: number): number => Math.max(ZOOM_RANGE.min, Math.min(ZOOM_RANGE.max, Number.isFinite(tiles) ? tiles : ZOOMS.medium));

/** Goes up when the presets move. */
export const LENS = 2;
/** The camera moved closer. Anybody who was on a preset is still on that preset; a distance picked by hand is left alone. */
export function resettle<T extends { zoom?: number; lens?: number }>(saved: T | null): T | null {
  if (!saved || saved.lens === LENS) return saved;
  const moved = ({ 7.8: ZOOMS.close, 9.4: ZOOMS.medium, 12: ZOOMS.wide } as Record<number, number>)[saved.zoom ?? 0];
  return { ...saved, lens: LENS, ...(moved ? { zoom: moved } : {}) };
}

export interface Shot {
  /** What the camera is centred on, in simulation tiles. */
  x: number;
  y: number;
  z: number;
  /** Tiles from the top of the screen to the bottom. */
  tall: number;
}

/** An eye behind somebody, in place of the one overhead: where it is and which way it looks. See chase.ts. */
interface Looking {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  fov: number;
  dist: number;
}
/** Screen to world and back, for one frame. Sizes are CSS pixels. */
export class Lens {
  w = 1;
  h = 1;
  shot: Shot = { x: 9, y: 6.5, z: 0, tall: 9 };
  /** Shifts the picture sideways, to sit beside a panel. CSS pixels. */
  offX = 0;
  offY = 0;
  /** Set while the picture is from behind you. Then nothing about `shot` but its place means anything. */
  eye: Looking | null = null;

  /** Pixels to a tile, where you are standing. */
  get scale(): number {
    return this.eye ? this.reach / this.standing : this.h / this.shot.tall;
  }
  /** How far away you are for the purposes of lettering, which does not get enormous when the camera has its back to a wall. */
  private get standing(): number {
    return Math.max(3.4, this.eye!.dist);
  }
  /** Pixels to a tile, one tile away. */
  private get reach(): number {
    return this.h / 2 / Math.tan(this.eye!.fov / 2);
  }
  /** How far in front of the eye a place is, how far to the right, and how far up. */
  private from(x: number, y: number, z: number): readonly [ahead: number, right: number, up: number] {
    const e = this.eye!;
    const [dx, dy, dz] = [x - e.x, y - e.y, z - e.z];
    const [c, s, cp, sp] = [Math.cos(e.yaw), Math.sin(e.yaw), Math.cos(e.pitch), Math.sin(e.pitch)];
    const flat = dx * c + dy * s;
    return [flat * cp - dz * sp, dy * c - dx * s, flat * sp + dz * cp];
  }
  /** How many times smaller something there is than it would be where you stand. 1 from overhead, where nothing is. */
  shrink(x: number, y: number, z = 0): number {
    return this.eye ? Math.max(0, Math.min(1.6, this.standing / Math.max(0.4, this.from(x, y, z)[0]))) : 1;
  }
  /** Simulation point to screen pixel. */
  project(x: number, y: number, z = 0): { x: number; y: number } {
    const { shot } = this;
    if (this.eye) {
      const [ahead, right, up] = this.from(x, y, z);
      // Behind you is off the bottom of the picture, on whichever side it is.
      if (ahead < 0.12) return { x: this.w / 2 + (right / (Math.hypot(right, ahead) || 1)) * this.w * 4, y: this.h * 4 };
      return { x: this.w / 2 + (right / ahead) * this.reach, y: this.h / 2 - (up / ahead) * this.reach };
    }
    const [dx, dy, dz] = [x - shot.x, y - shot.y, z - shot.z];
    return {
      x: this.w / 2 + this.offX + (dx - dy) * S * this.scale,
      y: this.h / 2 + this.offY - (dz * COS - (dx + dy) * S * SIN) * this.scale,
    };
  }
  /** Screen pixel to the simulation point at a given height. */
  unproject(px: number, py: number, z = 0): { x: number; y: number } {
    const { shot } = this;
    if (this.eye) {
      const e = this.eye;
      const [r, u] = [(px - this.w / 2) / this.reach, (this.h / 2 - py) / this.reach];
      const [c, s, cp, sp] = [Math.cos(e.yaw), Math.sin(e.yaw), Math.cos(e.pitch), Math.sin(e.pitch)];
      const [dx, dy, dz] = [c * (cp + u * sp) - s * r, s * (cp + u * sp) + c * r, -sp + u * cp];
      // Above the horizon there is no ground to point at. Far away will do.
      const k = Math.abs(dz) < 1e-4 || (z - e.z) / dz <= 0 ? 40 : Math.min(40, (z - e.z) / dz);
      return { x: e.x + dx * k, y: e.y + dy * k };
    }
    const right = (px - this.w / 2 - this.offX) / this.scale / S;
    const down = ((py - this.h / 2 - this.offY) / this.scale + (z - shot.z) * COS) / (S * SIN);
    return { x: shot.x + (down + right) / 2, y: shot.y + (down - right) / 2 };
  }
  /** On screen, with a margin in pixels. */
  sees(x: number, y: number, z = 0, margin = 0): boolean {
    const p = this.project(x, y, z);
    return p.x > -margin && p.y > -margin && p.x < this.w + margin && p.y < this.h + margin;
  }
}
/** For the keyboard: how far down the screen a step goes, compared with across. */
export const SLOPE = 1 / SIN;

/** A value that follows another without overshooting, at any frame rate. */
export class Glide {
  v = 0;
  constructor(public x: number) {}
  to(target: number, time: number, dt: number): number {
    if (time <= 0) {
      this.v = 0;
      return (this.x = target);
    }
    const w = 2 / time;
    const e = Math.exp(-w * dt);
    const d = this.x - target;
    const k = (this.v + w * d) * dt;
    this.v = (this.v - w * k) * e;
    return (this.x = target + (d + k) * e);
  }
}

export interface Subject {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  /** Seconds until respawn; 0 when alive. */
  dead: number;
  /** The height of what is underneath, and whether leaving it was their own idea. */
  ground?: number;
  hopping?: boolean;
  gliding?: boolean;
  flapped?: boolean;
  /** Not in charge of where they are going. */
  stun?: boolean;
}
const DEAD_ZONE = 0.32;
/** How far the picture runs ahead of you, and how far it leans toward the cursor, as a share of its height. Closer in, there is less to spare, so it has to look where you are going. */
const LEAD = 0.14;
const LEAN = 0.13;
/** You never get nearer to the edge than this, however hard you were hit: a share of the way out from the middle. */
const LEASH = 0.62;
/** The corner. A bigger street says so. */
const BOUNDS = { w: 18, d: 13 };

/**
 * Follows one owl. Small shuffles do not move it; running looks ahead; the
 * cursor leans it a little further. Being launched slows it down and opens it
 * up, so you see yourself leave and where you are about to land. Death holds
 * the shot, then travels to the new body instead of cutting.
 */
export class Follow {
  private readonly gx = new Glide(9);
  private readonly gy = new Glide(6.5);
  private readonly gz = new Glide(0);
  private readonly tall = new Glide(ZOOMS.medium);
  private readonly rest = { x: 9, y: 6.5 };
  private lead = { x: new Glide(0), y: new Glide(0) };
  private away = 0;
  private gone = false;
  /** The floor the picture is standing on. It takes the stairs a moment after you do. */
  private base = 0;
  private started = false;
  /** How far there is to follow somebody. */
  size: { w: number; d: number } = BOUNDS;

  /** Jump there now, with no travel. */
  cut(x: number, y: number, tall: number): void {
    this.gx.x = this.rest.x = x;
    this.gy.x = this.rest.y = y;
    this.gx.v = this.gy.v = 0;
    this.tall.x = tall;
    this.tall.v = 0;
    this.lead.x.x = this.lead.y.x = 0;
    this.gz.x = this.base = 0;
    this.gz.v = 0;
    this.started = true;
  }

  update(dt: number, me: Subject | null, tall: number, aspect: number, cursor: { x: number; y: number } | null, calm: boolean): Shot {
    const up = me ? Math.max(0, me.z - (me.ground ?? 0)) : 0;
    // A jump is not news, nor is the flap at the top of one. Being sent somewhere is.
    const sent = up > (me?.hopping || me?.gliding ? 2.9 : 0.4);
    const high = me && me.dead <= 0 && sent && !calm ? Math.min(0.36, 0.07 + up * 0.05) : 0;
    const t = this.tall.to(tall * (1 + high), calm ? 0.05 : 0.35, dt);
    if (me) {
      if (!this.started) this.cut(me.x, me.y, tall);
      if (me.dead > 0) {
        this.away = 0.9;
        this.gone = true;
      } else {
        // Back, and possibly at the other end of the street. The first thing you see is yourself.
        if (this.gone) {
          this.gone = false;
          if (Math.hypot(me.x - this.gx.x, me.y - this.gy.x) > tall * 0.45) {
            [this.gx.v, this.gy.v] = [0, 0];
            [this.rest.x, this.rest.y] = [me.x, me.y];
            this.gz.x = this.base = me.ground ?? 0;
            // Arrive from the side you were on, but already looking at yourself.
            const [dx, dy] = [this.gx.x - me.x, this.gy.x - me.y];
            const k = Math.min(1, (tall * 0.25) / Math.hypot(dx, dy));
            [this.gx.x, this.gy.x] = [me.x + dx * k, me.y + dy * k];
            this.away = 0.45;
          }
        }
        this.away = Math.max(0, this.away - dt);
        // Only the part of a move that leaves the dead zone counts.
        const dx = me.x - this.rest.x;
        const dy = me.y - this.rest.y;
        const d = Math.hypot(dx, dy);
        if (d > DEAD_ZONE) {
          this.rest.x += (dx * (d - DEAD_ZONE)) / d;
          this.rest.y += (dy * (d - DEAD_ZONE)) / d;
        }
      }
      const flying = sent;
      const speed = Math.hypot(me.vx, me.vy);
      const ahead = me.dead > 0 || flying ? 0 : Math.min(1, speed / 5.4) * tall * LEAD;
      const lean = me.dead > 0 ? 0 : tall * LEAN;
      this.lead.x.to((speed > 0.4 ? (me.vx / speed) * ahead : 0) + (cursor ? cursor.x * lean : 0), 0.55, dt);
      this.lead.y.to((speed > 0.4 ? (me.vy / speed) * ahead : 0) + (cursor ? cursor.y * lean : 0), 0.55, dt);
      // Near the edge, stop before the picture is mostly night sky.
      const half = (t * aspect * S) / 2;
      const m = Math.min(4.6, half * 0.62);
      // Past the near kerbs there is nothing but a dark wall, so it stops sooner on that side.
      const wantX = Math.max(m, Math.min(this.size.w - m * 1.1, this.rest.x + this.lead.x.x));
      const wantY = Math.max(m * 0.72, Math.min(this.size.d - m * 1.2, this.rest.y + this.lead.y.x));
      const time = calm ? 0.12 : this.away > 0 ? 0.5 : flying ? 0.34 : 0.2;
      this.gx.to(wantX, time, dt);
      this.gy.to(wantY, time, dt);
      // Off a roof, the floor is suddenly a long way down. You are not there yet. After a flap it comes up with you, or the pin over your head goes off the top.
      if (me.dead <= 0) this.base = Math.max(me.ground ?? 0, -1.2, me.z - (sent ? 3 : me.flapped ? 0.9 : 1.5));
      this.gz.to(this.base + (flying ? Math.min(3.4, (me.z - this.base) * 0.55) : 0), calm ? 0.12 : 0.34, dt);
      if (me.dead <= 0) this.leash(me, t, aspect);
    }
    return { x: this.gx.x, y: this.gy.x, z: this.gz.x, tall: t };
  }
  /** A smooth follow falls behind anything fast enough. This is where it stops being polite. */
  private leash(me: Subject, tall: number, aspect: number): void {
    const [dx, dy] = [me.x - this.gx.x, me.y - this.gy.x];
    const right = (dx - dy) * S;
    const down = (dx + dy) * S * SIN - (me.z - this.gz.x) * COS;
    const over = (v: number, most: number) => (Math.abs(v) > most ? v - Math.sign(v) * most : 0);
    const r = over(right, (tall / 2) * aspect * LEASH) / S;
    const d = over(down, (tall / 2) * LEASH) / (S * SIN);
    this.gx.x += (d + r) / 2;
    this.gy.x += (d - r) / 2;
  }
}

/** How a view draws the street: tiles across for each of x minus y, down for each of x plus y, and up for each of height. */
export interface Slant {
  across: number;
  down: number;
  up: number;
  /** As near as a highlight gets, in tiles from top to bottom. The flat view's words grow with it, so it stays back. */
  close: number;
}
export const DEEP: Slant = { across: S, down: S * SIN, up: COS, close: 6.4 };
export const FLAT: Slant = { across: 1, down: 0.5, up: 1.2, close: 9 };
/** What a highlight has to itself: the bar above it, and the card along the bottom. Shares of the screen's height. */
const [ABOVE, BELOW] = [0.1, 0.3];
/** Any wider and nobody is anybody. */
const FAR = 13;

/**
 * For playback: the person it is happening to, and whoever is doing it if
 * there is room for both. Somebody who has gone is still where they went.
 */
export class Director {
  private shot: Shot | null = null;
  private a: Subject | null = null;
  private b: Subject | null = null;
  private both = false;

  constructor(private readonly slant: Slant = DEEP) {}

  /** Start again: from nothing, or from where the picture already is. */
  cut(from: Shot | null = null): void {
    this.shot = from && { ...from };
    this.a = this.b = null;
    this.both = false;
  }
  update(dt: number, a: Subject | null, b: Subject | null, aspect: number): Shot | null {
    // Coming back to life across the street is not part of the story.
    const near = (was: Subject | null, is: Subject | null) => (is && is.dead <= 0 && (!was || Math.hypot(is.x - was.x, is.y - was.y) < 4) ? { ...is } : was);
    this.a = near(this.a, a);
    this.b = near(this.b, b);
    const one = this.a ?? this.b;
    if (!one) return this.shot;
    const { across, down, up, close } = this.slant;
    const free = 1 - ABOVE - BELOW;
    const need = (two: Subject) => {
      const [dx, dy, dz] = [two.x - one.x, two.y - one.y, two.z - one.z];
      return Math.max((Math.abs(dx - dy) * across + 3.2) / aspect, (Math.abs((dx + dy) * down - dz * up) + 2.8) / free);
    };
    // Letting go of somebody is easier than finding them again, so it takes more.
    this.both = !!this.b && need(this.b) < (this.both ? FAR * 1.15 : FAR);
    const two = this.both ? this.b! : one;
    const tall = Math.max(close, Math.min(FAR, need(two)));
    // The middle of what is left of the screen, and not of the screen.
    const drop = ((BELOW - ABOVE) / 2) * tall / (2 * down);
    const want: Shot = { x: (one.x + two.x) / 2 + drop, y: (one.y + two.y) / 2 + drop, z: (one.z + two.z) / 2 + 0.5, tall };
    if (!this.shot) return (this.shot = want);
    const [k, zoom] = [1 - Math.exp(-dt * 7), 1 - Math.exp(-dt * (want.tall > this.shot.tall ? 6 : 1.8))];
    const s = this.shot;
    return (this.shot = { x: s.x + (want.x - s.x) * k, y: s.y + (want.y - s.y) * k, z: s.z + (want.z - s.z) * k, tall: s.tall + (want.tall - s.tall) * zoom });
  }
}

/** The whole block, for a TV or anyone who wants the old view. */
export function wholeMap(aspect: number, size: { w: number; d: number } = BOUNDS): Shot {
  const wide = (size.w + size.d) * S + 1.6;
  const tall = (size.w + size.d) * S * SIN + 4.4;
  return { x: size.w / 2 - 0.9, y: size.d / 2 - 0.9, z: 0.4, tall: Math.max(tall, wide / aspect) };
}
