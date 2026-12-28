import { movementAudio } from '../audio.ts';
import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import { DOOR } from '../../shared/sim/chaos/doorman.ts';
import { freeArea, strolled } from '../free.ts';
import { colorHex, type Look } from '../../shared/looks.ts';
import { ARENA, type RectSolid } from '../../shared/sim/arena.ts';
import { MAPS, type StreetMap } from '../../shared/sim/chaos/maps.ts';
import { PERCH } from '../../shared/sim/chaos/mascot.ts';
import { carPaint } from '../carPaint.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { TAKE } from '../../shared/sim/chaos/reach.ts';
import { blocks, footprint, type Placed, ROOTED, THING_KINDS, thingSpec } from '../../shared/sim/chaos/things.ts';
import { RARITY, weapon, weaponFromCode } from '../../shared/sim/chaos/weapons.ts';
import { type Jet, Signals } from '../signals.ts';
import { adorn, drawAura, drawPad, drawSnack, drawHole, drawLid, drawNote, drawParty, drawRope } from './oddments.ts';
import { FlatFame } from './fame.ts';
import { drawBalloons } from './gear.ts';
import { TAXI } from '../../shared/sim/lastSlice.ts';
import { ZONE_KINDS, type KillEvent, type RoundEvent } from '../../shared/sim/round.ts';
import { actLook } from '../acts.ts';
import { lifted, type OwlView, resting, type WorldView } from '../net/game.ts';
import { Director, FLAT } from '../render3d/view.ts';
import { landing } from '../landing.ts';
import { outside, topOf } from '../../shared/sim/ground.ts';
import { makeDemo } from '../net/demo.ts';
import type { ThingView } from '../net/things.ts';
import type { Quality, Scene, StageLike, StageSource } from '../stageTypes.ts';
import { Animator, type Surroundings } from './animator.ts';
import { bakeCity, bakeFixed, bakeProp, bakeTaxi, BLOCKS, BOUNDS, SIGN, type Sprite } from './city.ts';
import { FILMS, onLens, type Film } from './deaths.ts';
import { Effects } from './effects.ts';
import { drawBigDuck } from './flatStrip.ts';
import { type Ctx, INK, isoX, isoY, PAL, Pen, withAlpha, Z } from './iso.ts';
import { neonWord, NEON_HEIGHT } from './neon.ts';
import { drawOwl, drawLoot, screenAngle } from './owl.ts';
import { nearestOwl, nearestThreat, threatsIn } from './senses.ts';
import { drawRing } from './ring.ts';
import { chorus, gigLook, marks, nowMap } from '../gigs.ts';
import { drawOmens, drawOverhead } from './showtime.ts';
import { midnightAt } from '../gigs.ts';
import { drawArmor, drawBoulder, drawDark, drawDog, drawLever, drawMagnet, drawPress, drawWheel, drawPassage, drawRides, drawSpinner, drawTurning } from './fittings.ts';
import { drawBall, drawChandelier, drawClaw, drawFlytrap, drawGhost, drawMark, drawWind } from './machines.ts';
import { drawCar, drawFire, drawGeyser, drawHanging, drawLoose, drawVan, drawPuddle, drawWindow, arcs, shadowAt } from './things.ts';

const OWL_SCALE = 1.15;
const MAX_BAKE_PIXELS: Record<Quality, number> = { low: 6e6, medium: 14e6, high: 26e6 };
const MAX_SHOWS = 10;
const TAU = Math.PI * 2;

/** A death being acted out. It keeps going after the owl is back. */
interface Show {
  film: Film;
  id: string;
  t: number;
  x: number;
  y: number;
  z: number;
  look: Look;
  seed: number;
  dx: number;
  dy: number;
}
interface Drawable {
  key: number;
  draw: () => void;
}

/**
 * Draws the whole city on one canvas that sits behind every screen, so moving
 * from title to lobby to round is a camera move and not a page change.
 */
export class Stage implements StageLike {
  private readonly steps = movementAudio();
  readonly slope = 2;
  private readonly c: Ctx;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private sky: HTMLCanvasElement | null = null;
  private city: Sprite | null = null;
  private map: StreetMap = MAPS.corner;
  private props: Array<{ sprite: Sprite; solid: (typeof ARENA.solids)[number] }> = [];
  private fixed = new Map<string, Sprite | null>();
  private taxis: Record<string, Sprite> = {};
  private glow: HTMLCanvasElement | null = null;

  private cam = { x: 0, y: 0, zoom: 0 };
  private scene: Scene | null = null;
  private last = 0;
  private time = 0;
  private free = { x: 0, y: 0, w: 0, h: 0 };
  private measuredAt = -1;
  private raf = 0;
  private readonly fx = new Effects('medium');
  private readonly fame = new FlatFame();
  private animators = new Map<number, Animator>();
  private shows: Show[] = [];
  private lens: Show | null = null;
  private demo = makeDemo();
  private slow = 0;
  private maxDpr = 2;
  private quality: Quality = 'medium';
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
    this.dpr = Math.min(devicePixelRatio || 1, this.maxDpr);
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
    this.free = freeArea(this.w, this.h);
  }

  private readonly director = new Director(FLAT);
  private take = 0;
  private jump = false;
  private jets: Array<Jet & { t: number }> = [];
  private filming = false;
  private target(src: StageSource, world: WorldView, dt: number): { x: number; y: number; zoom: number } {
    const f = this.free;
    const aim = (x: number, y: number, zoom: number, ax = 0.5, ay = 0.5) => ({
      // Put world point (x, y) at fraction (ax, ay) of the free area.
      x: x - (f.x + f.w * ax - this.w / 2) / zoom,
      y: y - (f.y + f.h * ay - this.h / 2) / zoom,
      zoom,
    });
    if (src.scene === 'title') {
      const narrow = f.w < 560 && f.h > f.w;
      const zoom = narrow ? Math.min(f.w / 10.4, f.h / 13) : Math.min(f.w / 10.6, f.h / 16, 78);
      // Below the settings button on a phone. On a wide screen the roof runs off the top, to leave room for the street.
      const top = narrow ? -9.5 - 54 / zoom : -9.8;
      return aim(0, top + f.h / zoom / 2, zoom);
    }
    if (src.scene === 'lobby') {
      const mine = world.owls.find((o) => o.slot === src.room?.players.find((p) => p.id === src.you)?.slot);
      if (mine && src.dressing != null) return aim(isoX(mine.x, mine.y), isoY(mine.x, mine.y) - 0.8, Math.min(f.w / 4, f.h / 3.6, 190));
      const zoom = Math.min(f.w / 10.8, f.h / 7.1, 110);
      const k = mine ? strolled(mine) : 0;
      const [x, y] = mine ? [3.35 + (mine.x - 3.35) * k, 3.2 + (mine.y - 3.2) * k] : [3.35, 3.2];
      return aim(isoX(x, y), isoY(x, y) - 0.9, zoom);
    }
    if (src.film) {
      const at = (slot: number) => world.owls.find((o) => o.slot === slot) ?? null;
      const shot = this.director.update(dt, at(src.film.who[0]), at(src.film.who[1]), this.w / this.h);
      if (shot) return { x: isoX(shot.x, shot.y), y: isoY(shot.x, shot.y, shot.z), zoom: this.h / shot.tall };
    }
    const { w, d } = this.map;
    // The Corner is 31 across and 15.5 down. Anything bigger asks for proportionally more.
    const more = (w + d) / (ARENA.w + ARENA.d);
    const fit = Math.min(this.w / (32 * more), this.h / (18.6 * more));
    const mid = { x: isoX(w / 2, d / 2), y: isoY(w / 2, d / 2) - 0.7 };
    if (src.scene === 'tv' && src.room?.phase !== 'results') return { ...mid, zoom: Math.min(this.w / (33 * more), this.h / (21 * more)) };
    const winner = src.room?.phase === 'results' ? src.room.results?.rows.find((r) => src.room!.results!.winners.includes(r.id)) : null;
    const champ = winner && world.owls.find((o) => o.slot === winner.slot);
    if (champ) return aim(isoX(champ.x, champ.y), isoY(champ.x, champ.y) - 0.8, Math.min(74, f.w / 7, f.h / 4.2));
    const zoom = Math.max(fit, Math.min(this.w, this.h) < 560 ? 25 : 30);
    const you = world.owls.find((o) => o.slot === src.room?.players.find((p) => p.id === src.you)?.slot);
    // On the telephone to a helicopter, what matters is where the helicopter is. Through a scope, it is what is over there.
    const up = you?.calling ? world.things?.find((t) => t.kind === 'chopper' && t.mode === you.slot + 1) : null;
    const far = you?.aiming && you.weapon ? Math.min(7.5, (weapon(you.weapon).gun?.zoom ?? 0) * 3.2) : 0;
    const me = you && (up ? { ...you, x: up.x, y: up.y, z: up.z } : far ? { ...you, x: you.x + Math.cos(you.aim) * far, y: you.y + Math.sin(you.aim) * far } : you);
    if (zoom <= fit * 1.02 || !me) return { ...mid, zoom };
    const halfW = this.w / zoom / 2;
    const halfH = this.h / zoom / 2;
    const clampTo = (v: number, lo: number, hi: number, half: number) =>
      half * 2 >= hi - lo ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v));
    return {
      // Look past the left and right corners so the scoreboard and the dash
      // button never sit on top of your own owl.
      x: clampTo(isoX(me.x + me.vx * 0.12, me.y + me.vy * 0.12), mid.x - 16.2 * more - 160 / zoom, mid.x + 16.2 * more + 70 / zoom, halfW),
      y: clampTo(isoY(me.x, me.y) - 0.5, mid.y - 9.8 * more, mid.y + 9.6 * more, halfH),
      zoom,
    };
  }

  /* ---------- drawing ---------- */

  private bake(zoom: number): void {
    const size = BOUNDS[this.map.id];
    const area = (size.right - size.left) * (size.bottom - size.top);
    const want = Math.min(zoom * this.dpr, Math.sqrt(MAX_BAKE_PIXELS[this.quality] / area));
    if (this.city && want < this.city.s * 1.12 && want > this.city.s * 0.45) return;
    const s = Math.ceil(want);
    this.city = bakeCity(s, this.map);
    this.fixed.clear();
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
    this.onFrame(dtMs);
    this.watchSpeed(dtMs);

    const src = this.source();
    const real = dtMs / 1000;
    const dt = real * (src.pace ?? 1);
    this.time += dt;
    if ((src.take ?? 0) !== this.take) {
      this.take = src.take ?? 0;
      this.reset();
      this.director.cut();
      this.jump = true;
    } else if (!!src.film !== this.filming) this.director.cut();
    this.filming = !!src.film;
    if (src.scene !== this.scene) {
      this.measuredAt = -1;
      this.reset();
      this.scene = src.scene;
    }
    if (src.quality !== this.quality) {
      this.quality = src.quality;
      this.maxDpr = src.quality === 'low' ? 1 : 2;
      this.fx.setQuality(src.quality);
      this.city = null;
      this.resize();
    }
    this.measure();
    let world: WorldView;
    if (src.scene === 'title') {
      const d = this.demo.step(dt);
      world = d.world;
      this.play(d.events, world, (slot) => this.demo.looks[slot]!, -1, src.calm);
      if (d.fresh) this.reset();
    } else world = src.world();
    this.steps(src, world);
    const map = world.map ?? MAPS.corner;
    if (map !== this.map) {
      this.map = map;
      this.city = null;
    }
    const t = this.target(src, world, real);
    if (!this.cam.zoom || this.jump) this.cam = { ...t };
    this.jump = false;
    // The director has already smoothed it, once it is the director's.
    const rate = src.calm || (src.film && src.take) ? 1 : 1 - Math.exp(-real * (src.scene === 'arena' ? 5 : 3.2));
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
    if (this.slow > 90 && this.maxDpr > 1) {
      this.maxDpr = this.maxDpr > 1.5 ? 1.5 : 1;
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
    this.fx.update(dt);
    const amp = src.calm ? 0 : this.fx.shake * this.fx.shake * 0.55 * src.shake;
    const sx = Math.sin(this.time * 71) * amp;
    const sy = Math.cos(this.time * 83) * amp;
    c.setTransform(k, 0, 0, k, this.canvas.width / 2 - (cam.x + sx) * k, this.canvas.height / 2 - (cam.y + sy) * k);

    this.blit(this.city!);
    if (!this.map.away) this.sign(src.calm);
    if (this.map.duck && !world.things?.some((t) => t.kind === 'statue')) {
      this.wobble = Math.max(0, this.wobble - dt);
      drawBigDuck(c, PERCH.x, PERCH.y, PERCH.z + 0.1, src.calm ? 0 : Math.sin(this.time * 13) * 0.12 * Math.min(1, this.wobble));
    }
    if (src.scene !== 'arena') this.train();
    this.fx.drawGround(c);
    const top = (x: number, y: number) => world.floorAt?.(x, y, 99) ?? 0;
    if (world.things) {
      this.groundZones(world);
      const w = world.prize;
      if (w) this.raise((w[8] ?? 0) / 100, () => drawRing(this.c, w, colorHex(src.room?.players.find((p) => p.slot === w[4])?.look.color ?? 'bone'), this.time));
    }

    const items: Drawable[] = [];
    const { signals } = this;
    signals.update(dt);
    for (const p of world.pads ?? []) items.push({ key: this.depth(p.x, p.y, p.z, -0.5), draw: () => this.raise(p.z, () => drawPad(c, p, world.things?.find((t) => resting(p, t)))) });
    if (world.things) this.addThings(items, world);
    else this.addProps(items);
    this.addShows(items, src.calm, dt);
    this.addWorld(items, src, world, dt);
    const now = nowMap(this.map, world.things);
    for (const p of now.layout) if (p.turns && p.size) items.push({ key: this.depth(p.x, p.y, (p.z ?? 0) + p.size.h, -0.35), draw: () => drawTurning(c, p.x, p.y, (p.z ?? 0) + p.size!.h, p.size!.w / 2, p.turns!, world.tick ?? 0) });
    for (const s of this.map.gigs?.spinners ?? []) items.push({ key: this.depth(s.x, s.y, s.z, 0.8), draw: () => drawSpinner(c, s, world.tick ?? 0) });
    const wheel = this.map.gigs?.wheel;
    if (wheel) items.push({ key: this.depth(wheel.x - 1.2, wheel.y - wheel.r, 0, 0), draw: () => drawWheel(c, wheel, world.tick ?? 0) });
    const press = this.map.gigs?.press;
    if (press) items.push({ key: this.depth(press.x, press.y, 2, 0.6), draw: () => drawPress(c, press, world.tick ?? 0) });
    for (const m of marks(now, src.calm ? 0 : (world.tick ?? 0))) items.push({ key: this.depth(m.x, m.y, m.z, -0.4), draw: () => drawMark(c, m) });
    this.wading(items, world);
    const { show } = world;
    if (show) items.push({ key: show.id === 'geese' ? -20 : this.depth(show.x, show.y, top(show.x, show.y), -0.3), draw: () => drawOmens(c, this.map, show, top, this.time, src.calm) });
    items.sort((a, b) => a.key - b.key);
    for (const i of items) i.draw();
    for (const r of world.ropes ?? []) drawRope(c, r.a, r.b);
    for (const j of signals.jets.splice(0)) this.jets.push({ ...j, t: 0.2 });
    for (const j of this.jets) {
      c.strokeStyle = `rgba(191, 234, 255, ${Math.max(0, j.t / 0.2).toFixed(2)})`;
      c.lineWidth = 0.08 + 0.1 * j.n;
      c.beginPath();
      c.moveTo(isoX(j.x, j.y), isoY(j.x, j.y, j.z));
      c.lineTo(isoX(j.tx, j.ty), isoY(j.tx, j.ty, j.tz));
      c.stroke();
      j.t -= 1 / 60;
    }
    this.jets = this.jets.filter((j) => j.t > 0);
    for (const n of signals.notes) drawNote(c, n);

    // Lamp heads bloom over whatever stands behind them.
    c.globalCompositeOperation = 'lighter';
    if (midnightAt(this.map, world.tick ?? 0) < 0.5) for (const s of this.map.layout) {
      if (s.kind !== 'lamp' || this.dark.has(`${s.x},${s.y}`)) continue;
      const r = 1.7;
      c.globalAlpha = 0.75;
      c.drawImage(this.glow!, isoX(s.x, s.y) - r, isoY(s.x, s.y, 2.86) - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    drawWind(c, now, world.tick ?? 0, this.time, !src.calm);
    drawRides(c, this.map, world.owls, this.time);
    const gloom = midnightAt(this.map, world.tick ?? 0);
    if (gloom > 0) {
      const k = this.cam.zoom;
      drawDark(c, world.owls.find((o) => o.slot === src.room?.players.find((p) => p.id === src.you)?.slot) ?? null, this.cam.x - this.w / 2 / k, this.cam.y - this.h / 2 / k, this.w / k, this.h / k, gloom);
    }
    if (world.show) drawOverhead(c, this.map, world.show, top, this.time, src.calm);
    this.fx.drawAir(c);
    this.fame.draw(c, dt, world, world.owls.find((o) => o.slot === src.room?.players.find((p) => p.id === src.you)?.slot)?.slot ?? -1);
    if (src.scene !== 'title') this.labels(src, world);
    this.drawLens(dt);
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
    new Pen(this.c).onLeft(BLOCKS[this.map.id].x0, BLOCKS[this.map.id].y1, 0, (c) => {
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
  private addProps(items: Drawable[]): void {
    for (const { sprite: sp, solid } of this.props) {
      if (solid.kind === 'circle') {
        items.push({ key: solid.x + solid.y, draw: () => this.blit(sp) });
        continue;
      }
      this.strips(items, sp, solid);
    }
  }
  /** When to draw one strip of a floor or a block. */
  private slabDepth(s: RectSolid, col: number, deep = 0): number {
    const z = s.z ?? 0;
    if (z < 0.2) return stripDepth(s, col);
    let key = z > 1 ? frontDepth(s, col) : stripDepth(s, col);
    // On top of another one.
    if (deep < 6) for (const o of this.stands) if (o !== s && topOf(o, s.x, s.y) <= z + 0.05 && o.x < s.x + s.w && s.x < o.x + o.w && o.y < s.y + s.d && s.y < o.y + o.d) key = Math.max(key, this.onTop(o, col, stripDepth(s, col), deep + 1));
    return key;
  }
  /** Things on top of `s` go after all of it, in their own order, and before whatever is in front of it. */
  private onTop(s: RectSolid, col: number, key: number, deep = 0): number {
    // Strips are most of a tile wide, so neighbours differ. The higher it is, the less there is in front to get wrong.
    return Math.max(frontDepth(s, col), this.slabDepth(s, col, deep)) + 0.3 + Math.min(0.6, topOf(s, s.x, s.y) * 0.25) + (key / (this.map.w + this.map.d)) * 0.4;
  }
  /** Is there a floor between this and the camera? */
  private under(x: number, y: number, z: number): boolean {
    for (let t = 0.2; t < 7; t += 0.3) for (const s of this.slabs) if (outside(s, x + t, y + t) === 0 && (s.z ?? 0) < z + t / Z && topOf(s, x + t, y + t) > z + t / Z) return true;
    return false;
  }
  /** Run `fn` as if the floor at this height were the road. */
  private raise(floor: number, fn: () => void): void {
    if (floor <= 0.01) return fn();
    this.c.save();
    this.c.translate(0, -floor * Z);
    fn();
    this.c.restore();
  }
  /** Whatever of somebody is under water, as seen through the water. */
  private wading(items: Drawable[], world: WorldView): void {
    const { c } = this;
    for (const w of this.map.gigs?.water ?? []) for (const o of world.owls) {
      if (o.dead > 0 || o.z > w.top - 0.1 || o.x < w.x0 || o.x > w.x1 || o.y < w.y0 || o.y > w.y1) continue;
      items.push({
        key: this.depth(o.x, o.y, o.z, 0.05),
        draw: () => {
          const [x, top, low] = [isoX(o.x, o.y), isoY(o.x, o.y, w.top), isoY(o.x, o.y, o.z) + 0.3];
          c.fillStyle = 'rgba(58,150,214,.62)';
          c.beginPath();
          c.ellipse(x, top, 0.62, 0.3, 0, Math.PI, 0);
          c.lineTo(x + 0.62, low);
          c.lineTo(x - 0.62, low);
          c.fill();
          c.strokeStyle = 'rgba(224,244,255,.8)';
          c.lineWidth = 0.05;
          c.beginPath();
          c.ellipse(x, top, 0.7, 0.33, 0, 0, Math.PI * 2);
          c.stroke();
        },
      });
    }
  }
  /** Where you are, in a building with floors above floors. Null anywhere else. */
  private within: { x: number; y: number; z: number } | null = null;
  /** How much of a floor or a wall to draw: nothing of what is above you, and hardly any of a wall between you and whoever is watching. */
  private veil(s: RectSolid | undefined): number {
    const at = this.within;
    if (!at || !s) return 1;
    if ((s.z ?? 0) > at.z + 1) return 0;
    const [x, y] = [Math.max(s.x, Math.min(s.x + s.w, at.x)), Math.max(s.y, Math.min(s.y + s.d, at.y))];
    return topOf(s, x, y) > at.z + 1.4 && x + y > at.x + at.y + 0.3 ? 0.2 : 1;
  }
  /** The floors on this street, where they are drawn this frame. */
  private slabs: RectSolid[] = [];
  /** Those, and everything else with a top you can stand on. */
  private stands: RectSolid[] = [];
  /** When to draw something, so that what it stands on comes first and what it is under comes after. */
  private depth(x: number, y: number, floor: number, more = 0): number {
    let key = x + y;
    if (floor > 0.2) for (const s of this.stands) if (topOf(s, x, y) <= floor + 0.1 && outside(s, x, y) < 0.7) key = Math.max(key, this.onTop(s, isoX(x, y), x + y));
    return key + more;
  }
  private strips(items: Drawable[], sp: Sprite, solid: RectSolid, dx = 0, dy = 0, faint = 1): void {
    const { c } = this;
    const w = sp.canvas.width / sp.s;
    const n = Math.max(2, Math.round(w / 0.8));
    const cut = Math.ceil(sp.canvas.width / n);
    for (let i = 0; i < n; i++) {
      const px = i * cut;
      // A pixel over, or the join shows.
      const pw = Math.min(cut + 2, sp.canvas.width - px);
      if (pw <= 0) continue;
      const col = sp.ox + (px + pw / 2) / sp.s;
      items.push({
        key: this.slabs.includes(solid) ? this.slabDepth(solid, col + dx) : stripDepth(solid, col),
        draw: () => {
          c.globalAlpha = faint;
          c.drawImage(sp.canvas, px, 0, pw, sp.canvas.height, dx + sp.ox + px / sp.s, dy + sp.oy, pw / sp.s, sp.canvas.height / sp.s);
          c.globalAlpha = 1;
        },
      });
    }
  }

  private addWorld(items: Drawable[], src: StageSource, world: WorldView, dt: number): void {
    const { c } = this;
    const lookOf = (slot: number): Look =>
      src.scene === 'title'
        ? this.demo.looks[slot % this.demo.looks.length]!
        : (src.room?.players.find((p) => p.slot === slot)?.look ?? { color: 'slate', hat: 'none', bird: 'mochi' });
    const mine = src.room?.players.find((p) => p.id === src.you)?.slot ?? -1;
    const you = this.map.storeys ? world.owls.find((o) => o.slot === mine) : undefined;
    if (!this.map.storeys) this.within = null;
    else if (you && you.dead <= 0) this.within = { x: you.x, y: you.y, z: you.z };

    const champs = src.room?.phase === 'results' ? (src.room.results?.winners ?? []) : [];
    const won = (slot: number) => champs.includes(src.room?.players.find((p) => p.slot === slot)?.id ?? '');

    if (world.taxi) this.addTaxi(items, world.taxi);
    if (world.things) this.addZones(items, world);

    for (const s of world.food ?? []) items.push({ key: this.depth(s.x, s.y, s.z, s.wait > 0 ? -0.4 : 0), draw: () => this.raise(s.z, () => drawSnack(c, s, this.time)) });
    for (const [id, lx, ly, v, lz = 0] of world.loot) {
      const x = lx / 100;
      const y = ly / 100;
      items.push({
        key: this.depth(x, y, lz / 100),
        draw: () => {
          const big = v > 1;
          const hover = 0.42 + Math.sin(this.time * 3 + id) * 0.07;
          c.save();
          c.translate(isoX(x, y), isoY(x, y, lz / 100));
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
          drawLoot(c, big, this.time + id);
          c.restore();
        },
      });
    }

    for (const o of world.owls) {
      if (o.dead > 0 || (o.slot !== mine && !o.flopping)) continue;
      const to = landing(o, world);
      if (to) items.push({ key: this.depth(to.x, to.y, to.z, -0.05), draw: () => this.landingRing(to.x, to.y, to.z, o.flopping ? 1.4 : 0.5, o.slot === mine) });
    }
    const top = Math.max(0, ...world.owls.map((o) => o.score));
    const leaders = world.owls.filter((o) => o.score === top);
    const threats = threatsIn(world);
    let faint = 1;
    for (const o of world.owls) {
      if (o.dead > 0) continue;
      const look = lookOf(o.slot);
      const party = won(o.slot) || !!o.dancing;
      if (party && !src.calm && Math.random() < dt * 14) this.fx.confetti(o.x, o.y);
      const me = o.slot === mine;
      const around: Surroundings = {
        threat: nearestThreat(o, threats, world),
        other: nearestOwl(o, world.owls),
        leading: leaders.length === 1 && top > 0 && leaders[0] === o,
        won: party,
        calm: src.calm,
      };
      const pose = this.animator(o.slot).update(dt, o, around);
      if (o.dash && !src.calm && Math.random() < dt * 60) this.fx.dust(o.x, o.y);
      const floor = o.ground ?? 0;
      const up = lifted(o);
      if (up > 0.4 && !o.hopping && !src.calm && Math.random() < dt * 26) this.fx.smoke(o.x, o.y, o.z + 0.3, '#c9d5ff');
      if (o.hp !== null && o.hp < HEALTH * 0.3 && Math.random() < dt * 2.5) this.fx.feathers(o.x, o.y, o.z, colorHex(look.color), 1, Math.random() * 6, 1);
      const draw = (): void => {
          c.save();
          c.translate(isoX(o.x, o.y), isoY(o.x, o.y, floor));
          const k = 1 / (1 + up * 0.2);
          c.fillStyle = `rgba(17,25,54,${o.unseen && !me ? 0 : 0.42 * k})`;
          c.beginPath();
          c.ellipse(0, 0, 0.5 * k, 0.25 * k, 0, 0, TAU);
          c.fill();
          if (me && (src.scene === 'arena' || src.scene === 'lobby') && src.room?.phase !== 'results') this.ownMarker(o);
          c.translate(0, -up * Z);
          c.globalAlpha = faint * (o.away ? 0.5 : o.safe && !o.stun && Math.sin(this.time * 28) > 0.2 ? 0.55 : 1);
          if (o.floating) {
            c.save();
            c.translate(0, -1.25);
            drawBalloons(c, this.time, 0.85);
            c.restore();
          }
          c.scale(OWL_SCALE * (o.big ? 1.45 : 1), OWL_SCALE * (o.big ? 1.45 : 1));
          drawOwl(c, { ...pose, color: colorHex(look.color), hat: look.hat, ...(o.unseen ? { veil: me ? 0.34 : 0 } : {}) });
          if (around.leading && src.scene !== 'title' && !pose.spin) crown(c, this.time);
          c.restore();
        };
      items.push({ key: this.depth(o.x, o.y, Math.max(floor, o.z), up * 0.3), draw });
      // Under a roof you are still somewhere.
      if (this.slabs.length && this.under(o.x, o.y, o.z + 0.5)) {
        items.push({
          key: 1e6,
          draw: () => {
            faint = me ? 0.55 : 0.34;
            draw();
            faint = 1;
          },
        });
      }
    }
  }

  /** Where somebody is about to come down. */
  private landingRing(x: number, y: number, z: number, r: number, mine: boolean): void {
    const { c } = this;
    c.strokeStyle = mine ? '#ffffff' : '#ff5a3d';
    c.lineWidth = 0.09;
    c.setLineDash([0.22, 0.14]);
    c.beginPath();
    c.ellipse(isoX(x, y), isoY(x, y, z), r * 1.41, r * 0.7, 0, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  }

  private animator(slot: number): Animator {
    let a = this.animators.get(slot);
    if (!a) this.animators.set(slot, (a = new Animator(slot)));
    return a;
  }

  private readonly signals = new Signals();
  /** Forget the last round: marks, bodies, bruises. */
  private reset(): void {
    this.signals.clear();
    this.fx.clear();
    this.fame.clear();
    this.animators.clear();
    this.shows = [];
    this.lens = null;
  }

  /** Your ring, and a chevron where the mouse points. */
  private ownMarker(o: OwlView): void {
    const { c } = this;
    c.strokeStyle = '#fff';
    c.lineWidth = 0.09;
    c.beginPath();
    c.ellipse(0, 0, 0.68, 0.34, 0, 0, TAU);
    c.stroke();
    if (!o.combat) return;
    const pen = new Pen(c);
    c.save();
    c.translate(-isoX(o.x, o.y), -isoY(o.x, o.y));
    pen.onGround(o.x, o.y, 0, (k) => {
      k.rotate(o.aim);
      k.fillStyle = 'rgba(255,255,255,.85)';
      k.beginPath();
      k.moveTo(1.1, 0);
      k.lineTo(0.78, -0.2);
      k.lineTo(0.86, 0);
      k.lineTo(0.78, 0.2);
      k.closePath();
      k.fill();
      if (o.weapon) {
        // Where a throw would go: long enough to line up a ricochet.
        k.fillStyle = 'rgba(255,255,255,.3)';
        for (let i = 0; i < 6; i++) {
          k.beginPath();
          k.arc(1.6 + i * 0.55, 0, 0.065 - i * 0.006, 0, TAU);
          k.fill();
        }
      }
    });
    c.restore();
  }

  /* ---------- Mayhem ---------- */

  /** Lamp posts that are out, by position, so their glow goes with them. */
  private dark = new Set<string>();
  /** Plants with their mouths full, and until when at the latest. */
  private readonly chewing = new Map<number, number>();
  private haunted = { id: -1, until: 0 };
  /** Suits and levers that have just done something: when, and which half of it. */
  private readonly stirred = new Map<number, { at: number; s: number }>();

  private addThings(items: Drawable[], world: WorldView): void {
    const { c } = this;
    this.dark.clear();
    const land = new Map<number, RectSolid>();
    this.stands = [];
    for (const t of world.things!) {
      const p = this.map.layout[t.id];
      if (!p?.fixed || (p.size ? t.broken && !p.opens : !blocks(p, t.broken))) continue;
      let s = footprint({ ...p, x: t.x, y: t.y, z: t.z });
      // Round ones are sorted as if they were not.
      if (s.kind !== 'rect' && p.round) s = { kind: 'rect', prop: 'planter', x: s.x - s.r, y: s.y - s.r, w: s.r * 2, d: s.r * 2, h: p.size!.h, z: t.z };
      if (s.kind !== 'rect' || s.pit) continue;
      this.stands.push(s);
      if (p.size) land.set(t.id, s);
    }
    this.slabs = [...land.values()];
    const seen = new Set<number>();
    for (const t of world.things!) {
      seen.add(t.id);
      const placed = this.map.layout[t.id] ?? null;
      const spec = thingSpec(t.kind);
      const solid = land.get(t.id);
      if (placed?.pit) {
        const sp = this.fixture(t, placed);
        if (sp) items.push({ key: -99, draw: () => this.blit(sp) });
        continue;
      }
      if (placed?.size) {
        const sp = solid && this.fixture(t, placed);
        const faint = this.veil(solid);
        if (sp && faint) this.strips(items, sp, solid, isoX(t.x, t.y) - isoX(placed.x, placed.y), isoY(t.x, t.y, t.z) - isoY(placed.x, placed.y, placed.z ?? 0), faint);
        continue;
      }
      if (t.kind === 'post') {
        if (!t.broken) items.push({ key: t.x + t.y, draw: () => new Pen(c).box('#ff9a3d', t.x - 0.08, t.y - 0.08, 0, 0.16, 0.16, spec.height) });
        continue;
      }
      if (t.kind === 'arrow' || t.kind === 'bees' || t.kind === 'chopper') {
        items.push({ key: t.kind === 'chopper' ? 9e5 : this.depth(t.x, t.y, t.z, 0.5), draw: () => void this.fame.thing(c, t) });
        continue;
      }
      const floor = t.ground ?? (t.fixed ? t.z : 0);
      if (t.id === this.haunted.id && this.haunted.until > this.time) items.push({ key: this.depth(t.x, t.y, floor, -0.3), draw: () => drawGhost(c, t.x - 0.5, t.y - 0.5, t.z, Math.min(1, (this.haunted.until - this.time) * 4), this.time) });
      if (t.fuse > 0 && t.kind !== 'duck' && Math.random() < 0.3) this.fx.smoke(t.x, t.y, 0.9, '#3a4266');
      if (t.floating || t.alive || t.burning || t.live || t.alarm) items.push({ key: this.depth(t.x, t.y, floor, 0.9), draw: () => adorn(c, t, spec.height, this.time) });
      if (spec.weapon && t.z - floor < 0.3 && !t.thrown && t.fuse <= 0) {
        const { rarity } = weapon(spec.weapon);
        if (rarity !== 'common') items.push({ key: this.depth(t.x, t.y, floor, -0.1), draw: () => this.raise(floor, () => drawAura(c, t.x, t.y, RARITY[rarity].color, { common: 0, uncommon: 1, rare: 1.7, epic: 2.8, legendary: 4.4 }[rarity], this.time)) });
      }
      if (placed && t.kind === 'lamp' && Math.hypot(t.x - placed.x, t.y - placed.y) + t.z > 0.05) this.dark.add(`${placed.x},${placed.y}`);
      // Out for a walk, or a flight, or home from one.
      if (placed && ROOTED.has(t.kind) && (!t.fixed || Math.hypot(t.x - placed.x, t.y - placed.y) > 0.03)) {
        const sp = this.fixture(t, placed);
        const [dx, dy] = [isoX(t.x, t.y) - isoX(placed.x, placed.y), isoY(t.x, t.y, t.z) - isoY(placed.x, placed.y, placed.z ?? 0)];
        items.push({
          key: this.depth(t.x, t.y, floor, (t.z - floor) * 0.3),
          draw: () => {
            this.raise(floor, () => shadowAt(c, t.x, t.y, t.z - floor, spec.radius));
            if (sp) this.blit(sp, dx, dy);
            else drawCar(c, { ...t, a: 0.06 }, carPaint(t.id), false, this.time);
          },
        });
        continue;
      }
      if (!placed || !t.fixed) {
        if (t.kind === 'statue') {
          items.push({ key: t.x + t.y + (t.y < 0 ? -9 : 0), draw: () => drawBigDuck(c, t.x, t.y, t.z, t.a * 1.6) });
          continue;
        }
        if (t.kind === 'claw') {
          items.push({ key: t.x + t.y + 1.5 + t.z, draw: () => drawClaw(c, t.x, t.y, t.z, t.a, world.floorAt?.(t.x, t.y, t.z) ?? 0, this.time) });
          continue;
        }
        if (t.kind === 'magnet') {
          items.push({ key: t.x + t.y + 1.5 + t.z, draw: () => drawMagnet(c, t.x, t.y, t.z, !!t.mode, this.time) });
          continue;
        }
        if (t.kind === 'dog') {
          items.push({ key: this.depth(t.x, t.y, t.z, 0.2), draw: () => (this.raise(t.z, () => shadowAt(c, t.x, t.y, 0, 0.6)), drawDog(c, t, this.map.gigs?.dog, this.time)) });
          continue;
        }
        if (t.kind === 'boulder') {
          if (!t.broken) items.push({ key: this.depth(t.x, t.y, t.z, 0.9), draw: () => (this.raise(t.z, () => shadowAt(c, t.x, t.y, 0, 1)), drawBoulder(c, t.x, t.y, t.z, t.a, spec.height / 2)) });
          continue;
        }
        if (t.kind === 'chandelier') {
          const r = this.map.gigs?.chandelier?.r ?? 1.7;
          items.push({ key: t.x + t.y + 1.5 + t.z, draw: () => drawChandelier(c, t.x, t.y, t.z, t.a > 0.5, 0, r, this.time) });
          continue;
        }
        if (t.kind === 'ball') {
          items.push({ key: t.x + t.y + 0.5, draw: () => drawBall(c, t.x, t.y, t.z, this.map.gigs?.ball) });
          continue;
        }
        if (t.kind === 'van') {
          const alpha = Math.max(0, Math.min(1, (t.x + 2.2) / 1.6, (BLOCKS[this.map.id].roadEnd - 0.6 - t.x) / 1.4));
          const full = world.van?.[0] === VAN_PHASE.stopped ? world.van[3] : null;
          if (alpha > 0) items.push({ key: t.x + t.y, draw: () => { c.save(); c.globalAlpha = alpha; drawVan(c, t, this.time, full); c.restore(); } });
          if (full !== null && Math.random() < 0.12) this.fx.smoke(t.x + Math.cos(t.a) * 1.2, t.y, 1.1, '#8f8ab0');
          continue;
        }
        if (t.kind === 'taxi' && Math.abs(t.x) > 0 && (t.x < 0.1 || t.x > this.map.w)) {
          // Fade in from the tunnel and out over the edge.
          const alpha = Math.max(0, Math.min(1, (t.x + 1.4) / 1.4, (BLOCKS[this.map.id].roadEnd - 0.4 - t.x) / 1.2));
          if (alpha <= 0) continue;
          items.push({ key: t.x + t.y, draw: () => { c.save(); c.globalAlpha = alpha; drawLoose(c, t.kind, t, this.time); c.restore(); } });
          continue;
        }
        items.push({ key: this.depth(t.x, t.y, floor, (t.z - floor) * 0.3 + (t.kind === 'peel' ? -0.6 : 0)), draw: () => {
          // Left behind by somebody, and nearly out of time.
          const k = t.left === undefined ? 1 : Math.min(1, t.left / TAKE.fades);
          c.save();
          if (k < 1) c.globalAlpha = (0.2 + 0.8 * k) * (Math.sin(this.time * 24) > -0.3 ? 1 : 0.35);
          this.raise(floor, () => drawLoose(c, t.kind, { ...t, z: t.z - floor }, this.time));
          c.restore();
        } });
        continue;
      }
      if (t.kind === 'bouncer') {
        items.push({ key: t.x + t.y, draw: () => this.bouncer(t.x, t.y, world) });
        continue;
      }
      if (t.kind === 'window') {
        items.push({ key: -1, draw: () => drawWindow(c, placed, t.broken, this.time) });
        continue;
      }
      if (t.kind === 'sign') {
        items.push({ key: t.x + t.y + 0.5, draw: () => drawHanging(c, placed, this.time, t.dented) });
        continue;
      }
      if (t.kind === 'car') {
        const up = placed.z ?? 0;
        items.push({ key: this.depth(t.x, t.y, up), draw: () => this.raise(up, () => drawCar(c, { ...t, z: 0, a: 0.06 }, carPaint(t.id), false, this.time)) });
        continue;
      }
      if (t.kind === 'armor' || t.kind === 'lever') {
        const up = placed.z ?? 0;
        const since = this.time - (this.stirred.get(t.id)?.at ?? -9);
        const swung = (this.stirred.get(t.id)?.s ?? 0) === 1;
        items.push({ key: this.depth(t.x, t.y, up, 0.1), draw: () => (t.kind === 'lever' ? drawLever(c, t.x, t.y, up, since < 0.5) : drawArmor(c, t.x, t.y, up, placed.turn ?? 0, swung ? (since < 0.5 ? 2 : 0) : since < 0.6 ? Math.min(1, since / 0.3) : 0)) });
        continue;
      }
      if (t.kind === 'flytrap') {
        const [up, shut] = [placed.z ?? 0, (this.chewing.get(t.id) ?? 0) > this.time];
        items.push({ key: this.depth(t.x, t.y, up, 0.2), draw: () => this.raise(up, () => drawFlytrap(c, t.x, t.y, shut, this.time)) });
        continue;
      }
      if (t.kind === 'lamp' && t.broken) this.dark.add(`${placed.x},${placed.y}`);
      const sp = this.fixture(t, placed);
      if (!sp) continue;
      const base = placed.z ?? 0;
      if (base > 0.2) {
        items.push({ key: this.depth(t.x, t.y, base), draw: () => this.blit(sp, 0, -base * Z) });
        continue;
      }
      const block = footprint(placed);
      if (t.broken && !spec.stands) items.push({ key: t.x + t.y - 1.4, draw: () => this.blit(sp) });
      else if (block.kind === 'rect') this.strips(items, sp, block);
      else items.push({ key: t.x + t.y, draw: () => this.blit(sp) });
    }
  }
  /** The bouncer, flat. Bigger than you, and looking at you. */
  private bouncer(x: number, y: number, world: WorldView): void {
    const { c } = this;
    const near = world.owls.filter((o) => o.dead <= 0).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    const since = this.time - this.thrown;
    c.save();
    c.translate(isoX(x, y), isoY(x, y));
    c.fillStyle = 'rgba(17,25,54,.42)';
    c.beginPath();
    c.ellipse(0, 0, 0.9, 0.45, 0, 0, TAU);
    c.fill();
    const lunge = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) : 0;
    c.translate(0, lunge * 0.3);
    c.scale(2.1 + lunge * 0.3, 1.95 + lunge * 0.3);
    drawOwl(c, { color: '#2b3566', hat: 'shades', turn: near ? Math.max(-1, Math.min(1, (near.x - near.y - (x - y)) / 3)) : 0, run: 0, t: this.time * 0.6, hop: 0, happy: false });
    c.restore();
  }
  private thrown = -9;
  /** Seconds of swaying left in the duck. */
  private wobble = 0;
  private fixture(t: ThingView, placed: Placed): Sprite | null {
    const key = `${t.id}${t.broken ? 'x' : ''}`;
    let sp = this.fixed.get(key);
    if (sp === undefined) this.fixed.set(key, (sp = bakeFixed(placed, t.broken, this.city!.s, this.map.layout)));
    return sp;
  }

  private groundZones(world: WorldView): void {
    for (const [x, y, z = 0] of this.map.holes) this.raise(z, () => drawLid(this.c, x, y));
    for (const [, kind, x, y, r, live, z = 0] of world.zones) {
      if (z > 20) continue;
      const k = ZONE_KINDS[kind];
      if (k === 'puddle') drawPuddle(this.c, x / 100, y / 100, r / 100, live === 1, this.time);
      else if (k === 'hole') drawHole(this.c, x / 100, y / 100, r / 100);
      else if (k === 'party') drawParty(this.c, x / 100, y / 100, r / 100, this.time, false);
    }
  }
  private addZones(items: Drawable[], world: WorldView): void {
    const { c } = this;
    for (const p of this.map.gigs?.passages ?? []) items.push({ key: this.depth(p.at[0], p.at[1], p.at[2], -0.3), draw: () => drawPassage(c, p.at[0], p.at[1], p.at[2], p.look, this.time) });
    for (const [, kind, xx, yy, rr, live, zz = 0] of world.zones) {
      const [x, y, r, z] = [xx / 100, yy / 100, rr / 100, zz / 100];
      const k = ZONE_KINDS[kind];
      if (z > 0.2 && (k === 'puddle' || k === 'party')) items.push({ key: this.depth(x, y, z, -0.4), draw: () => this.raise(z, () => (k === 'party' ? drawParty(c, x, y, r, this.time, false) : drawPuddle(c, x, y, r, live === 1, this.time))) });
      if (k === 'gas') {
        for (let i = 0; i < 2; i++) this.fx.smoke(x + Math.sin(this.time * 7 + i * 3) * r * Math.random(), y + Math.cos(this.time * 5 + i * 2) * r * Math.random(), z + 0.3, i ? '#9fd05a' : '#c8e87a');
        continue;
      }
      if (k === 'geyser') {
        items.push({ key: x + y + 0.2, draw: () => this.raise(z, () => drawGeyser(c, x, y, this.time)) });
        if (Math.random() < 0.35) this.fx.splash(x, y, 1);
      } else if (k === 'fire') {
        items.push({ key: this.depth(x, y, z, 0.1), draw: () => this.raise(z, () => drawFire(c, x, y, r, this.time)) });
        if (Math.random() < 0.12) this.fx.smoke(x, y, 1.2, '#4a5276');
      } else if (k === 'sparks') {
        items.push({ key: this.depth(x, y, z, 1.2), draw: () => this.raise(z, () => arcs(c, x + 0.6, y, r * 0.8, this.time, 3)) });
        if (Math.random() < 0.2) this.fx.spark(x + 0.9, y, 1.1, '#8fd3ff');
      }
    }
  }

  private addShows(items: Drawable[], calm: boolean, dt: number): void {
    const { c } = this;
    this.shows = this.shows.filter((s) => (s.t += dt) < s.film.length);
    const k = this.cam.zoom;
    for (const s of this.shows) {
      const px = isoX(s.x, s.y);
      const py = isoY(s.x, s.y);
      items.push({
        key: s.x + s.y + 0.05,
        draw: () => {
          c.save();
          c.translate(px, py);
          s.film.draw({
            c, t: s.t, color: colorHex(s.look.color), hat: s.look.hat, dx: s.dx, dy: s.dy, z: s.z, seed: s.seed, calm,
            sky: Math.max(3, py - (this.cam.y - this.h / 2 / k)), floor: Math.max(2, this.cam.y + this.h / 2 / k - py),
          });
          c.restore();
        },
      });
    }
  }
  private drawLens(dt: number): void {
    const l = this.lens;
    if (!l) return;
    l.t += dt;
    if (l.t > FILMS.lens!.length) {
      this.lens = null;
      return;
    }
    const { c } = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.save();
    // Off to one side, so the joke does not cost anybody anything.
    c.translate(this.w * (l.seed % 2 ? 0.27 : 0.73), this.h * 0.42);
    onLens(c, l.t, colorHex(l.look.color), l.look.hat, Math.min(this.w, this.h) * 0.16);
    c.restore();
  }

  private addTaxi(items: Drawable[], [phase, lane, dir, x100]: [number, number, number, number]): void {
    const { c } = this;
    const y = ARENA.lanes[lane]!;
    const pen = new Pen(c);
    if (phase === 1) {
      const pulse = 0.2 + 0.16 * Math.sin(this.time * 14);
      pen.ground(withAlpha('#ffb22e', pulse), 0, y - TAXI.halfWidth - 0.1, this.map.w, TAXI.halfWidth * 2 + 0.2);
      for (let i = 0; i < this.map.w / 2; i++) {
        const x = (((i * 2 + this.time * 5 * dir) % this.map.w) + this.map.w) % this.map.w;
        pen.poly(withAlpha('#fff3c9', 0.5), [x, y - 0.4], [x + 0.25 * dir, y - 0.4], [x + 0.65 * dir, y], [x + 0.25 * dir, y + 0.4], [x, y + 0.4], [x + 0.4 * dir, y]);
      }
      return;
    }
    const x = x100 / 100;
    const alpha = Math.max(0, Math.min(1, (x + 1.4) / 1.4, (BLOCKS[this.map.id].roadEnd - 0.6 - x) / 1.2));
    if (alpha <= 0) return;
    items.push({
      key: x + y,
      draw: () => {
        c.save();
        c.globalAlpha = alpha * 0.5;
        const far = dir === 1 ? Math.min(BLOCKS[this.map.id].roadEnd, x + 6) : Math.max(0, x - 6);
        pen.poly(withAlpha('#fff0b8', 0.5), [x + 1.2 * dir, y - 0.4], [far, y - 1.2], [far, y + 1.2], [x + 1.2 * dir, y + 0.4]);
        c.globalAlpha = alpha;
        this.blit(this.taxis[String(dir)]!, isoX(x, y), isoY(x, y));
        c.restore();
      },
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
      if (o.dead > 0 || (o.unseen && o.slot !== src.room?.players.find((q) => q.id === src.you)?.slot)) continue;
      const p = src.room?.players.find((q) => q.slot === o.slot);
      if (p && o.hp !== null && o.hp < HEALTH && src.room?.phase === 'playing') {
        // Health floats overhead only once there is something to report.
        const w = 1.3 * k;
        const left = o.hp / HEALTH;
        const bx = isoX(o.x, o.y) * k + m.e - w / 2;
        const by = (isoY(o.x, o.y, o.z) - 2.28) * k + m.f;
        const bh = Math.max(4, 0.13 * k);
        c.fillStyle = INK;
        c.fillRect(bx - 2, by - 2, w + 4, bh + 4);
        c.fillStyle = left > 0.55 ? PAL.mint : left > 0.25 ? PAL.lamp : PAL.rose;
        c.fillRect(bx, by, w * left, bh);
        c.fillStyle = INK;
        for (let i = 100; i < HEALTH; i += 100) c.fillRect(bx + (w * i) / HEALTH - 1, by, 2, bh);
      }
      if (!p || p.id === src.you) continue;
      // At the results only the winner is worth naming.
      if (src.room?.phase === 'results' && !src.room.results?.winners.includes(p.id)) continue;
      const px = isoX(o.x, o.y) * k + m.e;
      const py = (isoY(o.x, o.y, o.ground ?? 0) + 0.3) * k + m.f;
      c.lineWidth = size * 0.28;
      c.strokeStyle = INK;
      c.globalAlpha = p.online ? 1 : 0.6;
      const set = src.room?.phase === 'lobby' && (p.ready || p.id === src.room.hostId);
      const text = p.online ? `${p.name}${set ? ' \u2713' : ''}` : `${p.name} (away)`;
      c.strokeText(text, px, py);
      c.fillStyle = '#fff';
      c.fillText(text, px, py);
    }
    c.globalAlpha = 1;
  }

  /* ---------- reactions ---------- */

  /** World angle from an owl to a point on the screen, in CSS pixels. */
  aimAt(clientX: number, clientY: number, from: { x: number; y: number }): number {
    const r = this.canvas.getBoundingClientRect();
    const sx = (clientX - r.left - this.w / 2) / this.cam.zoom + this.cam.x;
    // Aim at chest height, where the weapon is, not at the pavement.
    const sy = (clientY - r.top - this.h / 2) / this.cam.zoom + this.cam.y + 0.6 * Z;
    return Math.atan2(sy - sx / 2 - from.y, sy + sx / 2 - from.x);
  }

  /** React to what just happened in the round. Sounds are handled elsewhere. */
  onEvents(events: RoundEvent[], src: StageSource): void {
    const look = (slot: number): Look => src.room?.players.find((p) => p.slot === slot)?.look ?? { color: 'slate', hat: 'none', bird: 'mochi' };
    this.play(events, src.world(), look, src.room?.players.find((p) => p.id === src.you)?.slot ?? -1, src.calm);
  }

  private play(events: RoundEvent[], world: WorldView, look: (slot: number) => Look, mine: number, calm: boolean): void {
    const { fx } = this;
    const at = (slot: number) => world.owls.find((o) => o.slot === slot);
    const quiet = chorus(events, this.map.id, at(mine));
    for (const e of events) {
      this.signals.hear(e, world.owls);
      switch (e.k) {
        case 'window':
          if (!e.s) fx.number(e.x / 100, e.y / 100, 3, 'SHH!', '#ffd23f', 1.1);
          break;
        case 'gig': {
          const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
          if (e.id === 'armor' || e.id === 'lever') this.stirred.set(e.n ?? -1, { at: this.time, s: e.s });
          if (e.id === 'topple') for (let i = 0; i < 8; i++) fx.dust(x + (i % 4) * 0.3 - 0.5, y + Math.floor(i / 4) * 0.5);
          if (e.id === 'flytrap') this.chewing.set(e.n ?? -1, e.s ? 0 : this.time + 3);
          if (e.id === 'ghost') this.haunted = { id: e.n ?? -1, until: this.time + (e.s ? 0.25 : 1.5) };
          if (e.id === 'cavein') for (let i = 0; i < 16; i++) fx.dust(x + Math.sin(i * 2.4) * ((e.n ?? 300) / 100) * Math.sqrt(i / 16), y + Math.cos(i * 2.4) * ((e.n ?? 300) / 100) * Math.sqrt(i / 16));
          const g = quiet.has(e) ? null : gigLook(e);
          if (!g) break;
          fx.number(x, y, z + 1.5, g.text, g.color, g.size * 1.25);
          if (g.ring) fx.shockwave(x, y, g.ring, g.color);
          if (g.kick) fx.kick(g.kick);
          for (let i = 0; i < (g.sparks ?? 0) / 3; i++) fx.spark(x, y, z + 0.9, g.color);
          if (g.confetti) fx.confetti(x, y);
          if (e.id === 'weir' || e.id === 'splash') this.raise(z, () => fx.splash(x, y, 16));
          break;
        }
        case 'show': {
          const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
          if (e.id === 'slipper' && e.s === 2) {
            fx.shockwave(x, y, 5, '#ffd1e4');
            for (let i = 0; i < 14; i++) fx.dust(x + Math.cos(i) * 2, y + Math.sin(i) * 2);
            fx.kick(0.9);
            fx.number(x, y, z + 1.6, 'WHAP', '#ff9ec8', 1.5);
          } else if (e.id === 'geese' && e.s > 0 && e.s < 3) fx.number(x, y, 3, 'HONK', '#ffffff', 1.1);
          else if (e.id === 'pigeons' && e.s === 2) for (let i = 0; i < 5; i++) fx.dust(x, y);
          break;
        }
        case 'door':
          if (e.s) {
            this.thrown = this.time;
            fx.number(DOOR.x, DOOR.y, 2, 'OUT!', PAL.rose, 1.1);
          }
          break;
        case 'grab': {
          const o = at(e.p);
          if (!o) break;
          fx.number(o.x, o.y, o.z + 0.2, `+${e.v}`, PAL.lamp, 0.8);
          if (!calm) for (let i = 0; i < e.v * 3; i++) fx.spawn('star', o.x, o.y, 0.8, { vx: Math.random() * 4 - 2, vy: Math.random() * 4 - 2, vz: 3, g: 8, life: 0.5, size: 0.1, color: PAL.lamp });
          this.animator(e.p).onGrab();
          break;
        }
        case 'ate':
          fx.number(e.x / 100, e.y / 100, e.z / 100 + 0.4, `+${e.d}`, PAL.mint, 1);
          fx.shockwave(e.x / 100, e.y / 100, 1.2 + e.s, PAL.mint);
          this.animator(e.p).onGrab();
          break;
        case 'bump':
        case 'taxi': {
          // Classic's hits. Mayhem reports its own through 'hit'.
          const o = at(e.p);
          if (!o) break;
          fx.hit(e.k === 'taxi' ? 'vehicle' : 'slap', o.x, o.y, 0, e.k === 'taxi' ? 40 : 14, o.a, e.k === 'taxi' ? 13 : 8, colorHex(look(e.p).color), false, calm);
          if (e.lost) fx.number(o.x, o.y, 0.6, `-${e.lost}`, PAL.rose, 0.9);
          this.animator(e.p).onHit(e.k === 'taxi' ? 45 : 14, e.k === 'taxi' ? 13 : 8, e.k === 'taxi' ? 'vehicle' : 'slap');
          if (e.p === mine || (e.k === 'bump' && e.by === mine)) fx.kick(e.k === 'taxi' ? 1 : 0.6);
          break;
        }
        case 'swing': {
          const w = weaponFromCode(e.w);
          if (w) this.animator(e.p).onSwing(w);
          break;
        }
        case 'toss':
          this.animator(e.p).onToss();
          break;
        case 'hit': {
          const [x, y, z] = [e.x / 100, e.y / 100, e.z / 100];
          fx.hit(e.m as Parameters<Effects['hit']>[0], x, y, z, e.d, e.a / 100, e.f / 100, colorHex(look(e.p).color), !!e.c, calm, e.w !== undefined);
          this.animator(e.p).onHit(e.d, e.f / 100, e.m);
          // The camera feels what happens to you, and a little of the rest.
          const near = e.p === mine || e.by === mine;
          fx.kick(Math.min(1, (e.d / 60) * (near ? 1 : 0.35)));
          break;
        }
        case 'boom':
          fx.boom(e.x / 100, e.y / 100, e.r / 100, calm);
          fx.kick(0.8);
          break;
        case 'clank':
          if (!calm && e.f > 600) {
            const n = Math.min(4, Math.round(e.f / 500));
            for (let i = 0; i < n; i++) {
              if (THING_KINDS[e.t] === 'pan') fx.spark(e.x / 100, e.y / 100, e.z / 100 + 0.3, '#fff6cf');
              else fx.dust(e.x / 100, e.y / 100);
            }
          }
          if (THING_KINDS[e.t] === 'can' && Math.random() < 0.4) fx.decal('soda', e.x / 100, e.y / 100, 0.22, '#ff9ebd');
          break;
        case 'duck':
          this.wobble = e.s < 3 ? 2 : 0;
          if (e.s === 4) {
            fx.boom(e.x / 100, e.y / 100, 1.6, calm);
            fx.kick(1);
          }
          break;
        case 'break':
          fx.smash(THING_KINDS[e.t]!, e.x / 100, e.y / 100, e.z / 100, e.a / 100);
          fx.kick(0.25);
          break;
        case 'spray':
          fx.splash(e.x / 100, e.y / 100, 16);
          break;
        case 'slip': {
          const o = at(e.p);
          if (o) fx.number(o.x, o.y, 0.6, 'WHOOPS', '#ffd23f', 0.8);
          this.animator(e.p).onHit(6, 5, 'slap');
          break;
        }
        case 'taunt':
          this.animator(e.p).onTaunt();
          break;
        case 'back': {
          const o = at(e.p);
          this.animator(e.p).onRespawn();
          if (o) fx.shockwave(o.x, o.y, 1.2, PAL.mint);
          break;
        }
        case 'act': {
          const g = actLook(e);
          this.fame.hear(e, world.owls.find((o) => o.slot === e.p), fx);
          if (g.word) fx.number(e.x / 100, e.y / 100, e.z / 100 + 1.3, g.word, g.color, (g.size ?? 0.6) * 1.1);
          for (let i = 0; i < (g.dust ?? 0); i++) fx.dust(e.x / 100, e.y / 100);
          break;
        }
        case 'fx': {
          if (e.id === 'skid' || e.id === 'flop') for (let i = 0; i < (e.id === 'flop' ? 12 : 5); i++) fx.dust(e.x / 100, e.y / 100);
          if (e.id === 'flop') fx.shockwave(e.x / 100, e.y / 100, 2, '#c9d5ff');
          const word = { clash: 'CLANG', pop: 'POP', grow: 'BIG', shrink: 'small', gulp: 'GLUG', flop: 'FLOP', alarm: 'WEEOO', over: 'BYE', boing: 'BOING', boink: '', yolk: 'SPLAT', party: 'YOU SHOULD NOT HAVE' }[e.id];
          if (e.id === 'boink') break;
          if (word) fx.number(e.x / 100, e.y / 100, 1.2, word, e.id === 'pop' ? '#ff8ab8' : '#ffd23f', 0.9);
          if (word || e.id === 'skid') break;
          for (let i = 0; i < 8; i++) fx.smoke(e.x / 100, e.y / 100, 0.3, e.id === 'steam' ? '#e6efff' : '#aab6e0');
          break;
        }
        case 'kill':
          this.die(e, look(e.p), calm);
          break;
        default:
      }
    }
  }

  private die(e: KillEvent, look: Look, calm: boolean): void {
    const a = screenAngle(e.a / 100);
    const film = FILMS[e.anim] ?? FILMS.timber!;
    const show: Show = {
      film, id: e.anim, t: 0, x: Math.min(this.map.w + 0.8, e.x / 100), y: Math.min(this.map.d + 0.8, e.y / 100), z: Math.max(0, e.z / 100), look, seed: e.seed,
      dx: Math.cos(a), dy: Math.sin(a),
    };
    this.animators.delete(e.p);
    if (e.anim === 'lens') {
      if (!calm && !this.lens) {
        this.lens = show;
        return;
      }
      show.film = FILMS.horizon!;
    }
    this.shows.push(show);
    if (this.shows.length > MAX_SHOWS) this.shows.shift();
    this.fx.feathers(show.x, show.y, show.z, colorHex(look.color), calm ? 4 : 16, e.a / 100, e.f / 100);
  }
}

/** One lamp post would stand right in front of the queue outside the club. */

/** Depth of the middle of a box along one vertical line on screen. */
function frontDepth(b: RectSolid, col: number): number {
  const [x1, y1] = [b.x + b.w, b.y + b.d];
  const cc = Math.max(b.x - y1, Math.min(x1 - b.y, col));
  return cc <= x1 - y1 ? cc + 2 * y1 : 2 * x1 - cc;
}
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
