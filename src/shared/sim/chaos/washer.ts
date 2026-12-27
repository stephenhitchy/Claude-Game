import { TICK_DT } from '../../constants.ts';
import { bottomOf, outside, topOf } from '../ground.ts';
import { BUTTON } from '../movement.ts';
import { NOBODY } from './causes.ts';
import { weapon } from './weapons.ts';
import { tallOf, type ChaosWorld, type Fighter } from './world.ts';

const { hypot, cos, sin, min, max, abs, atan2, round } = Math;
const DT = TICK_DT;

/** The Pressure Washer: hold to pump, let go to find out. Seconds of pumping, damage, tiles. */
export const JET = { least: 0.2, most: 1.2, damage: [8, 32], range: 20, rest: 0.7, wide: 0.14, knock: [2.6, 5.2] } as const;
/** How full it is, 0 to 1, after this long on the handle. */
export const pressure = (held: number): number => max(0, min(1, (held - JET.least) / (JET.most - JET.least)));
/** How near the line of the aim somebody has to be for it to be tipped up or down at them, as a cosine. */
const TIP = 0.994;
/** Up or down at whoever is nearest along the line, if they are on another floor: tiles up for each tile along. The screen asks as well, to draw the line. */
export function tipUp(from: { x: number; y: number; z: number; aim: number }, owls: ReadonlyArray<{ x: number; y: number; z: number }>): number {
  let near = JET.range as number;
  let up = 0;
  for (const o of owls) {
    const [dx, dy, h] = [o.x - from.x, o.y - from.y, o.z + 0.6 - from.z];
    const d = hypot(dx, dy);
    if (d < 0.8 || d >= near || cos(atan2(dy, dx) - from.aim) < (d < 4 ? 0.97 : TIP) || abs(h) / d > 1.6) continue;
    [near, up] = [d, h / d];
  }
  return up;
}
/** Puddles it may leave about. It is not a hose. */
const WET = 4;

/**
 * The other end of a plunger. It is a line and not a thing that flies: whatever is first along it gets wet. It moves
 * people about as much as a rude remark, unless there is an edge behind them.
 */
export class Washer {
  constructor(private readonly world: ChaosWorld) {}

  /** One tick of somebody with a handle to pump. True while it is all they are doing. */
  work(f: Fighter, buttons: number, pressed: number): boolean {
    const { world } = this;
    const able = f.body.stun <= 0 && f.hand && weapon(f.hand.id).secondary === 'pump' && f.carry < 0 && f.dance <= 0;
    if (!able) {
      this.drop(f);
      if (f.pump < 0 && !(buttons & BUTTON.alt)) f.pump = 0;
      return false;
    }
    // Put down, or knocked out of their wings: let go of the button before starting again.
    if (f.pump < 0) {
      if (!(buttons & BUTTON.alt)) f.pump = 0;
      return false;
    }
    if (f.pump === 0) {
      // Held down early counts from when it can.
      if (!(buttons & BUTTON.alt) || f.cool > 0 || f.swing || f.press > 0) return false;
      f.pump = DT;
      f.safe = 0;
      f.taunt = 0;
      f.decision = 'pumping';
      world.emit({ k: 'pump', p: f.slot, s: 1 });
      return true;
    }
    // Thought better of it: E puts the handle down, and nothing is used up.
    if (pressed & BUTTON.interact) {
      this.drop(f);
      return true;
    }
    if (buttons & BUTTON.alt) {
      f.pump += DT;
      return true;
    }
    const held = f.pump;
    if (held < JET.least) {
      // Hardly touched it. That is the other thing it does.
      this.drop(f);
      f.cool = max(f.cool, 0.35);
      world.tethers.hook(f);
      return true;
    }
    f.pump = 0;
    f.cool = JET.rest;
    this.fire(f, pressure(held));
    world.rides.recoil(f, f.aim, 12 + 16 * pressure(held));
    world.useUp(f);
    return true;
  }
  /** Lets go of the handle without anything coming out. */
  drop(f: Fighter): void {
    if (f.pump <= 0) return;
    f.pump = -1;
    this.world.emit({ k: 'pump', p: f.slot, s: 0 });
  }

  fire(f: Fighter, k: number): void {
    const { world } = this;
    const w = weapon('plunger');
    const act = world.note('swing', 'jet', f.slot, NOBODY);
    const [dx, dy] = [cos(f.aim), sin(f.aim)];
    const from = { x: f.body.x + dx * 0.5, y: f.body.y + dy * 0.5, z: f.body.z + 0.62 };
    const slope = tipUp({ x: f.body.x, y: f.body.y, z: from.z, aim: f.aim }, world.living().filter((o) => o !== f).map((o) => o.body));
    f.stats.swings++;
    f.decision = 'cleaning up';
    let [x, y, z] = [from.x, from.y, from.z];
    let done = false;
    for (let d = 0; d < JET.range && !done; d += 0.15) {
      [x, y, z] = [from.x + dx * d, from.y + dy * d, from.z + slope * d];
      // Out goes any fire on the way.
      for (const q of world.zones) if (q.kind === 'fire' && q.ttl > 0 && abs(q.z - z) < 1.3 && hypot(q.x - x, q.y - y) < q.r + 0.2) {
        q.ttl = 0;
        world.emit({ k: 'fx', id: 'steam', x: round(q.x * 100), y: round(q.y * 100), z: round(q.z * 100) });
      }
      for (const o of world.living()) {
        if (o === f || hypot(o.body.x - x, o.body.y - y) > 0.42 + JET.wide || z < o.body.z - 0.15 || z > o.body.z + 1.25) continue;
        const wet = world.zones.some((q) => q.kind === 'puddle' && abs(q.z - o.body.z) < 0.3 && hypot(q.x - o.body.x, q.y - o.body.y) < q.r + 0.2);
        const cause = world.note('hit', 'jet', NOBODY, act, 'owl', o.slot);
        const hit = world.hurt(o, {
          amount: JET.damage[0] + (JET.damage[1] - JET.damage[0]) * k, kind: 'object', cause, dx, dy,
          knock: (JET.knock[0] + (JET.knock[1] - JET.knock[0]) * k) * (wet ? 2 : 1), lift: 0, stun: 0, key: `j${f.slot}`,
        });
        if (hit) f.stats.hits++;
        done = true;
        break;
      }
      if (done) break;
      for (const t of world.things.values()) {
        if (t.held >= 0 || t.id === f.aboard || t.placed?.path || t.spec.slab || t.kind === 'peel' || !world.near(t, x, y, JET.wide) || z < t.z - 0.1 || z > t.z + max(0.35, tallOf(t)) + (t.fixed ? 0 : 0.2)) continue;
        if (t.burn > 0) {
          t.burn = 0;
          t.dirty = true;
        }
        if (!t.fixed && !t.drive) {
          const v = min(15, (w.shove * (0.5 + k)) / Math.sqrt(t.spec.mass));
          // Something in the air is sent somewhere else, and it is yours now.
          Object.assign(t, { vx: t.vx * 0.3 + dx * v, vy: t.vy * 0.3 + dy * v, vz: max(t.vz, 1.5), cause: act, grace: 0.2, graceSlot: f.slot, dirty: true });
        }
        world.punish(t, 5 + 9 * k, act);
        done = true;
        break;
      }
      if (done) break;
      done = x < 0.05 || y < 0.05 || z < world.floorAt(x, y, z + 0.3) - 0.02 || world.solids.some((s) => !s.pit && outside(s, x, y) === 0 && bottomOf(s) <= z && topOf(s, x, y) >= z);
    }
    // It has to go somewhere.
    const floor = world.floorAt(x, y, z);
    if (k > 0.3 && z - floor < 2.6 && floor > -0.5 && x < world.map.w && y < world.map.d && world.zones.filter((q) => q.kind === 'puddle' && q.cause !== NOBODY).length < WET) world.addZone('puddle', x - dx * 0.3, y - dy * 0.3, 0.5 + 0.45 * k, 5, act, floor);
    world.emit({ k: 'jet', p: f.slot, x: round(from.x * 100), y: round(from.y * 100), z: round(from.z * 100), tx: round(x * 100), ty: round(y * 100), tz: round(z * 100), n: round(k * 100) });
  }
}
