import type { ActId } from '../shared/sim/round.ts';
import type { WeaponId } from '../shared/sim/chaos/weapons.ts';

/**
 * ChatGPT's recordings for the Office Chair, the Goose and the Return Label, made before any of them existed and kept in `audio/standby`. Which one goes
 * with what is theirs (AUDIO_EVENTS.md, Audio 6), and so are the files, byte for byte. Gain and retrigger gap follow `toolMix`.
 */
export const standby = {
  'detail-chair-board': [0.46, 0.14], 'detail-chair-shove': [0.46, 0.14], 'detail-chair-roll': [0.16, 0.32], 'detail-chair-scoop': [0.6, 0.18], 'detail-chair-kick': [0.36, 0.16],
  'detail-chair-spin': [0.4, 0.3], 'detail-chair-crash': [0.55, 0.27], 'detail-chair-bail': [0.37, 0.16],
  'detail-goose-arrive': [0.5, 0.4], 'detail-goose-honk': [0.56, 0.24], 'detail-goose-rethink': [0.34, 0.3], 'detail-goose-bite': [0.46, 0.14], 'detail-goose-leave': [0.42, 0.4],
  'detail-label-stick': [0.46, 0.1], 'detail-label-return': [0.6, 0.12], 'detail-label-expire': [0.3, 0.2],
} as const;
export type Standby = keyof typeof standby;

const CUES: Partial<Record<WeaponId, Partial<Record<ActId, Standby>>>> = {
  chair: {
    board: 'detail-chair-board', shove: 'detail-chair-shove', roll: 'detail-chair-roll', scoop: 'detail-chair-scoop', kick: 'detail-chair-kick', spin: 'detail-chair-spin', crash: 'detail-chair-crash',
    bail: 'detail-chair-bail',
  },
  goose: { arrive: 'detail-goose-arrive', honk: 'detail-goose-honk', mind: 'detail-goose-rethink', nip: 'detail-goose-bite', leave: 'detail-goose-leave' },
  label: { sign: 'detail-label-stick', tag: 'detail-label-stick', return: 'detail-label-return', lapse: 'detail-label-expire' },
};
/** By weapon first and then by what it is doing, so that a chair never plays a cart. `null` is one of these with nothing recorded for it; `undefined` is somebody else's. */
export function standbyCue(id: WeaponId | null, s: ActId): Standby | null | undefined {
  const own = id && CUES[id];
  return own ? (own[s] ?? null) : undefined;
}
