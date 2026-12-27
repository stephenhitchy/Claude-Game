import { type BufferGeometry, Float32BufferAttribute, type Group, Mesh, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { BIRD_IDS, type BirdId } from '../../shared/looks.ts';

/**
 * Every model the 3D view uses, loaded once. Files are plain GLB, so a model
 * made in Blender replaces a sculpted one by taking its file name; the naming
 * contract is in ASSET_PIPELINE.md.
 */
export interface Library {
  city: Group;
  props: Map<string, BufferGeometry>;
  owl(bird: BirdId): Group;
  bouncer: Group;
  /** The rest of The Strip. Fetched the first time somebody might go there. */
  strip(): Promise<Group>;
  /** The art for one place. Its floors, and everything round them. Fetched when somebody is going there. */
  place(id: string): Promise<Group>;
}
/** The places that have a file of their own. */
export const PLACES: ReadonlySet<string> = new Set(['penthouse', 'canal', 'district', 'yard', 'mine', 'forest', 'manor', 'site', 'airport', 'desert', 'casino', 'corner', 'strip']);
/** The Strip has had a file of its own since before places did. This is what was put on it afterwards. */
const FILE: Record<string, string> = { strip: 'avenue' };

/** Models from other tools have materials and textures, not painted surfaces. Translate them. */
export function painted(mesh: Mesh): BufferGeometry {
  const g = mesh.geometry;
  const n = g.attributes.position!.count;
  const m = mesh.material as MeshStandardMaterial;
  if (!g.attributes.color) {
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) m.color.toArray(c, i * 3);
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
  }
  if (!g.attributes._surface) {
    const s = new Float32Array(n * 4);
    const glow = Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity;
    for (let i = 0; i < n; i++) s.set([m.roughness, m.metalness, Math.min(1, glow), 0], i * 4);
    g.setAttribute('_surface', new Float32BufferAttribute(s, 4));
  }
  return g;
}

/** The same numbers, written out plainly, so that two models can be put in one. */
function plainly(one: BufferGeometry): BufferGeometry {
  const plain = one.clone();
  for (const [name, a] of Object.entries(plain.attributes)) {
    const out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
    plain.setAttribute(name, new Float32BufferAttribute(out, a.itemSize));
  }
  return plain;
}
export const together = (...parts: BufferGeometry[]): BufferGeometry => mergeGeometries(parts.map(plainly)) ?? parts[0]!;

/** One plunger, twice, crossed: the weapon as it is carried. What it fires is the one it was made from. */
export function doubled(one: BufferGeometry): BufferGeometry {
  const plain = plainly(one);
  const lean = (a: number) => plain.clone().scale(1.08, 1.08, 1.08).rotateZ(a).translate(-a * 0.12, 0, a * 0.09);
  return mergeGeometries([lean(0.5), lean(-0.5)]) ?? one;
}

/** Things that are one model and two names, so nobody downloads it twice. The cart is a `trolley` until somebody has let go of it. */
export function again(shelf: Map<string, BufferGeometry>): void {
  // A glove is a box with a fist on the end of it, until somebody presses the button.
  const [box, fist] = [shelf.get('piston_box'), shelf.get('piston_fist')];
  if (box && fist && !shelf.has('piston')) shelf.set('piston', together(box, fist.clone().scale(0.82, 0.82, 0.82).translate(0, 0.34, 0.42)));
  for (const [name, of] of [['basket', 'trolley'], ['swivel', 'chair'], ['honker', 'goose'], ['bees', 'bee']] as const) if (!shelf.has(name) && shelf.has(of)) shelf.set(name, shelf.get(of)!);
}

let pending: Promise<Library> | null = null;
export function loadLibrary(): Promise<Library> {
  pending ??= (async () => {
    const loader = new GLTFLoader();
    const get = async (name: string) => {
      const gltf = await loader.loadAsync(`${process.env.MODELS}/${name}.glb`);
      gltf.scene.animations = gltf.animations;
      return gltf.scene;
    };
    const [city, props, bouncer, ...owls] = await Promise.all([get('city'), get('props'), get('bouncer'), ...BIRD_IDS.map(get)]);
    const shelf = new Map<string, BufferGeometry>();
    props!.traverse((o) => {
      if (o instanceof Mesh) shelf.set(o.name, painted(o));
    });
    const cup = shelf.get('plunger')!;
    shelf.set('cup', cup).set('plunger', doubled(cup));
    again(shelf);
    city!.traverse((o) => void (o instanceof Mesh && painted(o)));
    [bouncer!, ...owls].forEach((s) => s.traverse((o) => void (o instanceof Mesh && painted(o))));
    const later = new Map<string, Promise<Group>>();
    const place = (name: string) => {
      let p = later.get(name);
      if (!p) {
        later.set(name, (p = get(name).then((g) => (g.traverse((o) => void (o instanceof Mesh && painted(o))), g))));
        p.catch(() => later.delete(name));
      }
      return p;
    };
    return { strip: () => place('strip'), place: (id) => place(FILE[id] ?? id), city: city!, props: shelf, bouncer: bouncer!, owl: (bird) => clone(owls[BIRD_IDS.indexOf(bird)]!) as Group };
  })();
  // A failed download may be retried; a finished one never needs to be.
  pending.catch(() => (pending = null));
  return pending;
}
export const skinOf = (root: Object3D): SkinnedMesh => {
  let found: SkinnedMesh | null = null;
  root.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) found ??= o as SkinnedMesh;
  });
  if (!found) throw new Error('This model has no skeleton');
  return found;
};
