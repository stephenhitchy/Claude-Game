import type { ActId, RoundEvent } from '../shared/sim/round.ts';

export type ActEvent = Extract<RoundEvent, { k: 'act' }>;
interface ActLook {
  /** What it says, if it says anything, in what color and how big. */
  word?: string;
  color: string;
  size?: number;
  /** Only the people it is about need to read it. */
  own?: boolean;
  sparks?: number;
  ring?: number;
  dust?: number;
  kick?: number;
}
/** What the parts of a weapon look like as they happen. Both views draw from here, so a new one is a line and not two. */
export const ACT_LOOK: Record<ActId, ActLook> = {
  open: { color: '#cbbcff', ring: 0.9 },
  shut: { color: '#cbbcff' },
  block: { word: 'NOPE', color: '#d9c8ff', size: 0.6, sparks: 9, ring: 1.1, kick: 0.22 },
  send: { word: 'NO THANK YOU', color: '#ff9ec8', size: 0.62, sparks: 12, ring: 1.3, kick: 0.2 },
  catch: { color: '#bfeaff', ring: 1.2 },
  broke: { word: 'INSIDE OUT', color: '#ff5d98', size: 0.75, sparks: 16, dust: 6, kick: 0.4 },
  board: { color: '#ffd98a', dust: 5, sparks: 4 },
  shove: { color: '#ffd98a', dust: 6 },
  scoop: { word: 'BAGGED', color: '#ffd23f', size: 0.8, sparks: 14, ring: 1.2, kick: 0.35 },
  kick: { color: '#ffd98a', dust: 6, sparks: 5 },
  crash: { word: 'CLEAN UP', color: '#ff8a5c', size: 0.8, sparks: 20, ring: 1.7, dust: 9, kick: 0.6 },
  bail: { color: '#fff1dc', dust: 4 },
  hook: { color: '#ff8a7c' },
  reel: { color: '#fff1dc', ring: 0.6 },
  arrive: { color: '#fff1dc', dust: 5 },
  roll: { color: '#ffd98a' },
  cling: { word: 'HOLD ON', color: '#ff8ab8', size: 0.6, sparks: 8, own: true, kick: 0.2 },
};
