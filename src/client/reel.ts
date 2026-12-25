import type { RoomView } from '../shared/protocol.ts';
import type { StreetMap } from '../shared/sim/chaos/maps.ts';
import type { Highlight, RoundEvent } from '../shared/sim/round.ts';
import type { WorldView } from './net/game.ts';
import { Replay, type Tape } from './replay.ts';
import type { StageSource } from './stageTypes.ts';

/** Seconds: a title over a frozen picture, the bonus over the last one, and a card with no film behind it. */
const [TITLE, BONUS, CARD] = [0.75, 0.7, 2.6];
/** Time never quite stops, because a picture that is perfectly still looks broken. */
const FROZEN = 0.04;

/** What the screen has to say about it. A new object only when something changes. */
export interface ReelCard {
  i: number;
  n: number;
  h: Highlight;
  /** Round seconds at the moment itself, for the clock in the corner. */
  clock: number;
  film: boolean;
  rolling: boolean;
  /** The moment has come, and the points with it. */
  paid: boolean;
}

/** The one that is on, if any. */
export const showing: { reel: Reel | null } = { reel: null };

/**
 * The three awards, one after another, between the last whistle and the
 * winner being let in. Each screen plays its own, from its own tape, so
 * anybody can skip it without taking it away from anybody else.
 */
export class Reel {
  private i = -1;
  private t = 0;
  private film: Replay | null = null;
  private stage: RoomView;
  private card: ReelCard | null = null;
  /** Shared by every reel, so a stage can tell any two clips apart. */
  static takes = 1;
  take = 0;
  done = false;

  constructor(
    private readonly tape: Tape,
    private readonly map: StreetMap,
    private readonly room: RoomView,
    private readonly list: readonly Highlight[],
    private readonly calm: boolean,
    private readonly on: { events(e: RoundEvent[]): void; card(c: ReelCard | null): void },
  ) {
    this.stage = { ...room, phase: 'playing', results: null };
    this.next();
  }

  private get h(): Highlight {
    return this.list[Math.min(this.i, this.list.length - 1)]!;
  }
  /** On to the next one, or to the results. */
  next(): void {
    this.i++;
    this.t = 0;
    if (this.i >= this.list.length) return this.stop();
    this.take = Reel.takes++;
    this.film = this.tape.has(this.h) ? new Replay(this.tape, this.map, this.h, this.calm) : null;
    if (this.film) this.film.onEvents = (e) => this.on.events(e);
    this.show({ rolling: false, paid: !this.film });
  }
  stop(): void {
    if (this.done) return;
    this.done = true;
    this.film = null;
    this.on.card(null);
  }
  private show(s: { rolling: boolean; paid: boolean }): void {
    if (this.card && this.card.i === this.i && this.card.rolling === s.rolling && this.card.paid === s.paid) return;
    this.card = { i: this.i, n: this.list.length, h: this.h, clock: this.h.at / 30, film: !!this.film, ...s };
    this.on.card(this.card);
  }

  /** Real seconds in, whatever speed the film is running at. */
  step(dt: number): void {
    if (this.done) return;
    this.t += dt;
    const { film } = this;
    if (!film) {
      if (this.t > CARD) this.next();
      return;
    }
    const rolling = this.t >= TITLE;
    if (rolling && !film.over) film.step(dt);
    this.show({ rolling, paid: film.hit });
    // Time spent watching does not count towards the wait at the end.
    if (!film.over) this.t = Math.min(this.t, TITLE);
    else if (this.t > TITLE + BONUS) this.next();
  }

  get pace(): number {
    return this.film && this.t >= TITLE && !this.film.over ? this.film.pace : FROZEN;
  }
  /** Everything a stage needs to be somewhere else for a while. `live` is what it would otherwise be drawing. */
  source(live: StageSource): StageSource {
    const { h } = this;
    const who = this.room.players.find((p) => p.slot === h.slot);
    return { ...live, scene: 'arena', room: this.stage, you: who?.id ?? null, take: this.take, pace: this.pace, film: { who: h.id === 'deaths' ? [h.slot, h.other] : [h.other, h.slot] }, dressing: null, world: () => this.film?.view() ?? live.world() };
  }
  view(): WorldView | null {
    return this.film?.view() ?? null;
  }
}
