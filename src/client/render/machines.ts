import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import type { ThingKind } from '../../shared/sim/chaos/things.ts';
import { type Mark, vents } from '../gigs.ts';
import { type Ctx, INK, isoX, isoY, type Pen, Z } from './iso.ts';

/** The things only one street has, for the flat view. Boxes, mostly, with opinions painted on. */
type Paint = (p: Pen, c: Ctx, x: number, y: number) => void;
const TAU = Math.PI * 2;
const word = (c: Ctx, text: string, x: number, y: number, size: number, color: string) => {
  c.font = `${size}px Anton, Impact, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y);
};
const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
};

export const MACHINES: Partial<Record<ThingKind, Paint>> = {
  // Faces +x, with its back to the arcade.
  cabinet(p, _c, x, y) {
    p.box('#3f63d8', x - 0.45, y - 0.45, 0, 0.9, 0.9, 0.86);
    p.box('#6a58d0', x - 0.43, y - 0.43, 0.86, 0.86, 0.86, 0.8, '#ff4f9a');
    p.box('#ff4f9a', x - 0.46, y - 0.46, 1.66, 0.92, 0.92, 0.24);
    p.onRight(x + 0.45, y + 0.45, 1.66, (k) => {
      for (const [a, b, r, col] of [[0.2, 0.62, 0.15, '#ffd45c'], [0.45, 0.6, 0.17, '#ff8ab8'], [0.7, 0.64, 0.14, '#6ff2cf'], [0.34, 0.42, 0.12, '#c9a2ff']] as const) disc(k, a, b, r, col);
      k.strokeStyle = '#ffd45c';
      k.lineWidth = 0.06;
      k.strokeRect(0.03, 0.02, 0.84, 0.78);
      k.fillStyle = INK;
      k.fillRect(0.22, 1.1, 0.46, 0.36);
      disc(k, 0.24, 0.92, 0.06, '#ff3b4e');
      disc(k, 0.62, 0.92, 0.05, '#ffd45c');
    });
    p.onRight(x + 0.46, y + 0.46, 1.9, (k) => word(k, 'CLAW', 0.46, 0.13, 0.2, '#fff3cf'));
  },
  slots(p, c, x, y) {
    p.box('#b01c3a', x - 0.83, y - 0.42, 0, 1.66, 0.84, 2.05);
    p.onLeft(x - 0.83, y + 0.42, 2.05, (k) => {
      k.fillStyle = '#ffcf4a';
      k.fillRect(0.12, 0.34, 1.42, 0.7);
      for (let i = 0; i < 3; i++) {
        k.fillStyle = '#fffbe8';
        k.fillRect(0.2 + i * 0.44, 0.42, 0.38, 0.54);
        if (i === 1) {
          disc(k, 0.8, 0.74, 0.12, '#ffd23f');
          disc(k, 0.88, 0.6, 0.07, '#ffd23f');
        } else word(k, '7', 0.39 + i * 0.44, 0.7, 0.44, '#e8203c');
      }
      k.fillStyle = '#ffcf4a';
      k.fillRect(0.24, 1.3, 1.18, 0.26);
      k.fillStyle = INK;
      k.fillRect(0.32, 1.36, 1.02, 0.14);
      for (let i = 0; i < 4; i++) disc(k, 0.36 + i * 0.32, 1.17, 0.06, ['#6ff2cf', '#ffd45c', '#ff5fa8', '#8fb8ff'][i]!);
    });
    const [sx, sy] = [isoX(x, y), isoY(x, y, 2.05)];
    c.beginPath();
    c.ellipse(sx, sy, 0.84, 0.62, 0, Math.PI, TAU);
    c.fillStyle = '#ff9d2e';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.05;
    c.stroke();
    word(c, 'LUCKY', sx, sy - 0.26, 0.4, '#fff3cf');
    // The arm.
    c.beginPath();
    c.moveTo(isoX(x + 0.9, y), isoY(x + 0.9, y, 0.95));
    c.lineTo(isoX(x + 1, y), isoY(x + 1, y, 1.65));
    c.strokeStyle = '#dfe6ff';
    c.lineWidth = 0.1;
    c.stroke();
    disc(c, isoX(x + 1, y), isoY(x + 1, y, 1.7), 0.13, '#ff2d4a');
  },
  // Faces the dance floor, which is what it is for.
  speaker(p, _c, x, y) {
    p.box('#2a2550', x - 0.55, y - 0.55, 0, 1.1, 1.1, 2);
    p.onRight(x + 0.55, y + 0.55, 2, (k) => {
      for (const [v, r] of [[0.5, 0.26], [1.36, 0.42]] as const) {
        disc(k, 0.55, v, r, '#ff5fa8');
        disc(k, 0.55, v, r * 0.88, '#12102a');
        disc(k, 0.55, v, r * 0.36, '#4a4580');
      }
    });
  },
  ticket(p, _c, x, y) {
    p.box('#ffc233', x - 0.3, y - 0.25, 0, 0.6, 0.5, 1.22);
    p.box('#2f6fe8', x - 0.24, y - 0.05, 1.22, 0.48, 0.1, 0.46);
    p.onLeft(x - 0.3, y + 0.25, 1.22, (k) => {
      k.fillStyle = '#6ff2cf';
      k.fillRect(0.12, 0.14, 0.36, 0.2);
      disc(k, 0.3, 0.52, 0.09, '#e8203c');
      k.fillStyle = INK;
      k.fillRect(0.14, 0.72, 0.32, 0.06);
      k.fillStyle = '#fffbe8';
      k.fillRect(0.21, 0.74, 0.18, 0.2);
    });
    p.onLeft(x - 0.24, y + 0.05, 1.68, (k) => word(k, 'P', 0.24, 0.24, 0.4, '#ffffff'));
  },
};

/** `grip`: 0 idle, 1 shut round something, 2 about to be. */
export function drawClaw(c: Ctx, x: number, y: number, z: number, grip: number, floor: number, t: number): void {
  const [sx, sy] = [isoX(x, y), isoY(x, y, z)];
  if (grip > 1.5) {
    const r = 0.95 + Math.sin(t * 14) * 0.08;
    for (const k of [r, 0.45]) {
      c.beginPath();
      c.ellipse(sx, isoY(x, y, floor), k * 1.35, k * 0.68, 0, 0, TAU);
      c.strokeStyle = '#ff4f9a';
      c.lineWidth = 0.12;
      c.stroke();
    }
  }
  c.save();
  c.translate(sx, sy);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.08;
  c.beginPath();
  c.moveTo(0, -0.4);
  c.lineTo(0, -16);
  c.stroke();
  const open = grip > 1.5 ? 1.2 : grip > 0.5 ? 0.62 : 1;
  for (const s of [-1, 1, -0.3, 0.3]) for (const [w, col] of [[0.24, INK], [0.14, '#d6defa']] as const) {
    c.beginPath();
    c.moveTo(s * 0.2, 0);
    c.quadraticCurveTo(s * 0.95 * open, 0.12, s * 0.8 * open, 0.55);
    c.lineTo(s * 0.42 * open, 0.86);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  c.beginPath();
  c.ellipse(0, -0.1, 0.42, 0.34, 0, 0, TAU);
  c.fillStyle = '#ffcf4a';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 0.08;
  c.stroke();
  c.fillStyle = '#ff4f9a';
  c.fillRect(-0.4, -0.14, 0.8, 0.12);
  c.restore();
}

export function drawBall(c: Ctx, x: number, y: number, z: number, pin: { x: number; y: number; rope: number } | undefined): void {
  const [sx, sy] = [isoX(x, y), isoY(x, y, z)];
  if (pin) {
    const [px, py] = [isoX(pin.x, pin.y), isoY(pin.x, pin.y, pin.rope + 1.1)];
    const k = 2;
    c.beginPath();
    c.moveTo(sx, sy - 0.7);
    c.lineTo(sx + (px - sx) * k, sy + (py - sy) * k);
    c.setLineDash([0.22, 0.1]);
    c.strokeStyle = INK;
    c.lineWidth = 0.15;
    c.stroke();
    c.setLineDash([]);
  }
  c.beginPath();
  c.ellipse(sx, isoY(x, y), 1, 0.5, 0, 0, TAU);
  c.fillStyle = 'rgba(17,25,54,.4)';
  c.fill();
  disc(c, sx, sy, 0.98, INK);
  disc(c, sx, sy, 0.9, '#565f86');
  disc(c, sx - 0.28, sy - 0.3, 0.3, 'rgba(200,214,255,.35)');
  c.beginPath();
  c.ellipse(sx, sy + 0.05, 0.9, 0.36, 0, 0.1, Math.PI - 0.1);
  c.strokeStyle = '#ffcb45';
  c.lineWidth = 0.17;
  c.stroke();
}

/** What moves without being a thing: an arrow on a belt, a bit of foam on water. */
export function drawMark(c: Ctx, m: Mark): void {
  c.save();
  c.transform(1, 0.5, -1, 0.5, isoX(m.x, m.y), isoY(m.x, m.y, m.z));
  c.rotate(m.a);
  c.globalAlpha = m.k * (m.water ? 0.6 : 1);
  if (m.water) {
    c.fillStyle = '#d8f1ff';
    c.fillRect(-0.3, -0.04, 0.6, 0.08);
  } else {
    c.beginPath();
    c.moveTo(-0.14, -0.26);
    c.lineTo(0.14, 0);
    c.lineTo(-0.14, 0.26);
    c.strokeStyle = '#ffcb45';
    c.lineWidth = 0.13;
    c.stroke();
  }
  c.restore();
}
/** Wind, as far as anybody can see it. */
export function drawWind(c: Ctx, map: StreetMap, tick: number, t: number, shake: boolean): void {
  for (const { p, on, soon } of vents(map, tick)) {
    const { w, d } = p.size!;
    const top = (p.z ?? 0) + p.size!.h;
    const rattle = !on && soon < 1.1 && shake;
    if (!on && !rattle) continue;
    const n = on ? 14 : 5;
    for (let i = 0; i < n; i++) {
      const k = (t * (on ? 1.9 : 1) + i * 0.317) % 1;
      const [x, y] = [p.x + (((i * 7) % n) / n - 0.5) * w * 0.9, p.y + (((i * 11) % n) / n - 0.5) * d * 0.9];
      const z = top + k * (on ? p.gust!.up + 1 : 0.7);
      c.globalAlpha = Math.sin(k * Math.PI) * 0.6;
      c.fillStyle = '#e2edff';
      c.fillRect(isoX(x, y) - 0.03, isoY(x, y, z) - 0.4 * Z, 0.06, on ? 0.8 : 0.2);
    }
    c.globalAlpha = 1;
  }
}
