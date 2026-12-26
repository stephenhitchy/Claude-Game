import type { Placed } from '../../shared/sim/chaos/things.ts';
import { INK, isoX, isoY, type Pen, shade } from './iso.ts';

/**
 * Terrain for the flat view. Same places, same heights, and the same promise as
 * the 3D one: a pale edge means you can stand on it.
 */
const EDGE = '#fff1c9';
const LOOKS: Record<string, readonly [side: string, top: string]> = {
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
};
/** What a slab covers on screen, in tile units, with room for its outline. */
export function slabBounds(p: Placed): { left: number; top: number; right: number; bottom: number } {
  const { w, d, h } = p.size!;
  const z = p.z ?? 0;
  const rise = p.slope ? Math.max(0, p.slope.x * w, p.slope.y * d) : 0;
  const [x0, y0, x1, y1] = [p.x - w / 2, p.y - d / 2, p.x + w / 2, p.y + d / 2];
  return { left: isoX(x0, y1) - 0.2, top: isoY(x0, y0, z + h + rise) - 0.2 - (p.look === 'billboard' ? 0.4 : 0), right: isoX(x1, y0) + 0.2, bottom: isoY(x1, y1, z) + 0.3 };
}

export function drawSlab(p: Pen, s: Placed): void {
  const { w, d, h } = s.size!;
  const z = s.z ?? 0;
  const [x, y] = [s.x - w / 2, s.y - d / 2];
  const look = s.look ?? (s.kind === 'lift' ? 'lift' : 'boards');
  const [side0, top0] = LOOKS[look]!;
  const side = s.paint ?? side0;
  const top = s.paint && ['container', 'float', 'awning', 'board'].includes(look) ? shade(s.paint, 0.25) : top0;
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
  if (look === 'pillar') return;
  if (look === 'boards') for (let i = 1; i * 0.4 < w; i++) p.ground(shade(top, -0.2), x + i * 0.4, y, 0.04, d, z + h);
  if (look === 'beam' || look === 'lift') for (let i = 0; i * 0.4 < w; i += 2) p.left('#1c2142', x + i * 0.4, y + d + 0.002, z, Math.min(0.4, w - i * 0.4), h);
  rim([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]);
}
