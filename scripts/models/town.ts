import { block, brick, pick, pipe, rnd, vent, wall, win } from './city.ts';
import { type Col, GLOSS, Kit, lit, METAL } from './kit.ts';
import { floor, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** What stands round the edges of a place: houses, what is on their roofs, and everything past them. */
/** Which way it is, how far along, and from where to where. */
import type { Side } from './shape.ts';
export interface House {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  col: string;
  trim: string;
  roof?: string;
  brick?: boolean;
  /** Where the street in front of it is. */
  base?: number;
  storeys: number;
  /** Which way the front goes: at you, or along the left-hand wall. */
  left?: boolean;
  /** Bays to leave alone, for something better. Storey, bay. */
  gaps?: ReadonlyArray<readonly [number, number]>;
  balconies?: boolean;
  shutters?: string;
  on?: Array<'tank' | 'vents' | 'aerial' | 'skylight' | 'chimney' | 'dish' | 'washing' | 'shed'>;
}
/** A front with everything a front has, on a box. Hands back its corner to work in, for anything else. */
export function house(k: Kit, o: House, more?: () => void): void {
  const { x, z, w, d, h, trim } = o;
  const roof = o.roof ?? tint(o.col, '#17193c', 0.62);
  block(k, x, z, w, d, h, o.brick ? brick(o.col) : wall(o.col, 0.2), trim, roof);
  const base = o.base ?? 0;
  const len = o.left ? d : w;
  const rise = (h - base - 0.25) / o.storeys;
  const storey = (n: number) => base + 0.08 + n * rise;
  const bays = max(2, Math.round(len / 1.3));
  const step = len / bays;
  k.at(o.left ? [x + w, 0, z + d] : [x, 0, z + d], () => {
    k.box(len / 2, base, 0.02, len, 0.26, 0.1, { col: tint(o.col, '#1b1a3a', 0.5), r: 0.02, div: 0.6 });
    for (const u of [0.13, len - 0.13]) k.box(u, base, 0.02, 0.24, h - base - 0.1, 0.08, { col: tint(o.col, '#ffffff', 0.13), r: 0.02, div: 0.5 });
    for (let n = 1; n < o.storeys; n++) k.box(len / 2, storey(n) - 0.05, 0.02, len, 0.07, 0.1, { col: trim, r: 0.02, div: 0.8 });
    // Teeth under the cornice, and a shadow line.
    for (let i = 0; i < floor(len / 0.3); i++) k.box(0.15 + i * 0.3, h - 0.24, 0.05, 0.12, 0.11, 0.1, { col: tint(trim, '#1b1a3a', 0.18), r: 0 });
    if (o.brick) for (let i = 0; i < len * h * 1.6; i++) {
      const [u, y] = [0.4 + rnd() * (len - 0.8), base + 0.35 + floor((rnd() * (h - base - 0.8)) / 0.15) * 0.15];
      k.box(u, y, 0.006, 0.34, 0.125, 0.022, { col: tint(o.col, pick(['#ffd9c0', '#1b1236', '#ff9a7a']), 0.2), r: 0 });
    }
    for (let n = 0; n < o.storeys; n++) for (let i = 0; i < bays; i++) {
      if (o.gaps?.some(([a, b]) => a === n && (b === i || b < 0))) continue;
      const u = (i + 0.5) * step;
      const y = storey(n) + rise * 0.24;
      const [ww, hh] = [min(0.74, step * 0.58), rise * 0.56];
      win(k, u, y, ww, hh, { frame: trim });
      if (o.shutters) for (const s of [-1, 1]) {
        k.box(u + s * (ww / 2 + 0.17), y - 0.03, 0.03, 0.2, hh + 0.06, 0.05, { col: o.shutters, r: 0.012 });
        for (let q = 0; q < 4; q++) k.box(u + s * (ww / 2 + 0.17), y + 0.05 + (q * hh) / 4.4, 0.058, 0.14, 0.025, 0.012, { col: tint(o.shutters, '#ffffff', 0.25), r: 0 });
      }
      const r = rnd();
      if (o.balconies && n > 0 && (i + n) % 2 === 0) balcony(k, u, storey(n) + 0.06, min(step - 0.1, 1.2), trim);
      else if (n > 0 && r < 0.13) {
        // Somebody's air conditioning, which drips.
        k.box(u, y - 0.28, 0.12, 0.46, 0.26, 0.26, { col: '#c5cbe6', r: 0.03, surf: [0.5, 0.2, 0, 0] });
        for (let q = 0; q < 4; q++) k.box(u, y - 0.24 + q * 0.05, 0.255, 0.36, 0.018, 0.012, { col: '#6a749f', r: 0 });
      } else if (n > 0 && r < 0.26) {
        // Window box.
        k.box(u, y - 0.2, 0.13, ww + 0.08, 0.14, 0.18, { col: '#7a4a38', r: 0.02 });
        for (let q = 0; q < 5; q++) k.turned(u - ww / 2 + 0.06 + (q * (ww - 0.12)) / 4, y - 0.08, 0.13, [[0, 0], [0.075, 0.03], [0.07, 0.1], [0, 0.14]], { col: pick(['#3f9a6a', '#ff9ec2', '#ffc857', '#4bab74']), seg: 6 });
      }
    }
    pipe(k, [[len - 0.32, h - 0.1, 0.07], [len - 0.32, base + 0.5, 0.07], [len - 0.24, base + 0.1, 0.1]], 0.045, '#59628f');
    more?.();
  }, { ry: o.left ? PI / 2 : 0 });
  const spot = (i: number, n: number): [number, number] => [x + w * (o.left ? 0.5 : (i + 0.6) / n), z + d * (o.left ? (i + 0.6) / n : 0.5)];
  (o.on ?? []).forEach((what, i, all) => TOPS[what](k, ...spot(i, all.length), h));
}
export function balcony(k: Kit, u: number, y: number, w: number, col = '#c0cbf5'): void {
  k.box(u, y - 0.07, 0.22, w, 0.08, 0.44, { col: '#59628f', r: 0.02 });
  for (const s of [-1, 1]) k.box(u + s * (w / 2 - 0.12), y - 0.22, 0.1, 0.06, 0.16, 0.2, { col: '#4a5288', r: 0.02 });
  const n = Math.round(w / 0.13);
  for (let i = 0; i <= n; i++) k.box(u - w / 2 + 0.02 + ((w - 0.04) * i) / n, y, 0.42, 0.022, 0.4, 0.022, { col, r: 0, surf: METAL });
  for (const s of [-1, 1]) for (const q of [0.1, 0.25]) k.box(u + s * (w / 2 - 0.02), y, q, 0.022, 0.4, 0.022, { col, r: 0, surf: METAL });
  k.box(u, y + 0.39, 0.42, w + 0.02, 0.035, 0.04, { col, r: 0.01, surf: METAL });
  for (const s of [-1, 1]) k.box(u + s * (w / 2 - 0.02), y + 0.39, 0.22, 0.04, 0.035, 0.42, { col, r: 0.01, surf: METAL });
}
const TOPS: Record<NonNullable<House['on']>[number], (k: Kit, x: number, z: number, y: number) => void> = {
  tank(k, x, z, y) {
    // Every city has these. Nobody has ever filled one.
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) k.box(x + a, y, z + b, 0.09, 1.0, 0.09, { col: '#5a4650', r: 0.01 });
    for (const q of [0.3, 0.75]) for (const s of [-0.5, 0.5]) {
      k.box(x, y + q, z + s, 1.0, 0.05, 0.05, { col: '#6a5460', r: 0 });
      k.box(x + s, y + q, z, 0.05, 0.05, 1.0, { col: '#6a5460', r: 0 });
    }
    k.turned(x, y + 1, z, [[0, 0], [0.74, 0], [0.76, 0.05], [0.72, 1.15], [0, 1.15]], { col: (px, _py, pz) => tint('#9a6a4c', '#6d4436', floor(Math.atan2(px - x, pz - z) * 5.1) & 1 ? 0.5 : 0.1), seg: 26 });
    for (const q of [1.16, 1.55, 1.95]) k.turned(x, y + q, z, [[0.755, 0], [0.77, 0.02], [0.755, 0.045]], { col: '#c7cff2', seg: 24, surf: METAL });
    k.turned(x, y + 2.13, z, [[0.84, 0], [0.8, 0.05], [0.06, 0.55], [0, 0.62]], { col: '#4a4f86', seg: 20 });
  },
  vents(k, x, z, y) {
    vent(k, x - 0.5, y, z - 0.3);
    vent(k, x + 0.45, y, z + 0.4);
    k.post(x + 0.7, y, z - 0.6, 0.12, 0.12, 0.62, { col: '#8f97c4', seg: 10, surf: METAL });
    k.turned(x + 0.7, y + 0.6, z - 0.6, [[0.05, 0], [0.24, 0.05], [0.24, 0.1], [0, 0.2]], { col: '#a9b2dc', seg: 12, surf: METAL });
    k.box(x - 0.1, y + 0.02, z + 0.02, 1.3, 0.2, 0.2, { col: '#7f88b8', r: 0.03, surf: METAL });
  },
  aerial(k, x, z, y) {
    k.post(x, y, z, 0.05, 0.03, 2.1, { col: '#c7cff2', seg: 6, surf: METAL });
    for (let i = 0; i < 5; i++) k.box(x, y + 1.25 + i * 0.17, z, 0.9 - i * 0.13, 0.025, 0.025, { col: '#c7cff2', r: 0, surf: METAL });
    k.turned(x, y + 2.08, z, [[0, 0], [0.07, 0.03], [0.07, 0.09], [0, 0.12]], { col: '#ff4a5e', seg: 8, surf: lit(1) });
  },
  skylight(k, x, z, y) {
    k.box(x, y, z, 1.5, 0.18, 1.0, { col: '#8f97c4', r: 0.03 });
    k.at([x, y + 0.18, z], () => {
      for (const s of [-1, 1]) k.at([0, 0.16, s * 0.24], () => {
        k.box(0, 0, 0, 1.36, 0.03, 0.56, { col: '#ffdc9a', r: 0, surf: lit(0.5), div: 0.4 });
        for (const u of [-0.68, -0.23, 0.23, 0.68]) k.box(u, 0.01, 0, 0.05, 0.05, 0.58, { col: '#e9e2f2', r: 0 });
      }, { rx: s * 0.6 });
    });
  },
  chimney(k, x, z, y) {
    k.box(x, y, z, 0.8, 0.85, 0.5, { col: brick('#9c5a4c'), r: 0.03, div: 0.25 });
    k.box(x, y + 0.85, z, 0.94, 0.1, 0.62, { col: '#c9b6c9', r: 0.03 });
    for (const s of [-0.22, 0.22]) k.turned(x + s, y + 0.95, z, [[0.11, 0], [0.13, 0.03], [0.09, 0.3], [0.12, 0.34], [0.08, 0.34], [0, 0.26]], { col: '#d98a5c', seg: 10 });
  },
  dish(k, x, z, y) {
    k.post(x, y, z, 0.06, 0.06, 0.7, { col: '#8f97c4', seg: 8, surf: METAL });
    k.at([x, y + 0.8, z], () => {
      k.turned(0, 0, 0, [[0, 0.02], [0.3, 0.08], [0.55, 0.24], [0.58, 0.27], [0.54, 0.27], [0.28, 0.12], [0, 0.07]], { col: '#eef0ff', seg: 20, surf: GLOSS });
      k.tube([[0, 0.05, 0], [0, 0.42, 0]], 0.02, { col: '#59628f' });
      k.turned(0, 0.4, 0, [[0, 0], [0.05, 0.03], [0, 0.08]], { col: '#ff5d8f', seg: 8 });
    }, { rx: 0.75, ry: 0.7 });
  },
  washing(k, x, z, y) {
    for (const s of [-1.1, 1.1]) k.box(x + s, y, z, 0.07, 1.15, 0.07, { col: '#6a5460', r: 0.01 });
    k.tube([[x - 1.1, y + 1.12, z], [x, y + 1.02, z], [x + 1.1, y + 1.12, z]], 0.012, { col: '#e9e2f2', seg: 4 });
    ['#ff9ec2', '#fff6ea', '#5fb8ff', '#ffd45c', '#fff6ea'].forEach((col, i) => k.box(x - 0.84 + i * 0.42, y + (i % 2 ? 0.62 : 0.5), z + sin(i) * 0.03, 0.32, i % 2 ? 0.42 : 0.55, 0.02, { col, r: 0, div: 0.2, surf: [0.95, 0, 0, 0] }));
  },
  shed(k, x, z, y) {
    k.box(x, y, z, 1.5, 1.15, 1.2, { col: wall('#6c74ac'), r: 0.03, div: 0.5 });
    k.box(x, y + 1.15, z, 1.66, 0.09, 1.36, { col: '#434a80', r: 0.02 });
    k.at([x, y, z + 0.6], () => {
      k.box(-0.3, 0, 0.01, 0.56, 0.94, 0.05, { col: '#d8456f', r: 0.02 });
      win(k, 0.4, 0.45, 0.4, 0.36, { on: true, life: 2 });
    });
    k.turned(x - 0.3, y + 1.0, z + 0.7, [[0, 0], [0.06, 0.02], [0.05, 0.1], [0, 0.12]], { col: '#ffe3ae', seg: 8, surf: lit(0.9) });
  },
};
/** Posts, two bars and a little cap. Past it there is only downwards. */
export function rail(k: Kit, ax: number, az: number, bx: number, bz: number, up = 0): void {
  const n = max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.45));
  for (let i = 0; i <= n; i++) {
    const [x, z] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
    k.post(x, up - 0.02, z, 0.058, 0.045, 0.6, { col: '#c0cbf5', seg: 8, surf: [0.45, 0.3, 0, 0] });
    k.turned(x, up + 0.58, z, [[0, 0], [0.062, 0.02], [0.066, 0.055], [0.04, 0.095], [0, 0.105]], { col: '#e8eeff', seg: 8, surf: [0.4, 0.3, 0, 0] });
  }
  for (const y of [0.28, 0.5]) k.tube([[ax, up + y, az], [bx, up + y, bz]], 0.024, { col: '#8e9ad4', surf: [0.45, 0.4, 0, 0] });
}
/** A flat quad on a wall that faces you, or that faces right. Two triangles, so there can be thousands. */
const pane = (k: Kit, x: number, y: number, z: number, w: number, h: number, right: boolean, col: Col, glow = 0): void => {
  const pts: V3[] = right ? [[x, y, z], [x, y, z - w], [x, y + h, z - w], [x, y + h, z]] : [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]];
  k.poly(pts, right ? [1, 0, 0] : [0, 0, 1], { col, surf: glow ? lit(glow) : [0.15, 0.1, 0, 0] });
};
/** The outside of a tall building, going down, on the two sides anybody can see. */
export function cliff(k: Kit, w: number, d: number, down: number, col: string): void {
  const rise = 1.55;
  const rows = floor(down / rise);
  const fade = (y: number) => smooth(0, -down, y);
  const skin: Col = (_x, y) => tint(col, '#0f1232', 0.86 * fade(y));
  k.box((w - 4) / 2, -down, d - 0.12, w + 4, down - 0.02, 0.22, { col: skin, r: 0, div: 0.8 });
  k.box(w - 0.12, -down, (d - 4) / 2, 0.22, down - 0.02, d + 4, { col: skin, r: 0, div: 0.8 });
  // A crown, and a band under it with lamps in.
  for (const [y, t, out, c] of [[-0.3, 0.26, 0.16, '#d9c4ee'], [-0.62, 0.12, 0.08, '#8f86c4'], [-2.05, 0.1, 0.07, '#8f86c4']] as const) {
    k.box((w - 4) / 2, y, d, w + 4 + out, t, out * 2, { col: c, r: 0.03, div: 1.2 });
    k.box(w, y, (d - 4) / 2, out * 2, t, d + 4 + out, { col: c, r: 0.03, div: 1.2 });
  }
  for (const right of [false, true]) {
    const len = (right ? d : w) + 3.4;
    const bays = floor(len / 1.42);
    for (let i = 0; i < bays; i++) {
      const u = (right ? d - 0.5 : -3.4) + (right ? -1 : 1) * i * 1.42;
      if (i % 4 === 3) {
        // Ribs, all the way down.
        const at = u + (right ? -1.2 : 1.2) * 0.98;
        right ? k.box(w + 0.05, -down, at, 0.14, down - 0.4, 0.2, { col: (_x, y) => tint(tint(col, '#ffffff', 0.12), '#0f1232', 0.86 * fade(y)), r: 0, div: 1.6 }) : k.box(at, -down, d + 0.05, 0.2, down - 0.4, 0.14, { col: (_x, y) => tint(tint(col, '#ffffff', 0.12), '#0f1232', 0.86 * fade(y)), r: 0, div: 1.6 });
      }
      for (let j = 0; j < rows; j++) {
        const y = -0.72 - (j + 1) * rise + 0.42;
        const on = rnd() < 0.44;
        const dim = 1 - 0.7 * fade(y);
        const c = on ? tint(pick(['#ffc46b', '#ffd58a', '#e87fb0', '#ffb35c', '#8fc8ff']), '#14183c', 1 - dim) : tint('#1b2250', '#0c0f2a', fade(y));
        const frame = tint(tint(col, '#ffffff', 0.32), '#0f1232', 0.86 * fade(y));
        pane(k, right ? w + 0.012 : u - 0.07, y - 0.08, right ? u + 0.07 : d + 0.012, 1.0, 1.02, right, frame);
        pane(k, right ? w + 0.02 : u, y, right ? u : d + 0.02, 0.86, 0.86, right, c, on ? 0.5 * dim : 0);
        pane(k, right ? w + 0.026 : u + 0.41, y, right ? u - 0.41 : d + 0.026, 0.04, 0.86, right, frame);
        if (j < 4 && rnd() < 0.16) k.at(right ? [w, y - 0.12, u - 0.43] : [u + 0.43, y - 0.12, d], () => balcony(k, 0, 0, 1.1, '#aab4e6'), { ry: right ? PI / 2 : 0 });
        if (on && rnd() < 0.3) pane(k, right ? w + 0.024 : u, y, right ? u : d + 0.024, 0.22, 0.86, right, tint(pick(['#c2476a', '#8b5fc0', '#3d8a8a']), '#14183c', 1 - dim), 0.12);
      }
    }
  }
}
/** The same outside, for a building that is not a rectangle: one side at a time, however many it has. */
export function facade(k: Kit, sides: readonly Side[], down: number, col: string): void {
  const rise = 1.55;
  const rows = floor(down / rise);
  const fade = (y: number) => smooth(0, -down, y);
  for (const s of sides) {
    const len = s.to - s.from;
    k.at(s.face ? [s.at, 0, s.to] : [s.from, 0, s.at], () => {
      k.box(len / 2, -down, -0.12, len, down - 0.02, 0.22, { col: (_x, y) => tint(col, '#0f1232', 0.86 * fade(y)), r: 0, div: 1.2 });
      for (const [y, t, out, c] of [[-0.3, 0.26, 0.16, '#d9c4ee'], [-0.62, 0.12, 0.08, '#8f86c4'], [-2.05, 0.1, 0.07, '#8f86c4']] as const) k.box(len / 2, y, 0, len + out, t, out * 2, { col: c, r: 0.03, div: 1.6 });
      const bays = max(1, floor((len - 0.3) / 1.42));
      const gap = (len - 0.3) / bays;
      for (let i = 0; i < bays; i++) {
        const u = 0.15 + i * gap + (gap - 0.86) / 2;
        if (i && i % 4 === 0) k.box(0.15 + i * gap, -down, 0.05, 0.16, down - 0.4, 0.14, { col: (_x, y) => tint(tint(col, '#ffffff', 0.12), '#0f1232', 0.86 * fade(y)), r: 0, div: 2.4 });
        for (let j = 0; j < rows; j++) {
          const y = -0.72 - (j + 1) * rise + 0.42;
          const on = rnd() < 0.44;
          const dim = 1 - 0.7 * fade(y);
          const frame = tint(tint(col, '#ffffff', 0.32), '#0f1232', 0.86 * fade(y));
          pane(k, u - 0.07, y - 0.08, 0.012, 1, 1.02, false, frame);
          pane(k, u, y, 0.02, 0.86, 0.86, false, on ? tint(pick(['#ffc46b', '#ffd58a', '#e87fb0', '#ffb35c', '#8fc8ff']), '#14183c', 1 - dim) : tint('#1b2250', '#0c0f2a', fade(y)), on ? 0.5 * dim : 0);
          pane(k, u + 0.41, y, 0.026, 0.04, 0.86, false, frame);
          if (j < 4 && s.outer && rnd() < 0.14) k.at([u + 0.43, y - 0.12, 0], () => balcony(k, 0, 0, 1.1, '#aab4e6'));
        }
      }
    }, { ry: s.face ? PI / 2 : 0 });
  }
}
const TONES = ['#2f3a7a', '#38337a', '#2a4678', '#42317a', '#28386a'];
/** A tower somewhere else: walls, windows, and a roof, because the roof is what you see. */
export function tower(k: Kit, x: number, z: number, w: number, d: number, y0: number, h: number, dim = 0): void {
  const base = tint(pick(TONES), '#14183c', dim);
  const top = y0 + h;
  k.box(x + w / 2, y0, z + d / 2, w, h, d, { col: (_x, y) => tint('#11143a', base, 0.25 + 0.75 * smooth(top - 9, top - 0.5, y)), r: 0, div: 3 });
  const lip = tint(base, '#8f9ad8', 0.28);
  for (const [a, b, c, e] of [[x + w / 2, z + d - 0.08, w + 0.12, 0.2], [x + w - 0.08, z + d / 2, 0.2, d + 0.12], [x + w / 2, z + 0.08, w + 0.12, 0.2], [x + 0.08, z + d / 2, 0.2, d + 0.12]] as const) k.box(a, top - 0.02, b, c, 0.2, e, { col: lip, r: 0 });
  k.poly([[x + 0.1, top + 0.02, z + d - 0.1], [x + w - 0.1, top + 0.02, z + d - 0.1], [x + w - 0.1, top + 0.02, z + 0.1], [x + 0.1, top + 0.02, z + 0.1]], [0, 1, 0], { col: tint(base, '#1a1c46', 0.35) });
  const [cx, cz] = [x + w / 2, z + d / 2];
  const what = rnd();
  if (what < 0.2) {
    k.turned(cx + 0.4, top + 0.5, cz - 0.4, [[0, 0], [0.6, 0], [0.58, 0.95], [0.66, 0.97], [0, 1.4]], { col: tint('#8a5f52', '#14183c', dim), seg: 12 });
    for (const [a, b] of [[0, -0.8], [0.8, -0.8], [0.8, 0], [0, 0]] as const) k.box(cx + a, top, cz + b, 0.08, 0.55, 0.08, { col: '#2a2c58', r: 0 });
  } else if (what < 0.5) {
    k.box(cx - 0.3, top, cz - 0.3, w * 0.42, 0.8, d * 0.4, { col: tint(base, '#6b74b8', 0.25), r: 0, div: 2 });
    pane(k, cx - 0.3 - w * 0.1, top + 0.25, cz - 0.3 + d * 0.2 + 0.01, w * 0.2, 0.34, false, tint('#ffd58a', '#14183c', dim), 0.5);
  } else if (what < 0.62) {
    // Somebody else's roof terrace. It looks nicer than this one.
    k.box(cx, top, cz, w * 0.5, 0.08, d * 0.5, { col: tint('#3a7d6a', '#14183c', dim), r: 0 });
    for (let i = 0; i < 5; i++) k.turned(cx + (i - 2) * w * 0.12, top + 0.42, cz + sin(i * 2) * d * 0.18, [[0, 0], [0.06, 0.02], [0, 0.1]], { col: '#ffe3ae', seg: 5, surf: lit(0.8) });
  } else if (what < 0.8) {
    k.box(cx + 0.5, top, cz, 0.7, 0.45, 1.1, { col: tint('#7f88c0', '#14183c', dim), r: 0 });
    k.box(cx - 0.7, top, cz + 0.5, 0.9, 0.35, 0.6, { col: tint('#7f88c0', '#14183c', dim), r: 0 });
  } else {
    k.box(cx, top, cz, 0.07, 2.2, 0.07, { col: '#8f97c4', r: 0 });
    k.turned(cx, top + 2.2, cz, [[0, 0], [0.09, 0.05], [0, 0.14]], { col: '#ff4a5e', seg: 6, surf: lit(1) });
  }
  const rows = min(9, floor((h - 0.5) / 0.92));
  for (const right of [false, true]) {
    const n = floor((right ? d : w) / 0.8);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      if (rnd() < 0.5) continue;
      const y = top - 0.95 - j * 0.92;
      const c = tint(pick(['#ffc56a', '#ffd58a', '#ffb35c', '#8fb8ff', '#ff9ec2']), '#14183c', min(0.85, dim + 0.16 + j * 0.07));
      pane(k, right ? x + w + 0.015 : x + 0.25 + i * 0.8, y, right ? z + d - 0.25 - i * 0.8 : z + d + 0.015, 0.4, 0.5, right, c, 0.42 * (1 - dim) * (1 - j * 0.07));
    }
  }
}
/** The rest of the city, a long way down and still open. */
export function skyline(k: Kit, w: number, d: number, down: number): void {
  const y = -down - 1;
  k.box(w / 2, y - 0.2, d / 2, 150, 0.2, 150, { col: (x, _y, z) => tint('#161a42', '#1f2454', speck(x, 0, z, 0.2)), r: 0, div: 6 });
  for (let i = 0; i < 9; i++) for (const right of [false, true]) {
    // Streets, with everybody still out on them.
    const at = (right ? w : d) + 3.55 + i * 6;
    const long = (right ? d : w) + 74;
    const lane: V3[] = right ? [[at - 0.45, y + 0.02, long - 30], [at + 0.45, y + 0.02, long - 30], [at + 0.45, y + 0.02, -30], [at - 0.45, y + 0.02, -30]] : [[-30, y + 0.02, at + 0.45], [long - 30, y + 0.02, at + 0.45], [long - 30, y + 0.02, at - 0.45], [-30, y + 0.02, at - 0.45]];
    k.poly(lane, [0, 1, 0], { col: '#5c3a4a', surf: lit(0.25) });
    for (let c = 0; c < 26; c++) {
      const u = -28 + rnd() * (long - 4);
      const s = rnd() < 0.5;
      const v = at + (s ? 0.2 : -0.2);
      const q = 0.12;
      const p: V3[] = right ? [[v - q / 2, y + 0.05, u + 0.3], [v + q / 2, y + 0.05, u + 0.3], [v + q / 2, y + 0.05, u], [v - q / 2, y + 0.05, u]] : [[u, y + 0.05, v + q / 2], [u + 0.3, y + 0.05, v + q / 2], [u + 0.3, y + 0.05, v - q / 2], [u, y + 0.05, v - q / 2]];
      k.poly(p, [0, 1, 0], { col: s ? '#fff1c4' : '#ff5a4a', surf: lit(1) });
    }
  }
  for (let i = -9; i < 13; i++) for (let j = -9; j < 12; j++) {
    const [x, z] = [w + 4.5 + (i - 5) * 6 + 0.3, d + 4.5 + (j - 4) * 6 + 0.3];
    if (x > -9 && z > -9 && x < w + 3 && z < d + 3) continue;
    const near = max(x - w, z - d);
    if (near > 32 || rnd() < 0.06) continue;
    const h = 2.4 + rnd() * (near > 8 ? 7.5 : 5);
    tower(k, x, z, 3.5 + rnd() * 1.5, 3.5 + rnd() * 1.5, y, h, min(0.5, max(0, near / 50)));
  }
}
/** Lamps on a string between two hooks. */
export function bulbs(k: Kit, a: V3, b: V3, n: number, sag = 0.5, cols = ['#ffd58a', '#ff9ec2', '#7ff0ff', '#ffe9ae']): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  k.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.012, { col: '#20264f', seg: 4 });
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n);
    k.turned(x, y - 0.13, z, [[0, 0], [0.05, 0.03], [0.045, 0.08], [0.02, 0.12]], { col: cols[i % cols.length]!, surf: lit(0.95), seg: 6 });
  }
}
