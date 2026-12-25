import { BUTTON, type Input } from '../shared/sim/movement.ts';
import { app } from './store.ts';

/**
 * Everything a player can bind. Codes are KeyboardEvent.code values, plus
 * Mouse0 (left), Mouse1 (middle) and Mouse2 (right).
 */
export const ACTIONS = {
  up: { name: 'Move up', keys: ['KeyW', 'ArrowUp'] },
  down: { name: 'Move down', keys: ['KeyS', 'ArrowDown'] },
  left: { name: 'Move left', keys: ['KeyA', 'ArrowLeft'] },
  right: { name: 'Move right', keys: ['KeyD', 'ArrowRight'] },
  attack: { name: 'Attack', keys: ['Mouse0'] },
  alt: { name: 'Throw', keys: ['Mouse2'] },
  dash: { name: 'Dash', keys: ['Space'] },
  interact: { name: 'Grab, swap or put down', keys: ['KeyE'] },
  item: { name: 'Use item', keys: ['KeyQ'] },
  taunt: { name: 'Taunt', keys: ['KeyT'] },
  scores: { name: 'Scoreboard', keys: ['Tab'] },
  menu: { name: 'Settings', keys: ['Escape'] },
} as const satisfies Record<string, { name: string; keys: readonly string[] }>;
export type Action = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as Action[];
export type Bindings = Partial<Record<Action, string[]>>;

export function keysFor(a: Action, custom: Bindings = app.get().settings.keys): readonly string[] {
  return custom[a] ?? ACTIONS[a].keys;
}
export function actionFor(code: string, custom: Bindings = app.get().settings.keys): Action | null {
  return ACTION_IDS.find((a) => keysFor(a, custom).includes(code)) ?? null;
}
/** Give a key to an action, taking it from whichever one had it. */
export function bind(custom: Bindings, a: Action, code: string): Bindings {
  const next: Bindings = { ...custom };
  for (const other of ACTION_IDS) {
    const keys = keysFor(other, custom);
    if (other !== a && keys.includes(code)) next[other] = keys.filter((k) => k !== code);
  }
  next[a] = [code];
  return next;
}
const NAMES: Record<string, string> = {
  Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Space: 'Space', Escape: 'Esc', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
  ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt',
};
export function keyName(code: string | undefined): string {
  if (!code) return 'Not set';
  return NAMES[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace('Backquote', '`');
}

/** What the same thing is called on a controller. */
const PAD: Record<Action, string> = {
  up: 'Left stick', down: 'Left stick', left: 'Left stick', right: 'Left stick', attack: 'RT', alt: 'LT', dash: 'A', interact: 'B', item: 'RB', taunt: 'LB', scores: 'View', menu: 'Menu',
};
/** What to tell somebody to press, on whatever they are holding. */
export const prompt = (a: Action, inPad = app.get().pad): string => (inPad ? PAD[a] : keyName(keysFor(a)[0]));

/** Written by gamepad.ts. `aim` stays where it was last pointed. */
export const pad: { x: number; y: number; aim: { x: number; y: number } | null } = { x: 0, y: 0, aim: null };

/** Shared by the touch controls (which write) and the game loop (which reads). */
export const stick = { x: 0, y: 0, active: false };
/** Where the mouse is, or null when the last input was a finger. */
export const pointer: { at: { x: number; y: number } | null } = { at: null };

const held = new Set<Action>();
/** Pressed since the last read, so a quick tap between ticks still counts. */
const tapped = new Set<Action>();
let touchAttack = false;

export function queueDash(): void {
  tapped.add('dash');
}
/** From a button on the screen rather than a key. */
export function queueTaunt(): void {
  tapped.add('taunt');
}
export function setTouchAttack(on: boolean): void {
  touchAttack = on;
  if (on) tapped.add('attack');
}
export function clearInput(): void {
  stick.x = stick.y = 0;
  stick.active = false;
  touchAttack = false;
  tapped.clear();
  held.clear();
}
/** A button that is not on the keyboard or the mouse. */
export function hold(a: Action, on: boolean): void {
  if (a === 'menu' || a === 'scores') {
    if (a === 'menu') clearInput();
    return onUi(a, on);
  }
  if (on) tapped.add(a);
  if (on) held.add(a);
  else held.delete(a);
}
export const isHeld = (a: Action): boolean => held.has(a);

/** The renderer sets this: how far down the screen a tile goes, against how far across. */
export const view = { slope: 2 };

/**
 * Screen direction to world direction. Up on the stick means up on the
 * screen, which on an isometric street is diagonal in the world.
 */
export function screenToWorld(sx: number, sy: number, slope = view.slope): [number, number] {
  const mag = Math.min(1, Math.hypot(sx, sy));
  if (mag < 0.01) return [0, 0];
  const wx = sx + sy * slope;
  const wy = sy * slope - sx;
  const n = Math.hypot(wx, wy);
  return [(wx / n) * mag, (wy / n) * mag];
}

function padAim(): number | null {
  if (!pad.aim) return null;
  const [x, y] = screenToWorld(pad.aim.x, pad.aim.y);
  return x || y ? Math.atan2(y, x) : null;
}

/** `aim` turns the pointer into a world angle, or null when there is no mouse. */
export function readInput(aim: () => number | null): Input {
  const on = (a: Action) => (held.has(a) || tapped.has(a) ? 1 : 0);
  const [x, y] = screenToWorld(stick.x + pad.x + on('right') - on('left'), stick.y + pad.y + on('down') - on('up'));
  const buttons =
    (on('attack') || touchAttack ? BUTTON.attack : 0) | (on('alt') ? BUTTON.alt : 0) | (on('interact') ? BUTTON.interact : 0) |
    (on('item') ? BUTTON.item : 0) | (on('taunt') ? BUTTON.taunt : 0);
  // Classic has no weapons, so there a click is a dash.
  const { room } = app.get();
  const classic = room?.settings.mode === 'classic' && room.phase !== 'lobby';
  const dash = tapped.has('dash') || (classic && tapped.has('attack'));
  tapped.clear();
  return { x, y, dash, aim: (app.get().pad ? padAim() : aim()) ?? undefined, buttons };
}

/** Called for actions that belong to the screen rather than the owl. */
let onUi: (a: 'scores' | 'menu', down: boolean) => void = () => {};
export function bindUi(fn: typeof onUi): void {
  onUi = fn;
}

export function bindControls(): void {
  // With a dialog open, everything belongs to the dialog, wherever the focus went.
  const inMenu = (e: Event) => !!document.querySelector('dialog[open]') || (e.target instanceof HTMLElement && !!e.target.closest('input, select'));
  const playing = () => {
    const p = app.get().room?.phase;
    return p === 'playing' || p === 'countdown';
  };
  const waiting = () => app.get().room?.phase === 'lobby' && !app.get().tv;
  const press = (code: string, e: Event) => {
    const a = actionFor(code);
    if (!a) return;
    // In the lobby the page is still a page: a chosen button keeps its own keys.
    const onButton = e.target instanceof HTMLElement && !!e.target.closest('button, a');
    if (waiting() && onButton && (code === 'Space' || code === 'Enter')) return;
    if (a === 'menu') {
      if (inMenu(e)) return;
      // Otherwise the same key press would close the dialog it just opened.
      e.preventDefault();
      clearInput();
      return onUi('menu', true);
    }
    if (a === 'scores') {
      if (!playing()) return;
      e.preventDefault();
      return onUi('scores', true);
    }
    if (!playing() && !waiting()) return;
    if (code !== 'Mouse0') e.preventDefault();
    if (!held.has(a)) tapped.add(a);
    held.add(a);
  };
  const release = (code: string) => {
    const a = actionFor(code);
    if (!a) return;
    held.delete(a);
    if (a === 'scores') onUi('scores', false);
  };
  window.addEventListener('keydown', (e) => {
    if (inMenu(e) || e.metaKey) return;
    press(e.code, e);
  });
  window.addEventListener('keyup', (e) => release(e.code));
  window.addEventListener('mousedown', (e) => {
    // Buttons on the screen stay buttons.
    if (inMenu(e) || (e.target instanceof HTMLElement && e.target.closest('button, a, [data-ui]'))) return;
    press(`Mouse${e.button}`, e);
  });
  window.addEventListener('mouseup', (e) => release(`Mouse${e.button}`));
  window.addEventListener('contextmenu', (e) => {
    if (playing() || waiting()) e.preventDefault();
  });
  // A clicked button lets go of the keyboard, or the next dash would press it again.
  window.addEventListener('click', (e) => {
    if (waiting() && e.detail > 0 && !inMenu(e) && e.target instanceof HTMLElement) e.target.closest('button')?.blur();
  });
  window.addEventListener('pointermove', (e) => {
    pointer.at = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
  });
  window.addEventListener('pointerdown', (e) => {
    pointer.at = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
  });
  window.addEventListener('blur', clearInput);
}
