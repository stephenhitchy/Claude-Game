import { abs, atan2, blend, both, carve, clamp, cos, egg, hypot, limb, max, mirror, mix, PI, relief, scallop, type Sdf, shell, sin, slab, sleeveAt, smooth, speck, table, tint, turn, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Two Guys: one trench coat, two owls, no plan. Lou does the walking and can
 * see out through the gap. Ray does the talking and wears the moustache.
 * The outline is a wobbling skittle with a hat: narrow head, huge collar,
 * pinched belt, and a second belly where no belly should be.
 */
export function twoGuys(): Sculpture {
  const s = new Sculpture();
  s.bone('root', null, [0, 0, 0]);
  // Lou, downstairs.
  s.bone('hips', 'root', [0, 0.3, 0], 6, 30);
  s.bone('low_head', 'hips', [0, 0.5, 0.02], 3, 40);
  s.bone('low_jaw', 'low_head', [0, 0.5, 0.29]);
  s.bone('legL', 'hips', [0.13, 0.22, 0.02], 0.6, 80);
  s.bone('footL', 'legL', [0.14, 0.07, 0.03], 0.5, 50);
  s.bone('legR', 'hips', [-0.13, 0.22, 0.02], 0.6, 80);
  s.bone('footR', 'legR', [-0.14, 0.07, 0.03], 0.5, 50);
  // Ray, upstairs, standing on Lou's head.
  s.bone('spine', 'low_head', [0.01, 0.8, 0], 3, 25);
  s.bone('chest', 'spine', [0.025, 1.1, 0], 3, 40);
  s.bone('head', 'chest', [0.035, 1.42, 0.03], 3, 60);
  s.bone('jaw', 'head', [0.035, 1.5, 0.27]);
  s.bone('hat', 'head', [0.035, 1.745, 0.02], 0.4, 60);
  s.bone('tash', 'head', [0.035, 1.475, 0.31], 0.05, 90);
  s.bone('wingL', 'chest', [0.27, 1.24, 0], 0.8, 140);
  s.bone('wingL2', 'wingL', [0.41, 0.95, 0.02], 0.5, 120);
  s.bone('wingR', 'chest', [-0.22, 1.24, 0], 0.8, 140);
  s.bone('wingR2', 'wingR', [-0.36, 0.95, 0.02], 0.5, 120);
  // The coat hangs from Ray and argues with Lou.
  s.bone('coat', 'chest', [0.02, 1.22, 0], 1, 40);
  s.bone('coat2', 'coat', [0.01, 0.84, 0], 1, 50);
  s.bone('coatL', 'coat2', [0.2, 0.66, 0.08], 0.4, 70);
  s.bone('coatR', 'coat2', [-0.2, 0.66, 0.08], 0.4, 70);
  s.bone('coatB', 'coat2', [0, 0.66, -0.2], 0.4, 70);
  s.bone('belt', 'coat2', [0.09, 0.87, 0.27], 0.1, 100);

  /* ---------- Lou ---------- */
  const lou = blend(0.12, egg([0, 0.34, 0], [0.28, 0.245, 0.265]), egg([0, 0.55, 0.02], [0.255, 0.215, 0.245]));
  const louTop = blend(0.05, lou, mirror(limb([0.14, 0.7, 0], [0.2, 0.79, -0.01], 0.055, 0.018)));
  s.add(relief(louTop, (x, y, z) => 0.012 * scallop(x, y, z, 0.1, 14) * (1 - smooth(0.12, 0.2, z) * smooth(0.4, 0.5, y))), [[-0.36, 0.05, -0.34], [0.36, 0.84, 0.34]], 0.036, {
    paint: (x, y, z) => {
      const face = smooth(0.1, 0.19, z) * (1 - smooth(0.17, 0.23, hypot(x, (y - 0.56) * 1.05)));
      const belly = smooth(0.08, 0.2, z) * (1 - smooth(0.13, 0.2, hypot(x, (y - 0.3) * 0.9)));
      let c = tint('#a34a24', '#d9713a', clamp(0.3 + scallop(x, y, z, 0.1, 14) * 0.85));
      c = tint(c, '#f4c28a', face * 0.9);
      return tint(c, '#f0b57a', belly * 0.8);
    },
    surface: [0.84, 0, 0, 0],
  }, (_x, y) => [['hips', 1 - smooth(0.38, 0.56, y)], ['low_head', smooth(0.38, 0.56, y)]]);
  s.add(blend(0.015, egg([0, 0.525, 0.275], [0.045, 0.034, 0.045]), limb([0, 0.522, 0.3], [0, 0.488, 0.33], 0.026, 0.01)), [[-0.06, 0.46, 0.21], [0.06, 0.58, 0.36]], 0.013, { paint: (_x, y) => tint('#c98a1e', '#f5c04a', smooth(0.49, 0.55, y)), surface: [0.35, 0, 0, 0] }, 'low_head');

  /* ---------- Ray ---------- */
  const ray = blend(0.1, egg([0.02, 1.06, 0], [0.165, 0.27, 0.155]), egg([0.03, 1.5, 0.035], [0.215, 0.215, 0.205]));
  const rayTop = blend(0.04, ray, move2(mirror(limb([0.13, 1.64, 0.0], [0.235, 1.75, -0.03], 0.055, 0.014)), 0.03));
  s.add(relief(rayTop, (x, y, z) => 0.01 * scallop(x - 0.03, y, z - 0.03, 0.085, 13) * (1 - smooth(0.12, 0.2, z))), [[-0.26, 0.74, -0.22], [0.34, 1.8, 0.28]], 0.033, {
    paint: (x, y, z) => {
      const face = smooth(0.1, 0.17, z) * (1 - smooth(0.15, 0.205, hypot(x - 0.035, (y - 1.49) * 1.05)));
      let c = tint('#1d5a68', '#3d97a0', clamp(0.3 + scallop(x - 0.03, y, z - 0.03, 0.085, 13) * 0.85));
      c = tint(c, '#d8efe2', face * 0.88);
      return y < 1.2 ? tint(c, '#a9d3cc', smooth(0.05, 0.13, z) * 0.7) : c;
    },
    surface: [0.84, 0, 0, 0],
  }, (_x, y) => [['spine', 1 - smooth(0.92, 1.1, y)], ['chest', smooth(0.92, 1.1, y) * (1 - smooth(1.3, 1.44, y))], ['head', smooth(1.3, 1.44, y)]]);
  s.add(blend(0.015, egg([0.035, 1.505, 0.262], [0.047, 0.034, 0.045]), limb([0.035, 1.5, 0.285], [0.037, 1.45, 0.33], 0.03, 0.01)), [[-0.03, 1.42, 0.2], [0.1, 1.56, 0.36]], 0.013, { paint: (_x, y) => tint('#d98a22', '#ffc454', smooth(1.45, 1.53, y)), surface: [0.35, 0, 0, 0] }, 'head');
  s.add(limb([0.035, 1.48, 0.255], [0.036, 1.452, 0.3], 0.025, 0.011), [[-0.01, 1.42, 0.21], [0.08, 1.52, 0.34]], 0.011, { paint: () => '#b86f18', surface: [0.4, 0, 0, 0] }, 'jaw', true);
  // The moustache is doing most of the acting. It is on crooked.
  const half: Sdf = vine([[0.0, 1.478, 0.318], [0.06, 1.458, 0.312], [0.125, 1.468, 0.272], [0.175, 1.515, 0.225]], [0.027, 0.034, 0.023, 0.007], 0.03);
  s.add(turn(move2(mirror(half), 0.035), [0.035, 1.47, 0.31], 0, 0, 0.13), [[-0.17, 1.39, 0.18], [0.24, 1.57, 0.37]], 0.0125, { paint: (_x, y) => tint('#17110f', '#3b2a22', smooth(1.45, 1.5, y)), surface: [0.62, 0, 0, 0] }, 'tash', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const bx = (a: V3, b: V3): [V3, V3] => (k > 0 ? [a, b] : [[-b[0], a[1], a[2]], [-a[0], b[1], b[2]]]);
    // Ray: wide, bright, nothing to hide. Lou: squinting into the light.
    s.eye(side, { at: [0.035 + 0.09 * k, 1.555, 0.178], r: 0.082, look: [0.18 * k, 0, 1], lid: '#2f7f8b', glint: 0.24, rings: [[17, '#10131f'], [34, '#e0b23a'], [39, '#8a6518'], [150, '#fdfbf2']] });
    s.eye(side, { at: [0.092 * k, 0.612, 0.2], r: 0.071, look: [0.12 * k, 0, 1], lid: '#b85a2c', glint: 0.22, prefix: 'low_', rings: [[20, '#1a0f0c'], [36, '#6fae4a'], [41, '#355a24'], [150, '#fdf6e6']] });
    s.bone(`brow${side}`, 'head', [0.035 + 0.09 * k, 1.655, 0.22]);
    s.add(limb([0.035 + 0.045 * k, 1.665, 0.245], [0.035 + 0.15 * k, 1.672, 0.195], 0.02, 0.011), bx2([0.035 + 0.02 * k, 1.62, 0.15], [0.035 + 0.19 * k, 1.71, 0.29]), 0.012, { paint: () => '#123f4a', surface: [0.85, 0, 0, 0] }, `brow${side}`, true);
    s.bone(`low_brow${side}`, 'low_head', [0.09 * k, 0.7, 0.235]);
    s.add(limb([0.03 * k, 0.695, 0.262], [0.145 * k, 0.72, 0.215], 0.025, 0.014), bx([0.0, 0.65, 0.17], [0.19, 0.76, 0.31]), 0.0125, { paint: () => '#6d2c14', surface: [0.85, 0, 0, 0] }, `low_brow${side}`, true);
    // Lou's feet, planted wide.
    const foot = blend(0.03, egg([0.14, 0.055, 0.04], [0.075, 0.05, 0.085]), ...[-0.06, 0, 0.06].map((d) => limb([0.14 + d * 0.5, 0.045, 0.08], [0.145 + d * 1.35, 0.032, 0.2], 0.036, 0.025)));
    const leg = blend(0.03, limb([0.13, 0.25, 0.02], [0.14, 0.07, 0.03], 0.045), foot);
    s.add((x, y, z) => leg(x * k, y, z), bx([0.0, 0, -0.08], [0.29, 0.28, 0.27]), 0.022, { paint: (_x, y, z) => tint('#d9861f', '#ffbf4d', clamp(y * 7 + z * 1.6)), surface: [0.46, 0, 0, 0] }, (_x, y) => [[`leg${side}`, smooth(0.08, 0.15, y)], [`foot${side}`, 1 - smooth(0.08, 0.15, y)]]);
  }

  /* ---------- the coat ---------- */
  const radius = table([[0.1, 0.405], [0.24, 0.385], [0.46, 0.37], [0.66, 0.345], [0.87, 0.252], [1.0, 0.27], [1.16, 0.29], [1.27, 0.245], [1.36, 0.175]]);
  const fold = (a: number, y: number) => (0.004 + 0.022 * smooth(0.8, 0.15, y)) * sin(a * 9 + 0.6) + 0.01 * smooth(0.7, 0.2, y) * sin(a * 5 - 1);
  const hang: Sdf = (x, y, z) => (hypot(x - 0.02 * smooth(0.6, 1.2, y), z * 1.06) - radius(clamp(y, 0.1, 1.36)) - fold(atan2(x, z), y)) * 0.8;
  // Buttoned in the middle, gaping at the bottom so Lou can see where he is going.
  const gape = table([[0.11, 0.56], [0.55, 0.52], [0.68, 0.36], [0.8, -0.16], [1.1, -0.16], [1.18, 0.16], [1.32, 0.72]]);
  const khaki = (a: number, y: number, n: number): V3 => tint(tint('#b98a4f', '#dfb473', clamp(0.45 + 0.5 * sin(a * 9 + 0.6) * smooth(0.95, 0.2, y) + (y - 0.5) * 0.35)), '#8f6536', n * 0.14);
  const coatBind = (x: number, y: number, z: number): Array<[string, number]> => {
    const a = 1 - smooth(0.74, 0.96, y);
    const low = (1 - smooth(0.36, 0.76, y)) * 0.95;
    const back = smooth(1.5, 2.5, abs(atan2(x, z)));
    const l = smooth(-0.35, 0.35, x);
    return [['coat', 1 - a], ['coat2', a * (1 - low)], ['coatB', a * low * back], ['coatL', a * low * (1 - back) * l], ['coatR', a * low * (1 - back) * (1 - l)]];
  };
  s.cloth({
    cols: 72, rows: 24, thick: 0.034,
    at: (u, v) => {
      const y = mix(0.12, 1.34, v);
      const g = gape(y);
      const a = g + 0.04 + u * (2 * PI - g * 2);
      // The front laps over itself where it is buttoned.
      const r = radius(y) + 0.02 + fold(a, y) + (g < 0 ? 0.02 * smooth(0.12, 0, u) : 0);
      return [0.02 * smooth(0.6, 1.2, y) + sin(a) * r, y + 0.012 * sin(a * 3) * (1 - v), (cos(a) * r) / 1.06];
    },
    look: { paint: (x, y, z) => (abs(y - 0.18) < 0.012 ? '#8a6234' : khaki(atan2(x, z), y, speck(x, y, z, 48))), surface: [0.8, 0, 0, 0] },
    // Lining nobody was meant to see.
    lining: { paint: () => '#6b2f45', surface: [0.45, 0, 0, 0] },
    bind: coatBind,
  }, both(shell(hang, 0.03), slab([0, 0.735, -0.1], [0.8, 0.6, 0.42], 0.02)));
  s.cloth({
    cols: 48, rows: 3, thick: 0.03, closed: true,
    at: (u, v) => {
      const a = u * 2 * PI;
      const y = mix(0.83, 0.905, v) + 0.012 * sin(a * 2);
      const r = radius(0.87) + 0.052 + fold(a, 0.87);
      return [0.01 + sin(a) * r, y, (cos(a) * r) / 1.06];
    },
    look: { paint: (_x, y) => (abs(y - 0.868) > 0.026 ? '#6d4a26' : '#8d6235'), surface: [0.6, 0, 0, 0] },
    bind: 'coat2',
  });
  s.add(blend(0.02, egg([0.08, 0.872, 0.3], [0.045, 0.045, 0.03]), limb([0.09, 0.86, 0.305], [0.135, 0.71, 0.355], 0.026, 0.03), limb([0.07, 0.86, 0.305], [0.035, 0.75, 0.345], 0.025, 0.029)), [[-0.03, 0.66, 0.24], [0.2, 0.94, 0.41]], 0.014, { paint: () => '#7d5630', surface: [0.6, 0, 0, 0] }, 'belt', true);
  // Epaulettes and a collar turned up against questions.
  s.cloth({
    cols: 36, rows: 5, thick: 0.034,
    at: (u, v) => {
      const a = 0.5 - 0.1 * v + u * (2 * PI - 1.0 + 0.2 * v);
      // Taller at the back, with points at the front, and never quite level.
      const y = 1.27 + v * (0.15 + 0.05 * sin(u * PI) + 0.05 * (smooth(0.12, 0, u) + smooth(0.88, 1, u))) + 0.015 * sin(a);
      const r = 0.2 + 0.1 * v * v + 0.02 * v;
      return [0.03 + sin(a) * r, y, cos(a) * r * 0.97 - 0.005];
    },
    look: { paint: (x, y, z) => khaki(atan2(x, z) * 0.3, y, speck(x, y, z, 48)), surface: [0.8, 0, 0, 0] },
    lining: { paint: () => '#9a6c3a', surface: [0.8, 0, 0, 0] },
    bind: 'coat',
  });
  for (const [x, y] of [[-0.075, 0.99], [0.095, 0.99], [-0.09, 1.09], [0.115, 1.09]] as const) {
    const z = 0.325 - 0.12 * abs(x);
    s.add(egg([x, y, z - 0.028], [0.024, 0.024, 0.014]), [[x - 0.04, y - 0.04, z - 0.07], [x + 0.04, y + 0.04, z + 0.02]], 0.0105, { paint: (px, py) => (hypot(px - x, py - y) < 0.008 ? '#1d1512' : '#4a2f1c'), surface: [0.3, 0, 0, 0] }, 'coat', true);
  }
  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const o = 0.025;
    // Sleeves made for somebody with arms.
    s.cloth({
      cols: 18, rows: 15, thick: 0.032, closed: true, flip: true,
      at: (() => {
        const tube = sleeveAt([[o + 0.17 * k, 1.27, -0.005], [o + 0.27 * k, 1.17, 0], [o + 0.37 * k, 0.97, 0.012], [o + 0.4 * k, 0.8, 0.04], [o + 0.415 * k, 0.6, 0.055]], [0.085, 0.108, 0.096, 0.1, 0.118]);
        return (u: number, v: number): V3 => {
          const [x, y, z] = tube(u, v);
          return [x, y + 0.012 * sin(v * 26) * smooth(0.2, 0.5, v), z];
        };
      })(),
      look: { paint: (x, y, z) => (abs(y - 0.7) < 0.022 ? '#7d5630' : khaki(y * 5 + x, 0.5, speck(x, y, z, 48))), surface: [0.8, 0, 0, 0] },
      lining: { paint: () => '#6b2f45', surface: [0.5, 0, 0, 0] },
      bind: (_x, y) => [[`wing${side}`, smooth(0.86, 1.04, y)], [`wing${side}2`, 1 - smooth(0.86, 1.04, y)]],
    }, (x, y, z) => limb([0.235, 1.2, 0], [0.4, 0.65, 0.05], 0.09)((x - o) * k, y, z));
    s.add(turn(slab([o + 0.215 * k, 1.312, 0], [0.085, 0.014, 0.05], 0.012), [o + 0.215 * k, 1.312, 0], 0, 0, -0.42 * k), k > 0 ? [[0.1, 1.22, -0.08], [0.38, 1.4, 0.08]] : [[-0.33, 1.22, -0.08], [-0.05, 1.4, 0.08]], 0.014, { paint: () => '#9c7340', surface: [0.75, 0, 0, 0] }, 'coat', true);
  }

  /* ---------- the hat, with the player's colour on the band ---------- */
  const hx = 0.035;
  const lift = (f: Sdf): Sdf => turn(f, [hx, 1.74, 0.02], -0.1, 0, 0.1);
  const crown = carve(blend(0.03, (x, y, z) => max(hypot(x - hx, (z - 0.015) * 0.9) - mix(0.198, 0.158, clamp((y - 1.72) / 0.2)), abs(y - 1.82) - 0.1) * 0.9, egg([hx, 1.9, 0.015], [0.158, 0.045, 0.17])), egg([hx, 1.975, 0.02], [0.04, 0.05, 0.16]), 0.04);
  s.cloth({
    cols: 32, rows: 5, thick: 0.03, closed: true, flip: true,
    at: (u, v) => {
      const a = u * 2 * PI;
      const r = mix(0.165, 0.315, v);
      const x = sin(a) * r;
      const z = cos(a) * r * 1.07;
      const y = 1.722 + 0.55 * max(0, abs(x) - 0.12) ** 1.35 - 0.14 * max(0, z - 0.12);
      return [hx + x * 0.995 + (y - 1.74) * 0.1, y + x * 0.1 - z * 0.1, z + 0.03];
    },
    look: { paint: (x, y, z) => tint('#4a3429', '#6b4d3b', 0.35 + speck(x, y, z, 60) * 0.3), surface: [0.92, 0, 0, 0] },
    bind: 'hat',
  });
  s.add(lift(crown), [[-0.24, 1.66, -0.28], [0.32, 2.0, 0.32]], 0.024, { paint: (x, y, z) => tint('#4a3429', '#6b4d3b', clamp((y - 1.7) * 3 + speck(x, y, z, 60) * 0.25)), surface: [0.92, 0, 0, 0] }, 'hat');
  s.cloth({
    cols: 32, rows: 3, thick: 0.028, closed: true,
    at: (u, v) => {
      const a = u * 2 * PI;
      const r = mix(0.204, 0.192, v);
      const [x, y, z] = [sin(a) * r, mix(1.742, 1.798, v), (cos(a) * r) / 0.9];
      return [hx + x + (y - 1.74) * 0.1, y + x * 0.1 - z * 0.1, z + 0.02 - (y - 1.74) * 0.1];
    },
    look: { paint: () => '#ffffff', surface: [0.6, 0, 0, 1] },
    bind: 'hat',
  });
  // And on a pocket square, for people who only ever see the coat.
  s.add(blend(0.01, limb([-0.13, 1.135, 0.275], [-0.155, 1.2, 0.262], 0.022, 0.008), limb([-0.115, 1.135, 0.278], [-0.11, 1.205, 0.27], 0.022, 0.008)), [[-0.2, 1.09, 0.22], [-0.07, 1.24, 0.32]], 0.0115, { paint: () => '#ffffff', surface: [0.7, 0, 0, 1] }, 'coat', true);
  return s.bake(0.95, 0.13);
}
const move2 = (f: Sdf, dx: number): Sdf => (x, y, z) => f(x - dx, y, z);
const bx2 = (a: V3, b: V3): [V3, V3] => [[Math.min(a[0], b[0]), a[1], a[2]], [Math.max(a[0], b[0]), b[1], b[2]]];
