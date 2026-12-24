import type { HatId } from '../../shared/looks.ts';
import { type Ctx, INK, shade } from './iso.ts';

export interface OwlPose {
  color: string;
  hat: HatId;
  /** Turn about the vertical axis: 0 faces the viewer, + turns to screen right. */
  turn: number;
  /** 0 standing, 1 running flat out. */
  run: number;
  /** Seconds; drives every loop. Offset it per owl so they do not move in step. */
  t: number;
  hop?: number;
  dash?: boolean;
  stun?: boolean;
  happy?: boolean;
  asleep?: boolean;
  /** Eyes half shut: it is late. */
  sleepy?: boolean;
}

/** World facing angle to the owl's turn relative to the camera. */
export function turnFrom(worldAngle: number): number {
  return Math.atan2(Math.cos(worldAngle + Math.PI / 4), Math.sin(worldAngle + Math.PI / 4));
}

const TAU = Math.PI * 2;
const dot = (c: Ctx, x: number, y: number, rx: number, ry = rx) => {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), 0, 0, TAU);
};

/**
 * Draw a night owl standing at 0,0 (between its feet), about 1.35 units tall.
 * Everything is vector so owls stay sharp from scoreboard icon to title screen.
 */
export function drawOwl(c: Ctx, p: OwlPose): void {
  const dark = shade(p.color, -0.32);
  const light = shade(p.color, 0.5);
  const step = Math.sin(p.t * 17);
  const breathe = Math.sin(p.t * 2.4) * 0.012;
  const bob = p.run * Math.abs(Math.cos(p.t * 17)) * 0.07 + (p.hop ?? 0);
  const { sin, cos } = Math;

  c.save();
  c.lineJoin = c.lineCap = 'round';

  // Feet stay on the ground while the body bobs.
  c.fillStyle = '#ff9d2e';
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  for (const side of [-1, 1]) {
    const lift = p.run * Math.max(0, step * side) * 0.13 + (p.hop ?? 0);
    dot(c, side * 0.17 * cos(p.turn) + sin(p.turn) * 0.05, -0.03 - lift, 0.13, 0.075);
    c.fill();
    c.stroke();
  }

  c.translate(0, -0.06 - bob);
  c.rotate((p.dash ? 0.22 : 0.07 * p.run) * sin(p.turn) + (p.stun ? sin(p.t * 26) * 0.12 : step * 0.045 * p.run));
  c.scale(1 - breathe + (p.dash ? 0.06 : 0), 1 + breathe - (p.dash ? 0.06 : 0));

  const limb = (azimuth: number, draw: (x: number, depth: number) => void) => draw(sin(azimuth) * 0.44, cos(azimuth));
  const wing = (side: 1 | -1) => {
    const az = p.turn + side * 1.42;
    limb(az, (x) => {
      const flap = p.dash || p.happy ? 0.75 + sin(p.t * 38) * 0.35 : 0.08 + p.run * 0.16 * (1 + step * side);
      c.save();
      c.translate(x, -0.62);
      c.rotate(-Math.sign(x || side) * flap);
      c.fillStyle = dark;
      dot(c, 0, 0.17, 0.13, 0.27);
      c.fill();
      c.stroke();
      c.restore();
    });
  };
  const backFirst = ([1, -1] as const).toSorted((a, b) => cos(p.turn + a * 1.42) - cos(p.turn + b * 1.42));
  if (cos(p.turn + backFirst[0]! * 1.42) < 0) wing(backFirst[0]!);

  // Body: one egg with two ear tufts, so the silhouette reads as an owl.
  const tuft = 0.06 * sin(p.turn);
  const egg = new Path2D();
  egg.moveTo(-0.46, -0.42);
  egg.bezierCurveTo(-0.5, -0.78, -0.46, -1.0, -0.4 + tuft, -1.3);
  egg.quadraticCurveTo(-0.25 + tuft, -1.13, -0.14, -1.14);
  egg.quadraticCurveTo(0, -1.17, 0.14, -1.14);
  egg.quadraticCurveTo(0.25 + tuft, -1.13, 0.4 + tuft, -1.3);
  egg.bezierCurveTo(0.46, -1.0, 0.5, -0.78, 0.46, -0.42);
  egg.bezierCurveTo(0.44, -0.1, 0.24, 0.02, 0, 0.02);
  egg.bezierCurveTo(-0.24, 0.02, -0.44, -0.1, -0.46, -0.42);
  egg.closePath();
  c.fillStyle = p.color;
  c.fill(egg);
  c.save();
  c.clip(egg);
  c.fillStyle = shade(p.color, -0.16);
  dot(c, 0.42, -0.5, 0.26, 0.8);
  c.fill();
  // Belly with a few feather scallops.
  if (cos(p.turn) > -0.35) {
    const bx = sin(p.turn) * 0.3;
    const bw = 0.3 * Math.max(0.35, cos(p.turn));
    c.fillStyle = light;
    dot(c, bx, -0.27, bw, 0.27);
    c.fill();
    c.strokeStyle = shade(p.color, 0.12);
    c.lineWidth = 0.035;
    for (const [dx, dy] of [[-0.14, -0.4], [0, -0.4], [0.14, -0.4], [-0.07, -0.29], [0.07, -0.29], [0, -0.18]] as const) {
      c.beginPath();
      c.arc(bx + dx * (bw / 0.3), dy, 0.055, 0.1, Math.PI - 0.1);
      c.stroke();
    }
  } else {
    c.fillStyle = dark;
    dot(c, sin(p.turn + Math.PI) * 0.2, -0.1, 0.16, 0.16);
    c.fill();
  }
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 0.06;
  c.stroke(egg);

  face(c, p);
  if (cos(p.turn + backFirst[0]! * 1.42) >= 0) wing(backFirst[0]!);
  wing(backFirst[1]!);
  c.save();
  c.translate(tuft * 0.6, -1.1);
  hat(c, p);
  c.restore();

  if (p.stun) {
    c.fillStyle = '#ffe27a';
    for (let i = 0; i < 3; i++) {
      const a = p.t * 7 + (i * TAU) / 3;
      star(c, cos(a) * 0.5, -1.42 + sin(a) * 0.13, 0.09);
    }
  }
  c.restore();
}

function star(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
}

function face(c: Ctx, p: OwlPose): void {
  const { sin, cos } = Math;
  const y = -0.8;
  const blink = !p.stun && (p.t * 0.31) % 1 > 0.965;
  for (const side of [-1, 1]) {
    const az = p.turn + side * 0.47;
    const w = cos(az);
    if (w < 0.12) continue;
    const x = sin(az) * 0.45;
    const rx = 0.2 * Math.min(1, w + 0.12);
    c.fillStyle = '#fff';
    c.strokeStyle = INK;
    c.lineWidth = 0.045;
    dot(c, x, y, rx, 0.2);
    c.fill();
    c.stroke();
    c.lineWidth = 0.055;
    if (p.asleep || p.happy || blink) {
      c.fillStyle = shade(p.color, -0.12);
      dot(c, x, y, rx, 0.2);
      c.fill();
      c.stroke();
      c.beginPath();
      if (p.happy) c.arc(x, y + 0.05, rx * 0.6, Math.PI * 1.1, Math.PI * 1.9);
      else c.arc(x, y - 0.04, rx * 0.6, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();
    } else if (p.stun) {
      const k = rx * 0.45;
      c.beginPath();
      c.moveTo(x - k, y - k);
      c.lineTo(x + k, y + k);
      c.moveTo(x + k, y - k);
      c.lineTo(x - k, y + k);
      c.stroke();
    } else {
      c.fillStyle = INK;
      dot(c, x + sin(p.turn) * 0.05 - side * 0.03 * w, y + 0.01, rx * 0.56, 0.115);
      c.fill();
      c.fillStyle = '#fff';
      dot(c, x + sin(p.turn) * 0.05 + 0.03, y - 0.045, 0.035);
      c.fill();
      if (p.sleepy) {
        c.save();
        dot(c, x, y, rx, 0.2);
        c.clip();
        c.fillStyle = shade(p.color, -0.14);
        c.fillRect(x - 0.25, y - 0.25, 0.5, 0.15);
        c.restore();
        c.beginPath();
        c.moveTo(x - rx * 0.9, y - 0.1);
        c.lineTo(x + rx * 0.9, y - 0.1);
        c.stroke();
      }
    }
  }
  if (cos(p.turn) > -0.1) {
    const x = sin(p.turn) * 0.5;
    const w = 0.075 * Math.max(0.5, cos(p.turn));
    c.beginPath();
    c.moveTo(x - w, -0.7);
    c.quadraticCurveTo(x, -0.76, x + w, -0.7);
    c.lineTo(x + sin(p.turn) * 0.06, -0.55);
    c.closePath();
    c.fillStyle = '#ff9d2e';
    c.fill();
    c.lineWidth = 0.04;
    c.stroke();
  }
  if (p.hat === 'shades' && cos(p.turn) > -0.3) {
    c.fillStyle = INK;
    c.lineWidth = 0.06;
    c.beginPath();
    c.moveTo(sin(p.turn - 1.2) * 0.45, y - 0.08);
    c.lineTo(sin(p.turn + 1.2) * 0.45, y - 0.08);
    c.stroke();
    for (const side of [-1, 1]) {
      const az = p.turn + side * 0.47;
      const w = cos(az);
      if (w < 0.1) continue;
      const x = sin(az) * 0.47;
      const rx = 0.21 * Math.min(1, w + 0.1);
      c.beginPath();
      c.roundRect(x - rx, y - 0.13, rx * 2, 0.27, [0.05, 0.05, 0.13, 0.13]);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(x - rx * 0.5, y - 0.09, rx * 0.35, 0.06);
      c.fillStyle = INK;
    }
  }
}

function hat(c: Ctx, p: OwlPose): void {
  const lean = Math.sin(p.turn) * 0.05;
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  const fillStroke = (color: string) => {
    c.fillStyle = color;
    c.fill();
    c.stroke();
  };
  switch (p.hat) {
    case 'beanie':
      c.beginPath();
      c.moveTo(-0.34, 0.04);
      c.bezierCurveTo(-0.34, -0.42, 0.34, -0.42, 0.34, 0.04);
      c.closePath();
      fillStroke('#2f7fd6');
      c.beginPath();
      c.roundRect(-0.38, -0.05, 0.76, 0.15, 0.07);
      fillStroke('#f3f6ff');
      dot(c, lean, -0.35, 0.09);
      fillStroke('#f3f6ff');
      break;
    case 'cone':
      c.beginPath();
      c.roundRect(-0.37, -0.02, 0.74, 0.11, 0.05);
      fillStroke('#e2541b');
      c.beginPath();
      c.moveTo(-0.25, -0.02);
      c.lineTo(-0.06 + lean, -0.6);
      c.lineTo(0.06 + lean, -0.6);
      c.lineTo(0.25, -0.02);
      c.closePath();
      fillStroke('#ff7a2b');
      c.save();
      c.clip();
      c.fillStyle = '#fff';
      c.fillRect(-0.3, -0.38, 0.6, 0.15);
      c.restore();
      c.stroke();
      break;
    case 'party': {
      c.save();
      c.rotate(0.16);
      c.beginPath();
      c.moveTo(-0.22, 0.03);
      c.lineTo(lean, -0.55);
      c.lineTo(0.22, 0.03);
      c.closePath();
      fillStroke('#ff5d8f');
      c.save();
      c.clip();
      c.strokeStyle = '#ffe27a';
      c.lineWidth = 0.07;
      for (const k of [-0.1, -0.28, -0.46]) {
        c.beginPath();
        c.moveTo(-0.3, k + 0.1);
        c.lineTo(0.3, k - 0.06);
        c.stroke();
      }
      c.restore();
      dot(c, lean, -0.57, 0.09);
      c.lineWidth = 0.05;
      fillStroke('#6ff2cf');
      c.restore();
      break;
    }
    case 'headphones':
      c.lineWidth = 0.15;
      c.beginPath();
      c.ellipse(0, 0.24, 0.47, 0.4, 0, Math.PI, Math.PI * 2);
      c.stroke();
      c.lineWidth = 0.07;
      c.strokeStyle = '#eef2ff';
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 0.05;
      for (const s of [-1, 1]) {
        const x = Math.sin(p.turn + s * 1.45) * 0.48;
        c.beginPath();
        c.roundRect(x - 0.1, 0.14, 0.2, 0.32, 0.09);
        fillStroke('#ff5d8f');
      }
      break;
    case 'topper':
      c.beginPath();
      c.moveTo(-0.24, 0);
      c.lineTo(-0.28 + lean, -0.52);
      c.quadraticCurveTo(lean, -0.6, 0.28 + lean, -0.52);
      c.lineTo(0.24, 0);
      c.closePath();
      fillStroke('#2b3563');
      c.fillStyle = '#ff5d8f';
      c.fillRect(-0.25, -0.17, 0.5, 0.12);
      dot(c, 0, 0.02, 0.42, 0.085);
      fillStroke('#2b3563');
      break;
    case 'chef':
      c.beginPath();
      for (const [x, y, r] of [[-0.2, -0.34, 0.18], [0.2, -0.34, 0.18], [lean, -0.44, 0.22]] as const) {
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
      c.stroke();
      c.fillStyle = '#fff';
      c.fill();
      c.beginPath();
      c.roundRect(-0.25, -0.24, 0.5, 0.28, 0.05);
      fillStroke('#fff');
      c.fillStyle = '#fff';
      c.fillRect(-0.22, -0.32, 0.44, 0.12);
      break;
    default:
  }
}

/** A slice (or a whole pie) hovering over the street, centred at 0,0. */
export function drawPizza(c: Ctx, whole: boolean, t: number): void {
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.055;
  if (whole) {
    c.scale(1 + Math.sin(t * 5) * 0.03, 0.72);
    dot(c, 0, 0.06, 0.62);
    c.fillStyle = '#a9672c';
    c.fill();
    dot(c, 0, 0, 0.62);
    c.fillStyle = '#e09a45';
    c.fill();
    c.stroke();
    dot(c, 0, 0, 0.5);
    c.fillStyle = '#ffd35c';
    c.fill();
    c.fillStyle = '#e0452f';
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 6 + t * 0.6;
      const r = i === 6 ? 0 : 0.32;
      dot(c, Math.cos(a) * r, Math.sin(a) * r, 0.095);
      c.fill();
    }
  } else {
    c.rotate(Math.sin(t * 2.2) * 0.18);
    c.beginPath();
    c.moveTo(0, 0.4);
    c.lineTo(-0.3, -0.24);
    c.quadraticCurveTo(0, -0.36, 0.3, -0.24);
    c.closePath();
    c.fillStyle = '#ffd35c';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-0.3, -0.24);
    c.quadraticCurveTo(0, -0.36, 0.3, -0.24);
    c.lineWidth = 0.19;
    c.stroke();
    c.lineWidth = 0.1;
    c.strokeStyle = '#e09a45';
    c.stroke();
    c.fillStyle = '#e0452f';
    for (const [x, y, r] of [[-0.09, -0.08, 0.075], [0.11, -0.05, 0.07], [0, 0.13, 0.06]] as const) {
      dot(c, x, y, r);
      c.fill();
    }
  }
  c.restore();
}
