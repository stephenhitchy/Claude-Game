import { THING_KINDS, thingSpec } from '../shared/sim/chaos/things.ts';
import type { ActId } from '../shared/sim/round.ts';
import type { WeaponId } from '../shared/sim/chaos/weapons.ts';

// Original chair, label and goose recordings plus the inhalation and postal launch.
export const standby = {
  'detail-chair-board': [0.46, 0.14], 'detail-chair-shove': [0.46, 0.14], 'detail-chair-roll': [0.16, 0.32], 'detail-chair-scoop': [0.6, 0.18], 'detail-chair-kick': [0.36, 0.16],
  'detail-chair-spin': [.33, .3], 'detail-chair-crash': [.5, .27], 'detail-chair-bail': [0.37, 0.16],
  'detail-goose-breath': [.34, .12], 'detail-goose-arrive': [.41, .4], 'detail-goose-honk': [.49, .24], 'detail-goose-rethink': [.26, .3], 'detail-goose-bite': [.36, .14], 'detail-goose-leave': [0.42, 0.4],
  'detail-label-post': [.44, .11], 'detail-label-stick': [.43, .1], 'detail-label-return': [0.6, 0.12], 'detail-label-expire': [0.3, 0.2],
} as const;
export type Standby = keyof typeof standby;

const CUES: Partial<Record<WeaponId, Partial<Record<ActId, Standby>>>> = {
  chair: {
    board: 'detail-chair-board', shove: 'detail-chair-shove', roll: 'detail-chair-roll', scoop: 'detail-chair-scoop', kick: 'detail-chair-kick', spin: 'detail-chair-spin', crash: 'detail-chair-crash',
    bail: 'detail-chair-bail',
  },
  goose: { breath: 'detail-goose-breath', arrive: 'detail-goose-arrive', honk: 'detail-goose-honk', mind: 'detail-goose-rethink', nip: 'detail-goose-bite', leave: 'detail-goose-leave' },
  label: { post: 'detail-label-post', sign: 'detail-label-stick', tag: 'detail-label-stick', return: 'detail-label-return', lapse: 'detail-label-expire' },
};
/** By weapon first and then by what it is doing, so that a chair never plays a cart. `null` is one of these with nothing recorded for it; `undefined` is somebody else's. */
export function standbyCue(id: WeaponId | null, s: ActId): Standby | null | undefined {
  const own = id && CUES[id];
  return own ? (own[s] ?? null) : undefined;
}

// The same pneumatic tube throws a tin can or a whole taxi. Use the registry's mass.
// Keep the longest launch inside the heavy object's shortest flight (850 ms).
export function actionPitch(action: ActId, n?: number): number {
  switch (action) {
    case 'post': {
      const kind = n === undefined ? undefined : THING_KINDS[n];
      if (!kind) return 1;
      const mass = thingSpec(kind).mass;
      return mass < 3 ? 1.39 : mass >= 20 ? .72 : 1;
    }
    case 'spin': return .8 + Math.min(1,Math.abs(n ?? 0)/1500) * .33;
    case 'roll': return .86 + Math.min(1, Math.max(0,(n ?? 0)/1600)) * .32;
    default: return 1;
  }
}
