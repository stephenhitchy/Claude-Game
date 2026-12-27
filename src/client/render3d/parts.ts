import { AdditiveBlending, Box3, BoxGeometry, BufferGeometry, Color, Group, type Material, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';

/**
 * Weapons come in one piece, because one piece is one thing to draw. They were made of pieces, though, and the pieces are
 * still in there. This finds them again, so that a cylinder can turn and a hammer can fall. Nothing extra is downloaded:
 * every part is the same points with a shorter list of triangles.
 */
type Where = (b: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }) => boolean;
interface Piece {
  name: string;
  /** What it turns about, in the model. */
  pivot: readonly [number, number, number];
  is: Where;
}
export const PIECES: Partial<Record<WeaponId, readonly Piece[]>> = {
  magnum: [
    { name: 'hammer', pivot: [0, 0.4, -0.09], is: (b) => b.z1 < -0.05 && b.y0 > 0.38 },
    { name: 'trigger', pivot: [0, 0.24, 0.05], is: (b) => b.y1 < 0.26 && b.y0 > 0.16 && b.z0 > 0.02 && b.z1 < 0.1 && b.x1 - b.x0 < 0.03 },
    // Round, and as long as a cartridge. And the six of them in the back of it.
    { name: 'drum', pivot: [0, 0.325, 0.045], is: (b) => b.z0 >= 0 && b.z1 < 0.25 && b.y0 > 0.22 && b.y1 < 0.43 && !(b.x1 - b.x0 < 0.03 && b.z1 - b.z0 > 0.25) },
  ],
  lance: [
    { name: 'top', pivot: [0, 0.49, -0.1], is: (b) => b.y0 > 0.44 && b.y1 < 0.54 && b.z1 > 0.6 },
    { name: 'under', pivot: [0, 0.27, -0.1], is: (b) => b.y0 > 0.2 && b.y1 < 0.32 && b.z1 > 0.6 },
    ...[0, 1, 2, 3, 4].map((i) => ({ name: `ring${i}`, pivot: [0, 0.378, 0.04 + i * 0.15] as const, is: ((b) => Math.abs(b.z0 - (0.02 + i * 0.15)) < 0.02 && b.z1 - b.z0 < 0.06 && b.y1 - b.y0 > 0.1) as Where })),
    { name: 'mouth', pivot: [0, 0.378, 0.86], is: (b) => b.z0 > 0.78 },
  ],
  maul: [{ name: 'core', pivot: [0, 0.82, 0], is: (b) => b.y0 > 0.6 && b.z0 > -0.18 && b.z1 < 0.18 && b.x1 - b.x0 > 0.2 }],
  graviton: [
    // The arms, either side of what they do not touch, and the two hoops they hold up between them.
    { name: 'left', pivot: [0.08, 0.35, 0.13], is: (b) => b.x0 > 0.03 && b.z0 > 0.05 && b.z1 > 0.4 },
    { name: 'right', pivot: [-0.08, 0.35, 0.13], is: (b) => b.x1 < -0.03 && b.z0 > 0.05 && b.z1 > 0.4 },
    { name: 'inner', pivot: [0, 0.355, 0.42], is: (b) => b.z0 > 0.38 && b.z1 < 0.46 && b.x1 - b.x0 > 0.3 },
    { name: 'outer', pivot: [0, 0.355, 0.52], is: (b) => b.z0 > 0.48 && b.z1 < 0.56 && b.x1 - b.x0 > 0.2 },
    { name: 'core', pivot: [0, 0.355, 0.44], is: (b) => b.z0 > 0.34 && b.z1 < 0.54 && b.x1 - b.x0 < 0.2 && b.y0 > 0.25 && b.x0 < 0 && b.x1 > 0 },
  ],
  // The half that goes. The rest of it stays on their hand.
  piston: [{ name: 'fist', pivot: [0, 0.34, 0.42], is: (b) => b.z0 > 0.315 }],
  sniper: [{ name: 'bolt', pivot: [0, 0.345, -0.1], is: (b) => b.x0 > 0.02 && b.z1 < 0.02 && b.y1 < 0.4 }],
};
const boxed = (b: Box3) => ({ x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z0: b.min.z, z1: b.max.z });

/** Which triangles are joined to which. */
function islands(g: BufferGeometry): Array<{ box: Box3; tris: number[] }> {
  const p = g.attributes.position!;
  const index = g.index!;
  const key = new Map<string, number>();
  const at = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
    let n = key.get(k);
    if (n === undefined) key.set(k, (n = key.size));
    at[i] = n;
  }
  const up = Uint32Array.from({ length: key.size }, (_, i) => i);
  const find = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]!]!;
    return i;
  };
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [find(at[index.getX(i)]!), find(at[index.getX(i + 1)]!), find(at[index.getX(i + 2)]!)];
    up[a] = b;
    up[find(b)] = find(c);
  }
  const out = new Map<number, { box: Box3; tris: number[] }>();
  const v = new Vector3();
  for (let i = 0; i < index.count; i++) {
    const n = index.getX(i);
    const r = find(at[n]!);
    let q = out.get(r);
    if (!q) out.set(r, (q = { box: new Box3(), tris: [] }));
    q.box.expandByPoint(v.fromBufferAttribute(p, n));
    q.tris.push(n);
  }
  return [...out.values()];
}
const share = (g: BufferGeometry, tris: number[]): BufferGeometry => {
  const s = new BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) s.setAttribute(n, a);
  s.setIndex(tris);
  s.boundingSphere = g.boundingSphere;
  return s;
};
const known = new WeakMap<BufferGeometry, Map<string, BufferGeometry>>();
export function apart(id: WeaponId, g: BufferGeometry): Map<string, BufferGeometry> {
  let got = known.get(g);
  if (got) return got;
  got = new Map();
  const pieces = PIECES[id];
  if (!pieces || !g.index) got.set('', g);
  else {
    if (!g.boundingSphere) g.computeBoundingSphere();
    const lists = new Map<string, number[]>([['', []]]);
    for (const { box, tris } of islands(g)) {
      const b = boxed(box);
      const name = pieces.find((q) => q.is(b))?.name ?? '';
      const l = lists.get(name) ?? [];
      if (!lists.has(name)) lists.set(name, l);
      for (const t of tris) l.push(t);
    }
    for (const [name, l] of lists) if (l.length) got.set(name, share(g, l));
  }
  known.set(g, got);
  return got;
}

/** Slots in the back of it, facing whoever is behind: their only way of knowing how full it is. */
const VENTS: Partial<Record<WeaponId, ReadonlyArray<readonly [number, number, number, number, number, number]>>> = {
  lance: [0, 1, 2, 3].map((i) => [0, 0.27 + i * 0.07, -0.545, 0.12, 0.03, 0.012] as const),
};
const COOL = new Color('#ff6a1c');
const HOT = new Color('#fff0c4');
/** A weapon that can be taken hold of, with whatever moves on it as a thing that can be moved. */
export class Built extends Group {
  readonly part = new Map<string, Group>();
  constructor(id: WeaponId, g: BufferGeometry, material: Material) {
    super();
    for (const [name, geo] of apart(id, g)) {
      const mesh = new Mesh(geo, material);
      mesh.castShadow = true;
      if (!name) {
        this.add(mesh);
        continue;
      }
      const [x, y, z] = PIECES[id]!.find((q) => q.name === name)!.pivot;
      const hinge = new Group();
      hinge.position.set(x, y, z);
      hinge.userData.home = hinge.position.clone();
      mesh.position.set(-x, -y, -z);
      hinge.add(mesh);
      this.add(hinge);
      this.part.set(name, hinge);
    }
    const at = VENTS[id];
    if (!at) return;
    this.vent = new MeshBasicMaterial({ color: '#000000', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
    for (const [x, y, z, w, h, d] of at) {
      const m = new Mesh(new BoxGeometry(w, h, d), this.vent);
      m.position.set(x, y, z);
      m.renderOrder = 6;
      this.add(m);
    }
  }
  /** There, or somewhere else for the moment. */
  show(name: string, on: boolean): void {
    const h = this.part.get(name);
    if (h) h.visible = on;
  }
  private vent: MeshBasicMaterial | null = null;
  /** Something in there is hot, and it shows: 0 to 1, and past that it is white. */
  heat(k: number): void {
    this.vent?.color.copy(COOL).lerp(HOT, Math.min(1, k)).multiplyScalar(0.12 + k * 1.9);
  }
  /** Turned this far, and slid this far, from where it was made. */
  set(name: string, rx = 0, ry = 0, rz = 0, dx = 0, dy = 0, dz = 0): this {
    const h = this.part.get(name);
    if (!h) return this;
    h.rotation.set(rx, ry, rz);
    const home = h.userData.home as Vector3;
    h.position.set(home.x + dx, home.y + dy, home.z + dz);
    return this;
  }
}
