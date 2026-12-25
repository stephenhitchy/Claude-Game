import { awning, board, parapet, signText, windows } from './city.ts';
import { type Ctx, INK, isoX, isoY, PAL, type Pen, shade, withAlpha } from './iso.ts';
import type { Rng } from '../../shared/sim/rng.ts';

/**
 * What The Strip adds to the corner, drawn flat for computers without 3D.
 * Same ground plan and the same places to hide, with far less showing off.
 */

const GATE = 15.2;
const TAU = Math.PI * 2;
const spot = (p: Pen, x: number, y: number, rx: number, ry: number, col: string, turn = 0): void =>
  p.onGround(x, y, 0, (k) => {
    k.beginPath();
    k.ellipse(0, 0, rx, ry, turn, 0, TAU);
    k.fillStyle = col;
    k.fill();
  });

/** The park and the car park, over what used to be the railing. */
export function stripGround(p: Pen, _c: Ctx, rnd: Rng, w: number, d: number): void {
  p.ground('#2f7a5c', 0, 13, GATE, d - 13);
  p.ground('#3a8d69', 0, 13, GATE, 0.14);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [0.2 + rnd() * (GATE - 0.4), 13.3 + rnd() * (d - 13.6)];
    p.ground(rnd() < 0.5 ? '#3a8d69' : '#286a50', x, y, 0.1 + rnd() * 0.3, 0.07);
  }
  // Paths meet at the fountain.
  p.ground('#7f8fc4', 6.75, 13, 0.9, 1.6);
  p.ground('#7f8fc4', 0, 16.3, 5, 0.8);
  p.ground('#7f8fc4', 9.4, 16.3, GATE - 9.4, 0.8);
  spot(p, 7.2, 16.7, 2.55, 2.55, '#7f8fc4');
  spot(p, 7.2, 16.7, 2.1, 2.1, '#6f7fb6');
  for (const [x, y, col] of [[4.6, 15.2, '#ff9ec2'], [9.8, 15.1, '#ffc857'], [4.4, 18.4, '#b99bff'], [10.1, 18.5, '#ff7a6a'], [13.9, 18, '#ffc857'], [0.8, 17.6, '#ff9ec2']] as const) {
    spot(p, x, y, 0.48, 0.48, '#3b2b3e');
    for (let i = 0; i < 9; i++) spot(p, x + Math.sin(i * 2.4) * 0.13 * Math.sqrt(i), y + Math.cos(i * 2.4) * 0.13 * Math.sqrt(i), 0.08, 0.08, col);
  }

  p.ground('#3c4470', GATE, 10.4, w - GATE, d - 10.4);
  p.ground(PAL.curb, GATE - 0.14, 10.4, 0.14, d - 10.4);
  p.ground(PAL.curb, GATE, 10.26, w - GATE, 0.14);
  for (const y of [12.9, 17.3]) for (let i = 0; i < 4; i++) {
    const x = 18.3 + i * 3.8;
    if (x < w - 0.2) p.ground('#c3cdf0', x - 0.045, y - 0.95, 0.09, 1.9);
    if (i < 3) p.ground('#c3cdf0', x, y + (y < 15 ? -0.95 : 0.95), 3.8, 0.09);
  }
  for (const [x, s] of [[21.6, 1], [26.6, -1]] as const) p.poly(PAL.roadLine, [x + s * 0.7, 15.1], [x, 14.75], [x, 15.02], [x - s * 0.6, 15.02], [x - s * 0.6, 15.18], [x, 15.18], [x, 15.45]);
  for (const [x, y, r] of [[23.2, 14.2, 0.6], [28.8, 16.2, 0.45], [17, 16.8, 0.7]] as const) spot(p, x, y, r, r * 0.6, '#262f5c', 0.3);
  p.ground('#b2304f', 20.55, 0, 2.5, 1.7);
  p.ground('#d9476a', 20.75, 0, 2.1, 1.7);
}

/** The cinema, down the left wall past the arcade. */
export function stripLeft(p: Pen, rnd: Rng): void {
  const col = '#7d52a8';
  p.box(col, -3.9, 13.2, 0, 3.9, 7.1, 3.5);
  parapet(p, col, -3.9, 13.2, 3.55, 3.9, 7.1);
  p.onRight(0, 20.3, 3.5, (k) => {
    k.save();
    k.translate(0.3, 0);
    windows(k, rnd, 2.4, 1.5, 2, 1, 0.35, 0);
    k.translate(4.1, 0);
    windows(k, rnd, 2.4, 1.5, 2, 1, 0.35, 0);
    k.restore();
    for (const x of [1.5, 2.9, 4.3]) {
      k.fillStyle = INK;
      k.fillRect(x, 2.15, 1.1, 1.35);
      k.fillStyle = PAL.windowOn;
      k.fillRect(x + 0.08, 2.23, 0.94, 1.27);
    }
    board(k, 1.1, 1.62, 4.8, 0.52, '#fff6de');
    signText(k, 'HOOT NOIR', 3.5, 1.89, 0.4, INK, 2.8);
    board(k, 3.05, -0.1, 0.9, 1.66, '#241241');
    [...'BIJOU'].forEach((ch, i) => signText(k, ch, 3.5, 0.12 + i * 0.31, 0.32, PAL.rose));
  });
  p.onLeft(-3.9, 20.3, 3.5, (k) => windows(k, rnd, 3.9, 3.5, 3, 3, 0.35, 0.2));
}

/** The casino and the diner, on along the shops past the karaoke. */
export function stripRight(p: Pen, c: Ctx, rnd: Rng): void {
  const red = '#a5264c';
  p.box(red, 18.15, -3.9, 0, 7.3, 3.9, 3.9);
  parapet(p, red, 18.15, -3.9, 3.95, 7.3, 3.9);
  p.onLeft(18.15, 0, 3.9, (k) => {
    board(k, 0.7, 0.26, 5.9, 0.98, '#2a0d28');
    signText(k, 'LUCKY DUCK', 3.65, 0.76, 0.84, '#ffd23f', 5);
    k.fillStyle = '#e8b84a';
    k.fillRect(1.65, 1.72, 4, 0.2);
    k.fillStyle = PAL.windowOn;
    for (let i = 0; i <= 18; i++) k.fillRect(1.7 + i * 0.212, 1.79, 0.07, 0.07);
    for (const x of [0.12, 1.66, 5.24, 6.78]) {
      k.fillStyle = '#f3dcae';
      k.fillRect(x, 1.92, 0.4, 1.98);
      k.fillStyle = '#d9b878';
      k.fillRect(x + 0.27, 1.92, 0.13, 1.98);
    }
    k.fillStyle = INK;
    k.fillRect(2.45, 2.05, 2.4, 1.85);
    k.fillStyle = '#ffc857';
    k.fillRect(2.57, 2.17, 1.04, 1.73);
    k.fillRect(3.69, 2.17, 1.04, 1.73);
    for (const [x, faces] of [[0.6, '77D'], [5.72, '7O7']] as const) {
      k.fillStyle = '#e8b84a';
      k.fillRect(x, 2.3, 1, 1.05);
      [...faces].forEach((f, i) => {
        k.fillStyle = '#fff8e6';
        k.fillRect(x + 0.07 + i * 0.3, 2.42, 0.26, 0.81);
        signText(k, f, x + 0.2 + i * 0.3, 2.84, 0.34, '#d92a4d');
      });
    }
  });
  const blob = (x: number, y: number, rx: number, ry: number, col: string) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = col;
    c.fill();
  };
  // Where the duck sits. The duck is drawn by the stage, since it does not always.
  blob(isoX(21.8, -1.9), isoY(21.8, -1.9, 4.05), 1.6, 0.62, '#b8842c');
  blob(isoX(21.8, -1.9), isoY(21.8, -1.9, 4.12), 1.5, 0.56, '#e8b84a');

  const teal = '#2f9c95';
  p.box(teal, 25.6, -3.6, 0, 4.4, 3.6, 2.6);
  parapet(p, '#ff7aa8', 25.6, -3.6, 2.65, 4.4, 3.6);
  p.onLeft(25.6, 0, 2.6, (k) => {
    board(k, 0.6, 0.12, 3.2, 0.72, '#123048');
    signText(k, 'DINER', 2.2, 0.49, 0.62, '#ff9ec2', 2.1);
    k.fillStyle = INK;
    k.fillRect(0.62, 1.38, 2.26, 0.68);
    k.fillStyle = PAL.windowOn;
    k.fillRect(0.7, 1.45, 2.1, 0.54);
    k.fillStyle = INK;
    k.fillRect(3.28, 1.24, 0.88, 1.36);
    k.fillStyle = '#ffe9b8';
    k.fillRect(3.36, 1.32, 0.72, 1.28);
    k.fillStyle = '#dfe8ff';
    for (const y of [2.18, 2.32, 2.46]) k.fillRect(0, y, 3.2, 0.06);
  });
  awning(p, 26.1, 0, 1.3, 2.5, 0.34, '#ff5d8f', '#fff1f6');
  p.onRight(30, 0, 2.6, (k) => windows(k, rnd, 3.6, 2.3, 3, 1, 0.5, 0.4));
  const [cx, cy] = [isoX(27.8, -1.7), isoY(27.8, -1.7, 2.6)];
  c.strokeStyle = '#fff6ea';
  c.lineWidth = 0.17;
  c.beginPath();
  c.arc(cx + 0.95, cy - 0.62, 0.32, -1.6, 1.6);
  c.stroke();
  blob(cx, cy, 1, 0.34, '#e6c9d6');
  c.fillStyle = '#fff6ea';
  c.beginPath();
  c.moveTo(cx - 0.94, cy - 1.12);
  c.bezierCurveTo(cx - 0.94, cy - 0.3, cx - 0.6, cy + 0.1, cx, cy + 0.1);
  c.bezierCurveTo(cx + 0.6, cy + 0.1, cx + 0.94, cy - 0.3, cx + 0.94, cy - 1.12);
  c.fill();
  blob(cx, cy - 1.12, 0.94, 0.4, '#fff6ea');
  blob(cx, cy - 1.1, 0.8, 0.31, '#5a2c14');
}

/** Light on the ground from everything that has a sign. */
export function stripLights(p: Pen): void {
  p.pool('#ffd23f', 21.8, 1.2, 3, 0.36);
  p.pool('#ff9ec2', 27.6, 0.9, 2.1, 0.32);
  p.pool('#ffe0b0', 0.9, 16.8, 2.2, 0.34);
}

type Box = { x: number; y: number; w: number; d: number };
export function paintFountain(p: Pen, c: Ctx, b: Box, broken: boolean): void {
  const [x, y, r] = [b.x + b.w / 2, b.y + b.d / 2, b.w / 2];
  const ring = (z: number, rr: number, col: string) => {
    c.beginPath();
    c.ellipse(isoX(x, y), isoY(x, y, z), rr * 1.414, rr * 0.707, 0, 0, TAU);
    c.fillStyle = col;
    c.fill();
  };
  const wall = (z0: number, z1: number, rr: number, col: string) => {
    ring(z0, rr, col);
    c.fillRect(isoX(x, y) - rr * 1.414, isoY(x, y, z1), rr * 2.828, isoY(x, y, z0) - isoY(x, y, z1));
  };
  ring(-0.02, r + 0.14, 'rgba(17,25,54,.4)');
  wall(0, 0.42, r, '#7f86b8');
  ring(0.42, r, '#b9c0ea');
  ring(0.4, r - 0.17, broken ? '#2a3768' : '#4d8fe0');
  if (!broken) ring(0.4, r - 0.5, '#7cc7ff');
  wall(0.3, broken ? 0.7 : 1.15, 0.15, '#9aa2d4');
  if (broken) {
    for (const [dx, dy, w] of [[-0.8, 0.5, 0.34], [0.7, 0.8, 0.26], [0.9, -0.3, 0.3], [-0.4, 1.1, 0.22]] as const) p.box('#a8b0e0', x + dx, y + dy, 0, w, w, 0.2);
    return;
  }
  ring(1.15, 0.52, '#8a92c8');
  ring(1.22, 0.52, '#c6cdf2');
  ring(1.22, 0.42, '#7cc7ff');
  c.strokeStyle = 'rgba(214,240,255,.85)';
  c.lineWidth = 0.06;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    c.beginPath();
    c.moveTo(isoX(x, y), isoY(x, y, 1.75));
    c.quadraticCurveTo(isoX(x, y) + Math.sin(a) * 0.6, isoY(x, y, 1.95), isoX(x, y) + Math.sin(a) * 1.05, isoY(x, y, 0.42) + Math.cos(a) * 0.45);
    c.stroke();
  }
}

export function paintTree(p: Pen, c: Ctx, b: Box, broken: boolean): void {
  const [x, y] = [b.x + b.w / 2, b.y + b.d / 2];
  const at = (z: number) => [isoX(x, y), isoY(x, y, z)] as const;
  c.fillStyle = 'rgba(17,25,54,.4)';
  c.beginPath();
  c.ellipse(at(0)[0], at(0)[1], broken ? 0.4 : 0.95, broken ? 0.2 : 0.46, 0, 0, TAU);
  c.fill();
  p.box('#6e4638', x - 0.1, y - 0.1, 0, 0.2, 0.2, broken ? 0.5 : 1.1);
  if (broken) {
    p.box('#d9a878', x - 0.1, y - 0.1, 0.5, 0.2, 0.2, 0.03);
    return;
  }
  for (const [dx, z, r, col] of [[-0.42, 1.45, 0.52, '#1e7d6b'], [0.44, 1.5, 0.5, '#1a6f62'], [0, 1.85, 0.66, '#279a7f'], [-0.2, 2.15, 0.44, '#35b394'], [0.24, 2.3, 0.3, shade('#35b394', 0.15)]] as const) {
    c.beginPath();
    c.arc(at(z)[0] + dx, at(z)[1], r, 0, TAU);
    c.fillStyle = col;
    c.fill();
  }
  c.fillStyle = withAlpha(PAL.lamp, 0.75);
  for (const [dx, z] of [[-0.5, 1.5], [0.1, 1.72], [0.55, 1.6], [-0.1, 2.25]] as const) {
    c.beginPath();
    c.arc(at(z)[0] + dx, at(z)[1], 0.05, 0, TAU);
    c.fill();
  }
}

/** The duck off the Lucky Duck. `roll` turns it about its middle, `z` is the bottom of it. */
export function drawBigDuck(c: Ctx, x: number, y: number, z: number, roll: number): void {
  if (z < 3.5) {
    c.fillStyle = 'rgba(17,25,54,.5)';
    c.beginPath();
    c.ellipse(isoX(x, y), isoY(x, y), 1.7, 0.85, 0, 0, TAU);
    c.fill();
  }
  c.save();
  c.translate(isoX(x, y), isoY(x, y, z) - 0.95);
  c.rotate(roll);
  const blob = (px: number, py: number, rx: number, ry: number, col: string, turn = 0) => {
    c.beginPath();
    c.ellipse(px, py, rx, ry, turn, 0, TAU);
    c.fillStyle = col;
    c.fill();
  };
  blob(0, 0, 1.42, 0.9, '#f2b32e');
  blob(-0.15, -0.2, 1.1, 0.52, '#ffd84a');
  blob(0.85, 0.02, 0.62, 0.4, '#d99420', 0.3);
  blob(-0.4, -1.25, 0.8, 0.8, '#ffd84a');
  blob(-0.98, -1.06, 0.42, 0.17, '#ff6a2e', -0.1);
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-1.14, -1.56, 0.5, 0.32, 0.1);
  c.roundRect(-0.52, -1.5, 0.52, 0.32, 0.1);
  c.fill();
  c.fillRect(-0.8, -1.44, 1.1, 0.08);
  c.restore();
}
