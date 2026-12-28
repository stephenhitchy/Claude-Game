import type { RoomView } from '../shared/protocol.ts';
import type { StreetMap } from '../shared/sim/chaos/maps.ts';
import { RESPAWN } from '../shared/sim/chaos/settings.ts';
import type { Highlight, KillEvent, RoundEvent } from '../shared/sim/round.ts';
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

/** Whatever is on, if anything: the awards, or the end of you. */
export const showing: { reel: Reel | null; out: KillCam | null } = { reel: null, out: null };
/** Goes up at every cut, so a stage can tell any two pictures apart. */
let takes = 1;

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
    this.take = takes++;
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

/** Seconds of lying there before the film starts, and of looking at nothing before you are back. */
const [DOWN, BACK] = [2.5, 1.1];
/** What is on the film, either side of it. */
const [LEAD, TAIL] = [3.3, 1.1];
/** A fall is two and a half seconds of nothing being done about it. The part worth seeing is before that. */
const FALL = 2.6;

export interface OutCard {
  e: KillEvent;
  /** On the ground, watching it again, or about to be back. */
  scene: 'down' | 'film' | 'back';
}

/**
 * You are out for ten seconds, and this is what they are for: you fall over,
 * then you watch exactly how that happened, and then you are back. It cannot be
 * skipped. The server has the clock; this only fills it.
 */
export class KillCam {
  private film: Replay | null = null;
  private card: OutCard | null = null;
  private take = 0;
  private quiet = 0;
  private counting = false;
  done = false;

  constructor(
    private readonly tape: Tape,
    private readonly map: StreetMap,
    readonly e: KillEvent,
    private readonly calm: boolean,
    private readonly on: { events(e: RoundEvent[]): void; card(c: OutCard | null): void },
    /** Seconds out altogether. Ten is enough for a film. Three is enough to be told who. */
    private readonly out = RESPAWN,
  ) {
    this.show('down');
  }
  private show(scene: OutCard['scene']): void {
    if (this.card?.scene === scene) return;
    this.card = { e: this.e, scene };
    this.on.card(this.card);
  }

  /** `left` is how long the server says there is to go, or null once you are up again. */
  step(dt: number, left: number | null): void {
    if (this.done) return;
    this.quiet += dt;
    // The news that you are out can arrive before the news of how long for.
    if (left === null) return void ((this.counting || this.quiet > 0.6) && this.stop());
    this.counting = true;
    const t = this.out - left;
    if (t < DOWN) return;
    if (left < BACK) this.show('back');
    else if (!this.film && this.card?.scene === 'down') {
      const at = this.tape.fell(this.e.p);
      const off = this.e.what === 'edge' || this.e.what === 'pit';
      const clip = { from: at - (LEAD + (off ? FALL - 0.9 : 0)) * 30, at: off ? at - Math.round(FALL * 30) : at, to: at + (off ? 14 : TAIL * 30) };
      if (at < 0 || !this.tape.has(clip)) return;
      // However long the film is, it ends when you get up.
      const spare = left - BACK - (clip.to - clip.from) / 30;
      this.film = new Replay(this.tape, this.map, clip, this.calm, Math.max(0.12, Math.min(1, 0.52 / (0.52 + Math.max(0, spare)))));
      this.film.onEvents = (e) => this.on.events(e);
      this.take = takes++;
      this.show('film');
    }
    if (this.film && !this.film.over) this.film.step(dt);
  }
  stop(): void {
    if (this.done) return;
    this.done = true;
    this.film = null;
    this.on.card(null);
  }
  /** Whether the picture is of the past, so that nothing happening now belongs in it. */
  get filming(): boolean {
    return this.film !== null;
  }
  source(live: StageSource): StageSource {
    const { film, e } = this;
    const who: [number, number] = [e.p, e.by === e.p ? -1 : e.by];
    if (!film) return { ...live, film: { who } };
    return { ...live, take: this.take, pace: film.over ? FROZEN : film.pace, film: { who }, world: () => film.view() };
  }
}
