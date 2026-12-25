import { abs, blend, carve, clamp, egg, hypot, limb, max, mirror, mix, puff, relief, sin, slab, smooth, speck, tint, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Pablo: a pigeon. The owl is felt, bought online, two sizes too large, with
 * ping-pong eyes sewn on by someone who has never seen an owl but has had one
 * described. The real face is the small worried one looking out of the mouth.
 */
export function pablo(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.34, 0], 5, 35);
  s.bone('spine', 'hips', [0, 0.56, 0], 4, 35);
  s.bone('chest', 'spine', [0, 0.78, 0], 3, 35);
  s.bone('head', 'chest', [0, 0.92, 0.04], 2, 60);
  s.bone('jaw', 'head', [0, 0.985, 0.345]);
  s.bone('hood', 'chest', [0, 0.94, -0.04], 2, 60);
  s.bone('tuftL', 'hood', [0.26, 1.5, -0.02], 0.2, 100);
  s.bone('tuftR', 'hood', [-0.26, 1.5, -0.02], 0.2, 100);
  s.bone('crest', 'hood', [0, 1.6, 0], 0.1, 40);
  s.bone('wingL', 'chest', [0.31, 0.82, 0], 0.7, 140);
  s.bone('wingL2', 'wingL', [0.52, 0.68, 0.02], 0.5, 120);
  s.bone('wingR', 'chest', [-0.31, 0.82, 0], 0.7, 140);
  s.bone('wingR2', 'wingR', [-0.52, 0.68, 0.02], 0.5, 120);
  s.bone('legL', 'hips', [0.13, 0.26, 0], 0.7, 90);
  s.bone('footL', 'legL', [0.135, 0.06, 0], 0.4, 60);
  s.bone('legR', 'hips', [-0.13, 0.26, 0], 0.7, 90);
  s.bone('footR', 'legR', [-0.135, 0.06, 0], 0.4, 60);
  s.bone('tail', 'hips', [0, 0.38, -0.4], 0.3, 70);
  s.bone('tie', 'chest', [0, 0.76, 0.3], 0.1, 60);

  const felt = (x: number, y: number, z: number, lo: string, hi: string) => tint(lo, hi, clamp(0.5 + 0.35 * speck(x, y, z, 70) + 0.25 * sin(y * 9)));
  /** Fat tacking stitches along a seam, drawn on. */
  const stitch = (along: number, off: number) => (1 - smooth(0.008, 0.016, abs(off))) * (sin(along * 62) > 0 ? 1 : 0);
  // The suit: a sack with aspirations.
  const suit = blend(0.1, egg([0, 0.45, 0], [0.47, 0.3, 0.45]), egg([0, 0.74, 0], [0.34, 0.28, 0.31]));
  const slump = relief(suit, (x, y, z) => 0.022 * sin(y * 21 + 2 * sin(Math.atan2(x, z) * 3)) * smooth(0.95, 0.5, y));
  s.add(slump, [[-0.54, 0.1, -0.53], [0.54, 1.04, 0.53]], 0.034, {
    paint: (x, y, z) => {
      let c = felt(x, y, z, '#8a5a34', '#b07c48');
      const tum = smooth(0.1, 0.22, z) * (1 - smooth(0.225, 0.24, hypot(x * 0.95, y - 0.5)));
      c = tint(c, felt(x, y, z, '#dcc79a', '#f1e0b8'), tum);
      const r = hypot(x * 0.95, y - 0.5);
      if (z > 0.1) c = tint(c, '#3a2418', stitch(Math.atan2(x, y - 0.5) * 0.25, r - 0.25));
      return tint(c, '#3a2418', z > 0 ? 0 : stitch(y, x));
    },
    surface: [0.97, 0, 0, 0],
  }, (_x, y) => {
    const a = smooth(0.4, 0.58, y), b = smooth(0.62, 0.8, y);
    return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', b]];
  });
  // The hood, with a mouth to look out of.
  const hoodShape = blend(0.08, egg([0, 1.24, -0.03], [0.43, 0.37, 0.38]), egg([0, 0.97, 0], [0.34, 0.12, 0.31]));
  const mouth = egg([0, 1.05, 0.36], [0.215, 0.17, 0.26]);
  s.add(carve(relief(hoodShape, (x, y, z) => 0.012 * sin(y * 17 + 3 * sin(Math.atan2(x, z) * 2))), mouth, 0.03), [[-0.5, 0.8, -0.48], [0.5, 1.66, 0.42]], 0.0325, {
    paint: (x, y, z) => {
      const inside = mouth(x, y, z) < 0.012 && z > 0.05;
      if (inside) return '#3b2116';
      let c = felt(x, y, z, '#93613a', '#bd864f');
      // Face patches, drawn round something nearby.
      const patch = smooth(0.12, 0.2, z) * (1 - smooth(0.165, 0.18, Math.min(hypot(x - 0.17, y - 1.35), hypot(x + 0.16, y - 1.29))));
      c = tint(c, felt(x, y, z, '#dcc79a', '#f1e0b8'), patch);
      c = tint(c, '#3a2418', stitch(y, x) * (y > 1.4 || z < 0 ? 1 : 0));
      return tint(c, '#3a2418', stitch(Math.atan2(x, y - 1.05) * 0.24, mouth(x, y, z) - 0.05) * (z > 0.1 ? 1 : 0));
    },
    surface: [0.97, 0, 0, 0],
  }, 'hood');
  // Sewn-on eyes. One is higher. One is looking at the moon.
  for (const [x, y, z, px, py] of [[0.175, 1.35, 0.27, 0.03, 0.045], [-0.165, 1.285, 0.29, -0.045, -0.03]] as const) {
    s.add(egg([x, y, z], [0.105, 0.105, 0.085]), [[x - 0.12, y - 0.12, z - 0.1], [x + 0.12, y + 0.12, z + 0.1]], 0.0165, { paint: () => '#fbfaf2', surface: [0.22, 0, 0, 0] }, 'hood', true);
    s.add(egg([x + px, y + py, z + 0.068], [0.044, 0.044, 0.026]), [[x + px - 0.06, y + py - 0.06, z + 0.02], [x + px + 0.06, y + py + 0.06, z + 0.11]], 0.0095, { paint: () => '#16131f', surface: [0.14, 0, 0, 0] }, 'hood', true);
  }
  // A cone of orange felt for a beak, coming unglued.
  s.add(limb([0.01, 1.235, 0.32], [0.035, 1.175, 0.47], 0.06, 0.008), [[-0.07, 1.14, 0.26], [0.1, 1.31, 0.49]], 0.0145, { paint: (x, y, z) => felt(x, y, z, '#d9771f', '#f29b3c'), surface: [0.97, 0, 0, 0] }, 'hood', true);
  for (const k of [1, -1]) {
    const ear = k > 0 ? vine([[0.24, 1.48, -0.02], [0.34, 1.64, -0.02], [0.37, 1.76, 0]], [0.1, 0.065, 0.02], 0.02) : vine([[-0.24, 1.48, -0.02], [-0.37, 1.6, 0.02], [-0.47, 1.52, 0.07], [-0.5, 1.4, 0.09]], [0.1, 0.07, 0.05, 0.018], 0.02);
    s.add((x, y, z) => max(ear(x, y, z), abs(z - (k > 0 ? -0.01 : 0.03)) - 0.05), k > 0 ? [[0.12, 1.36, -0.1], [0.44, 1.8, 0.1]] : [[-0.56, 1.34, -0.1], [-0.12, 1.7, 0.14]], 0.021, { paint: (x, y, z) => felt(x, y, z, '#7d4f2d', '#a9743f'), surface: [0.97, 0, 0, 0] }, k > 0 ? 'tuftL' : 'tuftR', true);
  }

  // The pigeon. Grey, damp-eyed, doing his best.
  const pigeon = blend(0.05, egg([0, 1.055, 0.17], [0.15, 0.135, 0.14]), egg([0, 0.95, 0.12], [0.16, 0.12, 0.15]));
  s.add(pigeon, [[-0.2, 0.82, -0.06], [0.2, 1.22, 0.34]], 0.021, {
    paint: (x, y, z) => {
      const sheen = 1 - smooth(0.94, 1.0, y);
      return tint(tint('#7b88a4', '#a9b4cc', smooth(1.0, 1.16, y)), tint('#3fa88c', '#a35fb0', 0.5 + 0.5 * sin(x * 30 + z * 20)), sheen);
    },
    surface: (_x, y) => [mix(0.3, 0.7, smooth(0.94, 1.0, y)), 0, 0, 0],
  }, 'head', true);
  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    s.eye(side, { at: [0.078 * k, 1.085, 0.262], r: 0.058, look: [0.35 * k, 0.05, 1], lid: '#8794b0', glint: 0.26, rings: [[24, '#140c0c'], [46, '#ff8a2b'], [52, '#b8480f'], [150, '#fff4e6']] });
    s.bone(`brow${side}`, 'head', [0.08 * k, 1.165, 0.27]);
    s.add((x, y, z) => vine([[0.03, 1.165, 0.3], [0.08, 1.18, 0.3], [0.13, 1.16, 0.26]], [0.013, 0.016, 0.008], 0.01)(x * k, y, z), bx([0, 1.13, 0.22], [0.16, 1.21, 0.33]), 0.0095, { paint: () => '#4d5870', surface: [0.8, 0, 0, 0] }, `brow${side}`, true);

    // Sleeves with the feathers cut out of felt, and the real ones poking through.
    const arm = blend(0.03, limb([0.27, 0.82, 0], [0.6, 0.62, 0.03], 0.1, 0.125), ...[-1, 0, 1].map((i) => egg([0.68, 0.545, 0.03 + i * 0.085], [0.075, 0.075, 0.05])));
    s.add((x, y, z) => arm(x * k, y, z), bx([0.12, 0.42, -0.16], [0.8, 0.97, 0.22]), 0.028, { paint: (x, y, z) => tint(felt(x, y, z, '#8a5a34', '#b07c48'), '#3a2418', stitch(x, y - 0.94 + abs(x) * 0.5) * 0.9), surface: [0.97, 0, 0, 0] }, (x) => [[`wing${side}`, 1 - smooth(0.44, 0.58, abs(x))], [`wing${side}2`, smooth(0.44, 0.58, abs(x))]], true);
    s.add((x, y, z) => blend(0.01, limb([0.71, 0.53, 0.05], [0.82, 0.46, 0.07], 0.03, 0.01), limb([0.71, 0.52, 0.0], [0.82, 0.43, 0.0], 0.03, 0.01))(x * k, y, z), bx([0.66, 0.4, -0.05], [0.86, 0.58, 0.12]), 0.0135, { paint: () => '#8c98b4', surface: [0.8, 0, 0, 0] }, `wing${side}2`, true);

    // Pink feet. Nobody has mentioned the feet.
    const leg = blend(0.012, limb([0.13, 0.3, 0], [0.135, 0.06, 0], 0.03, 0.022), ...[-0.05, 0, 0.05].map((d) => limb([0.135 + d * 0.3, 0.035, 0.02], [0.135 + d * 1.5, 0.016, 0.15], 0.022, 0.012)), limb([0.135, 0.03, 0], [0.135, 0.016, -0.085], 0.02, 0.01));
    s.add((x, y, z) => leg(x * k, y, z), bx([0.02, 0, -0.12], [0.25, 0.36, 0.19]), 0.0145, { paint: (_x, y) => tint('#d9526b', '#ff8f9f', smooth(0, 0.2, y)), surface: [0.55, 0, 0, 0] }, (_x, y) => [[`leg${side}`, smooth(0.05, 0.11, y)], [`foot${side}`, 1 - smooth(0.05, 0.11, y)]], true);
  }
  s.add(blend(0.01, limb([0, 1.045, 0.3], [0, 1.005, 0.415], 0.032, 0.011), mirror(egg([0.016, 1.062, 0.312], [0.018, 0.016, 0.02]))), [[-0.05, 0.98, 0.25], [0.05, 1.09, 0.44]], 0.0095, { paint: (_x, y, z) => (y > 1.05 && z < 0.34 ? '#f2f0ea' : '#3f4252'), surface: [0.4, 0, 0, 0] }, 'head', true);
  s.add(limb([0, 1.005, 0.3], [0, 0.985, 0.38], 0.017, 0.008), [[-0.03, 0.96, 0.27], [0.03, 1.03, 0.4]], 0.0085, { paint: () => '#2f3140', surface: [0.4, 0, 0, 0] }, 'jaw', true);

  // Formal wear, in the player's colour, for credibility.
  const bow = blend(0.012, mirror(limb([0.03, 0.8, 0.31], [0.17, 0.82, 0.3], 0.03, 0.075)), egg([0, 0.8, 0.325], [0.038, 0.042, 0.032]));
  s.add((x, y, z) => max(bow(x, y, z), abs(z - 0.31) - 0.04), [[-0.27, 0.7, 0.24], [0.27, 0.93, 0.37]], 0.0165, { paint: (x) => tint('#d6d1e4', '#ffffff', smooth(0.02, 0.1, abs(x))), surface: [0.5, 0, 0, 1] }, 'tie', true);
  // Real tail, not discussed.
  s.add(puff(blend(0.02, ...[-1, 0, 1].map((i) => slab([i * 0.05, 0.36 - abs(i) * 0.01, -0.53], [0.032, 0.014, 0.12], 0.012))), 0.004), [[-0.13, 0.3, -0.69], [0.13, 0.42, -0.37]], 0.0165, { paint: (_x, _y, z) => (z < -0.6 ? '#3a4152' : '#8c98b4'), surface: [0.75, 0, 0, 0] }, 'tail', true);
  return s.bake(1, 0.14);
}
