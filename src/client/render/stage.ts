import { TICK_DT } from '../../shared/constants.ts';
import { colorHex, HATS, type Look, OWL_COLORS } from '../../shared/looks.ts';
import { ARENA, type RectSolid } from '../../shared/sim/arena.ts';
import { Bot } from '../../shared/sim/bot.ts';
import { LastSlice, TAXI } from '../../shared/sim/lastSlice.ts';
import type { RoundEvent } from '../../shared/sim/round.ts';
import type { RoomView } from '../../shared/protocol.ts';
import type { OwlView, WorldView } from '../net/game.ts';
import { bakeCity, bakeProp, bakeTaxi, BLOCK, BOUNDS, SIGN, type Sprite } from './city.ts';
import { type Ctx, INK, isoX, isoY, PAL, Pen, withAlpha, Z } from './iso.ts';
import { neonWord, NEON_HEIGHT } from './neon.ts';
import { drawOwl, drawPizza, turnFrom } from './owl.ts';

export type Scene = 'title' | 'lobby' | 'arena' | 'tv';
export interface StageSource {
  scene: Scene;
  calm: boolean;
  room: RoomView | null;
  you: string | null;
  /** The live round. Unused on the title screen, which plays its own demo. */
  world: () => WorldView;
}

const OWL_SCALE = 1.15;
const MAX_BAKE_PIXELS = 14e6;
const TAU = Math.PI * 2;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  size: number;
  color: string;
  spin: number;
}
interface Pop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}
interface Drawable {
  key: number;
  draw: () => void;
}

/**
 * Draws the whole city on one canvas that sits behind every screen, so moving
 * from title to lobby to round is a camera move and not a page change.
 */
export class Stage {
  private readonly c: Ctx;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private sky: HTMLCanvasElement | null = null;
  private city: Sprite | null = null;
  private props: Array<{ sprite: Sprite; solid: (typeof ARENA.solids)[number] }> = [];
  private taxis: Record<string, Sprite> = {};
  private glow: HTMLCanvasElement | null = null;

  private cam = { x: 0, y: 0, zoom: 0 };
  private scene: Scene | null = null;
  private shake = 0;
  private last = 0;
  private time = 0;
  private free = { x: 0, y: 0, w: 0, h: 0 };
  private measuredAt = -1;
  private raf = 0;
  private particles: Particle[] = [];
  private pops: Pop[] = [];
  private motion = new Map<number, { x: number; y: number; run: number }>();
  private hops = new Map<string, number>();
  private wasReady = new Map<string, boolean>();
  private demo = makeDemo();
  private slow = 0;
  private quality = 2;
  private ro: ResizeObserver;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly source: () => StageSource,
    private readonly onFrame: (dtMs: number) => void,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    // Signs use the display font, so paint them again once it arrives.
    void document.fonts.load('20px Anton').then(() => {
      this.city = null;
    });
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
  }

  private resize(): void {
    this.w = this.canvas.clientWidth || innerWidth;
    this.h = this.canvas.clientHeight || innerHeight;
    this.dpr = Math.min(devicePixelRatio || 1, this.quality);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.sky = null;
    this.measuredAt = -1;
    this.cam.zoom = 0;
  }

  /* ---------- camera ---------- */

  /** The part of the screen not covered by a panel marked data-panel. */
  private measure(): void {
    if (this.time - this.measuredAt < 0.25 && this.measuredAt >= 0) return;
    this.measuredAt = this.time;
    const full = { x: 0, y: 0, w: this.w, h: this.h };
    const r = document.querySelector('[data-panel]')?.getBoundingClientRect();
    if (!r || !r.width) this.free = full;
    else if (r.width > this.w * 0.62) this.free = { ...full, h: Math.max(140, r.top) };
    else if (r.left > this.w / 2 - r.width / 2) this.free = { ...full, w: r.left };
    else this.free = { ...full, x: r.right, w: this.w - r.right };
  }

  private target(src: StageSource, world: WorldView): { x: number; y: number; zoom: number } {
    const f = this.free;
    const aim = (x: number, y: number, zoom: number, ax = 0.5, ay = 0.5) => ({
      // Put world point (x, y) at fraction (ax, ay) of the free area.
      x: x - (f.x + f.w * ax - this.w / 2) / zoom,
      y: y - (f.y + f.h * ay - this.h / 2) / zoom,
      zoom,
    });
    if (src.scene === 'title') {
      const narrow = f.w < 560 && f.h > f.w;
      const zoom = narrow ? Math.min(f.w / 10.4, f.h / 13) : Math.min(f.w / 10.6, f.h / 14.6, 78);
      // Hang the sign below the settings button on a phone, or show its whole roof.
      const top = narrow ? -9.5 - 54 / zoom : -11.6;
      return aim(0, top + f.h / zoom / 2, zoom);
    }
    if (src.scene === 'lobby') {
      const zoom = Math.min(f.w / 9.4, f.h / 6.2, 92);
      return aim(0, 1.15, zoom, 0.5, 0.56);
    }
    const fit = Math.min(this.w / 32, this.h / 18.6);
    const mid = { x: isoX(ARENA.w / 2, ARENA.d / 2), y: isoY(ARENA.w / 2, ARENA.d / 2) - 0.7 };
    if (src.scene === 'tv' && src.room?.phase !== 'results') return { ...mid, zoom: Math.min(this.w / 33, this.h / 21) };
    const winner = src.room?.phase === 'results' ? src.room.results?.rows.find((r) => src.room!.results!.winners.includes(r.id)) : null;
    const champ = winner && world.owls.find((o) => o.slot === winner.slot);
    if (champ) return aim(isoX(champ.x, champ.y), isoY(champ.x, champ.y) - 0.8, Math.min(74, f.w / 7, f.h / 4.2));
    const zoom = Math.max(fit, Math.min(this.w, this.h) < 560 ? 25 : 30);
    const me = world.owls.find((o) => o.slot === src.room?.players.find((p) => p.id === src.you)?.slot);
    if (zoom <= fit * 1.02 || !me) return { ...mid, zoom };
    const halfW = this.w / zoom / 2;
    const halfH = this.h / zoom / 2;
    const clampTo = (v: number, lo: number, hi: number, half: number) =>
      half * 2 >= hi - lo ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v));
    return {
      // Look past the left and right corners so the scoreboard and the dash
      // button never sit on top of your own owl.
      x: clampTo(isoX(me.x + me.vx * 0.12, me.y + me.vy * 0.12), mid.x - 16.2 - 160 / zoom, mid.x + 16.2 + 70 / zoom, halfW),
      y: clampTo(isoY(me.x, me.y) - 0.5, mid.y - 9.8, mid.y + 9.6, halfH),
      zoom,
    };
  }

  /* ---------- drawing ---------- */

  private bake(zoom: number): void {
    const area = (BOUNDS.right - BOUNDS.left) * (BOUNDS.bottom - BOUNDS.top);
    const want = Math.min(zoom * this.dpr, Math.sqrt(MAX_BAKE_PIXELS / area));
    if (this.city && want < this.city.s * 1.12 && want > this.city.s * 0.45) return;
    const s = Math.ceil(want);
    this.city = bakeCity(s);
    this.props = ARENA.solids.map((solid) => ({ solid, sprite: bakeProp(solid, s) }));
    this.taxis = { '1': bakeTaxi(s, 1), '-1': bakeTaxi(s, -1) };
    const g = document.createElement('canvas');
    g.width = g.height = 128;
    const c = g.getContext('2d')!;
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,214,130,.85)');
    grad.addColorStop(0.25, 'rgba(255,200,95,.32)');
    grad.addColorStop(1, 'rgba(255,190,80,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    this.glow = g;
  }

  private paintSky(): HTMLCanvasElement {
    const k = document.createElement('canvas');
    k.width = this.canvas.width;
    k.height = this.canvas.height;
    const c = k.getContext('2d')!;
    c.scale(this.dpr, this.dpr);
    const g = c.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, PAL.sky);
    g.addColorStop(1, PAL.skyLow);
    c.fillStyle = g;
    c.fillRect(0, 0, this.w, this.h);
    c.fillStyle = '#c9d5ff';
    let n = 7;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = 0.15 + rnd() * 0.5;
      const r = 0.5 + rnd() * 0.9;
      c.fillRect(rnd() * this.w, rnd() * this.h, r * 1.6, r * 1.6);
    }
    return k;
  }

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dtMs = this.last ? Math.min(100, now - this.last) : 16;
    this.last = now;
    const dt = dtMs / 1000;
    this.time += dt;
    this.onFrame(dtMs);
    this.watchSpeed(dtMs);

    const src = this.source();
    if (src.scene !== this.scene) {
      this.measuredAt = -1;
      this.particles = [];
      this.pops = [];
      this.motion.clear();
      this.scene = src.scene;
    }
    this.measure();
    const world = src.scene === 'title' ? this.demo.step(dt) : src.world();
    const t = this.target(src, world);
    if (!this.cam.zoom) this.cam = { ...t };
    const rate = src.calm ? 1 : 1 - Math.exp(-dt * (src.scene === 'arena' ? 5 : 3.2));
    this.cam.x += (t.x - this.cam.x) * rate;
    this.cam.y += (t.y - this.cam.y) * rate;
    this.cam.zoom += (t.zoom - this.cam.zoom) * rate;
    this.bake(Math.max(t.zoom, this.cam.zoom * 0.8));
    this.draw(src, world, dt);
  };

  /** Drop the resolution on a phone that cannot keep up. */
  private watchSpeed(dtMs: number): void {
    if (document.visibilityState !== 'visible') return;
    this.slow = dtMs > 26 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 90 && this.quality > 1) {
      this.quality = this.quality > 1.5 ? 1.5 : 1;
      this.slow = 0;
      this.resize();
    }
  }

  private blit(sp: Sprite, ax = 0, ay = 0): void {
    this.c.drawImage(sp.canvas, ax + sp.ox, ay + sp.oy, sp.canvas.width / sp.s, sp.canvas.height / sp.s);
  }

  private draw(src: StageSource, world: WorldView, dt: number): void {
    const { c, cam } = this;
    this.sky ??= this.paintSky();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.sky, 0, 0);
    const k = cam.zoom * this.dpr;
    this.shake = Math.max(0, this.shake - dt * 3);
    const amp = src.calm ? 0 : this.shake * this.shake * 0.35;
    const sx = Math.sin(this.time * 71) * amp;
    const sy = Math.cos(this.time * 83) * amp;
    c.setTransform(k, 0, 0, k, this.canvas.width / 2 - (cam.x + sx) * k, this.canvas.height / 2 - (cam.y + sy) * k);

    this.blit(this.city!);
    this.sign(src.calm);
    if (src.scene !== 'arena') this.train();

    const items: Drawable[] = [];
    this.addProps(items, src.scene === 'lobby');
    if (src.scene === 'lobby' && src.room) this.addLineup(items, src.room, dt);
    else if (src.scene !== 'lobby') this.addWorld(items, src, world, dt);
    items.sort((a, b) => a.key - b.key);
    for (const i of items) i.draw();

    // Lamp heads bloom over whatever stands behind them.
    c.globalCompositeOperation = 'lighter';
    for (const s of ARENA.solids) {
      if (s.prop !== 'lamp' || (src.scene === 'lobby' && blocksLineup(s))) continue;
      const r = 1.7;
      c.globalAlpha = 0.75;
      c.drawImage(this.glow!, isoX(s.x, s.y) - r, isoY(s.x, s.y, 2.86) - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.effects(dt);
    if (src.scene === 'arena' || src.scene === 'tv') this.labels(src, world);
  }

  private sign(calm: boolean): void {
    const { a, b, z, h } = SIGN;
    const pen = new Pen(this.c);
    const kx = 0.62;
    const width = (5 * 1.42 - 0.42) * kx;
    const mx = (b - a - width) / 2;
    const my = (h - NEON_HEIGHT * kx) / 2;
    // One tube is on its way out. It buzzes off for a moment every few seconds.
    const p = this.time % 7.3;
    const flicker = !calm && ((p > 5.1 && p < 5.2) || (p > 5.32 && p < 5.75) || (p > 5.82 && p < 5.88));
    pen.onLeft(a, b, z + h, (c) => {
      c.translate(mx, my);
      c.scale(kx, kx);
      neonWord(c, 'AFTER', PAL.rose, this.time, flicker ? 4 : -1);
    });
    pen.onRight(b, b, z + h, (c) => {
      c.translate(mx, my);
      c.scale(kx, kx);
      neonWord(c, 'HOURS', PAL.lamp, calm ? 0 : this.time);
    });
  }

  private train(): void {
    const cycle = 11;
    const p = (this.time % cycle) / 3.4;
    if (p > 1) return;
    new Pen(this.c).onLeft(BLOCK.x0, BLOCK.y1, 0, (c) => {
      c.save();
      c.beginPath();
      c.rect(1.6, 1.05, 19.8, 0.95);
      c.clip();
      const x = -13 + p * 36;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#c9d5ff';
        c.fillRect(x + i * 4.2, 1.18, 4, 0.76);
        c.fillStyle = PAL.rose;
        c.fillRect(x + i * 4.2, 1.72, 4, 0.12);
        c.fillStyle = PAL.windowOn;
        for (let j = 0; j < 4; j++) c.fillRect(x + i * 4.2 + 0.25 + j * 0.95, 1.28, 0.66, 0.34);
      }
      c.restore();
    });
  }

  /**
   * Long props are cut into vertical strips, each with its own depth, so an
   * owl can stand in front of one end of a truck and behind the other.
   */
  private addProps(items: Drawable[], lineup: boolean): void {
    const { c } = this;
    for (const { sprite: sp, solid } of this.props) {
      if (lineup && blocksLineup(solid)) continue;
      if (solid.kind === 'circle') {
        items.push({ key: solid.x + solid.y, draw: () => this.blit(sp) });
        continue;
      }
      const w = sp.canvas.width / sp.s;
      const n = Math.max(2, Math.round(w / 0.8));
      const cut = Math.ceil(sp.canvas.width / n);
      for (let i = 0; i < n; i++) {
        const px = i * cut;
        const pw = Math.min(cut, sp.canvas.width - px);
        if (pw <= 0) continue;
        const col = sp.ox + (px + pw / 2) / sp.s;
        items.push({
          key: stripDepth(solid, col),
          draw: () =>
            c.drawImage(sp.canvas, px, 0, pw, sp.canvas.height, sp.ox + px / sp.s, sp.oy, pw / sp.s, sp.canvas.height / sp.s),
        });
      }
    }
  }

  private addWorld(items: Drawable[], src: StageSource, world: WorldView, dt: number): void {
    const { c } = this;
    const lookOf = (slot: number): Look =>
      src.scene === 'title'
        ? this.demo.looks[slot % this.demo.looks.length]!
        : (src.room?.players.find((p) => p.slot === slot)?.look ?? { color: 'slate', hat: 'none' });
    const mine = src.room?.players.find((p) => p.id === src.you)?.slot ?? -1;

    const champs = src.room?.phase === 'results' ? (src.room.results?.winners ?? []) : [];
    const won = (slot: number) => champs.includes(src.room?.players.find((p) => p.slot === slot)?.id ?? '');

    if (world.taxi) this.addTaxi(items, world.taxi);

    for (const [id, lx, ly, v] of world.loot) {
      const x = lx / 100;
      const y = ly / 100;
      items.push({
        key: x + y,
        draw: () => {
          const big = v > 1;
          const hover = 0.42 + Math.sin(this.time * 3 + id) * 0.07;
          c.save();
          c.translate(isoX(x, y), isoY(x, y));
          c.fillStyle = 'rgba(17,25,54,.4)';
          c.beginPath();
          c.ellipse(0, 0, big ? 0.55 : 0.28, big ? 0.27 : 0.14, 0, 0, TAU);
          c.fill();
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = big ? 0.8 : 0.42;
          const r = big ? 1.5 : 0.85;
          c.drawImage(this.glow!, -r, -hover * Z - r, r * 2, r * 2);
          c.globalAlpha = 1;
          c.globalCompositeOperation = 'source-over';
          c.translate(0, -hover * Z);
          c.scale(1.12, 1.12);
          drawPizza(c, big, this.time + id);
          c.restore();
        },
      });
    }

    const top = Math.max(0, ...world.owls.map((o) => o.score));
    const leaders = world.owls.filter((o) => o.score === top);
    for (const o of world.owls) {
      const look = lookOf(o.slot);
      const m = this.track(o, dt);
      const party = won(o.slot);
      if (party && !src.calm && Math.random() < dt * 14) {
        const col = [PAL.rose, PAL.lamp, PAL.mint, PAL.sky2][Math.floor(Math.random() * 4)]!;
        this.burst(o.x + Math.random() * 3 - 1.5, o.y + Math.random() * 3 - 1.5, col, 3);
      }
      items.push({
        key: o.x + o.y,
        draw: () => {
          c.save();
          c.translate(isoX(o.x, o.y), isoY(o.x, o.y));
          c.fillStyle = 'rgba(17,25,54,.42)';
          c.beginPath();
          c.ellipse(0, 0, 0.5, 0.25, 0, 0, TAU);
          c.fill();
          if (o.slot === mine) {
            c.strokeStyle = '#fff';
            c.lineWidth = 0.09;
            c.beginPath();
            c.ellipse(0, 0, 0.68, 0.34, 0, 0, TAU);
            c.stroke();
          }
          if (o.away) c.globalAlpha = 0.5;
          else if (o.safe && !o.stun && Math.sin(this.time * 28) > 0.2) c.globalAlpha = 0.55;
          c.scale(OWL_SCALE, OWL_SCALE);
          drawOwl(c, {
            color: colorHex(look.color),
            hat: look.hat,
            turn: party ? 0 : turnFrom(o.a),
            run: o.stun ? 0 : m.run,
            happy: party,
            hop: party && !src.calm ? Math.abs(Math.sin(this.time * 6)) * 0.35 : 0,
            t: this.time + o.slot * 1.37,
            dash: o.dash,
            stun: o.stun,
            asleep: o.away,
          });
          if (leaders.length === 1 && top > 0 && leaders[0] === o && src.scene !== 'title') crown(c, this.time);
          c.restore();
        },
      });
    }
  }

  /** Run cycle speed comes from how far the owl really moved on screen. */
  private track(o: OwlView, dt: number): { run: number } {
    let m = this.motion.get(o.slot);
    if (!m) this.motion.set(o.slot, (m = { x: o.x, y: o.y, run: 0 }));
    const speed = Math.hypot(o.x - m.x, o.y - m.y) / Math.max(dt, 0.001);
    m.run += (Math.min(1, speed / 4.5) - m.run) * Math.min(1, dt * 14);
    m.x = o.x;
    m.y = o.y;
    if (o.dash && !this.source().calm && Math.random() < dt * 60) this.dust(o.x, o.y);
    return m;
  }

  private addTaxi(items: Drawable[], [phase, lane, dir, x100]: [number, number, number, number]): void {
    const { c } = this;
    const y = ARENA.lanes[lane]!;
    const pen = new Pen(c);
    if (phase === 1) {
      const pulse = 0.2 + 0.16 * Math.sin(this.time * 14);
      pen.ground(withAlpha('#ffb22e', pulse), 0, y - TAXI.halfWidth - 0.1, ARENA.w, TAXI.halfWidth * 2 + 0.2);
      for (let i = 0; i < 9; i++) {
        const x = (((i * 2 + this.time * 5 * dir) % ARENA.w) + ARENA.w) % ARENA.w;
        pen.poly(withAlpha('#fff3c9', 0.5), [x, y - 0.4], [x + 0.25 * dir, y - 0.4], [x + 0.65 * dir, y], [x + 0.25 * dir, y + 0.4], [x, y + 0.4], [x + 0.4 * dir, y]);
      }
      return;
    }
    const x = x100 / 100;
    const alpha = Math.max(0, Math.min(1, (x + 1.4) / 1.4, (BLOCK.roadEnd - 0.6 - x) / 1.2));
    if (alpha <= 0) return;
    items.push({
      key: x + y,
      draw: () => {
        c.save();
        c.globalAlpha = alpha * 0.5;
        const far = dir === 1 ? Math.min(BLOCK.roadEnd, x + 6) : Math.max(0, x - 6);
        pen.poly(withAlpha('#fff0b8', 0.5), [x + 1.2 * dir, y - 0.4], [far, y - 1.2], [far, y + 1.2], [x + 1.2 * dir, y + 0.4]);
        c.globalAlpha = alpha;
        this.blit(this.taxis[String(dir)]!, isoX(x, y), isoY(x, y));
        c.restore();
      },
    });
  }

  /** In the lobby everyone queues on the pavement outside the club. */
  private addLineup(items: Drawable[], room: RoomView, dt: number): void {
    const { c } = this;
    const n = room.players.length;
    const gap = Math.min(1.9, 8.2 / Math.max(n, 1));
    room.players.forEach((p, i) => {
      const d = (i - (n - 1) / 2) * gap;
      const x = (5.3 + d) / 2;
      const y = (5.3 - d) / 2;
      const ready = p.ready || p.id === room.hostId;
      if (p.ready && this.wasReady.get(p.id) === false) this.hops.set(p.id, 0.5);
      this.wasReady.set(p.id, p.ready);
      const hop = Math.max(0, (this.hops.get(p.id) ?? 0) - dt);
      this.hops.set(p.id, hop);
      items.push({
        key: x + y,
        draw: () => {
          c.save();
          c.translate(isoX(x, y), isoY(x, y));
          c.fillStyle = 'rgba(17,25,54,.42)';
          c.beginPath();
          c.ellipse(0, 0, 0.5, 0.25, 0, 0, TAU);
          c.fill();
          if (!p.online) c.globalAlpha = 0.5;
          const s = Math.min(1.35, gap * 1.02);
          c.scale(s, s);
          drawOwl(c, {
            color: colorHex(p.look.color),
            hat: p.look.hat,
            turn: Math.sin(this.time * 0.5 + i * 2) * 0.35,
            run: 0,
            t: this.time + i * 1.7,
            hop: Math.sin((hop / 0.5) * Math.PI) * 0.5,
            happy: hop > 0,
            asleep: !p.online,
            sleepy: !ready,
          });
          c.restore();
        },
      });
    });
  }

  private labels(src: StageSource, world: WorldView): void {
    const { c } = this;
    const k = this.cam.zoom * this.dpr;
    const size = Math.max(11, Math.min(20, this.cam.zoom * 0.42)) * this.dpr;
    c.font = `700 ${size}px "Fira Sans", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.lineJoin = 'round';
    const m = c.getTransform();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const o of world.owls) {
      const p = src.room?.players.find((q) => q.slot === o.slot);
      if (!p || p.id === src.you) continue;
      // At the results only the winner is worth naming.
      if (src.room?.phase === 'results' && !src.room.results?.winners.includes(p.id)) continue;
      const px = isoX(o.x, o.y) * k + m.e;
      const py = (isoY(o.x, o.y) + 0.3) * k + m.f;
      c.lineWidth = size * 0.28;
      c.strokeStyle = INK;
      c.globalAlpha = p.online ? 1 : 0.6;
      const text = p.online ? p.name : `${p.name} (away)`;
      c.strokeText(text, px, py);
      c.fillStyle = '#fff';
      c.fillText(text, px, py);
    }
    c.globalAlpha = 1;
  }

  /* ---------- effects ---------- */

  private dust(x: number, y: number): void {
    this.particles.push({
      x: isoX(x, y) + (Math.random() - 0.5) * 0.4,
      y: isoY(x, y),
      vx: (Math.random() - 0.5) * 0.8,
      vy: -0.6,
      g: 0,
      life: 0.35,
      max: 0.35,
      size: 0.16,
      color: '#c9d5ff',
      spin: 0,
    });
  }
  private burst(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n && this.particles.length < 160; i++) {
      const a = Math.random() * TAU;
      const v = 1.5 + Math.random() * 3;
      const life = 0.5 + Math.random() * 0.5;
      this.particles.push({
        x: isoX(x, y),
        y: isoY(x, y, 0.6),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 2.5,
        g: 7,
        life,
        max: life,
        size: 0.1 + Math.random() * 0.09,
        color,
        spin: Math.random() * 8 - 4,
      });
    }
  }
  private pop(x: number, y: number, text: string, color: string): void {
    this.pops.push({ x: isoX(x, y), y: isoY(x, y, 1.5), text, color, life: 0.9 });
  }

  /** React to what just happened in the round. Sounds are handled elsewhere. */
  onEvents(events: RoundEvent[], src: StageSource): void {
    const world = src.world();
    const at = (slot: number) => world.owls.find((o) => o.slot === slot);
    const colour = (slot: number) => colorHex(src.room?.players.find((p) => p.slot === slot)?.look.color ?? 'slate');
    const mine = src.room?.players.find((p) => p.id === src.you)?.slot;
    const n = src.calm ? 0 : 12;
    for (const e of events) {
      if (e.k === 'grab') {
        const o = at(e.p);
        if (o) {
          this.pop(o.x, o.y, `+${e.v}`, PAL.lamp);
          this.burst(o.x, o.y, PAL.lamp, src.calm ? 0 : e.v * 4);
        }
      } else if (e.k === 'bump' || e.k === 'taxi') {
        const o = at(e.p);
        if (!o) continue;
        this.burst(o.x, o.y, colour(e.p), n);
        if (e.lost) this.pop(o.x, o.y, `-${e.lost}`, PAL.rose);
        if (e.p === mine || (e.k === 'bump' && e.by === mine)) this.shake = e.k === 'taxi' ? 1 : 0.7;
      }
    }
  }

  private effects(dt: number): void {
    const { c } = this;
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.save();
      c.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      c.translate(p.x, p.y);
      c.rotate(p.spin * p.life);
      c.fillStyle = p.color;
      c.beginPath();
      c.ellipse(0, 0, p.size, p.g ? p.size * 0.45 : p.size, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    this.pops = this.pops.filter((p) => (p.life -= dt) > 0);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const p of this.pops) {
      c.save();
      c.globalAlpha = Math.min(1, p.life * 3);
      c.translate(p.x, p.y - (0.9 - p.life) * 0.9);
      c.scale(1 / 24, 1 / 24);
      c.font = '20px Anton, Impact, sans-serif';
      c.lineWidth = 6;
      c.strokeStyle = INK;
      c.strokeText(p.text, 0, 0);
      c.fillStyle = p.color;
      c.fillText(p.text, 0, 0);
      c.restore();
    }
  }
}

/** One lamp post would stand right in front of the queue outside the club. */
const blocksLineup = (s: { prop: string; x: number; y: number }) => s.prop === 'lamp' && s.x < 5 && s.y < 5;

/** Depth of the middle of a box along one vertical line on screen. */
function stripDepth(b: RectSolid, col: number): number {
  const x1 = b.x + b.w;
  const y1 = b.y + b.d;
  const cc = Math.max(b.x - y1, Math.min(x1 - b.y, col));
  const front = cc <= x1 - y1 ? cc + 2 * y1 : 2 * x1 - cc;
  const back = cc >= b.x - b.y ? cc + 2 * b.y : 2 * b.x - cc;
  return (front + back) / 2;
}

function crown(c: Ctx, t: number): void {
  c.save();
  c.translate(0, -1.86 + Math.sin(t * 4) * 0.04);
  c.beginPath();
  c.moveTo(-0.26, 0.14);
  c.lineTo(-0.32, -0.16);
  c.lineTo(-0.13, -0.02);
  c.lineTo(0, -0.24);
  c.lineTo(0.13, -0.02);
  c.lineTo(0.32, -0.16);
  c.lineTo(0.26, 0.14);
  c.closePath();
  c.fillStyle = PAL.lamp;
  c.strokeStyle = INK;
  c.lineWidth = 0.06;
  c.lineJoin = 'round';
  c.fill();
  c.stroke();
  c.restore();
}

/** The title screen runs a real round of Last Slice, played by bots. */
function makeDemo() {
  const slots = [0, 1, 2, 3, 4];
  const area = { x: 0.8, y: 0.8, w: 5.4, d: 5.2 };
  const round = new LastSlice({ seconds: 36_000, slots, seed: (Math.random() * 1e9) | 0, area });
  const near = (x: number, y: number) => x + y < 11;
  const bots = slots.map((s) => ({ s, bot: new Bot(s, Math.random, near) }));
  const first = Math.floor(Math.random() * OWL_COLORS.length);
  const looks: Look[] = slots.map((s) => ({
    color: OWL_COLORS[(first + s * 3) % OWL_COLORS.length]!.id,
    hat: HATS[(first + s * 2 + 1) % HATS.length]!.id,
  }));
  let acc = 0;
  let loot = round.snapshot(true).l!;
  return {
    looks,
    step(dt: number): WorldView {
      acc = Math.min(acc + dt, 0.2);
      while (acc >= TICK_DT) {
        acc -= TICK_DT;
        const snap = round.snapshot(false);
        if (snap.l) loot = snap.l;
        round.tick(new Map(bots.map((b) => [b.s, b.bot.think(snap, loot, TICK_DT)])));
      }
      const snap = round.snapshot(true);
      loot = snap.l!;
      return {
        loot,
        taxi: snap.c ? [snap.c[0], snap.c[1], snap.c[2], snap.c[3] + snap.c[2] * TAXI.speed * acc * 100] : null,
        owls: snap.p.map((r) => ({
          slot: r[0],
          x: (r[1] + r[3] * acc) / 100,
          y: (r[2] + r[4] * acc) / 100,
          vx: r[3] / 100,
          vy: r[4] / 100,
          a: r[5] / 100,
          dash: r[6] > 0,
          stun: r[8] > 0,
          safe: false,
          away: false,
          score: r[9],
          cool: 0,
        })),
      };
    },
  };
}
