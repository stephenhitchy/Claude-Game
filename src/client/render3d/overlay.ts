import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import type { DamageKind } from '../../shared/sim/chaos/weapons.ts';
import { ARENA } from '../../shared/sim/arena.ts';
import type { WorldView } from '../net/game.ts';
import { STYLE } from '../render/comic.ts';
import type { RoomView } from '../../shared/protocol.ts';
import type { Lens } from './view.ts';

/**
 * Words and warnings, drawn flat over the scene. The rule for all of it: if
 * it is not about you, or about to be, it stays quiet.
 */
const INK = '#131c38';
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

/** Hits on one owl within this many seconds add up to one number. */
export const MERGE = 0.55;
interface Total {
  slot: number;
  /** Whether it was done to you or by you. */
  mine: boolean;
  amount: number;
  t: number;
  life: number;
  x: number;
  y: number;
  z: number;
  bump: number;
}
interface Shout {
  text: string;
  x: number;
  y: number;
  z: number;
  t: number;
  life: number;
  size: number;
  fill: string;
  edge: string;
  rot: number;
}
interface Warning {
  x: number;
  y: number;
  z: number;
  icon: 'taxi' | 'bomb' | 'drop' | 'prize' | 'van' | 'duck';
  /** Seconds until it matters. */
  eta: number;
}

/** Keeps the running totals. Separate from the drawing so it can be tested. */
export class Tally {
  readonly totals: Total[] = [];
  add(slot: number, mine: boolean, amount: number, x: number, y: number, z: number): void {
    const t = this.totals.find((q) => q.slot === slot && q.mine === mine && q.t < MERGE);
    if (t) {
      Object.assign(t, { amount: t.amount + amount, t: 0.08, x, y, z, bump: 1 });
      return;
    }
    this.totals.push({ slot, mine, amount, t: 0, life: 0.95, x, y, z, bump: 1 });
    if (this.totals.length > 6) this.totals.shift();
  }
  step(dt: number): void {
    for (let i = this.totals.length - 1; i >= 0; i--) {
      const t = this.totals[i]!;
      t.bump = Math.max(0, t.bump - dt * 6);
      if ((t.t += dt) > t.life) this.totals.splice(i, 1);
    }
  }
}

/** Trouble that is close enough to matter and not on the screen. Never says anything about other players. */
export function warnings(world: WorldView, me: { x: number; y: number } | null, lens: Pick<Lens, 'sees'>): Warning[] {
  const out: Warning[] = [];
  if (!me) return out;
  for (const t of world.things ?? []) {
    const d = Math.hypot(t.x - me.x, t.y - me.y);
    const v = Math.hypot(t.vx, t.vy);
    if ((t.kind === 'taxi' || t.kind === 'van') && v > 3 && !lens.sees(t.x, t.y, 0.5, -10)) {
      const along = ((me.x - t.x) * t.vx + (me.y - t.y) * t.vy) / v;
      if (along > 0 && Math.abs(me.y - t.y) < 3.2) out.push({ x: t.x, y: t.y, z: 0.6, icon: 'taxi', eta: along / v });
    } else if (t.kind === 'statue' && v > 3 && d < 13 && !lens.sees(t.x, t.y, 1, 20)) {
      const along = ((me.x - t.x) * t.vx + (me.y - t.y) * t.vy) / v;
      // Only if it is coming this way.
      if (along > 0 && Math.abs((me.x - t.x) * t.vy - (me.y - t.y) * t.vx) / v < 3) out.push({ x: t.x, y: t.y, z: 1, icon: 'duck', eta: along / v });
    } else if (t.fuse > 0 && d < 9 && !lens.sees(t.x, t.y, 0.3, -10)) out.push({ x: t.x, y: t.y, z: 0.3, icon: 'bomb', eta: t.fuse });
    else if (t.z > 2.4 && !t.fixed && thingSpec(t.kind).mass > 2 && d < 2.4 && !lens.sees(t.x, t.y, t.z, 0)) out.push({ x: t.x, y: t.y, z: t.z, icon: 'drop', eta: Math.sqrt(t.z / 11) });
  }
  if (world.taxi?.[0] === 1) {
    const [, lane, dir] = world.taxi;
    const y = ARENA.lanes[lane]!;
    const x = dir === 1 ? 0 : (world.map?.w ?? ARENA.w);
    if (Math.abs(me.y - y) < 3.2 && !lens.sees(x, y, 0.5, -10)) out.push({ x, y, z: 0.6, icon: 'taxi', eta: 1.4 });
  }
  return out.sort((a, b) => a.eta - b.eta).slice(0, 3);
}

export class Overlay {
  private readonly c: CanvasRenderingContext2D;
  private readonly shouts: Shout[] = [];
  readonly tally = new Tally();
  /** 0 open, 1 shut: a black circle closing on the middle of what you can see. */
  iris = 0;
  private speech: { lines: string[]; x: number; y: number; z: number; t: number; life: number } | null = null;
  private sting = { t: 9, a: 0, k: 0 };
  private hush = 0;
  private dpr = 1;
  private time = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d')!;
  }
  resize(w: number, h: number): void {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }
  clear(): void {
    this.shouts.length = 0;
    this.tally.totals.length = 0;
    this.sting.t = 9;
    this.speech = null;
  }

  /** A line of dialogue, in a bubble, over somebody's head. One person talks at a time. */
  speak(text: string, x: number, y: number, z: number, life: number): void {
    const words = text.split(' ');
    const lines = [''];
    for (const w of words) {
      if (lines.at(-1)!.length + w.length > 21) lines.push(w);
      else lines[lines.length - 1] = `${lines.at(-1)} ${w}`.trim();
    }
    this.speech = { lines, x, y, z, t: 0, life: life + text.length * 0.02 };
  }

  /** A comic-book word, if nobody has said anything for a moment. */
  shout(kind: DamageKind, x: number, y: number, z: number, big: number): void {
    if ((this.hush > 0 && big < 1.5) || this.shouts.length > 2) return;
    this.hush = 0.32;
    const s = STYLE[kind];
    // A chain of explosions gets one headline and some small print.
    if (this.shouts.some((q) => q.size > 0.6)) big *= 0.35;
    this.shouts.push({ text: pick(s.words), x, y, z: z + 2.1, t: 0, life: 0.55 + big * 0.12, size: 0.42 + big * 0.3, fill: s.fill, edge: s.edge, rot: (Math.random() - 0.5) * 0.4 });
  }
  say(text: string, x: number, y: number, z: number, fill: string, size = 0.4): void {
    this.shouts.push({ text, x, y, z: z + 1.6, t: 0, life: 0.4 + size, size, fill, edge: INK, rot: 0 });
    if (this.shouts.length > 5) this.shouts.shift();
  }
  /** `a` is the way the blow travelled, in simulation terms. */
  hurt(a: number, amount: number): void {
    this.sting = { t: 0, a, k: Math.min(1, 0.35 + amount / 50) };
  }

  draw(dt: number, lens: Lens, world: WorldView, o: { room: RoomView | null; you: number; everyone: boolean; playing: boolean; waiting: boolean; names: boolean; calm: boolean; tall: (slot: number) => number }): void {
    const { c } = this;
    this.time += dt;
    this.hush -= dt;
    this.tally.step(dt);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.lineJoin = 'round';
    c.textAlign = 'center';
    const k = lens.scale;

    if (o.names) for (const owl of world.owls) {
      if (owl.dead > 0) continue;
      const p = o.room?.players.find((q) => q.slot === owl.slot);
      if (!p || !lens.sees(owl.x, owl.y, 0, 60)) continue;
      const me = owl.slot === o.you;
      const size = Math.max(11, Math.min(17, k * 0.2));
      if (o.playing && owl.hp !== null && owl.hp < 100) {
        // Overhead health appears once there is something to report.
        const at = lens.project(owl.x, owl.y, owl.z + o.tall(owl.slot) + 0.42);
        const w = Math.max(34, k * 0.72);
        const h = Math.max(4, k * 0.075);
        c.fillStyle = INK;
        c.beginPath();
        c.roundRect(at.x - w / 2 - 2, at.y - 2, w + 4, h + 4, 3);
        c.fill();
        c.fillStyle = owl.hp > 55 ? '#6ff2cf' : owl.hp > 25 ? '#ffc857' : '#ff5d8f';
        c.beginPath();
        c.roundRect(at.x - w / 2, at.y, Math.max(2, (w * owl.hp) / 100), h, 2);
        c.fill();
      }
      if (me) continue;
      const at = lens.project(owl.x, owl.y, 0);
      c.font = `700 ${size}px "Fira Sans", system-ui, sans-serif`;
      c.textBaseline = 'top';
      c.globalAlpha = p.online ? 1 : 0.6;
      const text = p.online ? p.name : `${p.name} (away)`;
      this.text(text, at.x, at.y + k * 0.24, size, '#fff', INK);
      if (o.waiting && p.online && (p.ready || p.id === o.room!.hostId)) this.tick(at.x + c.measureText(text).width / 2 + size * 0.95, at.y + k * 0.24 + size * 0.48, size * 0.62);
      c.globalAlpha = 1;
    }

    c.textBaseline = 'middle';
    this.bubble(dt, lens, o.calm);
    for (let i = this.shouts.length - 1; i >= 0; i--) {
      const s = this.shouts[i]!;
      if ((s.t += dt) > s.life) {
        this.shouts.splice(i, 1);
        continue;
      }
      const at = lens.project(s.x, s.y, s.z);
      const f = s.t / s.life;
      const pop = o.calm ? 1 : f < 0.16 ? 0.5 + (f / 0.16) * 0.72 : 1.22 - Math.min(0.22, (f - 0.16) * 1.6);
      c.save();
      c.translate(at.x, at.y - f * k * 0.25);
      c.rotate(o.calm ? 0 : s.rot);
      c.globalAlpha = Math.min(1, (1 - f) * 4);
      const size = Math.max(16, k * s.size) * pop;
      c.font = `${size}px Anton, Impact, sans-serif`;
      this.text(s.text, 0, 0, size * 1.15, s.fill, s.edge);
      c.restore();
    }

    if (o.playing) this.vault(dt, lens, world, o.calm);

    // Damage totals, nudged apart so they can all be read.
    const placed: Array<{ x: number; y: number }> = [];
    for (const t of this.tally.totals) {
      const at = lens.project(t.x, t.y, t.z + 0.95);
      let y = at.y - (t.t / t.life) * k * 0.4;
      const x = at.x + (t.mine ? -1 : 1) * k * 0.66;
      for (const q of placed) if (Math.abs(q.x - x) < 46 && Math.abs(q.y - y) < 26) y = q.y - 27;
      placed.push({ x, y });
      const size = Math.max(19, Math.min(40, k * (0.24 + Math.min(0.2, t.amount / 260)))) * (1 + t.bump * 0.28);
      c.globalAlpha = Math.min(1, (t.life - t.t) * 4);
      c.font = `${size}px Anton, Impact, sans-serif`;
      this.text(String(t.amount), x, y, size, t.mine ? '#ff6b7d' : '#ffffff', INK);
    }
    c.globalAlpha = 1;

    if (this.iris > 0.003) {
      const [x, y] = [lens.w / 2 + lens.offX, lens.h / 2 + lens.offY];
      const r = Math.hypot(Math.max(x, lens.w - x), Math.max(y, lens.h - y)) * (1 - this.iris) ** 1.5;
      c.fillStyle = INK;
      c.beginPath();
      c.rect(0, 0, lens.w, lens.h);
      c.arc(x, y, Math.max(0, r), 0, Math.PI * 2, true);
      c.fill();
    }
    const me = world.owls.find((q) => q.slot === o.you) ?? null;
    if (!o.playing || !me || o.everyone) return;
    this.sting.t += dt;
    if (this.sting.t < 0.55) {
      // An arc on the side it came from.
      const at = lens.project(me.x, me.y, me.z + 0.5);
      const to = lens.project(me.x - Math.cos(this.sting.a), me.y - Math.sin(this.sting.a), me.z + 0.5);
      const a = Math.atan2(to.y - at.y, to.x - at.x);
      c.strokeStyle = '#ff4d63';
      c.lineCap = 'round';
      c.globalAlpha = (1 - this.sting.t / 0.55) * 0.9 * this.sting.k;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(at.x, at.y, k * 1.25, a - 0.42, a + 0.42);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (me.dead > 0) return;
    for (const w of warnings(world, me, lens)) this.point(lens, w, o.calm);
    const van = world.van;
    if (van && van[0] < VAN_PHASE.cracked && !lens.sees(van[1] / 100, van[2] / 100, 0.8, 0)) this.point(lens, { x: van[1] / 100, y: van[2] / 100, z: 0.8, icon: 'van', eta: 2 }, o.calm);
    const ring = world.prize;
    if (ring && !lens.sees(ring[1] / 100, ring[2] / 100, 0.6, -30)) this.point(lens, { x: ring[1] / 100, y: ring[2] / 100, z: 0.6, icon: 'prize', eta: ring[6] === 3 ? 0.5 : 2 }, o.calm, ring[3] >= 10);
  }

  private vaultWas = { full: 100, bump: 0, since: 0 };
  /** How much is left in the van, over the van, while hitting it does any good. */
  private vault(dt: number, lens: Lens, world: WorldView, calm: boolean): void {
    const v = world.van;
    const was = this.vaultWas;
    if (!v || v[0] !== VAN_PHASE.stopped) {
      Object.assign(was, { full: 100, bump: 0, since: 0 });
      return;
    }
    was.since += dt;
    if (v[3] < was.full) was.bump = 1;
    was.full = v[3];
    was.bump = Math.max(0, was.bump - dt * 5);
    const [x, y] = [v[1] / 100, v[2] / 100];
    if (!lens.sees(x, y, 2.7, 40)) return;
    const { c } = this;
    const at = lens.project(x, y, 2.75);
    const k = lens.scale;
    const [w, h] = [Math.max(76, k * 1.7), Math.max(13, k * 0.21)];
    const pop = calm ? 1 : Math.min(1, was.since * 5) * (1 + was.bump * 0.16);
    c.save();
    c.translate(at.x, at.y);
    c.scale(pop, pop);
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, h);
    c.fill();
    c.fillStyle = was.bump > 0.5 ? '#ffffff' : '#ffd23f';
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, Math.max(h, w * (v[3] / 100)), h, h / 2);
    c.fill();
    // Until somebody works it out.
    if (v[3] > 90) {
      const size = Math.max(18, Math.min(34, k * 0.34));
      c.font = `${size}px Anton, Impact, sans-serif`;
      this.text('HIT IT', 0, -h - size * (0.7 + (calm ? 0 : Math.abs(Math.sin(this.time * 5)) * 0.18)), size, '#ffd23f', INK);
    }
    c.restore();
  }

  private bubble(dt: number, lens: Lens, calm: boolean): void {
    const s = this.speech;
    if (!s) return;
    if ((s.t += dt) > s.life || !lens.sees(s.x, s.y, s.z, 60)) {
      if (s.t > s.life) this.speech = null;
      return;
    }
    const { c } = this;
    const at = lens.project(s.x, s.y, s.z);
    const size = Math.max(14, Math.min(24, lens.scale * 0.235));
    c.font = `700 ${size}px "Fira Sans", system-ui, sans-serif`;
    const w = Math.max(...s.lines.map((l) => c.measureText(l).width)) + size * 1.3;
    const h = s.lines.length * size * 1.16 + size * 0.85;
    const pop = calm ? 1 : s.t < 0.09 ? 0.55 + (s.t / 0.09) * 0.55 : 1.1 - Math.min(0.1, (s.t - 0.09) * 1.4);
    c.save();
    c.translate(at.x, at.y);
    c.scale(pop, pop);
    c.globalAlpha = Math.min(1, (s.life - s.t) * 6);
    c.fillStyle = '#fff';
    c.strokeStyle = INK;
    c.lineWidth = Math.max(3, size * 0.2);
    c.beginPath();
    c.roundRect(-w * 0.36, -h - size * 0.62, w, h, size * 0.62);
    c.moveTo(-size * 0.1, -size * 0.66);
    c.lineTo(size * 0.02, 0);
    c.lineTo(size * 0.62, -size * 0.66);
    c.stroke();
    c.fill();
    c.fillStyle = INK;
    s.lines.forEach((l, i) => c.fillText(l, w * 0.14, -h - size * 0.62 + size * (0.96 + i * 1.16)));
    c.restore();
  }

  /** Ready when you are. */
  private tick(x: number, y: number, r: number): void {
    const { c } = this;
    c.fillStyle = '#6ff2cf';
    c.strokeStyle = INK;
    c.lineWidth = r * 0.36;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
    c.fill();
    c.beginPath();
    c.moveTo(x - r * 0.45, y + r * 0.02);
    c.lineTo(x - r * 0.1, y + r * 0.38);
    c.lineTo(x + r * 0.48, y - r * 0.36);
    c.stroke();
  }

  /** A badge at the edge of the screen, pointing at trouble. */
  private point(lens: Lens, w: Warning, calm: boolean, gold = false): void {
    const { c } = this;
    const p = lens.project(w.x, w.y, w.z);
    const cx = lens.w / 2 + lens.offX;
    const cy = lens.h / 2 + lens.offY;
    const [dx, dy] = [p.x - cx, p.y - cy];
    const [mx, my] = [lens.w / 2 - 54, lens.h / 2 - 96];
    const s = Math.min(mx / Math.max(1, Math.abs(dx)), my / Math.max(1, Math.abs(dy)));
    const [x, y] = [cx + dx * Math.min(1, s), cy + dy * Math.min(1, s)];
    const beat = calm ? 0 : Math.sin(this.time * (w.eta < 0.8 ? 26 : 13));
    const r = 21 + beat * 2;
    const a = Math.atan2(dy, dx);
    c.save();
    c.translate(x, y);
    c.fillStyle = w.icon === 'van' ? '#7ff0c4' : w.icon === 'duck' ? '#ffd23f' : w.icon === 'prize' ? (gold ? '#ffd45c' : '#8fe8ff') : w.icon === 'taxi' ? '#ffbe2e' : '#ff4d3a';
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, r, a + 0.45, a - 0.45 + Math.PI * 2);
    c.lineTo(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6);
    c.closePath();
    c.stroke();
    c.fill();
    c.fillStyle = INK;
    if (w.icon === 'prize') {
      // A cut stone, or a feather.
      c.lineWidth = 2.6;
      c.beginPath();
      if (gold) {
        c.moveTo(-8, 11);
        c.quadraticCurveTo(-9, -7, 8, -12);
        c.quadraticCurveTo(9, 3, -4, 6);
        c.moveTo(-8, 11);
        c.lineTo(4, -5);
      } else {
        c.moveTo(-6, -8);
        c.lineTo(6, -8);
        c.lineTo(11, -2);
        c.lineTo(0, 11);
        c.lineTo(-11, -2);
        c.closePath();
        c.moveTo(-11, -2);
        c.lineTo(11, -2);
      }
      c.stroke();
    } else if (w.icon === 'duck') {
      c.beginPath();
      c.ellipse(-1, 4, 10, 6.5, 0, 0, 7);
      c.arc(4, -5, 5.6, 0, 7);
      c.moveTo(9, -6);
      c.lineTo(14, -3.5);
      c.lineTo(9, -2);
      c.fill();
    } else if (w.icon === 'van') {
      // An egg, in a nest.
      c.beginPath();
      c.ellipse(0, -2, 6.5, 9, 0, 0, 7);
      c.fill();
      c.lineWidth = 3.4;
      c.beginPath();
      c.arc(0, 0, 10.5, 0.35, Math.PI - 0.35);
      c.stroke();
    } else if (w.icon === 'taxi') {
      c.beginPath();
      c.roundRect(-12, -3, 24, 9, 3);
      c.roundRect(-7, -9, 14, 7, 3);
      c.fill();
      c.beginPath();
      c.arc(-6, 7, 3.4, 0, 7);
      c.arc(6, 7, 3.4, 0, 7);
      c.fill();
    } else if (w.icon === 'bomb') {
      c.beginPath();
      c.arc(-1, 3, 8.5, 0, 7);
      c.fill();
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(3, -4);
      c.quadraticCurveTo(6, -11, 11, -9);
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(0, 10);
      c.lineTo(-9, 0);
      c.lineTo(-3.5, 0);
      c.lineTo(-3.5, -10);
      c.lineTo(3.5, -10);
      c.lineTo(3.5, 0);
      c.lineTo(9, 0);
      c.fill();
    }
    c.restore();
  }

  private text(t: string, x: number, y: number, size: number, fill: string, edge: string): void {
    const { c } = this;
    c.lineWidth = Math.max(3, size * 0.24);
    c.strokeStyle = edge;
    c.strokeText(t, x, y);
    c.fillStyle = fill;
    c.fillText(t, x, y);
  }
}
