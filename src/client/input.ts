import type { Input } from '../shared/sim/movement.ts';

/** Shared by the touch controls (which write) and the game loop (which reads). */
export const stick = { x: 0, y: 0, active: false };
const keys = new Set<string>();
let dashQueued = false;

const MOVE: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function queueDash(): void {
  dashQueued = true;
}

export function clearInput(): void {
  stick.x = stick.y = 0;
  stick.active = false;
  dashQueued = false;
  keys.clear();
}

/**
 * Screen direction to world direction. Up on the stick means up on the
 * screen, which on an isometric street is diagonal in the world.
 */
export function screenToWorld(sx: number, sy: number): [number, number] {
  const mag = Math.min(1, Math.hypot(sx, sy));
  if (mag < 0.01) return [0, 0];
  const wx = sx + sy * 2;
  const wy = sy * 2 - sx;
  const n = Math.hypot(wx, wy);
  return [(wx / n) * mag, (wy / n) * mag];
}

export function readInput(): Input {
  let sx = stick.x;
  let sy = stick.y;
  for (const k of keys) {
    const m = MOVE[k];
    if (m) {
      sx += m[0];
      sy += m[1];
    }
  }
  const [x, y] = screenToWorld(sx, sy);
  const dash = dashQueued;
  dashQueued = false;
  return { x, y, dash };
}

export function bindKeyboard(): void {
  const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.closest('input, button, a, dialog');
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!e.repeat) queueDash();
      e.preventDefault();
    } else if (MOVE[e.code]) {
      keys.add(e.code);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', clearInput);
}
