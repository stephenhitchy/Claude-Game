import { abs, both, blend, clamp, cos, egg, feather, hypot, limb, max, mirror, mix, PI, puff, relief, scallop, shell, sin, slab, smooth, table, tint, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * The bouncer at The Roost. Shaped like the door he is standing in front of,
 * and about as easy to talk round. A dinner jacket somebody had to weld, a
 * very small bow tie, a very small head, and sunglasses, at night.
 */
export function bouncer(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.36, 0], 10, 20);
  s.bone('spine', 'hips', [0, 0.72, -0.03], 8, 20);
  s.bone('chest', 'spine', [0, 1.2, 0], 8, 20);
  s.bone('head', 'chest', [0, 1.74, 0.06], 3, 40);
  s.bone('jaw', 'head', [0, 1.83, 0.3]);
  s.bone('tie', 'chest', [0, 1.62, 0.4], 0.2, 40);
  s.bone('wingL', 'chest', [0.66, 1.46, 0], 2, 120);
  s.bone('wingL2', 'wingL', [0.92, 0.98, 0.08], 1.2, 110);
  s.bone('wingR', 'chest', [-0.66, 1.46, 0], 2, 120);
  s.bone('wingR2', 'wingR', [-0.92, 0.98, 0.08], 1.2, 110);
  s.bone('legL', 'hips', [0.24, 0.28, 0], 1, 50);
  s.bone('footL', 'legL', [0.24, 0.09, 0.02], 0.5, 40);
  s.bone('legR', 'hips', [-0.24, 0.28, 0], 1, 50);
  s.bone('footR', 'legR', [-0.24, 0.09, 0.02], 0.5, 40);
  s.bone('tail', 'hips', [0, 0.5, -0.4], 0.3, 50);

  // An upside-down triangle of a man. Owl.
  const half = table([[0.24, 0.4], [0.5, 0.45], [0.9, 0.54], [1.25, 0.68], [1.5, 0.7], [1.66, 0.52], [1.78, 0.26]]);
  const deep = table([[0.24, 0.32], [0.5, 0.36], [0.9, 0.38], [1.25, 0.42], [1.5, 0.38], [1.66, 0.29], [1.78, 0.2]]);
  const trunk = (x: number, y: number, z: number) => {
    const [a, b] = [half(clamp(y, 0.24, 1.78)), deep(clamp(y, 0.24, 1.78))];
    // Somewhere between round and a refrigerator.
    const k = ((abs(x) / a) ** 2.7 + (abs(z + 0.01) / b) ** 2.7) ** (1 / 2.7);
    const side = (k - 1) * Math.min(a, b) * 0.82;
    const lid = max(0.24 - y, y - 1.78);
    return max(side, lid) + 0.03 * smooth(0.06, 0, abs(lid) + abs(side));
  };
  const bind = (_x: number, y: number): Array<[string, number]> => {
    const up = smooth(0.95, 1.25, y);
    const low = 1 - smooth(0.42, 0.75, y);
    return [['hips', low], ['chest', up], ['spine', max(0, 1 - low - up)]];
  };
  const cloth = '#1b2140';
  // The V of the shirt, and the lapels either side of it.
  const vee = (y: number) => 0.045 + 0.235 * smooth(0.82, 1.66, y);
  s.add(relief(trunk, (x, y, z) => (z > 0.05 ? 0.018 * smooth(0.02, 0, abs(abs(x) - vee(y)) - 0.012) * smooth(0.8, 0.86, y) : 0) - 0.012 * smooth(0.016, 0, abs(x)) * (z > 0 ? 1 - smooth(0.76, 0.84, y) : 0)), [[-0.86, 0.18, -0.52], [0.86, 1.84, 0.52]], 0.043, {
    paint: (x, y, z) => {
      if (z > 0.05 && y > 0.8) {
        const v = vee(y);
        if (abs(x) < v) return tint('#c9cfe8', '#ffffff', smooth(0.85, 1.5, y) * (1 - 0.18 * smooth(0.012, 0, abs(x))));
        // Satin lapels, notched.
        const w = v + 0.15 * smooth(0.8, 1.1, y) * (y > 1.4 && y < 1.47 ? 0.72 : 1);
        if (abs(x) < w) return '#39437c';
      }
      if (z > 0.1 && x > 0.33 && x < 0.52 && abs(y - 1.3 - (x - 0.42) * 0.1) < 0.02) return '#39437c';
      return tint('#131833', cloth, smooth(0.3, 1.2, y));
    },
    surface: (x, y, z) => {
      const satin = z > 0.05 && y > 0.8 && abs(x) > vee(y) && abs(x) < vee(y) + 0.15;
      return [satin ? 0.26 : 0.74, 0, 0, 0];
    },
  }, bind, true);
  s.model(trunk);
  // A pocket square, folded into the shape of a warning.
  s.add(blend(0.01, limb([0.36, 1.31, 0.375], [0.35, 1.4, 0.385], 0.03, 0.006), limb([0.42, 1.315, 0.37], [0.42, 1.42, 0.375], 0.034, 0.006), limb([0.48, 1.32, 0.35], [0.49, 1.39, 0.355], 0.03, 0.006)), [[0.28, 1.25, 0.28], [0.56, 1.46, 0.45]], 0.0145, { paint: () => '#ff5d98', surface: [0.5, 0, 0, 0] }, 'chest', true);
  // One button, doing the work of six.
  s.add(egg([0, 0.8, 0.4], [0.035, 0.035, 0.02]), [[-0.06, 0.74, 0.34], [0.06, 0.86, 0.46]], 0.0125, { paint: () => '#6673b8', surface: [0.2, 0.4, 0, 0] }, 'spine', true);
  const knot = blend(0.012, egg([0, 1.62, 0.35], [0.04, 0.045, 0.045]), mirror((x, y, z) => max(limb([0.03, 1.62, 0.35], [0.15, 1.62, 0.33], 0.03, 0.078)(x, y, z), abs(z - 0.345) - 0.032)));
  s.add(knot, [[-0.25, 1.5, 0.25], [0.25, 1.74, 0.44]], 0.0185, { paint: (x) => tint('#c42f66', '#ff5d98', smooth(0.02, 0.12, abs(x))), surface: [0.32, 0, 0.1, 0] }, 'tie', true);

  // A barn owl's face: a pale heart, on a head that is mostly neck.
  const skull = blend(0.09, egg([0, 1.98, 0.06], [0.31, 0.29, 0.27]), egg([0, 1.74, 0.02], [0.36, 0.2, 0.3]));
  const heart = (x: number, y: number) => hypot(abs(x) - 0.115, (y - 2.0) * (y > 2.0 ? 1.15 : 0.8)) - 0.165 + 0.07 * smooth(1.95, 1.74, y);
  const face = (x: number, y: number, z: number) => smooth(0.12, 0.2, z) * smooth(0.025, -0.02, heart(x, y));
  s.add(relief(skull, (x, y, z) => 0.012 * scallop(x, y, z, 0.085, 16) * (1 - face(x, y, z)) - 0.02 * face(x, y, z)), [[-0.42, 1.52, -0.34], [0.42, 2.31, 0.4]], 0.03, {
    paint: (x, y, z) => {
      const q = feather(x, y, z, 0.085, 16);
      const plume = tint('#8d6a3f', '#dcae6c', clamp(0.35 + q.h * 0.75));
      const rim = smooth(0.05, 0.02, abs(heart(x, y) - 0.02)) * smooth(0.06, 0.16, z);
      return tint(tint(plume, '#5f3f22', rim * 0.9), tint('#e9ddd2', '#fff8ee', smooth(1.8, 2.1, y)), face(x, y, z));
    },
    surface: [0.86, 0, 0, 0],
  }, (_x, y) => [['head', smooth(1.68, 1.82, y)], ['chest', 1 - smooth(1.68, 1.82, y)]], true);
  s.model(skull);
  s.add(blend(0.02, egg([0, 1.92, 0.31], [0.05, 0.05, 0.05]), vine([[0, 1.93, 0.33], [0, 1.87, 0.4], [0, 1.77, 0.385]], [0.044, 0.036, 0.01], 0.02)), [[-0.08, 1.74, 0.24], [0.08, 1.99, 0.46]], 0.015, { paint: (_x, y) => tint('#d8a94e', '#ffe0a0', smooth(1.78, 1.92, y)), surface: [0.3, 0, 0, 0] }, 'head', true);
  s.add(limb([0, 1.82, 0.31], [0, 1.77, 0.36], 0.035, 0.018), [[-0.06, 1.73, 0.26], [0.06, 1.88, 0.4]], 0.013, { paint: () => '#b9853a', surface: [0.4, 0, 0, 0] }, 'jaw', true);
  // The glasses are not coming off.
  s.bone('shades', 'head', [0, 2.03, 0.3]);
  const lens = mirror((x, y, z) => max(slab([0.125, 2.03, 0.33], [0.112, 0.062, 0.03], 0.03)(x, y, z), -0.09 + (y - 2.03) * -0.3 + (x > 0.2 ? (x - 0.2) * 0.8 : 0)));
  s.add(blend(0.008, lens, slab([0, 2.06, 0.335], [0.05, 0.014, 0.016], 0.012), mirror(limb([0.23, 2.06, 0.32], [0.31, 2.05, 0.08], 0.014, 0.012))), [[-0.34, 1.93, 0.02], [0.34, 2.13, 0.4]], 0.0165, { paint: (_x, y) => tint('#05060f', '#2a3170', smooth(2.03, 2.09, y)), surface: [0.06, 0.25, 0, 0] }, 'shades', true);
  // Something in one ear. He has never said who is on the other end.
  s.add(vine([[-0.3, 2.0, 0.06], [-0.345, 1.92, 0.05], [-0.315, 1.84, 0.02], [-0.355, 1.77, 0], [-0.33, 1.7, -0.03]], [0.03, 0.013, 0.013, 0.013, 0.012], 0.006), [[-0.42, 1.64, -0.1], [-0.24, 2.06, 0.13]], 0.0125, { paint: () => '#e8ecff', surface: [0.3, 0, 0.15, 0] }, 'head', true);
  // Two very small tufts, gelled flat.
  for (const k of [1, -1]) s.add((x, y, z) => vine([[0.17, 2.2, 0.04], [0.23, 2.3, -0.03], [0.27, 2.3, -0.12]], [0.055, 0.035, 0.01], 0.02)(x * k, y, z), [[k > 0 ? 0.08 : -0.33, 2.1, -0.18], [k > 0 ? 0.33 : -0.08, 2.37, 0.12]], 0.018, { paint: () => '#76532d', surface: [0.8, 0, 0, 0] }, 'head', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    // Sleeves with shoulders of their own.
    const sleeve = blend(0.06, egg([0.66, 1.46, 0], [0.24, 0.22, 0.25]), limb([0.7, 1.4, 0], [0.9, 1.0, 0.06], 0.19, 0.165), limb([0.9, 1.0, 0.06], [0.97, 0.7, 0.14], 0.165, 0.13));
    s.add((x, y, z) => sleeve(x * k, y, z), bx([0.4, 0.56, -0.3], [1.18, 1.74, 0.34]), 0.039, { paint: (_x, y) => tint('#131833', cloth, smooth(0.6, 1.3, y)), surface: [0.74, 0, 0, 0] }, (_x, y) => [[`wing${side}`, smooth(0.92, 1.08, y)], [`wing${side}2`, 1 - smooth(0.92, 1.08, y)]]);
    const cuff = limb([0.968, 0.7, 0.138], [0.98, 0.635, 0.16], 0.118, 0.112);
    s.add((x, y, z) => cuff(x * k, y, z), bx([0.8, 0.5, 0], [1.12, 0.84, 0.32]), 0.0245, { paint: () => '#ffffff', surface: [0.6, 0, 0, 0] }, `wing${side}2`, true);
    // Wing-tips like a bunch of bananas.
    const fist = blend(0.03, egg([0.985, 0.53, 0.18], [0.1, 0.115, 0.11]), ...[-0.07, 0, 0.07].map((d) => limb([0.985 + d * 0.3, 0.5, 0.2 + d], [0.975 + d * 0.35, 0.37, 0.22 + d], 0.052, 0.036)));
    s.add(relief((x, y, z) => fist(x * k, y, z), (x, y, z) => 0.007 * scallop(x, y, z, 0.07, 10)), bx([0.84, 0.3, 0], [1.14, 0.68, 0.4]), 0.0255, { paint: (_x, y) => tint('#7a5630', '#d3a462', smooth(0.34, 0.6, y)), surface: [0.86, 0, 0, 0] }, `wing${side}2`, true);
    // Trousers with a crease you could cut a cake with, and shoes.
    const leg = limb([0.24, 0.34, 0], [0.245, 0.12, 0.01], 0.17, 0.125);
    s.add((x, y, z) => leg(x * k, y, z), bx([0.05, 0.02, -0.2], [0.46, 0.52, 0.22]), 0.034, { paint: () => '#131833', surface: [0.74, 0, 0, 0] }, `leg${side}`);
    const shoe = blend(0.03, egg([0.25, 0.06, 0.03], [0.12, 0.065, 0.13]), egg([0.255, 0.055, 0.17], [0.105, 0.055, 0.14]));
    s.add((x, y, z) => max(shoe(x * k, y, z), -y), bx([0.1, -0.01, -0.14], [0.41, 0.15, 0.34]), 0.0245, { paint: (_x, y) => (y < 0.022 ? '#3c4166' : '#080a18'), surface: (_x, y) => [y < 0.022 ? 0.7 : 0.07, 0.1, 0, 0] }, `foot${side}`, true);
  }
  // Tails, on a tailcoat, on a tail.
  s.cloth({
    cols: 16, rows: 8, thick: 0.03,
    at: (u, v) => {
      const x = mix(-0.34, 0.34, u);
      const split = 0.05 * smooth(0.6, 0, v) * (x > 0 ? 1 : -1);
      return [x * mix(0.72, 1, v) + split, mix(0.12, 0.6, v), -0.36 - 0.12 * (1 - v) - 0.02 * cos(x * 9)];
    },
    look: { paint: () => '#151a36', surface: [0.72, 0, 0, 0] },
    lining: { paint: () => '#c42f66', surface: [0.4, 0, 0, 0] },
    bind: () => [['tail', 1]],
  }, both(shell(puff(trunk, 0.02), 0.01), (_x, y, z) => max(z + 0.3, y - 0.6)));
  return s.bake(1, 0.18);
}
void PI;
void sin;
