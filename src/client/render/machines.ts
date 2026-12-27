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
  loo(p, _c, x, y) {
    p.box('#2f62c8', x - 0.5, y - 0.5, 0, 1, 1, 1.75);
    p.box('#e8edff', x - 0.53, y - 0.53, 1.75, 1.06, 1.06, 0.14);
    p.onLeft(x - 0.5, y + 0.5, 1.75, (k) => {
      k.fillStyle = '#79b6ff';
      k.fillRect(0.14, 0.14, 0.72, 1.5);
      k.fillStyle = '#152149';
      k.fillRect(0.26, 0.26, 0.48, 0.16);
      k.fillStyle = '#ff2f4a';
      k.fillRect(0.58, 0.62, 0.2, 0.1);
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
  ore(_p, c, x, y) {
    const [sx, sy] = [isoX(x, y), isoY(x, y)];
    for (const [w, col] of [[0.1, INK], [0, '#6b4c44']] as const) for (const [dx, dy, r] of [[-0.62, -0.32, 0.48], [0.62, -0.36, 0.5], [0, -0.52, 0.66], [0.12, -1.06, 0.46], [-0.34, -0.9, 0.38]] as const) disc(c, sx + dx, sy + dy, r + w, col);
    disc(c, sx - 0.14, sy - 1.1, 0.24, '#8a6858');
    c.beginPath();
    for (const [i, [dx, dy]] of ([[-0.86, -0.42], [-0.44, -0.74], [-0.02, -0.5], [0.36, -0.86], [0.84, -0.5]] as const).entries()) i ? c.lineTo(sx + dx, sy + dy) : c.moveTo(sx + dx, sy + dy);
    for (const [w, col] of [[0.3, INK], [0.19, '#ffcf4a']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineJoin = c.lineCap = 'round';
      c.stroke();
    }
    for (const [dx, dy] of [[-0.6, -0.68], [0.1, -0.3], [0.5, -0.56]] as const) disc(c, sx + dx, sy + dy, 0.09, '#fff0a8');
  },
  bell(p, c, x, y) {
    p.box('#4a2c28', x - 0.25, y - 0.25, 0, 0.5, 0.5, 0.08);
    p.box('#7a4a30', x - 0.07, y - 0.07, 0.06, 0.14, 0.14, 2.1);
    const [sx, sy] = [isoX(x, y) + 0.34, isoY(x, y, 1.9)];
    c.beginPath();
    c.moveTo(sx - 0.34, sy - 0.22);
    c.lineTo(sx, sy - 0.12);
    c.moveTo(sx, sy + 0.3);
    c.lineTo(sx, sy + 1.05);
    c.strokeStyle = '#d83a6a';
    c.lineWidth = 0.07;
    c.stroke();
    c.beginPath();
    c.moveTo(sx - 0.28, sy + 0.3);
    c.quadraticCurveTo(sx - 0.16, sy + 0.2, sx - 0.16, sy);
    c.arc(sx, sy, 0.16, Math.PI, 0);
    c.quadraticCurveTo(sx + 0.16, sy + 0.2, sx + 0.28, sy + 0.3);
    c.closePath();
    c.fillStyle = '#ffcf4a';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.06;
    c.stroke();
    disc(c, sx, sy + 1.08, 0.11, '#d83a6a');
  },
};
/** Mouth open, waiting. Mouth shut, busy. */
export function drawFlytrap(c: Ctx, x: number, y: number, shut: boolean, t: number): void {
  const [sx, sy] = [isoX(x, y), isoY(x, y)];
  c.save();
  c.translate(sx, sy);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.06;
  for (let i = 0; i < 6; i++) {
    c.save();
    c.scale(1, 0.55);
    c.rotate((i / 6) * TAU + 0.3);
    c.beginPath();
    c.ellipse(0.6, 0, 0.5, 0.2, 0, 0, TAU);
    c.fillStyle = i % 2 ? '#3f8a48' : '#4f9a4a';
    c.fill();
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-0.2, -0.4, 0, -0.8);
  c.lineWidth = 0.28;
  c.stroke();
  c.strokeStyle = '#4f9a4a';
  c.lineWidth = 0.18;
  c.stroke();
  c.translate(0, -0.95 + (shut ? 0.05 * Math.sin(t * 22) : 0));
  c.rotate(shut ? 0 : Math.sin(t * 1.3 + x) * 0.05);
  c.strokeStyle = INK;
  c.lineWidth = 0.06;
  const gape = shut ? 0.1 : 0.62;
  for (const s of [1, -1]) {
    c.beginPath();
    c.ellipse(0, s * gape * 0.55, 0.66, 0.3 + gape * 0.34, 0, 0, TAU);
    c.fillStyle = shut ? '#5fae4f' : s < 0 ? '#ff4f7a' : '#e03a68';
    c.fill();
    c.stroke();
    c.fillStyle = '#fff6d8';
    for (let i = 0; i < 6; i++) {
      const u = -0.5 + i * 0.2;
      const e = s * (gape * 0.55 + (0.3 + gape * 0.34) * Math.sqrt(1 - (u / 0.66) ** 2));
      c.beginPath();
      c.moveTo(u - 0.06, shut ? 0 : e);
      c.lineTo(u + 0.06, shut ? 0 : e);
      c.lineTo(u, shut ? s * 0.2 : e - s * 0.24);
      c.fill();
    }
  }
  c.restore();
}
/** `creak` while the chain is thinking about it. */
export function drawChandelier(c: Ctx, x: number, y: number, z: number, creak: boolean, floor: number, r: number, t: number): void {
  const sx = isoX(x, y);
  if (z > floor + 0.2) for (const k of creak ? [1, 0.6, 0.25] : []) {
    c.beginPath();
    c.ellipse(sx, isoY(x, y, floor), (r * k + Math.sin(t * 20) * 0.05) * 1.41, (r * k + Math.sin(t * 20) * 0.05) * 0.707, 0, 0, TAU);
    c.strokeStyle = '#ff4f9a';
    c.lineWidth = 0.12;
    c.stroke();
  }
  c.save();
  c.translate(sx, isoY(x, y, z));
  if (creak) c.rotate(Math.sin(t * 34) * 0.05);
  c.lineCap = 'round';
  const line = (w: number, col: string) => {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  };
  c.beginPath();
  c.moveTo(0, -1.4);
  c.lineTo(0, -18);
  line(0.12, INK);
  line(0.05, '#d8a63f');
  for (const [k, h, n] of [[1, 0.34, 14], [0.62, 0.78, 9], [0.28, 1.14, 5]] as const) {
    const [rx, ry, cy] = [r * k * 1.33, r * k * 0.66, -h * Z];
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * rx, cy);
      c.quadraticCurveTo(s * rx * 0.4, cy - 0.3, 0, -1.4 * Z);
      line(0.09, INK);
      line(0.05, '#d8a63f');
    }
    c.beginPath();
    c.ellipse(0, cy, rx, ry, 0, 0, TAU);
    line(0.2, INK);
    line(0.12, '#ffcf4a');
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const [px, py] = [Math.cos(a) * rx, cy + Math.sin(a) * ry];
      c.fillStyle = '#fff3de';
      c.fillRect(px - 0.04, py - 0.28, 0.08, 0.26);
      disc(c, px, py - 0.36, 0.08, '#ffd98a');
    }
  }
  c.restore();
}
/** Whoever is lifting the furniture. */
export function drawGhost(c: Ctx, x: number, y: number, z: number, k: number, t: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y, z) + Math.sin(t * 5) * 0.08);
  c.globalAlpha = 0.78 * k;
  c.beginPath();
  c.moveTo(-0.48, 0.1);
  c.quadraticCurveTo(-0.56, -1.3, 0, -1.34);
  c.quadraticCurveTo(0.56, -1.3, 0.48, 0.1);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(0.36 - i * 0.24, i % 2 ? 0.24 : -0.12, 0.24 - i * 0.24, 0.08);
  c.closePath();
  c.fillStyle = '#e8f8ff';
  c.fill();
  c.strokeStyle = '#6fb8e8';
  c.lineWidth = 0.05;
  c.stroke();
  for (const s of [-0.16, 0.16]) {
    c.beginPath();
    c.ellipse(s, -0.86, 0.08, 0.13, 0, 0, TAU);
    c.fillStyle = INK;
    c.fill();
  }
  c.beginPath();
  c.ellipse(0, -0.58, 0.13, 0.1, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(-0.4, -1.12);
  c.quadraticCurveTo(0, -1.4, 0.4, -1.12);
  c.lineTo(0.62, -1.62);
  c.quadraticCurveTo(0.1, -1.95, -0.4, -1.12);
  c.fillStyle = '#ff8ab0';
  c.fill();
  disc(c, 0.64, -1.6, 0.11, '#ffffff');
  c.restore();
}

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
