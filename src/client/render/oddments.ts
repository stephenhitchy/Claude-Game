import type { ThingView } from '../net/things.ts';
import type { Beacon, Note } from '../signals.ts';
import { drawBalloons, drawWeapon, googly } from './gear.ts';
import { type Ctx, INK, isoX, isoY, withAlpha, Z } from './iso.ts';
import { arcs, drawFire } from './things.ts';

const TAU = Math.PI * 2;

/** Something is coming down here: a beam, a closing ring, and what it is. */
export function drawBeacon(c: Ctx, b: Beacon, t: number): void {
  const k = Math.max(0, b.left / b.of);
  c.save();
  c.translate(isoX(b.x, b.y), isoY(b.x, b.y));
  const good = b.rarity === 'epic' || b.rarity === 'legendary';
  const w = good ? 0.5 : 0.28;
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, 0, good ? -9 : -6);
  g.addColorStop(0, withAlpha(b.color, good ? 0.6 : 0.4));
  g.addColorStop(1, withAlpha(b.color, 0));
  c.fillStyle = g;
  c.fillRect(-w, good ? -9 : -6, w * 2, good ? 9 : 6);
  c.globalCompositeOperation = 'source-over';
  c.scale(1, 0.5);
  c.strokeStyle = b.color;
  c.lineWidth = 0.09;
  c.setLineDash([0.3, 0.2]);
  c.lineDashOffset = -t * 1.5;
  c.beginPath();
  c.arc(0, 0, 0.7, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.arc(0, 0, 0.7 + k * 1.6, 0, TAU);
  c.globalAlpha = 1 - k * 0.7;
  c.stroke();
  c.restore();
  if (!good) return;
  c.save();
  c.translate(isoX(b.x, b.y) - 0.35, isoY(b.x, b.y) - 3.1 + Math.sin(t * 3) * 0.08);
  drawWeapon(c, b.id, t);
  c.restore();
}

/** Better things glow brighter while they lie there. */
export function drawAura(c: Ctx, x: number, y: number, color: string, tall: number, t: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, 0, -tall);
  g.addColorStop(0, withAlpha(color, 0.5 + 0.12 * Math.sin(t * 4)));
  g.addColorStop(1, withAlpha(color, 0));
  c.fillStyle = g;
  c.fillRect(-0.26, -tall, 0.52, tall);
  c.restore();
}

/** The same, before anybody took the lid off. */
export function drawLid(c: Ctx, x: number, y: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  c.scale(1, 0.5);
  c.strokeStyle = '#4a5684';
  c.lineWidth = 0.06;
  for (const [r, fill] of [[0.6, '#6d78a6'], [0.4, '#7f8aa8'], [0.18, '#6d78a6']] as const) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.restore();
}
export function drawHole(c: Ctx, x: number, y: number, r: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  c.scale(1, 0.5);
  c.fillStyle = '#0a0f22';
  c.strokeStyle = '#8f9bcc';
  c.lineWidth = 0.12;
  c.beginPath();
  c.arc(0, 0, r * 1.3, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = '#1c2750';
  c.beginPath();
  c.arc(0, -0.12, r * 1.05, Math.PI * 1.08, Math.PI * 1.92);
  c.fill();
  c.restore();
}

const FLOOR = ['#ff5d98', '#6fc6ff', '#ffd23f', '#6ff2cf', '#c77dff'];
export function drawParty(c: Ctx, x: number, y: number, r: number, t: number, calm: boolean): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y));
  c.scale(1, 0.5);
  c.globalAlpha = 0.5;
  const beat = calm ? 0 : Math.floor(t * 2);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = FLOOR[(i + beat) % FLOOR.length]!;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r * 1.38, (i / 10) * TAU, ((i + 1) / 10) * TAU);
    c.closePath();
    c.fill();
  }
  c.restore();
  c.save();
  c.translate(isoX(x, y) - 0.35, isoY(x, y) - 2.7);
  drawWeapon(c, 'disco', t);
  c.restore();
}

export function drawRope(c: Ctx, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): void {
  c.save();
  c.lineCap = 'round';
  for (const [w, col] of [[0.16, INK], [0.08, '#f3ead7']] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(isoX(a.x, a.y), isoY(a.x, a.y) - a.z * Z);
    c.lineTo(isoX(b.x, b.y), isoY(b.x, b.y) - b.z * Z);
    c.stroke();
  }
  c.fillStyle = '#e2483d';
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  c.beginPath();
  c.arc(isoX(b.x, b.y), isoY(b.x, b.y) - b.z * Z, 0.17, 0, TAU);
  c.fill();
  c.stroke();
  c.restore();
}

/** A held note, on its way out. */
export function drawNote(c: Ctx, n: Note): void {
  const k = n.t / 0.55;
  c.save();
  c.translate(isoX(n.x, n.y), isoY(n.x, n.y) - (n.z + 0.7) * Z);
  c.strokeStyle = '#ff8ab8';
  c.globalAlpha = 1 - k;
  for (let i = 0; i < 3; i++) {
    const r = Math.max(0, k * 5.6 - i * 0.8);
    c.lineWidth = 0.2 - i * 0.04;
    c.beginPath();
    for (let j = -6; j <= 6; j++) {
      const a = n.a + (j / 6) * 0.5;
      c.lineTo(isoX(Math.cos(a) * r, Math.sin(a) * r), isoY(Math.cos(a) * r, Math.sin(a) * r));
    }
    c.stroke();
  }
  c.restore();
}

/** What has been done to it lately. Drawn over the thing itself. */
export function adorn(c: Ctx, v: ThingView, tall: number, t: number): void {
  const [x, y] = [isoX(v.x, v.y), isoY(v.x, v.y) - v.z * Z];
  if (v.floating) {
    c.save();
    c.translate(x, y - tall * Z);
    drawBalloons(c, t, 0.85);
    c.restore();
  }
  if (v.alive) {
    const r = Math.min(0.26, 0.13 + tall * 0.05);
    for (const s of [-1, 1]) googly(c, x + s * r * 1.05, y - tall * Z * 0.72, r, t * 9 + s);
  }
  if (v.burning) {
    c.save();
    c.translate(0, -v.z * Z);
    drawFire(c, v.x, v.y, 0.55, t);
    c.restore();
  }
  if (v.live) arcs(c, v.x + 0.4, v.y + 0.2, 0.8, t, 3);
  if (v.alarm && Math.sin(t * 14) > 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = withAlpha('#ff9a45', 0.55);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(x + s * 0.7, y - 0.35 + s * 0.35, 0.34, 0, TAU);
      c.fill();
    }
    c.restore();
  }
}
