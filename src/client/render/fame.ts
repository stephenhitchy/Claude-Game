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
/** Something to hold on to, for anything that points. */
const grip = (c: Ctx, col: string): void => {
  poly(c, col, [-0.02, 0.05], [0.14, 0.05], [0.08, 0.32], [-0.1, 0.3]);
};

/** Two that are only ever parts of something. */
const PARTS = {
  fist(c: Ctx) {
    box(c, '#fff1dc', 0.44, -0.17, 0.12, 0.22, 0.03);
    dot(c, '#ff3b4e', 0.72, -0.07, 0.2, true, 0.18);
    dot(c, '#ff5d6c', 0.6, -0.17, 0.09, true, 0.07);
  },
  arrow(c: Ctx) {
    box(c, '#ff8ab8', -0.16, -0.035, 0.08, 0.07, 0.01);
    box(c, '#ffc83a', -0.09, -0.035, 0.62, 0.07, 0);
    poly(c, '#f2cf9b', [0.53, -0.035], [0.66, 0], [0.53, 0.035]);
    c.fillStyle = INK;
    c.fillRect(0.62, -0.012, 0.05, 0.024);
  },
};
/** The Hall of Fame, flat. Pointing right from the grip, like the rest of them. */
export const FLAT: Partial<Record<WeaponId, (c: Ctx, t: number, charges: number) => void>> = {
  maul(c) {
    box(c, '#9a5528', -0.16, -0.045, 0.98, 0.09, 0.04);
    box(c, '#8a4520', 0.66, -0.36, 0.34, 0.72, 0.07);
    for (const y of [-0.29, 0.21]) box(c, '#ffc857', 0.645, y, 0.37, 0.08, 0.02);
    box(c, '#ffc857', 0.645, -0.04, 0.37, 0.08, 0.02);
    curve(c, '#ff3f5f', 0.05, [0.12, 0.04], [0.16, 0.2], [0.12, 0.3]);
  },
  lance(c) {
    grip(c, '#2b2f55');
    box(c, '#2f6bff', -0.26, -0.17, 1.16, 0.27, 0.07);
    box(c, '#c9d2f2', 0.5, -0.18, 0.08, 0.29, 0.02);
    dot(c, '#ff2338', 0.9, -0.035, 0.06, true, 0.11);
    dot(c, '#ff2f4a', 0.68, -0.2, 0.07, true, 0.045);
    curve(c, '#c9d2f2', 0.045, [-0.18, -0.19], [-0.12, -0.27], [0.3, -0.25]);
  },
  comet(c) {
    c.translate(0.34, 0.06);
    dot(c, '#e8a95c', 0, 0.06, 0.34, true, 0.25);
    c.strokeStyle = '#8a4a20';
    c.lineWidth = 0.045;
    c.beginPath();
    for (let i = 0; i < 34; i++) c.lineTo(cos(i * 0.42) * i * 0.0085, 0.05 + sin(i * 0.42) * i * 0.0062);
    c.stroke();
    pen(c);
    c.fillStyle = '#fff6ee';
    c.beginPath();
    c.moveTo(-0.3, -0.04);
    c.bezierCurveTo(-0.24, -0.26, 0.24, -0.26, 0.3, -0.04);
    c.quadraticCurveTo(0.26, 0.16, 0.18, 0.02);
    c.quadraticCurveTo(0.1, 0.13, 0.02, 0.0);
    c.quadraticCurveTo(-0.1, 0.18, -0.16, 0.02);
    c.quadraticCurveTo(-0.26, 0.1, -0.3, -0.04);
    c.fill();
    c.stroke();
    dot(c, '#ff2338', 0, -0.26, 0.085);
    curve(c, '#2a7a3a', 0.035, [0.02, -0.34], [0.08, -0.43]);
  },
  sniper(c) {
    grip(c, '#6b4a2e');
    box(c, INK, -0.36, -0.1, 0.13, 0.17, 0.04);
    box(c, '#ffc857', -0.24, -0.07, 0.36, 0.11, 0.02);
    box(c, '#54703c', 0.1, -0.1, 0.38, 0.17, 0.03);
    poly(c, '#ffc857', [0.48, -0.12], [0.86, -0.12], [0.98, -0.17], [1.04, -0.17], [1.04, 0.14], [0.98, 0.14], [0.86, 0.09], [0.48, 0.09]);
    dot(c, '#8fe8ff', 1.04, -0.015, 0.045, true, 0.13);
    box(c, '#d8402c', 0.2, 0.08, 0.17, 0.12, 0.01);
  },
  gunship(c) {
    c.translate(0.34, 0.08);
    curve(c, INK, 0.075, [0.14, -0.3], [0.17, -0.62]);
    curve(c, '#c9d2f2', 0.035, [0.14, -0.3], [0.17, -0.62]);
    dot(c, '#ff3b2e', 0.17, -0.63, 0.05);
    box(c, '#e9edf8', -0.2, -0.32, 0.4, 0.68, 0.06);
    box(c, '#ff3b2e', -0.14, -0.25, 0.28, 0.17, 0.02);
    c.fillStyle = '#fff';
    c.font = '400 0.14px Anton, Impact, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('LIVE', 0, -0.155);
    c.fillStyle = INK;
    for (let i = 0; i < 9; i++) c.fillRect(-0.13 + (i % 3) * 0.1, 0 + Math.floor(i / 3) * 0.1, 0.065, 0.065);
  },
  zerohour(c, t) {
    c.translate(0.34, 0);
    box(c, '#8a4520', -0.1, -0.48, 0.2, 0.14, 0.03);
    c.rotate(sin(t * 3) * 0.06);
    c.fillStyle = '#ffc857';
    c.beginPath();
    c.moveTo(-0.36, 0.28);
    c.bezierCurveTo(-0.2, 0.16, -0.24, -0.34, 0, -0.36);
    c.bezierCurveTo(0.24, -0.34, 0.2, 0.16, 0.36, 0.28);
    c.closePath();
    c.fill();
    c.stroke();
    box(c, '#ff3f5f', -0.25, 0.06, 0.5, 0.055, 0.02, false);
    dot(c, '#eeb93a', 0, 0.33, 0.07);
    curve(c, '#fff1dc', 0.045, [0, 0.4], [0.05, 0.52]);
    curve(c, '#fff3b8', 0.05, [-0.1, -0.2], [-0.13, 0.0]);
  },
  bow(c, _t, charges) {
    curve(c, '#d8402c', 0.03, [-0.02, -0.5], [-0.06, 0], [-0.02, 0.5]);
    const wire: P[] = [[-0.03, -0.52], [0.02, -0.5], [0.28, -0.18], [0.32, 0], [0.28, 0.18], [0.02, 0.5], [-0.03, 0.52]];
    curve(c, INK, 0.12, ...wire);
    curve(c, '#c9d2f2', 0.06, ...wire);
    curve(c, INK, 0.1, [0.32, 0], [0.42, 0], [0.5, -0.05], [0.49, -0.14], [0.42, -0.16]);
    curve(c, '#c9d2f2', 0.05, [0.32, 0], [0.42, 0], [0.5, -0.05], [0.49, -0.14], [0.42, -0.16]);
    if (charges > 0) PARTS.arrow(c);
  },
  veil(c) {
    c.translate(0.34, 0.08);
    c.save();
    c.rotate(0.5);
    box(c, '#c9d2f2', 0.2, -0.38, 0.1, 0.52, 0.04);
    c.restore();
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(-0.24, -0.04);
    c.bezierCurveTo(-0.24, -0.26, 0.02, -0.18, -0.03, -0.42);
    c.bezierCurveTo(0.14, -0.3, 0.24, -0.22, 0.24, -0.04);
    c.closePath();
    c.fill();
    c.stroke();
    box(c, '#ff9ec8', -0.3, -0.06, 0.6, 0.36, 0.07);
    box(c, '#ffffff', -0.3, 0.05, 0.6, 0.12, 0, false);
    c.fillStyle = INK;
    c.fillRect(-0.07, 0.09, 0.045, 0.045);
    c.fillRect(0.03, 0.09, 0.045, 0.045);
  },
  magnum(c, _t, charges) {
    grip(c, '#8a4520');
    c.fillStyle = '#1f6b3a';
    c.beginPath();
    c.moveTo(-0.28, -0.17);
    c.lineTo(0.3, -0.17);
    c.quadraticCurveTo(0.5, -0.17, 0.58, -0.09);
    c.lineTo(0.58, 0.05);
    c.quadraticCurveTo(0.5, 0.13, 0.3, 0.13);
    c.lineTo(-0.28, 0.13);
    c.closePath();
    c.fill();
    c.stroke();
    box(c, '#fff1dc', -0.12, -0.17, 0.3, 0.3, 0);
    dot(c, '#ff3f5f', 0.03, -0.02, 0.065, false);
    box(c, '#ffc857', 0.56, -0.1, 0.24, 0.16, 0.02);
    if (charges > 0) box(c, '#e0b47a', 0.79, -0.095, 0.13, 0.15, 0.05);
  },
  graviton(c) {
    dot(c, '#6a55c8', -0.16, 0.12, 0.17);
    grip(c, '#23233a');
    box(c, '#ffb14a', -0.34, -0.2, 0.46, 0.34, 0.12);
    curve(c, INK, 0.03, [-0.2, -0.18], [-0.2, 0.12]);
    curve(c, INK, 0.03, [-0.12, -0.19], [-0.12, 0.13]);
    box(c, '#8fe8ff', 0.1, -0.14, 0.26, 0.23, 0.03);
    box(c, '#c9d2f2', 0.36, -0.1, 0.22, 0.15, 0.02);
    poly(c, '#ff7a2a', [0.56, -0.1], [0.8, -0.27], [0.86, -0.27], [0.86, 0.22], [0.8, 0.22], [0.56, 0.05]);
    dot(c, '#23233a', 0.87, -0.025, 0.045, true, 0.22);
  },
  aurum(c, _t, charges) {
    grip(c, '#5a2a1a');
    box(c, '#ffe08a', 0.3, 0.0, 0.14, charges > 0 ? 0.32 : 0.12, 0.02);
    box(c, '#eeb93a', -0.26, -0.05, 1.12, 0.09, 0.03);
    box(c, '#c9d2f2', -0.2, -0.13, 1.02, 0.09, 0.02);
    poly(c, '#ffdc62', [-0.3, -0.13], [-0.26, -0.26], [0.6, -0.3], [0.86, -0.22], [0.86, -0.14]);
    dot(c, '#eeb93a', -0.24, -0.11, 0.07);
    box(c, INK, 0.8, -0.16, 0.08, 0.14, 0.02);
  },
  aegis(c) {
    c.translate(0.34, 0.08);
    curve(c, INK, 0.13, [0.03, -0.3], [0.12, -0.66]);
    curve(c, '#ff5d98', 0.075, [0.03, -0.3], [0.12, -0.66]);
    poly(c, '#d9a2e4', [-0.25, -0.24], [0.25, -0.24], [0.18, 0.4], [-0.18, 0.4]);
    c.fillStyle = '#2a1424';
    for (const [x, y] of [[-0.1, 0.32], [0, 0.34], [0.1, 0.31], [-0.06, 0.23], [0.06, 0.24]] as const) {
      c.beginPath();
      c.arc(x, y, 0.042, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#dff4ff';
    c.beginPath();
    c.moveTo(-0.28, -0.23);
    c.bezierCurveTo(-0.24, -0.48, 0.24, -0.48, 0.28, -0.23);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.fillRect(-0.09, -0.06, 0.045, 0.07);
    c.fillRect(0.05, -0.06, 0.045, 0.07);
  },
  piston(c) {
    grip(c, '#23233a');
    box(c, '#ffd23f', -0.18, -0.24, 0.36, 0.34, 0.05);
    dot(c, '#ff2f4a', -0.02, -0.26, 0.08, true, 0.045);
    const coil: P[] = Array.from({ length: 9 }, (_, i) => [0.2 + i * 0.03, -0.06 + (i % 2 ? 0.09 : -0.09)]);
    curve(c, INK, 0.07, ...coil);
    curve(c, '#c9d2f2', 0.035, ...coil);
    PARTS.fist(c);
  },
  hive(c) {
    c.translate(0.34, 0.05);
    box(c, '#8a4520', -0.36, 0.3, 0.72, 0.09, 0.03);
    for (const [y, w] of [[0.18, 0.31], [0.04, 0.3], [-0.1, 0.26], [-0.23, 0.19], [-0.34, 0.1]] as const) box(c, y > 0 ? '#eab23c' : '#f0bf4f', -w, y, w * 2, 0.14, 0.07);
    dot(c, '#1b0f06', 0, 0.22, 0.085);
    bees(c, 3, 0.7, 0.36, 0.055);
  },
};

function bees(c: Ctx, n: number, t: number, r: number, s: number): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = [cos(t * (4 + (i % 4)) + i * 2.4) * r * (0.5 + 0.5 * ((i * 7) % 5) / 5), sin(t * (3 + (i % 3)) + i * 1.9) * r * 0.8];
    c.fillStyle = 'rgba(234, 246, 255, 0.85)';
    c.beginPath();
    c.ellipse(x, y - s * 0.9, s * 0.6, s * 0.9, 0.4, 0, TAU);
    c.fill();
    dot(c, '#ffc832', x, y, s, false, s * 0.72);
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
      add(id === 'aurum' ? 0.045 : 0.07, { magnum: '#fff3d0', sniper: '#bff0ff', aurum: '#ffe28a', gunship: '#fff1c8' }[id as string] ?? '#ffffff', id === 'sniper' ? 0.3 : 0.12);
      fx.spark(x, y, z, '#ffe08a');
      if (id === 'gunship') fx.dust(x, y);
    } else if (e.s === 'beam') {
      add(0.42, 'rgba(255, 35, 56, 0.75)', 0.55);
      add(0.16, '#ffd6da', 0.45);
      fx.kick(0.6);
    } else if (e.s === 'punch' && id === 'piston') this.fists.set(e.p, { t: 0, far: hypot(x - (o?.x ?? x), y - (o?.y ?? y)) });
    else if (e.s === 'punch') for (let i = 0; i < 5; i++) fx.smoke(x, y, 0.4, '#dff4ff');
    else if (e.s === 'slam') {
      fx.shockwave(x, y, (e.n ?? 300) / 100, '#ffc857');
      fx.kick(0.7);
    } else if (e.s === 'last') {
      fx.shockwave(x, y, 22, '#ffc857');
      fx.shockwave(x, y, 12, '#fff3d0');
      fx.kick(1);
    } else if (e.s === 'toll') fx.shockwave(x, y, 3, '#ffc857');
    else if (e.s === 'suck') fx.smoke(x, y, z + 0.2, '#bfeaff');
    else if (e.s === 'vanish') for (let i = 0; i < 6; i++) fx.smoke(x, y, 0.5, '#ffd3e8');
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
        curve(c, o.weapon === 'lance' ? '#ff2338' : '#8fe8ff', 0.03 + 0.07 * k * k, [x, y - 0.65 * Z], [isoX(o.x + cos(o.aim) * d, o.y + sin(o.aim) * d), isoY(o.x + cos(o.aim) * d, o.y + sin(o.aim) * d, o.z + 0.65)]);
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
          curve(c, '#c9d2f2', 0.05, ...Array.from({ length: 17 }, (_, i): P => [a[0] + (dx * i) / 16 - (dy / len) * (i % 2 ? 0.12 : -0.12), a[1] + (dy * i) / 16 + (dx / len) * (i % 2 ? 0.12 : -0.12)]));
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
        g.addColorStop(0, 'rgba(185, 138, 255, 0.04)');
        g.addColorStop(1, `rgba(185, 138, 255, ${0.3 + 0.4 * min(1, (o.guard ?? 0) / LEGENDS.aegis.most)})`);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y - 0.75, r, r * 1.05, 0, 0, TAU);
        c.fill();
        curve(c, 'rgba(255,255,255,.75)', 0.06, [x - r * 0.62, y - 0.75 - r * 0.42], [x - r * 0.38, y - 0.75 - r * 0.7]);
      }
      if (o.tolling) {
        const g = c.createLinearGradient(0, y, 0, y - 12);
        g.addColorStop(0, 'rgba(255, 200, 87, 0.5)');
        g.addColorStop(1, 'rgba(255, 200, 87, 0)');
        c.fillStyle = g;
        c.fillRect(x - 0.7, y - 12, 1.4, 12);
      }
    }
    c.restore();
  }
  /** The three that are not on any shelf. True if it was one of them. */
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
      g.addColorStop(0, 'rgba(255, 241, 200, 0.45)');
      g.addColorStop(1, 'rgba(255, 241, 200, 0.12)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 0.12, top);
      c.lineTo(x + 0.12, top);
      c.lineTo(x + r * 1.41, y);
      c.lineTo(x - r * 1.41, y);
      c.fill();
      c.strokeStyle = '#ffe08a';
      c.lineWidth = 0.08;
      c.beginPath();
      c.ellipse(x, y, r * 1.41, r * 0.7, 0, 0, TAU);
      c.stroke();
      pen(c, 0.06);
      c.translate(x, top + sin(this.t * 2) * 0.1);
      box(c, '#f6f4ff', 0.4, -0.35, 1.5, 0.16, 0.05);
      poly(c, '#e0243f', [1.6, -0.35], [1.95, -0.8], [2.05, -0.2]);
      dot(c, '#f6f4ff', 0, -0.2, 0.75, true, 0.5);
      dot(c, '#23305e', -0.35, -0.28, 0.34, true, 0.27);
      box(c, '#ffd23f', -0.6, 0.0, 1.2, 0.1, 0.02, false);
      curve(c, INK, 0.07, [-0.6, 0.48], [0.6, 0.48]);
      const w = 1.7 * cos(this.t * 30);
      curve(c, INK, 0.09, [-w, -0.82], [w, -0.82]);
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
