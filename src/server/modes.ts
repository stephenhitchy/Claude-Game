import type { Round } from '../shared/sim/round.ts';
import { LastSlice } from '../shared/sim/lastSlice.ts';

export interface RoundOptions {
  seconds: number;
  slots: number[];
  seed: number;
}
/** Everything a room can play. Phase 2 adds Sabotage Speedway here. */
export const MODES = {
  lastSlice: (o: RoundOptions): Round => new LastSlice(o),
} as const;
export type ModeId = keyof typeof MODES;
