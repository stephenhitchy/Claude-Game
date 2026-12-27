import { readFileSync } from 'node:fs';
import { Mesh, type BufferGeometry } from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { BIRD_IDS, type BirdId } from '../../src/shared/looks.ts';
import { again, type Library } from '../../src/client/render3d/library.ts';

/** The shipped files, read by the same loader the game uses, with no browser. */
export async function model(name: string): Promise<GLTF['scene']> {
  const b = readFileSync(new URL(`../../public/models/${name}.glb`, import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
  gltf.scene.animations = gltf.animations;
  return gltf.scene;
}
export async function library(): Promise<Library> {
  const [city, props, bouncer, ...owls] = await Promise.all(['city', 'props', 'bouncer', ...BIRD_IDS].map(model));
  const shelf = new Map<string, BufferGeometry>();
  props!.traverse((o) => {
    if (o instanceof Mesh) shelf.set(o.name, o.geometry as BufferGeometry);
  });
  again(shelf);
  return { strip: () => model('strip'), place: (id) => model(id), city: city!, props: shelf, bouncer: bouncer!, owl: (bird: BirdId) => clone(owls[BIRD_IDS.indexOf(bird)]!) as GLTF['scene'] };
}

/** What a bird looks like cut out of black paper, seen from the game's own camera. */
export function silhouette(g: BufferGeometry, yaw: number, elevation: number, size = 72, reach = 2.2): Uint8Array {
  const out = new Uint8Array(size * size);
  const p = g.attributes.position!;
  const px = new Float64Array(p.count);
  const py = new Float64Array(p.count);
  const [c, s, ce, se] = [Math.cos(yaw), Math.sin(yaw), Math.cos(elevation), Math.sin(elevation)];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [rx, rz] = [x * c + z * s, -x * s + z * c];
    px[i] = ((rx + reach / 2) / reach) * size;
    py[i] = size - ((y * ce - rz * se + 0.35) / reach) * size;
  }
  const ix = g.index!;
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, d] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
    const [x0, y0, x1, y1, x2, y2] = [px[a]!, py[a]!, px[b]!, py[b]!, px[d]!, py[d]!];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (!area) continue;
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Math.min(size - 1, Math.ceil(Math.max(y0, y1, y2))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2))); x <= Math.min(size - 1, Math.ceil(Math.max(x0, x1, x2))); x++) {
        const [qx, qy] = [x + 0.5, y + 0.5];
        const u = ((x1 - qx) * (y2 - qy) - (x2 - qx) * (y1 - qy)) / area;
        const v = ((x2 - qx) * (y0 - qy) - (x0 - qx) * (y2 - qy)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) out[y * size + x] = 1;
      }
    }
  }
  return out;
}
/** 1 means identical shapes, 0 means no overlap. */
export function overlap(a: Uint8Array, b: Uint8Array): number {
  let [both, either] = [0, 0];
  for (let i = 0; i < a.length; i++) {
    both += a[i]! & b[i]!;
    either += a[i]! | b[i]!;
  }
  return both / either;
}
