import type { OutCard, ReelCard } from './reel.ts';
import { useSyncExternalStore } from 'react';
import type { Look } from '../shared/looks.ts';
import { BIRD_IDS, COLOR_IDS, HAT_IDS } from '../shared/looks.ts';
import type { RoomView } from '../shared/protocol.ts';
import type { EffectsLevel } from './render3d/clarity.ts';
import { type Bindings, KEYMAP, rekey } from './keymap.ts';
import { LENS, resettle, ZOOMS } from './render3d/view.ts';

/** A minimal observable store. Same idea as Zustand, without the dependency. */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set(patch: Partial<T>) {
      state = { ...state, ...patch };
      for (const s of subs) s();
    },
    subscribe(cb: () => void) {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
  };
}

export interface Profile {
  name: string;
  look: Look;
}
export interface Settings {
  volume: number;
  muted: boolean;
  /** Separate levels under the master volume. */
  effects: number;
  crowd: number;
  music: number;
  /** Camera shake, 0 off to 1 full. */
  shake: number;
  /** Fewer and fainter flashes. */
  gentle: boolean;
  quality: 'low' | 'medium' | 'high';
  /** 3D is the game. 2D stays until the new view has earned its keep. */
  renderer: '3d' | '2d';
  /** Tiles from the top of the screen to the bottom, in 3D. */
  zoom: number;
  /** Behind you, or overhead, the way it was until 26 December. */
  camera: 'behind' | 'above';
  /** How far a turn of the wrist turns your head, and whether up is down. */
  look: number;
  lookFlip: boolean;
  /** How much smoke, dust and shouting there is between you and the game. */
  show: EffectsLevel;
  /** Which set of camera distances `zoom` was picked from. */
  lens: typeof LENS;
  shadows: 'off' | 'low' | 'high';
  /** Neon that glows past its edges. */
  bloom: boolean;
  /** Only what differs from the defaults in keymap.ts, and which defaults those were. */
  keys: Bindings;
  keymap: typeof KEYMAP;
  /** null follows the phone's own setting. */
  calm: boolean | null;
  leftHanded: boolean;
  /** Frames a second, in the corner. */
  speed: boolean;
  /** Watch the three awards before the results. */
  highlights: boolean;
}
export type Link = 'idle' | 'connecting' | 'online' | 'lost' | 'replaced';

export interface AppState {
  /** The awards being shown right now, between the round and its results. */
  reel: ReelCard | null;
  /** You have been knocked out, and this is as far as you have got. */
  out: OutCard | null;
  link: Link;
  room: RoomView | null;
  you: string | null;
  tv: boolean;
  /** Room code from the address bar, before joining. */
  invite: string | null;
  invitePeek: { players: number; full: boolean; host: string | null } | null;
  /** Shown on the title screen: why you are back here, or what went wrong. */
  notice: string | null;
  /** Waiting for the server to answer a create or join. */
  busy: boolean;
  /** The flat renderer is in use, by choice or because 3D could not start. */
  flat: boolean;
  /** Choosing an outfit: how far your owl has been turned round, in radians. null when not. */
  dressing: number | null;
  /** Whether 3D character portraits can be drawn yet, or at all. */
  portraits: 'wait' | 'ready' | 'none';
  /** A controller was the last thing touched. */
  pad: boolean;
  /** The picture is from behind you and the mouse is still a mouse. One click fixes that. */
  loose: boolean;
  toast: { id: number; text: string } | null;
  profile: Profile;
  settings: Settings;
}

/** Storage can be blocked (private tabs, strict settings), so never rely on it. */
export const storage = {
  read<T>(key: string): T | null {
    try {
      const s = localStorage.getItem(key);
      return s ? (JSON.parse(s) as T) : null;
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown): void {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* the game works without it */
    }
  },
};

const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;
const savedProfile = storage.read<Profile>('ah:profile');
const savedSettings = rekey(resettle(storage.read<Partial<Settings>>('ah:settings')));

function cleanProfile(p: Profile | null): Profile {
  const color = COLOR_IDS.find((c) => c === p?.look?.color) ?? pick(COLOR_IDS);
  const hat = HAT_IDS.find((h) => h === p?.look?.hat) ?? pick(HAT_IDS);
  const bird = BIRD_IDS.find((b) => b === p?.look?.bird) ?? pick(BIRD_IDS);
  return { name: typeof p?.name === 'string' ? p.name : '', look: { color, hat, bird } };
}

export const app = createStore<AppState>({
  link: 'idle',
  room: null,
  you: null,
  tv: false,
  invite: null,
  invitePeek: null,
  notice: null,
  busy: false,
  flat: false,
  dressing: null,
  reel: null,
  out: null,
  portraits: 'wait',
  pad: false,
  loose: false,
  toast: null,
  profile: cleanProfile(savedProfile),
  settings: { volume: 0.7, muted: false, effects: 1, crowd: 0.8, music: 0.6, shake: 0.8, gentle: false, quality: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high', renderer: '3d', zoom: ZOOMS.medium, camera: 'behind', look: 1, lookFlip: false, lens: LENS, show: 'clear', shadows: 'high', bloom: true, keys: {}, keymap: KEYMAP, calm: null, leftHanded: false, speed: false, highlights: true, ...savedSettings },
});

export function useApp<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(app.subscribe, () => select(app.get()));
}

export function setProfile(profile: Profile): void {
  app.set({ profile });
  storage.write('ah:profile', profile);
}
export function setSettings(patch: Partial<Settings>): void {
  const settings = { ...app.get().settings, ...patch };
  app.set({ settings });
  storage.write('ah:settings', settings);
}

let toastId = 0;
export function toast(text: string): void {
  const id = ++toastId;
  app.set({ toast: { id, text } });
  setTimeout(() => {
    if (app.get().toast?.id === id) app.set({ toast: null });
  }, 2600);
}

const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
/** True when motion should be toned down, by our setting or the phone's. */
export function isCalm(): boolean {
  return app.get().settings.calm ?? calmQuery.matches;
}
calmQuery.addEventListener?.('change', () => app.set({}));
