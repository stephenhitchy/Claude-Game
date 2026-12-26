import { LASER, SLIPPER } from '../../shared/sim/chaos/shows.ts';
import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { flock, type ShowView, slipperAt, strip } from '../shows.ts';
import { type Ctx, INK, isoX, isoY } from './iso.ts';

/** The big events, for the flat view: marks on the ground first, then whatever made them. */
const TAU = Math.PI * 2;
const HUES = ['#ff3b6e', '#ff8a3c', '#ffe45c', '#5cffa8', '#4fc8ff', '#b06bff'];
type Top = (x: number, y: number) => number;

/** On the ground, under everybody's feet. */
export function drawOmens(c: Ctx, map: StreetMap, v: ShowView, top: Top, t: number, calm: boolean): void {
  const on = (x: number, y: number, fn: () => void) => {
    c.save();
    c.transform(1, 0.5, -1, 0.5, isoX(x, y), isoY(x, y, top(x, y)));
    fn();
    c.restore();
  };
  if (v.id === 'geese' && !(v.stage === 1 && v.on > 4)) {
    c.globalAlpha = calm ? 0.8 : 0.45 + 0.45 * Math.abs(Math.sin(t * (v.stage === 1 ? 9 : 5)));
    c.lineCap = 'round';
    for (const p of strip(map, v)) on(p.x, p.y, () => {
      c.rotate(v.a);
      c.strokeStyle = '#ff4a5e';
      c.lineWidth = 0.13;
      c.beginPath();
      c.moveTo(-0.24, -0.24);
      c.lineTo(0.24, 0.24);
      c.moveTo(-0.24, 0.24);
      c.lineTo(0.24, -0.24);
      c.stroke();
    });
    c.globalAlpha = 1;
  }
  if (v.id === 'laser') on(v.x, v.y, () => {
    const live = v.stage === 1;
    const r = LASER.r * (live ? 1.1 : 1 + Math.min(2.4, v.left) * 0.9);
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fillStyle = live ? 'rgba(255,240,250,.75)' : 'rgba(255,59,110,.16)';
    c.fill();
    c.lineWidth = 0.13;
    c.strokeStyle = live ? HUES[Math.floor(t * 5) % HUES.length]! : '#ff3b6e';
    c.stroke();
  });
  if (v.id === 'slipper' && v.stage > 0) on(v.x, v.y, () => {
    const { sure, up } = slipperAt(v);
    const k = v.stage === 1 ? 0.55 + 0.45 * sure : 1;
    c.rotate(v.a);
    c.beginPath();
    c.ellipse(0, 0, SLIPPER.long * k, SLIPPER.wide * k, 0, 0, TAU);
    c.fillStyle = `rgba(10,7,22,${v.stage === 1 ? 0.2 + 0.4 * sure : Math.max(0, 0.5 - up * 0.1)})`;
    c.fill();
    if (v.stage !== 1) return;
    c.beginPath();
    c.ellipse(0, 0, SLIPPER.long, SLIPPER.wide, 0, 0, TAU);
    c.lineWidth = 0.12;
    c.strokeStyle = v.left < SLIPPER.lock ? '#ff2d4a' : '#ff9ec8';
    c.stroke();
  });
}

/** Overhead, over everybody. */
export function drawOverhead(c: Ctx, map: StreetMap, v: ShowView, top: Top, t: number, calm: boolean): void {
  c.lineJoin = c.lineCap = 'round';
  if (v.id === 'laser') {
    const [x, y] = [isoX(v.x, v.y), isoY(v.x, v.y, top(v.x, v.y))];
    const live = v.stage === 1;
    c.globalCompositeOperation = 'lighter';
    for (const [w, a] of live ? [[1.5, 0.28], [0.85, 0.42], [0.3, 0.95]] as const : [[0.06, 0.9]] as const) {
      c.globalAlpha = a;
      c.fillStyle = a > 0.9 && live ? '#ffffff' : HUES[Math.floor(t * (calm ? 0.6 : 5)) % HUES.length]!;
      const q = w * (calm || !live ? 1 : 1 + 0.08 * Math.sin(t * 41));
      c.fillRect(x - q, y - 40, q * 2, 40);
      c.beginPath();
      c.ellipse(x, y, q, q * 0.5, 0, 0, Math.PI);
      c.fill();
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  for (const g of flock(map, v)) {
    const [x, y] = [isoX(g.x, g.y), isoY(g.x, g.y, g.z)];
    // Which way that is on the screen.
    const [dx, dy] = [Math.cos(g.a) - Math.sin(g.a), (Math.cos(g.a) + Math.sin(g.a)) * 0.5];
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = '#0a0716';
    c.beginPath();
    c.ellipse(x, isoY(g.x, g.y, top(g.x, g.y)), 0.9, 0.45, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    c.translate(x, y);
    c.scale(dx < 0 ? -1.25 : 1.25, 1.25);
    c.rotate(Math.atan2(dy, Math.abs(dx)));
    c.strokeStyle = INK;
    c.lineWidth = 0.09;
    const wing = (k: number) => {
      c.beginPath();
      c.moveTo(-0.35, 0);
      c.quadraticCurveTo(-0.35, k * -1.1, -0.75, k * -1.25);
      c.quadraticCurveTo(0.2, k * -1, 0.35, 0);
      c.closePath();
      c.fillStyle = '#dfe4f6';
      c.fill();
      c.stroke();
    };
    wing(0.5 + g.flap * 0.6);
    c.beginPath();
    c.ellipse(0, 0, 0.7, 0.28, 0, 0, TAU);
    c.moveTo(0.5, -0.12);
    c.quadraticCurveTo(0.95, -0.3, 1.25, -0.32);
    c.lineTo(1.25, -0.08);
    c.quadraticCurveTo(0.95, 0, 0.55, 0.14);
    c.fillStyle = '#ffffff';
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(1.28, -0.2, 0.17, 0, TAU);
    c.fillStyle = '#8a5432';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(1.42, -0.24);
    c.lineTo(1.74, -0.12);
    c.lineTo(1.42, -0.06);
    c.closePath();
    c.fillStyle = '#ff9a2e';
    c.fill();
    c.stroke();
    c.fillStyle = '#8fe8ff';
    c.beginPath();
    c.arc(1.33, -0.24, 0.075, 0, TAU);
    c.fill();
    c.restore();
  }
  if (v.id === 'slipper' && v.stage > 0) {
    const { up } = slipperAt(v);
    const [x, y] = [isoX(v.x, v.y), isoY(v.x, v.y, top(v.x, v.y) + up)];
    const face = Math.cos(v.a) - Math.sin(v.a) < 0 ? -1 : 1;
    c.save();
    c.translate(x, y);
    c.scale(face * 1.15, 1.15);
    c.rotate(up > 0.2 ? 0.3 : 0.12);
    c.strokeStyle = INK;
    c.lineWidth = 0.13;
    c.beginPath();
    c.roundRect(-2.5, -0.35, 5, 0.6, 0.3);
    c.fillStyle = '#8a4a38';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-0.3, -0.35);
    c.bezierCurveTo(-0.1, -2, 1.4, -2.1, 2.5, -0.35);
    c.closePath();
    c.fillStyle = '#ff7fb4';
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(160,40,100,.5)';
    c.lineWidth = 0.06;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(0.2 + i * 0.5, -0.4);
      c.lineTo(0.55 + i * 0.4, -1.3 + i * 0.12);
      c.stroke();
    }
    c.fillStyle = '#fff1f6';
    c.strokeStyle = INK;
    c.lineWidth = 0.08;
    for (const [px, py, r] of [[-0.35, -0.5, 0.26], [-0.2, -0.95, 0.27], [0.1, -1.35, 0.27], [1.1, -1.75, 0.42]] as const) {
      c.beginPath();
      c.arc(px, py, r, 0, TAU);
      c.fill();
      c.stroke();
    }
    c.restore();
  }
}
/** A parachute, for the package while it needs one. Drawn at its own height. */
export function drawChute(c: Ctx, t: number, calm: boolean): void {
  c.save();
  c.rotate(calm ? 0 : Math.sin(t * 1.6) * 0.07);
  c.strokeStyle = '#f1e8ff';
  c.lineWidth = 0.05;
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    c.beginPath();
    c.moveTo(x * 0.35, -1.3);
    c.lineTo(x, -2.7);
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(0, -4.1);
    c.quadraticCurveTo(-1.6 + i * 0.6, -4, -1.75 + i * 0.583, -2.7);
    c.lineTo(-1.75 + (i + 1) * 0.583, -2.7);
    c.quadraticCurveTo(-1.6 + (i + 1) * 0.6, -4, 0, -4.1);
    c.fillStyle = i % 2 ? '#fff3e0' : '#ff5d98';
    c.fill();
  }
  c.strokeStyle = INK;
  c.lineWidth = 0.09;
  c.beginPath();
  c.moveTo(-1.75, -2.7);
  c.bezierCurveTo(-1.7, -4.6, 1.7, -4.6, 1.75, -2.7);
  c.closePath();
  c.stroke();
  c.restore();
}
