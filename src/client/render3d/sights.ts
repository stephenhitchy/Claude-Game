import { aimed, weapon, type WeaponId } from '../../shared/sim/chaos/weapons.ts';
import type { RoomView } from '../../shared/protocol.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import { gaze } from '../gaze.ts';
import type { Lens } from './view.ts';

const INK = '#0a0d1e';
const { min, max, PI, hypot, atan2, sin, cos } = Math;

/** What you are pointing at, for things that are pointed: a mark that opens up as you go on, or a lens in front of your face. From behind only. */
export class Sights {
  private heat = 0;
  /** Seconds it has been up. */
  private up = 0;
  private got = 0;
  private big = false;
  /** Unlimited weapons fire without changing a counter. Use the same discharge as recoil. */
  fired(id: WeaponId): void {
    if (aimed(id)) this.heat = min(1, this.heat + (weapon(id).gun?.heats ?? 0.35));
  }
  /** One of them has arrived. */
  landed(big: boolean): void {
    this.got = big ? 0.42 : 0.26;
    this.big = big;
  }
  /** Is there something in your wings that wants more than a dot? */
  static wanted(o: OwlView): boolean {
    return !o.calling && (o.carry ?? -1) < 0 && aimed(o.weapon);
  }

  draw(c: CanvasRenderingContext2D, w: number, h: number, dt: number, o: OwlView, world: WorldView, room: RoomView | null): void {
    const spec = weapon(o.weapon!);
    const { gun } = spec;
    this.up = o.aiming ? this.up + dt : 0;
    this.got = max(0, this.got - dt);
    this.heat = max(0, this.heat - dt / 0.42);
    const [x, y] = [w / 2, h / 2];
    const u = max(0.75, h / 1080);
    c.save();
    c.lineCap = 'round';
    if (o.aiming && (gun?.zoom ?? 0) > 2 && this.up > 0.1) this.lens(c, x, y, w, h, u, o, world, room);
    else {
      const spread = o.aiming && gun?.steady !== undefined ? gun.steady : (gun?.spread ?? 0);
      const gap = (7 + (spread + (gun?.bloom ?? 0.03) * this.heat) * 330) * u;
      for (const [width, color] of [[7, INK], [3.4, '#ffffff']] as const) {
        c.lineWidth = width * u;
        c.strokeStyle = color;
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          const [cx, cy] = [cos((i * PI) / 2), sin((i * PI) / 2)];
          c.moveTo(x + cx * gap, y + cy * gap);
          c.lineTo(x + cx * (gap + 9 * u), y + cy * (gap + 9 * u));
        }
        c.stroke();
      }
      // How far back it is, or how nearly there.
      const k = spec.primary === 'charge' || spec.primary === 'draw' ? min(1, this.up / spec.windup) : 0;
      if (k > 0) for (const [width, color] of [[10, INK], [5, k >= 1 ? '#ff6b7d' : '#ffc857']] as const) {
        c.lineWidth = width * u;
        c.strokeStyle = color;
        c.beginPath();
        c.arc(x, y, 30 * u, -PI / 2, -PI / 2 + k * PI * 2);
        c.stroke();
      }
    }
    if (this.got > 0) {
      const k = this.got / (this.big ? 0.42 : 0.26);
      const [a, b] = [(10 + 6 * k) * u, (20 + 9 * k) * u];
      c.globalAlpha = min(1, k * 2);
      for (const [width, color] of [[8, INK], [4, this.big ? '#ff5d8f' : '#ffffff']] as const) {
        c.lineWidth = width * u;
        c.strokeStyle = color;
        c.beginPath();
        for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
          c.moveTo(x + p * a, y + q * a);
          c.lineTo(x + p * b, y + q * b);
        }
        c.stroke();
      }
    }
    c.restore();
  }

  /** From up there. A mark that opens as it fires, and brackets round everybody who is warm. */
  above(c: CanvasRenderingContext2D, w: number, h: number, dt: number, me: OwlView, world: WorldView, lens: Lens): void {
    this.got = max(0, this.got - dt);
    this.heat = max(0, this.heat - dt * 3.4);
    const u = max(0.75, h / 1080);
    c.save();
    c.lineCap = 'butt';
    const spot = world.things?.find((t) => t.kind === 'chopper' && t.mode === me.slot + 1);
    for (const o of world.owls) {
      if (o.slot === me.slot || o.dead > 0 || o.unseen || !lens.sees(o.x, o.y, o.z + 0.6, 0)) continue;
      const [a, b] = [lens.project(o.x, o.y, o.z), lens.project(o.x, o.y, o.z + 1.5)];
      const on = !!spot && hypot(o.x - spot.x, o.y - spot.y) < 1.7;
      // They shut on somebody who is about to have a bad time.
      const r = max(17 * u, Math.abs(a.y - b.y) * 0.62) * (on ? 0.86 + 0.06 * sin(world.tick ?? 0) : 1.2);
      const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      const n = r * 0.42;
      for (const [width, color] of [[7, INK], [on ? 4.4 : 2.8, on ? '#ff5563' : '#ffffff']] as const) {
        c.lineWidth = width * u;
        c.strokeStyle = color;
        c.beginPath();
        for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
          c.moveTo(x + p * r, y + q * (r - n));
          c.lineTo(x + p * r, y + q * r);
          c.lineTo(x + p * (r - n), y + q * r);
        }
        c.stroke();
      }
    }
    // Where it is pointed is a place on the ground, and not the middle of the glass.
    const at = spot ? lens.project(spot.x, spot.y, spot.z + 0.05) : { x: w / 2, y: h / 2 };
    const gap = (16 + 26 * this.heat) * u;
    for (const [width, color] of [[7, INK], [3.2, '#ffffff']] as const) {
      c.lineWidth = width * u;
      c.strokeStyle = color;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = [cos((i * PI) / 2), sin((i * PI) / 2)];
        c.moveTo(at.x + cx * gap, at.y + cy * gap);
        c.lineTo(at.x + cx * (gap + 44 * u), at.y + cy * (gap + 44 * u));
      }
      c.stroke();
    }
    if (this.got > 0) {
      const k = this.got / 0.26;
      c.globalAlpha = min(1, k * 1.6);
      c.lineWidth = 5 * u;
      c.strokeStyle = '#ff5563';
      c.beginPath();
      for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        c.moveTo(at.x + p * 9 * u, at.y + q * 9 * u);
        c.lineTo(at.x + p * (20 + 8 * k) * u, at.y + q * (20 + 8 * k) * u);
      }
      c.stroke();
    }
    c.restore();
  }
  /** One more of them on its way down. */
  round(): void {
    this.heat = min(1, this.heat + 0.5);
  }

  /** Glass, a cross, and how far off they are. */
  private lens(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, u: number, o: OwlView, world: WorldView, room: RoomView | null): void {
    const r = h * 0.44 * (this.up < 0.2 ? 0.9 + (this.up - 0.1) : 1);
    c.fillStyle = INK;
    c.beginPath();
    c.rect(0, 0, w, h);
    c.arc(x, y, r, 0, PI * 2, true);
    c.fill();
    const g = c.createRadialGradient(x, y, r * 0.72, x, y, r);
    g.addColorStop(0, 'rgba(10, 13, 30, 0)');
    g.addColorStop(1, 'rgba(10, 13, 30, 0.85)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    c.fill();
    for (const [width, color, out] of [[18, '#1b1f30', 9], [4, '#454c66', 15], [2, '#7fe0ff', 2]] as const) {
      c.lineWidth = width * u;
      c.strokeStyle = color;
      c.beginPath();
      c.arc(x, y, r + out * u, 0, PI * 2);
      c.stroke();
    }
    // Dark on a pale edge, so that it can be seen against the pavement and against the night.
    c.lineCap = 'butt';
    for (const [width, color] of [[5, 'rgba(236, 240, 255, 0.5)'], [2.4, INK]] as const) {
      c.strokeStyle = color;
      c.lineWidth = width * u;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = [cos((i * PI) / 2), sin((i * PI) / 2)];
        c.moveTo(x + cx * 13 * u, y + cy * 13 * u);
        c.lineTo(x + cx * r, y + cy * r);
        // Notches, for telling people how far away it was.
        for (let j = 1; j < 5; j++) {
          const d = r * 0.16 * j;
          const n = (j % 2 ? 5 : 9) * u;
          c.moveTo(x + cx * d - cy * n, y + cy * d + cx * n);
          c.lineTo(x + cx * d + cy * n, y + cy * d - cx * n);
        }
      }
      c.stroke();
    }
    c.fillStyle = '#ff3b4e';
    c.beginPath();
    c.arc(x, y, 3.2 * u, 0, PI * 2);
    c.fill();
    let [near, who, far] = [0.05, -1, 0];
    for (const q of world.owls) {
      if (q.slot === o.slot || q.dead > 0 || q.unseen) continue;
      const a = atan2(q.y - o.y, q.x - o.x) - gaze.yaw;
      const off = Math.abs(atan2(sin(a), cos(a)));
      if (off < near) [near, who, far] = [off, q.slot, hypot(q.x - o.x, q.y - o.y)];
    }
    if (who < 0) return;
    const text = `${room?.players.find((p) => p.slot === who)?.name ?? 'An owl'}, ${far.toFixed(0)} m`;
    c.font = `600 ${17 * u}px 'Fira Sans', system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const wide = c.measureText(text).width + 22 * u;
    c.fillStyle = 'rgba(10, 13, 30, 0.82)';
    c.beginPath();
    c.roundRect(x - wide / 2, y + r * 0.52, wide, 29 * u, 6 * u);
    c.fill();
    c.fillStyle = '#cdf3ff';
    c.fillText(text, x, y + r * 0.52 + 15.5 * u);
  }
}
