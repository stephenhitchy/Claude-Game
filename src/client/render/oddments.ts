import { SNACKS } from '../../shared/sim/chaos/food.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { RARITIES, RARITY, weapon } from '../../shared/sim/chaos/weapons.ts';
import { countdown, type PadView, type SnackView } from '../net/game.ts';
import type { ThingView } from '../net/things.ts';
import type { Note } from '../signals.ts';
import { drawBalloons, drawWeapon, googly } from './gear.ts';
import { type Ctx, INK, isoX, isoY, withAlpha, Z } from './iso.ts';
import { arcs, drawFire } from './things.ts';

const TAU = Math.PI * 2;

const across = (c: Ctx, reach: number, arm: number) => {
  c.beginPath();
  for (const [x, y] of [[-arm, reach], [arm, reach], [arm, arm], [reach, arm], [reach, -arm], [arm, -arm], [arm, -reach], [-arm, -reach], [-arm, -arm], [-reach, -arm], [-reach, arm], [-arm, arm]] as const) c.lineTo(x, y);
  c.closePath();
};
/** A white step with a green cross over it, or the ring that says when there will be one. */
export function drawSnack(c: Ctx, s: SnackView, t: number): void {
  const big = s.kind === 1;
  const loose = s.id >= 100;
  c.save();
  c.translate(isoX(s.x, s.y), isoY(s.x, s.y));
  if (!loose) {
    c.save();
    c.scale(1, 0.5);
    c.fillStyle = '#f4fffa';
    c.strokeStyle = s.wait > 0 ? 'rgba(61,255,158,.35)' : '#3dff9e';
    c.lineWidth = 0.1;
    c.beginPath();
    c.arc(0, 0, 0.78, 0, TAU);
    c.fill();
    c.stroke();
    if (s.wait > 0) {
      c.strokeStyle = '#12b866';
      c.beginPath();
      c.arc(0, 0, 0.55, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, 1 - s.wait / SNACKS[s.kind]!.back));
      c.stroke();
    }
    c.restore();
  }
  if (s.wait <= 0) {
    c.translate(0, -0.72 - Math.sin(t * 2.4 + s.id) * 0.06);
    c.scale(big ? 1.4 : 1, big ? 1.4 : 1);
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 0.2;
    across(c, 0.4, 0.17);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 0.1;
    c.stroke();
    c.fillStyle = '#12d873';
    c.fill();
  }
  c.restore();
}
/** A dark step, a ring in the colour of what is on it, and a light over that. */
export function drawPad(c: Ctx, p: PadView, on: ThingView | undefined): void {
  const id = on && thingSpec(on.kind).weapon;
  const color = id ? RARITY[weapon(id).rarity].color : '#3a4578';
  const tier = id ? RARITIES.indexOf(weapon(id).rarity) : -1;
  c.save();
  c.translate(isoX(p.x, p.y), isoY(p.x, p.y));
  c.save();
  c.scale(1, 0.5);
  c.fillStyle = '#1b2147';
  c.strokeStyle = p.good ? '#ffc23d' : '#fff1c9';
  c.lineWidth = 0.07;
  c.beginPath();
  c.arc(0, 0, 0.92, 0, TAU);
  c.fill();
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 0.12;
  c.beginPath();
  if (!id && p.counts && p.wait > 0) {
    // One light for every second that is left.
    const { lights, lit, soon } = countdown(p);
    const gap = TAU / lights;
    for (const on of [false, true]) {
      c.beginPath();
      c.strokeStyle = on ? (soon ? '#fff1c9' : p.good ? '#ffc23d' : '#8f9ff0') : '#2b3468';
      for (let n = on ? 0 : lit; n < (on ? lit : lights); n++) {
        const a = -Math.PI / 2 + n * gap;
        c.moveTo(Math.cos(a) * 0.62, Math.sin(a) * 0.62);
        c.arc(0, 0, 0.62, a, a + Math.min(gap * 0.6, 0.3));
      }
      c.stroke();
    }
    c.beginPath();
  } else if (id || p.of <= 0) c.arc(0, 0, 0.62, 0, TAU);
  else c.arc(0, 0, 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, 1 - p.wait / p.of));
  c.stroke();
  c.restore();
  if (id) {
    const tall = 1.2 + tier * 0.55;
    const g = c.createLinearGradient(0, 0, 0, -tall);
    g.addColorStop(0, withAlpha(color, 0.35 + tier * 0.08));
    g.addColorStop(1, withAlpha(color, 0));
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(-0.6, -tall, 1.2, tall);
  }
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
