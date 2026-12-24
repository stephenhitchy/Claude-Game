import type { Input } from './movement.ts';

/**
 * The contract between a room and whatever is being played in it. Rooms know
 * nothing about pizza. Later modes and minigames implement this and register
 * in `src/server/modes.ts`.
 *
 * Players are identified by slot (0-7) so snapshots stay small.
 */
export interface Round {
  /** Drop a player in, including mid-round. Safe to call twice. */
  addPlayer(slot: number): void;
  removePlayer(slot: number): void;
  /** Disconnected players stay in the round but cannot act or be hit. */
  setAway(slot: number, away: boolean): void;
  /** Advance one fixed tick using at most one input per player. */
  tick(inputs: ReadonlyMap<number, Input>): void;
  readonly over: boolean;
  readonly tickCount: number;
  /** State since the last call. `full` includes everything a late joiner needs. */
  snapshot(full: boolean): RoundSnapshot;
  scores(): SlotScore[];
  awards(): SlotAward[];
}

/** [slot, x, y, vx, vy, angle, dashMs, coolMs, stunMs, score, flags]; distances and angle are x100. */
export type PlayerRow = [number, number, number, number, number, number, number, number, number, number, number];
export const FLAG_SAFE = 1;
export const FLAG_AWAY = 2;
/** [id, x, y, value]; positions are x100. */
export type LootRow = [number, number, number, number];
/** [phase, lane, direction, x]; phase 1 = horn, 2 = driving. x is x100. */
export type TaxiRow = [number, number, number, number];

export type RoundEvent =
  | { k: 'grab'; p: number; id: number; v: number }
  | { k: 'bump'; by: number; p: number; lost: number }
  | { k: 'taxi'; p: number; lost: number }
  | { k: 'horn'; lane: number; dir: number }
  | { k: 'pie' }
  | { k: 'lastcall' };

export interface RoundSnapshot {
  p: PlayerRow[];
  /** Present only when the loot changed, or in a full snapshot. */
  l?: LootRow[];
  c?: TaxiRow;
  e?: RoundEvent[];
}

export interface SlotScore {
  slot: number;
  score: number;
  bumps: number;
  bumped: number;
  taxis: number;
}
export interface SlotAward {
  slot: number;
  title: string;
  line: string;
}
