import { abs, blend, clamp, egg, feather, hypot, limb, relief, scallop, type Sdf, sin, smooth, speck, tint, type Look, type V3, vine } from '../sculpt.ts';
import { Sculpture } from '../owl.ts';

/**
 * Kevin: assembled in the dark. One eye is a dinner plate and the other is a
 * button, the beak points at somebody else, and the feathers all left the
 * house in different moods. He is wearing a swimming ring. Nobody has asked.
 */
/** Everything above the neck was modelled at a sensible height and then moved. */
const DX = -0.07;
const UP = 0.4;
const DZ = 0.17;
const high = (p: V3): V3 => [p[0] + DX, p[1] + UP, p[2] + DZ];
function aloft(s: Sculpture) {
  return {
    bone: (n: string, parent: string, at: V3, mass?: number, swing?: number) => s.bone(n, parent, high(at), mass, swing),
    eye: (side: 'L' | 'R', o: Parameters<Sculpture['eye']>[1]) => s.eye(side, { ...o, at: high(o.at) }),
    add: (f: Sdf, box: [V3, V3], cell: number, look: Look, bind: string, ghost?: boolean) => {
      const { paint } = look;
      s.add((x, y, z) => f(x - DX, y - UP, z - DZ), [high(box[0]), high(box[1])], cell, { ...look, paint: (x, y, z) => paint(x - DX, y - UP, z - DZ) }, bind, ghost);
    },
  };
}
export function kevin(): Sculpture {
  const s = new Sculpture();
  const h = aloft(s);
  s.bone('root', null, [0, 0, 0]);
  s.bone('hips', 'root', [0, 0.36, 0], 5, 35);
  s.bone('spine', 'hips', [0.02, 0.6, 0], 4, 35);
  s.bone('chest', 'spine', [-0.02, 0.84, 0], 3, 35);
  s.bone('neck', 'chest', [-0.02, 0.98, 0], 1.5, 70);
  s.bone('neck2', 'neck', [0.01, 1.18, -0.02], 1.5, 70);
  h.bone('head', 'neck2', [-0.05, 1.0, 0.02], 4, 60);
  h.bone('jaw', 'head', [-0.02, 1.05, 0.33]);
  h.bone('tongue', 'jaw', [-0.01, 1.03, 0.36], 0.1, 90);
  h.bone('tuftL', 'head', [0.17, 1.42, 0], 0.2, 100);
  h.bone('tuftR', 'head', [-0.24, 1.36, 0], 0.2, 100);
  h.bone('crest', 'head', [-0.05, 1.46, -0.02], 0.1, 120);
  s.bone('wingL', 'chest', [0.35, 0.86, 0], 0.7, 150);
  s.bone('wingL2', 'wingL', [0.45, 0.66, 0.02], 0.5, 130);
  s.bone('wingR', 'chest', [-0.37, 0.8, 0], 0.7, 150);
  s.bone('wingR2', 'wingR', [-0.48, 0.58, 0.02], 0.5, 130);
  s.bone('legL', 'hips', [0.15, 0.28, 0], 0.8, 90);
  s.bone('footL', 'legL', [0.17, 0.07, 0], 0.4, 60);
  s.bone('legR', 'hips', [-0.13, 0.28, 0], 0.8, 90);
  s.bone('footR', 'legR', [-0.14, 0.07, 0], 0.4, 60);
  s.bone('ring', 'hips', [0, 0.5, 0], 0.4, 35);
  s.bone('tail', 'hips', [0.04, 0.4, -0.32], 0.3, 70);

  const body = blend(0.12, egg([0.02, 0.5, 0], [0.35, 0.27, 0.32]), egg([-0.02, 0.78, 0], [0.33, 0.28, 0.29]), egg(high([-0.05, 1.18, 0]), [0.36, 0.29, 0.32]));
  const neck = vine([[-0.02, 0.92, 0], [0.02, 1.08, -0.05], [0.01, 1.24, 0.0], [-0.09, 1.38, 0.12]], [0.15, 0.1, 0.095, 0.13], 0.04);
  const all = blend(0.07, body, neck);
  // Feathers that disagree. Each has a direction and none of them is the same one.
  const strays: Sdf[] = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399;
    const y = 0.42 + ((i * 0.618) % 1) * 0.98;
    const top = y > 0.98;
    const [dx, dy, dz] = top ? [DX, UP, DZ] : [0, 0, 0];
    const r = top ? 0.35 * Math.sqrt(Math.max(0.08, 1 - ((y - 1.18) / 0.32) ** 2)) : 0.31;
    const [cx, x, z] = [y > 0.98 ? -0.05 : 0, sin(a), Math.cos(a)];
    if (z > 0.35 && y > 0.95) continue;
    const up = 0.09 * sin(i * 4.7);
    strays.push(limb([cx + dx + x * r * 0.9, y + dy, dz + z * r * 0.86], [cx + dx + x * (r + 0.085), y + dy + up - 0.02, dz + z * (r + 0.075)], 0.036, 0.007));
  }
  const face = (x: number, y: number, z: number) => smooth(0.08, 0.2, z - (y > 1.2 ? DZ : 0)) * (1 - smooth(0.2, 0.29, hypot((x - DX + 0.03) * 0.92, y - UP - 1.19)));
  s.model(all);
  s.add(blend(0.022, relief(all, (x, y, z) => 0.02 * scallop(x + 0.03 * sin(y * 14), y + 0.03 * sin(x * 11), z, 0.12, 13) * (1 - face(x, y, z))), ...strays), [[-0.6, 0.2, -0.48], [0.5, 1.96, 0.62]], 0.0345, {
    paint: (x, y, z) => {
      const q = feather(x + 0.03 * sin(y * 14), y + 0.03 * sin(x * 11), z, 0.12, 13);
      let c = tint('#5d7a55', '#a9c67c', clamp(0.4 + q.h * 0.6));
      if (speck(q.id, 2, 9, 0.4) > 0.72) c = tint(c, '#d9a85a', 0.7);
      if (speck(q.id, 7, 1, 0.4) > 0.84) c = tint(c, '#6fb7b0', 0.7);
      return tint(c, '#f0e9bf', face(x, y, z));
    },
    surface: [0.88, 0, 0, 0],
  }, (_x, y) => {
    const a = smooth(0.42, 0.62, y), b = smooth(0.66, 0.86, y), c = smooth(0.96, 1.06, y), d = smooth(1.1, 1.22, y), e = smooth(1.26, 1.36, y);
    return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', b * (1 - c)], ['neck', c * (1 - d)], ['neck2', d * (1 - e)], ['head', e]];
  }, true);
  // One ear up. The other is still thinking about it.
  h.add(vine([[0.14, 1.4, 0], [0.24, 1.58, -0.02], [0.2, 1.72, 0.0], [0.27, 1.76, 0.02]], [0.075, 0.05, 0.03, 0.01], 0.02), [[0.04, 1.3, -0.12], [0.36, 1.82, 0.12]], 0.02, { paint: (_x, y) => tint('#7f9e66', '#d9a85a', smooth(1.55, 1.75, y)), surface: [0.86, 0, 0, 0] }, 'tuftL', true);
  h.add(vine([[-0.24, 1.36, 0], [-0.4, 1.42, 0], [-0.5, 1.33, 0.03], [-0.53, 1.22, 0.05]], [0.07, 0.05, 0.034, 0.01], 0.02), [[-0.6, 1.16, -0.12], [-0.14, 1.5, 0.14]], 0.02, { paint: (x) => tint('#7f9e66', '#d9a85a', smooth(-0.4, -0.54, x)), surface: [0.86, 0, 0, 0] }, 'tuftR', true);
  h.add(blend(0.008, vine([[-0.08, 1.45, 0], [-0.12, 1.58, 0.03], [-0.04, 1.64, 0.06]], [0.03, 0.02, 0.008], 0.01), vine([[-0.03, 1.46, -0.03], [0.02, 1.6, -0.07], [-0.05, 1.66, -0.12]], [0.03, 0.018, 0.007], 0.01), vine([[-0.06, 1.45, -0.05], [-0.15, 1.53, -0.12]], [0.028, 0.008], 0.01)), [[-0.22, 1.38, -0.18], [0.08, 1.7, 0.12]], 0.0145, { paint: () => '#8fb070', surface: [0.86, 0, 0, 0] }, 'crest', true);

  // Eyes. Two of them, technically.
  h.eye('L', { at: [0.115, 1.215, 0.24], r: 0.158, look: [0.18, 0.1, 1], lid: '#93ad6c', glint: 0.18, rings: [[13, '#141018'], [30, '#e8b63a'], [34, '#8a5f17'], [150, '#fffdf0']] });
  h.eye('R', { at: [-0.185, 1.15, 0.262], r: 0.078, look: [-0.3, -0.12, 1], lid: '#93ad6c', glint: 0.26, rings: [[26, '#141018'], [48, '#4fb9c9'], [54, '#1f5f6b'], [150, '#fffdf0']] });
  h.bone('browL', 'head', [0.12, 1.41, 0.24]);
  h.bone('browR', 'head', [-0.19, 1.26, 0.3]);
  h.add(vine([[0.02, 1.4, 0.3], [0.13, 1.44, 0.28], [0.25, 1.4, 0.2]], [0.018, 0.024, 0.01], 0.01), [[-0.02, 1.36, 0.15], [0.29, 1.49, 0.34]], 0.0125, { paint: () => '#3f5239', surface: [0.8, 0, 0, 0] }, 'browL', true);
  h.add(vine([[-0.1, 1.255, 0.34], [-0.18, 1.262, 0.345], [-0.27, 1.23, 0.3]], [0.02, 0.026, 0.01], 0.01), [[-0.31, 1.19, 0.25], [-0.06, 1.31, 0.39]], 0.0125, { paint: () => '#3f5239', surface: [0.8, 0, 0, 0] }, 'browR', true);
  h.add(blend(0.02, egg([-0.03, 1.085, 0.33], [0.06, 0.042, 0.05]), vine([[-0.03, 1.085, 0.35], [-0.07, 1.055, 0.42], [-0.13, 1.0, 0.41]], [0.05, 0.036, 0.01], 0.02)), [[-0.18, 0.96, 0.24], [0.06, 1.15, 0.47]], 0.0145, { paint: (_x, y) => tint('#d27a1f', '#ffba4a', smooth(0.99, 1.1, y)), surface: [0.35, 0, 0, 0] }, 'head', true);
  h.add(limb([-0.02, 1.035, 0.32], [-0.05, 0.995, 0.4], 0.036, 0.018), [[-0.09, 0.95, 0.26], [0.04, 1.09, 0.44]], 0.0125, { paint: () => '#ab6218', surface: [0.4, 0, 0, 0] }, 'jaw', true);
  h.add(vine([[-0.01, 1.025, 0.37], [0.02, 0.985, 0.43], [0.045, 0.915, 0.435]], [0.024, 0.03, 0.026], 0.01), [[-0.05, 0.87, 0.32], [0.09, 1.06, 0.48]], 0.0115, { paint: () => '#ff7d95', surface: [0.25, 0, 0, 0] }, 'tongue', true);

  // The ring. The player's colour, inflated by somebody with doubts.
  const ringAt = (x: number, y: number, z: number) => {
    const yy = y - 0.5 - 0.09 * x + 0.03 * z;
    return hypot(hypot(x, z * 1.04) - 0.43, yy) - 0.115 - 0.004 * sin(Math.atan2(x, z) * 24) * smooth(0.05, 0.1, abs(yy));
  };
  s.add(ringAt, [[-0.59, 0.32, -0.58], [0.59, 0.68, 0.58]], 0.03, {
    paint: (x, _y, z) => (sin(Math.atan2(x, z) * 4 + 0.6) > 0.55 ? '#fff7ea' : '#ece8f4'),
    surface: (x, _y, z) => [0.16, 0, 0, sin(Math.atan2(x, z) * 4 + 0.6) > 0.55 ? 0 : 1],
  }, 'ring');
  s.add(limb([0.36, 0.57, 0.3], [0.41, 0.66, 0.34], 0.025, 0.03), [[0.3, 0.53, 0.24], [0.46, 0.71, 0.4]], 0.0125, { paint: () => '#fff7ea', surface: [0.3, 0, 0, 0] }, 'ring', true);

  for (const side of ['L', 'R'] as const) {
    const k = side === 'L' ? 1 : -1;
    const [sy, ex] = side === 'L' ? [0.88, 0.43] : [0.82, 0.46];
    const wing = blend(0.025, limb([0.33 * k, sy, 0], [ex * k, sy - 0.24, 0.02], 0.09, 0.08), ...[0, 1, 2, 3].map((i) => limb([ex * k, sy - 0.22, 0.05 - i * 0.03], [(ex + 0.03 + 0.05 * sin(i * 5 + k)) * k, sy - 0.4 - 0.06 * (i % 2), 0.12 - i * 0.075], 0.045, 0.014)));
    s.add(relief(wing, (x, y, z) => 0.009 * scallop(x, y, z, 0.08, 9)), k > 0 ? [[0.18, 0.36, -0.2], [0.62, 1.02, 0.24]] : [[-0.64, 0.3, -0.2], [-0.2, 0.96, 0.24]], 0.024, { paint: (_x, y) => tint('#c9a55e', '#7f9e66', smooth(sy - 0.38, sy - 0.12, y)), surface: [0.86, 0, 0, 0] }, (_x, y) => [[`wing${side}`, smooth(sy - 0.26, sy - 0.12, y)], [`wing${side}2`, 1 - smooth(sy - 0.26, sy - 0.12, y)]], true);
    const fx = side === 'L' ? 0.17 : -0.14;
    // One sock. It was a good sock.
    const toe = side === 'L' ? 0.5 : -0.25;
    const leg = blend(0.02, limb([fx * 0.9, 0.3, 0], [fx, 0.07, 0.01], 0.04, 0.032), ...[-0.055, 0, 0.055].map((d) => limb([fx + d * 0.4, 0.04, 0.04], [fx + d * 1.3 + toe * 0.1, 0.028, 0.18], 0.034, 0.024)), limb([fx, 0.04, 0], [fx - toe * 0.04, 0.026, -0.08], 0.03, 0.016));
    s.add(leg, [[fx - 0.17, 0, -0.12], [fx + 0.17, 0.38, 0.25]], 0.018, { paint: (_x, y) => (side === 'R' && y < 0.2 && y > 0.045 ? (sin(y * 120) > 0 ? '#ff6f91' : '#fff3d6') : '#e8953a'), surface: [0.6, 0, 0, 0] }, (_x, y) => [[`leg${side}`, smooth(0.06, 0.13, y)], [`foot${side}`, 1 - smooth(0.06, 0.13, y)]], true);
  }
  s.add(blend(0.02, limb([0.03, 0.42, -0.3], [0.1, 0.52, -0.5], 0.06, 0.02), limb([0.03, 0.4, -0.3], [-0.06, 0.36, -0.52], 0.06, 0.018), limb([0.05, 0.38, -0.3], [0.16, 0.3, -0.46], 0.05, 0.015)), [[-0.14, 0.24, -0.58], [0.24, 0.6, -0.2]], 0.021, { paint: () => '#87a868', surface: [0.86, 0, 0, 0] }, 'tail', true);
  return s.bake(1, 0.13);
}
