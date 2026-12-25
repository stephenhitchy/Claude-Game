/** Outside the club, the picture stays put while you are with everybody else, and comes along when you wander off. */
export function strolled(me: { x: number; y: number }): number {
  const far = Math.hypot(me.x - 3.35, me.y - 3.2);
  return Math.max(0, Math.min(0.86, (far - 2.4) / 4.2));
}

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the display sits during a round, so that nothing is written underneath it. */
export function panels(): Area[] {
  return [...document.querySelectorAll('.purse, .scores, .minimap, .middle, .feed li, .vitals, .arms, .stick, .dash')].flatMap((el) => {
    const r = el.getBoundingClientRect();
    return r.width ? [{ x: r.left, y: r.top, w: r.width, h: r.height }] : [];
  });
}

/**
 * The part of the screen not covered by anything marked data-panel. A wide
 * panel takes the top or the bottom, a narrow one takes its side.
 */
export function freeArea(w: number, h: number): Area {
  const free: Area = { x: 0, y: 0, w, h };
  for (const el of document.querySelectorAll('[data-panel]')) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.width > w * 0.62) {
      if (r.top + r.height / 2 < h * 0.4) Object.assign(free, { y: r.bottom, h: free.y + free.h - r.bottom });
      else free.h = Math.max(140, r.top - free.y);
    } else if (r.left + r.width / 2 > w / 2) free.w = r.left - free.x;
    else Object.assign(free, { x: r.right, w: free.x + free.w - r.right });
  }
  return free;
}
