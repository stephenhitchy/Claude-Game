import { abs, atan2, blend, both, carve, clamp, cos, egg, hypot, limb, max, mirror, mix, PI, puff, relief, ring, scallop, type Sdf, shell, sin, slab, sleeveAt, smooth, speck, table, tint, turn, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Greg: a tired candle in a suit he bought for a bigger man. The outline is a
 * question mark: long shins, a small pot belly, a hump, and a head that hangs
 * forward as if it were somebody else's problem.
 */
export function greg(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.56, 0], 5, 35);
  s.bone('spine', 'hips', [0, 0.76, 0.01], 4, 40);
  s.bone('chest', 'spine', [0, 1.02, -0.03], 4, 40);
  s.bone('neck', 'chest', [0, 1.2, -0.02], 1, 50);
  s.bone('head', 'neck', [0, 1.32, 0.07], 3, 60);
  s.bone('jaw', 'head', [0, 1.33, 0.27]);
  s.bone('tuftL', 'head', [0.17, 1.47, 0.03], 0.1, 90);
  s.bone('tuftR', 'head', [-0.17, 1.47, 0.03], 0.1, 90);
  s.bone('crest', 'head', [0.13, 1.6, 0.05], 0.05, 120);
  s.bone('wingL', 'chest', [0.24, 1.1, -0.02], 0.8, 140);
  s.bone('wingL2', 'wingL', [0.33, 0.88, 0.02], 0.5, 120);
  s.bone('wingR', 'chest', [-0.24, 1.1, -0.02], 0.8, 140);
  s.bone('wingR2', 'wingR', [-0.33, 0.88, 0.02], 0.5, 120);
  s.bone('legL', 'hips', [0.1, 0.5, 0], 1, 90);
  s.bone('shinL', 'legL', [0.11, 0.3, 0.02], 0.8, 90);
  s.bone('footL', 'shinL', [0.115, 0.09, 0], 0.6, 50);
  s.bone('legR', 'hips', [-0.1, 0.5, 0], 1, 90);
  s.bone('shinR', 'legR', [-0.11, 0.3, 0.02], 0.8, 90);
  s.bone('footR', 'shinR', [-0.115, 0.09, 0], 0.6, 50);
  s.bone('tie', 'chest', [0.01, 1.08, 0.16], 0.2, 100);
  s.bone('tie2', 'tie', [0.02, 0.9, 0.21], 0.2, 100);
  s.bone('coatL', 'hips', [0.2, 0.66, 0.02], 0.3, 60);
  s.bone('coatR', 'hips', [-0.2, 0.66, 0.02], 0.3, 60);
  s.bone('tail', 'hips', [0, 0.62, -0.2], 0.2, 50);

  const spineBind = (_x: number, y: number): Array<[string, number]> => {
    const a = smooth(0.6, 0.8, y), b = smooth(0.84, 1.06, y), c = smooth(1.14, 1.26, y);
    return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', b * (1 - c)], ['neck', c]];
  };
  const torso = blend(0.12, egg([0, 0.72, 0.035], [0.185, 0.2, 0.185]), egg([0, 0.98, -0.02], [0.16, 0.2, 0.14]), limb([0, 1.1, -0.045], [0, 1.3, 0.05], 0.105, 0.09));

  // Shirt, straining slightly at the only place Greg has any substance.
  s.add(puff(torso, 0.012), [[-0.25, 0.5, -0.24], [0.25, 1.3, 0.27]], 0.032, {
    paint: (x, y, z) => {
      let c = tint('#d5d9e6', '#eef0f7', smooth(0.6, 1.1, y));
      if (y > 1.2) c = tint('#8d7b69', '#a5927d', speck(x, y, z, 40));
      const stain = 1 - smooth(0.02, 0.036, hypot(x + 0.075, y - 0.84));
      return tint(c, '#8a5a33', stain * 0.75);
    },
    surface: [0.8, 0, 0, 0],
  }, spineBind);
  const collar = mirror(turn(slab([0.072, 1.165, 0.115], [0.058, 0.022, 0.012], 0.01), [0.07, 1.165, 0.11], 0.35, 0.3, -0.62));
  s.add(collar, [[-0.17, 1.07, 0.03], [0.17, 1.26, 0.22]], 0.016, { paint: () => '#f4f5fa', surface: [0.75, 0, 0, 0] }, 'chest');

  // The jacket: two sizes too big, held up mostly by habit.
  const weave = (a: number, y: number) => max(smooth(0.9, 0.98, abs(sin(a * 8))), smooth(0.92, 0.985, abs(sin(y * 24))));
  const tweed = (y: number, w: number, n: number) => tint(tint(tint('#6d5c50', '#8b7564', smooth(0.5, 1.1, y)), '#b59a80', w * 0.5), '#4b3d38', n * 0.12);
  const rx = table([[0.46, 0.305], [0.6, 0.285], [0.75, 0.268], [0.9, 0.25], [1.05, 0.252], [1.13, 0.22], [1.18, 0.135]]);
  const rz = table([[0.46, 0.275], [0.6, 0.27], [0.75, 0.262], [0.9, 0.225], [1.05, 0.188], [1.13, 0.15], [1.18, 0.105]]);
  const cz = table([[0.46, 0.0], [0.7, 0.018], [0.9, 0.0], [1.1, -0.035], [1.18, -0.035]]);
  const gapAt = table([[0.46, 0.46], [0.6, 0.24], [0.7, 0.1], [0.76, 0.1], [0.95, 0.42], [1.1, 0.8], [1.18, 1.0]]);
  const jacketBind = (x: number, y: number): Array<[string, number]> => {
    const low = (1 - smooth(0.5, 0.72, y)) * smooth(0.02, 0.12, abs(x));
    return [[x > 0 ? 'coatL' : 'coatR', low], ...spineBind(x, y).map(([b, w]) => [b === 'neck' ? 'chest' : b, w * (1 - low)] as [string, number])];
  };
  s.cloth({
    cols: 48, rows: 20, thick: 0.036,
    at: (u, v) => {
      const y = mix(0.46, 1.18, v);
      const g = gapAt(y);
      // The hem hangs lower on one side. He has not noticed.
      const a = g + u * (2 * PI - g * 2) + 0.03;
      const fold = 0.011 * smooth(0.75, 0.46, y) * sin(a * 7);
      return [sin(a) * (rx(y) + fold), y - (1 - v) ** 2 * 0.03 * sin(a), cz(y) + cos(a) * (rz(y) + fold)];
    },
    look: { paint: (x, y, z) => tweed(y, weave(atan2(x, z), y), speck(x, y, z, 55)), surface: [0.9, 0, 0, 0] },
    lining: { paint: () => '#4a3150', surface: [0.6, 0, 0, 0] },
    bind: jacketBind,
  }, both(shell(puff(torso, 0.05), 0.03), slab([0, 0.82, -0.05], [0.4, 0.35, 0.28], 0.02)));
  s.add(blend(0.05, mirror(slab([0.185, 1.115, -0.035], [0.105, 0.048, 0.098], 0.044)), limb([-0.12, 1.15, -0.09], [0.12, 1.15, -0.09], 0.055)), [[-0.32, 1.02, -0.18], [0.32, 1.22, 0.1]], 0.026, {
    paint: (x, y, z) => tweed(y, weave(x * 4, y), speck(x, y, z, 55)), surface: [0.9, 0, 0, 0],
  }, 'chest');
  const lapel = mirror(vine([[0.05, 0.8, 0.28], [0.105, 0.94, 0.232], [0.165, 1.07, 0.145], [0.155, 1.165, 0.05]], [0.012, 0.028, 0.034, 0.028], 0.02));
  s.add(lapel, [[-0.24, 0.79, -0.02], [0.24, 1.24, 0.3]], 0.017, { paint: () => '#5b4b43', surface: [0.88, 0, 0, 0] }, spineBind);
  s.add(blend(0.004, egg([0.045, 0.755, 0.296], [0.017, 0.017, 0.011]), egg([0.05, 0.665, 0.305], [0.017, 0.017, 0.011])), [[0.01, 0.62, 0.26], [0.09, 0.8, 0.33]], 0.008, { paint: () => '#2f2624', surface: [0.4, 0, 0, 0] }, 'spine');
  // A pen for emergencies. There are no emergencies.
  s.add(limb([-0.17, 0.93, 0.178], [-0.17, 1.01, 0.163], 0.011), [[-0.2, 0.9, 0.13], [-0.14, 1.04, 0.21]], 0.008, { paint: (_x, y) => (y > 0.985 ? '#c23b3b' : '#2b4a86'), surface: [0.3, 0, 0, 0] }, 'chest');
  s.add(slab([-0.17, 0.935, 0.178], [0.045, 0.008, 0.02], 0.007), [[-0.23, 0.9, 0.13], [-0.11, 0.96, 0.22]], 0.011, { paint: () => '#54453d' }, 'chest');

  // Tie: the player's colour, and slightly in the way.
  s.add(blend(0.015, egg([0.005, 1.095, 0.163], [0.036, 0.034, 0.026]), limb([0.008, 1.06, 0.175], [0.03, 0.93, 0.215], 0.022, 0.034)), [[-0.05, 0.9, 0.12], [0.09, 1.14, 0.26]], 0.013, { paint: () => '#ffffff', surface: [0.55, 0, 0, 1] }, (_x, y) => [['tie', smooth(0.9, 0.98, y)], ['tie2', 1 - smooth(0.9, 0.98, y)]]);
  s.add((x, y, z) => max(limb([0.03, 0.93, 0.215], [0.062, 0.72, 0.262], 0.034, 0.058)(x, y, z), abs(z - 0.222 - (0.93 - y) * 0.2) - 0.014), [[-0.03, 0.63, 0.17], [0.15, 0.97, 0.31]], 0.012, {
    paint: (x, y) => (sin((x * 0.6 + y) * 95) > 0.2 ? '#ffffff' : '#b9b4c6'), surface: [0.55, 0, 0, 1],
  }, 'tie2');

  // Head: long, narrow, and losing an argument with time.
  const skull = blend(0.09, egg([0, 1.42, 0.1], [0.185, 0.175, 0.18]), egg([0, 1.545, 0.085], [0.142, 0.13, 0.145]), mirror(egg([0.1, 1.34, 0.17], [0.085, 0.08, 0.085])));
  const fringe = (x: number, y: number, z: number) => {
    // A horseshoe around the back and sides, below the shine.
    const side = smooth(0.0, 0.1, 0.13 - z) ;
    return side * (1 - smooth(1.5, 1.56, y - 0.35 * max(0, -z)));
  };
  const plume: Sdf[] = [];
  for (let i = 0; i < 9; i++) {
    const a = 1.15 + (i / 8) * 4;
    const [px, pz] = [sin(a) * 0.17, 0.08 + Math.cos(a) * 0.165];
    plume.push(limb([px, 1.5 + 0.012 * sin(i * 3), pz], [px * 1.24, 1.44 - 0.02 * (i % 2), 0.08 + (pz - 0.08) * 1.24], 0.036, 0.013));
  }
  const ears = mirror(vine([[0.16, 1.46, 0.05], [0.235, 1.475, 0.02], [0.3, 1.43, 0.0]], [0.04, 0.026, 0.009], 0.02));
  s.add(blend(0.035, relief(skull, (x, y, z) => 0.009 * scallop(x, y, z - 0.08, 0.075, 15) * fringe(x, y, z)), ...plume, ears), [[-0.33, 1.2, -0.16], [0.33, 1.7, 0.32]], 0.0235, {
    paint: (x, y, z) => {
      const bald = smooth(1.485, 1.53, y + 0.5 * max(0, z - 0.1) - 0.1 * abs(x)) * (1 - fringe(x, y, z));
      let c = tint('#6f5f51', '#a08c77', clamp(0.35 + scallop(x, y, z - 0.08, 0.075, 15) * 0.8));
      const face = smooth(0.16, 0.24, z) * (1 - smooth(0.13, 0.2, hypot(x, y - 1.4)));
      c = tint(c, '#c9b79e', face * 0.85);
      c = tint(c, '#e0ad92', bald);
      // Bags with their own bags.
      const bag = (1 - smooth(0.02, 0.05, hypot((abs(x) - 0.092) * 0.8, y - 1.325))) * smooth(0.15, 0.2, z);
      c = tint(c, '#8a6680', bag * 0.75);
      const stubble = z > 0.17 && y < 1.33 && speck(x, y, z, 62) > 0.72 ? 0.35 : 0;
      return tint(c, '#5b4a44', stubble);
    },
    surface: (x, y, z) => [mix(0.86, 0.3, smooth(1.485, 1.53, y + 0.5 * max(0, z - 0.1) - 0.1 * abs(x)) * (1 - fringe(x, y, z))), 0, 0, 0],
  }, (x, y) => {
    const ear = smooth(0.2, 0.25, abs(x));
    return [[x > 0 ? 'tuftL' : 'tuftR', ear], ['head', 1 - ear], ['neck', y < 1.26 ? 0.5 : 0]];
  });
  // Three survivors, combed across with optimism.
  s.add(blend(0.004, ...[0, 1, 2].map((i) => vine([[0.15, 1.57 - i * 0.006, 0.02 + i * 0.05], [0.05, 1.688 - i * 0.004, 0.035 + i * 0.052], [-0.07, 1.68 - i * 0.004, 0.04 + i * 0.05], [-0.145, 1.6, 0.045 + i * 0.05]], [0.0085, 0.0085, 0.007, 0.004], 0.01))), [[-0.18, 1.55, -0.02], [0.18, 1.72, 0.19]], 0.012, { paint: () => '#5b4c41', surface: [0.7, 0, 0, 0] }, 'crest', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    s.eye(side, {
      at: [0.088 * k, 1.408, 0.232], r: 0.074, look: [0.16 * k, -0.05, 1], lid: '#8f7a6c', glint: 0.2,
      rings: [[20, '#17110f'], [37, '#8a6a3a'], [42, '#4b3521'], [150, '#f3e9d6']],
    });
    s.bone(`brow${side}`, 'head', [0.085 * k, 1.515, 0.27]);
    const brow = blend(0.012, limb([0.035, 1.528, 0.262], [0.13, 1.5, 0.245], 0.02, 0.013), limb([0.07, 1.525, 0.268], [0.1, 1.548, 0.27], 0.011, 0.004), limb([0.11, 1.51, 0.255], [0.15, 1.52, 0.245], 0.01, 0.004));
    s.add((x, y, z) => brow(x * k, y, z), bx([0.0, 1.47, 0.2], [0.18, 1.57, 0.31]), 0.0115, { paint: () => '#5a4a40', surface: [0.9, 0, 0, 0] }, `brow${side}`, true);

    // Sleeves that end where the wings gave up.
    s.cloth({
      cols: 16, rows: 12, thick: 0.03, closed: true, flip: true,
      at: sleeveAt([[0.2 * k, 1.12, -0.035], [0.275 * k, 1.03, -0.02], [0.325 * k, 0.88, 0.0], [0.343 * k, 0.76, 0.035], [0.35 * k, 0.63, 0.075]], [0.075, 0.09, 0.08, 0.079, 0.083]),
      look: { paint: (x, y, z) => (y < 0.675 ? tint('#4b3d38', '#5f4d45', 0.5) : tweed(y, weave(atan2(x - 0.33 * k, z), y), speck(x, y, z, 55))), surface: [0.9, 0, 0, 0] },
      lining: { paint: () => '#4a3150', surface: [0.7, 0, 0, 0] },
      bind: (_x, y) => [[`wing${side}`, smooth(0.8, 0.96, y)], [`wing${side}2`, 1 - smooth(0.8, 0.96, y)]],
    }, (x, y, z) => limb([0.245, 1.09, -0.03], [0.345, 0.685, 0.06], 0.08)(x * k, y, z));
    s.add((x, y, z) => ring([0, 0, 0], 0.062, 0.02)(x * k - 0.349, (y - 0.632) * 0.95 + (z - 0.075) * 0.3, z - 0.075), bx([0.25, 0.58, -0.03], [0.45, 0.69, 0.18]), 0.014, { paint: () => '#eceef5', surface: [0.75, 0, 0, 0] }, `wing${side}2`, true);
    const tips = blend(0.018, limb([0.348, 0.65, 0.07], [0.335, 0.51, 0.12], 0.043, 0.02), limb([0.35, 0.65, 0.07], [0.362, 0.485, 0.1], 0.044, 0.02), limb([0.352, 0.65, 0.065], [0.385, 0.515, 0.07], 0.04, 0.018));
    s.add((x, y, z) => tips(x * k, y, z), bx([0.27, 0.45, 0.0], [0.43, 0.7, 0.17]), 0.02, { paint: (_x, y) => tint('#6f5f51', '#a08c77', smooth(0.5, 0.63, y)), surface: [0.85, 0, 0, 0] }, `wing${side}2`, true);

    // Trousers that stop early, socks that do not match.
    const trouser = blend(0.03, limb([0.09, 0.56, 0], [0.108, 0.31, 0.018], 0.082, 0.068), limb([0.108, 0.31, 0.018], [0.113, 0.215, 0.012], 0.068, 0.073));
    s.add((x, y, z) => trouser(x * k, y, z), bx([0.0, 0.12, -0.11], [0.2, 0.62, 0.12]), 0.028, { paint: (x, y, z) => tint('#4d4552', '#5f5666', speck(x, y, z, 50)), surface: [0.9, 0, 0, 0] }, (_x, y) => [['hips', smooth(0.46, 0.58, y) * 0.6], [`leg${side}`, smooth(0.26, 0.36, y)], [`shin${side}`, 1 - smooth(0.26, 0.36, y)]]);
    s.add(limb([0.113 * k, 0.25, 0.012], [0.115 * k, 0.08, 0.0], 0.03), bx([0.06, 0.04, -0.05], [0.17, 0.27, 0.07]), 0.02, {
      paint: (_x, y) => (y < 0.155 ? (side === 'L' ? (sin(y * 170) > 0 ? '#c94f4f' : '#e9d9c0') : '#5b74a6') : '#e09a3f'), surface: [0.7, 0, 0, 0],
    }, (_x, y) => [[`shin${side}`, smooth(0.08, 0.12, y)], [`foot${side}`, 1 - smooth(0.08, 0.12, y)]]);
    const shoe = carve(blend(0.05, egg([0.118, 0.06, 0.015], [0.068, 0.058, 0.1]), egg([0.13, 0.05, 0.125], [0.077, 0.05, 0.115]), egg([0.12, 0.085, 0.03], [0.05, 0.045, 0.07])), slab([0.12, -0.05, 0.05], [0.3, 0.055, 0.4], 0.004), 0.008);
    s.add((x, y, z) => shoe(x * k, y, z), bx([0.02, 0, -0.12], [0.24, 0.15, 0.27]), 0.0215, {
      paint: (x, y, z) => (y < 0.024 ? '#2a1d1a' : tint('#5a3322', '#8a5233', clamp(z * 3 + speck(x, y, z, 26) * 0.22))), surface: [0.34, 0, 0, 0],
    }, `foot${side}`);
  }
  // The watch. Always running, never early enough.
  s.bone('watch', 'wingL2', [0.349, 0.6, 0.085]);
  s.add((x, y, z) => ring([0, 0, 0], 0.05, 0.012)(x - 0.35, (y - 0.592) * 0.95 + (z - 0.085) * 0.3, z - 0.085), [[0.28, 0.55, 0.0], [0.42, 0.63, 0.17]], 0.0095, { paint: () => '#3a2a22', surface: [0.5, 0, 0, 0] }, 'watch', true);
  s.add(egg([0.39, 0.595, 0.115], [0.02, 0.031, 0.031]), [[0.35, 0.55, 0.07], [0.43, 0.64, 0.16]], 0.0085, { paint: (x, y, z) => (x > 0.402 && hypot(y - 0.595, z - 0.115) < 0.021 ? '#f7f3e6' : '#e8b64a'), surface: [0.22, 0.85, 0, 0] }, 'watch', true);

  // The beak droops too.
  s.add(blend(0.02, egg([0, 1.372, 0.262], [0.048, 0.034, 0.05]), vine([[0, 1.372, 0.28], [0, 1.335, 0.345], [0, 1.262, 0.362]], [0.04, 0.032, 0.009], 0.02)), [[-0.07, 1.22, 0.19], [0.07, 1.43, 0.41]], 0.0135, { paint: (_x, y) => tint('#a8772c', '#dcae57', smooth(1.27, 1.39, y)), surface: [0.42, 0, 0, 0] }, 'head');
  s.add(limb([0, 1.332, 0.265], [0, 1.3, 0.318], 0.026, 0.012), [[-0.05, 1.27, 0.22], [0.05, 1.37, 0.35]], 0.011, { paint: () => '#8f6424', surface: [0.5, 0, 0, 0] }, 'jaw', true);
  s.add(blend(0.02, ...[-1, 0, 1].map((i) => limb([i * 0.03, 0.62, -0.2], [i * 0.06, 0.45, -0.315], 0.036, 0.022))), [[-0.13, 0.4, -0.36], [0.13, 0.68, -0.14]], 0.02, { paint: (_x, y) => tint('#5d4e42', '#8d7b69', smooth(0.45, 0.6, y)), surface: [0.86, 0, 0, 0] }, 'tail');
  return s.bake(1, 0.13);
}
