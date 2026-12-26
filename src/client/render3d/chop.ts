import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3 } from 'three';

/**
 * A town is a few very large models, and the camera only ever sees a corner of
 * it. Cut into squares, the graphics card can skip the ones out of sight. All
 * the pieces read the same points, so nothing is stored or sent twice.
 */
export function chop(g: BufferGeometry, size = 9): BufferGeometry[] {
  const { index } = g;
  const p = g.attributes.position!;
  if (!index) return [g];
  const squares = new Map<string, number[]>();
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const key = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / size)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / size)}`;
    const own = squares.get(key);
    if (own) own.push(a, b, c);
    else squares.set(key, [a, b, c]);
  }
  if (squares.size < 2) return [g];
  const v = new Vector3();
  return [...squares.values()].map((own) => {
    const piece = new BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) piece.setAttribute(name, a);
    piece.setIndex(new BufferAttribute(p.count > 65535 ? new Uint32Array(own) : new Uint16Array(own), 1));
    const [lo, hi] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
    for (const i of own) {
      v.set(p.getX(i), p.getY(i), p.getZ(i));
      lo.min(v);
      hi.max(v);
    }
    piece.boundingSphere = new Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2);
    return piece;
  });
}
/** The same mesh in pieces, side by side where it was. Small ones are not worth the trouble. */
export function chopped(m: Mesh, size = 9): Mesh[] {
  if ((m.geometry.index?.count ?? 0) < 45_000) return [m];
  return chop(m.geometry as BufferGeometry, size).map((g) => {
    const q = new Mesh(g, m.material);
    q.name = m.name;
    q.castShadow = m.castShadow;
    q.receiveShadow = m.receiveShadow;
    q.matrixAutoUpdate = false;
    return q;
  });
}
