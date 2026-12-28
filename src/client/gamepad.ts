import { type Action, clearInput, hold, pad, pointer } from './input.ts';
import { nextBox, stickOf } from './padMath.ts';
import { gaze, turn } from './gaze.ts';
import { app } from './store.ts';

/**
 * Controllers. Any pad the browser calls standard: Xbox, PlayStation, most of
 * the rest. Left stick walks, right stick aims, triggers do the damage, A jumps. In
 * menus the stick or the cross moves between buttons.
 */
const BUTTONS: Readonly<Record<number, Action>> = { 0: 'jump', 1: 'interact', 2: 'dash', 3: 'alt', 4: 'taunt', 5: 'item', 6: 'alt', 7: 'attack', 8: 'scores', 10: 'reload' };
const START = 9;
const CROSS = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] } as const;
/** Held in a direction: a pause, then steadily. */
const REPEAT = [380, 130] as const;

const down = new Set<number>();
let going: { dx: number; dy: number; at: number } | null = null;
let live: Gamepad | null = null;
/** When the right stick was last asked. */
let turned = 0;

const dialog = () => [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1) ?? null;
const choices = () =>
  [...(dialog() ?? document).querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled)')].filter((e) => e.tabIndex >= 0 && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');

function step(dx: number, dy: number): void {
  const all = choices();
  if (!all.length) return;
  const now = document.activeElement;
  const at = all.indexOf(now as HTMLElement);
  if (at < 0) return void (all.find((e) => e.classList.contains('btn-main')) ?? all[0]!).focus();
  if (now instanceof HTMLInputElement && now.type === 'range' && dx) {
    // React only hears about a value it did not set itself.
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(now, String(Math.max(0, Math.min(1, Number(now.value) + dx * 0.1))));
    return void now.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const i = nextBox(now!.getBoundingClientRect(), all.map((e) => e.getBoundingClientRect()), dx, dy);
  if (i >= 0 && i !== at) {
    all[i]!.focus();
    all[i]!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

/** Which way a menu should move, once per push and then repeating. */
function drift(x: number, y: number, now: number): void {
  const push = Math.hypot(x, y) > 0.55;
  const [dx, dy] = !push ? [0, 0] : Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
  if (!dx && !dy) return void (going = null);
  if (going && going.dx === dx && going.dy === dy) {
    if (now < going.at) return;
    going.at = now + REPEAT[1];
  } else going = { dx, dy, at: now + REPEAT[0] };
  step(dx, dy);
}

/** Called every frame. Cheap when there is no controller. */
export function pollPad(now = performance.now()): void {
  let all: ReadonlyArray<Gamepad | null>;
  try {
    all = navigator.getGamepads?.() ?? [];
  } catch {
    // Some embedded pages are not allowed to ask.
    return;
  }
  const gp = [...all].find((g) => g?.connected && g.buttons.length >= 12 && g.axes.length >= 4) ?? null;
  if (!gp) {
    if (live) letGo();
    live = null;
    return;
  }
  live = gp;
  const [x, y] = stickOf(gp.axes[0]!, gp.axes[1]!);
  const [ax, ay] = stickOf(gp.axes[2]!, gp.axes[3]!, 0.32);
  const pressed = gp.buttons.flatMap((b, i) => (b.pressed || b.value > 0.4 ? [i] : []));
  const fresh = pressed.filter((i) => !down.has(i));
  const lifted = [...down].filter((i) => !pressed.includes(i));
  if (fresh.length || Math.hypot(x, y) > 0.4 || Math.hypot(ax, ay) > 0.4) take();
  down.clear();
  for (const i of pressed) down.add(i);
  if (!app.get().pad) return;

  const { room, tv } = app.get();
  const box = dialog();
  const street = !box && !tv && (room?.phase === 'lobby' || room?.phase === 'playing' || room?.phase === 'countdown');
  const round = street && room?.phase !== 'lobby';
  [pad.x, pad.y] = street ? [x, y] : [0, 0];
  if (round && gaze.on) {
    // The right stick turns your head. Slow near the middle, for aiming.
    const { look, lookFlip } = app.get().settings;
    const k = (Math.min(0.05, Math.max(0, (now - turned) / 1000)) * look) / gaze.zoom;
    const push = Math.hypot(ax, ay);
    turn(ax * push * 3.6 * k, ay * push * 2.3 * k * (lookFlip ? -1 : 1));
  }
  turned = now;
  if (street && (ax || ay)) pad.aim = { x: ax, y: ay };
  else if (street && (x || y)) pad.aim = { x, y };

  // The cross is for menus everywhere but in the middle of a round, where it walks.
  const [cx, cy] = Object.entries(CROSS).reduce(([a, b], [i, [dx, dy]]) => (down.has(Number(i)) ? [a + dx, b + dy] : [a, b]), [0, 0]);
  if (round) {
    pad.x = Math.max(-1, Math.min(1, pad.x + cx));
    pad.y = Math.max(-1, Math.min(1, pad.y + cy));
  } else drift(cx || (street ? 0 : x), cy || (street ? 0 : y), now);
  const chosen = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  // Walking off lets go of whatever button was picked out.
  if (street && !round && chosen && Math.hypot(x, y) > 0.5) chosen.blur();

  for (const i of fresh) {
    if (i === START) {
      if (box) box.dispatchEvent(new Event('cancel', { cancelable: true }));
      else hold('menu', true);
      continue;
    }
    const picked = !round && chosen && choices().includes(chosen);
    if (i === 0 && (picked || !street)) {
      if (picked) chosen.click();
      else step(0, 1);
      continue;
    }
    if (i === 1 && box) {
      box.dispatchEvent(new Event('cancel', { cancelable: true }));
      continue;
    }
    if (i === 1 && picked) {
      chosen.blur();
      continue;
    }
    const a = BUTTONS[i];
    if (a && street) hold(a, true);
  }
  for (const i of lifted) {
    const a = BUTTONS[i];
    // Two buttons can mean the same thing. It ends when the last one does.
    if (a && !pressed.some((j) => BUTTONS[j] === a)) hold(a, false);
  }
}

/** Somebody picked the controller up. */
function take(): void {
  pointer.at = null;
  if (app.get().pad) return;
  document.documentElement.classList.add('pad');
  app.set({ pad: true });
}
/** Somebody put it down again. */
function letGo(): void {
  if (!app.get().pad) return;
  document.documentElement.classList.remove('pad');
  Object.assign(pad, { x: 0, y: 0, aim: null });
  clearInput();
  app.set({ pad: false });
}

export function bindPad(): void {
  let mx = 0;
  let my = 0;
  window.addEventListener('keydown', letGo, true);
  window.addEventListener('mousedown', letGo, true);
  // A knocked table is not somebody using the mouse.
  window.addEventListener('mousemove', (e) => {
    if (Math.hypot(e.clientX - mx, e.clientY - my) > 24) letGo();
    [mx, my] = [e.clientX, e.clientY];
  });
}

/** A jolt in the hands. `k` from 0 to 1. */
export function rumble(k: number, ms: number): void {
  const { pad: on, settings } = app.get();
  const force = Math.min(1, k) * settings.shake;
  if (!on || !live || force < 0.04) return;
  live.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: force, weakMagnitude: Math.min(1, force * 0.7 + 0.1) }).catch(() => {});
}
