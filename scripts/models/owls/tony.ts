import { abs, atan2, blend, both, carve, clamp, cos, egg, feather, hypot, limb, max, min, mirror, mix, PI, puff, relief, scallop, type Sdf, shell, sin, slab, smooth, speck, table, tint, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Big Tony: a prize marrow that has done well for itself. All belly, held up
 * by two feet that were never consulted. Small head, big brows, slicked-back
 * tufts, a bowling shirt that gave up on its buttons, and a great deal of gold.
 */
export function tony(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.3, 0], 8, 25);
  s.bone('spine', 'hips', [0, 0.62, -0.05], 6, 25);
  s.bone('belly', 'spine', [0, 0.66, 0.12], 5, 40);
  s.bone('chest', 'spine', [0, 1.02, -0.02], 5, 25);
  s.bone('head', 'chest', [0, 1.24, 0.03], 3, 50);
  s.bone('jaw', 'head', [0, 1.33, 0.27]);
  s.bone('tuftL', 'head', [0.15, 1.56, -0.02], 0.2, 80);
  s.bone('tuftR', 'head', [-0.15, 1.56, -0.02], 0.2, 80);
  s.bone('crest', 'head', [0, 1.6, 0.04], 0.2, 60);
  s.bone('wingL', 'chest', [0.42, 1.08, 0], 1, 130);
  s.bone('wingL2', 'wingL', [0.66, 0.86, 0.06], 0.6, 110);
  s.bone('wingR', 'chest', [-0.42, 1.08, 0], 1, 130);
  s.bone('wingR2', 'wingR', [-0.66, 0.86, 0.06], 0.6, 110);
  s.bone('legL', 'hips', [0.2, 0.2, 0], 0.6, 60);
  s.bone('footL', 'legL', [0.2, 0.08, 0.02], 0.4, 50);
  s.bone('legR', 'hips', [-0.2, 0.2, 0], 0.6, 60);
  s.bone('footR', 'legR', [-0.2, 0.08, 0.02], 0.4, 50);
  s.bone('chain', 'chest', [0, 1.14, 0.2], 0.4, 70);
  s.bone('medal', 'chain', [0, 0.92, 0.52], 0.3, 90);
  s.bone('coatL', 'hips', [0.4, 0.6, 0.1], 0.3, 60);
  s.bone('coatR', 'hips', [-0.4, 0.6, 0.1], 0.3, 60);
  s.bone('tail', 'hips', [0, 0.42, -0.5], 0.3, 60);

  const gut = blend(0.14, egg([0, 0.6, 0.07], [0.62, 0.46, 0.6]), egg([0, 0.92, -0.01], [0.46, 0.32, 0.4]), egg([0, 1.12, 0], [0.3, 0.2, 0.27]));
  const bind = (x: number, y: number, z: number): Array<[string, number]> => {
    const up = smooth(0.86, 1.08, y);
    const low = 1 - smooth(0.22, 0.42, y);
    const front = smooth(0.02, 0.3, z) * (1 - up) * (1 - low * 0.5) * (1 - smooth(0.36, 0.56, abs(x)) * 0.5);
    const rest = 1 - front;
    return [['belly', front], ['hips', low * rest], ['spine', (1 - low) * (1 - up) * rest], ['chest', up * rest]];
  };
  s.model(gut);
  s.add(relief(gut, (x, y, z) => 0.018 * scallop(x, y, z, 0.12, 18) * (1 - smooth(0.1, 0.34, z) * (1 - smooth(0.3, 0.46, abs(x)))) - 0.045 * (1 - smooth(0.0, 0.045, hypot(x, y - 0.52))) * smooth(0.4, 0.6, z)), [[-0.68, 0.1, -0.6], [0.68, 1.36, 0.72]], 0.047, {
    paint: (x, y, z) => {
      const bib = smooth(0.12, 0.36, z) * (1 - smooth(0.36, 0.5, abs(x) - 0.06 * sin(y * 30)));
      const q = feather(x, y, z, 0.12, 18);
      let c = tint('#5b3a26', '#9a6a41', clamp(0.45 + q.h * 0.6));
      // Cream belly, speckled like a good ham.
      const spots = (1 - smooth(0.1, 0.3, abs(q.s - 0.4 + q.u * 0.3))) * (speck(q.id, 1, 5, 0.4) > 0.45 ? 1 : 0);
      c = tint(c, tint('#f3dcae', '#b98a52', spots * 0.55), bib);
      return c;
    },
    surface: [0.84, 0, 0, 0],
  }, bind, true);

  // The shirt. The player's colour, with bands, for the slimming effect.
  const rx = table([[0.3, 0.62], [0.55, 0.7], [0.8, 0.65], [1.0, 0.52], [1.16, 0.37], [1.24, 0.27]]);
  const rz = table([[0.3, 0.56], [0.55, 0.61], [0.8, 0.54], [1.0, 0.44], [1.16, 0.33], [1.24, 0.24]]);
  const gap = table([[0.3, 1.12], [0.55, 0.98], [0.8, 0.78], [1.0, 0.56], [1.16, 0.5], [1.24, 0.6]]);
  // Two bands down the front and a yoke. A classic. He owns nine.
  const band = (x: number, z: number) => {
    const a = abs(atan2(x, z));
    return smooth(1.22, 1.27, a) * (1 - smooth(1.62, 1.67, a)) + smooth(2.86, 2.9, a);
  };
  s.cloth({
    cols: 54, rows: 18, thick: 0.034,
    at: (u, v) => {
      const y = mix(0.34, 1.24, v);
      const g = gap(y);
      const a = g + u * (2 * PI - g * 2);
      const fold = 0.014 * smooth(0.7, 0.34, y) * sin(a * 9);
      return [sin(a) * (rx(y) + fold), y + 0.02 * sin(a * 2) * (1 - v), 0.03 * (1 - v) + cos(a) * (rz(y) + fold)];
    },
    look: { paint: (x, _y, z) => tint('#e6e2f0', '#fff6e2', band(x, z)), surface: (x, _y, z) => [0.6, 0, 0, 1 - band(x, z)] },
    lining: { paint: () => '#8d86a8', surface: [0.8, 0, 0, 1] },
    bind: (x, y, z) => {
      const low = (1 - smooth(0.42, 0.72, y)) * smooth(0.1, 0.4, z);
      return [[x > 0 ? 'coatL' : 'coatR', low], ...bind(x, y, z).map(([b, w]) => [b === 'belly' ? 'spine' : b, w * (1 - low)] as [string, number])];
    },
  }, both(shell(puff(gut, 0.05), 0.02), (_x, y, z) => max(0.34 - y, z - 0.3)));
  const collar = mirror(vine([[0.2, 1.24, 0.2], [0.3, 1.16, 0.3], [0.36, 1.04, 0.38]], [0.05, 0.06, 0.02], 0.02));
  s.add((x, y, z) => max(collar(x, y, z), abs(z - 0.24 - (1.2 - y) * 0.9) - 0.05), [[-0.44, 0.98, 0.08], [0.44, 1.33, 0.48]], 0.022, { paint: () => '#f1eef8', surface: [0.72, 0, 0, 1] }, 'chest');

  // Gold. Real, probably.
  const link = (i: number, n: number): V3 => {
    const t = i / (n - 1);
    const a = (t - 0.5) * 2;
    return [a * 0.29 * (1 - 0.1 * a * a), 1.2 - 0.27 * (1 - a * a) ** 0.8, 0.18 + 0.33 * (1 - a * a) ** 0.6];
  };
  const links = Array.from({ length: 17 }, (_, i) => egg(link(i, 17), i % 2 ? [0.036, 0.024, 0.03] : [0.026, 0.036, 0.03]));
  s.add(blend(0.006, ...links), [[-0.35, 0.86, 0.1], [0.35, 1.26, 0.6]], 0.0165, { paint: (_x, y) => tint('#c98a1c', '#ffdf70', smooth(0.9, 1.2, y)), surface: [0.16, 0.95, 0, 0] }, 'chain', true);
  const coin = (x: number, y: number, z: number) => {
    const [px, py, pz] = [x, y - 0.8, z - 0.63 - (0.8 - y) * 0.12];
    const r = hypot(px, py);
    const plate = max(r - 0.125, abs(pz) - 0.022);
    const t = min(max(abs(px) - 0.062, abs(py - 0.045) - 0.019), max(abs(px) - 0.02, abs(py + 0.008) - 0.066));
    return min(plate, max(t, abs(pz) - 0.036), max(abs(r - 0.118) - 0.014, abs(pz) - 0.032));
  };
  s.add(coin, [[-0.15, 0.65, 0.55], [0.15, 0.95, 0.72]], 0.0115, { paint: () => '#ffcf4a', surface: [0.14, 1, 0, 0] }, 'medal', true);

  // Head: small, round and completely at ease.
  const skull = blend(0.08, egg([0, 1.42, 0.04], [0.29, 0.26, 0.26]), mirror(egg([0.15, 1.33, 0.13], [0.16, 0.13, 0.15])), egg([0, 1.24, 0.06], [0.24, 0.12, 0.2]));
  const mask = (x: number, y: number, z: number) => smooth(0.12, 0.24, z) * (1 - smooth(0.1, 0.2, hypot(abs(x) - 0.1, (y - 1.4) * 0.9)));
  s.add(relief(skull, (x, y, z) => 0.01 * scallop(x, y, z, 0.085, 15) * (1 - mask(x, y, z))), [[-0.34, 1.1, -0.26], [0.34, 1.72, 0.34]], 0.028, {
    paint: (x, y, z) => {
      const c = tint('#53341f', '#a06f42', clamp(0.4 + scallop(x, y, z, 0.085, 15) * 0.7));
      return tint(c, '#f5dfb4', mask(x, y, z));
    },
    surface: [0.84, 0, 0, 0],
  }, (_x, y) => [['head', smooth(1.16, 1.28, y)], ['chest', 1 - smooth(1.16, 1.28, y)]], true);
  // Slicked back. You could land a plane on it.
  const hair = blend(0.03, ...[-0.12, -0.06, 0, 0.06, 0.12].map((x, i) => vine([[x, 1.62 - abs(x) * 0.5, 0.17], [x * 1.12, 1.72 - abs(x) * 0.6, 0.03], [x * 1.2, 1.64 - abs(x) * 0.5, -0.17], [x * 1.3, 1.54, -0.29 - 0.02 * (i % 2)]], [0.035, 0.055, 0.05, 0.016], 0.02)));
  s.add(hair, [[-0.24, 1.46, -0.36], [0.24, 1.82, 0.24]], 0.023, { paint: (x) => tint('#171018', '#3a2733', smooth(0.4, 0.9, 0.5 + 0.5 * sin(x * 105))), surface: [0.16, 0.1, 0, 0] }, 'crest', true);
  for (const k of [1, -1]) {
    const ear = vine([[0.2, 1.56, 0.0], [0.3, 1.63, -0.07], [0.39, 1.64, -0.18]], [0.06, 0.04, 0.012], 0.02);
    s.add((x, y, z) => ear(x * k, y, z), [[k > 0 ? 0.1 : -0.44, 1.46, -0.24], [k > 0 ? 0.44 : -0.1, 1.72, 0.1]], 0.018, { paint: () => '#4a2d1c', surface: [0.8, 0, 0, 0] }, k > 0 ? 'tuftL' : 'tuftR', true);
  }
  s.add(blend(0.025, egg([0, 1.37, 0.3], [0.07, 0.048, 0.06]), vine([[0, 1.375, 0.33], [0, 1.345, 0.405], [0, 1.27, 0.405]], [0.055, 0.044, 0.014], 0.02)), [[-0.1, 1.23, 0.22], [0.1, 1.45, 0.47]], 0.015, { paint: (_x, y) => tint('#c9811f', '#ffc04a', smooth(1.28, 1.42, y)), surface: [0.28, 0, 0, 0] }, 'head', true);
  s.add(limb([0, 1.315, 0.29], [0, 1.275, 0.37], 0.04, 0.02), [[-0.07, 1.22, 0.23], [0.07, 1.37, 0.41]], 0.013, { paint: () => '#a5671c', surface: [0.4, 0, 0, 0] }, 'jaw', true);
  // The toothpick has never been explained.
  s.add(limb([0.03, 1.31, 0.35], [0.16, 1.25, 0.46], 0.008), [[0.0, 1.22, 0.32], [0.19, 1.34, 0.49]], 0.0075, { paint: () => '#e9c98d', surface: [0.6, 0, 0, 0] }, 'jaw', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    s.eye(side, { at: [0.105 * k, 1.455, 0.235], r: 0.077, look: [0.16 * k, 0.02, 1], lid: '#8d5f3a', glint: 0.24, rings: [[19, '#140d0b'], [38, '#a8641e'], [43, '#5a3210'], [150, '#fff6df']] });
    s.bone(`brow${side}`, 'head', [0.105 * k, 1.565, 0.27]);
    const brow = blend(0.02, vine([[0.03, 1.555, 0.3], [0.11, 1.59, 0.29], [0.2, 1.555, 0.22]], [0.032, 0.036, 0.018], 0.02), limb([0.07, 1.58, 0.3], [0.09, 1.62, 0.3], 0.016, 0.006), limb([0.13, 1.585, 0.28], [0.16, 1.62, 0.27], 0.014, 0.005));
    s.add((x, y, z) => brow(x * k, y, z), bx([-0.02, 1.5, 0.16], [0.26, 1.66, 0.36]), 0.0135, { paint: () => '#1d1219', surface: [0.7, 0, 0, 0] }, `brow${side}`, true);

    // Sleeves like bells, forearms like hams.
    const sleeve = blend(0.03, limb([0.38, 1.1, 0], [0.62, 0.92, 0.03], 0.15, 0.175));
    s.add(carve((x, y, z) => sleeve(x * k, y, z), (x, y, z) => limb([0.66, 0.885, 0.035], [0.8, 0.78, 0.06], 0.15)(x * k, y, z), 0.01), bx([0.2, 0.7, -0.2], [0.84, 1.28, 0.24]), 0.032, {
      paint: () => '#e6e2f0', surface: [0.6, 0, 0, 1],
    }, (x) => [[`wing${side}`, smooth(0.3, 0.46, abs(x))], ['chest', 1 - smooth(0.3, 0.46, abs(x))]]);
    const arm = blend(0.03, limb([0.6, 0.92, 0.03], [0.76, 0.66, 0.1], 0.1, 0.095), limb([0.76, 0.66, 0.12], [0.77, 0.52, 0.17], 0.052, 0.034), limb([0.78, 0.66, 0.08], [0.84, 0.53, 0.1], 0.052, 0.034), limb([0.76, 0.67, 0.04], [0.82, 0.56, 0.02], 0.045, 0.03));
    s.add(relief((x, y, z) => arm(x * k, y, z), (x, y, z) => 0.008 * scallop(x, y, z, 0.08, 12)), bx([0.46, 0.44, -0.12], [0.94, 1.06, 0.27]), 0.027, { paint: (_x, y) => tint('#6b4429', '#a87546', smooth(0.5, 0.9, y)), surface: [0.84, 0, 0, 0] }, (_x, y) => [[`wing${side}`, smooth(0.8, 0.92, y)], [`wing${side}2`, 1 - smooth(0.8, 0.92, y)]], true);
    // Rings on what would be fingers.
    s.add((x, y, z) => egg([0.77, 0.585, 0.16], [0.05, 0.024, 0.05])(x * k, y, z), bx([0.7, 0.54, 0.09], [0.84, 0.63, 0.23]), 0.013, { paint: () => '#ffd057', surface: [0.16, 0.95, 0, 0] }, `wing${side}2`, true);

    const foot = blend(0.03, egg([0.21, 0.05, 0.05], [0.085, 0.05, 0.09]), ...[-0.06, 0, 0.06].map((d) => limb([0.21 + d * 0.5, 0.045, 0.1], [0.21 + d * 1.25, 0.034, 0.21], 0.038, 0.028)));
    const leg = blend(0.03, limb([0.2, 0.26, 0], [0.205, 0.08, 0.02], 0.07, 0.052), foot);
    s.add((x, y, z) => leg(x * k, y, z), bx([0.06, 0, -0.1], [0.36, 0.34, 0.27]), 0.021, { paint: (_x, y) => (y > 0.17 ? '#6b4429' : tint('#d9851f', '#ffb347', smooth(0, 0.14, y))), surface: [0.5, 0, 0, 0] }, (_x, y) => [[`leg${side}`, smooth(0.08, 0.14, y)], [`foot${side}`, 1 - smooth(0.08, 0.14, y)]]);
  }
  s.add(blend(0.03, ...[-1, 0, 1].map((i) => limb([i * 0.07, 0.44, -0.46], [i * 0.13, 0.32, -0.66], 0.07, 0.04))), [[-0.28, 0.24, -0.76], [0.28, 0.56, -0.36]], 0.03, { paint: (_x, _y, z) => tint('#8a5c38', '#4a2d1c', smooth(-0.45, -0.7, z)), surface: [0.84, 0, 0, 0] }, 'tail', true);
  return s.bake(1, 0.16);
}
