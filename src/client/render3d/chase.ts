import type { Subject } from './view.ts';
import { Glide } from './view.ts';

/**
 * The camera behind you, as arithmetic. No Three.js in here either. It sits over one shoulder, goes where you look, and
 * comes in close rather than go through a wall.
 */
export interface Eye {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Top to bottom, radians. */
  fov: number;
  /** How far it is from whoever it is behind, for anything that wants to know how big they are. */
  dist: number;
}
/** Is there something solid here? Not lamp posts: a camera that jumps for every lamp post is worse than one with a lamp post in it. */
export type Solidity = (x: number, y: number, z: number) => boolean;

const FOV = (58 * Math.PI) / 180;
/** Over their head, and off to the right, so there is something to aim at besides the back of a hat. */
const HEAD = 1.3;
const SHOULDER = 0.55;
/** With a wall at its back it looks over the top of you, not into the back of your head. This much higher, from close to. */
const OVER = 0.55;
/** While they are going somewhere they did not ask to go: how much of the way in it may come in one go, and how briskly it does the rest. */
const SNAP = { over: 0.14, pace: 24 } as const;
/** Nearer than the first of these and you start to go see-through; at the second you are mostly not there. */
const THIN = { from: 2.1, to: 0.6, least: 0.12 } as const;
export const solidness = (dist: number): number => Math.max(THIN.least, Math.min(1, THIN.least + ((1 - THIN.least) * (dist - THIN.to)) / (THIN.from - THIN.to)));
/** Tiles back, for the closest and the farthest the wheel goes. */
const BACK = { near: 3.1, far: 8.2 } as const;
export const back = (zoom: number): number => BACK.near + ((Math.max(5.8, Math.min(14, zoom)) - 5.8) / 8.2) * (BACK.far - BACK.near);

export class Chase {
  private readonly x = new Glide(0);
  private readonly y = new Glide(0);
  private readonly z = new Glide(0);
  private readonly dist = new Glide(4);
  private readonly wide = new Glide(FOV);
  /** How much of the way back there is room for, 0 to 1. */
  private room = 1;
  private started = false;
  /** Over the edge: 0 to 1, from wherever it was to looking straight down after you. */
  private falls = 0;
  private was: Eye | null = null;
  /** How far down the sights you are, 0 to 1, and whether that is far enough not to be in the way of them. */
  private near = 0;
  private glass = 1;
  get down(): boolean {
    return this.near > 0.55 && this.glass > 2;
  }
  private high = 0;
  /** This much further out to the side, so that whoever they are and whatever they are holding, you can see past it. */
  clear = 0;
  private readonly aside = new Glide(0);
  /** Out of the side of a helicopter: up there, looking at the light. */
  above(dt: number, spot: { x: number; y: number; z: number }, yaw: number, solid: Solidity): Eye {
    this.high = Math.min(1, this.high + dt * 1.8);
    const k = this.high * this.high * (3 - 2 * this.high);
    const back = 5.2;
    const [x, y] = [spot.x - Math.cos(yaw) * back, spot.y - Math.sin(yaw) * back];
    // Up as far as the ceiling, if somebody has rung for a helicopter indoors.
    let z = spot.z + 2.4;
    while (z < spot.z + 8.2 && !solid(x, y, z + 0.5)) z += 0.2;
    z = spot.z + 1.5 + (z - spot.z - 1.5) * k;
    this.started = false;
    return { x, y, z, yaw, pitch: Math.atan2(z - spot.z - 0.3, back), fov: FOV * 1.02, dist: Math.hypot(back, z - spot.z) };
  }

  cut(): void {
    this.started = false;
    this.was = null;
    this.falls = 0;
    this.near = 0;
    this.high = 0;
  }
  update(dt: number, me: Subject, yaw: number, pitch: number, zoom: number, solid: Solidity, floorAt: (x: number, y: number, z: number) => number, calm: boolean, sight = 1): Eye {
    if (me.z < -0.05 && this.was) return this.after(dt, me, yaw, solid);
    if (this.falls) this.started = false;
    this.falls = 0;
    return (this.was = this.behind(dt, me, yaw, pitch, zoom, solid, floorAt, calm, sight));
  }
  /** You are not coming back, so it does not come with you. It leans out over the edge and watches. */
  private after(dt: number, me: Subject, yaw: number, solid: Solidity): Eye {
    const a = this.was!;
    this.falls = Math.min(1, this.falls + dt * 2.2);
    const k = this.falls * this.falls * (3 - 2 * this.falls);
    const [x, y] = [me.x - Math.cos(yaw) * 0.7, me.y - Math.sin(yaw) * 0.7];
    let z = 2.9;
    while (z < 9 && solid(x, y, z)) z += 0.4;
    const mix = (p: number, q: number) => p + (q - p) * k;
    const e = { x: mix(a.x, x), y: mix(a.y, y), z: mix(a.z, z) };
    const [flat, up] = [Math.max(0.05, (me.x - e.x) * Math.cos(yaw) + (me.y - e.y) * Math.sin(yaw)), e.z - me.z - 0.5];
    return { ...e, yaw, pitch: mix(a.pitch, Math.min(1.42, Math.atan2(up, flat))), fov: a.fov, dist: Math.hypot(flat, up) };
  }
  private behind(dt: number, me: Subject, yaw: number, pitch: number, zoom: number, solid: Solidity, floorAt: (x: number, y: number, z: number) => number, calm: boolean, sight: number): Eye {
    const far = Math.hypot(me.x - this.x.x, me.y - this.y.x) > 7;
    /** Somewhere it has not been before, so there is nowhere for it to come from. */
    let fresh = false;
    if (!this.started || far) {
      [this.x.x, this.y.x, this.z.x] = [me.x, me.y, me.z];
      this.x.v = this.y.v = this.z.v = 0;
      this.room = 1;
      this.started = true;
      fresh = true;
    }
    const up = Math.max(0, me.z - (me.ground ?? 0));
    const sent = up > (me.hopping || me.gliding ? 2.9 : 0.5);
    const speed = Math.hypot(me.vx, me.vy);
    // Sideways it keeps up. Up and down it takes its time, so stairs are a slope and a jump is not a lurch.
    const x = this.x.to(me.x, 0.05, dt);
    const y = this.y.to(me.y, 0.05, dt);
    const z = this.z.to(me.z, sent ? 0.12 : 0.16, dt);
    this.high = 0;
    if (sight > 1) this.glass = sight;
    this.near += ((sight > 1 ? 1 : 0) - this.near) * (1 - Math.exp(-dt * (calm ? 40 : 22)));
    if (this.near < 0.002) this.near = 0;
    const aim = this.near;
    // One of them you look through, and the rest you look along.
    const through = this.glass > 2;
    const want = back(zoom) * (sent && !calm ? 1 + Math.min(0.5, 0.16 + speed * 0.02) : 1);
    const dist = this.dist.to(want, calm ? 0.05 : 0.4, dt);
    const wide = this.wide.to(FOV * (calm ? 1 : 1 + Math.min(0.1, Math.max(0, speed - 6) * 0.008)), 0.3, dt);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    // From over your head it looks down at people. From behind your eyes it looks at them.
    pitch -= (this.glass > 2 ? 0.25 : 0.1) * this.near;
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
    const fov = 2 * Math.atan(Math.tan(wide / 2) / (1 + (this.glass - 1) * aim));
    const mix = (a: number, b: number) => a + (b - a) * aim;
    const head = z + mix(HEAD, through ? 0.98 : 1.08);
    // Out to the shoulder first, if there is a side of them that is not a wall.
    let side = mix(SHOULDER + this.aside.to(this.clear, 0.25, dt), through ? 0 : 0.72 + this.clear * 0.5);
    while (side > 0.05 && solid(x - s * (side + 0.2), y + c * (side + 0.2), head)) side -= 0.1;
    const [px, py] = [x - s * side, y + c * side];
    let room = 1;
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const d = (dist * i) / steps;
      const [qx, qy, qz] = [px - c * cp * d, py - s * cp * d, head + sp * d];
      if (!solid(qx, qy, qz) && qz > floorAt(qx, qy, qz) + 0.22) continue;
      room = (i - 1) / steps;
      break;
    }
    // In at once, or it is inside the wall for a moment. Out again slowly. Somebody who has been batted past a doorpost is the
    // exception: all the way in, in one frame, is a cut, and they have lost sight of themselves. That takes a tenth of a second.
    const drop = this.room - room;
    this.room = drop > 0 ? room + ((sent || me.stun) && !fresh && drop > SNAP.over ? Math.max(0, drop - Math.max(SNAP.over, drop * (1 - Math.exp(-dt * SNAP.pace)))) : 0) : Math.min(room, this.room + dt * 1.6);
    const d = mix(dist, through ? 0.05 : Math.min(dist, 2.5)) * this.room;
    const [ex, ey, ez] = [px - c * cp * d, py - s * cp * d, head + sp * d];
    const most = OVER * Math.max(0, Math.min(1, (2.6 - d) / 1.7));
    // Up as far as the first thing in the way, which might be a ceiling and might be a ledge.
    let over = 0;
    while (over < most && !solid(ex, ey, ez + over + 0.25)) over = Math.min(most, over + 0.05);
    return { x: ex, y: ey, z: ez + over, yaw, pitch, fov, dist: d };
  }
}
