import type { RoundEvent } from '../shared/sim/round.ts';
import { THING_KINDS, thingSpec } from '../shared/sim/chaos/things.ts';

// Gain, retrigger gap in seconds. Long map beats have fixed playback rates.
export const impacts = {
  'hit-can': [.57,.075], 'hit-metal': [.48,.1], 'hit-wood': [.61,.09], 'hit-rubber': [.56,.1],
  'hit-soft': [.59,.08], 'hit-heavy': [.63,.1], 'hit-splat': [.62,.09], 'hit-bonk': [.56,.08],
  'env-piano': [0.85, 0.38], 'env-glass': [0.47, 0.12], 'env-lid': [0.53, 0.18],
  'env-car': [0.69, 0.24], 'env-wood': [0.61, 0.12], 'env-thud': [0.7, 0.11],
  'env-splash': [0.77, 0.2], 'env-knock': [0.52, 0.15],
} as const;
export const machinery = {
  'env-creak': [0.43, 0.5], 'env-fall': [0.42, 0.35], 'env-tower': [0.94, 0.45],
  'env-warning': [0.52, 0.5], 'env-clock': [0.4, 0.5], 'env-wall': [0.58, 0.5], 'env-book': [0.6, 0.5],
} as const;

type Hit = Extract<RoundEvent, { k: 'hit' }>;

// The weapon bank owns pan and bat hits. Vehicles and pianos share their existing
// cooldown with the break/kill cue, even when contact wrecks the prop.
export function objectCue(e: Hit): keyof typeof impacts | undefined {
  if (e.m !== 'object' && e.m !== 'crush' && e.m !== 'vehicle') return;
  const kind = e.t === undefined ? undefined : THING_KINDS[e.t];
  if (!kind) return e.m === 'vehicle' ? 'env-car' : e.m === 'crush' ? 'env-thud' : 'hit-bonk';
  switch (kind) {
    case 'piano': return 'env-piano';
    case 'taxi': case 'car': case 'truck': case 'van': return 'env-car';
    case 'can': case 'soda': case 'toaster': case 'pot': case 'lid': return 'hit-can';
    case 'tire': case 'ball': case 'plunger': case 'cone': case 'duck': return 'hit-rubber';
    case 'plank': case 'table': case 'bench': case 'crate': case 'tree': case 'barrel':
    case 'newsstand': case 'post': case 'bat': return 'hit-wood';
    case 'egg': case 'peel': return 'hit-splat';
    case 'parcel': case 'boot': case 'pigeon': case 'raccoon': case 'honker': return 'hit-soft';
    case 'trolley': case 'basket': case 'swivel': case 'chair': case 'armor': case 'bell':
    case 'mic': case 'pan': case 'chandelier': return 'hit-metal';
    default: {
      const prop = thingSpec(kind);
      return prop.metal ? 'hit-metal' : prop.mass >= 3 ? 'hit-heavy' : 'hit-bonk';
    }
  }
}

export function hitMix(e: Hit, local: boolean) {
  const force = Math.min(1, Math.max(0, e.d / 45, e.f / 2300));
  return { level: (local ? 1 : .48) * (.73 + .27 * force), pitch: 1.09 - .19 * force };
}

export function environmentCue(e: RoundEvent, map?: string): keyof typeof impacts | keyof typeof machinery | undefined {
  switch (e.k) {
    case 'gig':
      switch (e.id + e.s) {
        case 'stack3': return 'env-knock';
        case 'stack0': return 'env-creak';
        case 'stack1': return 'env-fall';
        case 'landslide0': return 'env-tower';
        case 'house0': return 'env-warning';
        case 'midnight0': return 'env-clock';
        case 'moving1': return map === 'manor' ? 'env-wall' : undefined;
        case 'moving2': return map === 'manor' ? 'env-book' : undefined;
        case 'glass1': return 'env-glass';
      }
      break;
    case 'kill':
      if (e.what === 'edge' || e.what === 'pit') return map === 'canal' || map === 'airport' ? 'env-splash' : 'env-thud';
      if (e.what === 'piano') return 'env-piano';
      break;
    case 'taxi': return 'env-car';
    case 'hit':
      return e.m === 'wall' ? 'env-thud' : objectCue(e);
    case 'clank':
      if (e.f < 450) break;
      if (THING_KINDS[e.t] === 'lid') return 'env-lid';
      if (THING_KINDS[e.t] === 'piano') return 'env-piano';
      break;
    case 'break':
      switch (THING_KINDS[e.t]) {
        case 'piano': return 'env-piano';
        case 'window': case 'vending': case 'lamp': case 'sign': case 'chandelier': return 'env-glass';
        case 'car': case 'truck': case 'taxi': return 'env-car';
        case 'crate': case 'plank': case 'table': case 'bench': case 'tree': case 'newsstand': return 'env-wood';
      }
  }
}
