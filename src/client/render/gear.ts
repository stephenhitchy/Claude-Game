import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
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
    default:
  }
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
