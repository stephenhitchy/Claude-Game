import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { FLAT } from './fame.ts';
import { type Ctx, INK, PAL, shade } from './iso.ts';

const TAU = Math.PI * 2;
const line = (c: Ctx, w = 0.05) => {
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineJoin = c.lineCap = 'round';
};

/**
 * Weapons drawn pointing right from the grip at 0,0, about one unit long.
 * The same drawing is held, thrown, lying in the street and shown on the HUD.
 */
export function drawWeapon(c: Ctx, id: WeaponId, t = 0, charges = 9): void {
  c.save();
  line(c);
  switch (id) {
    case 'pan': {
      c.fillStyle = '#8a4b2f';
      c.beginPath();
      c.roundRect(-0.12, -0.07, 0.48, 0.14, 0.06);
      c.fill();
      c.stroke();
      c.fillStyle = '#4a5684';
      c.beginPath();
      c.ellipse(0.68, 0, 0.37, 0.34, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#2b3563';
      c.beginPath();
      c.ellipse(0.68, 0, 0.27, 0.245, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.lineWidth = 0.045;
      c.beginPath();
      c.arc(0.68, 0, 0.2, 3.5, 4.6);
      c.stroke();
      if (charges <= 3) {
        line(c, 0.035);
        c.beginPath();
        c.moveTo(0.52, -0.16);
        c.lineTo(0.66, 0.02);
        c.lineTo(0.6, 0.16);
        c.stroke();
      }
      break;
    }
    case 'bat': {
      c.fillStyle = '#d99a56';
      c.beginPath();
      c.moveTo(-0.16, -0.05);
      c.lineTo(0.35, -0.07);
      c.quadraticCurveTo(0.72, -0.16, 1.0, -0.13);
      c.quadraticCurveTo(1.12, 0, 1.0, 0.13);
      c.quadraticCurveTo(0.72, 0.16, 0.35, 0.07);
      c.lineTo(-0.16, 0.05);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#c22f66';
      c.fillRect(-0.1, -0.05, 0.28, 0.1);
      c.fillStyle = '#d99a56';
      c.beginPath();
      c.ellipse(-0.18, 0, 0.05, 0.09, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.4)';
      c.beginPath();
      c.moveTo(0.55, -0.07);
      c.lineTo(0.95, -0.075);
      c.stroke();
      if (charges <= 2) {
        line(c, 0.035);
        c.beginPath();
        c.moveTo(0.5, -0.1);
        c.lineTo(0.58, 0);
        c.lineTo(0.52, 0.1);
        c.stroke();
      }
      break;
    }
    case 'duck':
      drawDuck(c, 0.35, 0.05, 0.9, t, 0);
      break;
    case 'button': {
      c.translate(0.3, 0.05);
      c.fillStyle = '#5a3fb0';
      c.beginPath();
      c.roundRect(-0.34, -0.02, 0.68, 0.3, 0.07);
      c.fill();
      c.stroke();
      c.fillStyle = shade('#5a3fb0', 0.3);
      c.beginPath();
      c.ellipse(0, 0, 0.33, 0.13, 0, 0, TAU);
      c.fill();
      c.stroke();
      const glow = 0.5 + 0.5 * Math.sin(t * 5);
      c.fillStyle = shade(PAL.rose, glow * 0.35);
      c.beginPath();
      c.ellipse(0, -0.07, 0.2, 0.09, 0, 0, Math.PI);
      c.ellipse(0, -0.14, 0.2, 0.09, 0, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.font = '700 .24px "Fira Sans", sans-serif';
      c.textAlign = 'center';
      c.fillText('?', 0, 0.24);
      break;
    }
    case 'plunger': {
      c.fillStyle = '#d99a56';
      c.beginPath();
      c.roundRect(-0.18, -0.055, 0.82, 0.11, 0.05);
      c.fill();
      c.stroke();
      c.fillStyle = '#e2483d';
      c.beginPath();
      c.moveTo(0.6, -0.1);
      c.quadraticCurveTo(0.72, -0.34, 1.0, -0.33);
      c.quadraticCurveTo(0.9, 0, 1.0, 0.33);
      c.quadraticCurveTo(0.72, 0.34, 0.6, 0.1);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.beginPath();
      c.moveTo(0.76, -0.2);
      c.quadraticCurveTo(0.8, -0.25, 0.88, -0.26);
      c.stroke();
      // The rope, coiled, in a manner of speaking.
      line(c, 0.05);
      c.strokeStyle = '#f3ead7';
      for (const x of [0.06, 0.16, 0.26]) {
        c.beginPath();
        c.ellipse(x, 0, 0.05, 0.13, 0.25, 0, TAU);
        c.stroke();
      }
      break;
    }
    case 'soda': {
      // It is not going to stay shut for long.
      c.translate(0.32, 0);
      c.rotate(0.9 + Math.sin(t * 31) * 0.05);
      const w = 1 + 0.06 * Math.sin(t * 27);
      c.scale(w, 2 - w);
      c.fillStyle = '#ff5d8f';
      c.beginPath();
      c.moveTo(-0.07, -0.46);
      c.lineTo(0.07, -0.46);
      c.quadraticCurveTo(0.08, -0.3, 0.2, -0.2);
      c.lineTo(0.2, 0.34);
      c.quadraticCurveTo(0, 0.42, -0.2, 0.34);
      c.lineTo(-0.2, -0.2);
      c.quadraticCurveTo(-0.08, -0.3, -0.07, -0.46);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.fillRect(-0.2, -0.06, 0.4, 0.2);
      c.strokeRect(-0.2, -0.06, 0.4, 0.2);
      c.fillStyle = PAL.lamp;
      c.beginPath();
      c.roundRect(-0.09, -0.58, 0.18, 0.13, 0.03);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 4; i++) {
        const k = (t * 1.3 + i * 0.27) % 1;
        c.beginPath();
        c.arc(-0.1 + i * 0.07, 0.3 - k * 0.5, 0.025, 0, TAU);
        c.fill();
      }
      break;
    }
    case 'mic': {
      c.fillStyle = '#2b3563';
      c.beginPath();
      c.moveTo(-0.16, -0.06);
      c.lineTo(0.5, -0.12);
      c.lineTo(0.5, 0.12);
      c.lineTo(-0.16, 0.06);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ff5d98';
      c.fillRect(0.42, -0.12, 0.09, 0.24);
      c.fillStyle = '#cfd8f5';
      c.beginPath();
      c.arc(0.7, 0, 0.24, 0, TAU);
      c.fill();
      c.stroke();
      c.lineWidth = 0.025;
      for (const k of [-0.12, 0, 0.12]) {
        c.beginPath();
        c.moveTo(0.7 + k, -0.2);
        c.lineTo(0.7 + k, 0.2);
        c.moveTo(0.5, k);
        c.lineTo(0.9, k);
        c.stroke();
      }
      break;
    }
    case 'disco': {
      c.translate(0.35, 0.02);
      c.fillStyle = '#9fb2ee';
      c.beginPath();
      c.arc(0, 0, 0.35, 0, TAU);
      c.fill();
      c.save();
      c.clip();
      const cols = ['#ffffff', '#ff8ab8', '#8fe8ff', '#ffe08a', '#c9a6ff', '#7d8fd6'];
      for (let y = -3; y < 4; y++) {
        const half = Math.sqrt(Math.max(0, 0.35 * 0.35 - (y * 0.1 + 0.05) ** 2));
        for (let x = -3; x < 4; x++) {
          c.fillStyle = cols[Math.abs(x * 7 + y * 3 + Math.floor(t * 5)) % cols.length]!;
          c.globalAlpha = 0.75;
          c.fillRect(((x + ((t * 0.8) % 1)) / 3.4) * half, y * 0.1, half / 3.9, 0.085);
        }
      }
      c.restore();
      c.beginPath();
      c.arc(0, 0, 0.35, 0, TAU);
      c.stroke();
      c.fillStyle = '#5a6794';
      c.beginPath();
      c.roundRect(-0.07, -0.5, 0.14, 0.17, 0.03);
      c.fill();
      c.stroke();
      c.strokeStyle = PAL.lamp;
      c.beginPath();
      c.arc(0.12, -0.49, 0.08, 0, TAU);
      c.stroke();
      break;
    }
    case 'umbrella': {
      // Shut, with a duck on the end of it.
      c.strokeStyle = '#a8703a';
      c.lineWidth = 0.09;
      c.beginPath();
      c.moveTo(0.3, 0);
      c.lineTo(-0.06, 0);
      c.quadraticCurveTo(-0.24, 0, -0.2, 0.16);
      c.stroke();
      line(c);
      c.fillStyle = '#5a46b8';
      c.beginPath();
      c.moveTo(0.14, -0.15);
      c.quadraticCurveTo(0.6, -0.17, 1.02, 0);
      c.quadraticCurveTo(0.6, 0.17, 0.14, 0.15);
      c.quadraticCurveTo(0.24, 0, 0.14, -0.15);
      c.fill();
      c.stroke();
      c.fillStyle = '#ff5d98';
      c.beginPath();
      c.moveTo(0.17, 0.02);
      c.quadraticCurveTo(0.6, 0.05, 1.0, 0.0);
      c.quadraticCurveTo(0.6, 0.14, 0.16, 0.12);
      c.fill();
      c.fillStyle = '#e8edff';
      c.fillRect(1.0, -0.02, 0.16, 0.04);
      c.fillStyle = '#ff2f4a';
      c.beginPath();
      c.arc(1.02, 0, 0.045, 0, TAU);
      c.fill();
      break;
    }
    case 'chair': {
      c.translate(0.34, 0.1);
      line(c);
      c.beginPath();
      for (const x of [-0.26, 0, 0.26]) {
        c.moveTo(0, 0.16);
        c.lineTo(x, 0.3);
      }
      c.moveTo(0, 0);
      c.lineTo(0, 0.2);
      c.stroke();
      c.fillStyle = INK;
      for (const x of [-0.27, 0, 0.27]) {
        c.beginPath();
        c.arc(x, 0.33, 0.05, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#23b3a8';
      c.beginPath();
      c.roundRect(-0.36, -0.52, 0.16, 0.46, 0.08);
      c.fill();
      c.stroke();
      c.beginPath();
      c.roundRect(-0.3, -0.08, 0.58, 0.14, 0.07);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-0.08, -0.22);
      c.lineTo(0.2, -0.22);
      c.moveTo(0.05, -0.22);
      c.lineTo(0.05, -0.08);
      c.stroke();
      break;
    }
    case 'label': {
      c.translate(0.34, 0);
      c.rotate(-0.12);
      line(c);
      c.fillStyle = '#efc58a';
      c.beginPath();
      c.moveTo(-0.27, 0.42);
      c.lineTo(-0.27, -0.22);
      c.lineTo(-0.13, -0.42);
      c.lineTo(0.13, -0.42);
      c.lineTo(0.27, -0.22);
      c.lineTo(0.27, 0.42);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(0, -0.27, 0.05, 0, TAU);
      c.fill();
      c.strokeStyle = '#e0243f';
      c.lineWidth = 0.075;
      c.beginPath();
      c.moveTo(0.14, 0.26);
      c.quadraticCurveTo(0.2, 0.02, -0.06, 0.02);
      c.stroke();
      c.fillStyle = '#e0243f';
      c.beginPath();
      c.moveTo(-0.2, 0.02);
      c.lineTo(-0.04, -0.12);
      c.lineTo(-0.04, 0.16);
      c.fill();
      break;
    }
    case 'goose': {
      c.translate(0.3, 0.06);
      line(c);
      c.strokeStyle = '#ff9a2e';
      c.beginPath();
      for (const x of [-0.06, 0.06]) {
        c.moveTo(x, 0.22);
        c.lineTo(x, 0.4);
        c.lineTo(x + 0.1, 0.4);
      }
      c.stroke();
      line(c);
      c.fillStyle = '#fbf7f0';
      c.beginPath();
      c.moveTo(-0.44, -0.06);
      c.quadraticCurveTo(-0.2, 0.04, 0.02, -0.04);
      c.quadraticCurveTo(0.2, -0.2, 0.13, -0.42);
      c.quadraticCurveTo(0.14, -0.58, 0.28, -0.55);
      c.quadraticCurveTo(0.38, -0.5, 0.32, -0.38);
      c.quadraticCurveTo(0.4, -0.02, 0.24, 0.16);
      c.quadraticCurveTo(-0.02, 0.36, -0.28, 0.14);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#e8344f';
      c.beginPath();
      c.moveTo(-0.16, 0.02);
      c.lineTo(0.1, -0.06);
      c.lineTo(0.12, 0.2);
      c.lineTo(-0.12, 0.24);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ff9a2e';
      c.beginPath();
      c.moveTo(0.34, -0.5);
      c.lineTo(0.54, -0.42);
      c.lineTo(0.33, -0.38);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(0.26, -0.46, 0.03, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(0.18, -0.55);
      c.lineTo(0.33, -0.49);
      c.stroke();
      break;
    }
    case 'trolley': {
      c.translate(0.34, 0.06);
      c.fillStyle = 'rgba(223,230,255,.28)';
      c.beginPath();
      c.moveTo(-0.36, -0.3);
      c.lineTo(0.5, -0.24);
      c.lineTo(0.38, 0.14);
      c.lineTo(-0.28, 0.16);
      c.closePath();
      c.fill();
      c.fillStyle = '#6fbf5a';
      c.beginPath();
      c.arc(0.14, 0, 0.12, 0, TAU);
      c.fill();
      c.strokeStyle = '#eef2ff';
      c.lineWidth = 0.035;
      for (let i = 1; i < 5; i++) {
        c.beginPath();
        c.moveTo(-0.36 + i * 0.172, -0.3 + i * 0.012);
        c.lineTo(-0.28 + i * 0.132, 0.16);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-0.32, -0.08);
      c.lineTo(0.44, -0.05);
      c.stroke();
      line(c);
      c.beginPath();
      c.moveTo(-0.36, -0.3);
      c.lineTo(0.5, -0.24);
      c.lineTo(0.38, 0.14);
      c.lineTo(-0.28, 0.16);
      c.closePath();
      c.moveTo(-0.28, 0.16);
      c.lineTo(-0.22, 0.32);
      c.lineTo(0.36, 0.32);
      c.stroke();
      c.strokeStyle = '#ff3f5f';
      c.lineWidth = 0.1;
      c.beginPath();
      c.moveTo(-0.52, -0.4);
      c.lineTo(-0.36, -0.32);
      c.stroke();
      line(c, 0.04);
      c.fillStyle = '#23233a';
      for (const x of [-0.18, 0.32]) {
        c.beginPath();
        c.arc(x, 0.4, 0.075, 0, TAU);
        c.fill();
        c.stroke();
      }
      break;
    }
    case 'balloons':
      c.translate(0.3, 0.34);
      drawBalloons(c, t, 0.62);
      break;
    case 'eyes':
      for (const [x, k] of [[0.12, 1], [0.6, -1]] as const) googly(c, x, 0, 0.26, t * 2.2 * k + x * 9);
      break;
    case 'drink': {
      c.translate(0.32, 0);
      c.rotate(0.25);
      c.fillStyle = '#5ee08a';
      c.beginPath();
      c.roundRect(-0.18, -0.36, 0.36, 0.72, 0.07);
      c.fill();
      c.stroke();
      c.fillStyle = '#cfd8f5';
      c.fillRect(-0.15, -0.41, 0.3, 0.07);
      c.strokeRect(-0.15, -0.41, 0.3, 0.07);
      c.fillStyle = '#131c38';
      c.beginPath();
      c.moveTo(0.06, -0.26);
      c.lineTo(-0.11, 0.03);
      c.lineTo(0, 0.03);
      c.lineTo(-0.05, 0.27);
      c.lineTo(0.12, -0.05);
      c.lineTo(0.01, -0.05);
      c.closePath();
      c.fill();
      // Off, by the look of it.
      c.fillStyle = '#b6ff5a';
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.7 + i / 3) % 1;
        c.globalAlpha = 1 - k;
        c.beginPath();
        c.arc(-0.08 + i * 0.08 + Math.sin(t * 3 + i) * 0.03, -0.44 - k * 0.24, 0.045, 0, TAU);
        c.fill();
      }
      break;
    }
    default:
      FLAT[id]?.(c, t, charges);
  }
  c.restore();
}

/** Three of them, tied at 0,0. `s` is how big. */
export function drawBalloons(c: Ctx, t: number, s: number): void {
  c.save();
  c.scale(s, s);
  const all = [[-0.42, -1.25, '#ff5d98', 0], [0.42, -1.3, '#6fc6ff', 2], [0, -1.62, '#ffd23f', 4]] as const;
  line(c, 0.035 / s);
  c.strokeStyle = '#f3ead7';
  for (const [x, y, , k] of all) {
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(x * 0.2, y * 0.5, x + Math.sin(t * 1.7 + k) * 0.06, y + 0.36);
    c.stroke();
  }
  line(c, 0.05 / s);
  for (const [x, y, col, k] of all) {
    const dx = Math.sin(t * 1.7 + k) * 0.06;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x + dx, y, 0.31, 0.38, 0, 0, TAU);
    c.moveTo(x + dx - 0.05, y + 0.44);
    c.lineTo(x + dx, y + 0.36);
    c.lineTo(x + dx + 0.05, y + 0.44);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath();
    c.ellipse(x + dx - 0.12, y - 0.15, 0.05, 0.1, 0.5, 0, TAU);
    c.fill();
  }
  c.restore();
}

/** One eye. The pupil goes where it likes. */
export function googly(c: Ctx, x: number, y: number, r: number, roll: number): void {
  c.save();
  line(c, Math.max(0.03, r * 0.18));
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(x + Math.cos(roll) * r * 0.42, y + Math.abs(Math.sin(roll)) * r * 0.45, r * 0.5, 0, TAU);
  c.fill();
  c.restore();
}

/** The duck, centred on its belly. `alarm` 0-1 makes it swell and redden. */
export function drawDuck(c: Ctx, x: number, y: number, s: number, t: number, alarm: number): void {
  c.save();
  c.translate(x, y);
  const throb = 1 + alarm * 0.16 * Math.sin(t * (18 + alarm * 30));
  c.scale(s * throb, s * (2 - throb));
  line(c, 0.055);
  const body = alarm > 0 && Math.sin(t * (18 + alarm * 30)) > 0.2 ? '#ff7a4d' : '#ffd23f';
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-0.42, -0.06);
  c.quadraticCurveTo(-0.52, -0.26, -0.36, -0.24);
  c.quadraticCurveTo(-0.2, -0.1, 0.05, -0.12);
  c.quadraticCurveTo(0.38, -0.08, 0.34, 0.1);
  c.quadraticCurveTo(0.26, 0.28, -0.06, 0.28);
  c.quadraticCurveTo(-0.38, 0.26, -0.42, -0.06);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(0.14, -0.28, 0.21, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = '#ff8a2b';
  c.beginPath();
  c.moveTo(0.32, -0.33);
  c.quadraticCurveTo(0.54, -0.32, 0.5, -0.24);
  c.quadraticCurveTo(0.42, -0.18, 0.31, -0.2);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0.2, -0.33, 0.045, 0, TAU);
  c.fill();
  // Angry eyebrow: the only warning label it has.
  c.lineWidth = 0.045;
  c.beginPath();
  c.moveTo(0.1, -0.43);
  c.lineTo(0.27, -0.38);
  c.stroke();
  c.strokeStyle = shade(body, -0.25);
  c.beginPath();
  c.arc(-0.08, 0.02, 0.15, 0.3, 2.6);
  c.stroke();
  // Fuse on its back, burning down.
  line(c, 0.045);
  c.beginPath();
  c.moveTo(-0.16, -0.12);
  c.quadraticCurveTo(-0.22, -0.34, -0.1, -0.42);
  c.stroke();
  if (alarm > 0) {
    c.fillStyle = Math.sin(t * 40) > 0 ? '#fff' : PAL.lamp;
    c.beginPath();
    c.arc(-0.1, -0.43, 0.07 + 0.03 * Math.sin(t * 50), 0, TAU);
    c.fill();
  }
  c.restore();
}
