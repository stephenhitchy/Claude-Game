import { PRIZE_STATE, RING } from '../../shared/sim/prize.ts';
import type { PrizeRow } from '../../shared/sim/round.ts';
import { isoX, isoY, Z } from './iso.ts';

/** The capture ring, flat. Same rules as the 3D one: carpet, a band that fills, red when argued over. */
export function drawRing(c: CanvasRenderingContext2D, [, xx, yy, v, , progress, state, ms]: PrizeRow, colour: string, t: number): void {
  const gold = v >= 10;
  c.save();
  c.translate(isoX(xx / 100, yy / 100), isoY(xx / 100, yy / 100));
  c.save();
  c.scale(Math.SQRT2, Math.SQRT1_2);
  const circle = (r: number, from = 0, to = 1) => {
    c.beginPath();
    c.arc(0, 0, r, from * Math.PI * 2 - Math.PI / 2, to * Math.PI * 2 - Math.PI / 2);
  };
  const landing = state === PRIZE_STATE.landing;
  const fight = state === PRIZE_STATE.contested;
  c.globalAlpha = landing ? 0.4 : 0.6;
  c.fillStyle = fight && Math.sin(t * 16) > 0 ? '#ff3b55' : '#a51c46';
  circle(RING);
  c.fill();
  c.globalAlpha = 1;
  c.lineWidth = 0.09;
  c.strokeStyle = '#ffcf5a';
  circle(RING - 0.05);
  c.stroke();
  c.lineWidth = 0.22;
  c.strokeStyle = 'rgba(19,28,56,.6)';
  circle(RING + 0.16);
  c.stroke();
  if (!landing && progress > 0) {
    c.strokeStyle = colour;
    circle(RING + 0.16, 0, progress / 100);
    c.stroke();
  }
  c.restore();
  // The thing itself, on its way down or hanging there.
  const h = 1.5 + Math.sin(t * 2.2) * 0.08 + (landing ? Math.min(9, (ms / 450) ** 2 * 9) : 0);
  if (!landing || ms < 600) {
    c.translate(0, -h * Z);
    c.lineWidth = 0.07;
    c.strokeStyle = '#131c38';
    c.lineJoin = 'round';
    c.fillStyle = gold ? '#ffd45c' : '#8fe8ff';
    c.beginPath();
    if (gold) {
      c.moveTo(-0.3, 0.45);
      c.quadraticCurveTo(-0.38, -0.3, 0.32, -0.55);
      c.quadraticCurveTo(0.42, 0.15, -0.3, 0.45);
    } else {
      c.moveTo(-0.28, -0.32);
      c.lineTo(0.28, -0.32);
      c.lineTo(0.46, -0.08);
      c.lineTo(0, 0.42);
      c.lineTo(-0.46, -0.08);
    }
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}
