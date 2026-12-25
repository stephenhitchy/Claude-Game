import type { Layer } from './compose.ts';

/** What the game tells the band. */
export interface Cue {
  scene: 'title' | 'lobby' | 'countdown' | 'playing' | 'results';
  /** Tiles between you and the door of The Roost, where it is all coming from. */
  door: number;
  /** Something to run at: a ring being held, or a van standing still. */
  heat: boolean;
  lastCall: boolean;
  /** You, personally, just now. */
  dead: boolean;
  /** The door is open. Only ever for a winner. */
  inside: boolean;
  /** Seconds into this scene. */
  since: number;
}
/** Where every slider on the desk should be. */
export interface Desk {
  levels: Record<Layer, number>;
  /** Everything above this many hertz stays behind the wall. */
  open: number;
  /** 1 is as written. A little more is faster and higher, like everybody at closing time. */
  rate: number;
  gain: number;
}

export const WALL = 330;
const OPEN = 15_000;

/** One tune, heard from different places. No sound is started here, so it can be tested. */
export function desk(c: Cue): Desk {
  const all = { drums: 1, bass: 1, keys: 0.85, lead: 0.7, heat: 0 };
  switch (c.scene) {
    case 'title':
      return { levels: all, open: WALL, rate: 1, gain: 0.8 };
    case 'lobby':
      // Walk up to the door and you can nearly make out the tune.
      return { levels: all, open: WALL + 1500 * Math.exp(-Math.max(0, c.door - 1) / 1.9), rate: 1, gain: 0.8 };
    case 'countdown':
      // Everybody breathes in.
      return { levels: { ...all, keys: 0.3, lead: 0 }, open: 190, rate: 1, gain: 0.6 };
    case 'playing': {
      const levels = { ...all, lead: c.lastCall ? 0.8 : c.since > 17 ? 0.5 : 0, heat: c.lastCall ? 1 : c.heat ? 0.85 : 0 };
      return { levels, open: c.dead ? 360 : OPEN, rate: c.lastCall ? 2 ** (2 / 12) : 1, gain: c.dead ? 0.85 : 0.8 };
    }
    default:
      return c.inside ? { levels: { ...all, lead: 1, heat: 0.6 }, open: OPEN, rate: 1, gain: 1 } : { levels: all, open: WALL + 90, rate: 1, gain: 0.7 };
  }
}
