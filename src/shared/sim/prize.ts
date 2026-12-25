import type { PrizeRow } from './round.ts';

/**
 * Loot too good to just pick up. It lands in a ring, with a warning, and goes
 * to whoever holds the ring on their own for long enough.
 *
 * Alone in the ring you fill it. With company nobody does. Leave, and it
 * drains slowly. Take it over and you inherit most of what the last owl did,
 * so a ring always gets nearer to being won, and the last second is the worst
 * one to be knocked out in. Flattened, stunned and freshly returned owls do
 * not count.
 */
export const RING = 1.55;
export const LANDING = 2.6;
/** Seconds alone in the ring, by what it is worth. */
export const HOLD: Readonly<Record<number, number>> = { 5: 2.4, 10: 3.2 };
/** What a change of owner knocks off the meter. */
export const TAKEOVER = 0.1;
export const DIAMOND = 5;
export const FEATHER = 10;
export const PRIZE_STATE = { landing: 0, open: 1, held: 2, contested: 3 } as const;

export class Prize {
  landing = LANDING;
  holder = -1;
  progress = 0;
  contested = false;

  constructor(
    readonly id: number,
    readonly x: number,
    readonly y: number,
    readonly v: number,
    /** Height of the floor it is on. */
    readonly z = 0,
  ) {}

  /** One tick. `inside` is everybody who counts. Returns the winner's slot, once. */
  tick(inside: readonly number[], dt: number): number | null {
    if (this.landing > 0) {
      this.landing = Math.max(0, this.landing - dt);
      return null;
    }
    const step = dt / (HOLD[this.v] ?? 3);
    this.contested = inside.length > 1;
    if (this.contested) return null;
    const [who] = inside;
    if (who === undefined) {
      this.progress = Math.max(0, this.progress - step * 0.3);
      if (this.progress === 0) this.holder = -1;
      return null;
    }
    if (who !== this.holder) {
      this.progress = Math.max(0, this.progress - TAKEOVER);
      this.holder = who;
    }
    this.progress += step;
    return this.progress >= 1 ? who : null;
  }

  row(): PrizeRow {
    const S = PRIZE_STATE;
    const state = this.landing > 0 ? S.landing : this.contested ? S.contested : this.holder >= 0 ? S.held : S.open;
    return [this.id, Math.round(this.x * 100), Math.round(this.y * 100), this.v, this.holder, Math.round(this.progress * 100), state, Math.round(this.landing * 1000), ...((this.z > 0.05 ? [Math.round(this.z * 100)] : []) as [number?])];
  }
}
