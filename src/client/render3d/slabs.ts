import type { Placed } from '../../shared/sim/chaos/things.ts';

/**
 * What terrain looks like, made from the same numbers it is walked on with.
 * No Three.js in here: it only fills in lists, so the shapes can be tested and
 * looked at anywhere. Scene axes: x along the shops, y up, z toward the viewer.
 *
 * One promise to the player: anything with a pale edge round the top can be
 * stood on. Nothing else in the street has one.
 */
export interface Shape {
  position: number[];
  normal: number[];
  color: number[];
  /** Roughness, metalness, glow, accent. The same four the models carry. */
  surface: number[];
}
type P3 = readonly [number, number, number];
type Finish = readonly [rough: number, metal: number, glow: number];
const MATT: Finish = [0.85, 0, 0];
const STEEL: Finish = [0.42, 0.55, 0];
const LIT: Finish = [0.6, 0, 1];

/** Painted colours are given as people write them. Light is added up in straight lines. */
const paint = (hex: string, k = 1): P3 => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.min(1, (c / 255) ** 2.2 * k)) as unknown as P3;
};
export const EDGE = '#fff1c9';

class Maker {
  readonly shape: Shape = { position: [], normal: [], color: [], surface: [] };
  /** Four corners, going round so that the front faces you, in one colour. */
  quad(a: P3, b: P3, c: P3, d: P3, col: P3, f: Finish = MATT): void {
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    const l = Math.hypot(...n) || 1;
    for (const p of [a, b, c, a, c, d]) {
      this.shape.position.push(...p);
      this.shape.normal.push(n[0] / l, n[1] / l, n[2] / l);
      this.shape.color.push(...col);
      this.shape.surface.push(f[0], f[1], f[2], 0);
    }
  }
  /** A box from one corner to the other. The underside is left out unless asked for: nobody looks up. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: P3, f: Finish = MATT, top = col): void {
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, f);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, f);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, f);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, f);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, f);
  }
}
/** The colours of a kind of floor, before anybody paints it. */
const PLAIN: Record<NonNullable<Placed['look']> | 'lift', { side: string; top: string; finish: Finish }> = {
  office: { side: '#d8705a', top: '#8d86b4', finish: MATT },
  container: { side: '#3f9f8c', top: '#6fc4b2', finish: STEEL },
  bridge: { side: '#5d6796', top: '#8791c4', finish: STEEL },
  stairs: { side: '#7d6a86', top: '#b5a4c4', finish: MATT },
  boards: { side: '#9a6a44', top: '#d9a066', finish: MATT },
  beam: { side: '#e0a02c', top: '#ffcb45', finish: STEEL },
  lift: { side: '#54608f', top: '#9aa6dc', finish: STEEL },
};

/** One piece of terrain, about the middle of its footprint, with its bottom at 0. */
export function slab(p: Placed): Shape {
  const m = new Maker();
  const { w, d, h } = p.size ?? { w: 1, d: 1, h: 0.25 };
  const [x, z] = [w / 2, d / 2];
  const look = p.look ?? (p.kind === 'lift' ? 'lift' : 'boards');
  const base = PLAIN[look];
  const side = paint(p.paint ?? base.side);
  const dark = paint(p.paint ?? base.side, 0.55);
  const top = paint(p.paint && look === 'container' ? p.paint : base.top, p.paint && look === 'container' ? 1.35 : 1);
  const f = base.finish;

  if (p.slope) {
    const rise = p.slope.x * w + p.slope.y * d;
    const long = p.slope.x ? w : d;
    /** Along the slope from 0 to 1, across from -1 to 1, and up. */
    const at = (k: number, s: number, y: number): P3 => (p.slope!.x ? [-x + w * (p.slope!.x > 0 ? k : 1 - k), y, s * z * (p.slope!.x > 0 ? 1 : -1)] : [s * x * (p.slope!.y > 0 ? -1 : 1), y, -z + d * (p.slope!.y > 0 ? k : 1 - k)]);
    const up = Math.abs(rise);
    const n = look === 'stairs' ? Math.max(3, Math.round(up / 0.2)) : Math.max(4, Math.round(long / 0.3));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      if (look === 'stairs') {
        const y = up * b;
        m.quad(at(a, 1, y), at(b, 1, y), at(b, -1, y), at(a, -1, y), top, f);
        m.quad(at(a, 1, up * a), at(a, 1, y), at(a, -1, y), at(a, -1, up * a), side, f);
        // The nose of every step, so they can be counted in the dark.
        m.quad(at(a, 1, y + 0.006), at(a + 0.18 / n, 1, y + 0.006), at(a + 0.18 / n, -1, y + 0.006), at(a, -1, y + 0.006), paint(EDGE));
        m.quad(at(a, 1, 0), at(b, 1, 0), at(b, 1, y), at(a, 1, y), side, f);
        m.quad(at(b, -1, 0), at(a, -1, 0), at(a, -1, y), at(b, -1, y), side, f);
      } else {
        const shade = paint(base.top, i % 2 ? 0.86 : 1);
        m.quad(at(a, 1, up * a), at(b, 1, up * b), at(b, -1, up * b), at(a, -1, up * a), shade, f);
      }
    }
    if (look !== 'stairs') {
      m.quad(at(0, 1, 0), at(1, 1, 0), at(1, 1, up), at(0, 1, 0), side, f);
      m.quad(at(1, -1, 0), at(0, -1, 0), at(0, -1, 0), at(1, -1, up), side, f);
      for (const s of [1, -1]) {
        const [o, i] = [s, s * (1 - 0.14 / (p.slope.x ? z : x))];
        const e = [at(0, o, 0.012), at(1, o, up + 0.012), at(1, i, up + 0.012), at(0, i, 0.012)] as const;
        s > 0 ? m.quad(e[0], e[1], e[2], e[3], paint(EDGE)) : m.quad(e[3], e[2], e[1], e[0], paint(EDGE));
      }
    }
    m.quad(at(1, 1, 0), at(1, -1, 0), at(1, -1, up), at(1, 1, up), dark, f);
    return m.shape;
  }

  const thin = h < 0.5;
  if (look === 'container' && !thin) {
    m.box(-x, 0, -z, x, h, z, dark, f, top);
    // Ribs, on the sides anybody sees.
    const rib = 0.24;
    for (let i = 0; i * rib < w - 0.2; i++) m.box(-x + 0.1 + i * rib, 0.12, z - 0.01, -x + 0.1 + i * rib + rib * 0.55, h - 0.14, z + 0.035, side, f);
    for (let i = 0; i * rib < d - 0.2; i++) m.box(x - 0.01, 0.12, -z + 0.1 + i * rib, x + 0.035, h - 0.14, -z + 0.1 + i * rib + rib * 0.55, side, f);
    for (const [a, b] of [[0, 0.12], [h - 0.14, h]] as const) {
      m.box(-x, a, z - 0.01, x + 0.045, b, z + 0.045, side, f);
      m.box(x - 0.01, a, -z, x + 0.045, b, z + 0.045, side, f);
    }
  } else if (look === 'office') {
    m.box(-x, 0, -z, x, h, z, side, f, top);
    const [lo, hi] = [h * 0.36, h * 0.76];
    const pane = (i: number): [P3, Finish] => (i % 3 === 1 ? [paint('#2b3568'), [0.15, 0.2, 0]] : [paint(i % 2 ? '#ffcf7a' : '#ffb45c', 0.9), LIT]);
    const across = Math.max(1, Math.round(w / 1.15));
    for (let i = 0; i < across; i++) {
      const a = -x + (w / across) * (i + 0.18);
      const [col, g] = pane(i);
      m.box(a - 0.06, lo - 0.07, z, a + (w / across) * 0.64 + 0.06, hi + 0.06, z + 0.03, dark, f);
      m.quad([a, lo, z + 0.034], [a + (w / across) * 0.64, lo, z + 0.034], [a + (w / across) * 0.64, hi, z + 0.034], [a, hi, z + 0.034], col, g);
    }
    const down = Math.max(1, Math.round(d / 1.3));
    for (let i = 0; i < down; i++) {
      const a = z - (d / down) * (i + 0.18);
      const [col, g] = pane(i + 1);
      m.box(x, lo - 0.07, a - (d / down) * 0.64 - 0.06, x + 0.03, hi + 0.06, a + 0.06, dark, f);
      m.quad([x + 0.034, lo, a], [x + 0.034, lo, a - (d / down) * 0.64], [x + 0.034, hi, a - (d / down) * 0.64], [x + 0.034, hi, a], col, g);
    }
  } else {
    m.box(-x, 0, -z, x, h, z, side, f, top);
    m.quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], dark, f);
    if (look === 'boards') {
      const n = Math.round(w / 0.32);
      for (let i = 0; i < n; i++) if (i % 2) m.quad([-x + (w / n) * i, h + 0.004, z], [-x + (w / n) * (i + 0.94), h + 0.004, z], [-x + (w / n) * (i + 0.94), h + 0.004, -z], [-x + (w / n) * i, h + 0.004, -z], paint(base.top, 0.78), f);
    } else if (look === 'bridge') {
      const n = Math.round(d / 0.4);
      for (let i = 1; i < n; i++) m.quad([-x, h + 0.004, -z + (d / n) * i + 0.02], [x, h + 0.004, -z + (d / n) * i + 0.02], [x, h + 0.004, -z + (d / n) * i - 0.02], [-x, h + 0.004, -z + (d / n) * i - 0.02], paint(base.top, 0.5), f);
    } else if (look === 'beam' || look === 'lift') {
      // Stripes: it moves, and it will not stop for you.
      const n = Math.round(w / 0.4);
      for (let i = 0; i < n; i += 2) {
        const [a, b] = [-x + (w / n) * i, -x + (w / n) * (i + 1)];
        m.quad([a, 0.01, z + 0.012], [b, 0.01, z + 0.012], [b, h, z + 0.012], [a, h, z + 0.012], paint('#1c2142'));
      }
      const r = Math.round(d / 0.4);
      for (let i = 0; i < r; i += 2) {
        const [a, b] = [z - (d / r) * i, z - (d / r) * (i + 1)];
        m.quad([x + 0.012, 0.01, a], [x + 0.012, 0.01, b], [x + 0.012, h, b], [x + 0.012, h, a], paint('#1c2142'));
      }
      // What it hangs from.
      if (look === 'beam') for (const s of [-0.8, 0.8]) m.box(x * s - 0.025, h, -0.025, x * s + 0.025, h + 7, 0.025, paint('#2a3060'), STEEL);
    }
  }
  // The promise.
  const e = 0.075;
  const y = h + 0.012;
  const edge = paint(EDGE, look === 'lift' || look === 'beam' ? 1.15 : 1);
  m.quad([-x, y, z], [x, y, z], [x, y, z - e], [-x, y, z - e], edge);
  m.quad([x - e, y, z - e], [x, y, z - e], [x, y, -z + e], [x - e, y, -z + e], edge);
  m.quad([-x, y, -z + e], [x, y, -z + e], [x, y, -z], [-x, y, -z], edge);
  m.quad([-x, y, z - e], [-x + e, y, z - e], [-x + e, y, -z + e], [-x, y, -z + e], edge);
  m.quad([-x, h - 0.06, z + 0.02], [x, h - 0.06, z + 0.02], [x, h + 0.012, z + 0.02], [-x, h + 0.012, z + 0.02], edge);
  m.quad([x + 0.02, h - 0.06, z], [x + 0.02, h - 0.06, -z], [x + 0.02, h + 0.012, -z], [x + 0.02, h + 0.012, z], edge);
  return m.shape;
}

/** The small parts: something to hold a floor up with, and something for it to turn into. */
export function part(kind: 'post' | 'plank', h: number): Shape {
  const m = new Maker();
  if (kind === 'plank') {
    m.box(-0.72, 0, -0.14, 0.72, 0.09, 0.14, paint('#9a6a44'), MATT, paint('#d9a066'));
    return m.shape;
  }
  const r = 0.07;
  m.box(-0.2, 0, -0.2, 0.2, 0.05, 0.2, paint('#6d76a8'), STEEL);
  m.box(-r, 0.05, -r, r, h, r, paint('#ff9a3d'), STEEL);
  for (const y of [0.55, h * 0.72]) m.box(-r - 0.035, y, -r - 0.035, r + 0.035, y + 0.12, r + 0.035, paint('#c7cff2'), STEEL);
  return m.shape;
}
