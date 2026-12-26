import type { RoundEvent } from '../shared/sim/round.ts';
import type { OwlView } from './net/game.ts';

/** Water, once, from here to there. `n` is how hard, 0 to 1. */
export interface Jet {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  n: number;
}
export interface Note {
  x: number;
  y: number;
  z: number;
  a: number;
  t: number;
}

/**
 * Things the server mentions once and a screen has to remember for a second
 * or two. Both views draw from the same list.
 */
export class Signals {
  jets: Jet[] = [];
  /** Who has a hand on a handle, and for how many seconds. */
  readonly pumps = new Map<number, number>();
  notes: Note[] = [];

  hear(e: RoundEvent, owls: readonly OwlView[]): void {
    if (e.k === 'pump') {
      if (e.s) this.pumps.set(e.p, 0);
      else this.pumps.delete(e.p);
    } else if (e.k === 'jet') {
      this.pumps.delete(e.p);
      this.jets.push({ x: e.x / 100, y: e.y / 100, z: e.z / 100, tx: e.tx / 100, ty: e.ty / 100, tz: e.tz / 100, n: e.n / 100 });
      if (this.jets.length > 6) this.jets.shift();
    } else if (e.k === 'kill') this.pumps.delete(e.p);
    else if (e.k === 'blare') {
      const o = owls.find((q) => q.slot === e.p);
      if (o) this.notes.push({ x: o.x, y: o.y, z: o.z, a: e.a / 100, t: 0 });
      if (this.notes.length > 6) this.notes.shift();
    }
  }
  update(dt: number): void {
    for (const [slot, t] of this.pumps) this.pumps.set(slot, t + dt);
    for (const n of this.notes) n.t += dt;
    this.notes = this.notes.filter((n) => n.t < 0.55);
  }
  clear(): void {
    this.jets = [];
    this.pumps.clear();
    this.notes = [];
  }
}
