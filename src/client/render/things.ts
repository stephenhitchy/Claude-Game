import { type Placed, type ThingKind } from '../../shared/sim/chaos/things.ts';
import { GRUDGES } from '../../shared/sim/chaos/goose.ts';
import { weapon } from '../../shared/sim/chaos/weapons.ts';
import { drawDuck, drawWeapon } from './gear.ts';
import { type Ctx, INK, isoX, isoY, PAL, Pen, shade, withAlpha, Z } from './iso.ts';
import { Rig } from './rig.ts';
import { drawChute } from './showtime.ts';

const TAU = Math.PI * 2;
export interface Look {
  x: number;
  y: number;
  z: number;
  a: number;
  broken: boolean;
  dented: boolean;
  thrown: boolean;
  giant: boolean;
  fuse: number;
  vx?: number;
  vy?: number;
  /** Which of several things it is up to. */
  mode?: number;
}

const ink = (c: Ctx, w = 0.05) => {
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineJoin = c.lineCap = 'round';
};
const blob = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke = true) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (stroke) c.stroke();
};

/** Soft contact shadow; it shrinks as the thing rises. */
export function shadowAt(c: Ctx, x: number, y: number, z: number, r: number, strength = 0.42): void {
  const k = 1 / (1 + z * 0.16);
  c.fillStyle = `rgba(17,25,54,${strength * k})`;
  c.beginPath();
  c.ellipse(isoX(x, y), isoY(x, y), r * 1.35 * k, r * 0.68 * k, 0, 0, TAU);
  c.fill();
}

/* ---------- vehicles ---------- */

export function drawCar(c: Ctx, l: Look, paint: string, taxi: boolean, t: number): void {
  const jolt = l.fuse > 0 ? Math.sin(t * 60) * 0.03 : 0;
  c.save();
  shadowAt(c, l.x, l.y, l.z, 1.05, 0.5);
  const g = new Rig(c, l.x, l.y, l.z + jolt, l.a, l.z > 0.2 ? Math.sin(t * 7) * 0.25 : 0);
  const body = l.broken ? '#39405f' : paint;
  const L = 1.25;
  const W = 0.6;
  // Far wheels first, then the body, then whatever faces us.
  g.box('#1a2347', -L + 0.12, L - 0.12, -W + 0.08, W - 0.08, 0.1, 0.24);
  const sag = l.broken ? 0.1 : 0;
  g.box(body, -L, L, -W, W, 0.2 - sag, 0.64 - sag);
  if (l.dented && !l.broken) {
    g.quad(shade(paint, -0.3), [0.35, -0.3, 0.645], [1.05, -0.2, 0.645], [0.9, 0.35, 0.645], [0.4, 0.2, 0.645]);
  }
  if (taxi && !l.broken) {
    for (const [side, w] of [['left', -W - 0.005], ['right', W + 0.005]] as const) {
      for (let i = 0; i < 12; i++) g.panel(i % 2 ? '#fff' : INK, side, w, -1.1 + i * 0.185, -1.1 + (i + 1) * 0.185, 0.45, 0.53);
    }
  }
  g.box(l.broken ? '#2b314c' : body, -0.78, 0.6, -W + 0.09, W - 0.09, 0.64 - sag, 1.06 - sag * 2.4);
  if (!l.broken) {
    const glass = l.dented ? '#8fa6d6' : '#24326a';
    g.panel(glass, 'right', W - 0.085, -0.68, -0.14, 0.7, 0.98);
    g.panel(glass, 'right', W - 0.085, -0.04, 0.5, 0.7, 0.98);
    g.panel(glass, 'left', -W + 0.085, -0.68, -0.14, 0.7, 0.98);
    g.panel(glass, 'left', -W + 0.085, -0.04, 0.5, 0.7, 0.98);
    g.panel(glass, 'front', 0.605, -0.4, 0.4, 0.7, 0.99);
    g.panel(glass, 'back', -0.785, -0.4, 0.4, 0.7, 0.99);
    g.panel('#fff6cf', 'front', L + 0.005, -0.5, -0.24, 0.36, 0.54);
    g.panel('#fff6cf', 'front', L + 0.005, 0.24, 0.5, 0.36, 0.54);
    g.panel('#ff4a4a', 'back', -L - 0.005, -0.5, -0.24, 0.36, 0.54);
    g.panel('#ff4a4a', 'back', -L - 0.005, 0.24, 0.5, 0.36, 0.54);
    if (taxi) g.box('#fff3c9', -0.3, 0.12, -0.2, 0.2, 1.06, 1.23, '#fffbe8');
  }
  for (const wl of [-0.76, 0.76]) {
    g.wheel(wl, W, l.broken ? 0.17 : 0.22);
    g.wheel(wl, -W, l.broken ? 0.17 : 0.22);
  }
  c.restore();
}

/** The Nest Egg bank's van. `full` is how much is left in it, 0 to 100, or null while hitting it is pointless. */
export function drawVan(c: Ctx, l: Look, t: number, full: number | null): void {
  c.save();
  const [bx, by] = [isoX(l.x, l.y), isoY(l.x, l.y)];
  c.fillStyle = 'rgba(17,25,54,.5)';
  c.beginPath();
  c.ellipse(bx, by, 2.2, 1.1, 0.3, 0, TAU);
  c.fill();
  const g = new Rig(c, l.x, l.y, full === null ? 0 : Math.abs(Math.sin(t * 23)) * 0.015, l.a, 0);
  const [mint, green, gold] = ['#7fe0bd', '#1b6650', '#ffc93c'];
  g.box('#1a2347', -1.4, 1.4, -0.62, 0.62, 0.1, 0.3);
  g.box(mint, 0.55, 1.55, -0.7, 0.7, 0.26, 0.95);
  g.box('#24326a', 0.5, 1.2, -0.62, 0.62, 0.95, 1.3);
  g.box(mint, 0.45, 1.22, -0.64, 0.64, 1.3, 1.42);
  g.box('#ffb02e', 0.85, 1.0, -0.35, 0.35, 1.42, 1.54, Math.sin(t * 9) > 0 ? '#fff3c9' : '#ffb02e');
  g.box(mint, -1.5, 0.6, -0.72, 0.72, 0.26, 1.6);
  for (const [side, w] of [['left', -0.725], ['right', 0.725]] as const) {
    g.panel(green, side, w, -1.5, 0.6, 0.28, 0.5);
    g.panel(gold, side, w, -1.5, 0.6, 0.56, 0.63);
    g.panel(green, side, w, -1.2, 0.3, 0.86, 1.28);
    // Too small for the name at this size. Everybody knows whose van it is.
    for (let i = 0; i < 7; i++) if (i !== 4) g.panel(gold, side, w * 1.005, -1.08 + i * 0.18, -0.97 + i * 0.18, 0.95, 1.19);
  }
  for (const u of [-0.42, 0.42]) {
    g.panel('#fff6cf', 'front', 1.555, u - 0.14, u + 0.14, 0.5, 0.74);
    g.panel(l.broken ? '#ffcf5a' : '#66cba8', 'back', -1.505, u - 0.28, u + 0.28, 0.5, 1.45);
  }
  for (const wl of [-1.0, 1.02]) {
    g.wheel(wl, 0.72, 0.28);
    g.wheel(wl, -0.72, 0.28);
  }
  const back = Math.cos(l.a) > 0 ? -0.44 : 0.44;
  const [ex, ey] = [isoX(l.x + back, l.y), isoY(l.x + back, l.y, 1.62)];
  ink(c, 0.06);
  if (l.broken) blob(c, ex, ey - 0.16, 0.34, 0.26, gold);
  else blob(c, ex, ey - 0.42, 0.36, 0.5, gold);
  blob(c, ex, ey, 0.52, 0.24, '#a8713f');
  if (full !== null) {
    const y = ey - 1.35;
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(bx - 0.95, y, 1.9, 0.3, 0.15);
    c.fill();
    c.fillStyle = gold;
    c.beginPath();
    c.roundRect(bx - 0.88, y + 0.07, Math.max(0.16, (1.76 * full) / 100), 0.16, 0.08);
    c.fill();
  }
  c.restore();
}

/* ---------- loose things, drawn fresh each frame ---------- */

/** Everything here is drawn around the centre of the object, upright at a = 0. */
export function drawLoose(c: Ctx, kind: ThingKind, l: Look, t: number): void {
  const px = isoX(l.x, l.y);
  const py = isoY(l.x, l.y, l.z);
  if (kind === 'taxi') return drawCar(c, l, '#ffbe2e', true, t);
  const spin = l.z > 0.08 || l.thrown;
  c.save();
  // A sign lying flat needs no shadow. One on its way down is a warning.
  if (kind !== 'sign' || l.z > 0.15) shadowAt(c, l.x, l.y, l.z, kind === 'fridge' || kind === 'sign' ? 0.8 : kind === 'table' ? 0.6 : 0.36);
  c.translate(px, py);
  ink(c);
  switch (kind) {
    case 'trash': {
      c.translate(0, -0.42);
      if (spin) c.rotate(l.a);
      c.fillStyle = l.dented ? '#7583ad' : '#93a1cc';
      c.beginPath();
      c.moveTo(-0.3, -0.36);
      c.lineTo(l.dented ? -0.16 : -0.25, 0.1);
      c.lineTo(-0.24, 0.38);
      c.quadraticCurveTo(0, 0.48, 0.24, 0.38);
      c.lineTo(0.3, -0.36);
      c.closePath();
      c.fill();
      c.stroke();
      c.lineWidth = 0.035;
      c.beginPath();
      for (const x of [-0.13, 0, 0.13]) {
        c.moveTo(x, -0.26);
        c.lineTo(x * 0.85, 0.36);
      }
      c.stroke();
      ink(c);
      blob(c, 0, -0.38, 0.33, 0.11, '#c9d3f2');
      blob(c, 0, -0.46, 0.09, 0.05, '#93a1cc');
      break;
    }
    case 'mailbox': {
      c.translate(0, -0.55);
      if (spin) c.rotate(l.a);
      c.fillStyle = '#24326a';
      c.fillRect(-0.24, 0.3, 0.09, 0.25);
      c.fillRect(0.15, 0.3, 0.09, 0.25);
      c.fillStyle = l.dented ? '#2a62b8' : '#3a7de0';
      c.beginPath();
      c.moveTo(-0.32, 0.36);
      c.lineTo(-0.32, -0.2);
      c.bezierCurveTo(-0.32, -0.62, 0.32, -0.62, 0.32, -0.2);
      c.lineTo(0.32, 0.36);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.fillRect(-0.2, -0.24, 0.4, 0.08);
      c.fillStyle = '#fff';
      if (l.dented) c.fillRect(-0.08, -0.36, 0.26, 0.17);
      c.beginPath();
      c.roundRect(-0.15, 0.02, 0.3, 0.17, 0.03);
      c.fill();
      break;
    }
    case 'table': {
      c.translate(0, -0.45);
      if (spin) c.rotate(l.a);
      c.lineWidth = 0.09;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 0.38);
      c.moveTo(-0.2, 0.46);
      c.lineTo(0, 0.36);
      c.lineTo(0.2, 0.46);
      c.stroke();
      ink(c);
      blob(c, 0, 0.04, 0.55, 0.26, '#b8402c');
      blob(c, 0, -0.02, 0.55, 0.26, '#fff3e0');
      c.save();
      c.clip();
      c.strokeStyle = '#e8604a';
      c.lineWidth = 0.07;
      for (let i = -4; i < 5; i++) {
        c.beginPath();
        c.moveTo(i * 0.16, -0.4);
        c.lineTo(i * 0.16 + 0.1, 0.4);
        c.moveTo(-0.7, i * 0.1);
        c.lineTo(0.7, i * 0.1);
        c.stroke();
      }
      c.restore();
      if (!spin) {
        ink(c, 0.035);
        blob(c, -0.12, -0.08, 0.1, 0.05, '#ffd35c');
        c.fillStyle = '#c22f66';
        c.fillRect(0.14, -0.24, 0.08, 0.18);
        c.strokeRect(0.14, -0.24, 0.08, 0.18);
      }
      break;
    }
    case 'cone':
      c.translate(0, -0.3);
      if (spin) c.rotate(l.a);
      c.fillStyle = '#e2541b';
      c.beginPath();
      c.roundRect(-0.28, 0.2, 0.56, 0.12, 0.05);
      c.fill();
      c.stroke();
      c.fillStyle = '#ff7a2b';
      c.beginPath();
      c.moveTo(-0.19, 0.2);
      c.lineTo(-0.05, -0.4);
      c.lineTo(0.05, -0.4);
      c.lineTo(0.19, 0.2);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = '#fff';
      c.fillRect(-0.3, -0.12, 0.6, 0.14);
      c.restore();
      c.stroke();
      break;
    case 'tire':
      c.translate(0, -0.34);
      c.rotate(l.a);
      blob(c, 0, 0, 0.34, 0.34, '#1c2547');
      blob(c, 0, 0, 0.17, 0.17, '#b9c3e6');
      c.fillStyle = '#5a6794';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(Math.cos((i * TAU) / 5) * 0.1, Math.sin((i * TAU) / 5) * 0.1, 0.025, 0, TAU);
        c.fill();
      }
      c.strokeStyle = '#4a5684';
      c.lineWidth = 0.03;
      for (let i = 0; i < 10; i++) {
        c.beginPath();
        c.moveTo(Math.cos(i * 0.628) * 0.25, Math.sin(i * 0.628) * 0.25);
        c.lineTo(Math.cos(i * 0.628) * 0.32, Math.sin(i * 0.628) * 0.32);
        c.stroke();
      }
      break;
    case 'can': {
      c.translate(0, -0.16);
      c.rotate(l.a);
      const col = ['#ff5d8f', '#3fd9ae', '#4fb0ff', '#ffb22e'][Math.abs(Math.round(l.x * 7 + l.y * 3)) % 4]!;
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(-0.1, -0.16, 0.2, 0.32, 0.04);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.fillRect(-0.09, -0.04, 0.18, 0.07);
      break;
    }
    case 'fridge': {
      c.translate(0, -0.85);
      if (l.z > 0.1) c.rotate(Math.sin(t * 5) * 0.16);
      c.fillStyle = shade('#e9eeff', -0.24);
      c.beginPath();
      c.moveTo(0.36, -0.78);
      c.lineTo(0.58, -0.92);
      c.lineTo(0.58, 0.6);
      c.lineTo(0.36, 0.82);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#e9eeff';
      c.beginPath();
      c.roundRect(-0.52, -0.8, 0.9, 1.62, 0.08);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-0.52, -0.24);
      c.lineTo(0.38, -0.24);
      c.stroke();
      c.lineWidth = 0.08;
      c.beginPath();
      c.moveTo(0.24, -0.62);
      c.lineTo(0.24, -0.4);
      c.moveTo(0.24, -0.08);
      c.lineTo(0.24, 0.3);
      c.stroke();
      c.fillStyle = PAL.lamp;
      c.fillRect(-0.38, -0.12, 0.2, 0.22);
      c.fillStyle = PAL.rose;
      c.fillRect(-0.16, 0.02, 0.18, 0.16);
      if (l.dented) {
        ink(c, 0.04);
        c.beginPath();
        c.moveTo(-0.4, 0.4);
        c.lineTo(-0.2, 0.5);
        c.lineTo(-0.3, 0.66);
        c.stroke();
      }
      break;
    }
    case 'peel':
      c.translate(0, -0.06);
      c.fillStyle = '#ffd23f';
      for (const a of [-2.6, -0.5, 0.9, 2.2]) {
        c.beginPath();
        c.moveTo(0, -0.12);
        c.quadraticCurveTo(Math.cos(a) * 0.25 - 0.05, Math.sin(a) * 0.1 - 0.16, Math.cos(a) * 0.36, Math.sin(a) * 0.16 + 0.02);
        c.quadraticCurveTo(Math.cos(a) * 0.2, Math.sin(a) * 0.1 + 0.06, 0, 0);
        c.closePath();
        c.fill();
        c.stroke();
      }
      blob(c, 0, -0.1, 0.06, 0.06, '#8a6a2a');
      break;
    case 'egg':
      c.translate(0, -0.3);
      if (spin) c.rotate(l.a);
      blob(c, 0, 0, 0.23, 0.31, '#fff6e2');
      for (const [x, y] of [[-0.08, -0.1], [0.09, 0.02], [-0.02, 0.15]] as const) blob(c, x, y, 0.05, 0.045, '#8fb6a8', false);
      break;
    case 'pigeon': {
      const step = Math.sin(t * 6.5 + l.x * 2);
      c.translate(0, -0.34 - Math.max(0, step) * 0.06);
      if (spin) c.rotate(l.a);
      c.scale(Math.cos(l.a + Math.PI / 4) < 0 ? -1.1 : 1.1, 1.1);
      c.rotate(step * 0.13);
      c.strokeStyle = '#d9705a';
      c.lineWidth = 0.05;
      for (const x of [-0.08, 0.08]) {
        c.beginPath();
        c.moveTo(x, 0.15);
        c.lineTo(x + step * x, 0.34);
        c.stroke();
      }
      c.strokeStyle = '#131c38';
      blob(c, -0.34, 0.06, 0.18, 0.08, '#3a4060');
      blob(c, 0, 0, 0.29, 0.22, '#8b93ad');
      blob(c, 0.17, -0.17, 0.13, 0.15, '#4f8f76');
      blob(c, 0.23, -0.34, 0.14, 0.13, '#8b93ad');
      blob(c, -0.06, 0.02, 0.2, 0.11, '#5c6480');
      c.fillStyle = '#d8b04a';
      c.beginPath();
      c.moveTo(0.35, -0.36);
      c.lineTo(0.52, -0.28);
      c.lineTo(0.34, -0.26);
      c.fill();
      blob(c, 0.27, -0.38, 0.055, 0.055, '#b9ff5a');
      break;
    }
    case 'parcel':
      if (l.z > 0.5) drawChute(c, t, false);
      c.translate(0, -0.7);
      c.fillStyle = '#e8433c';
      c.lineWidth = 0.1;
      c.strokeStyle = '#131c38';
      c.beginPath();
      c.roundRect(-0.85, -0.7, 1.7, 1.45, 0.12);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffd45c';
      for (const y of [-0.7, 0.55]) c.fillRect(-0.8, y + 0.02, 1.6, 0.18);
      for (const x of [-0.82, 0.62]) c.fillRect(x, -0.66, 0.2, 1.36);
      blob(c, 0, 0.02, 0.4, 0.4, '#fff6e2');
      c.fillStyle = '#ff4f86';
      c.beginPath();
      c.moveTo(0, 0.27);
      c.bezierCurveTo(-0.5, -0.05, -0.2, -0.32, 0, -0.1);
      c.bezierCurveTo(0.2, -0.32, 0.5, -0.05, 0, 0.27);
      c.fill();
      break;
    case 'raccoon': {
      const run = Math.sin(t * 24);
      c.translate(0, -0.26 - Math.abs(run) * 0.06);
      if (spin) c.rotate(l.a);
      const f = Math.cos(l.a + Math.PI / 4) < 0 ? -1 : 1;
      c.scale(f, 1);
      c.lineWidth = 0.05;
      // Striped tail
      for (let i = 4; i >= 0; i--) blob(c, -0.34 - i * 0.075, -0.06 - i * 0.055 + run * 0.02 * i, 0.1, 0.09, i % 2 ? '#2b3353' : '#9aa3bd', i > 3);
      for (const [x, k] of [[-0.18, 1], [0.12, -1]] as const) {
        c.fillStyle = '#2b3353';
        c.beginPath();
        c.ellipse(x + run * k * 0.08, 0.2, 0.06, 0.09, 0, 0, TAU);
        c.fill();
      }
      blob(c, -0.06, 0, 0.32, 0.22, '#7f8aa8');
      blob(c, 0.28, -0.12, 0.2, 0.18, '#aab3cc');
      blob(c, 0.18, -0.29, 0.06, 0.07, '#7f8aa8');
      blob(c, 0.38, -0.28, 0.06, 0.07, '#7f8aa8');
      c.fillStyle = '#2b3353';
      c.beginPath();
      c.ellipse(0.29, -0.14, 0.18, 0.07, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(0.23, -0.15, 0.045, 0, TAU);
      c.arc(0.37, -0.15, 0.045, 0, TAU);
      c.fill();
      c.fillStyle = '#e0343f';
      c.beginPath();
      c.arc(0.24, -0.15, 0.022, 0, TAU);
      c.arc(0.38, -0.15, 0.022, 0, TAU);
      c.fill();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(0.46, -0.07, 0.035, 0, TAU);
      c.fill();
      break;
    }
    case 'duck': {
      const live = l.fuse > 0;
      const s = l.giant ? 1.7 : 1.15;
      const f = Math.cos(l.a + Math.PI / 4) < 0 ? -1 : 1;
      if (!live) lift(c, t, 0.34);
      else if (l.fuse < 0.9) ring(c, l.fuse);
      c.translate(0, -0.3 * s);
      c.scale(f, 1);
      if (spin) c.rotate(l.a * 0.5);
      else c.rotate(Math.sin(t * 9) * (live ? 0.14 : 0.03));
      drawDuck(c, 0, 0, s, t, live ? Math.max(0.12, 1 - l.fuse / 2.1) : 0);
      break;
    }
    case 'barrel':
      c.translate(0, -0.42);
      if (spin) c.rotate(l.a);
      c.beginPath();
      c.moveTo(-0.3, -0.42);
      c.quadraticCurveTo(-0.5, 0, -0.3, 0.38);
      c.quadraticCurveTo(0, 0.52, 0.3, 0.38);
      c.quadraticCurveTo(0.5, 0, 0.3, -0.42);
      c.closePath();
      c.fillStyle = '#a0643a';
      c.fill();
      c.stroke();
      c.strokeStyle = '#5a6080';
      c.lineWidth = 0.09;
      for (const [y, w] of [[-0.24, 0.37], [0.24, 0.37]] as const) {
        c.beginPath();
        c.moveTo(-w, y);
        c.quadraticCurveTo(0, y + 0.14, w, y);
        c.stroke();
      }
      ink(c);
      blob(c, 0, -0.42, 0.3, 0.11, '#c98a50');
      c.beginPath();
      c.moveTo(0, -0.18);
      c.lineTo(0.19, 0.16);
      c.lineTo(-0.19, 0.16);
      c.closePath();
      c.fillStyle = '#ffcf4a';
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.fillRect(-0.025, -0.07, 0.05, 0.12);
      c.fillRect(-0.025, 0.08, 0.05, 0.05);
      break;
    case 'rock':
      c.translate(0, -0.34);
      if (spin) c.rotate(l.a);
      c.beginPath();
      for (const [i, [x, y]] of ([[-0.48, 0.1], [-0.36, -0.32], [0.02, -0.46], [0.4, -0.26], [0.5, 0.14], [0.2, 0.36], [-0.28, 0.36]] as const).entries()) i ? c.lineTo(x, y) : c.moveTo(x, y);
      c.closePath();
      c.fillStyle = '#7a5a50';
      c.fill();
      c.stroke();
      blob(c, -0.08, -0.2, 0.2, 0.1, '#9a7868', false);
      blob(c, 0.22, 0.1, 0.07, 0.07, '#ffcf4a', false);
      break;
    case 'crate':
      c.translate(0, -0.45);
      if (l.z > 0.3) c.rotate(Math.sin(t * 6) * 0.1);
      c.fillStyle = '#c98a50';
      c.beginPath();
      c.roundRect(-0.52, -0.5, 1.04, 1, 0.06);
      c.fill();
      c.stroke();
      c.strokeStyle = '#8a5a30';
      c.lineWidth = 0.1;
      c.strokeRect(-0.42, -0.4, 0.84, 0.8);
      c.beginPath();
      c.moveTo(-0.42, -0.4);
      c.lineTo(0.42, 0.4);
      c.stroke();
      c.fillStyle = '#ff5d98';
      c.fillRect(-0.09, -0.5, 0.18, 1);
      c.font = '700 .42px "Fira Sans", sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.fillText('!', 0, 0.16);
      break;
    case 'lid':
      c.translate(0, -0.06);
      c.scale(1, l.z > 0.1 ? 0.35 + 0.5 * Math.abs(Math.sin(l.a + t * 9)) : 0.5);
      blob(c, 0, 0.06, 0.46, 0.46, '#2b3353');
      blob(c, 0, 0, 0.46, 0.46, '#7f8aa8');
      c.strokeStyle = '#4a5684';
      c.lineWidth = 0.05;
      for (const r of [0.14, 0.28]) {
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      }
      break;
    case 'boot':
      c.translate(0, -0.22);
      if (spin) c.rotate(l.a);
      c.fillStyle = '#7a4738';
      c.beginPath();
      c.moveTo(-0.2, -0.24);
      c.lineTo(0.04, -0.24);
      c.lineTo(0.06, 0.02);
      c.quadraticCurveTo(0.34, 0.04, 0.33, 0.2);
      c.lineTo(-0.2, 0.2);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.fillRect(-0.21, 0.16, 0.55, 0.07);
      break;
    case 'pot':
      c.translate(0, -0.24);
      if (spin) c.rotate(l.a);
      c.fillStyle = '#2f9a6c';
      for (const x of [-0.13, 0, 0.13]) blob(c, x, -0.3 - Math.abs(x) * -0.4, 0.12, 0.17, '#3fb980');
      blob(c, 0, -0.44, 0.1, 0.1, '#ff5d98');
      c.fillStyle = '#d9693a';
      c.beginPath();
      c.moveTo(-0.24, -0.14);
      c.lineTo(0.24, -0.14);
      c.lineTo(0.16, 0.22);
      c.lineTo(-0.16, 0.22);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    case 'toaster':
      c.translate(0, -0.2);
      if (spin) c.rotate(l.a);
      c.fillStyle = '#e8a83a';
      c.fillRect(-0.15, -0.3, 0.3, 0.16);
      c.strokeRect(-0.15, -0.3, 0.3, 0.16);
      c.fillStyle = '#cfd8f5';
      c.beginPath();
      c.roundRect(-0.3, -0.19, 0.6, 0.38, 0.1);
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.fillRect(0.2, -0.08, 0.05, 0.14);
      break;
    case 'piano':
      c.translate(0, -0.6);
      if (l.z > 0.1) c.rotate(Math.sin(t * 4) * 0.14);
      c.fillStyle = '#3a2434';
      c.beginPath();
      c.roundRect(-0.85, -0.65, 1.7, 1.2, 0.06);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.fillRect(-0.74, 0, 1.48, 0.17);
      c.fillStyle = INK;
      for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(-0.68 + i * 0.12, 0, 0.055, 0.1);
      break;
    case 'umbrella':
    case 'trolley':
    case 'chair':
    case 'label':
    case 'goose':
    case 'plunger':
    case 'soda':
    case 'mic':
    case 'disco':
    case 'balloons':
    case 'eyes':
    case 'drink':
    case 'maul':
    case 'lance':
    case 'comet':
    case 'sniper':
    case 'gunship':
    case 'zerohour':
    case 'bow':
    case 'veil':
    case 'magnum':
    case 'graviton':
    case 'aurum':
    case 'aegis':
    case 'piston':
    case 'hive':
    case 'pan':
    case 'bat':
    case 'button': {
      if (l.thrown) {
        c.translate(0, -0.2);
        c.rotate(t * 26 + l.a);
        c.translate(-0.45, 0);
      } else if (l.z > 0.08) {
        c.rotate(l.a);
        c.translate(-0.4, 0);
      } else {
        const odd = weapon(kind).category === 'questionable';
        lift(c, t, odd ? 0.36 : 0.45, odd);
        c.translate(-0.42, -0.42 - Math.sin(t * 3) * 0.05);
        c.rotate(-0.35);
      }
      const s = l.giant ? 1.5 : 1.12;
      c.scale(s, s);
      drawWeapon(c, kind, t);
      break;
    }
    case 'swivel':
      c.translate(0, -0.6);
      c.scale(Math.cos(l.a) < 0 ? -1.6 : 1.6, 1.6);
      if (l.z > 0.1) c.rotate(Math.sin(t * 5) * 0.2);
      c.translate(-0.34, 0);
      drawWeapon(c, 'chair', t);
      break;
    case 'honker': {
      const sign = GRUDGES[l.mode ?? 0]?.sign;
      const go = Math.hypot(l.vx ?? 0, l.vy ?? 0);
      c.translate(0, -0.55 - Math.abs(Math.sin(t * 14)) * 0.07 * Math.min(1, go));
      if (sign) {
        c.save();
        c.translate(0, -1.05);
        c.font = '400 0.3px Anton, Impact, sans-serif';
        const w = c.measureText(sign).width + 0.24;
        c.fillStyle = '#fff3d6';
        c.beginPath();
        c.roundRect(-w / 2, -0.24, w, 0.44, 0.07);
        c.fill();
        c.stroke();
        c.fillStyle = GRUDGES[l.mode ?? 0]?.id === 'you' ? '#e0243f' : INK;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(sign, 0, 0);
        c.restore();
      }
      const s = l.giant ? 1.9 : 1.35;
      c.scale(Math.cos(l.a) - Math.sin(l.a) < 0 ? -s : s, s);
      c.rotate(Math.sin(t * 14) * 0.1 * Math.min(1, go));
      c.translate(-0.3, 0);
      drawWeapon(c, 'goose', t);
      break;
    }
    case 'basket':
      c.translate(0, -0.66);
      c.scale(Math.cos(l.a) < 0 ? -1.75 : 1.75, 1.75);
      if (l.z > 0.1) c.rotate(Math.sin(t * 5) * 0.12);
      c.translate(-0.34, 0);
      drawWeapon(c, 'trolley', t);
      break;
    case 'loo':
      c.translate(0, -0.95);
      if (l.z > 0.1) c.rotate(Math.sin(t * 4) * 0.12);
      c.fillStyle = '#3f7fe0';
      c.beginPath();
      c.roundRect(-0.48, -0.86, 0.96, 1.8, 0.06);
      c.fill();
      c.stroke();
      c.fillStyle = '#e8edff';
      c.fillRect(-0.52, -0.98, 1.04, 0.16);
      c.fillStyle = '#79b6ff';
      c.fillRect(-0.3, -0.62, 0.62, 1.46);
      c.fillStyle = '#ff2f4a';
      c.fillRect(0.1, -0.2, 0.16, 0.08);
      break;
    case 'sign':
      c.translate(0, -0.3);
      c.rotate(l.z > 0.1 ? Math.sin(t * 8) * 0.3 : 0.12);
      signBoard(c, 0.72, '', true);
      break;
    default:
      blob(c, 0, -0.2, 0.2, 0.2, '#c9d3f2');
  }
  c.restore();
}

/** Pickups hover over a pool of light. Questionable ones glow the wrong colour. */
function lift(c: Ctx, t: number, r: number, odd = false): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  const col = odd ? '#a47dff' : PAL.lamp;
  const k = 0.55 + 0.2 * Math.sin(t * 4);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
  g.addColorStop(0, withAlpha(col, 0.7 * k));
  g.addColorStop(1, withAlpha(col, 0));
  c.scale(1, 0.5);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r * 1.9, 0, TAU);
  c.fill();
  c.restore();
  if (!odd) return;
  // Warning tape, so nobody can say they were not told.
  c.save();
  c.scale(1, 0.5);
  c.lineWidth = 0.09;
  c.setLineDash([0.18, 0.14]);
  c.lineDashOffset = -t * 0.5;
  c.strokeStyle = '#ffd23f';
  c.beginPath();
  c.arc(0, 0, r * 1.6, 0, TAU);
  c.stroke();
  c.restore();
}
/** The last second of a fuse shows where not to stand. */
function ring(c: Ctx, fuse: number): void {
  c.save();
  c.scale(1, 0.5);
  c.strokeStyle = withAlpha('#ff5d3f', 0.75);
  c.lineWidth = 0.1;
  c.beginPath();
  c.arc(0, 0, 2.7 * Math.SQRT2 * (1 - fuse * 0.35), 0, TAU);
  c.stroke();
  c.restore();
}

function signBoard(c: Ctx, w: number, text: string, dead: boolean): void {
  ink(c, 0.06);
  c.fillStyle = '#1a2450';
  c.beginPath();
  c.roundRect(-w, -0.3, w * 2, 0.6, 0.08);
  c.fill();
  c.stroke();
  c.strokeStyle = dead ? '#4a5684' : PAL.lamp;
  c.lineWidth = 0.045;
  c.strokeRect(-w + 0.09, -0.21, w * 2 - 0.18, 0.42);
  if (!text) {
    // Fallen: a few tubes left, none of them helpful.
    c.strokeStyle = '#6b78ab';
    c.lineWidth = 0.06;
    c.beginPath();
    c.moveTo(-0.45, 0.1);
    c.lineTo(-0.45, -0.1);
    c.lineTo(-0.25, 0);
    c.moveTo(0, 0.1);
    c.lineTo(0.1, -0.1);
    c.moveTo(0.35, -0.08);
    c.lineTo(0.5, 0.1);
    c.stroke();
  }
}

/** Signs on their brackets, swinging a little. Drawn live so they can flicker. */
export function drawHanging(c: Ctx, p: Placed, t: number, dented: boolean): void {
  const pen = new Pen(c);
  const z = p.z ?? 1.9;
  const on = !(dented && Math.sin(t * 31 + p.x) > 0.1);
  const color = p.text === 'PIZZA' ? '#ff7a4d' : p.text === 'SING' ? PAL.sky2 : PAL.lamp;
  const draw = (k: Ctx) => {
    k.rotate(Math.sin(t * 1.3 + p.x * 2) * 0.025 * (dented ? 4 : 1));
    k.translate(0, 0.3);
    signBoard(k, 0.74, p.text ?? '', !on);
    k.save();
    k.scale(1 / 50, 1 / 60);
    k.font = '21px Anton, Impact, sans-serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    if (on) {
      k.lineWidth = 7;
      k.lineJoin = 'round';
      k.strokeStyle = withAlpha(color, 0.3);
      k.strokeText(p.text ?? '', 0, 1);
    }
    k.fillStyle = on ? color : '#5a6794';
    k.fillText(p.text ?? '', 0, 1);
    k.restore();
  };
  c.strokeStyle = '#2a3768';
  c.lineWidth = 0.09;
  c.lineCap = 'round';
  // Bracket from the wall to the board
  const [wx, wy] = p.wall === 'x' ? [0, p.y] : [p.x, 0];
  c.beginPath();
  c.moveTo(isoX(wx, wy), isoY(wx, wy, z + 0.72));
  c.lineTo(isoX(p.x, p.y), isoY(p.x, p.y, z + 0.62));
  c.stroke();
  if (p.wall === 'x') pen.onRight(p.x, p.y, z + 0.6, draw);
  else pen.onLeft(p.x, p.y, z + 0.6, draw);
}

/* ---------- fixed things, painted once per state ---------- */

type Paint = (p: Pen, c: Ctx, x: number, y: number) => void;
const rubble = (p: Pen, c: Ctx, x: number, y: number, w: number, d: number, cols: readonly string[]) => {
  p.onGround(x, y, 0, (k) => {
    k.fillStyle = 'rgba(17,25,54,.35)';
    k.beginPath();
    k.ellipse(0, 0, w * 0.62, d * 0.75, 0, 0, TAU);
    k.fill();
  });
  for (let i = 0; i < 15; i++) {
    // Fixed scatter from the position, so everyone sees the same mess.
    const h = Math.sin((x * 12.9 + y * 78.2 + i * 37.7) * 43.7) * 0.5 + 0.5;
    const g = Math.sin((x * 39.3 + y * 11.1 + i * 91.3) * 27.3) * 0.5 + 0.5;
    const s = 0.12 + h * 0.2;
    p.box(cols[i % cols.length]!, x + (h - 0.5) * w * 1.15, y + (g - 0.5) * d * 1.3, 0, s, s * (0.6 + g), 0.05 + g * 0.13);
  }
  void c;
};

/** How each fixed thing looks once it is broken. Intact versions reuse city.ts. */
export const BROKEN: Partial<Record<ThingKind, Paint>> = {
  planter: (p, c, x, y) => {
    rubble(p, c, x, y, 2, 0.9, ['#8a5b46', '#6b4334', '#1e7d6b', '#4a3040', '#35b394']);
    for (const [dx, dy] of [[-0.5, 0.2], [0.4, -0.2], [0.1, 0.4]] as const) {
      c.fillStyle = '#279a7f';
      c.beginPath();
      c.ellipse(isoX(x + dx, y + dy), isoY(x + dx, y + dy, 0.1), 0.26, 0.15, 0, 0, TAU);
      c.fill();
    }
  },
  newsstand: (p, c, x, y) => {
    rubble(p, c, x, y, 1.6, 1.6, ['#2f7f78', '#ffc857', '#fff3e0', '#22625c']);
    for (let i = 0; i < 9; i++) {
      p.onGround(x + Math.sin(i * 5.1) * 1, y + Math.cos(i * 3.7) * 1, 0.02, (k) => {
        k.rotate(i * 1.3);
        k.fillStyle = ['#fff', '#ff9ebd', '#c9d5ff'][i % 3]!;
        k.fillRect(-0.16, -0.11, 0.32, 0.22);
        k.fillStyle = 'rgba(19,28,56,.4)';
        k.fillRect(-0.12, -0.06, 0.24, 0.03);
        k.fillRect(-0.12, 0.01, 0.18, 0.03);
      });
    }
  },
  bench: (p, c, x, y) => rubble(p, c, x, y, 2.1, 1, ['#c98a4d', '#b8763f', '#2a3768']),
  hydrant: (p, _c, x, y) => {
    p.box('#a82f20', x - 0.17, y - 0.17, 0, 0.34, 0.34, 0.16);
    p.box('#d8402c', x + 0.4, y + 0.3, 0, 0.26, 0.2, 0.16);
  },
  lamp: (p, c, x, y) => {
    p.box('#33427c', x - 0.14, y - 0.14, 0, 0.28, 0.28, 0.24);
    // Bent double, light out.
    c.strokeStyle = '#3d4e8f';
    c.lineWidth = 0.15;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(isoX(x, y), isoY(x, y, 0.2));
    c.quadraticCurveTo(isoX(x, y), isoY(x, y, 2.5), isoX(x + 1, y - 0.1), isoY(x + 1, y - 0.1, 1.15));
    c.stroke();
    const hx = isoX(x + 1, y - 0.1);
    const hy = isoY(x + 1, y - 0.1, 1.05);
    c.save();
    c.translate(hx, hy);
    c.rotate(0.9);
    c.fillStyle = '#5a6794';
    c.fillRect(-0.18, -0.14, 0.36, 0.34);
    c.fillStyle = '#33427c';
    c.fillRect(-0.24, -0.2, 0.48, 0.09);
    c.restore();
  },
  vending: (p, c, x, y) => {
    vendingBox(p, x, y, true);
    void c;
  },
};

function vendingBox(p: Pen, x: number, y: number, broken: boolean): void {
  const [w, d] = [0.95, 0.8];
  const x0 = x - w / 2;
  const y0 = y - d / 2;
  const wallX = x < 1;
  p.ground('rgba(17,25,54,.38)', x0 - 0.08, y0, w + 0.25, d + 0.2);
  p.box(broken ? '#7d3550' : '#d93a63', x0, y0, 0, w, d, 1.8);
  const front = (k: Ctx, len: number) => {
    k.fillStyle = INK;
    k.fillRect(0.1, 0.14, len - 0.36, 1.12);
    k.fillStyle = broken ? '#2b3563' : '#bfe4ff';
    k.fillRect(0.14, 0.18, len - 0.44, 1.04);
    if (broken) {
      k.strokeStyle = '#8fa6d6';
      k.lineWidth = 0.03;
      k.beginPath();
      for (const [a, b, e, f] of [[0.14, 0.2, 0.4, 0.6], [0.4, 0.6, 0.2, 1.2], [0.4, 0.6, 0.62, 0.3], [0.4, 0.6, 0.6, 1]] as const) {
        k.moveTo(a, b);
        k.lineTo(e, f);
      }
      k.stroke();
    } else {
      ['#ff5d8f', '#3fd9ae', '#ffb22e', '#4fb0ff', '#a47dff', '#f0492f'].forEach((col, i) => {
        k.fillStyle = col;
        k.fillRect(0.18 + (i % 3) * 0.16, 0.28 + Math.floor(i / 3) * 0.46, 0.11, 0.24);
      });
    }
    k.fillStyle = PAL.lamp;
    k.fillRect(len - 0.2, 0.3, 0.12, 0.2);
    k.fillStyle = INK;
    k.fillRect(0.16, 1.4, len - 0.5, 0.2);
  };
  if (wallX) p.onRight(x0 + w, y0 + d, 1.8, (k) => front(k, d));
  else p.onLeft(x0, y0 + d, 1.8, (k) => front(k, w));
}
export const paintVending: Paint = (p, _c, x, y) => vendingBox(p, x, y, false);

/** Shop glass: a sheen when whole, a jagged hole when not. */
/** The intact shop fronts are part of the city; this adds a glint, or the hole. */
export function drawWindow(c: Ctx, p: Placed, broken: boolean, t: number): void {
  const pen = new Pen(c);
  const [top, wide, tall] = p.glass ?? [1.5, 1.6, 0.92];
  const draw = (k: Ctx) => {
    k.scale(wide / 1.6, tall / 0.92);
    k.translate(-0.8, 0);
    if (!broken) {
      k.fillStyle = 'rgba(255,255,255,.3)';
      k.beginPath();
      k.moveTo(0.3, 0.07);
      k.lineTo(0.62, 0.07);
      k.lineTo(0.34, 0.85);
      k.lineTo(0.07, 0.85);
      k.closePath();
      k.fill();
      return;
    }
    k.fillStyle = INK;
    k.fillRect(0, 0, 1.6, 0.92);
    // Shards around the edge, a hole in the middle.
    k.fillStyle = '#c3d4f7';
    const pts = [[0, 0], [0.34, 0.3], [0.5, 0], [0.78, 0.34], [1.1, 0], [1.25, 0.28], [1.6, 0], [1.6, 0.5], [1.38, 0.62], [1.6, 0.92], [1.05, 0.7], [0.8, 0.92], [0.52, 0.66], [0, 0.92], [0.2, 0.5]] as const;
    k.beginPath();
    k.rect(0.06, 0.06, 1.48, 0.8);
    pts.toReversed().forEach(([x, y], i) => (i ? k.lineTo(0.8 + (x - 0.8) * 0.86, 0.46 + (y - 0.46) * 0.8) : k.moveTo(0.8 + (x - 0.8) * 0.86, 0.46 + (y - 0.46) * 0.8)));
    k.closePath();
    k.fill('evenodd');
    // A lonely light still swinging inside
    k.fillStyle = withAlpha(PAL.lamp, 0.5 + 0.3 * Math.sin(t * 6));
    k.beginPath();
    k.arc(0.8 + Math.sin(t * 1.7) * 0.15, 0.4, 0.07, 0, TAU);
    k.fill();
  };
  if (p.wall === 'x') pen.onRight(0.03, p.y, top, draw);
  else pen.onLeft(p.x, 0.03, top, draw);
}

/* ---------- hazards ---------- */

export function drawPuddle(c: Ctx, x: number, y: number, r: number, live: boolean, t: number): void {
  new Pen(c).onGround(x, y, 0, (k) => {
    k.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU;
      const q = r * (0.92 + 0.09 * Math.sin(a * 3 + x * 5) + 0.05 * Math.sin(a * 5 + y * 3));
      k.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    k.closePath();
    k.fillStyle = live ? '#5f8fe8' : '#4a74cf';
    k.globalAlpha = 0.82;
    k.fill();
    k.globalAlpha = 1;
    k.strokeStyle = 'rgba(200,225,255,.6)';
    k.lineWidth = 0.05;
    for (const p of [0, 0.5]) {
      const q = (t * 0.6 + p) % 1;
      k.globalAlpha = 1 - q;
      k.beginPath();
      k.arc(0, 0, r * 0.9 * q, 0, TAU);
      k.stroke();
    }
    k.globalAlpha = 1;
  });
  if (live) arcs(c, x, y, r * 0.9, t, 5);
}

/** Little lightning, redrawn a dozen times a second. */
export function arcs(c: Ctx, x: number, y: number, r: number, t: number, n: number): void {
  const f = Math.floor(t * 14);
  c.save();
  c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const h = (k: number) => Math.sin((f * 13.7 + i * 71.3 + k * 29.1) * 12.9) * 0.5 + 0.5;
    const a = h(1) * TAU;
    let px = isoX(x, y) + Math.cos(a) * r * h(2);
    let py = isoY(x, y) + Math.sin(a) * r * 0.5 * h(2);
    c.beginPath();
    c.moveTo(px, py);
    for (let j = 0; j < 4; j++) {
      px += (h(3 + j) - 0.5) * 0.6;
      py -= h(8 + j) * 0.24 - 0.05;
      c.lineTo(px, py);
    }
    c.strokeStyle = 'rgba(120,200,255,.55)';
    c.lineWidth = 0.13;
    c.stroke();
    c.strokeStyle = '#fff';
    c.lineWidth = 0.04;
    c.stroke();
  }
  c.restore();
}

export function drawGeyser(c: Ctx, x: number, y: number, t: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  const h = 2.5 + Math.sin(t * 9) * 0.18;
  const g = c.createLinearGradient(0, 0, 0, -h * Z);
  g.addColorStop(0, 'rgba(120,180,255,.95)');
  g.addColorStop(0.7, 'rgba(190,225,255,.85)');
  g.addColorStop(1, 'rgba(235,246,255,.0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-0.16, 0);
  c.bezierCurveTo(-0.2, -h * 0.5, -0.42 + Math.sin(t * 13) * 0.05, -h * 0.9, -0.62, -h * 1.15);
  c.quadraticCurveTo(0, -h * 1.5, 0.62, -h * 1.15);
  c.bezierCurveTo(0.42 + Math.sin(t * 11) * 0.05, -h * 0.9, 0.2, -h * 0.5, 0.16, 0);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 9; i++) {
    const p = (t * 1.5 + i / 9) % 1;
    const s = i % 2 ? 1 : -1;
    c.beginPath();
    c.arc(s * (0.15 + p * 0.85) * (0.6 + (i % 3) * 0.25), -h * 1.2 * Math.sin(Math.PI * (0.45 + p * 0.55)), 0.07 * (1.2 - p), 0, TAU);
    c.fill();
  }
  c.restore();
}

export function drawFire(c: Ctx, x: number, y: number, r: number, t: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  for (const [col, k] of [['#e0452f', 1], ['#ff8a2b', 0.72], ['#ffe27a', 0.42]] as const) {
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) {
      const fx = (i - 2) * r * 0.42;
      const h = (0.75 + 0.35 * Math.sin(t * 11 + i * 2.1)) * k * (1.25 - Math.abs(i - 2) * 0.22);
      const w = 0.34 * k;
      const by = Math.sin(i * 2.6) * r * 0.22;
      c.beginPath();
      c.moveTo(fx - w, by);
      c.quadraticCurveTo(fx - w * 0.9, by - h * 0.6, fx + Math.sin(t * 8 + i) * 0.12, by - h * 1.3);
      c.quadraticCurveTo(fx + w * 0.9, by - h * 0.6, fx + w, by);
      c.quadraticCurveTo(fx, by + w * 0.55, fx - w, by);
      c.fill();
    }
  }
  c.restore();
}
