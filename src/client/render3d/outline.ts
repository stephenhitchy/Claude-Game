import { BufferGeometry, Float32BufferAttribute } from 'three';

/**
 * The shape of a particular bird, as a line. Used for chalk on a pavement and
 * for stars in the sky, so both are unmistakably somebody.
 */
export type Point = readonly [x: number, y: number];
const kept = new WeakMap<BufferGeometry, Map<number, Point[]>>();

/** Seen from the front, clockwise from the top: `n` points as far out as the bird goes in each direction. */
export function contour(g: BufferGeometry, n = 96): Point[] {
  const known = kept.get(g) ?? new Map<number, Point[]>();
  kept.set(g, known);
  const hit = known.get(n);
  if (hit) return hit;
  const p = g.getAttribute('position');
  let top = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const mid = top * 0.46;
  const far = new Float32Array(n);
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i) - mid];
    const k = Math.floor((((Math.atan2(x, y) / (Math.PI * 2)) % 1) + 1) * n) % n;
    far[k] = Math.max(far[k]!, Math.hypot(x, y));
  }
  // A hand drew this. It cuts corners.
  const at = (i: number) => far[(i + n) % n]!;
  const soft = n > 40 ? Array.from(far, (r, i) => Math.max(r * 0.55 + (at(i - 1) + at(i + 1)) * 0.225, 0.12)) : Array.from(far, (r) => Math.max(r, 0.12));
  const out = soft.map((r, i): Point => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return [Math.sin(a) * r, Math.cos(a) * r + mid];
  });
  known.set(n, out);
  return out;
}

/** A closed line of some thickness, flat in x and y. `setDrawRange` draws it a bit at a time. */
export function ribbon(points: readonly Point[], wide: number, wobble = 0): BufferGeometry {
  const n = points.length;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const [p, a, b] = [points[i % n]!, points[(i + n - 1) % n]!, points[(i + 1) % n]!];
    const [tx, ty] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(tx, ty) || 1;
    const w = (wide / 2) * (1 + wobble * Math.sin(i * 12.9898) * Math.cos(i * 4.1));
    const [nx, ny] = [(-ty / l) * w, (tx / l) * w];
    pos.push(p[0] + nx, p[1] + ny, 0, p[0] - nx, p[1] - ny, 0);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}
