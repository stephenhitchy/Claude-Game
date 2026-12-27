import type { HatId } from '../../shared/looks.ts';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import { drawWeapon } from './gear.ts';
import { type Ctx, INK, shade } from './iso.ts';

export type Mood = 'normal' | 'angry' | 'scared' | 'smug' | 'ouch' | 'dizzy' | 'happy' | 'dead' | 'strain' | 'bored';

/**
 * Everything the drawing can do. Callers may set as little as a colour and a
 * hat; the Animator (animator.ts) drives the rest from what is happening.
 */
export interface OwlPose {
  /** How much of them there is. Left out, all of it. Hats, and whatever they are holding, do not count. */
  veil?: number;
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

  /** + is squashed flat and wide, - is stretched tall. */
  squash?: number;
  /** Rotation about the feet, radians. */
  lean?: number;
  /** Rotation about the middle, for owls in flight. */
  spin?: number;
  /** Where the pupils go, -1 to 1 each way. */
  gaze?: { x: number; y: number };
  mood?: Mood;
  /** 0 normal, 1 the size of dinner plates. */
  wide?: number;
  /** 0 in the head, 1 out on stalks. */
  pop?: number;
  /** Beak: 0 shut, 1 screaming. */
  beak?: number;
  /** Feathers standing on end, 0-1. */
  ruffle?: number;
  /** Wear and tear from damage, 0 pristine to 1 barely an owl. */
  wear?: number;
  /** Covered in soot, 0-1. */
  soot?: number;
  /** Hat movement on its own spring. */
  hatLift?: number;
  hatTilt?: number;
  bald?: boolean;
  /** Wings: 0 folded, 1 straight out. */
  flap?: number;
  weapon?: WeaponId | null;
  /** It is an umbrella, and it is open. */
  up?: boolean;
  /** A label on the front, or only one that somebody else has put on the back. */
  paper?: 'front' | 'back';
  /** Screen angle the weapon points, and how far through a swing it is, -1 to 1. */
  aim?: number;
  swing?: number;
  giant?: boolean;
  charges?: number;
}

/** World facing angle to the owl's turn relative to the camera. */
export function turnFrom(worldAngle: number): number {
  return Math.atan2(Math.cos(worldAngle + Math.PI / 4), Math.sin(worldAngle + Math.PI / 4));
}
/** World angle to the angle it makes on screen. */
export function screenAngle(worldAngle: number): number {
  return Math.atan2((Math.cos(worldAngle) + Math.sin(worldAngle)) / 2, Math.cos(worldAngle) - Math.sin(worldAngle));
}

const TAU = Math.PI * 2;
const { sin, cos } = Math;
const dot = (c: Ctx, x: number, y: number, rx: number, ry = rx) => {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), 0, 0, TAU);
};
/** Repeatable noise from an index, for feathers that stay put. */
const jitter = (n: number) => {
  const v = sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Draw a night owl standing at 0,0 (between its feet), about 1.35 units tall.
 * Everything is vector so owls stay sharp from scoreboard icon to title screen.
 */
export function drawOwl(c: Ctx, p: OwlPose): void {
  const soot = p.soot ?? 0;
  const coat = soot > 0 ? mix(p.color, '#2a2d3d', soot * 0.85) : p.color;
  const dark = shade(coat, -0.32);
  const light = shade(coat, soot > 0.4 ? 0.12 : 0.5);
  const step = sin(p.t * 17);
  const breathe = sin(p.t * 2.4) * 0.012;
  const bob = p.run * Math.abs(cos(p.t * 17)) * 0.07 + (p.hop ?? 0);
  const wear = p.wear ?? 0;
  const squash = p.squash ?? 0;

  c.save();
  const full = c.globalAlpha;
  if (p.veil !== undefined) c.globalAlpha = full * p.veil;
  c.lineJoin = c.lineCap = 'round';
  if (p.spin) {
    c.translate(0, -0.6);
    c.rotate(p.spin);
    c.translate(0, 0.6);
  }

  // Feet stay on the ground while the body bobs.
  c.fillStyle = '#ff9d2e';
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  const splay = 1 + Math.max(0, squash) * 0.9;
  for (const side of [-1, 1]) {
    const lift = p.run * Math.max(0, step * side) * 0.13 + (p.hop ?? 0);
    const dangle = p.spin ? sin(p.t * 22 + side) * 0.05 : 0;
    dot(c, side * 0.17 * splay * cos(p.turn) + sin(p.turn) * 0.05, -0.03 - lift + dangle, 0.13, 0.075);
    c.fill();
    c.stroke();
  }

  c.translate(0, -0.06 - bob);
  c.rotate(
    (p.lean ?? 0) + (p.dash ? 0.22 : 0.07 * p.run) * sin(p.turn) + (p.stun && !p.spin ? sin(p.t * 26) * 0.12 : step * 0.045 * p.run),
  );
  const wide = 1 + squash * 0.55 - breathe + (p.dash ? 0.06 : 0);
  c.scale(Math.max(0.2, wide), Math.max(0.12, 1 - squash * 0.62 + breathe - (p.dash ? 0.06 : 0)));

  const flap = p.flap ?? (p.dash || p.happy ? 0.75 + sin(p.t * 38) * 0.35 : 0.08);
  const wing = (side: 1 | -1) => {
    const az = p.turn + side * 1.42;
    c.save();
    c.translate(sin(az) * 0.44, -0.62);
    c.rotate(-Math.sign(sin(az) || side) * (flap * 1.5 + p.run * 0.16 * (1 + step * side)));
    c.fillStyle = dark;
    dot(c, 0, 0.17, 0.13, 0.27);
    c.fill();
    c.stroke();
    if (flap > 0.5) {
      c.lineWidth = 0.035;
      for (const y of [0.2, 0.3]) {
        c.beginPath();
        c.arc(0, y, 0.07, 0.2, Math.PI - 0.2);
        c.stroke();
      }
      c.lineWidth = 0.05;
    }
    c.restore();
  };
  const wingBehind = ([1, -1] as const).filter((s) => cos(p.turn + s * 1.42) < 0);
  wingBehind.forEach(wing);
  const armBehind = p.weapon && sin(p.aim ?? 0) < -0.15;
  if (armBehind) arm(c, p, dark, full);

  // Loose feathers sticking out from behind the silhouette.
  const ruffle = Math.min(1.2, (p.ruffle ?? 0) + wear * 0.35);
  if (ruffle > 0.05) {
    c.fillStyle = dark;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.92 + (i / (n - 1)) * Math.PI * 1.16;
      const r = (0.1 + jitter(i + 3) * 0.17) * ruffle;
      const x = cos(a) * 0.44;
      const y = -0.62 + sin(a) * 0.52;
      c.beginPath();
      c.moveTo(x - sin(a) * 0.08, y + cos(a) * 0.08);
      c.lineTo(x + cos(a) * r * 1.4, y + sin(a) * r * 1.4);
      c.lineTo(x + sin(a) * 0.08, y - cos(a) * 0.08);
      c.closePath();
      c.fill();
      c.lineWidth = 0.035;
      c.stroke();
    }
    c.lineWidth = 0.05;
  }

  // Body: one egg with two ear tufts, so the silhouette reads as an owl.
  const tuft = 0.06 * sin(p.turn);
  // Ears speak too: pinned back when scared, up when angry.
  const ear = p.mood === 'scared' || p.mood === 'dead' ? 0.16 : p.mood === 'angry' || p.mood === 'strain' ? -0.07 : wear * 0.05;
  const egg = new Path2D();
  egg.moveTo(-0.46, -0.42);
  egg.bezierCurveTo(-0.5, -0.78, -0.46, -1.0, -0.4 + tuft - ear * 0.7, -1.3 + ear);
  egg.quadraticCurveTo(-0.25 + tuft, -1.13, -0.14, -1.14);
  egg.quadraticCurveTo(0, -1.17, 0.14, -1.14);
  egg.quadraticCurveTo(0.25 + tuft, -1.13, 0.4 + tuft + ear * 0.7, -1.3 + ear + wear * 0.12);
  egg.bezierCurveTo(0.46, -1.0, 0.5, -0.78, 0.46, -0.42);
  egg.bezierCurveTo(0.44, -0.1, 0.24, 0.02, 0, 0.02);
  egg.bezierCurveTo(-0.24, 0.02, -0.44, -0.1, -0.46, -0.42);
  egg.closePath();
  c.fillStyle = coat;
  c.fill(egg);
  c.save();
  c.clip(egg);
  c.fillStyle = shade(coat, -0.16);
  dot(c, 0.42, -0.5, 0.26, 0.8);
  c.fill();
  // Belly with a few feather scallops.
  if (cos(p.turn) > -0.35) {
    const bx = sin(p.turn) * 0.3;
    const bw = 0.3 * Math.max(0.35, cos(p.turn));
    c.fillStyle = light;
    dot(c, bx, -0.27, bw, 0.27);
    c.fill();
    c.strokeStyle = shade(coat, 0.12);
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
  // Bald patches where feathers used to be, with goosebumps.
  if (wear > 0.35) {
    for (let i = 0; i < Math.round(wear * 4); i++) {
      const x = (jitter(i + 21) - 0.5) * 0.7;
      const y = -0.2 - jitter(i + 33) * 0.5;
      c.fillStyle = soot > 0.5 ? '#6b5560' : '#ffc9b3';
      dot(c, x, y, 0.075, 0.06);
      c.fill();
      c.fillStyle = 'rgba(160,80,70,.55)';
      dot(c, x - 0.02, y, 0.01);
      c.fill();
      dot(c, x + 0.025, y - 0.015, 0.01);
      c.fill();
    }
  }
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 0.06;
  c.stroke(egg);

  face(c, p, coat);
  // On the front if it was their idea, and on the back if it was not. Either way it can be seen.
  if (p.paper && (p.paper === 'front' || cos(p.turn) < 0.5)) sticker(c, p.paper === 'front' ? -0.1 : 0.16);
  ([1, -1] as const).filter((s) => !wingBehind.includes(s)).forEach(wing);
  if (!p.bald) {
    c.save();
    // Nobody has told the hat.
    c.globalAlpha = full;
    c.translate(tuft * 0.6, -1.1 - (p.hatLift ?? 0));
    c.rotate(p.hatTilt ?? 0);
    drawHat(c, p.hat, p.turn);
    c.restore();
  }
  if (p.weapon && !armBehind) arm(c, p, dark, full);

  if (p.stun) {
    c.fillStyle = '#ffe27a';
    for (let i = 0; i < 3; i++) {
      const a = p.t * 7 + (i * TAU) / 3;
      star(c, cos(a) * 0.5, -1.42 + sin(a) * 0.13, 0.09);
    }
  }
  c.restore();
}

function mix(a: string, b: string, k: number): string {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const f = (s: number) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k);
  return `#${((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0')}`;
}

/** One wing round the grip, the weapon beyond it, swept through the swing. */
function arm(c: Ctx, p: OwlPose, dark: string, full: number): void {
  const side = cos(p.aim ?? 0) < 0 ? -1 : 1;
  const a = (p.aim ?? 0) + (p.swing ?? 0) * side;
  c.save();
  c.translate(cos(a) * 0.36, -0.52 + sin(a) * 0.3);
  c.rotate(a);
  c.fillStyle = dark;
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  dot(c, -0.08, 0, 0.17, 0.1);
  c.fill();
  c.stroke();
  c.globalAlpha = full;
  // Keep pans and ducks the right way up on the left.
  if (side < 0) c.scale(1, -1);
  const s = p.giant ? 1.35 : 0.95;
  c.scale(s, s);
  if (p.weapon === 'umbrella' && p.up) brolly(c);
  else if (p.weapon) drawWeapon(c, p.weapon, p.t, p.charges);
  c.restore();
}
/** A label, on whichever side is showing. */
function sticker(c: Ctx, tilt: number): void {
  c.save();
  c.translate(0.05, -0.42);
  c.rotate(tilt);
  c.scale(0.62, 0.62);
  c.translate(-0.34, 0);
  drawWeapon(c, 'label', 0);
  c.restore();
}
/** Open, seen from the side, with the sharp end toward whoever it is about. */
function brolly(c: Ctx): void {
  // As big as in 3D, which is as big as what it keeps off.
  c.scale(1.3, 1.3);
  c.lineWidth = 0.06;
  c.strokeStyle = '#a8703a';
  c.beginPath();
  c.moveTo(-0.1, 0);
  c.lineTo(0.5, 0);
  c.stroke();
  c.strokeStyle = INK;
  for (const [from, to, col] of [[-1, -0.35, '#33277a'], [-0.35, 0.3, '#5a46b8'], [0.3, 1, '#ff5d98']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0.58, 0);
    c.lineTo(0.2 + 0.3 * cos(from * 1.35), sin(from * 1.35) * 0.86);
    c.quadraticCurveTo(0.42 + 0.3 * cos(((from + to) / 2) * 1.2), sin(((from + to) / 2) * 1.25) * 0.8, 0.2 + 0.3 * cos(to * 1.35), sin(to * 1.35) * 0.86);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

export function star(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    c.lineTo(x + cos(a) * k, y + sin(a) * k);
  }
  c.closePath();
  c.fill();
}

function face(c: Ctx, p: OwlPose, coat: string): void {
  const y = -0.8;
  const mood: Mood = p.happy ? 'happy' : p.stun ? 'dizzy' : (p.mood ?? 'normal');
  const wear = p.wear ?? 0;
  const pop = p.pop ?? 0;
  const size = 1 + (p.wide ?? 0) * 0.55;
  const blink = mood === 'normal' && !p.wide && (p.t * 0.31) % 1 > 0.965;
  const lid = shade(coat, -0.14);
  for (const side of [-1, 1]) {
    const az = p.turn + side * 0.47;
    const w = cos(az);
    if (w < 0.12) continue;
    const x = sin(az) * (0.45 + pop * 0.12);
    const rx = 0.2 * Math.min(1, w + 0.12) * size;
    const ry = 0.2 * size;
    const ey = y - pop * 0.24;
    if (pop > 0.05) {
      // Out on stalks
      c.strokeStyle = '#ffb3a1';
      c.lineWidth = 0.1;
      c.beginPath();
      c.moveTo(sin(az) * 0.4, y);
      c.lineTo(x, ey);
      c.stroke();
    }
    // A shiner: first one eye, then both.
    if (wear > (side > 0 ? 0.3 : 0.7)) {
      c.fillStyle = 'rgba(98,58,130,.75)';
      dot(c, x, ey + 0.02, rx * 1.3, ry * 1.28);
      c.fill();
    }
    c.fillStyle = '#fff';
    c.strokeStyle = INK;
    c.lineWidth = 0.045;
    dot(c, x, ey, rx, ry);
    c.fill();
    c.stroke();
    c.lineWidth = 0.055;
    if (p.asleep || mood === 'happy' || blink || mood === 'strain') {
      c.fillStyle = shade(coat, -0.12);
      dot(c, x, ey, rx, ry);
      c.fill();
      c.stroke();
      c.beginPath();
      if (mood === 'happy') c.arc(x, ey + 0.05, rx * 0.6, Math.PI * 1.1, Math.PI * 1.9);
      else if (mood === 'strain') {
        c.moveTo(x - rx * 0.6 * side, ey - 0.09);
        c.lineTo(x + rx * 0.35 * side, ey);
        c.lineTo(x - rx * 0.6 * side, ey + 0.09);
      } else c.arc(x, ey - 0.04, rx * 0.6, Math.PI * 0.1, Math.PI * 0.9);
      c.stroke();
    } else if (mood === 'dead') {
      const k = rx * 0.45;
      c.beginPath();
      c.moveTo(x - k, ey - k);
      c.lineTo(x + k, ey + k);
      c.moveTo(x + k, ey - k);
      c.lineTo(x - k, ey + k);
      c.stroke();
    } else if (mood === 'dizzy') {
      c.beginPath();
      for (let i = 0; i <= 16; i++) {
        const q = (i / 16) * TAU * 1.7 + p.t * 9 * side;
        const r = (i / 16) * rx * 0.72;
        c.lineTo(x + cos(q) * r, ey + sin(q) * r);
      }
      c.lineWidth = 0.04;
      c.stroke();
    } else {
      const g = p.gaze ?? { x: sin(p.turn) * 0.35, y: 0 };
      // Fear shrinks the pupils; everything else leaves them large and round.
      const pr = rx * (mood === 'scared' ? 0.26 : mood === 'smug' ? 0.5 : 0.56);
      const gx = x + g.x * (rx - pr) * 0.9 - side * 0.03 * w;
      const gy = ey + 0.01 + g.y * (ry - pr) * 0.8;
      c.fillStyle = INK;
      dot(c, gx, gy, pr, pr * (0.115 / 0.112));
      c.fill();
      c.fillStyle = '#fff';
      dot(c, gx + pr * 0.28, gy - pr * 0.42, pr * 0.32);
      c.fill();
      const cover = p.sleepy || mood === 'bored' ? 0.42 : mood === 'smug' ? 0.48 : mood === 'angry' ? 0.3 : 0;
      if (cover) {
        c.save();
        dot(c, x, ey, rx, ry);
        c.clip();
        c.fillStyle = lid;
        c.strokeStyle = INK;
        c.beginPath();
        const top = ey - ry + ry * 2 * cover;
        const tilt = mood === 'angry' ? 0.1 * side : mood === 'smug' ? -0.03 * side : 0;
        c.moveTo(x - rx * 1.2, ey - ry * 1.3);
        c.lineTo(x + rx * 1.2, ey - ry * 1.3);
        c.lineTo(x + rx * 1.2, top - tilt);
        c.lineTo(x - rx * 1.2, top + tilt);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }
    if (mood === 'angry') {
      c.strokeStyle = INK;
      c.lineWidth = 0.075;
      c.beginPath();
      c.moveTo(x - side * rx * 0.9, ey - ry * 0.62);
      c.lineTo(x + side * rx * 0.95, ey - ry * 1.2);
      c.stroke();
    }
  }
  const beak = p.beak ?? 0;
  if (cos(p.turn) > -0.1) {
    const x = sin(p.turn) * 0.5;
    const w = 0.075 * Math.max(0.5, cos(p.turn)) * (1 + beak * 0.5);
    c.strokeStyle = INK;
    c.lineWidth = 0.04;
    if (beak > 0.05) {
      // Mouth, tongue, then the lower half of the beak.
      c.fillStyle = '#7d1f3a';
      dot(c, x, -0.6 + beak * 0.05, w * 1.15, 0.05 + beak * 0.12);
      c.fill();
      c.stroke();
      c.fillStyle = '#ff7a9c';
      dot(c, x, -0.56 + beak * 0.12, w * 0.7, 0.03 + beak * 0.04);
      c.fill();
    }
    c.beginPath();
    c.moveTo(x - w, -0.7);
    c.quadraticCurveTo(x, -0.76, x + w, -0.7);
    c.lineTo(x + sin(p.turn) * 0.06, -0.55 - beak * 0.05);
    c.closePath();
    c.fillStyle = '#ff9d2e';
    c.fill();
    c.stroke();
    if (mood === 'smug') {
      c.beginPath();
      c.arc(x + 0.1, -0.6, 0.07, -0.2, 1.4);
      c.stroke();
    }
  }
  if (p.hat === 'shades' && !p.bald && cos(p.turn) > -0.3) {
    const drop = (p.hatLift ?? 0) * -0.6 + (p.hatTilt ?? 0) * 0.1;
    c.fillStyle = c.strokeStyle = INK;
    c.lineWidth = 0.06;
    c.beginPath();
    c.moveTo(sin(p.turn - 1.2) * 0.45, y - 0.08 + drop);
    c.lineTo(sin(p.turn + 1.2) * 0.45, y - 0.08 + drop);
    c.stroke();
    // Wide eyes peer over the top of them.
    const slide = (p.wide ?? 0) * 0.16 + pop * 0.2;
    for (const side of [-1, 1]) {
      const az = p.turn + side * 0.47;
      const w = cos(az);
      if (w < 0.1) continue;
      const x = sin(az) * 0.47;
      const rx = 0.21 * Math.min(1, w + 0.1);
      c.fillStyle = INK;
      c.beginPath();
      c.roundRect(x - rx, y - 0.13 + drop + slide, rx * 2, 0.27, [0.05, 0.05, 0.13, 0.13]);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(x - rx * 0.5, y - 0.09 + drop + slide, rx * 0.35, 0.06);
    }
  }
}

/** A hat with its brim at 0,0. Also used for hats that have left their owl. */
export function drawHat(c: Ctx, id: HatId, turn = 0): void {
  const lean = Math.sin(turn) * 0.05;
  c.strokeStyle = INK;
  c.lineWidth = 0.05;
  const fillStroke = (color: string) => {
    c.fillStyle = color;
    c.fill();
    c.stroke();
  };
  switch (id) {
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
        const x = Math.sin(turn + s * 1.45) * 0.48;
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

/** A gold token, or the purple casino chip worth three, turning over the street. Centred at 0,0. */
export function drawLoot(c: Ctx, chip: boolean, t: number): void {
  const r = chip ? 0.46 : 0.33;
  const k = Math.max(0.14, Math.abs(Math.cos(t * 1.9)));
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.055;
  c.scale(k, 1);
  dot(c, 0, 0, r);
  c.fillStyle = chip ? '#8d4be0' : '#ffc23d';
  c.fill();
  c.stroke();
  if (chip) {
    c.fillStyle = '#f7eeff';
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * TAU) / 6);
      c.fillRect(-0.06, -r + 0.03, 0.12, 0.1);
      c.restore();
    }
  }
  dot(c, 0, 0, r * 0.7);
  c.fillStyle = chip ? '#6a2fbd' : '#e8962a';
  c.fill();
  // The house owl, reduced to a stare.
  c.fillStyle = chip ? '#f7eeff' : '#ffe08a';
  for (const s of [-1, 1]) {
    dot(c, s * r * 0.27, -r * 0.08, r * 0.21);
    c.fill();
  }
  c.beginPath();
  c.moveTo(-r * 0.09, r * 0.12);
  c.lineTo(r * 0.09, r * 0.12);
  c.lineTo(0, r * 0.36);
  c.fill();
  c.fillStyle = INK;
  for (const s of [-1, 1]) {
    dot(c, s * r * 0.25, -r * 0.06, r * 0.09);
    c.fill();
  }
  c.restore();
}
