import { ARENA, type Solid } from '../../shared/sim/arena.ts';
import type { MapId, StreetMap } from '../../shared/sim/chaos/maps.ts';
import { type Placed, thingSpec } from '../../shared/sim/chaos/things.ts';
import { makeRng, type Rng } from '../../shared/sim/rng.ts';
import { type Backdrop, BACKDROPS, DANCE, FLOOR, type Patch, PATCHES, type Plan, PLANS } from '../plan.ts';
import { drawPit, drawSlab, slabBounds } from './slabs.ts';
import { type Ctx, INK, isoX, isoY, PAL, Pen, shade, withAlpha, Z } from './iso.ts';
import { paintFountain, paintTree, stripGround, stripLeft, stripLights, stripRight } from './flatStrip.ts';
import { MACHINES } from './machines.ts';
import { BROKEN, paintVending } from './things.ts';

/** Tile-space extent of the whole model, buildings and base included. */
export interface Block { x0: number; y0: number; x1: number; y1: number; base: number; roadEnd: number }
export const BLOCKS: Record<MapId, Block> = {
  corner: { x0: -5, y0: -5, x1: 18, y1: 13, base: 2.5, roadEnd: 19.6 },
  strip: { x0: -5, y0: -5, x1: 30, y1: 20.4, base: 2.5, roadEnd: 31.6 },
  yard: { x0: -4, y0: -4, x1: 36, y1: 28, base: 5, roadEnd: 36 },
  district: { x0: -5, y0: -5, x1: 40, y1: 32, base: 2.5, roadEnd: 41.6 },
  penthouse: { x0: -4, y0: -4, x1: 36, y1: 28, base: 9, roadEnd: 36 },
  canal: { x0: -4, y0: -4, x1: 36, y1: 30, base: 2.6, roadEnd: 36 },
  mine: { x0: -4, y0: -4, x1: 36, y1: 28, base: 5, roadEnd: 36 },
  forest: { x0: -4, y0: -4, x1: 36, y1: 30, base: 5, roadEnd: 36 },
  site: { x0: -4, y0: -4, x1: 34, y1: 28, base: 6, roadEnd: 34 },
  deadletter: { x0: -1, y0: -1, x1: 34, y1: 29, base: 6, roadEnd: 34 },
  lantern: { x0: 0, y0: 0, x1: 52, y1: 44, base: 9, roadEnd: 52 },
  airport: { x0: -1, y0: -1, x1: 38, y1: 30, base: 2.6, roadEnd: 38 },
  desert: { x0: -4, y0: -4, x1: 38, y1: 30, base: 6, roadEnd: 38 },
  casino: { x0: -1, y0: -1, x1: 36, y1: 30, base: 6, roadEnd: 36 },
  manor: { x0: -1, y0: -1, x1: 34, y1: 28, base: 2.6, roadEnd: 34 },
};
/** What the drawing of each one covers, in screen units. */
export const BOUNDS: Record<MapId, { left: number; right: number; top: number; bottom: number }> = {
  corner: { left: -19, right: 25.2, top: -13.2, bottom: 19.2 },
  strip: { left: -26.4, right: 37.2, top: -13.2, bottom: 29.1 },
  yard: { left: -36, right: 42, top: -13, bottom: 45 },
  district: { left: -38, right: 47.2, top: -13.2, bottom: 40.7 },
  penthouse: { left: -36, right: 42, top: -13, bottom: 44 },
  canal: { left: -38, right: 42, top: -13, bottom: 45 },
  mine: { left: -36, right: 42, top: -13, bottom: 44 },
  forest: { left: -38, right: 42, top: -13, bottom: 45 },
  site: { left: -36, right: 40, top: -13, bottom: 44 },
  deadletter: { left: -36, right: 40, top: -13, bottom: 45 },
  lantern: { left: -45, right: 53, top: -15, bottom: 58 },
  airport: { left: -38, right: 44, top: -13, bottom: 46 },
  desert: { left: -38, right: 44, top: -13, bottom: 48 },
  casino: { left: -38, right: 42, top: -13, bottom: 46 },
  manor: { left: -36, right: 40, top: -13, bottom: 43 },
};
/** The rooftop sign: a corner box whose two faces carry one word each. */
export const SIGN = { a: -4.7, b: 0.2, z: 3.7, h: 2.25 };

export interface Baked {
  canvas: HTMLCanvasElement;
  /** Pixels per tile unit it was drawn at. */
  s: number;
}
export interface Sprite extends Baked {
  /** Tile-unit offset of the sprite's top-left from the world origin (or its anchor). */
  ox: number;
  oy: number;
}

function sheet(s: number, left: number, top: number, right: number, bottom: number, draw: (p: Pen, c: Ctx) => void): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((right - left) * s);
  canvas.height = Math.ceil((bottom - top) * s);
  const c = canvas.getContext('2d')!;
  c.scale(s, s);
  c.translate(-left, -top);
  draw(new Pen(c), c);
  return { canvas, s, ox: left, oy: top };
}

/* ---------- facades ---------- */

export function windows(c: Ctx, rnd: Rng, w: number, h: number, cols: number, rows: number, top = 0.35, bottom = 0.35): void {
  const cw = w / cols;
  const ch = (h - top - bottom) / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const r = rnd();
      const x = i * cw + cw * 0.24;
      const y = top + j * ch + ch * 0.14;
      const ww = cw * 0.52;
      const hh = ch * 0.66;
      c.fillStyle = 'rgba(19,28,56,.45)';
      c.fillRect(x - 0.05, y - 0.05, ww + 0.1, hh + 0.12);
      c.fillStyle = r < 0.46 ? PAL.windowOn : r < 0.6 ? PAL.windowDim : PAL.windowOff;
      c.fillRect(x, y, ww, hh);
      if (r < 0.14) {
        // Somebody is still up.
        c.fillStyle = withAlpha(INK, 0.75);
        c.beginPath();
        c.ellipse(x + ww / 2, y + hh, ww * 0.3, hh * 0.55, 0, Math.PI, 0);
        c.fill();
      } else if (r < 0.6) {
        c.fillStyle = 'rgba(19,28,56,.28)';
        c.fillRect(x + ww / 2 - 0.02, y, 0.04, hh);
      }
    }
  }
}

export function signText(c: Ctx, text: string, x: number, y: number, size: number, color: string, width?: number): void {
  c.save();
  c.translate(x, y);
  c.scale(1, 1 / Z);
  c.font = `${size * 20}px Anton, Impact, sans-serif`;
  c.scale(1 / 20, 1 / 20);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  if (width) {
    const w = c.measureText(text).width;
    c.scale((width * 20) / w, 1);
  }
  c.lineJoin = 'round';
  for (const [lw, a] of [[12, 0.12], [7, 0.2]] as const) {
    c.lineWidth = lw * size;
    c.strokeStyle = withAlpha(color, a);
    c.strokeText(text, 0, 0);
  }
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}

export function board(c: Ctx, x: number, y: number, w: number, h: number, color = '#1a2450'): void {
  c.fillStyle = INK;
  c.fillRect(x - 0.05, y - 0.05, w + 0.1, h + 0.1);
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

export function awning(p: Pen, x: number, y: number, z: number, w: number, out: number, a: string, b: string): void {
  const n = Math.round(w / 0.35);
  for (let i = 0; i < n; i++) {
    const x0 = x + (w * i) / n;
    const x1 = x + (w * (i + 1)) / n;
    p.poly(i % 2 ? a : b, [x0, y, z], [x1, y, z], [x1, y + out, z - 0.32], [x0, y + out, z - 0.32]);
    p.poly(shade(i % 2 ? a : b, -0.2), [x0, y + out, z - 0.32], [x1, y + out, z - 0.32], [x1, y + out, z - 0.46], [x0, y + out, z - 0.46]);
  }
}

export function parapet(p: Pen, color: string, x: number, y: number, z: number, w: number, d: number): void {
  const t = 0.16;
  p.ground(shade(color, -0.3), x + t, y + t, w - t * 2, d - t * 2, z - 0.12);
  p.box(shade(color, 0.12), x, y, z - 0.05, w, t, 0.12);
  p.box(shade(color, 0.12), x, y, z - 0.05, t, d, 0.12);
  p.box(shade(color, 0.12), x + w - t, y, z - 0.05, t, d, 0.12);
  p.box(shade(color, 0.12), x, y + d - t, z - 0.05, w, t, 0.12);
}

/* ---------- the block ---------- */

export function bakeCity(s: number, map: StreetMap): Sprite {
  const b = BOUNDS[map.id];
  const strip = !!map.strip;
  const plan = PLANS[map.id];
  if (plan) return sheet(s, b.left, b.top, b.right, b.bottom, (p, c) => elsewhere(p, c, map, plan));
  return sheet(s, b.left, b.top, b.right, b.bottom, (p, c) => {
    const rnd = makeRng(20);
    base(p, c, BLOCKS[map.id]);
    ground(p, c, rnd, map);
    tower(p, rnd);
    leftRow(p, rnd);
    if (strip) stripLeft(p, rnd);
    rightRow(p, c, rnd);
    if (strip) stripRight(p, c, rnd);
    if (map.id === 'district') backdrops(p, rnd);
    lights(p, map);
    if (strip) stripLights(p);
  });
}

function base(p: Pen, c: Ctx, block: Block): void {
  const { x0, y0, x1, y1, base: b, roadEnd } = block;
  // A soft shadow so the model sits on something instead of floating.
  c.save();
  c.fillStyle = 'rgba(14,20,46,.35)';
  c.translate(isoX((x0 + x1) / 2, (y0 + y1) / 2), isoY((x0 + x1) / 2, (y0 + y1) / 2, -b) + 0.3);
  c.scale(1, 0.5);
  c.rotate(Math.PI / 4);
  const [w, d] = [(x1 - x0) * 1.444, (y1 - y0) * 1.444];
  c.fillRect(-w / 2, -d / 2, w, d);
  c.restore();

  p.left(PAL.slabL, x0, y1, -b, x1 - x0, b);
  p.right(PAL.slabR, x1, y0, -b, y1 - y0, b);
  // Road stub off the front edge, where the taxi leaves.
  const { y0: r0, y1: r1 } = ARENA.road;
  p.left(shade(PAL.slabL, 0.05), x1, r1, -0.5, roadEnd - x1, 0.5);
  p.right(shade(PAL.slabR, 0.06), roadEnd, r0, -0.5, r1 - r0, 0.5);

  p.onLeft(x0, y1, 0, (k) => {
    k.fillStyle = '#7486c2';
    k.fillRect(0, 0, x1 - x0, 0.24);
    k.fillStyle = '#354682';
    k.fillRect(0, 0.24, x1 - x0, 0.3);
    // Subway bore: the train itself is animated by the stage.
    k.fillStyle = INK;
    k.fillRect(1.5, 0.95, 20, 1.15);
    k.fillStyle = '#1c2850';
    k.fillRect(1.6, 1.05, 19.8, 0.95);
    k.fillStyle = '#3f5196';
    for (let i = 0; i < 6; i++) k.fillRect(1.5 + i * 3.96, 0.95, 0.2, 1.15);
  });
  p.onRight(x1, y1, 0, (k) => {
    k.fillStyle = '#5a6bab';
    k.fillRect(0, 0, y1 - y0, 0.24);
    k.fillStyle = '#28356a';
    k.fillRect(0, 0.24, y1 - y0, 0.3);
    k.lineCap = 'round';
    for (const [y, col, w] of [[0.95, '#3a4a88', 0.22], [1.45, '#8a5b46', 0.14], [1.85, '#33427c', 0.3]] as const) {
      k.strokeStyle = col;
      k.lineWidth = w;
      k.beginPath();
      k.moveTo(0.4, y);
      k.lineTo(7.5, y);
      k.lineTo(8.2, y + 0.25);
      k.lineTo(17.4, y + 0.25);
      k.stroke();
    }
    // A basement flat with the light left on, at the shop end of the street.
    k.translate(y1 - 13, 0);
    k.fillStyle = INK;
    k.fillRect(11.4, 0.75, 2.7, 1.25);
    k.fillStyle = '#e59a5a';
    k.fillRect(11.5, 0.85, 2.5, 1.05);
    k.fillStyle = '#b8653b';
    k.fillRect(11.5, 1.6, 2.5, 0.3);
    k.fillStyle = INK;
    k.fillRect(12, 1.35, 0.9, 0.3);
    k.beginPath();
    k.arc(12.45, 1.3, 0.2, 0, 7);
    k.fill();
  });
}

function ground(p: Pen, c: Ctx, rnd: Rng, map: StreetMap): void {
  const { x0, y0, x1, y1, roadEnd } = BLOCKS[map.id];
  const { y0: r0, y1: r1 } = ARENA.road;
  p.ground(PAL.walk, x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = PAL.walkLine;
  c.lineWidth = 0.05;
  c.beginPath();
  const line = (ax: number, ay: number, bx: number, by: number) => {
    c.moveTo(isoX(ax, ay), isoY(ax, ay));
    c.lineTo(isoX(bx, by), isoY(bx, by));
  };
  for (let x = 0; x < x1; x += 1.5) {
    line(x, 0, x, r0);
    line(x, r1, x, y1);
  }
  for (const y of [1.5, 3, 4.5, 10, 11.5]) line(0, y, x1, y);
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const gx = Math.floor(rnd() * (map.w / 1.5)) * 1.5;
    const top = rnd() < 0.5;
    const gy = top ? Math.floor(rnd() * 3) * 1.5 : 10 + Math.floor(rnd() * 2) * 1.5;
    p.ground(withAlpha(rnd() < 0.5 ? '#6b7db8' : '#4a5a92', 0.55), gx, gy, 1.5, 1.5);
  }

  // The park and the car park are where they are, however far the street goes on.
  if (map.strip) stripGround(p, c, rnd, 30, 20.4);
  if (map.id === 'district') patches(p);

  // Road, sunk a touch below the kerbs.
  p.ground(PAL.road, x0, r0, roadEnd - x0, r1 - r0);
  p.ground(PAL.curb, 0, r0 - 0.16, x1, 0.16);
  p.ground(PAL.curb, 0, r1, x1, 0.16);
  p.ground('rgba(15,22,48,.45)', 0, r0, roadEnd, 0.14);
  const mid = (r0 + r1) / 2;
  for (let x = 0.4; x < roadEnd - 0.6; x += 1.6) if (x < 2.6 || x > 4.8) p.ground(PAL.roadLine, x, mid - 0.06, 0.85, 0.12);
  for (let i = 0; i < 6; i++) p.ground('#aebbe6', 2.95, r0 + 0.28 + i * 0.56, 1.7, 0.3);
  // Puddles hold a little of the nearest sign's colour.
  for (const [x, y, rx, col] of [[7.3, 8.1, 0.9, PAL.rose], [15.2, 5.9, 0.7, PAL.mint], [11, 6.2, 0.5, PAL.sky2], [1.4, 8, 0.6, PAL.lamp]] as const) {
    p.onGround(x, y, 0, (k) => {
      k.beginPath();
      k.ellipse(0, 0, rx, rx * 0.6, 0.4, 0, 7);
      k.fillStyle = '#25305c';
      k.fill();
      k.beginPath();
      k.ellipse(rx * 0.1, 0, rx * 0.7, rx * 0.34, 0.4, 0, 7);
      k.fillStyle = withAlpha(col, 0.3);
      k.fill();
    });
  }
  p.onGround(12.6, 7.9, 0, (k) => {
    k.beginPath();
    k.arc(0, 0, 0.42, 0, 7);
    k.fillStyle = '#3f4d82';
    k.fill();
    k.strokeStyle = '#1e2850';
    k.lineWidth = 0.07;
    k.stroke();
    k.beginPath();
    k.moveTo(-0.25, 0);
    k.lineTo(0.25, 0);
    k.moveTo(0, -0.25);
    k.lineTo(0, 0.25);
    k.stroke();
  });
  // Front railing posts mark the edge you cannot walk past.
  for (const [ax, ay, dx, dy, n] of [[0, y1, 1.5, 0, Math.floor(x1 / 1.5) + 1], [x1, 0, 0, 1.5, 4], [x1, 9.2, 0, 1.25, Math.floor((y1 - 9.2) / 1.25) + 1]] as const) {
    for (let i = 0; i < n; i++) p.box('#8c9bd0', ax + dx * i - 0.06, ay + dy * i - 0.06, 0, 0.12, 0.12, 0.42);
  }
  // Red carpet at the club door.
  p.ground('#b2304f', 2.25, 0, 1.3, 1.5);
  p.ground('#d9476a', 2.4, 0, 1, 1.5);
}

/** The new part of town: flat colours, until somebody has said it is in the right place. */
function patches(p: Pen, list: readonly Patch[] = PATCHES): void {
  for (const q of list) {
    p.ground(q.color, q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, q.z);
    if (!q.joints) continue;
    for (let x = q.x0 + q.joints.every; x < q.x1; x += q.joints.every) p.ground(q.joints.color, x, q.y0, 0.05, q.y1 - q.y0);
    for (let y = q.y0 + q.joints.every; y < q.y1; y += q.joints.every) p.ground(q.joints.color, q.x0, y, q.x1 - q.x0, 0.05);
  }
  if (list === PATCHES) for (let i = 0; i < FLOOR.cols; i++) for (let j = 0; j < Math.floor(FLOOR.rows); j++) p.ground(withAlpha(DANCE[(i * 2 + j * 3) % DANCE.length]!, 0.75), FLOOR.x + i * FLOOR.size, FLOOR.y + j * FLOOR.size, FLOOR.size - 0.06, FLOOR.size - 0.06);
}
/** Somewhere that is not on the corner. */
function elsewhere(p: Pen, c: Ctx, map: StreetMap, plan: Plan): void {
  const rnd = makeRng(20);
  const { x0, y0, x1, y1, base: deep } = BLOCKS[map.id];
  const { color, windows: lit } = plan.skin;
  p.left(color, x0, y1, -deep, x1 - x0, deep);
  p.right(shade(color, -0.25), x1, y0, -deep, y1 - y0, deep);
  if (lit) {
    p.onLeft(x0, y1, 0, (k) => windows(k, rnd, x1 - x0, deep, 20, 6, 0.4, 0.2));
    p.onRight(x1, y1, 0, (k) => windows(k, rnd, y1 - y0, deep, 16, 6, 0.4, 0.2));
  }
  p.ground(shade(color, 0.1), x0, y0, x1 - x0, y1 - y0);
  patches(p, plan.patches.filter((q) => !q.z));
  backdrops(p, rnd, plan.backdrops);
  const { arch, pipe, sign, fall } = plan;
  if (arch) {
    p.box('#6a5a9a', -4, arch.y0, arch.h, 4, arch.y1 - arch.y0, 1.5);
    p.right('#0b1030', 0, arch.y0, 0, arch.y1 - arch.y0, arch.h);
  }
  if (pipe) p.box('#6fbf9a', 0, pipe.y - 0.55, pipe.z - 0.55, 0.6, 1.1, 1.1);
  if (fall) {
    p.right('#4fa8e0', x1, fall.y0, -deep, fall.y1 - fall.y0, deep + fall.top);
    for (let y = fall.y0 + 0.3; y < fall.y1; y += 0.6) p.right('#a9dcf8', x1, y, -deep, 0.14, deep + fall.top);
  }
  if (sign) p.onLeft(sign.x, sign.y, sign.z + sign.h, (k) => {
    k.font = `${sign.h * 1.1}px Anton, Impact, sans-serif`;
    k.textBaseline = 'middle';
    k.fillStyle = INK;
    k.fillText(sign.text, 0.08, sign.h * 0.55 + 0.06, sign.w);
    k.fillStyle = sign.color;
    k.fillText(sign.text, 0, sign.h * 0.55, sign.w);
  });
  const up = plan.past === 'water' ? 1.2 : 0;
  for (let x = 0; x <= map.w; x += 1.5) p.box('#8c9bd0', x - 0.06, map.d - 0.12, up, 0.12, 0.12, 0.5);
  for (let y = 0; y <= map.d; y += 1.5) if (!fall || y < fall.y0 || y > fall.y1) p.box('#8c9bd0', map.w - 0.12, y - 0.06, up, 0.12, 0.12, 0.5);
  void c;
}
function backdrops(p: Pen, rnd: Rng, list: readonly Backdrop[] = BACKDROPS): void {
  for (const b of list) {
    p.box(b.color, b.x, b.y, 0, b.w, b.d, b.h);
    parapet(p, b.color, b.x, b.y, b.h + 0.05, b.w, b.d);
    if (b.y < 0) p.onLeft(b.x, 0, b.h, (c) => windows(c, rnd, b.w, b.h, Math.round(b.w), b.rows, 0.4, 0.2));
    else p.onRight(0, b.y + b.d, b.h, (c) => windows(c, rnd, b.d, b.h, Math.round(b.d), b.rows, 0.4, 0.2));
  }
}

function tower(p: Pen, rnd: Rng): void {
  const col = '#4759a6';
  const { a, b, z, h } = SIGN;
  p.box(col, -4.4, -4.4, 0, 4.4, 4.4, 3.4);
  p.onLeft(-4.4, 0, 3.4, (c) => windows(c, rnd, 4.4, 3.4, 5, 3, 0.4, 0.2));
  p.onRight(0, 0, 3.4, (c) => windows(c, rnd, 4.4, 3.4, 5, 3, 0.4, 0.2));
  for (const [x, y] of [[-4.3, -0.4], [-0.4, -0.4], [-0.4, -4.3], [-2.3, -0.4], [-0.4, -2.3]] as const) p.box('#2a3768', x, y, 3.4, 0.2, 0.2, z - 3.4);
  p.box('#1b2654', a, a, z, b - a, b - a, h, '#33427c');
  p.onLeft(a, b, z + h, (c) => rim(c, b - a, h));
  p.onRight(b, b, z + h, (c) => rim(c, b - a, h));
}
function rim(c: Ctx, w: number, h: number): void {
  c.strokeStyle = '#3e4f93';
  c.lineWidth = 0.09;
  c.strokeRect(0.08, 0.08, w - 0.16, h - 0.16);
  c.fillStyle = PAL.lamp;
  const n = Math.round(w / 0.32);
  for (let i = 0; i <= n; i++) {
    for (const y of [0.08, h - 0.08]) {
      c.beginPath();
      c.arc(0.08 + ((w - 0.16) * i) / n, y, 0.045, 0, 7);
      c.fill();
    }
  }
}

function leftRow(p: Pen, rnd: Rng): void {
  // Hotel
  const hotel = '#d9576d';
  p.box(hotel, -3.9, 0.35, 0, 3.9, 4.5, 3.0);
  parapet(p, hotel, -3.9, 0.35, 3.05, 3.9, 4.5);
  p.onRight(0, 4.85, 3.0, (c) => {
    c.save();
    c.translate(1.05, 0);
    windows(c, rnd, 3.4, 2.1, 4, 2, 0.35, 0);
    c.restore();
    board(c, 0.22, 0.25, 0.62, 2.2);
    [...'HOTEL'].forEach((ch, i) => signText(c, ch, 0.53, 0.5 + i * 0.42, 0.42, PAL.lamp));
    c.fillStyle = INK;
    c.fillRect(2.2, 2.12, 1.1, 0.88);
    c.fillStyle = PAL.windowOn;
    c.fillRect(2.28, 2.2, 0.44, 0.8);
    c.fillRect(2.78, 2.2, 0.44, 0.8);
  });

  // Tunnel the taxi comes out of
  const stone = '#5b6db0';
  p.box(stone, -3.9, 4.95, 0, 3.9, 4.1, 2.75);
  p.onRight(0, 9.05, 2.75, (c) => {
    c.fillStyle = shade(stone, -0.4);
    c.beginPath();
    c.roundRect(0.18, 0.82, 3.74, 2, [1.1, 1.1, 0, 0]);
    c.fill();
    c.fillStyle = '#0f1734';
    c.beginPath();
    c.roundRect(0.36, 0.98, 3.38, 1.9, [1, 1, 0, 0]);
    c.fill();
    board(c, 1.02, 0.2, 2.06, 0.46, '#e9c46a');
    c.save();
    signText(c, 'CLEARANCE: 1 OWL', 2.05, 0.43, 0.32, INK, 1.8);
    c.restore();
  });

  // Arcade
  const arcade = '#3f74dc';
  p.box(arcade, -3.9, 9.35, 0, 3.9, 3.65, 2.3);
  parapet(p, arcade, -3.9, 9.35, 2.35, 3.9, 3.65);
  p.onRight(0, 13, 2.3, (c) => {
    board(c, 0.25, 0.22, 3.15, 0.72);
    signText(c, 'ARCADE', 1.83, 0.58, 0.6, PAL.mint, 2.6);
    c.fillStyle = INK;
    c.fillRect(0.35, 1.12, 1.6, 0.9);
    ['#ff5d8f', '#6ff2cf', '#ffc857'].forEach((col, i) => {
      c.fillStyle = shade(col, -0.45);
      c.fillRect(0.45 + i * 0.5, 1.3, 0.4, 0.72);
      c.fillStyle = col;
      c.fillRect(0.5 + i * 0.5, 1.36, 0.3, 0.26);
    });
    c.fillStyle = INK;
    c.fillRect(2.3, 1.12, 0.85, 1.18);
    c.fillStyle = '#8fd3ff';
    c.fillRect(2.38, 1.2, 0.69, 1.1);
  });
  p.onLeft(-3.9, 13, 2.3, (c) => windows(c, rnd, 3.9, 2.3, 3, 2, 0.3, 0.2));
}

function rightRow(p: Pen, c: Ctx, rnd: Rng): void {
  // The Roost, the club everyone is trying to get into
  const club = '#7c5ad6';
  p.box(club, 0.35, -3.9, 0, 4.9, 3.9, 2.55);
  parapet(p, club, 0.35, -3.9, 2.6, 4.9, 3.9);
  p.onLeft(0.35, 0, 2.55, (k) => {
    board(k, 0.75, 0.2, 3.5, 0.78);
    signText(k, 'THE ROOST', 2.5, 0.59, 0.66, PAL.rose, 3);
    k.fillStyle = INK;
    k.fillRect(1.95, 1.2, 1.2, 1.35);
    const g = k.createLinearGradient(0, 1.2, 0, 2.55);
    g.addColorStop(0, '#ff9ebd');
    g.addColorStop(1, '#c42f66');
    k.fillStyle = g;
    k.fillRect(2.05, 1.28, 1, 1.27);
    for (const x of [0.5, 3.6]) {
      k.fillStyle = INK;
      k.fillRect(x, 1.3, 0.95, 0.8);
      k.fillStyle = '#4c338f';
      k.fillRect(x + 0.07, 1.37, 0.81, 0.66);
      k.fillStyle = PAL.mint;
      k.beginPath();
      k.arc(x + 0.35, 1.7, 0.14, 0, 7);
      k.fill();
      k.fillStyle = PAL.lamp;
      k.beginPath();
      k.arc(x + 0.62, 1.62, 0.1, 0, 7);
      k.fill();
    }
  });
  for (const x of [2, 3.75]) {
    p.box('#e9c46a', x - 0.05, 0.08, 0, 0.1, 0.1, 0.55);
    p.box('#e9c46a', x - 0.05, 0.9, 0, 0.1, 0.1, 0.55);
    c.strokeStyle = '#d9476a';
    c.lineWidth = 0.09;
    c.beginPath();
    c.moveTo(isoX(x, 0.13), isoY(x, 0.13, 0.5));
    c.quadraticCurveTo(isoX(x, 0.5), isoY(x, 0.5, 0.18), isoX(x, 0.95), isoY(x, 0.95, 0.5));
    c.stroke();
  }

  // Pizza shop
  const shop = '#e3962f';
  p.box(shop, 5.6, -3.6, 0, 3.6, 3.6, 2.8);
  parapet(p, shop, 5.6, -3.6, 2.85, 3.6, 3.6);
  // The name sits high, clear of the sign that hangs in front of it.
  p.onLeft(5.6, 0, 2.8, (k) => {
    board(k, 0.3, 0.16, 3, 0.6, '#8c2f22');
    signText(k, 'PIZZA BY THE SLICE', 1.8, 0.46, 0.44, '#fff3d6', 2.7);
    k.translate(0, 0.75);
    k.fillStyle = INK;
    k.fillRect(0.3, 1.02, 1.9, 0.8);
    k.fillStyle = PAL.windowOn;
    k.fillRect(0.38, 1.1, 1.74, 0.64);
    k.fillStyle = '#c9622f';
    k.fillRect(0.38, 1.52, 1.74, 0.22);
    k.fillStyle = INK;
    k.fillRect(2.45, 1.0, 0.85, 1.05);
    k.fillStyle = '#ffeab0';
    k.fillRect(2.53, 1.08, 0.69, 0.97);
  });
  awning(p, 5.7, 0, 1.2, 3.4, 0.36, '#d8402c', '#fff3e0');

  // Apartments
  const brick = '#b84a45';
  p.box(brick, 9.55, -3.9, 0, 4, 3.9, 3.35);
  parapet(p, brick, 9.55, -3.9, 3.4, 4, 3.9);
  p.onLeft(9.55, 0, 3.35, (k) => {
    windows(k, rnd, 4, 2.6, 4, 2, 0.35, 0);
    k.fillStyle = INK;
    k.fillRect(1.6, 2.3, 0.85, 1.05);
    k.fillStyle = '#5a7bd0';
    k.fillRect(1.68, 2.38, 0.69, 0.97);
    k.strokeStyle = '#1d2751';
    k.lineWidth = 0.06;
    k.beginPath();
    for (const y of [1.36, 2.42]) {
      k.moveTo(2.95, y);
      k.lineTo(3.95, y);
      for (let x = 2.95; x < 4; x += 0.2) {
        k.moveTo(x, y);
        k.lineTo(x, y - 0.3);
      }
      k.moveTo(2.95, y - 0.3);
      k.lineTo(3.95, y - 0.3);
    }
    k.moveTo(3.05, 1.36);
    k.lineTo(3.7, 2.42);
    k.stroke();
  });
  p.right(shade(brick, -0.24), 13.55, -3.9, 0, 3.9, 3.35);
  p.onRight(13.55, 0, 3.35, (k) => windows(k, rnd, 3.9, 1.2, 4, 1, 0.3, 0));
  // Water tank
  for (const [x, y] of [[10.4, -2.9], [11.5, -2.9], [11.5, -1.9]] as const) p.box('#2a3768', x, y, 3.35, 0.12, 0.12, 0.5);
  p.box('#8a5b46', 10.3, -3, 3.85, 1.4, 1.2, 0.9);
  p.poly('#5e3a31', [10.2, -3.1, 4.75], [11.8, -3.1, 4.75], [11, -2.4, 5.35]);
  p.poly('#7a4b3d', [10.2, -1.7, 4.75], [11.8, -1.7, 4.75], [11, -2.4, 5.35]);
  p.poly('#54332b', [11.8, -1.7, 4.75], [11.8, -3.1, 4.75], [11, -2.4, 5.35]);

  // Karaoke
  const kar = '#1f9d94';
  p.box(kar, 13.95, -3.9, 0, 4.05, 3.9, 3.1);
  parapet(p, kar, 13.95, -3.9, 3.15, 4.05, 3.9);
  p.onLeft(13.95, 0, 3.1, (k) => {
    board(k, 0.35, 0.22, 3.35, 0.72);
    signText(k, 'KARAOKE', 2.02, 0.58, 0.6, PAL.sky2, 2.8);
    k.translate(0, 0.7);
    k.fillStyle = INK;
    k.fillRect(0.4, 1.15, 1.9, 0.8);
    k.fillStyle = '#ff9ebd';
    k.fillRect(0.48, 1.23, 1.74, 0.64);
    k.fillStyle = INK;
    k.beginPath();
    k.arc(1, 1.62, 0.15, 0, 7);
    k.arc(1.6, 1.68, 0.13, 0, 7);
    k.fill();
    k.fillRect(0.85, 1.7, 0.3, 0.2);
    k.fillRect(1.47, 1.75, 0.26, 0.15);
    k.fillRect(2.7, 1.1, 0.85, 1.3);
    k.fillStyle = PAL.windowDim;
    k.fillRect(2.78, 1.18, 0.69, 1.22);
  });
  p.onRight(18, 0, 3.1, (k) => windows(k, rnd, 3.9, 2.7, 4, 2, 0.35, 0.2));
}

/** Coloured light spilling from signs and lamps onto the street. */
function lights(p: Pen, map: StreetMap): void {
  for (const s of map.layout) if (s.kind === 'lamp') p.pool(PAL.lamp, s.x, s.y, 2.6, 0.42);
  p.pool(PAL.rose, 2.9, 0.9, 2.3, 0.4);
  p.pool('#ffb84d', 7.4, 0.7, 1.9, 0.34);
  p.pool(PAL.sky2, 16, 0.8, 2.1, 0.3);
  p.pool(PAL.mint, 0.7, 11.2, 2, 0.3);
  p.pool(PAL.lamp, 0.6, 3, 1.6, 0.26);
}

/* ---------- things owls can walk behind ---------- */

const HEIGHT: Record<Solid['prop'], number> = {
  truck: 2.1,
  planter: 1.1,
  bench: 0.9,
  newsstand: 1.7,
  dumpster: 1.2,
  lamp: 3.2,
  hydrant: 0.8,
  cone: 0.7,
};

export function bakeProp(solid: Solid, s: number): Sprite {
  const b =
    solid.kind === 'rect'
      ? { x: solid.x, y: solid.y, w: solid.w, d: solid.d }
      : { x: solid.x - solid.r, y: solid.y - solid.r, w: solid.r * 2, d: solid.r * 2 };
  const pad = solid.prop === 'lamp' ? 1 : 0.45;
  return sheet(
    s,
    isoX(b.x, b.y + b.d) - pad,
    isoY(b.x, b.y, HEIGHT[solid.prop]) - pad,
    isoX(b.x + b.w, b.y) + pad,
    isoY(b.x + b.w, b.y + b.d) + pad,
    (p, c) => PROPS[solid.prop](p, c, b),
  );
}

/** A fixed Mayhem object in its current state. Wrecks spread out, so give them room. */
export function bakeFixed(p: Placed, broken: boolean, s: number, layout: readonly Placed[] = []): Sprite | null {
  if (p.pit) {
    const [x, y] = [p.x - p.size!.w / 2, p.y - p.size!.d / 2];
    return sheet(s, isoX(x, y + p.size!.d), isoY(x, y), isoX(x + p.size!.w, y), isoY(x + p.size!.w, y + p.size!.d), (pen) => drawPit(pen, p, layout));
  }
  if (p.size) {
    const b = slabBounds(p);
    return broken ? null : sheet(s, b.left, b.top, b.right, b.bottom, (pen) => drawSlab(pen, p));
  }
  const spec = thingSpec(p.kind);
  const w = spec.rect?.w ?? spec.radius * 2;
  const d = spec.rect?.d ?? spec.radius * 2;
  const b = { x: p.x - w / 2, y: p.y - d / 2, w, d };
  if (p.kind === 'fountain' || p.kind === 'tree') {
    const pad = 1;
    return sheet(
      s, isoX(b.x, b.y + b.d) - pad, isoY(b.x, b.y, 3) - pad, isoX(b.x + b.w, b.y) + pad, isoY(b.x + b.w, b.y + b.d) + pad,
      (pen, c) => (p.kind === 'tree' ? paintTree : paintFountain)(pen, c, b, broken),
    );
  }
  const paint = broken ? BROKEN[p.kind] : p.kind === 'vending' ? paintVending : MACHINES[p.kind];
  const classic = PROPS[p.kind as Solid['prop']];
  if (!paint && (broken || !classic)) return null;
  const pad = p.kind === 'lamp' ? 1.3 : broken ? 1 : 0.45;
  return sheet(
    s, isoX(b.x, b.y + b.d) - pad, isoY(b.x, b.y, spec.height + 0.2) - pad, isoX(b.x + b.w, b.y) + pad, isoY(b.x + b.w, b.y + b.d) + pad,
    (pen, c) => (paint ? paint(pen, c, p.x, p.y) : classic(pen, c, b)),
  );
}

type Box = { x: number; y: number; w: number; d: number };
const shadow = (p: Pen, { x, y, w, d }: Box) => p.ground('rgba(17,25,54,.38)', x - 0.1, y - 0.05, w + 0.3, d + 0.25);

const PROPS: Record<Solid['prop'], (p: Pen, c: Ctx, b: Box) => void> = {
  truck(p, _c, b) {
    shadow(p, b);
    const { x, y, w, d } = b;
    const bodyW = w - 1.15;
    for (const wx of [x + 0.5, x + bodyW - 0.75, x + w - 0.8]) {
      p.onLeft(wx, y + d, 0.42, (k) => {
        k.fillStyle = INK;
        k.beginPath();
        k.ellipse(0.25, 0.18, 0.3, 0.27, 0, 0, 7);
        k.fill();
        k.fillStyle = '#9aa8d6';
        k.beginPath();
        k.ellipse(0.25, 0.18, 0.13, 0.12, 0, 0, 7);
        k.fill();
      });
    }
    p.box('#f3ecdb', x, y, 0.28, bodyW, d, 1.62);
    p.box('#d8402c', x + bodyW, y + 0.08, 0.28, 1.1, d - 0.16, 1.0);
    p.right('#a9d8f5', x + w - 0.05, y + 0.25, 0.75, d - 0.5, 0.45);
    p.onLeft(x + bodyW, y + d - 0.08, 1.28, (k) => {
      k.fillStyle = '#a9d8f5';
      k.fillRect(0.35, 0.12, 0.6, 0.38);
    });
    p.right('#ffe9a8', x + w - 0.05, y + 0.18, 0.42, 0.26, 0.18);
    p.right('#ffe9a8', x + w - 0.05, y + d - 0.44, 0.42, 0.26, 0.18);
    p.onLeft(x, y + d, 1.9, (k) => {
      k.fillStyle = '#d8402c';
      k.fillRect(0, 1.28, bodyW, 0.16);
      k.fillStyle = INK;
      k.fillRect(0.3, 0.5, 1.5, 0.68);
      k.fillStyle = PAL.windowOn;
      k.fillRect(0.36, 0.56, 1.38, 0.56);
      k.fillStyle = '#b8652f';
      k.fillRect(0.36, 0.95, 1.38, 0.17);
      // A slice painted on the side
      k.translate(2.42, 0.72);
      k.fillStyle = '#e09a45';
      k.beginPath();
      k.moveTo(-0.38, -0.3);
      k.quadraticCurveTo(0, -0.45, 0.38, -0.3);
      k.lineTo(0, 0.45);
      k.closePath();
      k.fill();
      k.fillStyle = '#ffd35c';
      k.beginPath();
      k.moveTo(-0.3, -0.2);
      k.lineTo(0.3, -0.2);
      k.lineTo(0, 0.4);
      k.closePath();
      k.fill();
      k.fillStyle = '#e0452f';
      k.beginPath();
      k.arc(-0.08, -0.06, 0.07, 0, 7);
      k.arc(0.1, 0, 0.06, 0, 7);
      k.fill();
    });
    awning(p, x + 0.25, y + d, 1.5, 1.6, 0.34, '#d8402c', '#fff3e0');
    p.box('#c9cfe8', x + 0.7, y + 0.6, 1.9, 0.5, 0.5, 0.14);
  },
  planter(p, c, b) {
    shadow(p, b);
    p.box('#8a5b46', b.x, b.y, 0, b.w, b.d, 0.42);
    p.ground('#4a3040', b.x + 0.08, b.y + 0.08, b.w - 0.16, b.d - 0.16, 0.42);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.d / 2;
    for (const [dx, dz, r, col] of [
      [-0.62, 0.62, 0.36, '#1e7d6b'],
      [0.6, 0.6, 0.36, '#1e7d6b'],
      [0, 0.72, 0.44, '#279a7f'],
      [-0.34, 0.92, 0.3, '#35b394'],
      [0.36, 0.88, 0.28, '#35b394'],
    ] as const) {
      c.beginPath();
      c.arc(isoX(cx + dx, cy), isoY(cx + dx, cy, dz), r, 0, 7);
      c.fillStyle = col;
      c.fill();
    }
    c.fillStyle = '#ff9ebd';
    for (const [dx, dz] of [[-0.5, 0.85], [0.1, 1.05], [0.5, 0.8], [-0.1, 0.72]] as const) {
      c.beginPath();
      c.arc(isoX(cx + dx, cy), isoY(cx + dx, cy, dz), 0.07, 0, 7);
      c.fill();
    }
  },
  bench(p, _c, b) {
    shadow(p, b);
    for (const x of [b.x + 0.15, b.x + b.w - 0.3]) p.box('#2a3768', x, b.y + 0.15, 0, 0.15, b.d - 0.25, 0.32);
    p.box('#b8763f', b.x, b.y, 0.45, b.w, 0.14, 0.42);
    p.box('#c98a4d', b.x, b.y + 0.14, 0.32, b.w, b.d - 0.14, 0.12);
  },
  newsstand(p, _c, b) {
    shadow(p, b);
    p.box('#2f7f78', b.x, b.y, 0, b.w, b.d, 1.35);
    p.onLeft(b.x, b.y + b.d, 1.35, (k) => {
      k.fillStyle = INK;
      k.fillRect(0.12, 0.42, 1.06, 0.55);
      k.fillStyle = PAL.windowOn;
      k.fillRect(0.17, 0.47, 0.96, 0.45);
      ['#ff5d8f', '#7cc7ff', '#ffc857', '#6ff2cf'].forEach((col, i) => {
        k.fillStyle = col;
        k.fillRect(0.16 + i * 0.25, 1.03, 0.2, 0.24);
      });
    });
    awning(p, b.x, b.y + b.d, 1.32, b.w, 0.3, '#ffc857', '#fff3e0');
    p.box('#ffc857', b.x - 0.08, b.y - 0.08, 1.35, b.w + 0.16, b.d + 0.16, 0.12);
  },
  dumpster(p, c, b) {
    shadow(p, b);
    p.box('#2f8a5b', b.x, b.y, 0.08, b.w, b.d, 0.72);
    p.ground('#16224a', b.x + 0.1, b.y + 0.1, b.w - 0.2, b.d - 0.2, 0.8);
    for (const [dx, r] of [[0.6, 0.3], [1.15, 0.26]] as const) {
      c.beginPath();
      c.arc(isoX(b.x + dx, b.y + 0.55), isoY(b.x + dx, b.y + 0.55, 0.9), r, 0, 7);
      c.fillStyle = '#33427c';
      c.fill();
    }
    p.poly('#277a4f', [b.x, b.y, 0.8], [b.x + b.w, b.y, 0.8], [b.x + b.w, b.y + 0.25, 1.2], [b.x, b.y + 0.25, 1.2]);
    p.onLeft(b.x, b.y + b.d, 0.8, (k) => {
      k.fillStyle = 'rgba(19,28,56,.3)';
      for (const x of [0.3, 0.75, 1.2, 1.65]) k.fillRect(x, 0.12, 0.07, 0.5);
    });
  },
  lamp(p, c, b) {
    const x = b.x + b.w / 2;
    const y = b.y + b.d / 2;
    c.beginPath();
    c.ellipse(isoX(x, y), isoY(x, y), 0.34, 0.17, 0, 0, 7);
    c.fillStyle = 'rgba(17,25,54,.4)';
    c.fill();
    p.box('#33427c', x - 0.14, y - 0.14, 0, 0.28, 0.28, 0.24);
    p.box('#3d4e8f', x - 0.06, y - 0.06, 0.2, 0.12, 0.12, 2.45);
    p.box('#33427c', x - 0.2, y - 0.2, 2.6, 0.4, 0.4, 0.08);
    p.box('#fff0c2', x - 0.16, y - 0.16, 2.68, 0.32, 0.32, 0.36, '#fffbe8');
    p.box('#33427c', x - 0.22, y - 0.22, 3.04, 0.44, 0.44, 0.1);
  },
  hydrant(_p, c, b) {
    const x = b.x + b.w / 2;
    const y = b.y + b.d / 2;
    const at = (z: number) => [isoX(x, y), isoY(x, y, z)] as const;
    c.fillStyle = 'rgba(17,25,54,.4)';
    c.beginPath();
    c.ellipse(...at(0), 0.36, 0.18, 0, 0, 7);
    c.fill();
    c.fillStyle = '#d8402c';
    c.beginPath();
    c.roundRect(at(0)[0] - 0.2, at(0.62)[1], 0.4, 0.78, 0.08);
    c.fill();
    c.beginPath();
    c.arc(at(0)[0], at(0.6)[1], 0.2, Math.PI, 0);
    c.fill();
    c.fillStyle = '#ff7257';
    c.fillRect(at(0)[0] - 0.26, at(0.42)[1], 0.52, 0.14);
    c.fillStyle = PAL.lamp;
    c.beginPath();
    c.arc(at(0)[0], at(0.78)[1], 0.07, 0, 7);
    c.arc(at(0)[0] - 0.24, at(0.36)[1], 0.08, 0, 7);
    c.fill();
  },
  cone(p, c, b) {
    const x = isoX(b.x + b.w / 2, b.y + b.d / 2);
    const y = isoY(b.x + b.w / 2, b.y + b.d / 2);
    p.box('#e2541b', b.x, b.y, 0, b.w, b.d, 0.07);
    c.fillStyle = '#ff7a2b';
    c.beginPath();
    c.moveTo(x - 0.2, y);
    c.quadraticCurveTo(x, y + 0.12, x + 0.2, y);
    c.lineTo(x + 0.05, y - 0.7);
    c.lineTo(x - 0.05, y - 0.7);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#fff';
    c.fillRect(x - 0.3, y - 0.42, 0.6, 0.16);
    c.restore();
  },
};

/** The taxi, centred on its anchor. dir +1 shows headlights, -1 shows tail lights. */
export function bakeTaxi(s: number, dir: 1 | -1): Sprite {
  return sheet(s, -2.4, -2.4, 2.4, 1.6, (p: Pen) => {
    const L = 1.25;
    const W = 0.62;
    p.ground('rgba(17,25,54,.45)', -L - 0.05, -W - 0.05, L * 2 + 0.25, W * 2 + 0.25);
    for (const x of [-0.85, 0.5]) {
      p.onLeft(x, W, 0.36, (k) => {
        k.fillStyle = INK;
        k.beginPath();
        k.ellipse(0.18, 0.16, 0.25, 0.22, 0, 0, 7);
        k.fill();
        k.fillStyle = '#c9cfe8';
        k.beginPath();
        k.ellipse(0.18, 0.16, 0.1, 0.09, 0, 0, 7);
        k.fill();
      });
    }
    p.box('#ffbe2e', -L, -W, 0.2, L * 2, W * 2, 0.45);
    p.onLeft(-L, W, 0.62, (k) => {
      for (let i = 0; i < 12; i++) {
        k.fillStyle = i % 2 ? '#fff' : INK;
        k.fillRect(0.1 + i * 0.19, 0.1, 0.19, 0.08);
        k.fillStyle = i % 2 ? INK : '#fff';
        k.fillRect(0.1 + i * 0.19, 0.18, 0.19, 0.08);
      }
    });
    p.box('#ffbe2e', -0.75, -W + 0.1, 0.65, 1.35, W * 2 - 0.2, 0.42);
    p.onLeft(-0.75, W - 0.1, 1.07, (k) => {
      k.fillStyle = '#26346b';
      k.fillRect(0.1, 0.07, 0.52, 0.28);
      k.fillRect(0.72, 0.07, 0.52, 0.28);
    });
    p.right('#26346b', 0.6, -W + 0.2, 0.72, W * 2 - 0.4, 0.28);
    p.box('#fff3c9', -0.3, -0.2, 1.07, 0.4, 0.4, 0.17, '#fffbe8');
    const lamp = dir === 1 ? '#fff6cf' : '#ff4a4a';
    p.right(lamp, L, -W + 0.08, 0.38, 0.26, 0.18);
    p.right(lamp, L, W - 0.34, 0.38, 0.26, 0.18);
    p.right('#3a4a88', L, -0.3, 0.26, 0.6, 0.14);
  });
}
