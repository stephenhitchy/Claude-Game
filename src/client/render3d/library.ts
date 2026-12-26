import { type BufferGeometry, Float32BufferAttribute, type Group, Mesh, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
