import { TICK_HZ } from '../../constants.ts';
import { GRAB_RADIUS } from '../lastSlice.ts';
import type { SnackRow } from '../round.ts';
import type { Spot } from './maps.ts';

/**
 * How you get better: a green cross on a white platform (`pads.ts`). They are always
 * in the same places, and they come back on a clock, so knowing where one is counts
 * for something. Append only: the position is what is sent. It used to be pizza,
 * which is why it is all about eating in here.
 */
export const SNACKS = [
  { id: 'slice', name: 'Health', heal: 100, back: 20, first: 0 },
  // Everything you have ever lost, on a plate. Worth crossing the street for, and everybody knows it.
  { id: 'feast', name: 'Full health', heal: 300, back: 32, first: 14 },
] as const;
export type SnackId = (typeof SNACKS)[number]['id'];
/** Out of a broken machine or a pizza truck: there until somebody eats it or this many seconds go by. */
const SPILT = 22;
/** Spilt ones start here, so nobody mistakes one for a place. */
export const SPILT_ID = 100;
const MOST = 14;
const DT = 1 / TICK_HZ;

interface Snack {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
  /** Seconds until there is something here. */
  wait: number;
  /** Seconds until a spilt one is a health hazard. */
  left: number;
}
interface Eater {
  slot: number;
  hp: number;
  body: { x: number; y: number; z: number };
}

export class Larder {
  private readonly snacks: Snack[] = [];
  private next = SPILT_ID;
  private dirty = true;
  /** How many times longer than usual everything takes to come back. */
  slow = 1;

  constructor(food: ReadonlyArray<Spot>, feast: Spot | undefined) {
    const add = ([x, y, z = 0]: Spot, kind: number) => this.snacks.push({ id: this.snacks.length, kind, x, y, z, wait: SNACKS[kind]!.first, left: Infinity });
    food.forEach((f) => add(f, 0));
    if (feast) add(feast, 1);
  }

  /** Something with food in it has stopped being able to keep it in. */
  spill(x: number, y: number, z: number): void {
    if (this.snacks.filter((s) => s.id >= SPILT_ID).length >= MOST) return;
    this.snacks.push({ id: this.next++, kind: 0, x, y, z, wait: 0, left: SPILT });
    this.dirty = true;
  }

  /** Returns what each of them ate, if they were hungry. Nobody full is allowed to waste any. */
  tick(eaters: readonly Eater[], full: number, floorAt: (x: number, y: number, z: number) => number): Array<{ slot: number; heal: number; snack: Snack }> {
    const out: Array<{ slot: number; heal: number; snack: Snack }> = [];
    for (let i = this.snacks.length - 1; i >= 0; i--) {
      const s = this.snacks[i]!;
      if (s.wait > 0) {
        s.wait = Math.max(0, s.wait - DT);
        if (s.wait > 0) continue;
        this.dirty = true;
      }
      s.left -= DT;
      const z = floorAt(s.x, s.y, s.z + 0.05);
      if (z !== s.z && s.id >= SPILT_ID) [s.z, this.dirty] = [z, true];
      const who = eaters.find((e) => e.hp < full && Math.abs(e.body.z - z) < 0.7 && Math.hypot(e.body.x - s.x, e.body.y - s.y) < GRAB_RADIUS);
      if (who) {
        const heal = Math.min(SNACKS[s.kind]!.heal, full - who.hp);
        out.push({ slot: who.slot, heal, snack: { ...s, z } });
      }
      if (!who && s.left > 0) continue;
      this.dirty = true;
      if (s.id >= SPILT_ID) this.snacks.splice(i, 1);
      else s.wait = SNACKS[s.kind]!.back * this.slow;
    }
    return out;
  }
  /** Rows, if anything has changed since last time. */
  rows(full: boolean): SnackRow[] | null {
    if (!full && !this.dirty) return null;
    if (!full) this.dirty = false;
    return this.snacks.map((s) => [s.id, s.kind, Math.round(s.x * 100), Math.round(s.y * 100), Math.round(s.z * 100), Math.round(s.wait * 1000)]);
  }
}
