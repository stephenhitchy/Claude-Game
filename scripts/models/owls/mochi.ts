import { abs, atan2, ball, blend, clamp, cos, egg, feather, hypot, limb, mirror, mix, relief, scallop, type Sdf, sin, smooth, speck, tint, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Mochi: a snowball with feelings. Almost no neck, almost no wings, and eyes
 * that take up a third of the face. The silhouette is one soft circle with a
 * whipped curl on top and a ruffled hem.
 */
export function mochi(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.24, 0], 6, 30);
  s.bone('spine', 'hips', [0, 0.42, 0], 5, 25);
  s.bone('head', 'spine', [0, 0.62, 0.02], 4, 35);
  s.bone('jaw', 'head', [0, 0.545, 0.46]);
  s.bone('tuftL', 'head', [0.2, 0.98, 0.02], 0.2, 80);
  s.bone('tuftR', 'head', [-0.2, 0.98, 0.02], 0.2, 80);
  s.bone('crest', 'head', [0, 1.02, 0], 0.2, 80);
  s.bone('wingL', 'spine', [0.5, 0.6, 0], 0.4, 120);
  s.bone('wingR', 'spine', [-0.5, 0.6, 0], 0.4, 120);
  s.bone('legL', 'hips', [0.17, 0.18, 0.04], 0.4, 60);
  s.bone('footL', 'legL', [0.17, 0.07, 0.08], 0.3, 50);
  s.bone('legR', 'hips', [-0.17, 0.18, 0.04], 0.4, 60);
  s.bone('footR', 'legR', [-0.17, 0.07, 0.08], 0.3, 50);
  s.bone('tail', 'hips', [0, 0.3, -0.48], 0.3, 60);

  // A round loaf: wide low belly, cheeks that push forward, no neck at all.
  const hem: Sdf[] = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * Math.PI * 2 + 0.2;
    const r = 0.1 + 0.018 * sin(i * 2.4);
    return egg([sin(a) * 0.415, 0.2 + 0.02 * sin(i * 1.7), cos(a) * 0.4], [r, r * 1.05, r]);
  });
  const loaf = blend(0.16, egg([0, 0.5, 0], [0.56, 0.44, 0.53]), egg([0, 0.72, 0.01], [0.47, 0.37, 0.45]));
  const cheeks = mirror(egg([0.33, 0.55, 0.27], [0.2, 0.17, 0.19]));
  const body = blend(0.07, blend(0.09, loaf, cheeks), ...hem);
  // Feathers read as soft scallops, strongest on the back and gone on the face.
  const face = (x: number, y: number, z: number) => smooth(0.2, 0.5, z) * (1 - smooth(0.36, 0.52, hypot(x * 0.85, y - 0.62)));
  const fluffy = relief(body, (x, y, z) => 0.026 * scallop(x, y + 0.02 * sin(x * 9), z, 0.125, 17) * (1 - face(x, y, z)) * smooth(0.12, 0.3, y));
  const tail = blend(0.05, egg([0, 0.3, -0.5], [0.12, 0.07, 0.1]), egg([0, 0.35, -0.56], [0.07, 0.05, 0.07]));

  s.model(blend(0.06, body, tail));
  s.add(blend(0.06, fluffy, tail), [[-0.68, 0.06, -0.68], [0.68, 1.14, 0.62]], 0.034, {
    paint: (x, y, z, _nx, ny) => {
      const q = feather(x, y + 0.02 * sin(x * 9), z, 0.125, 17);
      const f = face(x, y, z);
      let c = tint('#c3bfe8', '#fffdff', clamp(0.5 + q.h * 0.7 + f));
      // Snowy-owl flecks: one soft chevron on some feathers, never on the face.
      const back = (1 - f) * smooth(0.6, 0.85, y) * (1 - smooth(0.2, 0.4, z));
      const mark = (1 - smooth(0.05, 0.22, Math.abs(q.s - 0.42 + q.u * 0.35))) * (1 - smooth(0.45, 0.8, q.u));
      if (speck(q.id, 3, 7, 0.37) > 0.42) c = tint(c, '#8b82c6', mark * back * 0.85);
      // Cream mask, blushing cheeks.
      c = tint(c, '#fff4ea', f * 0.7);
      const blush = 1 - smooth(0.035, 0.125, hypot(Math.abs(x) - 0.37, (y - 0.5) * 1.25, (z - 0.42) * 0.5));
      c = tint(c, '#ff86a6', blush * 0.85);
      return tint(c, '#a49fd6', clamp(-ny * 0.35));
    },
    surface: [0.88, 0, 0, 0],
  }, (_x, y, z) => {
    const h = smooth(0.42, 0.78, y);
    const t = z < -0.44 && y < 0.44 ? smooth(-0.44, -0.54, z) : 0;
    return [['tail', t], ['hips', (1 - smooth(0.2, 0.44, y)) * (1 - t)], ['spine', (1 - h) * smooth(0.2, 0.44, y) * (1 - t)], ['head', h]];
  }, true);
  // The whipped top: a swirl of soft-serve on its own spring, and two fluffy ears.
  const white = { paint: (_x: number, y: number) => tint('#cdc9ee', '#ffffff', smooth(1.0, 1.14, y)), surface: [0.88, 0, 0, 0] as [number, number, number, number] };
  const swirl = blend(0.035, egg([0, 1.035, -0.02], [0.185, 0.07, 0.175]), egg([0.012, 1.105, -0.015], [0.13, 0.058, 0.122]), vine([[0.012, 1.14, -0.01], [0.03, 1.21, -0.005], [0.085, 1.245, 0.005], [0.125, 1.225, 0.02]], [0.088, 0.06, 0.036, 0.014], 0.03));
  s.add(relief(swirl, (x, y, z) => 0.012 * sin(y * 58 + atan2(x, z) * 1)), [[-0.24, 0.93, -0.24], [0.24, 1.32, 0.2]], 0.021, white, 'crest', true);
  for (const k of [1, -1]) {
    const ear = blend(0.05, egg([0.3, 0.95, 0.0], [0.115, 0.1, 0.1]), limb([0.33, 1.0, 0], [0.395, 1.075, 0.005], 0.07, 0.03));
    s.add((x, y, z) => ear(x * k, y, z), [[k > 0 ? 0.14 : -0.46, 0.8, -0.14], [k > 0 ? 0.46 : -0.14, 1.14, 0.14]], 0.022, white, k > 0 ? 'tuftL' : 'tuftR', true);
  }

  // Wings the size of an apology.
  const wing: Sdf = blend(0.03, egg([0.57, 0.5, 0.02], [0.06, 0.15, 0.115]), limb([0.585, 0.42, 0.08], [0.61, 0.33, 0.1], 0.045, 0.03), limb([0.59, 0.41, 0.01], [0.63, 0.3, 0.01], 0.048, 0.032), limb([0.585, 0.43, -0.06], [0.61, 0.34, -0.08], 0.042, 0.028));
  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    s.add((x, y, z) => wing(x * k, y, z), k > 0 ? [[0.48, 0.24, -0.16], [0.72, 0.7, 0.2]] : [[-0.72, 0.24, -0.16], [-0.48, 0.7, 0.2]], 0.022, {
      paint: (_x, y) => tint('#a9a3dc', '#f4f1ff', smooth(0.28, 0.46, y)), surface: [0.86, 0, 0, 0],
    }, `wing${side}`, true);
    s.eye(side, {
      at: [0.205 * k, 0.665, 0.355], r: 0.158, look: [0.22 * k, 0.02, 1], lid: '#efeaff', glint: 0.27,
      rings: [[34, '#0d0817'], [50, '#2c1737'], [57, '#5a2f63'], [66, '#1b0f28'], [150, '#fbf7ff']],
    });
    s.bone(`brow${side}`, 'head', [0.2 * k, 0.87, 0.4]);
    s.add(limb([0.135 * k, 0.9, 0.42], [0.255 * k, 0.862, 0.4], 0.021, 0.013), [[Math.min(0.1 * k, 0.32 * k), 0.82, 0.34], [Math.max(0.1 * k, 0.32 * k), 0.93, 0.5]], 0.013, { paint: () => '#a79ed2', surface: [0.8, 0, 0, 0] }, `brow${side}`, true);
    const foot = blend(0.03, egg([0.17, 0.055, 0.08], [0.075, 0.05, 0.085]), ...[-0.055, 0, 0.055].map((d) => limb([0.17 + d * 0.5, 0.045, 0.12], [0.17 + d * 1.25, 0.032, 0.215], 0.036, 0.028)));
    const leg = blend(0.03, limb([0.17, 0.2, 0.04], [0.17, 0.07, 0.07], 0.042), foot);
    s.add((x, y, z) => leg(x * k, y, z), [[k > 0 ? 0.04 : -0.31, 0, -0.04], [k > 0 ? 0.31 : -0.04, 0.24, 0.27]], 0.018, {
      paint: (_x, y, z) => tint('#e8692c', '#ffa94a', clamp(y * 8 + z * 1.4)), surface: [0.48, 0, 0, 0],
    }, (_x, y) => [[`leg${side}`, smooth(0.08, 0.14, y)], [`foot${side}`, 1 - smooth(0.08, 0.14, y)]]);
  }
  // A beak you could lose in a biscuit.
  s.add(blend(0.02, egg([0, 0.575, 0.485], [0.052, 0.036, 0.05]), limb([0, 0.57, 0.52], [0, 0.545, 0.55], 0.026, 0.012)), [[-0.08, 0.5, 0.4], [0.08, 0.64, 0.58]], 0.012, {
    paint: (_x, y) => tint('#f07a1f', '#ffb648', smooth(0.545, 0.6, y)), surface: [0.32, 0, 0, 0],
  }, 'head');
  s.add(egg([0, 0.545, 0.478], [0.04, 0.02, 0.045]), [[-0.06, 0.51, 0.41], [0.06, 0.58, 0.54]], 0.012, { paint: () => '#d9601c', surface: [0.36, 0, 0, 0] }, 'jaw', true);

  // The scarf carries the player's colour. Somebody knitted it.
  const wrap: Sdf = (x, y, z) => {
    const a = atan2(x, z);
    const yy = y - 0.372 + 0.03 * cos(a) + 0.01 * sin(a * 3);
    const R = (hypot(x / 0.575, z / 0.555) - 1) * 0.56;
    return (((abs(R) / 0.042) ** 2.6 + (abs(yy) / 0.075) ** 2.6) ** (1 / 2.6) - 1) * 0.034;
  };
  // Stocking stitch: columns of little v shapes.
  const stitch = (x: number, y: number, z: number) => 0.5 + 0.5 * sin(atan2(x, z) * 52 + 2.4 * abs(sin(y * 52)));
  const knit: Sdf = relief(wrap, (x, y, z) => 0.006 * stitch(x, y, z));
  s.bone('scarf', 'spine', [0.24, 0.35, 0.5], 0.4, 90);
  s.add(knit, [[-0.7, 0.24, -0.7], [0.7, 0.5, 0.7]], 0.026, { paint: (x, y, z) => tint('#cfc6de', '#ffffff', stitch(x, y, z)), surface: [0.92, 0, 0, 1] }, 'spine');
  const end = (p: V3, q: V3): Sdf => relief(limb(p, q, 0.052, 0.062), (_x, y) => 0.006 * sin(y * 95));
  s.add(blend(0.02, end([0.24, 0.35, 0.52], [0.3, 0.19, 0.585]), ball([0.24, 0.365, 0.525], 0.062)), [[0.14, 0.1, 0.42], [0.4, 0.45, 0.68]], 0.02, {
    paint: (_x, y) => (y < 0.175 ? '#ffffff' : tint('#d8d2e6', '#ffffff', mix(0.3, 1, 0.5 + 0.5 * sin(y * 95)))), surface: (_x, y) => [0.9, 0, 0, y < 0.175 ? 0.25 : 1],
  }, 'scarf');
  return s.bake(0.75, 0.14);
}
