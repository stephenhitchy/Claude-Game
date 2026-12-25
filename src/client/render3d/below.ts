import { CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, type Scene, SRGBColorSpace } from 'three';
import { makeRng } from '../../shared/sim/rng.ts';

/**
 * The rest of the city, a long way down. The street is a slab with an edge,
 * and past the near kerb there used to be nothing at all. One soft painted
 * sheet: roofs, avenues and lit windows, dim enough never to be looked at.
 */
const SIZE = 1024;
const TILES = 74;
const DEPTH = 13;

export function cityBelow(scene: Scene): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const g = new PlaneGeometry(TILES, TILES, 24, 24).rotateX(-Math.PI / 2);
  const p = g.attributes.position!;
  // It only shows past the near edges. Behind the shops there is already a skyline.
  g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => {
    const [x, z] = [p.getX(i) / TILES, p.getZ(i) / TILES];
    const near = Math.max(0, Math.min(1, (x + z + 0.42) * 3.2));
    const rim = Math.max(0, Math.min(1, (0.5 - Math.max(Math.abs(x), Math.abs(z))) * 5));
    return [1, 1, 1, near * rim];
  }).flat(), 4));
  // Brighter than it is painted, since most of it is roof.
  const m = new Mesh(g, new MeshBasicMaterial({ color: '#d8d0ff', map: paint(), vertexColors: true, transparent: true, depthWrite: false }));
  m.material.color.multiplyScalar(2.1);
  m.position.set(15, -DEPTH, 13);
  m.renderOrder = -5;
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  scene.add(m);
  return m;
}

function paint(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d')!;
  const rng = makeRng(1995);
  const r = (a: number, b: number) => a + rng() * (b - a);
  const one = <T>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]!;
  g.fillStyle = '#10113a';
  g.fillRect(0, 0, SIZE, SIZE);
  const block = 128;
  for (let x = 0; x < SIZE; x += block) for (let y = 0; y < SIZE; y += block) {
    // A few roofs to a block, no two the same height or the same blue.
    for (let i = 0; i < 4; i++) {
      const [w, h] = [r(38, 51), r(38, 51)];
      const [bx, by] = [x + 12 + (i % 2) * 54 + r(-2, 2), y + 12 + (i > 1 ? 54 : 0) + r(-2, 2)];
      g.fillStyle = '#090a28';
      g.fillRect(bx + 5, by + 5, w, h);
      g.fillStyle = one(['#1b1c52', '#221d56', '#17214f', '#261b4e', '#1a1a48']);
      g.fillRect(bx, by, w, h);
      g.fillStyle = 'rgba(120, 130, 220, .1)';
      g.fillRect(bx, by, w, 2);
      g.fillRect(bx, by, 2, h);
      // Whoever is still up.
      for (let n = 0; n < 5; n++) if (rng() < 0.55) {
        g.fillStyle = one(['#ffc46b', '#ffc46b', '#ffe3a6', '#7fd8ff', '#ff7fb0']);
        g.globalAlpha = r(0.25, 0.8);
        g.fillRect(bx + r(3, w - 5), by + r(3, h - 5), 2.4, 2.4);
        g.globalAlpha = 1;
      }
    }
  }
  const glow = (x: number, y: number, size: number, color: string, a: number) => {
    const s = g.createRadialGradient(x, y, 0, x, y, size);
    s.addColorStop(0, color);
    s.addColorStop(1, 'transparent');
    g.globalAlpha = a;
    g.fillStyle = s;
    g.fillRect(x - size, y - size, size * 2, size * 2);
    g.globalAlpha = 1;
  };
  g.globalCompositeOperation = 'lighter';
  for (let x = 0; x <= SIZE; x += block) for (let t = 0; t < SIZE; t += 26) {
    glow(x, t + r(-3, 3), 15, '#ff9a3c', 0.2);
    if (rng() < 0.5) glow(x + one([-3, 3]), t + r(0, 20), 4, one(['#fff0c8', '#ff4a4a']), 0.75);
  }
  for (let y = 0; y <= SIZE; y += block) for (let t = 0; t < SIZE; t += 26) {
    glow(t + r(-3, 3), y, 15, '#ff9a3c', 0.16);
    if (rng() < 0.4) glow(t + r(0, 20), y + one([-3, 3]), 4, one(['#fff0c8', '#ff4a4a']), 0.7);
  }
  for (let i = 0; i < 16; i++) glow(r(0, SIZE), r(0, SIZE), r(30, 60), one(['#ff3f8e', '#28c8ff', '#7a4dff']), 0.22);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  // Small, because it is far away. An orthographic camera will not do that for you.
  t.repeat.set(2.6, 2.6);
  t.anisotropy = 4;
  return t;
}
