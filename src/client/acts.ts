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
  // The Hall of Fame. Few words, and none of them funny. Most of what these look like is drawn by fame.ts, in 3D, and by the flat stage for itself.
  shot: { color: '#ffe08a' },
  scope: { color: '#8fe8ff' },
  charge: { color: '#ffb84a' },
  beam: { color: '#ffb84a' },
  draw: { color: '#bfe4ff' },
  loose: { color: '#bfe4ff' },
  stuck: { word: 'STUCK', color: '#ff9a4a', size: 0.8, sparks: 8, ring: 0.8, kick: 0.2 },
  punch: { color: '#ffb14a' },
  slam: { color: '#a98bff' },
  suck: { color: '#7fe0ff' },
  grip: { color: '#7fe0ff', ring: 0.8, sparks: 5 },
  fling: { color: '#7fe0ff', ring: 1.1, dust: 4, kick: 0.3 },
  gulp: { word: 'SHIELD UP', color: '#8fe8ff', size: 0.5, ring: 0.9, own: true },
  pop: { word: 'SHIELD BROKEN', color: '#8fe8ff', size: 0.62, ring: 1.3 },
  vanish: { color: '#c9b8ff', ring: 0.8 },
  seen: { word: 'VISIBLE', color: '#c9b8ff', size: 0.5, own: true },
  swarm: { word: 'SWARM', color: '#ffb52e', size: 0.8, sparks: 8 },
  sting: { color: '#ffb52e', sparks: 3 },
  air: { word: 'GUNSHIP INBOUND', color: '#ff7a5c', size: 0.7 },
  toll: { color: '#ff5a4a' },
  last: { color: '#ffd9a0' },
};
/** The same thing is not called the same thing in every department. */
const CALLED: Partial<Record<string, Partial<Record<ActId, string>>>> = { chair: { scoop: 'HAVE A SEAT', crash: 'MEETING OVER' } };
export function actLook(e: ActEvent): ActLook {
  const word = CALLED[weaponFromCode(e.w) ?? '']?.[e.s];
  return word ? { ...ACT_LOOK[e.s], word } : ACT_LOOK[e.s];
}
