import { weaponFromCode } from '../shared/sim/chaos/weapons.ts';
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
const ACT_LOOK: Record<ActId, ActLook> = {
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
  spin: { color: '#8ff0e4', dust: 4 },
  sign: { word: 'SIGNED FOR', color: '#ffcf8a', size: 0.6, ring: 1, own: true },
  tag: { word: 'STAMPED', color: '#ff6b7d', size: 0.62, sparks: 6, ring: 0.9 },
  return: { word: 'RETURN TO SENDER', color: '#ff4d66', size: 0.85, sparks: 16, ring: 1.6, kick: 0.35 },
  post: { word: 'DELIVERY', color: '#ffcf8a', size: 0.8, dust: 12, sparks: 8, ring: 1.6, kick: 0.3 },
  lapse: { color: '#ffcf8a', dust: 3 },
  mind: { color: '#fff3d6' },
  honk: { word: 'HONK', color: '#ffffff', size: 0.9, ring: 2.3 },
  breath: { color: '#ffffff' },
  nip: { color: '#ffffff', sparks: 5 },
  leave: { word: 'honk.', color: '#ffffff', size: 0.5, dust: 5 },
  cling: { word: 'HOLD ON', color: '#ff8ab8', size: 0.6, sparks: 8, own: true, kick: 0.2 },
  // The Hall of Fame. Most of what these look like is drawn by fame.ts, in 3D, and by the flat stage for itself.
  shot: { color: '#ffe08a' },
  scope: { color: '#8fe8ff' },
  charge: { color: '#ff5a68' },
  beam: { word: 'POINT TAKEN', color: '#ff5a68', size: 0.85 },
  draw: { color: '#ffc83a' },
  loose: { color: '#ffc83a' },
  stuck: { word: 'STUCK', color: '#ffb14a', size: 0.8, sparks: 6, ring: 0.8, kick: 0.2 },
  punch: { color: '#ff5d6c' },
  slam: { word: 'ORDER', color: '#ffc857', size: 1 },
  suck: { color: '#8fe8ff' },
  grip: { color: '#8fe8ff', ring: 0.8, sparks: 5 },
  fling: { color: '#8fe8ff', ring: 1, dust: 4, kick: 0.25 },
  gulp: { word: 'AHH', color: '#d8b8ff', size: 0.5, ring: 0.9, own: true },
  pop: { word: 'POP', color: '#d8b8ff', size: 0.75, ring: 1.3 },
  vanish: { color: '#ffd3e8', ring: 0.8 },
  seen: { word: 'THERE YOU ARE', color: '#ffd3e8', size: 0.55, dust: 5, own: true },
  swarm: { word: 'BEES', color: '#ffc832', size: 0.95, sparks: 8 },
  sting: { color: '#ffc832', sparks: 3 },
  air: { word: 'GOING LIVE', color: '#ff5a4a', size: 0.7 },
  toll: { color: '#ffc857' },
  last: { word: 'GOOD NIGHT', color: '#ffc857', size: 1.3 },
};
/** The same thing is not called the same thing in every department. */
const CALLED: Partial<Record<string, Partial<Record<ActId, string>>>> = { vacuum: { punch: 'NO' }, chair: { scoop: 'HAVE A SEAT', crash: 'MEETING OVER' } };
export function actLook(e: ActEvent): ActLook {
  const word = CALLED[weaponFromCode(e.w) ?? '']?.[e.s];
  return word ? { ...ACT_LOOK[e.s], word } : ACT_LOOK[e.s];
}
