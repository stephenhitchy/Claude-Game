import { HEALTH } from '../../shared/sim/chaos/settings.ts';
import { VAN_PHASE } from '../../shared/sim/chaos/van.ts';
import { thingSpec } from '../../shared/sim/chaos/things.ts';
import { type DamageKind, RARITY, weapon } from '../../shared/sim/chaos/weapons.ts';
import { ARENA } from '../../shared/sim/arena.ts';
import type { WorldView } from '../net/game.ts';
import { STYLE } from '../render/comic.ts';
import type { RoomView } from '../../shared/protocol.ts';
import { type Box, Grudges, type Heap, labels, type Level, LEVELS, peril, type Peril, Shelf } from './clarity.ts';
import type { Lens } from './view.ts';
import { Sights } from './sights.ts';

/**
 * Words and warnings, drawn flat over the scene. The rule for all of it: if
 * it is not about you, or about to be, it stays quiet. Nothing is written
 * across your own owl, and when two things want the same spot the one that
 * matters less goes without (`clarity.ts`).
 */
const INK = '#131c38';
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

/** A heap worth pointing at from off the screen. */
const FORTUNE = 8;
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
  /** A critical was in it. And it was the end of them. */
  big?: boolean;
  out?: boolean;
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
  icon: 'taxi' | 'bomb' | 'drop' | 'prize' | 'van' | 'duck' | 'heap' | 'star';
  /** Seconds until it matters. */
  eta: number;
}

/** Keeps the running totals. Separate from the drawing so it can be tested. */
export class Tally {
  readonly totals: Total[] = [];
  /** `big` is a critical. Once one of them has been, all of it was. */
  add(slot: number, mine: boolean, amount: number, x: number, y: number, z: number, big = false): void {
    const t = this.totals.find((q) => q.slot === slot && q.mine === mine && q.t < MERGE);
    if (t) {
      Object.assign(t, { amount: t.amount + amount, t: 0.08, x, y, z, bump: big ? 1.6 : 1, big: t.big || big });
      return;
    }
    this.totals.push({ slot, mine, amount, t: 0, life: 0.95, x, y, z, bump: big ? 1.6 : 1, big, out: false });
    if (this.totals.length > 6) this.totals.shift();
  }
  /** That was the last of them. It is the number that gets remembered. */
  finish(slot: number): void {
    const t = this.totals.find((q) => q.slot === slot && !q.mine);
    if (t) Object.assign(t, { out: true, t: 0, life: 1.35, bump: 1.8 });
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

/** Everything it needs to know about the moment. */
export interface Drawn {
  room: RoomView | null;
  you: number;
  /** A TV: nobody is you, and everybody counts. */
  everyone: boolean;
  playing: boolean;
  waiting: boolean;
  names: boolean;
  calm: boolean;
  tall: (slot: number) => number;
  /** Your own colour. */
  color: string;
  heaps: readonly Heap[];
  /** Where the legendary things are. */
  treasure: ReadonlyArray<{ x: number; y: number }>;
  /** How far the house rules stretch an explosion. */
  blast: number;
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
  /** Set by hold(). */
  private still = 0;
  readonly grudges = new Grudges();
  level: Level = LEVELS.clear;
  /** Parts of the screen that the display is standing on. */
  panels: readonly Box[] = [];
  /** Labels come and go gently. Keyed by what they are and whose. */
  private readonly fades = new Map<string, number>();
  /** Seconds since you last turned up somewhere, so you can be pointed out. */
  private arrived = 9;
  private wasDead = true;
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
    this.grudges.clear();
    this.fades.clear();
    this.wasDead = true;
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
  /** Not a word from anything for this long, and none of what was already up. */
  hold(seconds: number, wipe = true): void {
    this.still = Math.max(this.still, seconds);
    // Including anything that was said on the same frame.
    if (wipe) this.shouts.length = 0;
    else this.shouts.splice(0, this.shouts.length, ...this.shouts.filter((s) => s.t > 0.05));
  }
  shout(kind: DamageKind, x: number, y: number, z: number, big: number): void {
    if (this.still > 0 || (this.hush > 0 && big < 1.5) || this.shouts.length > 2) return;
    this.hush = 0.32;
    const s = STYLE[kind];
    if (this.level.words < 1 && big < 1) return;
    big *= this.level.words;
    // A chain of explosions gets one headline and some small print.
    if (this.shouts.some((q) => q.size > 0.6)) big *= 0.35;
    this.shouts.push({ text: pick(s.words), x, y, z: z + 2.1, t: 0, life: 0.55 + big * 0.12, size: 0.42 + big * 0.3, fill: s.fill, edge: s.edge, rot: (Math.random() - 0.5) * 0.4 });
  }
  say(text: string, x: number, y: number, z: number, fill: string, size = 0.4): void {
    if (this.still > 0) return;
    this.shouts.push({ text, x, y, z: z + 1.6, t: 0, life: 0.4 + size, size, fill, edge: INK, rot: 0 });
    if (this.shouts.length > 5) this.shouts.shift();
  }
  /** `a` is the way the blow travelled, in simulation terms. */
  hurt(a: number, amount: number): void {
    this.sting = { t: 0, a, k: Math.min(1, 0.35 + amount / 50) };
  }

  draw(dt: number, lens: Lens, world: WorldView, o: Drawn): void {
    const { c } = this;
    this.time += dt;
    this.hush -= dt;
    this.still -= dt;
    this.tally.step(dt);
    this.grudges.step(dt);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.lineJoin = 'round';
    c.textAlign = 'center';
    const k = lens.scale;
    const self = world.owls.find((q) => q.slot === o.you) ?? null;
    const mine = o.playing && !o.everyone && self && self.dead <= 0 ? self : null;
    const shelf = new Shelf();
    for (const p of this.panels) shelf.keep(p);
    let head = 0;
    if (mine) {
      const at = lens.project(mine.x, mine.y, mine.z);
      head = lens.project(mine.x, mine.y, mine.z + o.tall(mine.slot)).y;
      // You, your pin, and the word over it when there is one.
      const above = k * (this.arrived < 2.8 ? 1.05 : 0.68);
      shelf.keep({ x: at.x - k * 0.5, y: head - above, w: k, h: at.y - head + above + k * 0.12 });
    }
    if (o.names) this.names(dt, lens, world, o, shelf);
    if (mine && this.level.heaps) this.worth(dt, lens, mine, o.heaps, shelf);
    if (mine) this.within(dt, lens, world, mine, shelf);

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
      const size = Math.max(lens.eye ? 12 : 16, Math.min(k * s.size * lens.shrink(s.x, s.y, s.z), (lens.eye ? 0.075 : 0.1) * lens.h)) * pop;
      c.font = `${size}px Anton, Impact, sans-serif`;
      const w = c.measureText(s.text).width;
      let y = at.y - f * k * 0.25;
      // Not across your face.
      const room = () => shelf.free({ x: at.x - w / 2, y: y - size * 0.6, w, h: size * 1.2 });
      if (mine && !room()) y = Math.min(y, head - k * 0.55 - size * 0.6);
      // Nor across each other. Whoever shouts second shouts over the top.
      for (let n = 0; n < 5 && !room(); n++) y -= size * 0.9;
      shelf.keep({ x: at.x - w / 2, y: y - size * 0.55, w, h: size * 1.1 });
      c.translate(at.x, y);
      c.rotate(o.calm ? 0 : s.rot);
      c.globalAlpha = Math.min(1, (1 - f) * 4);
      this.text(s.text, 0, 0, size * 1.15, s.fill, s.edge);
      c.restore();
    }

    if (o.playing) this.vault(dt, lens, world, o.calm);

    // What was done to you, then the biggest thing you did. A scratch is not news during a beating.
    const most = Math.max(0, ...this.tally.totals.map((t) => t.amount));
    let shown = 0;
    for (const t of this.tally.totals.toSorted((p, q) => Number(q.mine) - Number(p.mine) || q.amount - p.amount)) {
      if (!t.mine && (shown >= 4 || (t.amount < 7 && most >= 20))) continue;
      // What was done to you stays beside you, wherever you were sent.
      const from = t.mine && mine ? mine : t;
      const at = lens.project(from.x, from.y, from.z + 0.95);
      let y = at.y - (t.t / t.life) * k * 0.4;
      const x = at.x + (t.mine ? -0.8 : 0.72) * k;
      const size = Math.max(19, Math.min(46, k * (0.2 + Math.min(0.2, t.amount / 260)))) * (t.big ? 1.28 : 1) * (t.out ? 1.12 : 1) * (1 + t.bump * 0.28);
      const box = () => ({ x: x - size * 0.6, y: y - size * 0.45, w: size * 1.2, h: size * 0.9 });
      for (let i = 0; i < 2 && !shelf.free(box()); i++) y -= size * 0.95;
      if (!shelf.take(box()) && !t.mine) continue;
      shown++;
      c.globalAlpha = Math.min(1, (t.life - t.t) * 4);
      c.font = `${size}px Anton, Impact, sans-serif`;
      if (t.mine || (!t.big && !t.out)) {
        this.text(String(t.amount), x, y, size, t.mine ? '#ff6b7d' : '#ffffff', INK);
        continue;
      }
      // Not a bigger number so much as a different one: gold and leaning over for a good one, and struck out when it was the last.
      c.save();
      c.translate(x, y);
      c.rotate(o.calm ? 0 : -0.09 + 0.05 * t.bump);
      const wide = c.measureText(String(t.amount)).width / 2;
      if (t.out) {
        const go = Math.min(1, t.t / 0.12);
        for (const [thick, color] of [[0.34, INK], [0.17, '#ff4b3a']] as const) {
          c.lineCap = 'round';
          c.lineWidth = size * thick;
          c.strokeStyle = color;
          c.beginPath();
          c.moveTo(-wide - size * 0.34, size * 0.2);
          c.lineTo(-wide - size * 0.34 + (wide * 2 + size * 0.68) * go, size * (0.2 - 0.34 * go));
          c.stroke();
        }
      }
      this.text(String(t.amount), 0, 0, size, t.big ? '#ffd23f' : '#ffffff', INK);
      c.restore();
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
    const me = self;
    if (!o.playing || !me || o.everyone) return;
    this.arrived += dt;
    if (this.wasDead && me.dead <= 0) this.arrived = 0;
    this.wasDead = me.dead > 0;
    // Nobody loses sight of somebody they are standing behind. The pin is for overhead, and for danger.
    if (mine && (!lens.eye || this.fear > 0.05 || peril(world, mine, o.blast))) this.pin(dt, lens, mine, head, world, o);
    if (mine && lens.eye && mine.dead <= 0 && o.playing) {
      if (mine.calling) this.sights.above(c, lens.w, lens.h, dt, mine, world, lens);
      else if (Sights.wanted(mine)) this.sights.draw(c, lens.w, lens.h, dt, mine, world, o.room);
      else this.cross(lens, o.calm);
    }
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
    // Danger first, then what there is to win. Anything after that finds a free bit of edge.
    this.edges.length = 0;
    for (const w of warnings(world, me, lens)) this.point(lens, w, o.calm);
    const van = world.van;
    if (van && van[0] < VAN_PHASE.cracked && !lens.sees(van[1] / 100, van[2] / 100, 0.8, 0)) this.point(lens, { x: van[1] / 100, y: van[2] / 100, z: 0.8, icon: 'van', eta: 2 }, o.calm);
    // Somebody just lost a great deal of money, over there.
    const rich = o.heaps.filter((q) => q.v >= FORTUNE).toSorted((p, q) => q.v - p.v)[0];
    if (rich && Math.hypot(rich.x - me.x, rich.y - me.y) < 14 && !lens.sees(rich.x, rich.y, 0.5, -20)) this.point(lens, { x: rich.x, y: rich.y, z: 0.5, icon: 'heap', eta: 2 }, o.calm);
    // Worth leaving a fight for, on its way down or lying about.
    for (const s of o.treasure) if (!lens.sees(s.x, s.y, 0.5, -20)) this.point(lens, { x: s.x, y: s.y, z: 0.5, icon: 'star', eta: 2 }, o.calm);
    const ring = world.prize;
    if (ring && !lens.sees(ring[1] / 100, ring[2] / 100, 0.6, -30)) this.point(lens, { x: ring[1] / 100, y: ring[2] / 100, z: 0.6, icon: 'prize', eta: ring[6] === 3 ? 0.5 : 2 }, o.calm, ring[3] >= 10);
  }

  private fade(key: string, to: number, dt: number): number {
    const v = this.fades.get(key) ?? 0;
    const next = v + (to - v) * Math.min(1, dt * (to > v ? 12 : 7));
    if (next < 0.02 && to === 0) this.fades.delete(key);
    else this.fades.set(key, next);
    return next;
  }
  private bar(x: number, y: number, k: number, hp: number, alpha: number): void {
    const { c } = this;
    const [w, h] = [Math.max(44, k * 0.84), Math.max(5, k * 0.075)];
    c.globalAlpha = alpha;
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, 3);
    c.fill();
    const left = hp / HEALTH;
    c.fillStyle = left > 0.55 ? '#6ff2cf' : left > 0.25 ? '#ffc857' : '#ff5d8f';
    c.beginPath();
    c.roundRect(x - w / 2, y, Math.max(2, w * left), h, 2);
    c.fill();
    // A notch for every hundred, so a long bar can be read at a glance.
    c.fillStyle = INK;
    for (let i = 100; i < HEALTH; i += 100) c.fillRect(x - w / 2 + (w * i) / HEALTH - 1, y, 2, h);
    c.globalAlpha = 1;
  }

  /** Who everybody is. In a fight, only as many as there is room for, starting with the ones it is about. */
  private names(dt: number, lens: Lens, world: WorldView, o: Drawn, shelf: Shelf): void {
    const { c } = this;
    const k = lens.scale;
    // Grows with the monitor: 15 pixels on a laptop, 27 on a big desk.
    const size = Math.max(12, Math.min(lens.h * 0.019, k * 0.15));
    c.font = `700 ${size}px "Fira Sans", system-ui, sans-serif`;
    c.textBaseline = 'top';
    for (const l of labels(world.owls.filter((q) => !q.unseen || q.slot === o.you), o.you, this.grudges)) {
      const owl = world.owls.find((q) => q.slot === l.slot)!;
      const p = o.room?.players.find((q) => q.slot === l.slot);
      if (!p) continue;
      // From behind somebody there is a near and a far, and there are walls. A name through a wall is telling.
      const small = lens.eye ? Math.max(0.55, Math.min(1.1, lens.shrink(owl.x, owl.y, owl.z))) : 1;
      const seen = lens.sees(owl.x, owl.y, lens.eye ? owl.z + 0.6 : 0, 60) && (!lens.eye || this.inSight(lens, world, owl));
      const at = lens.project(owl.x, owl.y, lens.eye ? owl.z - 0.12 : 0);
      const text = p.online ? p.name : `${p.name} (away)`;
      const w = c.measureText(text).width;
      let y = at.y + k * 0.22;
      const box = () => ({ x: at.x - w / 2 - 3, y: y - 1, w: w + 6, h: size * 1.15 });
      // Waiting outside, everybody gets a name, one under another if they have to.
      if (!o.playing) for (let i = 0; i < 3 && !shelf.free(box()); i++) y += size * 1.2;
      const room = seen && (shelf.take(box()) || !o.playing);
      const a = this.fade(`n${l.slot}`, room ? (o.playing && !o.everyone ? l.k : 1) : 0, dt) * (p.online ? 1 : 0.6);
      if (seen && a > 0.03) {
        c.globalAlpha = a;
        this.text(text, at.x, y, size, '#fff', INK);
        if (o.waiting && p.online && (p.ready || p.id === o.room!.hostId)) this.tick(at.x + w / 2 + size * 0.95, y + size * 0.48, size * 0.62);
      }
      const hurt = this.fade(`h${l.slot}`, o.playing && l.health ? 1 : 0, dt);
      if (seen && hurt > 0.03 && owl.hp !== null) {
        const up = lens.project(owl.x, owl.y, owl.z + o.tall(owl.slot) + 0.36);
        this.bar(up.x, up.y, k * small, owl.hp, hurt);
      }
    }
    c.globalAlpha = 1;
  }
  /** Can the eye see them, or is there a wall? Asked of each a few times a second, and remembered in between. */
  private readonly sight = new Map<number, { at: number; ok: boolean }>();
  private inSight(lens: Lens, world: WorldView, o: { slot: number; x: number; y: number; z: number }): boolean {
    const known = this.sight.get(o.slot);
    if (known && this.time - known.at < 0.15 && this.time >= known.at) return known.ok;
    const e = lens.eye!;
    const [dx, dy, dz] = [o.x - e.x, o.y - e.y, o.z + 0.9 - e.z];
    const d = Math.hypot(dx, dy, dz);
    let ok = d < 24;
    for (let i = 0.5; ok && i < d - 0.7; i += 0.45) if (world.solidAt?.(e.x + (dx * i) / d, e.y + (dy * i) / d, e.z + (dz * i) / d)) ok = false;
    this.sight.set(o.slot, { at: this.time, ok });
    return ok;
  }
  /** What a swing or a jet would be aimed at. */
  private cross(lens: Lens, calm: boolean): void {
    const { c } = this;
    const [x, y] = [lens.w / 2, lens.h / 2];
    const r = Math.max(5, lens.h * 0.0085);
    c.globalAlpha = 0.95;
    for (const [style, wide] of [[INK, 5], ['#ffffff', 2.2]] as const) {
      c.strokeStyle = style;
      c.lineWidth = wide;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        c.lineTo(x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2);
      }
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, y, 1.6, 0, 7);
    c.fill();
    c.globalAlpha = 1;
    void calm;
  }

  /** What the nearest heaps come to, once they are worth crossing the road for. */
  private worth(dt: number, lens: Lens, me: { x: number; y: number }, heaps: readonly Heap[], shelf: Shelf): void {
    const { c } = this;
    const k = lens.scale;
    const near = heaps.filter((h) => h.v >= 5).map((h) => ({ h, d: Math.hypot(h.x - me.x, h.y - me.y) })).filter((q) => q.d < 6).toSorted((a, b) => a.d - b.d).slice(0, 3);
    const size = Math.max(14, Math.min(26, k * 0.2));
    c.textBaseline = 'middle';
    c.font = `${size}px Anton, Impact, sans-serif`;
    for (const { h, d } of near) {
      const at = lens.project(h.x, h.y, 1.02);
      const w = size * (h.v > 9 ? 1.2 : 0.7);
      if (!shelf.take({ x: at.x - w / 2, y: at.y - size / 2, w, h: size })) continue;
      c.globalAlpha = Math.min(1, (6 - d) * 0.8);
      this.text(String(h.v), at.x, at.y, size, '#ffd45c', INK);
    }
    void dt;
    c.globalAlpha = 1;
  }

  /** What the nearest thing worth picking up is called, once you are nearly on it. One at a time, and small. */
  private within(dt: number, lens: Lens, world: WorldView, me: WorldView['owls'][number], shelf: Shelf): void {
    let [best, d] = [null as NonNullable<WorldView['things']>[number] | null, 3.4];
    for (const t of world.things ?? []) {
      if (!thingSpec(t.kind).weapon || t.fuse > 0 || t.thrown || t.z - (t.ground ?? 0) > 1) continue;
      const far = Math.hypot(t.x - me.x, t.y - me.y, (t.z - me.z) * 1.6);
      if (far < d) [best, d] = [t, far];
    }
    if (best && best.id !== this.lying?.id) this.fades.delete('lying');
    this.lying = best ?? this.lying;
    const k = this.fade('lying', best ? 1 : 0, dt);
    if (!this.lying || k < 0.03) return;
    const { x, y, z, kind } = best ?? this.lying;
    const spec = weapon(thingSpec(kind).weapon!);
    const at = lens.project(x, y, z + 2.02);
    const size = Math.max(14, Math.min(lens.h * 0.024, 26));
    const { c } = this;
    c.font = `${size}px Anton, Impact, sans-serif`;
    c.textBaseline = 'middle';
    const w = c.measureText(spec.name).width;
    if (!shelf.take({ x: at.x - w / 2, y: at.y - size / 2, w, h: size * 1.8 })) return;
    c.globalAlpha = k;
    this.text(spec.name, at.x, at.y, size, '#ffffff', INK);
    c.font = `${size * 0.72}px Anton, Impact, sans-serif`;
    this.text(RARITY[spec.rarity].name, at.x, at.y + size * 0.98, size * 0.72, RARITY[spec.rarity].color, INK);
    c.globalAlpha = 1;
  }
  readonly sights = new Sights();
  private lying: NonNullable<WorldView['things']>[number] | null = null;

  private fear = 0;
  private dread: Peril['what'] | null = null;
  /**
   * The one thing on the screen that is always yours: a pin over your head, in
   * your colour. It grows in a crowd and says so when you have just arrived.
   * When something is about to happen to you, it is the thing that tells you.
   */
  private pin(dt: number, lens: Lens, me: WorldView['owls'][number], head: number, world: WorldView, o: Drawn): void {
    const { c } = this;
    const k = lens.scale;
    const danger = peril(world, me, o.blast);
    this.dread = danger?.what ?? this.dread;
    this.fear = danger ? Math.min(1, this.fear + dt * 14) : Math.max(0, this.fear - dt * 6);
    const crowd = world.owls.filter((q) => q !== me && q.dead <= 0 && Math.hypot(q.x - me.x, q.y - me.y) < 1.7).length;
    const fresh = Math.max(0, 1 - Math.max(0, this.arrived - 2.2) * 2);
    const grow = this.fade('pin', 1 + Math.min(2, crowd) * 0.18 + fresh * 0.3, dt);
    const x = lens.project(me.x, me.y, me.z).x;
    let y = head - k * 0.3;
    if (me.hp !== null && me.hp < HEALTH) {
      this.bar(x, y, k, me.hp, 1);
      y -= k * 0.09;
    }
    const r = Math.max(9, k * 0.105) * grow;
    y -= r * 0.9 + (o.calm ? 0 : Math.abs(Math.sin(this.time * 4.2)) * r * 0.35 * (1 - this.fear));
    c.save();
    c.translate(x + (o.calm ? 0 : Math.sin(this.time * 61) * this.fear * r * 0.16), y);
    c.lineJoin = 'round';
    if (this.fear > 0.4) {
      const big = r * (1.25 + this.fear * 0.35);
      c.fillStyle = '#ff2b3d';
      for (const [style, wide] of [[INK, big * 0.62], ['#ffffff', big * 0.26]] as const) {
        c.strokeStyle = style;
        c.lineWidth = wide;
        c.beginPath();
        c.roundRect(-big * 0.34, -big * 1.5, big * 0.68, big * 1.3, big * 0.2);
        c.stroke();
        c.beginPath();
        c.arc(0, big * 0.3, big * 0.34, 0, 7);
        c.stroke();
      }
      c.beginPath();
      c.roundRect(-big * 0.34, -big * 1.5, big * 0.68, big * 1.3, big * 0.2);
      c.fill();
      c.beginPath();
      c.arc(0, big * 0.3, big * 0.34, 0, 7);
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(-r, -r * 0.62);
      c.lineTo(r, -r * 0.62);
      c.lineTo(0, r * 0.72);
      c.closePath();
      c.strokeStyle = INK;
      c.lineWidth = r * 0.86;
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = r * 0.42;
      c.stroke();
      c.fillStyle = o.color;
      c.fill();
      if (fresh > 0.02) {
        c.globalAlpha = fresh;
        c.textBaseline = 'middle';
        const size = r * 1.75;
        c.font = `${size}px Anton, Impact, sans-serif`;
        this.text('YOU', 0, -r * 2.2, size, '#ffffff', INK);
      }
    }
    c.restore();
    c.globalAlpha = 1;
  }

  private readonly edges: Array<{ x: number; y: number }> = [];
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
    let [x, y] = [cx + dx * Math.min(1, s), cy + dy * Math.min(1, s)];
    // Two things the same way sit side by side along the edge, not on top of each other or under the display.
    const side = Math.abs(dx) * my > Math.abs(dy) * mx;
    for (let i = 0; i < 7 && (this.edges.some((e) => Math.hypot(e.x - x, e.y - y) < 52) || this.panels.some((p) => x > p.x - 28 && x < p.x + p.w + 28 && y > p.y - 28 && y < p.y + p.h + 28)); i++) side ? (y += y > cy ? -54 : 54) : (x += x > cx ? -54 : 54);
    this.edges.push({ x, y });
    const beat = calm ? 0 : Math.sin(this.time * (w.eta < 0.8 ? 26 : 13));
    const r = 21 + beat * 2;
    const a = Math.atan2(dy, dx);
    c.save();
    c.translate(x, y);
    c.fillStyle = w.icon === 'star' ? '#ffb52e' : w.icon === 'van' ? '#7ff0c4' : w.icon === 'duck' || w.icon === 'heap' ? '#ffd23f' : w.icon === 'prize' ? (gold ? '#ffd45c' : '#8fe8ff') : w.icon === 'taxi' ? '#ffbe2e' : '#ff4d3a';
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
    } else if (w.icon === 'star') {
      c.beginPath();
      for (let i = 0; i < 10; i++) c.lineTo(Math.sin((i * Math.PI) / 5) * (i % 2 ? 5.4 : 12.5), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 5.4 : 12.5));
      c.closePath();
      c.fill();
    } else if (w.icon === 'heap') {
      // A short stack of coins.
      for (const [i, w2] of [11, 11, 11].entries()) {
        c.beginPath();
        c.ellipse(i === 1 ? 1.5 : 0, 7 - i * 6.5, w2, 3.6, 0, 0, 7);
        c.fill();
      }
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
