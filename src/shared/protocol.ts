import { z } from 'zod';
import { COLOR_IDS, HAT_IDS, type Look } from './looks.ts';
import { ROUND_SECONDS, type RoundSeconds } from './constants.ts';
import type { RoundSnapshot, SlotAward, SlotScore } from './sim/round.ts';

/* ---------- client to server: every message is validated on arrival ---------- */

const look = z.strictObject({ color: z.enum(COLOR_IDS), hat: z.enum(HAT_IDS) });
const name = z.string().max(80);
const code = z.string().max(16);
const token = z.string().min(16).max(64);
const id = z.string().min(1).max(32);
const v = z.number().int();
const unit = z.number().min(-1).max(1);

export const ClientMessage = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('create'), v, name, look }),
  /** `token` lets a returning player reclaim their owl instead of joining twice. */
  z.strictObject({ t: z.literal('join'), v, code, name, look, token: token.optional() }),
  z.strictObject({ t: z.literal('resume'), v, code, token }),
  z.strictObject({ t: z.literal('watch'), v, code }),
  z.strictObject({ t: z.literal('peek'), v, code }),
  z.strictObject({ t: z.literal('profile'), name, look }),
  z.strictObject({ t: z.literal('ready'), ready: z.boolean() }),
  z.strictObject({ t: z.literal('settings'), roundSeconds: z.literal([...ROUND_SECONDS]) }),
  z.strictObject({ t: z.literal('start') }),
  z.strictObject({ t: z.literal('lobby') }),
  z.strictObject({ t: z.literal('host'), id }),
  z.strictObject({ t: z.literal('kick'), id }),
  z.strictObject({ t: z.literal('leave') }),
  /** Held direction and dash only. There is deliberately no way to send a position or a score. */
  z.strictObject({ t: z.literal('input'), s: z.number().int().min(0).max(2 ** 31), x: unit, y: unit, d: z.literal([0, 1]) }),
  z.strictObject({ t: z.literal('ping'), c: z.number() }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

/* ---------- server to client ---------- */

export type Phase = 'lobby' | 'countdown' | 'playing' | 'results';

export interface PlayerView {
  id: string;
  slot: number;
  name: string;
  look: Look;
  ready: boolean;
  online: boolean;
  wins: number;
}
export interface ResultRow extends SlotScore {
  id: string;
  name: string;
  look: Look;
  place: number;
}
export interface AwardRow extends SlotAward {
  id: string;
  name: string;
}
export interface RoundResults {
  rows: ResultRow[];
  awards: AwardRow[];
  winners: string[];
}
export interface RoomView {
  code: string;
  phase: Phase;
  hostId: string | null;
  players: PlayerView[];
  watchers: number;
  round: number;
  settings: { roundSeconds: RoundSeconds };
  /** Server clock, ms. Clients convert using their measured offset. */
  startsAt: number | null;
  endsAt: number | null;
  results: RoundResults | null;
}

export type ErrorCode =
  | 'no_room'
  | 'room_full'
  | 'gone'
  | 'kicked'
  | 'version'
  | 'busy'
  | 'slow_down'
  | 'bad_message'
  | 'not_ready';

export type Snapshot = RoundSnapshot & {
  t: 'snap';
  /** Round number, so a late packet from the last round is ignored. */
  r: number;
  k: number;
  /** Server clock when taken, ms. */
  n: number;
  /** [slot, last input sequence applied] */
  a?: Array<[number, number]>;
  full?: 1;
};

export type ServerMessage =
  | { t: 'welcome'; you: string | null; token: string | null; room: RoomView; now: number }
  | { t: 'room'; room: RoomView }
  | { t: 'peek'; code: string; players: number; full: boolean; host: string | null }
  | { t: 'error'; code: ErrorCode; msg: string }
  | { t: 'pong'; c: number; now: number }
  | { t: 'bye'; why: 'kicked' | 'replaced' | 'left' | 'restart' }
  | Snapshot;
