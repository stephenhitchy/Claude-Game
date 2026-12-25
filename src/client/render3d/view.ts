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
export const ZOOMS = { close: 7.8, medium: 9.4, wide: 12 } as const;
export type ZoomId = keyof typeof ZOOMS;
export const ZOOM_RANGE = { min: 6.8, max: 14 } as const;
export const clampZoom = (tiles: number): number => Math.max(ZOOM_RANGE.min, Math.min(ZOOM_RANGE.max, Number.isFinite(tiles) ? tiles : ZOOMS.medium));

export interface Shot {
  /** What the camera is centred on, in simulation tiles. */
  x: number;
  y: number;
  z: number;
  /** Tiles from the top of the screen to the bottom. */
  tall: number;
}

/** Screen to world and back, for one frame. Sizes are CSS pixels. */
export class Lens {
  w = 1;
  h = 1;
  shot: Shot = { x: 9, y: 6.5, z: 0, tall: 9 };
  /** Shifts the picture sideways, to sit beside a panel. CSS pixels. */
  offX = 0;
  offY = 0;

  get scale(): number {
    return this.h / this.shot.tall;
  }
  /** Simulation point to screen pixel. */
  project(x: number, y: number, z = 0): { x: number; y: number } {
    const { shot } = this;
    const [dx, dy, dz] = [x - shot.x, y - shot.y, z - shot.z];
    return {
      x: this.w / 2 + this.offX + (dx - dy) * S * this.scale,
      y: this.h / 2 + this.offY - (dz * COS - (dx + dy) * S * SIN) * this.scale,
    };
  }
  /** Screen pixel to the simulation point at a given height. */
  unproject(px: number, py: number, z = 0): { x: number; y: number } {
    const { shot } = this;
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
}
const DEAD_ZONE = 0.32;
/** The corner. A bigger street says so. */
const BOUNDS = { w: 18, d: 13 };

/**
 * Follows one owl. Small shuffles do not move it; running looks a little
 * ahead; the cursor leans it a little further. Being launched slows it down,
 * so you see yourself leave. Death holds the shot, then travels to the new
 * body instead of cutting.
 */
export class Follow {
  private readonly gx = new Glide(9);
  private readonly gy = new Glide(6.5);
  private readonly gz = new Glide(0);
  private readonly tall = new Glide(ZOOMS.medium);
  private readonly rest = { x: 9, y: 6.5 };
  private lead = { x: new Glide(0), y: new Glide(0) };
  private away = 0;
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
    this.started = true;
  }

  update(dt: number, me: Subject | null, tall: number, aspect: number, cursor: { x: number; y: number } | null, calm: boolean): Shot {
    const t = this.tall.to(tall, calm ? 0.05 : 0.35, dt);
    if (me) {
      if (!this.started) this.cut(me.x, me.y, tall);
      if (me.dead > 0) this.away = 0.9;
      else {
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
      const flying = me.z > 0.4;
      const speed = Math.hypot(me.vx, me.vy);
      const ahead = me.dead > 0 || flying ? 0 : Math.min(1, speed / 5.4) * 0.8;
      const lean = me.dead > 0 ? 0 : 1;
      this.lead.x.to((speed > 0.4 ? (me.vx / speed) * ahead : 0) + (cursor ? cursor.x * 0.75 * lean : 0), 0.55, dt);
      this.lead.y.to((speed > 0.4 ? (me.vy / speed) * ahead : 0) + (cursor ? cursor.y * 0.75 * lean : 0), 0.55, dt);
      // Near the edge, stop before the picture is mostly night sky.
      const half = (t * aspect * S) / 2;
      const m = Math.min(4.6, half * 0.56);
      const wantX = Math.max(m, Math.min(this.size.w - m, this.rest.x + this.lead.x.x));
      const wantY = Math.max(m * 0.72, Math.min(this.size.d - m * 0.72, this.rest.y + this.lead.y.x));
      const time = calm ? 0.12 : this.away > 0 ? 0.5 : flying ? 0.34 : 0.2;
      this.gx.to(wantX, time, dt);
      this.gy.to(wantY, time, dt);
      this.gz.to(flying ? Math.min(2.4, me.z * 0.55) : 0, 0.3, dt);
    }
    return { x: this.gx.x, y: this.gy.x, z: this.gz.x, tall: t };
  }
}

/** The whole block, for a TV or anyone who wants the old view. */
export function wholeMap(aspect: number, size: { w: number; d: number } = BOUNDS): Shot {
  const wide = (size.w + size.d) * S + 1.6;
  const tall = (size.w + size.d) * S * SIN + 4.4;
  return { x: size.w / 2 - 0.9, y: size.d / 2 - 0.9, z: 0.4, tall: Math.max(tall, wide / aspect) };
}
