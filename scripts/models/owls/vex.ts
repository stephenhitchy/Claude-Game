import { abs, blend, clamp, egg, hypot, limb, max, min, mirror, mix, PI, relief, scallop, type Sdf, sin, smooth, speck, table, tint, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Vex: a knife that learned to stand. Every other bird is made of circles;
 * this one is made of points. Broad shoulders, no waist to speak of, horns
 * instead of tufts, and a ribbon in the player's colour that is always
 * moving slightly, even indoors.
 */
/** A long blade of feather: round at the root, a point at the tip, flat across. */
const blade = (a: V3, b: V3, w: number, flat: number, axis: 0 | 2 = 2): Sdf => {
  const spine = limb(a, b, w, 0.004);
  return (x, y, z) => {
    const p = [x, y, z] as const;
    const t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2));
    return max(spine(x, y, z), abs(p[axis] - (a[axis] + (b[axis] - a[axis]) * t)) - flat * (1 - t * 0.7));
  };
};
export function vex(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.6, 0], 4, 40);
  s.bone('spine', 'hips', [0, 0.78, 0], 3, 40);
  s.bone('chest', 'spine', [0, 1.02, 0], 4, 35);
  s.bone('neck', 'chest', [0, 1.28, 0], 1, 40);
  s.bone('head', 'neck', [0, 1.38, 0.02], 3, 55);
  s.bone('jaw', 'head', [0, 1.43, 0.2]);
  s.bone('tuftL', 'head', [0.13, 1.64, -0.02], 0.2, 50);
  s.bone('tuftR', 'head', [-0.13, 1.64, -0.02], 0.2, 50);
  s.bone('crest', 'head', [0, 1.62, -0.12], 0.2, 60);
  s.bone('wingL', 'chest', [0.27, 1.2, -0.01], 0.9, 140);
  s.bone('wingL2', 'wingL', [0.4, 0.93, -0.01], 0.6, 120);
  s.bone('wingR', 'chest', [-0.27, 1.2, -0.01], 0.9, 140);
  s.bone('wingR2', 'wingR', [-0.4, 0.93, -0.01], 0.6, 120);
  s.bone('legL', 'hips', [0.095, 0.55, 0], 1, 90);
  s.bone('shinL', 'legL', [0.115, 0.32, 0.035], 0.7, 90);
  s.bone('footL', 'shinL', [0.12, 0.08, -0.01], 0.4, 50);
  s.bone('legR', 'hips', [-0.095, 0.55, 0], 1, 90);
  s.bone('shinR', 'legR', [-0.115, 0.32, 0.035], 0.7, 90);
  s.bone('footR', 'shinR', [-0.12, 0.08, -0.01], 0.4, 50);
  s.bone('tail', 'hips', [0, 0.62, -0.13], 0.5, 60);
  s.bone('tail2', 'tail', [0, 0.36, -0.34], 0.3, 70);
  s.bone('ribbonL', 'chest', [0.06, 1.25, -0.17], 0.1, 120);
  s.bone('ribbonL2', 'ribbonL', [0.12, 1.02, -0.38], 0.1, 120);
  s.bone('ribbonR', 'chest', [-0.06, 1.25, -0.17], 0.1, 120);
  s.bone('ribbonR2', 'ribbonR', [-0.14, 0.95, -0.36], 0.1, 120);

  const night = (h: number) => tint('#221d4a', '#6a5fc0', clamp(h));
  const w = table([[0.48, 0.12], [0.6, 0.15], [0.78, 0.13], [0.95, 0.19], [1.12, 0.285], [1.24, 0.25], [1.34, 0.1]]);
  const d = table([[0.48, 0.11], [0.6, 0.145], [0.78, 0.125], [0.95, 0.165], [1.12, 0.2], [1.24, 0.17], [1.34, 0.09]]);
  // Cut, not rounded: the cross-section is most of the way to a diamond.
  const torso: Sdf = (x, y, z) => {
    const [px, pz] = [abs(x) / w(y), abs(z - 0.02) / d(y)];
    const r = (px ** 1.35 + pz ** 1.35) ** (1 / 1.35);
    return max((r - 1) * min(w(y), d(y)) * 0.75, 0.46 - y, y - 1.34);
  };
  const bind = (_x: number, y: number): Array<[string, number]> => {
    const a = smooth(0.62, 0.8, y), b = smooth(0.86, 1.04, y), c = smooth(1.24, 1.34, y);
    return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', b * (1 - c)], ['neck', c]];
  };
  s.model(torso);
  s.add(relief(torso, (x, y, z) => 0.012 * scallop(x, y, z, 0.1, 13)), [[-0.33, 0.44, -0.24], [0.33, 1.37, 0.27]], 0.027, {
    paint: (x, y, z) => {
      const h = scallop(x, y, z, 0.1, 13);
      let c = night(0.25 + h * 0.5);
      // A pale V down the front, sharp as a dinner jacket.
      const v = smooth(0.06, 0.12, z) * (1 - smooth(0.0, 0.018, abs(x) - max(0, (y - 0.72) * 0.24)));
      c = tint(c, tint('#6c5fb2', '#b9a9f2', smooth(0.8, 1.25, y)), v);
      return tint(c, '#8f6bff', (speck(x, y, z, 30) > 0.9 ? 0.4 : 0) * (1 - v));
    },
    surface: [0.38, 0.12, 0, 0],
  }, bind, true);

  // Shoulders: three blades a side, each longer than the last.
  for (const k of [1, -1]) {
    const pads = [[[0.17, 1.27, 0.0], [0.5, 1.4, -0.09]], [[0.18, 1.22, 0.03], [0.55, 1.27, -0.05]], [[0.17, 1.17, 0.06], [0.52, 1.14, 0.0]]].map(([a, b], i) => blade(a as V3, b as V3, 0.1 - i * 0.012, 0.05));
    s.add((x, y, z) => min(...pads.map((p) => p(x * k, y, z))), k > 0 ? [[0.06, 1.02, -0.16], [0.6, 1.45, 0.16]] : [[-0.6, 1.02, -0.16], [-0.06, 1.45, 0.16]], 0.021, { paint: (x, y) => tint('#2a2458', '#9a86ea', smooth(0.2, 0.55, abs(x)) * 0.9 + 0.2 * smooth(1.1, 1.4, y)), surface: [0.32, 0.2, 0, 0] }, 'chest', true);
  }
  // The clasp and ribbon.
  s.add((x, y, z) => abs(x) + abs(y - 1.26) * 0.8 + abs(z - 0.185) * 1.6 - 0.056, [[-0.08, 1.17, 0.12], [0.08, 1.35, 0.25]], 0.011, { paint: () => '#ffffff', surface: [0.08, 0.3, 0.22, 1] }, 'chest', true);
  s.add((x, y, z) => max(abs(hypot(x / 0.125, (z - 0.005) / 0.13) - 1) * 0.12 - 0.016, abs(y - 1.3 - z * 0.12) - 0.026), [[-0.19, 1.22, -0.18], [0.19, 1.38, 0.2]], 0.016, { paint: () => '#e9e4f7', surface: [0.5, 0, 0, 1] }, 'neck', true);
  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const long = side === 'L' ? 1 : 1.18;
    s.cloth({
      cols: 5, rows: 18, thick: 0.014,
      at: (u, v) => {
        const t = 1 - v;
        const wide = (0.055 + 0.05 * t) * (t > 0.93 ? 1 - (t - 0.93) * 3 * (1 - abs(u - 0.5) * 2) : 1);
        return [k * (0.05 + 0.16 * t) + (u - 0.5) * 2 * wide * 0.8, 1.28 - (0.16 * t + 0.62 * t * t) * long, -0.13 - 0.3 * sin(t * PI * 0.62) - 0.05 * t + (u - 0.5) * 0.03];
      },
      look: { paint: (_x, y) => tint('#cfc8e6', '#ffffff', smooth(0.5, 1.2, y)), surface: [0.5, 0, 0, 1] },
      lining: { paint: () => '#a9a2c6', surface: [0.6, 0, 0, 1] },
      bind: (_x, y) => [[`ribbon${side}`, smooth(0.86, 1.08, y)], [`ribbon${side}2`, 1 - smooth(0.86, 1.08, y)]],
    });
  }

  // Head: sleek, narrow at the chin, with a pale heart of a face like a barn owl that reads philosophy.
  const skull = blend(0.045, egg([0, 1.55, -0.01], [0.215, 0.165, 0.2]), limb([0, 1.52, 0.07], [0, 1.385, 0.12], 0.13, 0.045), mirror(limb([0.12, 1.55, 0.05], [0.05, 1.4, 0.12], 0.075, 0.03)));
  const heart = (x: number, y: number, z: number) => {
    const px = abs(x);
    const lobe = hypot(px - 0.088, (y - 1.555) * 1.05) - 0.098;
    const chin = max(px * 0.86 + (1.545 - y) * -0.5 - 0.03 + 0.5 * 0.145, y - 1.56, 1.375 - y);
    return (1 - smooth(-0.012, 0.012, min(lobe, chin))) * smooth(0.02, 0.09, z);
  };
  s.model(skull);
  s.add(relief(skull, (x, y, z) => 0.01 * scallop(x, y, z, 0.075, 13) * (1 - heart(x, y, z)) - 0.012 * heart(x, y, z)), [[-0.26, 1.3, -0.25], [0.26, 1.76, 0.24]], 0.0175, {
    paint: (x, y, z) => {
      const m = heart(x, y, z);
      const c = night(0.2 + 0.55 * scallop(x, y, z, 0.075, 13));
      const socket = 1 - smooth(0.055, 0.1, hypot(abs(x) - 0.088, y - 1.548));
      return tint(c, tint('#d9cfff', '#5b3fa8', socket * 0.7), m);
    },
    surface: (x, y, z) => [mix(0.36, 0.62, heart(x, y, z)), 0.1 * (1 - heart(x, y, z)), 0, 0],
  }, (_x, y) => [['head', smooth(1.32, 1.4, y)], ['neck', 1 - smooth(1.32, 1.4, y)]], true);
  for (const k of [1, -1]) {
    const horn = blade([0.13, 1.6, 0.0], [0.33, 2.02, -0.2], 0.085, 0.05, 2);
    const low = blade([0.17, 1.55, -0.03], [0.4, 1.78, -0.2], 0.055, 0.035, 2);
    s.add((x, y, z) => min(horn(x * k, y, z), low(x * k, y, z)), k > 0 ? [[0.04, 1.46, -0.27], [0.45, 2.06, 0.1]] : [[-0.45, 1.46, -0.27], [-0.04, 2.06, 0.1]], 0.019, { paint: (_x, y) => tint('#2a2358', '#b48dff', smooth(1.72, 1.98, y) * 0.95), surface: [0.3, 0.2, 0.0, 0] }, k > 0 ? 'tuftL' : 'tuftR', true);
  }
  s.add(blend(0.004, ...[0, 1, 2].map((i) => blade([0, 1.68 - i * 0.07, -0.08 - i * 0.04], [0, 1.76 - i * 0.13, -0.34 - i * 0.02], 0.07, 0.03, 0))), [[-0.09, 1.38, -0.4], [0.09, 1.82, 0.04]], 0.019, { paint: () => '#241f49', surface: [0.32, 0.2, 0, 0] }, 'crest', true);
  // Beak: short, hooked, unimpressed.
  s.add(blend(0.012, blade([0, 1.5, 0.185], [0, 1.37, 0.3], 0.048, 0.04, 0), egg([0, 1.5, 0.19], [0.032, 0.03, 0.045])), [[-0.07, 1.33, 0.14], [0.07, 1.56, 0.37]], 0.0125, { paint: (_x, y) => tint('#2b2350', '#d9cfff', smooth(1.38, 1.52, y)), surface: [0.18, 0.2, 0, 0] }, 'head', true);
  s.add(limb([0, 1.425, 0.2], [0, 1.385, 0.26], 0.024, 0.01), [[-0.05, 1.35, 0.16], [0.05, 1.46, 0.29]], 0.0105, { paint: () => '#1d1838', surface: [0.3, 0, 0, 0] }, 'jaw', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    s.eye(side, { at: [0.09 * k, 1.548, 0.15], r: 0.064, look: [0.2 * k, -0.02, 1], lid: '#4a3f96', glint: 0.22, rings: [[13, '#0c0718'], [36, '#c07bff'], [46, '#6a2fe0'], [54, '#2a1160'], [150, '#f4eeff']] });
    s.bone(`brow${side}`, 'head', [0.1 * k, 1.63, 0.19]);
    const brow = blade([0.02, 1.598, 0.215], [0.25, 1.725, 0.08], 0.03, 0.05, 2);
    s.add((x, y, z) => brow(x * k, y, z), bx([-0.03, 1.55, 0.02], [0.29, 1.76, 0.28]), 0.0115, { paint: () => '#120e2b', surface: [0.3, 0.1, 0, 0] }, `brow${side}`, true);

    // Wings folded like a cloak, in three long points.
    const upper = blade([0.27, 1.22, -0.01], [0.45, 0.74, -0.02], 0.115, 0.1, 0);
    const tips = [[[0.38, 0.98, 0.06], [0.4, 0.55, 0.13]], [[0.4, 0.98, 0.0], [0.5, 0.42, -0.02]], [[0.39, 1.0, -0.06], [0.48, 0.5, -0.17]]].map(([a, b]) => blade(a as V3, b as V3, 0.075, 0.032, 0));
    s.add((x, y, z) => min(upper(x * k, y, z), ...tips.map((t) => t(x * k, y, z))), bx([0.12, 0.4, -0.24], [0.6, 1.36, 0.2]), 0.0235, {
      paint: (_x, y, z) => tint(night(0.3 + 0.4 * abs(sin(z * 40))), '#b08cff', (1 - smooth(0.45, 0.74, y)) * 0.85), surface: [0.34, 0.18, 0, 0],
    }, (_x, y) => [[`wing${side}`, smooth(0.86, 1.0, y)], [`wing${side}2`, 1 - smooth(0.86, 1.0, y)]], true);

    // Legs that go on. Talons like cutlery.
    const thigh = blend(0.02, limb([0.09, 0.6, 0], [0.115, 0.33, 0.035], 0.085, 0.045));
    s.add((x, y, z) => thigh(x * k, y, z), bx([-0.02, 0.26, -0.11], [0.2, 0.7, 0.13]), 0.024, { paint: (_x, y) => night(0.2 + 0.4 * smooth(0.3, 0.6, y)), surface: [0.4, 0.1, 0, 0] }, (_x, y) => [['hips', smooth(0.52, 0.64, y) * 0.6], [`leg${side}`, 1 - smooth(0.52, 0.64, y) * 0.6]], true);
    const shin = limb([0.115, 0.34, 0.035], [0.12, 0.08, -0.01], 0.03, 0.024);
    const claws = [-1, 0, 1].map((i) => vine([[0.12, 0.06, 0.0], [0.12 + i * 0.05, 0.055, 0.1], [0.12 + i * 0.075, 0.012, 0.19]], [0.03, 0.026, 0.005], 0.01));
    const back = vine([[0.12, 0.06, 0.0], [0.12, 0.05, -0.07], [0.12, 0.012, -0.12]], [0.028, 0.02, 0.005], 0.01);
    s.add((x, y, z) => blend(0.012, shin, ...claws, back)(x * k, y, z), bx([0.0, 0, -0.15], [0.25, 0.4, 0.23]), 0.0165, { paint: (_x, y, z) => tint('#7f74bb', '#171330', smooth(0.09, 0.17, abs(z)) + (y > 0.3 ? 0.5 : 0)), surface: [0.28, 0.2, 0, 0] }, (_x, y) => [[`shin${side}`, smooth(0.07, 0.12, y)], [`foot${side}`, 1 - smooth(0.07, 0.12, y)]], true);
  }
  // Tail: two swallow points, long enough to be a statement.
  for (const k of [1, -1]) {
    const t = min;
    const feather = [blade([0.04, 0.66, -0.12], [0.15, 0.12, -0.46], 0.085, 0.03, 2), blade([0.03, 0.62, -0.13], [0.06, 0.24, -0.42], 0.07, 0.03, 2)];
    s.add((x, y, z) => t(feather[0]!(x * k, y, z), feather[1]!(x * k, y, z)), k > 0 ? [[-0.06, 0.08, -0.52], [0.24, 0.76, -0.02]] : [[-0.24, 0.08, -0.52], [0.06, 0.76, -0.02]], 0.021, { paint: (_x, y) => tint('#8f6bff', '#1c1838', smooth(0.12, 0.4, y)), surface: [0.32, 0.18, 0, 0] }, (_x, y) => [['tail', smooth(0.32, 0.46, y)], ['tail2', 1 - smooth(0.32, 0.46, y)]], true);
  }
  return s.bake(0.9, 0.12);
}
