/**
 * Moments that only the picture knows about: somebody's body meeting a wall, a grenade holding its breath. The server never
 * says these, so there is nothing in the event stream to hang a sound on. This is where to hang it.
 *
 *   cues.on((cue, x, y, z, k) => ...)
 *
 * Nothing listens yet. AUDIO_EVENTS.md says what each one is and what it wants. They are on one screen only, they are never
 * needed to understand what happened, and a listener must not mind if there are none for a minute and then nine at once.
 */
export type Cue =
  | 'body-floor'
  | 'body-wall'
  | 'body-planted'
  | 'body-ash'
  | 'comet-gasp'
  | 'nightjar-land'
  | 'nightjar-heavy'
  | 'hornets-notice'
  | 'well-open'
  | 'well-shut';
/** Where, in tiles, and how much of it: 0 to 1. */
export type Heard = (cue: Cue, x: number, y: number, z: number, k: number) => void;

const all = new Set<Heard>();
export const cues = {
  /** Gives back a way to stop. */
  on(fn: Heard): () => void {
    all.add(fn);
    return () => void all.delete(fn);
  },
  say(cue: Cue, x: number, y: number, z: number, k = 1): void {
    for (const fn of all) fn(cue, x, y, z, k);
  },
};
