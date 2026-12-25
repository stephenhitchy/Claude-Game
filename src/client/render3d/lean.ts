import { BufferAttribute, BufferGeometry, type Mesh, type WebGLRenderer } from 'three';

/**
 * Cheaper versions of a model, made in the browser from the model itself.
 *
 * Vertices that share a small box, face the same way and hang from the same
 * bone become one. Only the list of triangles is new: the points and their
 * paint are shared with the original, so a lean copy costs no download and
 * next to no memory.
 */
const kept = new WeakMap<BufferGeometry, Map<string, BufferGeometry>>();

export function lean(g: BufferGeometry, cell: number, paint = false): BufferGeometry {
  const known = kept.get(g) ?? new Map<string, BufferGeometry>();
  kept.set(g, known);
  const name = `${cell}${paint ? 'p' : ''}`;
  const hit = known.get(name);
  if (hit) return hit;
  const [p, n, c, s, j] = ['position', 'normal', 'color', '_surface', 'skinIndex'].map((k) => g.getAttribute(k));
  const index = g.index;
  if (!p || !n || !index) return g;
  const home = new Uint32Array(p.count);
  const first = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const side = (n.getX(i) > 0 ? 1 : 0) + (n.getY(i) > 0 ? 2 : 0) + (n.getZ(i) > 0 ? 4 : 0);
    let key = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${side}`;
    if (j) key += `,${j.getX(i)}`;
    // Close enough to see paint, so do not smear a pupil over an eye.
    if (paint && c) key += `,${Math.round(c.getX(i) * 3)}${Math.round(c.getY(i) * 3)}${Math.round(c.getZ(i) * 3)}${s ? Math.round(s.getW(i)) : 0}`;
    const f = first.get(key);
    if (f === undefined) first.set(key, i);
    home[i] = f ?? i;
  }
  const out: number[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, d] = [home[index.getX(t)]!, home[index.getX(t + 1)]!, home[index.getX(t + 2)]!];
    if (a !== b && b !== d && d !== a) out.push(a, b, d);
  }
  const small = new BufferGeometry();
  for (const [k, v] of Object.entries(g.attributes)) small.setAttribute(k, v);
  small.setIndex(new BufferAttribute(p.count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
  small.boundingBox = g.boundingBox;
  small.boundingSphere = g.boundingSphere;
  known.set(name, small);
  return small;
}

/** Meshes whose shadow is thrown by something simpler. */
const stunt = new Map<Mesh, BufferGeometry>();
export const throwShadow = (m: Mesh, g: BufferGeometry) => void stunt.set(m, g);
export const dropShadow = (m: Mesh) => void stunt.delete(m);

/**
 * The renderer lists what to draw, then draws shadows, then draws the list. So
 * a mesh may wear another shape for exactly as long as the shadows take.
 */
export function leanShadows(renderer: WebGLRenderer): void {
  const map = renderer.shadowMap as unknown as { render(...a: unknown[]): void };
  const draw = map.render;
  map.render = (...a) => {
    const worn = [...stunt].map(([m, g]) => {
      const full = m.geometry;
      m.geometry = g;
      return [m, full] as const;
    });
    try {
      draw.apply(map, a);
    } finally {
      for (const [m, full] of worn) m.geometry = full;
    }
  };
}
