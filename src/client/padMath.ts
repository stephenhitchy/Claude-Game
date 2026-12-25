const DEAD = 0.2;

/** Ignores the wobble in the middle, and still reaches the edge. */
export function stickOf(x: number, y: number, dead = DEAD): [number, number] {
  const m = Math.hypot(x, y);
  if (m <= dead) return [0, 0];
  const k = Math.min(1, (m - dead) / (0.95 - dead)) / m;
  return [x * k, y * k];
}

type Box = { left: number; top: number; right: number; bottom: number };
/**
 * Which of these boxes is next, going that way from `from`. Nearest wins, and
 * being off to one side counts against it. -1 when there is nothing there.
 */
export function nextBox(from: Box, all: readonly Box[], dx: number, dy: number): number {
  let best = -1;
  let least = Infinity;
  all.forEach((b, i) => {
    // From the edge being left to the edge being reached.
    const along = dx ? (dx > 0 ? b.left - from.right : from.left - b.right) : dy > 0 ? b.top - from.bottom : from.top - b.bottom;
    if (along < -6) return;
    const [a0, a1, b0, b1] = dx ? [from.top, from.bottom, b.top, b.bottom] : [from.left, from.right, b.left, b.right];
    const aside = Math.max(0, b0 - a1, a0 - b1);
    const centre = Math.abs((a0 + a1) / 2 - (b0 + b1) / 2);
    const cost = Math.max(0, along) + aside * 3 + centre * 0.25;
    if (cost < least) [least, best] = [cost, i];
  });
  return best;
}
