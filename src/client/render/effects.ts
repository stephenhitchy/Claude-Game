import type { DamageKind } from '../../shared/sim/chaos/weapons.ts';
import type { ThingKind } from '../../shared/sim/chaos/things.ts';
import { type Ctx, INK, isoX, isoY, PAL, Pen, shade, withAlpha } from './iso.ts';
import { star } from './owl.ts';

export type Quality = 'low' | 'medium' | 'high';
const BUDGET: Record<Quality, number> = { low: 110, medium: 300, high: 620 };
const DECALS: Record<Quality, number> = { low: 20, medium: 50, high: 110 };
const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

type Shape = 'feather' | 'dust' | 'chip' | 'glass' | 'smoke' | 'drop' | 'spark' | 'paper' | 'star' | 'confetti' | 'note';
interface Particle {
  on: boolean;
  shape: Shape;
  x: number;
  y: number;
  /** Height in tiles, so debris can bounce on the ground it is above. */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  spin: number;
  rest: boolean;
}
interface Decal {
  x: number;
  y: number;
  kind: 'scorch' | 'skid' | 'soda' | 'feather' | 'crack' | 'wet';
  size: number;
  rot: number;
  color: string;
}
interface Burst {
  x: number;
  y: number;
  t: number;
  life: number;
  kind: DamageKind;
  word: string;
  size: number;
  rot: number;
}
interface Ring {
  x: number;
  y: number;
  t: number;
  life: number;
  r: number;
  color: string;
}
interface Num {
  x: number;
  y: number;
  t: number;
  text: string;
  color: string;
  size: number;
  vx: number;
}

/** Each kind of hit has its own word, colour and outline. */
const STYLE: Record<DamageKind, { words: readonly string[]; fill: string; edge: string; points: number; depth: number }> = {
  slap: { words: ['SLAP', 'SMACK', 'PAF'], fill: '#ffb3c9', edge: '#c22f66', points: 7, depth: 0.7 },
  clang: { words: ['BONG', 'CLANG', 'DONG', 'BWAAANG'], fill: '#dfe8ff', edge: '#4a5684', points: 16, depth: 0.84 },
  crack: { words: ['CRACK', 'THWACK', 'POW', 'YEET'], fill: '#ffd23f', edge: '#e0452f', points: 11, depth: 0.58 },
  blast: { words: ['KABOOM', 'BOOM', 'FWOOM', 'QUACKABOOM'], fill: '#ff8a2b', edge: '#7d1f2a', points: 14, depth: 0.52 },
  vehicle: { words: ['HONK', 'SPLAT', 'WHAM', 'FARE'], fill: '#ffbe2e', edge: '#131c38', points: 10, depth: 0.62 },
  object: { words: ['BONK', 'THUD', 'DOINK'], fill: '#c9e4ff', edge: '#2f62b8', points: 9, depth: 0.68 },
  crush: { words: ['CRUNCH', 'SQUISH', 'KRUMP'], fill: '#c9a6ff', edge: '#4c338f', points: 8, depth: 0.74 },
  shock: { words: ['ZAP', 'BZZZT', 'KZZT'], fill: '#9fe4ff', edge: '#1f5fc0', points: 9, depth: 0.42 },
  burn: { words: ['SSSS', 'TSSS', 'CRISP'], fill: '#ffb27a', edge: '#a3341e', points: 9, depth: 0.66 },
  wall: { words: ['SPLAT', 'WHUMP', 'THUD'], fill: '#dbe3ff', edge: '#4a5684', points: 9, depth: 0.7 },
  edge: { words: ['WHOOPS'], fill: '#dbe3ff', edge: '#4a5684', points: 9, depth: 0.7 },
  bite: { words: ['CHOMP', 'NOM'], fill: '#ffd6a6', edge: '#6b4334', points: 8, depth: 0.7 },
};

/** What flies off when something breaks. */
const DEBRIS: Partial<Record<ThingKind, { shape: Shape; colors: readonly string[]; n: number }>> = {
  planter: { shape: 'chip', colors: ['#8a5b46', '#6b4334', '#279a7f', '#35b394', '#ff9ebd'], n: 26 },
  newsstand: { shape: 'paper', colors: ['#fff', '#ffc857', '#ff9ebd', '#c9d5ff', '#2f7f78'], n: 34 },
  bench: { shape: 'chip', colors: ['#c98a4d', '#b8763f', '#8a5b46'], n: 20 },
  car: { shape: 'chip', colors: ['#39405f', '#93a1cc', '#ff8a2b'], n: 22 },
  taxi: { shape: 'chip', colors: ['#ffbe2e', '#39405f', '#fff'], n: 26 },
  vending: { shape: 'glass', colors: ['#bfe4ff', '#d93a63', '#fff'], n: 24 },
  lamp: { shape: 'glass', colors: ['#fff0c2', '#ffc857', '#33427c'], n: 18 },
  hydrant: { shape: 'chip', colors: ['#d8402c', '#a82f20'], n: 12 },
  sign: { shape: 'glass', colors: ['#ffc857', '#ff7a4d', '#1a2450'], n: 18 },
  window: { shape: 'glass', colors: ['#dbe8ff', '#fff', '#bfe4ff'], n: 30 },
  trash: { shape: 'paper', colors: ['#c9d3f2', '#ffd35c', '#8a5b46', '#fff'], n: 20 },
  mailbox: { shape: 'paper', colors: ['#fff', '#fff', '#ffe9c4', '#3a7de0'], n: 26 },
  table: { shape: 'chip', colors: ['#fff3e0', '#d8402c', '#8a5b46'], n: 16 },
  fridge: { shape: 'chip', colors: ['#e9eeff', '#7cc24a', '#ffd35c', '#ff7a4d'], n: 26 },
};

/**
 * Everything that is only for show. It lives on this client alone, inside a
 * fixed budget: when the pool is full, the oldest speck is recycled.
 */
export class Effects {
  private pool: Particle[] = [];
  private cursor = 0;
  private decals: Decal[] = [];
  private bursts: Burst[] = [];
  private rings: Ring[] = [];
  private nums: Num[] = [];
  /** 0-1, read by the camera. */
  shake = 0;

  constructor(private quality: Quality) {
    this.setQuality(quality);
  }
  setQuality(q: Quality): void {
    if (q === this.quality && this.pool.length) return;
    this.quality = q;
    this.pool = Array.from({ length: BUDGET[q] }, () => ({
      on: false, shape: 'dust' as Shape, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0, max: 1, size: 0, color: '#fff', rot: 0, spin: 0, rest: false,
    }));
    this.cursor = 0;
  }
  clear(): void {
    for (const p of this.pool) p.on = false;
    this.decals = [];
    this.bursts = [];
    this.rings = [];
    this.nums = [];
    this.shake = 0;
  }
  get live(): number {
    return this.pool.reduce((n, p) => n + (p.on ? 1 : 0), 0);
  }

  spawn(shape: Shape, x: number, y: number, z: number, o: Partial<Omit<Particle, 'on' | 'shape' | 'x' | 'y' | 'z'>>): void {
    const p = this.pool[this.cursor]!;
    this.cursor = (this.cursor + 1) % this.pool.length;
    const life = o.life ?? 0.7;
    Object.assign(p, { on: true, shape, x, y, z, vx: 0, vy: 0, vz: 0, g: 14, size: 0.12, color: '#fff', rot: rand(0, TAU), spin: rand(-9, 9), rest: false, ...o, life, max: life });
  }
  decal(kind: Decal['kind'], x: number, y: number, size: number, color = INK): void {
    this.decals.push({ kind, x, y, size, rot: rand(0, TAU), color });
    if (this.decals.length > DECALS[this.quality]) this.decals.shift();
  }

  /** A spray of somebody's feathers, mostly the way they were hit. */
  feathers(x: number, y: number, z: number, color: string, n: number, a: number, force: number): void {
    for (let i = 0; i < n; i++) {
      const d = a + rand(-0.9, 0.9);
      const v = rand(0.2, 1) * (2.5 + force * 0.45);
      this.spawn('feather', x, y, z + rand(0.3, 1), {
        vx: Math.cos(d) * v, vy: Math.sin(d) * v, vz: rand(1.5, 5), g: 5, life: rand(1.1, 2.3), size: rand(0.1, 0.2), color: Math.random() < 0.3 ? shade(color, 0.4) : color,
      });
    }
    if (Math.random() < 0.5) this.decal('feather', x + rand(-0.8, 0.8), y + rand(-0.8, 0.8), 0.16, color);
  }

  hit(kind: DamageKind, x: number, y: number, z: number, amount: number, a: number, force: number, color: string, crit: boolean, calm: boolean): void {
    const big = Math.min(1.6, 0.55 + amount / 60 + (crit ? 0.25 : 0));
    if (!calm) this.feathers(x, y, z, color, Math.round(5 + amount * 0.35), a, force);
    // Small knocks do not deserve a word.
    if (amount >= 8) {
      this.bursts.push({ x: isoX(x, y), y: isoY(x, y, z + 0.8), t: 0, life: 0.42 + big * 0.14, kind, word: amount >= 13 ? pick(STYLE[kind].words) : '', size: amount >= 13 ? big : 0.36, rot: rand(-0.3, 0.3) });
      if (this.bursts.length > 9) this.bursts.shift();
    }
    this.number(x, y, z, crit ? `${amount}!` : `${amount}`, crit ? '#ffd23f' : '#fff', 0.5 + big * 0.42);
    if (calm) return;
    switch (kind) {
      case 'clang':
        // Struck metal: tight sparks and a ringing halo.
        for (let i = 0; i < 7; i++) this.spark(x, y, z + 0.8, '#fff6cf');
        for (let i = 0; i < 3; i++) this.rings.push({ x: isoX(x, y), y: isoY(x, y, z + 0.8), t: -i * 0.07, life: 0.38, r: 1.1, color: '#dfe8ff' });
        break;
      case 'crack':
        for (let i = 0; i < 8; i++) this.spawn('chip', x, y, z + 0.8, { vx: rand(-4, 4), vy: rand(-4, 4), vz: rand(2, 6), size: rand(0.05, 0.1), color: '#d99a56', life: 0.7 });
        this.shockwave(x, y, 1.6, '#fff');
        break;
      case 'vehicle':
        this.shockwave(x, y, 2.2, '#ffbe2e');
        for (let i = 0; i < 8; i++) this.dust(x, y);
        break;
      case 'crush':
        this.shockwave(x, y, 2.4, '#c9a6ff');
        for (let i = 0; i < 12; i++) this.dust(x, y);
        this.decal('crack', x, y, 0.9);
        break;
      case 'shock':
        for (let i = 0; i < 10; i++) this.spark(x, y, z + 0.6, '#8fd3ff');
        break;
      case 'slap':
        for (let i = 0; i < 3; i++) this.spawn('star', x, y, z + 1, { vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(2, 4), g: 6, life: 0.6, size: 0.14, color: '#ffd23f' });
        break;
      case 'burn':
        for (let i = 0; i < 4; i++) this.smoke(x, y, z + 0.6, '#59628a');
        break;
      default:
        for (let i = 0; i < 4; i++) this.dust(x, y);
    }
  }

  boom(x: number, y: number, r: number, calm: boolean): void {
    this.decal('scorch', x, y, r * 0.55);
    this.shockwave(x, y, r * 1.5, '#ffe27a');
    this.shockwave(x, y, r * 1.1, '#ff8a2b');
    this.bursts.push({ x: isoX(x, y), y: isoY(x, y, 0.9), t: 0, life: 0.62, kind: 'blast', word: pick(STYLE.blast.words), size: 0.95 + r * 0.24, rot: rand(-0.2, 0.2) });
    if (calm) return;
    const n = this.quality === 'low' ? 10 : 24;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const v = rand(2, 9);
      this.spawn('chip', x, y, 0.3, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(3, 10), size: rand(0.05, 0.13), color: pick(['#ff8a2b', '#ffd23f', '#e0452f', '#4a5a92']), life: rand(0.6, 1.4) });
    }
    for (let i = 0; i < n / 2; i++) {
      const a = rand(0, TAU);
      this.spawn('smoke', x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, 0.4, {
        vx: Math.cos(a) * rand(0.5, 2.4), vy: Math.sin(a) * rand(0.5, 2.4), vz: rand(1, 3), g: -0.6, life: rand(0.7, 1.7), size: rand(0.3, 0.6), color: pick(['#59628a', '#7b86b3', '#3a4266']), spin: rand(-1, 1),
      });
    }
  }

  smash(kind: ThingKind, x: number, y: number, z: number, a: number): void {
    const d = DEBRIS[kind];
    if (!d) return;
    const n = this.quality === 'low' ? Math.ceil(d.n / 3) : this.quality === 'high' ? d.n : Math.ceil(d.n * 0.65);
    for (let i = 0; i < n; i++) {
      const q = Number.isFinite(a) && Math.random() < 0.6 ? a + rand(-1, 1) : rand(0, TAU);
      const v = rand(1, 7);
      const paper = d.shape === 'paper';
      this.spawn(d.shape, x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + rand(0.2, 1.3), {
        vx: Math.cos(q) * v, vy: Math.sin(q) * v, vz: rand(2, paper ? 8 : 6), g: paper ? 4.5 : 15, size: rand(0.07, 0.19), color: pick(d.colors), life: rand(1.4, paper ? 4.5 : 3),
      });
    }
    this.shockwave(x, y, 1.3, '#dbe3ff');
  }

  splash(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const v = rand(0.5, 3.5);
      this.spawn('drop', x, y, 0.2, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(4, 9), size: rand(0.06, 0.12), color: pick(['#bfe4ff', '#8fc3ff', '#fff']), life: 0.9 });
    }
  }
  spark(x: number, y: number, z: number, color: string): void {
    this.spawn('spark', x, y, z, { vx: rand(-6, 6), vy: rand(-6, 6), vz: rand(-1, 6), g: 12, life: rand(0.2, 0.45), size: 0.08, color, spin: 0 });
  }
  dust(x: number, y: number): void {
    this.spawn('dust', x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), 0.05, { vx: rand(-1.4, 1.4), vy: rand(-1.4, 1.4), vz: rand(0.4, 1.4), g: 0, life: rand(0.25, 0.5), size: rand(0.12, 0.22), color: '#c9d5ff', spin: 0 });
  }
  smoke(x: number, y: number, z: number, color = '#7b86b3'): void {
    this.spawn('smoke', x + rand(-0.15, 0.15), y + rand(-0.15, 0.15), z, { vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), vz: rand(0.9, 1.8), g: -0.3, life: rand(0.6, 1.2), size: rand(0.16, 0.3), color, spin: rand(-1, 1) });
  }
  confetti(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      this.spawn('confetti', x + rand(-1.4, 1.4), y + rand(-1.4, 1.4), rand(2.5, 3.6), { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(0, 2), g: 4, life: rand(1, 2), size: rand(0.07, 0.12), color: pick([PAL.rose, PAL.lamp, PAL.mint, PAL.sky2]) });
    }
  }
  shockwave(x: number, y: number, r: number, color: string): void {
    this.rings.push({ x, y, t: 0, life: 0.4, r, color: `ground:${color}` });
    if (this.rings.length > 24) this.rings.shift();
  }
  number(x: number, y: number, z: number, text: string, color: string, size: number): void {
    this.nums.push({ x: isoX(x, y) + rand(-0.25, 0.25), y: isoY(x, y, z + 1.5), t: 0, text, color, size, vx: rand(-0.5, 0.5) });
    if (this.nums.length > 26) this.nums.shift();
  }
  kick(k: number): void {
    this.shake = Math.min(1, Math.max(this.shake, k));
  }

  /* ---------- drawing ---------- */

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 2.6);
    for (const p of this.pool) {
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.on = false;
        continue;
      }
      if (p.rest) continue;
      // Paper and feathers sway down instead of dropping.
      const light = p.shape === 'feather' || p.shape === 'paper' || p.shape === 'confetti';
      if (light) {
        const drag = Math.exp(-dt * 1.9);
        p.vx = p.vx * drag + Math.sin(p.life * 6 + p.rot) * dt * 2.2;
        p.vy *= drag;
        if (p.vz < -1.1) p.vz = -1.1;
      }
      p.vz -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt;
      if (p.z <= 0 && p.g > 0) {
        p.z = 0;
        if (p.shape === 'drop' || p.shape === 'spark') p.on = false;
        else if (light || p.vz > -2) p.rest = true;
        else {
          p.vz *= -0.4;
          p.vx *= 0.6;
          p.vy *= 0.6;
          p.spin *= 0.5;
        }
      }
    }
    for (const list of [this.bursts, this.rings, this.nums]) for (const b of list) b.t += dt;
    this.bursts = this.bursts.filter((b) => b.t < b.life);
    this.rings = this.rings.filter((b) => b.t < b.life);
    this.nums = this.nums.filter((b) => b.t < 0.95);
  }

  /** Marks the night leaves on the ground. Drawn under everything. */
  drawGround(c: Ctx): void {
    const pen = new Pen(c);
    for (const d of this.decals) {
      pen.onGround(d.x, d.y, 0, (k) => {
        k.rotate(d.rot);
        if (d.kind === 'scorch') {
          for (const [r, a] of [[1, 0.28], [0.72, 0.34], [0.42, 0.4]] as const) {
            k.fillStyle = `rgba(14,16,30,${a})`;
            k.beginPath();
            for (let i = 0; i < 18; i++) {
              const q = (i / 18) * TAU;
              const w = d.size * r * (i % 2 ? 0.78 : 1.12 + Math.sin(i * 7 + d.rot * 9) * 0.14);
              k.lineTo(Math.cos(q) * w, Math.sin(q) * w);
            }
            k.fill();
          }
        } else if (d.kind === 'crack') {
          k.strokeStyle = 'rgba(14,16,30,.6)';
          k.lineWidth = 0.06;
          k.beginPath();
          for (let i = 0; i < 7; i++) {
            const q = (i / 7) * TAU;
            k.moveTo(0, 0);
            k.lineTo(Math.cos(q) * d.size * 0.5, Math.sin(q) * d.size * 0.5);
            k.lineTo(Math.cos(q + 0.3) * d.size * (0.8 + (i % 3) * 0.2), Math.sin(q + 0.3) * d.size * (0.8 + (i % 3) * 0.2));
          }
          k.stroke();
        } else if (d.kind === 'soda' || d.kind === 'wet') {
          k.fillStyle = withAlpha(d.color, 0.5);
          k.beginPath();
          k.ellipse(0, 0, d.size, d.size * 0.6, 0, 0, TAU);
          k.ellipse(d.size * 1.1, 0.1, d.size * 0.3, d.size * 0.25, 0, 0, TAU);
          k.fill();
        } else if (d.kind === 'skid') {
          k.rotate(-d.rot + d.size);
          k.fillStyle = 'rgba(14,16,30,.45)';
          k.fillRect(-0.35, -0.55, 0.7, 0.17);
          k.fillRect(-0.35, 0.38, 0.7, 0.17);
        } else {
          k.fillStyle = d.color;
          k.beginPath();
          k.ellipse(0, 0, d.size, d.size * 0.4, 0, 0, TAU);
          k.fill();
        }
      });
    }
    for (const r of this.rings) {
      if (!r.color.startsWith('ground:') || r.t < 0) continue;
      const q = r.t / r.life;
      pen.onGround(r.x, r.y, 0.03, (k) => {
        k.strokeStyle = withAlpha(r.color.slice(7), 0.85 * (1 - q));
        k.lineWidth = 0.3 * (1 - q) + 0.03;
        k.beginPath();
        k.arc(0, 0, r.r * (1 - (1 - q) ** 3), 0, TAU);
        k.stroke();
      });
    }
  }

  drawAir(c: Ctx): void {
    for (const p of this.pool) {
      if (!p.on) continue;
      const x = isoX(p.x, p.y);
      const y = isoY(p.x, p.y, p.z);
      const fade = Math.min(1, (p.life / p.max) * 3);
      c.globalAlpha = fade;
      c.fillStyle = p.color;
      const s = p.size;
      switch (p.shape) {
        case 'smoke': {
          const grow = 1 + (1 - p.life / p.max) * 1.3;
          c.globalAlpha = 0.65 * Math.min(1, (p.life / p.max) * 1.6);
          c.beginPath();
          c.arc(x, y, s * grow, 0, TAU);
          c.arc(x + s * 0.8 * grow, y - s * 0.3, s * 0.7 * grow, 0, TAU);
          c.arc(x - s * 0.7 * grow, y - s * 0.2, s * 0.65 * grow, 0, TAU);
          c.fill();
          break;
        }
        case 'dust':
          c.globalAlpha = 0.55 * fade;
          c.beginPath();
          c.arc(x, y, s * (1.6 - p.life / p.max), 0, TAU);
          c.fill();
          break;
        case 'spark': {
          const k = 0.045;
          c.strokeStyle = p.color;
          c.lineWidth = 0.055;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - isoX(p.vx, p.vy) * k, y - isoY(p.vx, p.vy, p.vz) * k);
          c.stroke();
          break;
        }
        case 'drop':
          c.beginPath();
          c.arc(x, y, s, 0, TAU);
          c.fill();
          break;
        case 'star':
          star(c, x, y, s);
          break;
        default: {
          c.save();
          c.translate(x, y);
          c.rotate(p.rot);
          c.beginPath();
          if (p.shape === 'feather') {
            c.moveTo(-s, 0);
            c.quadraticCurveTo(0, -s * 0.75, s, 0);
            c.quadraticCurveTo(0, s * 0.6, -s, 0);
            c.fill();
            c.strokeStyle = 'rgba(19,28,56,.45)';
            c.lineWidth = 0.02;
            c.beginPath();
            c.moveTo(-s * 1.3, 0);
            c.lineTo(s * 0.7, 0);
            c.stroke();
          } else if (p.shape === 'glass') {
            c.moveTo(-s, s * 0.6);
            c.lineTo(0, -s);
            c.lineTo(s * 0.8, s * 0.5);
            c.fill();
          } else {
            // Paper flutters edge-on; chips stay solid.
            const flat = p.shape === 'chip' ? 1 : 0.25 + 0.75 * Math.abs(Math.sin(p.rot * 1.7));
            c.fillRect(-s, -s * 0.65 * flat, s * 2, s * 1.3 * flat);
          }
          c.restore();
        }
      }
    }
    c.globalAlpha = 1;
    for (const r of this.rings) {
      if (r.color.startsWith('ground:') || r.t < 0) continue;
      const q = r.t / r.life;
      c.strokeStyle = withAlpha(r.color, 0.9 * (1 - q));
      c.lineWidth = 0.09 * (1 - q) + 0.02;
      c.beginPath();
      c.arc(r.x, r.y, 0.3 + r.r * q, 0, TAU);
      c.stroke();
    }
    for (const b of this.bursts) this.burst(c, b);
    this.drawNumbers(c);
  }

  private burst(c: Ctx, b: Burst): void {
    const st = STYLE[b.kind];
    const q = b.t / b.life;
    // Slam in oversized, hold for the eye, snap away.
    const k = q < 0.14 ? 1.5 - (q / 0.14) * 0.5 : q > 0.82 ? 1 - (q - 0.82) / 0.18 : 1 + Math.sin(q * 40) * 0.02;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.rot);
    c.scale(b.size * k, b.size * k);
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < st.points * 2; i++) {
      const a = (i / (st.points * 2)) * TAU;
      const r = i % 2 ? st.depth : 1 + (i % 4 ? 0.12 : -0.05);
      c.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.82);
    }
    c.closePath();
    c.globalAlpha = 0.95;
    c.fillStyle = st.fill;
    c.fill();
    c.strokeStyle = st.edge;
    c.lineWidth = 0.09;
    c.stroke();
    if (b.word) {
      c.scale(1 / 40, 1 / 40);
      c.rotate(-0.09);
      const f = b.word.length > 6 ? 17 : b.word.length > 4 ? 22 : 27;
      c.font = `${f}px Anton, Impact, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 6;
      c.strokeStyle = '#fff';
      c.strokeText(b.word, 0, 1);
      c.fillStyle = st.edge;
      c.fillText(b.word, 0, 1);
    }
    c.restore();
  }

  private drawNumbers(c: Ctx): void {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const n of this.nums) {
      const pop = n.t < 0.12 ? 0.5 + (n.t / 0.12) * 0.9 : 1.4 - Math.min(0.4, (n.t - 0.12) * 3);
      c.save();
      c.globalAlpha = Math.min(1, (0.95 - n.t) * 4);
      c.translate(n.x + n.vx * n.t, n.y - n.t * 1.5 + n.t * n.t * 0.9);
      c.scale((n.size * pop) / 24, (n.size * pop) / 24);
      c.font = '24px Anton, Impact, sans-serif';
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.strokeText(n.text, 0, 0);
      c.fillStyle = n.color;
      c.fillText(n.text, 0, 0);
      c.restore();
    }
  }
}
