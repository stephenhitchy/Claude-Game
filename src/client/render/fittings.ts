import type { StreetMap } from '../../shared/sim/chaos/maps.ts';
import { rideAt } from '../../shared/sim/movement.ts';
import { spun, type Spinner } from '../../shared/sim/chaos/works.ts';
import type { OwlView } from '../net/game.ts';
import { type Ctx, INK, isoX, isoY, Z } from './iso.ts';

/** A building's own moving parts, for the flat view. */
const TAU = Math.PI * 2;
const stroke = (c: Ctx, w: number, col: string) => {
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
  c.strokeRect(x, y, w, h);
};

/** A picture with somebody in it, a hatch, a hollow trunk: anything you can walk into and not come back out of. */
export function drawPassage(c: Ctx, x: number, y: number, z: number, look: string, t: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y, z));
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  if (look === 'portrait' || look === 'mirror') {
    box(c, -0.42, -1.9 * Z - 0.1, 0.84, 1.9 * Z, '#ffcf4a');
    box(c, -0.32, -1.8 * Z - 0.08, 0.64, 1.68 * Z, '#5a3fa8');
    c.fillStyle = '#cfe0f0';
    c.beginPath();
    c.ellipse(0, -1.25 * Z, 0.17, 0.2, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#ffe9a0';
    for (const s of [-0.06, 0.06]) c.fillRect(s - 0.02, -1.28 * Z, 0.045, 0.045);
  } else if (look === 'fire') {
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#8fe05a' : '#6ff2cf';
      c.beginPath();
      c.ellipse(-0.4 + i * 0.2, -0.3, 0.13, 0.3 + 0.12 * Math.sin(t * 9 + i * 2), 0, 0, TAU);
      c.fill();
    }
  } else {
    c.beginPath();
    c.ellipse(0, 0, 0.62, 0.32, 0, 0, TAU);
    c.fillStyle = '#14101f';
    c.fill();
    stroke(c, 0.1, look === 'hollow' ? '#6a4a34' : '#8d97c8');
    c.beginPath();
    c.ellipse(0, 0, 0.36 + 0.06 * Math.sin(t * 3), 0.18, 0, 0, TAU);
    stroke(c, 0.05, '#6ff2cf');
  }
  c.restore();
}

/** Whatever goes round, as seen from above and to one side. */
export function drawSpinner(c: Ctx, s: Spinner, tick: number): void {
  const { a } = spun(s, tick);
  const [cx, cy] = [isoX(s.x, s.y), isoY(s.x, s.y, s.z + 0.2)];
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx, isoY(s.x, s.y, 0));
  stroke(c, 0.22, INK);
  for (const [w, col] of [[0.42, INK], [0.3, s.look === 'jib' ? '#ffcb45' : s.look === 'signpost' ? '#ff5d98' : s.look === 'rotor' ? '#4a5290' : '#c98a55']] as const) for (let i = 0; i < s.arms; i++) {
    const q = a + (i / s.arms) * TAU;
    const [x, y] = [s.x + Math.cos(q) * s.r, s.y + Math.sin(q) * s.r];
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(isoX(x, y), isoY(x, y, s.z + 0.2));
    stroke(c, w, col);
  }
  c.beginPath();
  c.arc(cx, cy, 0.24, 0, TAU);
  c.fillStyle = '#eef2ff';
  c.fill();
  stroke(c, 0.06, INK);
}
/** Marks on a floor that goes round, so that you can see that it does. */
export function drawTurning(c: Ctx, x: number, y: number, z: number, r: number, turns: number, tick: number): void {
  const a = (tick / 30) * turns;
  for (let i = 0; i < 8; i++) {
    const [p, q] = [a + (i / 8) * TAU, a + ((i + 0.5) / 8) * TAU];
    c.beginPath();
    c.moveTo(isoX(x, y), isoY(x, y, z));
    for (const u of [p, (p + q) / 2, q]) c.lineTo(isoX(x + Math.cos(u) * r * 0.92, y + Math.sin(u) * r * 0.92), isoY(x + Math.cos(u) * r * 0.92, y + Math.sin(u) * r * 0.92, z));
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fill();
  }
}

/** Vines from somewhere up there, wires from one place to another, and whoever is on them. */
export function drawRides(c: Ctx, map: StreetMap, owls: readonly OwlView[], t: number): void {
  for (const [i, r] of (map.gigs?.rides ?? []).entries()) {
    const on = owls.find((o) => o.dead <= 0 && !!o.ride && (o.ride - 1) >> 1 === i);
    const [px, py, pz] = on ? [on.x, on.y, on.z + 1.2] : [r.a[0], r.a[1], r.a[2] + 1.2];
    c.lineCap = 'round';
    if (r.look === 'wire') {
      c.beginPath();
      for (let k = 0; k <= 10; k++) {
        const p = rideAt(r, false, k / 10);
        const [sx, sy] = [isoX(p.x, p.y), isoY(p.x, p.y, p.z + 1.5)];
        k ? c.lineTo(sx, sy) : c.moveTo(sx, sy);
      }
      stroke(c, 0.09, INK);
      stroke(c, 0.045, '#dfe6ff');
      c.beginPath();
      c.arc(isoX(px, py), isoY(px, py, pz), 0.15, 0, TAU);
      stroke(c, 0.06, '#ffcf4a');
      continue;
    }
    const mid = rideAt(r, false, 0.5);
    const sway = on ? 0 : Math.sin(t * 1.4 + i) * 0.14;
    const [hx, hy] = [isoX(px, py) + sway, isoY(px, py, pz)];
    c.beginPath();
    c.moveTo(isoX(mid.x, mid.y), isoY(mid.x, mid.y, Math.max(r.a[2], r.b[2]) + 7));
    c.quadraticCurveTo(hx, hy - 2.4, hx, hy);
    stroke(c, 0.16, INK);
    stroke(c, 0.09, '#5f9a48');
    c.beginPath();
    c.ellipse(hx, hy + 0.05, 0.14, 0.2, 0, 0, TAU);
    c.fillStyle = '#7ac05a';
    c.fill();
  }
}

export function drawBoulder(c: Ctx, x: number, y: number, z: number, rolled: number, r: number): void {
  const [sx, sy] = [isoX(x, y), isoY(x, y, z + r)];
  c.beginPath();
  c.arc(sx, sy, r * 1.12, 0, TAU);
  c.fillStyle = '#8f9f86';
  c.fill();
  stroke(c, 0.1, INK);
  c.save();
  c.clip();
  // Cracks going past, which is how you can tell.
  c.strokeStyle = '#5f6f58';
  c.lineWidth = 0.09;
  for (let i = 0; i < 4; i++) {
    const k = ((rolled / r + i * 1.57) % 3.14) - 1.57;
    c.beginPath();
    c.ellipse(sx, sy + Math.sin(k) * r, r * Math.cos(k), 0.2, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** `raise` is 0 to 1 on the way up, and 2 just after it has come down. */
export function drawArmor(c: Ctx, x: number, y: number, z: number, turn: number, raise: number): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y, z));
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  c.lineJoin = 'round';
  box(c, -0.34, -0.14, 0.68, 0.18, '#6a4230');
  for (const s of [-0.2, 0.06]) box(c, s, -0.72, 0.15, 0.6, '#8d97c8');
  box(c, -0.28, -1.36, 0.56, 0.7, '#b8c2e0');
  box(c, -0.17, -1.78, 0.34, 0.42, '#c7cff2');
  c.fillStyle = '#0f0a18';
  c.fillRect(-0.13, -1.62, 0.26, 0.07);
  c.fillStyle = '#6ff2cf';
  for (const s of [-0.08, 0.05]) c.fillRect(s, -1.61, 0.04, 0.045);
  c.fillStyle = '#d8264f';
  c.beginPath();
  c.ellipse(0.02, -1.95, 0.08, 0.2, 0.3, 0, TAU);
  c.fill();
  // The arm goes towards wherever it is facing.
  const s = Math.cos(turn) - Math.sin(turn) >= 0 ? 1 : -1;
  c.translate(0.26 * s, -1.22);
  c.scale(s, 1);
  c.rotate(raise > 1 ? 1.5 : -raise * 1.2);
  box(c, 0.1, -0.95, 0.07, 1.9, '#8a5638');
  c.beginPath();
  c.moveTo(0.16, -0.95);
  c.quadraticCurveTo(0.66, -0.86, 0.6, -0.4);
  c.lineTo(0.16, -0.5);
  c.closePath();
  c.fillStyle = '#f0f4ff';
  c.fill();
  c.stroke();
  c.restore();
}

export function drawLever(c: Ctx, x: number, y: number, z: number, pulled: boolean): void {
  c.save();
  c.translate(isoX(x, y), isoY(x, y, z));
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  box(c, -0.2, -0.24, 0.4, 0.26, '#5a6080');
  c.rotate(pulled ? 0.6 : -0.45);
  box(c, -0.04, -0.95, 0.08, 0.8, '#c7cff2');
  c.beginPath();
  c.arc(0, -0.98, 0.13, 0, TAU);
  c.fillStyle = '#ff3b4e';
  c.fill();
  c.stroke();
  c.restore();
}

/** All the lights are out. You can see as far as you can see. */
export function drawDark(c: Ctx, me: { x: number; y: number; z: number } | null, left: number, top: number, w: number, h: number, k: number): void {
  const [x, y] = me ? [isoX(me.x, me.y), isoY(me.x, me.y, me.z + 0.6)] : [left + w / 2, top + h / 2];
  const g = c.createRadialGradient(x, y, 1.5, x, y, 8.5);
  g.addColorStop(0, 'rgba(8,8,30,0)');
  g.addColorStop(1, `rgba(8,8,30,${0.74 * k})`);
  c.fillStyle = g;
  c.fillRect(left, top, w, h);
}
