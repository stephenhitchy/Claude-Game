/**
 * Everything a player can bind, and nothing that needs a browser to think
 * about. Codes are KeyboardEvent.code values, plus Mouse0 (left), Mouse1
 * (middle) and Mouse2 (right).
 */
export const ACTIONS = {
  up: { name: 'Move up', keys: ['KeyW', 'ArrowUp'] },
  down: { name: 'Move down', keys: ['KeyS', 'ArrowDown'] },
  left: { name: 'Move left', keys: ['KeyA', 'ArrowLeft'] },
  right: { name: 'Move right', keys: ['KeyD', 'ArrowRight'] },
  jump: { name: 'Jump, and hold to glide', keys: ['Space'] },
  dash: { name: 'Dash. In the air: dodge (free-for-all) or dive', keys: ['ShiftLeft', 'ShiftRight'] },
  attack: { name: 'Attack', keys: ['Mouse0'] },
  alt: { name: 'Throw', keys: ['Mouse2'] },
  interact: { name: 'Take, swap, grab or put down', keys: ['KeyE'] },
  reload: { name: 'Reload Aurum Rifle (free-for-all)', keys: ['KeyR'] },
  item: { name: 'Use item', keys: ['KeyQ'] },
  taunt: { name: 'Taunt', keys: ['KeyT'] },
  scores: { name: 'Scoreboard', keys: ['Tab'] },
  menu: { name: 'Settings', keys: ['Escape'] },
} as const satisfies Record<string, { name: string; keys: readonly string[] }>;
export type Action = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as Action[];
export type Bindings = Partial<Record<Action, string[]>>;

export const keysOf = (a: Action, custom: Bindings): readonly string[] => custom[a] ?? ACTIONS[a].keys;
export const actionOf = (code: string, custom: Bindings): Action | null => ACTION_IDS.find((a) => keysOf(a, custom).includes(code)) ?? null;

/** Give a key to an action, taking it from whichever one had it. */
export function bind(custom: Bindings, a: Action, code: string): Bindings {
  const next: Bindings = { ...custom };
  for (const other of ACTION_IDS) {
    const keys = keysOf(other, custom);
    if (other !== a && keys.includes(code)) next[other] = keys.filter((k) => k !== code);
  }
  next[a] = [code];
  return next;
}

/** Goes up when a default moves to another key. */
export const KEYMAP = 3;
/** Where jump and dash go when somebody has already given their new keys to something else. */
const SPARE = { jump: ['Space', 'KeyF', 'KeyC', 'AltLeft', 'KeyV'], dash: ['ShiftLeft', 'KeyC', 'KeyF', 'ControlLeft', 'KeyX'] } as const;

/**
 * Space used to be dash. Now it is jump, and dash is Shift. Whatever somebody
 * chose for themselves stays exactly where they put it; only what was left on
 * the old default moves.
 */
export function rekey<T extends { keys?: Partial<Record<string, string[]>>; keymap?: number }>(saved: T | null): T | null {
  if (!saved || saved.keymap === KEYMAP) return saved;
  const keys: Bindings = {};
  for (const a of ACTION_IDS) if (Array.isArray(saved.keys?.[a])) keys[a] = saved.keys[a].filter((k) => typeof k === 'string');
  // Space, picked by hand for the thing Space already did, is not a choice about jumping.
  if ((saved.keymap ?? 0) < 2 && keys.dash?.every((k) => k === 'Space')) delete keys.dash;
  for (const a of ['jump', 'dash'] as const) {
    if (keys[a]?.length) continue;
    delete keys[a];
    const taken = new Set(ACTION_IDS.filter((o) => o !== a && (keys[o] || (o !== 'jump' && o !== 'dash'))).flatMap((o) => keysOf(o, keys)));
    if (!ACTIONS[a].keys.some((k) => taken.has(k))) continue;
    keys[a] = [SPARE[a].find((k) => !taken.has(k)) ?? SPARE[a][0]];
  }
  // Respect an older player's choice of R for any action, including one after reload in ACTION_IDS.
  if (!keys.reload) {
    const busy = new Set(ACTION_IDS.filter((a) => a !== 'reload').flatMap((a) => keysOf(a, keys)));
    if (busy.has('KeyR')) {
      const free = ['KeyF', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyN', 'KeyH', 'KeyZ'].find((k) => !busy.has(k));
      keys.reload = free ? [free] : [];
    }
  }
  return { ...saved, keys, keymap: KEYMAP };
}
