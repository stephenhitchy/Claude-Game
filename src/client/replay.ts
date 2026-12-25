import { TICK_DT } from '../shared/constants.ts';
import type { Snapshot } from '../shared/protocol.ts';
import type { StreetMap } from '../shared/sim/chaos/maps.ts';
import type { Highlight, RoundEvent } from '../shared/sim/round.ts';
import { GameClient, type WorldView } from './net/game.ts';

const TICK_MS = TICK_DT * 1000;
/** Four minutes at thirty a second, which is twice what a server sends, and room for a countdown. */
const LONGEST = 7500;

/**
 * Everything the server has said about this round, kept until the next one.
 * Playing it back costs no bandwidth, and nobody can be shown anything that
 * did not happen on their own screen.
 */
export class Tape {
  shots: Snapshot[] = [];
  private round = -1;

  add(s: Snapshot): void {
    if (s.r < this.round) return;
    if (s.r > this.round) this.clear();
    this.round = s.r;
    const last = this.shots.at(-1);
    if (last && s.k < last.k) return;
    // Sitting in a countdown says the same thing over and over.
    if (last && s.k === last.k && !s.full) return;
    this.shots.push(s);
    if (this.shots.length > LONGEST) this.shots.shift();
  }
  clear(): void {
    this.shots = [];
    this.round = -1;
  }
  /** Is there film of this, from somebody who was here to see it? */
  has(h: { from: number; at: number }): boolean {
    const [first, last] = [this.shots[0], this.shots.at(-1)];
    return !!first && !!last && first.k <= h.at - 8 && last.k >= h.at;
  }
  /** The tick somebody was last knocked out, or -1 if it is not on here. */
  fell(slot: number): number {
    return this.shots.findLast((s) => s.e?.some((e) => e.k === 'kill' && e.p === slot))?.k ?? -1;
  }
  /** Server time at a tick. Stalls stretch it, so it is read off the tape and not worked out. */
  when(tick: number): number {
    const i = this.shots.findIndex((s) => s.k >= tick);
    const b = this.shots[i < 0 ? this.shots.length - 1 : i]!;
    const a = this.shots[Math.max(0, i - 1)]!;
    if (i <= 0 || b.k === a.k) return b.n + (tick - b.k) * TICK_MS;
    return a.n + ((b.n - a.n) * (tick - a.k)) / (b.k - a.k);
  }
}

/** Seconds of real time spent looking at the moment itself, before and after it, and how slowly. */
const SLOW = { before: 0.1, after: 0.42, pace: 0.28, ease: 0.12 } as const;
/** How fast the film runs, so many seconds from the moment it is about. */
export function paceAt(t: number, slowest: number = SLOW.pace): number {
  const out = Math.max(0, -SLOW.before - t, t - SLOW.after) / SLOW.ease;
  return slowest + (1 - slowest) * Math.min(1, out);
}

/** One clip, from the tape, in a world of its own. */
export class Replay {
  private readonly g = new GameClient(true);
  private readonly shots: readonly Snapshot[];
  private i = 0;
  private now: number;
  private readonly at: number;
  private readonly end: number;
  /** Of film, not of waiting. */
  pace = 1;
  onEvents: (e: RoundEvent[]) => void = () => {};

  constructor(tape: Tape, map: StreetMap, h: Pick<Highlight, 'from' | 'at' | 'to'>, private readonly calm = false, private readonly slowest?: number) {
    this.shots = tape.shots;
    this.g.map = map;
    const start = Math.max(h.from, this.shots[0]!.k);
    this.now = tape.when(start);
    this.at = tape.when(h.at);
    this.end = tape.when(h.to);
    // Everything that had been knocked over by then, without the noise of knocking it over.
    this.feed();
    this.g.update(0, this.now);
    this.g.onEvents = (e) => this.onEvents(e);
  }
  /** Seconds from the moment, negative before it. */
  get from(): number {
    return (this.now - this.at) / 1000;
  }
  get over(): boolean {
    return this.now >= this.end;
  }
  /** Whether the moment has come. */
  get hit(): boolean {
    return this.now >= this.at;
  }
  private feed(): void {
    // One ahead, so there is always something to move towards.
    while (this.i < this.shots.length && (this.shots[Math.max(0, this.i - 1)]!.n <= this.now || this.i === 0)) this.g.onSnapshot(this.shots[this.i++]!, this.now);
  }
  step(dt: number): void {
    this.pace = this.calm ? 1 : paceAt(this.from, this.slowest);
    this.now = Math.min(this.end, this.now + dt * 1000 * this.pace);
    this.feed();
    this.g.update(dt * 1000, this.now);
  }
  view(): WorldView {
    return this.g.view(this.now);
  }
}
