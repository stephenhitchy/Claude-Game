import type { RoundEvent } from '../shared/sim/round.ts';
import { THING_KINDS } from '../shared/sim/chaos/things.ts';

// Gain, retrigger gap in seconds. Long map beats have fixed playback rates.
export const impacts = {
  'env-piano': [0.85, 0.38], 'env-glass': [0.47, 0.12], 'env-lid': [0.53, 0.18],
  'env-car': [0.69, 0.24], 'env-wood': [0.61, 0.12], 'env-thud': [0.7, 0.11],
  'env-splash': [0.77, 0.2], 'env-knock': [0.52, 0.15],
} as const;
export const machinery = {
  'env-creak': [0.43, 0.5], 'env-fall': [0.42, 0.35], 'env-tower': [0.94, 0.45],
  'env-warning': [0.52, 0.5], 'env-clock': [0.4, 0.5], 'env-wall': [0.58, 0.5], 'env-book': [0.6, 0.5],
} as const;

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
      if (e.m === 'vehicle') return 'env-car';
      if (e.m === 'wall' || e.m === 'crush') return 'env-thud';
      break;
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
