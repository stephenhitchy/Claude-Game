import { LEGENDS } from '../../shared/sim/chaos/legends.ts';
import { weapon, weaponFromCode, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import type { ActEvent } from '../acts.ts';
import type { ThingView } from '../net/things.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import type { Effects } from './effects.ts';
import { type Ctx, INK, isoX, isoY, Z } from './iso.ts';

const TAU = Math.PI * 2;
const { cos, sin, min, hypot, atan2 } = Math;
type P = readonly [number, number];
const pen = (c: Ctx, w = 0.05): void => {
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineJoin = c.lineCap = 'round';
};
const poly = (c: Ctx, fill: string, ...p: P[]): void => {
  c.fillStyle = fill;
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
  c.stroke();
};
const box = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, r = 0.03, edge = true): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
  if (edge) c.stroke();
};
const dot = (c: Ctx, fill: string, x: number, y: number, r: number, edge = true, ry = r): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.fill();
  if (edge) c.stroke();
};
const curve = (c: Ctx, color: string, w: number, ...p: P[]): void => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  pen(c);
};

const [STEEL, DARK, SILVER, GILT] = ['#7d849c', '#2b2e40', '#c9d2f2', '#f0bd3a'];
/** Something bright, and what it does to the air round it. */
const glow = (c: Ctx, color: string, x: number, y: number, w: number, h: number, r = 0.02): void => {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 12;
  box(c, color, x, y, w, h, r, false);
  c.restore();
};
/** Something to hold on to, for anything that points. */
const grip = (c: Ctx, col = DARK): void => poly(c, col, [-0.02, 0.05], [0.13, 0.05], [0.08, 0.31], [-0.09, 0.29]);
/** Two that are only ever parts of something. */
const PARTS = {
  fist(c: Ctx) {
    box(c, SILVER, 0.42, -0.17, 0.1, 0.22, 0.02);
    box(c, STEEL, 0.5, -0.21, 0.22, 0.3, 0.05);
    for (let i = 0; i < 4; i++) box(c, i % 2 ? DARK : '#3a3f56', 0.71, -0.2 + i * 0.072, 0.17, 0.068, 0.02);
    glow(c, '#ff7a2a', 0.53, -0.185, 0.14, 0.03);
  },
  arrow(c: Ctx) {
    curve(c, INK, 0.06, [-0.12, 0], [0.62, 0]);
    curve(c, '#8d95b4', 0.026, [-0.12, 0], [0.62, 0]);
    poly(c, '#8fb8ff', [-0.16, 0], [-0.22, -0.075], [-0.06, -0.075], [0.02, 0], [-0.06, 0.075], [-0.22, 0.075]);
    c.save();
    c.shadowColor = '#bfe4ff';
    c.shadowBlur = 10;
    poly(c, '#e6f5ff', [0.58, -0.065], [0.78, 0], [0.58, 0.065], [0.63, 0]);
    c.restore();
  },
};
/** The Hall of Fame, flat. Pointing right from the grip, like the rest of them. */
export const FLAT: Partial<Record<WeaponId, (c: Ctx, t: number, charges: number) => void>> = {
  maul(c) {
    box(c, DARK, -0.2, -0.04, 0.98, 0.08, 0.03);
    for (let i = 0; i < 4; i++) box(c, '#463a66', -0.12 + i * 0.075, -0.055, 0.045, 0.11, 0.02);
    glow(c, '#b79cff', 0.68, -0.13, 0.32, 0.26, 0.04);
    for (const y of [-0.37, 0.13]) {
      box(c, STEEL, 0.62, y, 0.44, 0.24, 0.05);
      glow(c, '#b79cff', 0.69, y + 0.1, 0.3, 0.035);
    }
    for (const x of [0.64, 0.97]) box(c, DARK, x, -0.16, 0.06, 0.32, 0.02);
    for (const y of [-0.45, 0.36]) box(c, SILVER, 0.68, y, 0.32, 0.08, 0.03);
  },
  lance(c) {
    grip(c);
    glow(c, '#ffc46a', -0.02, -0.09, 0.86, 0.07);
    for (const y of [-0.17, 0.0]) box(c, STEEL, -0.06, y, 0.94, 0.075, 0.02);
    for (let i = 0; i < 5; i++) box(c, SILVER, 0.12 + i * 0.14, -0.115, 0.035, 0.12, 0.01);
    box(c, STEEL, -0.36, -0.21, 0.34, 0.33, 0.05);
    for (let i = 0; i < 3; i++) glow(c, '#ffb04a', -0.3, -0.14 + i * 0.075, 0.2, 0.028);
    box(c, SILVER, 0.86, -0.18, 0.12, 0.26, 0.04);
    glow(c, '#fff0c8', 0.95, -0.11, 0.05, 0.12, 0.02);
    box(c, DARK, -0.1, -0.28, 0.24, 0.08, 0.02);
  },
  comet(c) {
    c.translate(0.34, 0);
    c.save();
    c.shadowColor = '#ff8a3a';
    c.shadowBlur = 16;
    dot(c, '#ffb866', 0, 0.03, 0.27);
    dot(c, '#fff3d6', -0.02, 0.0, 0.13, false);
    c.restore();
    for (const x of [-0.24, 0, 0.24]) {
      c.strokeStyle = INK;
      c.lineWidth = 0.14;
      c.beginPath();
      c.moveTo(x * 0.3, -0.29);
      c.quadraticCurveTo(x * 1.9 + 0.05, 0.03, x * 0.3, 0.35);
      c.stroke();
      c.strokeStyle = STEEL;
      c.lineWidth = 0.075;
      c.stroke();
    }
    pen(c);
    box(c, SILVER, -0.13, -0.38, 0.26, 0.11, 0.03);
    box(c, SILVER, -0.13, 0.31, 0.26, 0.08, 0.03);
    curve(c, SILVER, 0.045, [0.08, -0.38], [0.24, -0.36], [0.32, -0.18]);
  },
  sniper(c) {
    grip(c);
    poly(c, STEEL, [-0.44, -0.12], [-0.06, -0.12], [-0.06, 0.02], [-0.3, 0.02], [-0.36, 0.16], [-0.44, 0.16]);
    box(c, STEEL, -0.1, -0.13, 0.42, 0.16, 0.03);
    box(c, '#5a6078', 0.3, -0.09, 0.28, 0.1, 0.03);
    box(c, DARK, 0.14, 0.02, 0.12, 0.16, 0.02);
    box(c, STEEL, 0.56, -0.085, 0.4, 0.05, 0.01);
    box(c, DARK, 0.94, -0.105, 0.14, 0.09, 0.02);
    box(c, DARK, -0.1, -0.29, 0.4, 0.09, 0.04);
    box(c, DARK, 0.24, -0.31, 0.12, 0.13, 0.03);
    glow(c, '#7fe0ff', 0.35, -0.29, 0.025, 0.09);
    glow(c, '#7fe0ff', -0.04, -0.075, 0.3, 0.022);
    for (const x of [0, 0.18]) box(c, SILVER, x, -0.2, 0.04, 0.08, 0.01);
    curve(c, SILVER, 0.03, [0.5, 0.02], [0.3, 0.09]);
  },
  gunship(c) {
    c.translate(0.34, 0.08);
    curve(c, INK, 0.07, [-0.22, -0.28], [-0.24, -0.66]);
    curve(c, SILVER, 0.03, [-0.22, -0.28], [-0.24, -0.66]);
    glow(c, '#ff3b46', -0.27, -0.7, 0.06, 0.06);
    box(c, STEEL, -0.34, -0.3, 0.68, 0.62, 0.07);
    for (const x of [-0.41, 0.31]) box(c, DARK, x, -0.33, 0.1, 0.68, 0.04);
    box(c, '#0e3330', -0.25, -0.22, 0.5, 0.45, 0.03);
    c.strokeStyle = '#7dffd0';
    c.lineWidth = 0.028;
    c.beginPath();
    c.arc(0, 0.005, 0.14, 0, TAU);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      c.moveTo(x * 0.09, 0.005 + y * 0.09);
      c.lineTo(x * 0.2, 0.005 + y * 0.2);
    }
    c.stroke();
    pen(c);
    dot(c, '#7dffd0', 0, 0.005, 0.035, false);
  },
  zerohour(c) {
    c.translate(0.34, 0.06);
    poly(c, STEEL, [-0.38, -0.06], [-0.32, -0.5], [0.32, -0.5], [0.38, -0.06]);
    box(c, '#0a0c18', -0.28, -0.44, 0.56, 0.3, 0.02);
    c.save();
    c.shadowColor = '#ff2f3c';
    c.shadowBlur = 10;
    c.fillStyle = '#ff3b46';
    c.font = '400 0.24px Anton, Impact, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('0:10', 0, -0.28);
    c.restore();
    box(c, STEEL, -0.42, -0.06, 0.84, 0.38, 0.05);
    dot(c, '#ffd23f', 0, 0.08, 0.2, true, 0.12);
    c.save();
    c.shadowColor = '#ff2f3c';
    c.shadowBlur = 12;
    dot(c, '#ff2f3c', 0, 0.04, 0.13, true, 0.085);
    c.restore();
    for (const x of [-0.42, 0.33]) box(c, SILVER, x, 0.2, 0.09, 0.14, 0.02);
  },
  bow(c, _t, charges) {
    c.save();
    c.shadowColor = '#bfe4ff';
    c.shadowBlur = 8;
    curve(c, '#e4f3ff', 0.025, [0.02, -0.48], [-0.05, 0], [0.02, 0.48]);
    c.restore();
    for (const s of [-1, 1]) {
      const limb: P[] = [[0.34, s * 0.12], [0.32, s * 0.24], [0.22, s * 0.36], [0.06, s * 0.45]];
      curve(c, INK, 0.13, ...limb);
      curve(c, '#5a4180', 0.07, ...limb);
      curve(c, INK, 0.1, [0.07, s * 0.44], [0.0, s * 0.5], [0.05, s * 0.57]);
      curve(c, SILVER, 0.05, [0.07, s * 0.44], [0.0, s * 0.5], [0.05, s * 0.57]);
    }
    box(c, DARK, 0.29, -0.15, 0.1, 0.3, 0.04);
    if (charges > 0) PARTS.arrow(c);
  },
  veil(c, t) {
    c.translate(0.34, 0.08);
    c.save();
    c.shadowColor = '#a98bff';
    c.shadowBlur = 12;
    dot(c, '#7a5ae8', 0, 0.08, 0.31, true, 0.29);
    c.restore();
    c.save();
    c.beginPath();
    c.ellipse(0, 0.08, 0.28, 0.26, 0, 0, TAU);
    c.clip();
    c.strokeStyle = 'rgba(226, 214, 255, .75)';
    c.lineWidth = 0.07;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      for (let x = -0.32; x <= 0.32; x += 0.08) c.lineTo(x, 0.0 + i * 0.12 + 0.05 * sin(x * 13 + i * 2 + t * 2));
      c.stroke();
    }
    c.restore();
    pen(c);
    box(c, '#e6defc', -0.09, -0.36, 0.18, 0.2, 0.03);
    box(c, SILVER, -0.12, -0.24, 0.24, 0.05, 0.02);
    box(c, '#9a7650', -0.08, -0.5, 0.16, 0.17, 0.03);
  },
  magnum(c) {
    poly(c, '#7a4426', [-0.12, -0.02], [0.06, -0.02], [0.02, 0.2], [-0.08, 0.36], [-0.24, 0.32]);
    dot(c, GILT, -0.09, 0.16, 0.03, false);
    curve(c, SILVER, 0.035, [0.06, 0.04], [0.09, 0.16], [0.22, 0.14], [0.22, 0.02]);
    box(c, '#59627e', -0.1, -0.2, 0.36, 0.24, 0.04);
    box(c, '#59627e', 0.24, -0.19, 0.62, 0.1, 0.02);
    box(c, '#4b5370', 0.24, -0.08, 0.48, 0.07, 0.03);
    box(c, '#6b7493', 0.0, -0.185, 0.24, 0.21, 0.05);
    for (const y of [-0.13, -0.05]) box(c, DARK, 0.04, y, 0.16, 0.035, 0.015, false);
    for (let i = 0; i < 3; i++) box(c, DARK, 0.34 + i * 0.14, -0.215, 0.08, 0.02, 0, false);
    poly(c, '#ff3b46', [0.78, -0.2], [0.86, -0.2], [0.85, -0.27]);
    box(c, SILVER, 0.82, -0.2, 0.06, 0.12, 0.02);
    curve(c, SILVER, 0.05, [-0.1, -0.2], [-0.17, -0.29]);
  },
  graviton(c, t) {
    grip(c);
    box(c, DARK, -0.4, -0.2, 0.2, 0.32, 0.05);
    for (const x of [-0.36, -0.24]) box(c, SILVER, x, -0.23, 0.035, 0.38, 0.01);
    glow(c, '#7fe0ff', -0.3, -0.21, 0.03, 0.34);
    box(c, STEEL, -0.2, -0.18, 0.46, 0.26, 0.06);
    for (let i = 0; i < 3; i++) glow(c, '#7fe0ff', -0.11 + i * 0.1, -0.11, 0.035, 0.12);
    for (const s of [-1, 1]) curve(c, STEEL, 0.06, [0.24, -0.05 + s * 0.08], [0.42, -0.05 + s * 0.21], [0.66, -0.05 + s * 0.17]);
    c.save();
    c.shadowColor = '#7fe0ff';
    c.shadowBlur = 14;
    dot(c, '#0b0d22', 0.58, -0.05, 0.085);
    c.strokeStyle = '#8fe8ff';
    c.lineWidth = 0.032;
    for (const [r, k] of [[0.15, 0], [0.2, 1.3]] as const) {
      c.beginPath();
      c.ellipse(0.58, -0.05, r, r * (0.35 + 0.2 * sin(t * 2 + k)), k, 0, TAU);
      c.stroke();
    }
    c.restore();
    pen(c);
  },
  aurum(c, _t, charges) {
    grip(c);
    if (charges > 0) poly(c, DARK, [-0.26, 0.04], [-0.12, 0.04], [-0.08, 0.32], [-0.22, 0.35]);
    box(c, DARK, -0.46, -0.13, 0.09, 0.28, 0.03);
    box(c, GILT, -0.38, -0.17, 0.62, 0.23, 0.04);
    box(c, GILT, 0.22, -0.12, 0.4, 0.17, 0.03);
    box(c, DARK, -0.32, -0.225, 0.88, 0.055, 0.01);
    for (let i = 0; i < 3; i++) box(c, DARK, 0.29 + i * 0.1, -0.07, 0.055, 0.06, 0.01, false);
    box(c, GILT, 0.62, -0.075, 0.2, 0.06, 0.01);
    box(c, DARK, 0.8, -0.095, 0.14, 0.1, 0.02);
    for (let i = 0; i < 3; i++) curve(c, '#fff3bf', 0.02, [0.12, -0.08 + i * 0.02], [-0.3 + i * 0.05, -0.12 + i * 0.05]);
    box(c, DARK, -0.02, -0.3, 0.12, 0.09, 0.02);
    glow(c, '#ff3b46', 0.085, -0.28, 0.02, 0.045);
  },
  aegis(c) {
    c.translate(0.34, 0.08);
    c.save();
    c.shadowColor = '#5fc8ff';
    c.shadowBlur = 14;
    poly(c, '#4fb8ff', [-0.12, -0.28], [0.12, -0.28], [0.29, -0.08], [0.29, 0.26], [0.16, 0.38], [-0.16, 0.38], [-0.29, 0.26], [-0.29, -0.08]);
    c.restore();
    c.fillStyle = 'rgba(220, 250, 255, .55)';
    c.beginPath();
    c.moveTo(-0.1, -0.24);
    c.lineTo(0.1, -0.24);
    c.lineTo(0.25, -0.06);
    c.lineTo(-0.25, -0.06);
    c.fill();
    poly(c, '#eafcff', [0, 0.27], [-0.11, 0.14], [-0.11, 0.0], [0, -0.04], [0.11, 0.0], [0.11, 0.14]);
    for (const s of [-1, 1]) curve(c, STEEL, 0.055, [s * 0.13, -0.3], [s * 0.31, -0.08], [s * 0.31, 0.27], [s * 0.17, 0.4]);
    box(c, STEEL, -0.15, -0.46, 0.3, 0.19, 0.04);
    glow(c, '#8fe8ff', -0.13, -0.38, 0.26, 0.035);
  },
  piston(c) {
    grip(c);
    box(c, STEEL, -0.3, -0.22, 0.42, 0.32, 0.06);
    glow(c, '#ff7a2a', -0.24, -0.1, 0.28, 0.07);
    curve(c, SILVER, 0.05, [-0.26, -0.3], [-0.05, -0.32], [0.08, -0.24]);
    box(c, SILVER, 0.1, -0.21, 0.06, 0.3, 0.02);
    curve(c, SILVER, 0.06, [0.16, -0.06], [0.44, -0.06]);
    const coil: P[] = Array.from({ length: 9 }, (_, i) => [0.17 + i * 0.032, -0.06 + (i % 2 ? 0.1 : -0.1)]);
    curve(c, INK, 0.075, ...coil);
    curve(c, '#8d95b4', 0.035, ...coil);
    PARTS.fist(c);
  },
  hive(c, t) {
    c.translate(0.34, 0.06);
    curve(c, INK, 0.12, [0, -0.36], [0.05, -0.52]);
    curve(c, '#5a4030', 0.065, [0, -0.36], [0.05, -0.52]);
    for (const [y, w] of [[0.24, 0.15], [0.12, 0.25], [-0.01, 0.31], [-0.14, 0.31], [-0.27, 0.24], [-0.38, 0.12]] as const) box(c, y % 0.02 ? '#6c6080' : '#7f7295', -w, y, w * 2, 0.15, 0.07);
    c.save();
    c.shadowColor = '#ff9d1e';
    c.shadowBlur = 10;
    for (const [x, y] of [[-0.13, 0.08], [0.1, 0.02], [-0.02, -0.12], [0.16, -0.17], [-0.17, -0.2], [0.03, 0.2]] as const) dot(c, '#ffb52e', x, y, 0.05, false);
    c.restore();
    bees(c, 3, 0.7 + t * 0.2, 0.4, 0.05);
  },
};

function bees(c: Ctx, n: number, t: number, r: number, s: number): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = [cos(t * (4 + (i % 4)) + i * 2.4) * r * (0.5 + 0.5 * ((i * 7) % 5) / 5), sin(t * (3 + (i % 3)) + i * 1.9) * r * 0.8];
    c.fillStyle = 'rgba(255, 224, 168, 0.7)';
    c.beginPath();
    c.ellipse(x, y - s * 0.9, s * 0.6, s * 0.9, 0.4, 0, TAU);
    c.fill();
    dot(c, '#ffa81e', x, y, s, false, s * 0.62);
    c.fillStyle = INK;
    c.fillRect(x - s * 0.15, y - s * 0.68, s * 0.4, s * 1.36);
  }
}

interface Trace {
  a: P;
  b: P;
  t: number;
  life: number;
  wide: number;
  color: string;
}
/** What the Hall of Fame leaves in the air, for a machine that is drawing all this by hand. */
export class FlatFame {
  private readonly traces: Trace[] = [];
  private readonly fists = new Map<number, { t: number; far: number }>();
  private readonly aims = new Map<number, number>();
  private t = 0;

  hear(e: ActEvent, o: OwlView | undefined, fx: Effects): void {
    const id = weaponFromCode(e.w);
    const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
    const from: P = id === 'gunship' ? [isoX(x, y), isoY(x, y, z + 7)] : o ? [isoX(o.x, o.y), isoY(o.x, o.y, o.z + 0.65)] : [isoX(x, y), isoY(x, y, z)];
    const to: P = [isoX(x, y), isoY(x, y, z)];
    const add = (wide: number, color: string, life: number) => this.traces.push({ a: from, b: to, t: 0, life, wide, color });
    if (e.s === 'shot') {
      add(id === 'aurum' ? 0.045 : 0.07, { magnum: '#ffd08a', sniper: '#bff0ff', aurum: '#ffe28a', gunship: '#ffb04a' }[id as string] ?? '#ffffff', id === 'sniper' ? 0.3 : 0.12);
      fx.spark(x, y, z, '#ffe08a');
      if (id === 'gunship') fx.dust(x, y);
    } else if (e.s === 'beam') {
      add(0.42, 'rgba(255, 150, 50, 0.7)', 0.6);
      add(0.16, '#fff6dc', 0.5);
      fx.kick(0.6);
    } else if (e.s === 'punch' && id === 'piston') this.fists.set(e.p, { t: 0, far: hypot(x - (o?.x ?? x), y - (o?.y ?? y)) });
    else if (e.s === 'punch') for (let i = 0; i < 5; i++) fx.smoke(x, y, 0.4, '#dff4ff');
    else if (e.s === 'slam') {
      fx.shockwave(x, y, (e.n ?? 300) / 100, '#a98bff');
      fx.shockwave(x, y, (e.n ?? 300) / 160, '#efe6ff');
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + Math.random() * 0.4;
        const r = (e.n ?? 300) / 100;
        const pt = (k: number, j = 0): P => [isoX(x + cos(a + j) * r * k, y + sin(a + j) * r * k), isoY(x + cos(a + j) * r * k, y + sin(a + j) * r * k, z)];
        this.traces.push({ a: pt(0), b: pt(0.5, 0.25), t: 0, life: 0.3, wide: 0.07, color: '#c9b4ff' }, { a: pt(0.5, 0.25), b: pt(1), t: 0, life: 0.3, wide: 0.05, color: '#a98bff' });
      }
      fx.kick(0.7);
    } else if (e.s === 'last') {
      fx.shockwave(x, y, 24, '#ffffff');
      fx.shockwave(x, y, 15, '#ff8a3a');
      fx.boom(x, y, 5, false);
      fx.kick(1);
    } else if (e.s === 'toll') fx.shockwave(x, y, 4, '#ff3b46');
    else if (e.s === 'suck') fx.smoke(x, y, z + 0.2, '#bfeaff');
    else if (e.s === 'vanish') for (let i = 0; i < 6; i++) fx.smoke(x, y, 0.5, '#b9a6ff');
  }
  /** On top of everybody. */
  draw(c: Ctx, dt: number, world: WorldView, mine: number): void {
    this.t += dt;
    c.save();
    c.lineCap = 'round';
    for (let i = this.traces.length - 1; i >= 0; i--) {
      const q = this.traces[i]!;
      if ((q.t += dt) > q.life) {
        this.traces.splice(i, 1);
        continue;
      }
      c.globalAlpha = 1 - q.t / q.life;
      curve(c, q.color, q.wide, q.a, q.b);
    }
    c.globalAlpha = 1;
    for (const o of world.owls) {
      if (o.dead > 0) continue;
      const [x, y] = [isoX(o.x, o.y), isoY(o.x, o.y, o.z)];
      const until = o.aiming ? (this.aims.get(o.slot) ?? 0) + dt : 0;
      this.aims.set(o.slot, until);
      if (o.aiming && (o.weapon === 'lance' || (o.weapon === 'sniper' && o.slot === mine))) {
        const k = o.weapon === 'lance' ? min(1, until / weapon('lance').windup) : 0.3;
        const d = 26;
        c.globalAlpha = 0.35 + 0.6 * k;
        curve(c, o.weapon === 'lance' ? '#ffb04a' : '#8fe8ff', 0.03 + 0.07 * k * k, [x, y - 0.65 * Z], [isoX(o.x + cos(o.aim) * d, o.y + sin(o.aim) * d), isoY(o.x + cos(o.aim) * d, o.y + sin(o.aim) * d, o.z + 0.65)]);
        c.globalAlpha = 1;
      }
      const f = this.fists.get(o.slot);
      if (f) {
        f.t += dt;
        const k = f.t < 0.07 ? f.t / 0.07 : f.t < 0.16 ? 1 : 1 - (f.t - 0.16) / 0.42;
        if (k <= 0) this.fists.delete(o.slot);
        else {
          const [ex, ey] = [o.x + cos(o.aim) * f.far * k, o.y + sin(o.aim) * f.far * k];
          const [a, b]: [P, P] = [[x, y - 0.6 * Z], [isoX(ex, ey), isoY(ex, ey, o.z + 0.6)]];
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const len = hypot(dx, dy) || 1;
          curve(c, '#8d95b4', 0.06, ...Array.from({ length: 17 }, (_, i): P => [a[0] + (dx * i) / 16 - (dy / len) * (i % 2 ? 0.12 : -0.12), a[1] + (dy * i) / 16 + (dx / len) * (i % 2 ? 0.12 : -0.12)]));
          c.save();
          c.translate(...b);
          c.rotate(atan2(dy, dx));
          c.scale(1.5, 1.5);
          c.translate(-0.7, 0.07);
          pen(c);
          PARTS.fist(c);
          c.restore();
        }
      }
      if ((o.guard ?? 0) > 0) {
        const r = 0.95 * (o.big ? 1.45 : 1);
        const g = c.createRadialGradient(x, y - 0.75, r * 0.5, x, y - 0.75, r);
        g.addColorStop(0, 'rgba(79, 184, 255, 0.05)');
        g.addColorStop(1, `rgba(95, 200, 255, ${0.3 + 0.4 * min(1, (o.guard ?? 0) / LEGENDS.aegis.most)})`);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y - 0.75, r, r * 1.05, 0, 0, TAU);
        c.fill();
        curve(c, 'rgba(255,255,255,.75)', 0.06, [x - r * 0.62, y - 0.75 - r * 0.42], [x - r * 0.38, y - 0.75 - r * 0.7]);
      }
      if (o.tolling) {
        const g = c.createLinearGradient(0, y, 0, y - 12);
        g.addColorStop(0, 'rgba(255, 59, 70, 0.5)');
        g.addColorStop(1, 'rgba(255, 59, 70, 0)');
        c.fillStyle = g;
        c.fillRect(x - 0.7, y - 12, 1.4, 12);
      }
    }
    c.restore();
  }
  /** The three that are never on a platform. True if it was one of them. */
  thing(c: Ctx, t: ThingView): boolean {
    if (t.kind !== 'arrow' && t.kind !== 'bees' && t.kind !== 'chopper') return false;
    c.save();
    const [x, y] = [isoX(t.x, t.y), isoY(t.x, t.y, t.z)];
    pen(c, 0.035);
    if (t.kind === 'arrow') {
      const [vx, vy] = hypot(t.vx, t.vy) > 0.5 ? [t.vx, t.vy] : [cos(t.a), sin(t.a)];
      c.translate(x, y);
      c.rotate(atan2(isoY(vx, vy) - isoY(0, 0), isoX(vx, vy) - isoX(0, 0)));
      c.translate(-0.5, 0);
      PARTS.arrow(c);
    } else if (t.kind === 'bees') {
      c.translate(x, y);
      bees(c, 20, this.t, 0.6, 0.085);
    } else {
      const top = y - 7 * Z;
      const r = LEGENDS.gunship.r;
      const g = c.createLinearGradient(0, top, 0, y);
      g.addColorStop(0, 'rgba(255, 176, 74, 0.22)');
      g.addColorStop(1, 'rgba(255, 176, 74, 0.05)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 0.1, top);
      c.lineTo(x + 0.1, top);
      c.lineTo(x + r * 1.41, y);
      c.lineTo(x - r * 1.41, y);
      c.fill();
      c.strokeStyle = '#ff5a3a';
      c.lineWidth = 0.08;
      c.beginPath();
      c.ellipse(x, y, r * 1.41, r * 0.7, 0, 0, TAU);
      c.stroke();
      pen(c, 0.06);
      c.translate(x, top + sin(this.t * 2) * 0.1);
      box(c, '#5c647c', 0.5, -0.34, 1.6, 0.15, 0.05);
      poly(c, '#7d849c', [1.8, -0.34], [2.15, -0.85], [2.25, -0.85], [2.1, -0.2]);
      dot(c, '#565e76', 0, -0.18, 0.85, true, 0.42);
      dot(c, '#10152c', -0.45, -0.26, 0.34, true, 0.22);
      box(c, '#2b2e40', 0.05, -0.62, 0.7, 0.22, 0.1);
      box(c, '#7d849c', -0.2, 0.02, 0.9, 0.09, 0.03);
      box(c, '#2b2e40', -0.02, 0.1, 0.5, 0.15, 0.07);
      curve(c, SILVER, 0.07, [-0.62, 0.2], [-1.05, 0.34]);
      glow(c, '#ff3b46', 0.62, 0.02, 0.09, 0.07);
      const w = 1.9 * cos(this.t * 30);
      curve(c, INK, 0.09, [-w, -0.8], [w, -0.8]);
    }
    c.restore();
    return true;
  }
  clear(): void {
    this.traces.length = 0;
    this.fists.clear();
    this.aims.clear();
  }
}
