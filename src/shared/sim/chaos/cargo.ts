import { TICK_DT } from '../../constants.ts';
import type { RectSolid } from '../arena.ts';
import type { ThingRow } from '../round.ts';
import { NOBODY } from './causes.ts';
import { kindCode, thingSpec } from './things.ts';
import type { ChaosWorld } from './world.ts';

const DT = TICK_DT;
const c100 = (n: number) => Math.round(n * 100);

/**
 * Something heavy on the end of a crane. It hangs there. Pull its name and the brake squeals, and then it comes down on
 * whoever stood there listening. It stays down for a while, which makes it something to hide behind and stand on, and
 * then it goes back up, slowly, with anybody who is still on it.
 */
export interface Load {
  name: string;
  x: number;
  y: number;
  /** The height of its underside while it hangs. */
  z: number;
  /** What it does to whoever is under it, and seconds it lies there. */
  hurts: number;
  lies: number;
}
export const LOAD_ID = 296;
export const CARGO = {
  /** Seconds of squealing first. Enough to get out from under, and not enough to think about it. */
  creak: 0.95,
  drop: 20,
  up: 1.5,
  /** Past its edges: how far the ground shakes, and what that is worth. */
  shake: 1.6,
  jolt: 18,
} as const;
export const MOODS = ['up', 'creak', 'drop', 'lie', 'wind'] as const;
export type Mood = (typeof MOODS)[number];
const SIZE = { ...thingSpec('load').rect!, h: thingSpec('load').height };
export const LOAD_SIZE = SIZE;
/** What it is to walk into or stand on, at this height. Nothing at all on its way down: that is a different sort of meeting. */
export const loadSolid = (at: { x: number; y: number }, z: number, mood: Mood): RectSolid | null =>
  mood === 'drop' ? null : { kind: 'rect', prop: 'planter', x: at.x - SIZE.w / 2, y: at.y - SIZE.d / 2, w: SIZE.w, d: SIZE.d, h: SIZE.h, z, vel: { x: 0, y: 0, z: mood === 'wind' ? CARGO.up : 0 } };

export class Cargo {
  mood: Mood = 'up';
  z: number;
  private v = 0;
  private t = 0;
  private cause = NOBODY;
  private seen = '';
  constructor(private readonly world: ChaosWorld, readonly at: Load) {
    this.z = at.z;
  }

  pull(name: string, cause: number): void {
    if (name !== this.at.name || this.mood !== 'up') return;
    Object.assign(this, { mood: 'creak', t: CARGO.creak, cause });
    this.say(0, this.world.floorAt(this.at.x, this.at.y, this.z));
  }
  private say(s: number, z: number): void {
    this.world.emit({ k: 'gig', id: 'load', s, x: c100(this.at.x), y: c100(this.at.y), z: c100(z), n: c100(SIZE.w / 2) });
  }
  solid(): RectSolid | null {
    return loadSolid(this.at, this.z, this.mood);
  }

  step(): void {
    if (this.mood === 'up') return;
    this.t -= DT;
    if (this.mood === 'creak' && this.t <= 0) [this.mood, this.v] = ['drop', 4];
    else if (this.mood === 'drop') {
      this.v = Math.min(CARGO.drop, this.v + 46 * DT);
      const floor = this.world.floorAt(this.at.x, this.at.y, this.z);
      this.z = Math.max(floor, this.z - this.v * DT);
      if (this.z <= floor) this.land(floor);
    } else if (this.mood === 'lie' && this.t <= 0) {
      this.mood = 'wind';
      this.say(2, this.z);
    } else if (this.mood === 'wind') {
      this.z = Math.min(this.at.z, this.z + CARGO.up * DT);
      if (this.z >= this.at.z) Object.assign(this, { mood: 'up', cause: NOBODY });
    }
  }
  private land(floor: number): void {
    const { world, at, cause } = this;
    Object.assign(this, { mood: 'lie', t: at.lies });
    this.say(1, floor);
    world.block.noise(at.x, at.y, 6, cause);
    for (const f of world.living()) {
      const b = f.body;
      const [dx, dy] = [b.x - at.x, b.y - at.y];
      const out = Math.hypot(Math.max(0, Math.abs(dx) - SIZE.w / 2), Math.max(0, Math.abs(dy) - SIZE.d / 2));
      if (out > CARGO.shake || b.z > floor + 1.2 || b.z < floor - 0.5) continue;
      const under = out < 0.25;
      const node = world.note('hit', 'load', NOBODY, cause, 'owl', f.slot);
      world.hurt(f, { amount: under ? at.hurts : CARGO.jolt, kind: under ? 'crush' : 'blast', cause: node, dx: dx || 0.01, dy, knock: under ? 9 : 7, lift: under ? 5 : 7, stun: under ? 0.7 : 0.3, key: 'load' });
      // It is where they were. They had better be somewhere else.
      if (under) this.evict(b);
    }
    for (const t of [...world.things.values()]) {
      if (t.held >= 0 || t.spec.slab || t.pad >= 0 || t.z > floor + 1.2 || t.z < floor - 0.5) continue;
      if (Math.abs(t.x - at.x) > SIZE.w / 2 + 0.3 || Math.abs(t.y - at.y) > SIZE.d / 2 + 0.3) continue;
      if (!t.fixed) Object.assign(t, { vz: 6, vx: Math.sign(t.x - at.x || 1) * 6, vy: Math.sign(t.y - at.y || 1) * 6, dirty: true });
      world.punish(t, 60, cause);
    }
  }
  /** Out by the nearest side with room. */
  private evict(b: { x: number; y: number; z: number }): void {
    const { at, world } = this;
    const r = 0.45;
    const sides: Array<[number, number]> = [[at.x - SIZE.w / 2 - r, b.y], [at.x + SIZE.w / 2 + r, b.y], [b.x, at.y - SIZE.d / 2 - r], [b.x, at.y + SIZE.d / 2 + r]];
    sides.sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.y) - Math.hypot(q[0] - b.x, q[1] - b.y));
    const [x, y] = sides.find(([sx, sy]) => world.clear(sx, sy, 0.38, b.z)) ?? sides[0]!;
    Object.assign(b, { x, y });
  }

  rows(full: boolean): ThingRow[] {
    const row: ThingRow = [LOAD_ID, kindCode('load'), c100(this.at.x), c100(this.at.y), c100(this.z), 0, MOODS.indexOf(this.mood) << 10, 0];
    const text = row.join();
    if (!full && text === this.seen) return [];
    if (!full) this.seen = text;
    return [row];
  }
}
