import type { Placed } from '../../shared/sim/chaos/things.ts';
import { INK, isoX, isoY, type Pen, shade, Z } from './iso.ts';

/**
 * Terrain for the flat view. Same places, same heights, and the same promise as
 * the 3D one: a pale edge means you can stand on it.
 */
const EDGE = '#fff1c9';
const LOOKS: Record<string, readonly [side: string, top: string]> = {
  grey: ['#747c84', '#8b9298'],
  office: ['#c4654f', '#8d86b4'],
  container: ['#3f9f8c', '#6fc4b2'],
  bridge: ['#5d6796', '#8791c4'],
  stairs: ['#7d6a86', '#b5a4c4'],
  boards: ['#9a6a44', '#d9a066'],
  beam: ['#e0a02c', '#ffcb45'],
  lift: ['#54608f', '#9aa6dc'],
  parking: ['#4a5388', '#7a84b8'],
  stone: ['#8a6fb8', '#b7a4da'],
  pillar: ['#6d77ac', '#8d97c8'],
  billboard: ['#1b2654', '#33427c'],
  grate: ['#2a2f55', '#0f1230'],
  fan: ['#5d6796', '#10153a'],
  water: ['#1d5f9c', '#2f8fd0'],
  board: ['#d9e2ff', '#5fd0ff'],
  float: ['#ff7fb4', '#ffa6cb'],
  awning: ['#c8443f', '#ff8a6b'],
  belt: ['#3b4270', '#23284d'],
  tile: ['#7a6fae', '#a79cce'],
  quay: ['#7d5148', '#7f7fae'],
  hull: ['#2f6fc4', '#c99a68'],
  pit: ['#04050f', '#04050f'],
  pad: ['#232a52', '#39427a'],
  med: ['#9fd8c0', '#f4fffa'],
  mushroom: ['#f3e2c8', '#ff5d6e'],
  log: ['#6a4a34', '#8a6444'],
  trunk: ['#5d4232', '#c79a68'],
  ruin: ['#7f8f7a', '#a9b89f'],
  thatch: ['#a8854a', '#d6b56c'],
  rock: ['#7a5a48', '#a88870'],
  cart: ['#5a607f', '#ffcf4a'],
  shack: ['#8a5a3a', '#8e98b8'],
  panel: ['#6b3f5f', '#a8764a'],
  gallery: ['#5a3a4a', '#a3324f'],
  shelf: ['#6a4230', '#a8764a'],
  dining: ['#c8b8a8', '#f3e8da'],
  conservatory: ['#5f8f80', '#cfe0d4'],
  bed: ['#7a4a30', '#c9566b'],
  wall: ['#5d3b63', '#efe2d0'],
  door: ['#8a5638', '#a56a44'],
  crack: ['#8a7a8a', '#a89aa8'],
  trapdoor: ['#7a5a40', '#8f6a48'],
  rotten: ['#6a4a3a', '#8f6a48'],
  plate: ['#5f6f58', '#a8b094'],
  glass: ['#dfeee6', '#f4fbf6'],
  hedge: ['#2f6a4a', '#4f9a5a'],
  shingle: ['#5a3a4a', '#7a4a5a'],
  bath: ['#5f8f9f', '#9fc6d0'],
  stove: ['#8d97c8', '#e8dfe6'],
  crate: ['#8a5a30', '#c98a50'],
  girder: ['#5a607f', '#8d97c8'],
  totem: ['#7f8f7a', '#a9b89f'],
  idol: ['#c98a1c', '#ffcf4a'],
  root: ['#4a3a30', '#6f5a44'],
  nugget: ['#c98a1c', '#ffcf4a'],
  tin: ['#5a6080', '#8e98b8'],
  phone: ['#5a3fc0', '#8a6fe8'],
  wash: ['#3f8fd8', '#8fd0ee'],
  scrap: ['#c9566b', '#d88a94'],
  tires: ['#2a2a3c', '#4a4a62'],
  bus: ['#ffc23b', '#ffe08a'],
  kennel: ['#d8705a', '#a84a3a'],
  ejector: ['#22222e', '#ff5d5d'],
  gondola: ['#ffcb45', '#fff1c9'],
  chip: ['#e8485e', '#ff7a8a'],
  felt: ['#6a3a2a', '#1f7a55'],
  rail: ['#c98a2c', '#ffb13b'],
  marble: ['#8a6fb8', '#b8a0d8'],
  vault: ['#8f8ca4', '#c7cff2'],
  gold: ['#e0a93f', '#ffcf4a'],
  roulette: ['#8a3a2a', '#c94a3a'],
  playfield: ['#2a2f7a', '#3a40a0'],
  bumper: ['#ff5d98', '#ffffff'],
  target: ['#ff5d6e', '#ffffff'],
  butte: ['#b87a4e', '#d89a68'],
  sandstone: ['#c9a068', '#e0bc84'],
  dust: ['#d0a878', '#e0b888'],
  quicksand: ['#c9a068', '#e8cc94'],
  grave: ['#a8a0b4', '#c8c0d4'],
  bull: ['#a85a3a', '#d88a5a'],
  well: ['#8f8ca0', '#3f9ad0'],
  trestle: ['#7a4a34', '#a06a48'],
  rockstep: ['#b87a4e', '#d89a68'],
  apron: ['#5a6078', '#646a84'],
  plane: ['#dfe6ff', '#eef2ff'],
  wing: ['#a9b4e6', '#c7cff2'],
  engine: ['#5a6fb0', '#8f9ad8'],
  seat: ['#4f63d8', '#6f84e8'],
  tower: ['#dfe6ff', '#8f9ad8'],
  digger: ['#e0a52c', '#ffcb45'],
  loo: ['#3f7fc4', '#e8eeff'],
  stud: ['#efe6d8', '#fff6ea'],
  slab: ['#8f8ca4', '#b4b0c4'],
  cement: ['#8f8ca0', '#a8a4b4'],
  mixer: ['#c97a2a', '#e8963a'],
  lock: ['#4a3a3a', '#6a5a50'],
  sand: ['#d8b878', '#e8cc8c'],
  slide: ['#c93a4e', '#e8485e'],
  castle: ['#ff7fb4', '#ff9ec8'],
  ice: ['#a8d8e8', '#dff4ff'],
  mire: ['#3a3a2c', '#3f6a4a'],
  leaf: ['#2f8a5a', '#57b05f'],
  blowhole: ['#5f6f58', '#2a4a44'],
  flags: ['#6a7a66', '#94a38c'],
};
/** What a slab covers on screen, in tile units, with room for its outline. */
export function slabBounds(p: Placed): { left: number; top: number; right: number; bottom: number } {
  const { w, d, h } = p.size!;
  const z = p.z ?? 0;
  const rise = p.slope ? Math.max(0, p.slope.x * w, p.slope.y * d) : 0;
  const [x0, y0, x1, y1] = [p.x - w / 2, p.y - d / 2, p.x + w / 2, p.y + d / 2];
  return { left: isoX(x0, y1) - 0.2, top: isoY(x0, y0, z + h + rise) - 0.2 - (p.look === 'billboard' ? 0.4 : 0), right: isoX(x1, y0) + 0.2, bottom: isoY(x1, y1, z) + 0.3 };
}

/**
 * A hole in the floor, and whatever stands in it. The walls go down out of the
 * light; anything on a stalk goes down with them.
 */
export function drawPit(p: Pen, s: Placed, layout: readonly Placed[]): void {
  const { w, d } = s.size!;
  const [x, y] = [s.x - w / 2, s.y - d / 2];
  const { c } = p;
  const green = layout.some((q) => q.round);
  const [near, far] = green ? ['#5a4238', '#0b2a2c'] : ['#6b5048', '#0a0912'];
  c.save();
  c.beginPath();
  for (const [i, [a, b]] of ([[x, y], [x + w, y], [x + w, y + d], [x, y + d]] as const).entries()) i ? c.lineTo(isoX(a, b), isoY(a, b)) : c.moveTo(isoX(a, b), isoY(a, b));
  c.closePath();
  c.fillStyle = far;
  c.fill();
  c.clip();
  const n = 7;
  const row = d / Z / n;
  const mix = (k: number) => {
    const [a, b] = [near, far].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    return `#${a!.map((v, i) => Math.round(v + (b![i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
  };
  for (let i = 0; i < n; i++) {
    const top = -i * row;
    p.left(mix(i / n), x, y, top - row, w, row);
    p.right(shade(mix(i / n), -0.2), x, y, top - row, d, row);
    // Courses of rock, so that it is a wall and not a color.
    for (let q = (i % 2) * 0.7; q < w; q += 1.4) p.left(mix(Math.min(1, i / n + 0.16)), x + q, y + 0.001, top - row, 0.07, row);
  }
  if (green) p.left('#5f8f4a', x, y + 0.002, -0.34, w, 0.34);
  for (const q of layout) {
    if (!q.round || !q.size || (q.z ?? 0) < 0.05 || q.y < y || q.y > y + d) continue;
    const [px, r] = [isoX(q.x, q.y), q.size.w * 0.16];
    const g = c.createLinearGradient(0, isoY(q.x, q.y), 0, isoY(q.x, q.y) + (y + d - q.y) + 1);
    g.addColorStop(0, '#f3e2c8');
    g.addColorStop(1, '#3f6a66');
    c.fillStyle = g;
    c.fillRect(px - r, isoY(q.x, q.y, (q.z ?? 0) + 0.2), r * 2, 12);
  }
  c.restore();
}
/** Mushrooms, and what is left of trees. */
function drawRound(p: Pen, s: Placed, side: string, top: string): void {
  const { w, h } = s.size!;
  const z = s.z ?? 0;
  const { c } = p;
  const r = w / 2;
  const px = isoX(s.x, s.y);
  const [up, low] = [isoY(s.x, s.y, z + h), isoY(s.x, s.y, z)];
  const [rx, ry] = [r * Math.SQRT2, r * Math.SQRT1_2];
  const ring = (y: number, k: number) => {
    c.beginPath();
    c.ellipse(px, y, rx * k, ry * k, 0, 0, 7);
  };
  c.beginPath();
  c.ellipse(px, low, rx, ry, 0, 0, Math.PI);
  c.ellipse(px, up, rx, ry, 0, Math.PI, 0, true);
  c.closePath();
  c.fillStyle = side;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 0.08;
  c.stroke();
  ring(up, 1);
  c.fillStyle = top;
  c.fill();
  if (s.look === 'mushroom') {
    c.fillStyle = '#fff6e8';
    for (let i = 0; i < 8; i++) {
      const [a, d] = [i * 2.4 + r, 0.24 + 0.6 * Math.sqrt((i + 0.3) / 8)];
      c.beginPath();
      c.ellipse(px + Math.cos(a) * rx * d, up + Math.sin(a) * ry * d, 0.24, 0.12, 0, 0, 7);
      c.fill();
    }
  } else for (const k of [0.75, 0.5, 0.25]) {
    ring(up, k);
    c.strokeStyle = shade(top, -0.2);
    c.lineWidth = 0.05;
    c.stroke();
  }
  ring(up, 1);
  c.strokeStyle = INK;
  c.lineWidth = 0.17;
  c.stroke();
  c.strokeStyle = EDGE;
  c.lineWidth = 0.08;
  c.stroke();
}

export function drawSlab(p: Pen, s: Placed): void {
  const { w, d, h } = s.size!;
  const z = s.z ?? 0;
  const [x, y] = [s.x - w / 2, s.y - d / 2];
  const look = s.look ?? (s.kind === 'lift' ? 'lift' : 'boards');
  const [side0, top0] = LOOKS[look]!;
  const side = s.paint ?? side0;
  const top = s.paint && ['container', 'float', 'awning', 'board', 'mushroom', 'bed'].includes(look) ? shade(s.paint, 0.25) : top0;
  const { c } = p;
  const rim = (...pts: Array<[number, number, number]>) => {
    c.beginPath();
    pts.forEach(([a, b, q], i) => (i ? c.lineTo(isoX(a, b), isoY(a, b, q)) : c.moveTo(isoX(a, b), isoY(a, b, q))));
    c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 0.17;
    c.stroke();
    c.strokeStyle = EDGE;
    c.lineWidth = 0.08;
    c.stroke();
  };
  if (s.round) return drawRound(p, s, side, top);
  if (s.slope) {
    const { x: sx, y: sy } = s.slope;
    const top_ = (a: number, b: number) => z + h + sx * (a - x) + sy * (b - y);
    const along = sx ? w : d;
    const up = Math.abs(sx * w + sy * d);
    const n = look === 'stairs' ? Math.max(3, Math.round(up / 0.2)) : Math.max(4, Math.round(along / 0.4));
    // From the back of the picture to the front, so each piece covers the one behind it.
    for (let i = 0; i < n; i++) {
      const [a0, a1] = sx ? [x + (w / n) * i, x + (w / n) * (i + 1)] : [x, x + w];
      const [b0, b1] = sx ? [y, y + d] : [y + (d / n) * i, y + (d / n) * (i + 1)];
      const step = look === 'stairs' ? Math.max(top_(a0, b0), top_(a1, b1)) : null;
      const q = (a: number, b: number) => step ?? top_(a, b);
      p.poly(shade(side, -0.3), [a1, b0, z], [a1, b1, z], [a1, b1, q(a1, b1)], [a1, b0, q(a1, b0)]);
      p.poly(side, [a0, b1, z], [a1, b1, z], [a1, b1, q(a1, b1)], [a0, b1, q(a0, b1)]);
      p.poly(i % 2 ? top : shade(top, 0.12), [a0, b0, q(a0, b0)], [a1, b0, q(a1, b0)], [a1, b1, q(a1, b1)], [a0, b1, q(a0, b1)]);
    }
    rim([x, y, top_(x, y)], [x + w, y, top_(x + w, y)], [x + w, y + d, top_(x + w, y + d)], [x, y + d, top_(x, y + d)]);
    return;
  }
  if (look === 'water') {
    // The bottom, the side you can see through to, and the top.
    p.ground(s.belt ? '#173a66' : '#35b4d6', x, y, w, d, z + h);
    return p.ground(s.belt ? 'rgba(38,110,186,.85)' : 'rgba(96,206,240,.55)', x, y, w, d, z + h + (s.fill ?? 0));
  }
  p.box(side, x, y, z, w, d, h, top);
  if (look === 'grate' || look === 'fan') {
    const n = Math.max(4, Math.round(w / 0.18));
    for (let i = 0; i <= n; i++) p.ground(look === 'fan' ? '#c9d2f2' : '#8f97c8', x + (w / n) * i - 0.03, y, 0.06, d, z + h);
    p.ground('#ffcb45', x, y, w, 0.07, z + h);
    p.ground('#ffcb45', x, y + d - 0.07, w, 0.07, z + h);
    return;
  }
  if (look === 'awning' || look === 'board') {
    // Stripes, the way all of these have been since there was sun.
    p.box(side, x, y, z, w, d, h, top);
    const n = Math.max(3, Math.round(w / 0.45));
    for (let i = 1; i < n; i += 2) p.ground('#fff3e0', x + (w / n) * i, y, w / n, d, z + h);
    return rim([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]);
  }
  if (look === 'belt') {
    p.ground('#ffcb45', x, y, w, 0.09, z + h);
    p.ground('#ffcb45', x, y + d - 0.09, w, 0.09, z + h);
    return;
  }
  if (look === 'container' && h > 0.5) for (let i = 1; i * 0.3 < w; i++) p.left(shade(side, -0.16), x + i * 0.3, y + d, z + 0.1, 0.1, h - 0.2);
  if (look === 'office') {
    const n = Math.max(1, Math.round(w / 1.15));
    for (let i = 0; i < n; i++) p.left(i % 3 === 1 ? '#2b3568' : '#ffcf7a', x + (w / n) * (i + 0.18), y + d + 0.002, z + h * 0.36, (w / n) * 0.64, h * 0.4);
  }
  if (look === 'parking') for (let i = 1; i * 1.4 < w; i++) p.ground('#dfe5ff', x + i * 1.4, y + 0.2, 0.06, Math.min(1.8, d - 0.4), z + h);
  if (look === 'billboard') {
    p.left('#ff5fa8', x + 0.1, y + d + 0.002, z + 0.3, w - 0.2, h - 0.5);
    p.onLeft(x, y + d + 0.004, z + h, (k) => {
      k.fillStyle = '#fff6de';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.font = '0.95px Anton, Impact, sans-serif';
      k.fillText('AFTER', w / 2, h * 0.32);
      k.fillText('HOURS', w / 2, h * 0.72);
    });
  }
  if (look === 'shelf') {
    // Books. Nobody has read any of them twice.
    const rows = Math.max(2, Math.round(h / 0.5));
    for (let i = 0; i < rows; i++) for (let q = 0; q * 0.17 < w - 0.3; q++) p.left(['#c9566b', '#3f9f8c', '#d9a441', '#5a7ac8', '#8a5fb0', '#e8dcc8'][(q * 7 + i * 3) % 6]!, x + 0.12 + q * 0.17, y + d + 0.002, z + 0.1 + i * (h / rows), 0.13, h / rows - 0.16 - 0.05 * (q % 3));
    for (let i = 0; i < rows; i++) for (let q = 0; q * 0.17 < d - 0.3; q++) p.right(['#a8465a', '#33806f', '#b08434', '#4a64a4', '#704d90', '#c0b4a4'][(q * 5 + i) % 6]!, x + w + 0.002, y + 0.12 + q * 0.17, z + 0.1 + i * (h / rows), 0.13, h / rows - 0.16 - 0.05 * (q % 3));
  }
  if (look === 'panel' || look === 'gallery') {
    p.left('#4a2c28', x, y + d + 0.002, z, w, Math.min(0.5, h * 0.45));
    p.right('#3a2224', x + w + 0.002, y, z, d, Math.min(0.5, h * 0.45));
  }
  if (look === 'gallery') for (const q of [y, y + d - 0.22]) p.ground('#d8a63f', x, q, w, 0.22, z + h);
  if (look === 'dining') {
    p.ground('#a3324f', x + 0.2, y + d / 2 - 0.25, w - 0.4, 0.5, z + h);
    for (let i = 0; i < Math.floor(w / 0.9); i++) for (const q of [y + 0.32, y + d - 0.32]) {
      c.beginPath();
      c.ellipse(isoX(x + 0.5 + i * 0.9, q), isoY(x + 0.5 + i * 0.9, q, z + h), 0.3, 0.15, 0, 0, 7);
      c.fillStyle = '#ffffff';
      c.fill();
    }
  }
  if (look === 'bed') p.ground('#ffffff', x + 0.12, y + 0.12, w - 0.24, 0.5, z + h);
  if (look === 'conservatory') {
    for (let i = 0; i * 0.6 < w; i++) p.left(i % 2 ? '#4f9a5a' : '#a8d8c8', x + i * 0.6 + 0.05, y + d + 0.002, z + 0.12, 0.5, h - 0.24);
    for (let i = 0; i * 0.6 < d; i++) p.right(i % 2 ? '#3f7a48' : '#86b0a4', x + w + 0.002, y + i * 0.6 + 0.05, z + 0.12, Math.min(0.5, d - i * 0.6 - 0.05), h - 0.24);
    for (let i = 0; i * 0.8 < w; i++) for (let q = i % 2; q * 0.8 < d; q += 2) p.ground('#a8c8b8', x + i * 0.8, y + q * 0.8, Math.min(0.8, w - i * 0.8), Math.min(0.8, d - q * 0.8), z + h);
  }
  if (look === 'shack' || look === 'thatch') {
    for (let i = 1; i * 0.4 < w; i++) p.left(shade(side, -0.18), x + i * 0.4, y + d + 0.002, z, 0.04, h);
    for (let i = 0; i < Math.max(1, Math.round(w / 1.6)); i++) p.left('#ffcf7a', x + 0.5 + i * 1.6, y + d + 0.004, z + h * 0.35, 0.6, h * 0.35);
  }
  if (look === 'cart') {
    p.box(s.paint ?? side, x + 0.02, y + 0.02, z + 0.12, w - 0.04, d - 0.04, h - 0.24, '#ffcf4a');
    for (let i = 0; i < 9; i++) p.box('#ffd95c', x + 0.18 + ((i * 5) % 9) * 0.1, y + 0.16 + ((i * 7) % 9) * 0.1, z + h - 0.1, 0.17, 0.15, 0.1);
    for (const [a, b] of [[0.24, 0.24], [w - 0.24, 0.24]] as const) for (const left of [true, false]) {
      const [qx, qy] = left ? [x + a, y + d] : [x + w, y + b + (a > 0.5 ? d - 0.48 : 0)];
      c.beginPath();
      c.ellipse(isoX(qx, qy), isoY(qx, qy, z + 0.12), 0.18, 0.2, 0, 0, 7);
      c.fillStyle = '#2a2f55';
      c.fill();
    }
  }
  if (look === 'ruin' || look === 'rock') for (let i = 0; i * 0.55 < h; i++) for (let q = (i % 2) * 0.5; q < w; q += 1) p.left(shade(side, -0.16), x + q, y + d + 0.002, z + i * 0.55, 0.04, Math.min(0.55, h - i * 0.55));
  if (look === 'log') for (let i = 0; i * 0.5 < d; i++) p.ground(shade(top, i % 2 ? -0.12 : 0.05), x, y + i * 0.5, w, Math.min(0.5, d - i * 0.5), z + h);
  if (look === 'pillar') return;
  if (look === 'boards') for (let i = 1; i * 0.4 < w; i++) p.ground(shade(top, -0.2), x + i * 0.4, y, 0.04, d, z + h);
  if (look === 'beam' || look === 'lift') for (let i = 0; i * 0.4 < w; i += 2) p.left('#1c2142', x + i * 0.4, y + d + 0.002, z, Math.min(0.4, w - i * 0.4), h);
  rim([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]);
}
