import { abs, blend, egg, hypot, join, limb, max, min, newGeo, type Geo, type Look, type Bind, mesh, type Sdf, sin, slab, type V3 } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Windows 98: an owl from when owls had a hundred and twenty polygons and
 * were grateful. Big flat facets, eight colours, a mouse pointer for a crest
 * and a floppy disk where a rucksack would be. No real logos, icons or error
 * art: everything on it was drawn for this game.
 */
/** Meshed coarsely and lit one triangle at a time, the way it was. */
function facet(s: Sculpture, f: Sdf, box: [V3, V3], cell: number, look: Look, bind: Bind): void {
  const g = newGeo();
  mesh(g, f, box, cell, look, bind);
  const out: Geo = s.geo;
  for (let t = 0; t < g.index.length; t += 3) {
    const ids = [g.index[t]!, g.index[t + 1]!, g.index[t + 2]!];
    const p = ids.map((i) => g.position.slice(i * 3, i * 3 + 3) as V3);
    const [u, v] = [1, 2].map((k) => p[k]!.map((n, a) => n - p[0]![a]!)) as [number[], number[]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const l = hypot(n[0]!, n[1]!, n[2]!) || 1;
    // One colour a face, snapped to a palette nobody would choose today.
    const flat = [0, 1, 2].map((c) => Math.round((ids.reduce((a, i) => a + g.color[i * 3 + c]!, 0) / 3) * 14) / 14);
    const base = out.position.length / 3;
    const joints = g.joints[ids[0]!]!;
    ids.forEach((i, k) => {
      out.position.push(...p[k]!);
      out.normal.push(n[0]! / l, n[1]! / l, n[2]! / l);
      out.color.push(...flat);
      out.surface.push(...g.surface.slice(ids[0]! * 4, ids[0]! * 4 + 4));
      out.joints.push(joints);
      out.index.push(base + k);
        });
  }
}
export function win98(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.36, 0], 5, 35);
  s.bone('spine', 'hips', [0, 0.6, 0], 4, 35);
  s.bone('chest', 'spine', [0, 0.86, 0], 3, 35);
  s.bone('head', 'chest', [0, 1.02, 0.02], 4, 60);
  s.bone('jaw', 'head', [0, 1.13, 0.34]);
  s.bone('tuftL', 'head', [0.31, 1.48, 0], 0.2, 60);
  s.bone('tuftR', 'head', [-0.31, 1.48, 0], 0.2, 60);
  s.bone('crest', 'head', [0, 1.72, 0.02], 0.1, 40);
  s.bone('wingL', 'chest', [0.36, 0.92, 0], 0.8, 120);
  s.bone('wingL2', 'wingL', [0.6, 0.76, 0.03], 0.5, 110);
  s.bone('wingR', 'chest', [-0.36, 0.92, 0], 0.8, 120);
  s.bone('wingR2', 'wingR', [-0.6, 0.76, 0.03], 0.5, 110);
  s.bone('legL', 'hips', [0.16, 0.26, 0], 0.8, 80);
  s.bone('footL', 'legL', [0.16, 0.08, 0.02], 0.4, 50);
  s.bone('legR', 'hips', [-0.16, 0.26, 0], 0.8, 80);
  s.bone('footR', 'legR', [-0.16, 0.08, 0.02], 0.4, 50);
  s.bone('disk', 'chest', [0, 0.84, -0.34], 0.3, 40);
  s.bone('tail', 'hips', [0, 0.4, -0.32], 0.3, 50);

  const body = blend(0.05, egg([0, 0.54, 0], [0.35, 0.34, 0.29]), slab([0, 0.8, 0], [0.28, 0.24, 0.23], 0.08));
  s.model(body);
  facet(s, body, [[-0.62, 0.02, -0.6], [0.62, 1.22, 0.6]], 0.135, {
    paint: (x, y, z) => (z > 0.16 && abs(x) < 0.24 ? '#c3c3cf' : y < 0.45 ? '#0f6f74' : '#1f9ba0'),
    surface: [0.6, 0, 0, 0],
  }, (_x, y) => (y < 0.5 ? [['hips', 1]] : y < 0.76 ? [['spine', 1]] : [['chest', 1]]));
  const head = blend(0.03, slab([0, 1.25, 0], [0.45, 0.27, 0.33], 0.1), egg([0, 1.27, 0.08], [0.4, 0.26, 0.31]));
  s.model(head);
  facet(s, head, [[-0.68, 0.86, -0.56], [0.68, 1.7, 0.62]], 0.14, {
    paint: (x, y, z) => (z > 0.2 && y > 1.06 && y < 1.44 && abs(x) < 0.37 ? '#dcdce6' : y > 1.42 ? '#26b0b2' : '#1f9ba0'),
    surface: [0.6, 0, 0, 0],
  }, 'head');
  for (const k of [1, -1]) {
    const ear: Sdf = (x, y, z) => max((x * k - 0.32) * 0.9 + (y - 1.62) * 0.36 - 0.06, -(x * k - 0.32) * 0.9 + (y - 1.62) * 0.36 - 0.06, abs(z) - 0.075, 1.4 - y);
    facet(s, ear, k > 0 ? [[0.05, 1.3, -0.24], [0.61, 1.96, 0.24]] : [[-0.61, 1.3, -0.24], [-0.05, 1.96, 0.24]], 0.082, { paint: (_x, y) => (y > 1.62 ? '#ffd23f' : '#1f9ba0'), surface: [0.6, 0, 0, 0] }, k > 0 ? 'tuftL' : 'tuftR');
  }
  // The pointer. It hovers. It is waiting for him to do something.
  const pointer: Sdf = (x, y, z) => {
    const [u, v] = [x + 0.08, 2.05 - y];
    const arrow = max(-u, u - v * 0.72, v - 0.3 + u * 0.45);
    const stem = max(abs(u - 0.115 - (v - 0.24) * 0.42) - 0.032, v - 0.4, 0.2 - v);
    return max(min(arrow, stem), abs(z - 0.02) - 0.03);
  };
  s.add(pointer, [[-0.16, 1.6, -0.06], [0.26, 2.1, 0.1]], 0.017, { paint: (x, y, z) => (pointer(x * 1.0, y, 0.02) > -0.016 && abs(z - 0.02) > 0.02 ? '#14142a' : '#ffffff'), surface: [0.5, 0, 0.3, 0] }, 'crest', true);
  // Floppy disk, in the player's colour, holding everything he has ever loved. 1.4 MB.
  facet(s, slab([0, 0.86, -0.43], [0.32, 0.32, 0.075], 0.0), [[-0.5, 0.36, -0.68], [0.5, 1.36, -0.18]], 0.095, { paint: () => '#ffffff', surface: [0.42, 0, 0, 1] }, 'disk');
  s.add(slab([0, 1.04, -0.508], [0.15, 0.1, 0.01], 0.002), [[-0.18, 0.91, -0.54], [0.18, 1.17, -0.48]], 0.02, { paint: (x) => (x > 0.04 && x < 0.1 ? '#2b2b3d' : '#c9ccd8'), surface: [0.25, 0.8, 0, 0] }, 'disk', true);
  s.add(slab([0, 0.72, -0.508], [0.21, 0.12, 0.01], 0.002), [[-0.24, 0.57, -0.54], [0.24, 0.87, -0.48]], 0.021, { paint: (_x, y) => (sin(y * 160) > 0.5 ? '#8f96b0' : '#f4f4fa'), surface: [0.8, 0, 0, 0] }, 'disk', true);

  // A little window on the chest, with a title bar in the player's colour. It has never been closed.
  s.add(slab([0, 0.76, 0.315], [0.17, 0.13, 0.02], 0.002), [[-0.2, 0.6, 0.265], [0.2, 0.92, 0.365]], 0.02, { paint: (x, y) => (abs(x) > 0.15 || y < 0.65 ? '#8b8b9c' : abs(y - 0.72) < 0.012 && abs(x) < 0.1 ? '#5b5b70' : abs(y - 0.68) < 0.01 && x < 0.04 && x > -0.1 ? '#5b5b70' : '#dcdce6'), surface: [0.6, 0, 0, 0] }, 'spine', true);
  s.add(slab([0, 0.85, 0.331], [0.17, 0.043, 0.018], 0.002), [[-0.2, 0.78, 0.285], [0.2, 0.92, 0.375]], 0.0155, { paint: () => '#ffffff', surface: [0.35, 0, 0.15, 1] }, 'spine', true);
  for (const x of [0.13, 0.075]) s.add(slab([x, 0.85, 0.35], [0.02, 0.02, 0.012], 0.002), [[x - 0.035, 0.815, 0.325], [x + 0.035, 0.885, 0.375]], 0.0085, { paint: () => (x > 0.1 ? '#ff5b5b' : '#f4f4fa'), surface: [0.4, 0, 0, 0] }, 'spine', true);
  facet(s, blend(0.01, limb([0, 1.18, 0.32], [0, 1.1, 0.5], 0.1, 0.02)), [[-0.24, 0.96, 0.18], [0.24, 1.36, 0.62]], 0.07, { paint: () => '#ffb01f', surface: [0.5, 0, 0, 0] }, 'head');
  s.add(slab([0, 1.085, 0.36], [0.05, 0.016, 0.07], 0.004), [[-0.07, 1.05, 0.27], [0.07, 1.12, 0.45]], 0.0155, { paint: () => '#c77a10', surface: [0.5, 0, 0, 0] }, 'jaw', true);
  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    s.eye(side, { at: [0.18 * k, 1.3, 0.3], r: 0.128, look: [0.1 * k, 0, 1], lid: '#0f6f74', glint: 0.2, rings: [[24, '#101020'], [27, '#101020'], [150, '#ffffff']] });
    s.bone(`brow${side}`, 'head', [0.165 * k, 1.46, 0.36]);
    s.add((x, y, z) => slab([0.165, 1.47, 0.37], [0.1, 0.026, 0.026], 0.002)(x * k, y, z), bx([0.04, 1.42, 0.32], [0.29, 1.52, 0.42]), 0.019, { paint: () => '#101020', surface: [0.6, 0, 0, 0] }, `brow${side}`, true);
    facet(s, (x, y, z) => blend(0.02, limb([0.3, 0.94, 0], [0.6, 0.76, 0.03], 0.1, 0.105), slab([0.68, 0.66, 0.03], [0.06, 0.1, 0.12], 0.02))(x * k, y, z), bx([0.08, 0.4, -0.26], [0.92, 1.2, 0.32]), 0.1, { paint: (x) => (abs(x) > 0.64 ? '#ffd23f' : '#17848a'), surface: [0.6, 0, 0, 0] }, (x) => (abs(x) < 0.58 ? [[`wing${side}`, 1]] : [[`wing${side}2`, 1]]));
    facet(s, (x, y, z) => join(slab([0.16, 0.2, 0], [0.055, 0.12, 0.055], 0.0), slab([0.17, 0.05, 0.1], [0.12, 0.05, 0.2], 0.0))(x * k, y, z), bx([-0.03, -0.08, -0.24], [0.38, 0.42, 0.42]), 0.082, { paint: () => '#ff9a1f', surface: [0.6, 0, 0, 0] }, (_x, y) => (y > 0.1 ? [[`leg${side}`, 1]] : [[`foot${side}`, 1]]));
  }
  facet(s, slab([0, 0.38, -0.44], [0.13, 0.05, 0.14], 0.01), [[-0.3, 0.2, -0.7], [0.3, 0.56, -0.2]], 0.1, { paint: () => '#0f6f74', surface: [0.6, 0, 0, 0] }, 'tail');
  return s.bake(0.7, 0.16);
}
