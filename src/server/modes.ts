import type { ModeId, RoomSettings } from '../shared/protocol.ts';
import type { MapId } from '../shared/sim/chaos/maps.ts';
import { CHAOS, MAYHEM_RULES } from '../shared/sim/chaos/settings.ts';
import { FreeForAll } from '../shared/sim/ffa/round.ts';
import { TRIALS } from '../shared/sim/ffa/trials.ts';
import { LastSlice } from '../shared/sim/lastSlice.ts';
import { Mayhem } from '../shared/sim/mayhem.ts';
import type { Round } from '../shared/sim/round.ts';

export interface RoundOptions {
  seconds: number;
  slots: number[];
  seed: number;
  settings: RoomSettings;
  map: MapId;
  health?: number | null;
}
/** Everything a room can play. Phase 2 adds Sabotage Speedway here. */
export const MODES: Record<ModeId, (o: RoundOptions) => Round> = {
  /** Everybody against everybody. Shares the street and the physics with Mayhem, and nothing it counts. */
  ffa: ({ seconds, slots, seed, settings, map, health }) => {
    const { tuning, stock } = TRIALS[settings.trial];
    return new FreeForAll({
      seconds, slots, seed, map, shelves: settings.shelves, limit: settings.limit, humor: settings.humor, chaos: { ...CHAOS[settings.chaos].settings, ...settings.tweaks },
      rules: { ...(health ? { health } : {}), damage: settings.hits, flap: settings.flap, supply: settings.supply, off: settings.off, ...(tuning ? { tuning } : {}), ...(stock ? { stock } : {}) },
    });
  },
  classic: (o) => new LastSlice(o),
  mayhem: ({ seconds, slots, seed, settings, map, health }) =>
    new Mayhem({ rules: { ...MAYHEM_RULES, ...(health ? { health } : {}), flap: settings.flap, supply: settings.supply, off: settings.off }, seconds, slots, seed, map, humor: settings.humor, chaos: { ...CHAOS[settings.chaos].settings, ...settings.tweaks } }),
};
