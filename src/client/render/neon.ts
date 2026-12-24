import type { Ctx } from './iso.ts';
import { withAlpha } from './iso.ts';

/**
 * The After Hours lettering: single-stroke neon tubes on a 1 x 1.4 grid,
 * drawn for this game. O is left out here because it is the clock.
 */
const LETTERS: Record<string, string> = {
  A: 'M0 1.4V.5Q0 0 .5 0Q1 0 1 .5V1.4M.02 .9H.98',
  F: 'M1 0H.25Q0 0 0 .25V1.4M.02 .68H.78',
  T: 'M0 0H1M.5 .02V1.4',
  E: 'M1 0H.25Q0 0 0 .25V1.15Q0 1.4 .25 1.4H1M.02 .68H.78',
  R: 'M0 1.4V0H.55Q1 0 1 .38Q1 .76 .55 .76H.02M.52 .78L1 1.4',
  H: 'M0 0V1.4M1 0V1.4M.02 .7H.98',
  U: 'M0 0V.95Q0 1.4 .5 1.4Q1 1.4 1 .95V0',
  S: 'M.98 .2Q.9 0 .5 0Q0 0 0 .36Q0 .64 .5 .7Q1 .76 1 1.04Q1 1.4 .5 1.4Q.1 1.4 .02 1.2',
};
/** Stretched before stroking, so tall letters keep an even tube width. */
const TALL = 1.4;
const MID = 0.7 * TALL;
export const NEON_HEIGHT = 1.4 * TALL;
const PATHS = Object.fromEntries(
  Object.entries(LETTERS).map(([k, d]) => {
    const p = new Path2D();
    p.addPath(new Path2D(d), new DOMMatrix([1, 0, 0, TALL, 0, 0]));
    return [k, p];
  }),
);

function tube(c: Ctx, draw: () => void, color: string, on: number): void {
  c.lineCap = c.lineJoin = 'round';
  if (on > 0.05) {
    // Glow as a few wide faint strokes: far cheaper than shadowBlur.
    for (const [w, a] of [[0.74, 0.07], [0.5, 0.12], [0.33, 0.22]] as const) {
      c.lineWidth = w;
      c.strokeStyle = withAlpha(color, a * on);
      draw();
    }
  }
  c.lineWidth = 0.23;
  c.strokeStyle = on > 0.05 ? color : '#4a5684';
  draw();
  if (on > 0.05) {
    c.lineWidth = 0.08;
    c.strokeStyle = withAlpha('#fff6ee', 0.92 * on);
    draw();
  }
}

/** Draw a word with its top-left at 0,0 in the current axes. Returns its width. */
export function neonWord(c: Ctx, word: string, color: string, time: number, dead = -1): number {
  const step = 1.42;
  [...word].forEach((ch, i) => {
    c.save();
    c.translate(i * step, 0);
    const on = i === dead ? 0 : 1;
    if (ch === 'O') {
      tube(c, () => {
        c.beginPath();
        c.ellipse(0.5, MID, 0.52, MID, 0, 0, Math.PI * 2);
        c.stroke();
      }, color, on);
      // Clock hands: 2 AM to start, then an hour passes every minute.
      const h = (time / 60) * (Math.PI / 6) + Math.PI / 3;
      c.lineWidth = 0.11;
      c.strokeStyle = '#fff6ee';
      c.beginPath();
      c.moveTo(0.5, MID);
      c.lineTo(0.5 + Math.sin(h) * 0.22, MID - Math.cos(h) * 0.36);
      c.moveTo(0.5, MID);
      c.lineTo(0.5 + Math.sin(h * 12) * 0.3, MID - Math.cos(h * 12) * 0.58);
      c.stroke();
    } else {
      const p = PATHS[ch];
      if (p) tube(c, () => c.stroke(p), color, on);
    }
    c.restore();
  });
  return word.length * step - (step - 1);
}
