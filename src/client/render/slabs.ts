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
};
/** What a slab covers on screen, in tile units, with room for its outline. */
export function slabBounds(p: Placed): { left: number; top: number; right: number; bottom: number } {
  const { w, d, h } = p.size!;
  const z = p.z ?? 0;
  const rise = p.slope ? Math.max(0, p.slope.x * w + p.slope.y * d) : 0;
  const [x0, y0, x1, y1] = [p.x - w / 2, p.y - d / 2, p.x + w / 2, p.y + d / 2];
  return { left: isoX(x0, y1) - 0.2, top: isoY(x0, y0, z + h + rise) - 0.2, right: isoX(x1, y0) + 0.2, bottom: isoY(x1, y1, z) + 0.3 };
}

export function drawSlab(p: Pen, s: Placed): void {
  const { w, d, h } = s.size!;
  const z = s.z ?? 0;
  const [x, y] = [s.x - w / 2, s.y - d / 2];
  const look = s.look ?? (s.kind === 'lift' ? 'lift' : 'boards');
  const [side0, top0] = LOOKS[look]!;
  const side = s.paint ?? side0;
  const top = s.paint && look === 'container' ? shade(s.paint, 0.25) : top0;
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
    // Every ramp in the game goes up to the right.
    const up = s.slope.x * w;
    const n = look === 'stairs' ? Math.max(3, Math.round(up / 0.2)) : 1;
    for (let i = 0; i < n; i++) {
      const [a, b] = [x + (w / n) * i, x + (w / n) * (i + 1)];
      const [za, zb] = look === 'stairs' ? [z + (up / n) * (i + 1), z + (up / n) * (i + 1)] : [z + h, z + h + up];
      p.poly(side, [a, y + d, z], [b, y + d, z], [b, y + d, zb], [a, y + d, za]);
      p.poly(i % 2 ? top : shade(top, 0.12), [a, y, za], [b, y, zb], [b, y + d, zb], [a, y + d, za]);
    }
    p.right(shade(side, -0.3), x + w, y, z, d, h + up);
    rim([x, y, z + h], [x + w, y, z + h + up], [x + w, y + d, z + h + up], [x, y + d, z + h]);
    return;
  }
  p.box(side, x, y, z, w, d, h, top);
  if (look === 'container' && h > 0.5) for (let i = 1; i * 0.3 < w; i++) p.left(shade(side, -0.16), x + i * 0.3, y + d, z + 0.1, 0.1, h - 0.2);
  if (look === 'office') {
    const n = Math.max(1, Math.round(w / 1.15));
    for (let i = 0; i < n; i++) p.left(i % 3 === 1 ? '#2b3568' : '#ffcf7a', x + (w / n) * (i + 0.18), y + d + 0.002, z + h * 0.36, (w / n) * 0.64, h * 0.4);
  }
  if (look === 'boards') for (let i = 1; i * 0.4 < w; i++) p.ground(shade(top, -0.2), x + i * 0.4, y, 0.04, d, z + h);
  if (look === 'beam' || look === 'lift') for (let i = 0; i * 0.4 < w; i += 2) p.left('#1c2142', x + i * 0.4, y + d + 0.002, z, Math.min(0.4, w - i * 0.4), h);
  rim([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]);
}
