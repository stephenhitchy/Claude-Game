import { Caster, occlude } from './bake.ts';
import { barrel } from './beasts.ts';
import { FAME } from './fame.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL, wreck } from './kit.ts';
import { abs, atan2, ball, blend, both, clamp, cos, egg, floor, type Geo, hypot, join, limb, max, min, mirror, mix, PI, relief, type Sdf, sin, smooth, speck, tint, type V3, vine } from './sculpt.ts';

/**
 * Everything on the street that can be picked up, thrown, broken or landed
 * on. One node per kind, named as in `THINGS`; `_x` is what is left after it
 * breaks. The origin is the middle of the footprint, on the ground.
 *
 * Weapons are held at the origin and point up +Y.
 */
const INK = '#1a1f3d';
const RUBBER = '#23233a';

function wheel(k: Kit, x: number, z: number, r: number, side: 1 | -1): void {
  k.at([x, r, z], () => {
    k.turned(0, -0.08, 0, [[0.02, 0], [r * 0.82, 0], [r, 0.035], [r, 0.125], [r * 0.82, 0.16], [r * 0.6, 0.15], [r * 0.55, 0.115]], { col: RUBBER, seg: 18 });
    k.turned(0, 0.03, 0, [[r * 0.56, 0], [r * 0.52, 0.045], [r * 0.24, 0.075], [r * 0.18, 0.1], [0, 0.105]], { col: '#c9d2f2', surf: [0.3, 0.8, 0, 0], seg: 14 });
  }, { rx: (side * PI) / 2 });
}

/** A stubby three-box car, all bumper and optimism. Nose toward +x. */
function car(k: Kit, body: string, dark: string, taxi: boolean): void {
  const paint: Col = (_x, y) => tint(body, dark, 1 - smooth(0.2, 0.62, y));
  // Parked cars are built in primer and painted by the game. The taxi is always the taxi.
  const S: [number, number, number, number] = [0.22, 0.12, 0, taxi ? 0 : 1];
  k.box(0, 0.19, 0, 2.4, 0.43, 1.12, { col: paint, r: 0.14, div: 0.3, surf: S });
  k.clay(both(egg([-0.1, 0.6, 0], [0.82, 0.52, 0.56]), (_x, y) => max(0.55 - y, y - 0.99)), [[-1, 0.5, -0.62], [0.8, 1.05, 0.62]], 0.05, { col: (_x, y) => tint('#20274f', '#5a72c4', smooth(0.6, 1, y)), surf: [0.08, 0.1, 0, 0] });
  // A roof like a biscuit lid: one clean edge, sat on the glass.
  k.box(-0.1, 0.94, 0, 1.3, 0.13, 0.9, { col: body, r: 0.06, div: 0.3, surf: S });
  for (const [x, w] of [[-0.12, 0.07], [0.6, 0.05], [-0.82, 0.05]] as const) for (const s of [-1, 1]) k.tube([[x, 0.58, s * (abs(x) > 0.3 ? 0.42 : 0.555)], [x * 0.75 - 0.02, 1.02, s * 0.36]], w * 0.5, { col: body, surf: S, seg: 6 });
  k.box(0.92, 0.57, 0, 0.5, 0.07, 0.94, { col: paint, r: 0.035, surf: S, div: 0.3 });
  for (const s of [-1, 1]) {
    k.box(s * 1.2, 0.2, 0, 0.12, 0.14, 1.16, { col: '#c9d2f2', r: 0.05, surf: [0.25, 0.85, 0, 0] });
    for (const t of [-1, 1]) {
      k.at([s * 1.225, 0.45, t * 0.38], () => k.turned(0, 0, 0, [[0, 0.04], [0.1, 0.03], [0.115, 0], [0.12, -0.03]], { col: s > 0 ? '#fff3cf' : '#ff5a4a', surf: lit(s > 0 ? 0.75 : 0.5), seg: 14 }), { rz: (-s * PI) / 2 });
      wheel(k, s * 0.72, t * 0.5, 0.26, t as 1 | -1);
    }
    k.tube([[0.25, 0.44, s * 0.575], [0.42, 0.44, s * 0.575]], 0.02, { col: '#dfe6ff', surf: METAL });
  }
  k.box(1.21, 0.37, 0, 0.03, 0.13, 0.36, { col: INK, r: 0.01 });
  if (!taxi) return void k.box(-1.235, 0.36, 0, 0.03, 0.12, 0.34, { col: '#f3ead7', r: 0.01 });
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) k.box(-0.85 + i * 0.13, 0.38 + j * 0.062, s * 0.562, 0.128, 0.06, 0.02, { col: INK, r: 0 });
  k.box(-0.1, 1.12, 0, 0.3, 0.17, 0.56, { col: '#fff3cf', r: 0.05, surf: lit(0.55) });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(-0.1 + s * 0.152, 1.17, -0.16 + i * 0.16, 0.012, 0.075, 0.09, { col: INK, r: 0 });
}

const owlFace = (s: number): Sdf => {
  const eyes = mirror((x, y, z) => hypot(hypot(x - 0.36 * s, y - 0.12 * s) - 0.2 * s, z) - 0.055 * s);
  const pupils = mirror(ball([0.36 * s, 0.12 * s, 0], 0.075 * s));
  const beak = limb([0, -0.06 * s, 0], [0, -0.26 * s, 0], 0.075 * s, 0.02 * s);
  const ears = mirror(vine([[0.2 * s, 0.42 * s, 0], [0.46 * s, 0.5 * s, 0], [0.62 * s, 0.72 * s, 0]], [0.055 * s, 0.05 * s, 0.02 * s], 0.02));
  const chin = mirror(vine([[0.62 * s, -0.16 * s, 0], [0.42 * s, -0.5 * s, 0], [0, -0.64 * s, 0]], [0.03 * s, 0.045 * s, 0.045 * s], 0.02));
  return join(eyes, pupils, beak, ears, chin);
};
/** A token stands on its edge, faces along z, owl on both sides. */
function coin(R: number, T: number, face: Sdf, rim: number): Sdf {
  return (x, y, z) => {
    const r = hypot(x, y);
    const az = abs(z);
    const body = max(r - R, az - T);
    const dish = max(r - (R - rim), -(az - T + 0.016));
    const bevel = (r + az - R - T + 0.03) * 0.707;
    const base = max(max(body, -dish - 0), bevel);
    const f = face(x, y, az - T + 0.012);
    return min(base, max(f, r - R + rim));
  };
}

const PIECES: Record<string, (k: Kit) => void> = {
  truck(k) {
    const cream: Col = (x, y, z) => tint('#efe4cf', '#c9b9b4', 0.5 * (1 - smooth(0.3, 0.9, y)) + 0.08 * speck(x, y, z, 6));
    k.box(-0.55, 0.3, 0, 3.02, 1.62, 1.74, { col: cream, r: 0.13, div: 0.32, surf: [0.4, 0, 0, 0] });
    k.box(-0.55, 0.3, 0, 3.06, 0.26, 1.78, { col: '#c63a2e', r: 0.06, div: 0.4, surf: [0.4, 0, 0, 0] });
    k.box(-0.55, 1.9, 0, 0.72, 0.13, 0.7, { col: '#b9c2ea', r: 0.04 });
    k.post(0.4, 1.9, -0.4, 0.09, 0.09, 0.28, { col: '#8b95c8', surf: METAL, seg: 10 });
    k.turned(0.4, 2.17, -0.4, [[0.15, 0], [0.15, 0.02], [0, 0.1]], { col: '#8b95c8', surf: METAL, seg: 10 });
    // Cab.
    k.box(1.5, 0.3, 0, 1.12, 0.62, 1.6, { col: '#d2402f', r: 0.12, div: 0.3, surf: [0.3, 0, 0, 0] });
    k.clay(both(egg([1.3, 0.85, 0], [0.72, 0.68, 0.82]), (_x, y) => max(0.82 - y, y - 1.4)), [[0.9, 0.75, -0.85], [2.05, 1.46, 0.85]], 0.068, { col: (_x, y) => tint('#20274f', '#5a72c4', smooth(0.9, 1.4, y)), surf: [0.08, 0.1, 0, 0] });
    k.box(1.32, 1.35, 0, 1.02, 0.14, 1.2, { col: '#d2402f', r: 0.065, div: 0.3, surf: [0.3, 0, 0, 0] });
    k.box(2.05, 0.28, 0, 0.12, 0.15, 1.64, { col: '#c9d2f2', r: 0.05, surf: METAL });
    for (const s of [-1, 1]) {
      k.at([2.1, 0.62, s * 0.55], () => k.turned(0, 0, 0, [[0, 0.04], [0.11, 0.03], [0.125, 0]], { col: '#fff3cf', surf: lit(0.7), seg: 14 }), { rz: -PI / 2 });
      for (const x of [-1.5, 0.35, 1.45]) wheel(k, x, s * 0.78, 0.31, s as 1 | -1);
    }
    // Hatch: lights on, somebody's shift is not over.
    k.box(-0.9, 0.95, 0.86, 1.56, 0.68, 0.06, { col: '#7e2b26', r: 0.03 });
    k.box(-0.9, 1.0, 0.89, 1.42, 0.58, 0.03, { col: (_x, y) => tint('#ffb45a', '#fff0c4', smooth(1, 1.5, y)), r: 0, surf: lit(0.4) });
    k.box(-0.9, 0.9, 1.0, 1.66, 0.05, 0.28, { col: '#f3ead7', r: 0.02 });
    for (let i = 0; i < 8; i++) {
      const x = -1.6 + i * 0.2;
      k.at([x, 1.78, 0.88], () => k.box(0, 0, 0.26, 0.19, 0.025, 0.54, { col: i % 2 ? '#fff1dc' : '#c93a2c', r: 0.006 }), { rx: 0.5 });
    }
    for (let i = 0; i < 3; i++) k.post(-1.35 + i * 0.16, 0.95, 1.04, 0.035, 0.03, 0.13 + (i % 2) * 0.03, { col: ['#e2483d', '#f2c33e', '#7bbf5a'][i]!, seg: 8, surf: GLOSS });
    k.at([0.45, 1.2, 0.885], () => k.clay(both(limb([0, 0.2, 0], [0, -0.26, 0], 0.26, 0.02), (_x, _y, z) => abs(z) - 0.03), [[-0.32, -0.32, -0.05], [0.32, 0.5, 0.05]], 0.032, { col: (x, y) => (y > 0.2 ? '#c98a4b' : hypot(x, y - 0.1) < 0.06 || hypot(x - 0.09, y + 0.06) < 0.05 ? '#c9402f' : '#ffc75a') }));
  },
  dumpster(k) {
    const green: Col = (x, y, z) => tint('#2f7f5f', '#1c4a48', 0.7 * (1 - smooth(0.05, 0.7, y)) + 0.15 * speck(x, y, z, 7));
    for (const [x, z, w, d] of [[0, 0.54, 2, 0.09], [0, -0.54, 2, 0.09], [0.96, 0, 0.09, 1.1], [-0.96, 0, 0.09, 1.1]] as const) k.box(x, 0.12, z, w, 0.84, d, { col: green, r: 0.03, div: 0.26, surf: [0.55, 0.1, 0, 0] });
    k.box(0, 0.12, 0, 1.9, 0.08, 1.05, { col: '#16263a', r: 0 });
    for (let i = -3; i <= 3; i++) k.box(i * 0.28, 0.16, 0.595, 0.07, 0.72, 0.05, { col: green, r: 0.02 });
    for (const [x, z, w, d] of [[0, 0.56, 2.1, 0.1], [0, -0.56, 2.1, 0.1], [1.0, 0, 0.1, 1.2], [-1.0, 0, 0.1, 1.2]] as const) k.box(x, 0.93, z, w, 0.08, d, { col: '#58b587', r: 0.03 });
    k.at([0, 1.0, -0.58], () => {
      k.box(-0.51, 0, 0.55, 0.98, 0.05, 1.08, { col: '#38936e', r: 0.02, div: 0.3 });
      k.box(0.51, 0, 0.55, 0.98, 0.05, 1.08, { col: '#38936e', r: 0.02, div: 0.3 });
    }, { rx: -1.15 });
    for (const [x, z, r, c] of [[-0.5, 0.05, 0.36, '#3a3357'], [0.15, -0.1, 0.4, '#2f2b4c'], [0.62, 0.12, 0.3, '#443a63']] as const) k.clay(relief(egg([x, 0.72, z], [r, r * 0.82, r * 0.9]), (a, b, c2) => 0.02 * sin(a * 21) * sin(b * 17 + c2 * 19)), [[x - 0.5, 0.35, z - 0.5], [x + 0.5, 1.15, z + 0.5]], 0.075, { col: c, surf: [0.25, 0, 0, 0] });
    for (const x of [-0.85, 0.85]) for (const z of [-0.42, 0.42]) k.post(x, 0, z, 0.07, 0.07, 0.13, { col: RUBBER, seg: 8 });
  },
  planter(k) {
    for (const z of [0.4, -0.4]) for (let i = 0; i < 2; i++) k.box(0, 0.03 + i * 0.22, z, 2, 0.205, 0.1, { col: (x, y) => tint('#a86a48', '#7a4738', 0.6 * speck(x, i, z, 5) + 0.2 * (1 - smooth(0, 0.3, y))), r: 0.03, div: 0.28 });
    for (const x of [0.95, -0.95]) for (let i = 0; i < 2; i++) k.box(x, 0.03 + i * 0.22, 0, 0.1, 0.205, 0.72, { col: '#935a40', r: 0.03, div: 0.28 });
    for (const x of [0.95, -0.95]) for (const z of [0.4, -0.4]) k.box(x, 0, z, 0.14, 0.52, 0.14, { col: '#6d3f36', r: 0.03 });
    k.box(0, 0.05, 0, 1.84, 0.36, 0.74, { col: '#3b2434', r: 0, div: 0.3 });
    const bush = (x: number, y: number, z: number, r: number, c: string): void => void k.clay(relief(egg([x, y, z], [r, r * 0.92, r * 0.9]), (a, b, c2) => 0.045 * abs(sin(a * 14 + b * 5) * sin(b * 15) * sin(c2 * 14 + a * 3))), [[x - r - 0.08, y - r, z - r - 0.08], [x + r + 0.08, y + r + 0.05, z + r + 0.08]], 0.059, { col: (a, b, c2, _nx, ny) => tint(c, '#d2ff9a', 0.32 * smooth(0, 1, ny) + 0.15 * speck(a, b, c2, 12)), surf: [0.8, 0, 0, 0] });
    bush(-0.58, 0.62, 0, 0.36, '#2f8a63');
    bush(0.05, 0.72, 0.02, 0.42, '#3a9a68');
    bush(0.62, 0.6, -0.02, 0.35, '#2c7d62');
    for (const [x, y, z] of [[-0.7, 0.9, 0.2], [-0.35, 0.85, 0.28], [0.1, 1.05, 0.25], [0.32, 0.8, 0.35], [0.7, 0.86, 0.2], [0.5, 0.95, -0.1]] as const) {
      for (let i = 0; i < 5; i++) k.clay(egg([x + 0.05 * sin((i / 5) * 2 * PI), y + 0.05 * cos((i / 5) * 2 * PI), z], [0.035, 0.035, 0.022]), [[x - 0.1, y - 0.1, z - 0.04], [x + 0.1, y + 0.1, z + 0.04]], 0.03, { col: '#ff9ec2' });
      k.clay(ball([x, y, z + 0.02], 0.028), [[x - 0.04, y - 0.04, z - 0.03], [x + 0.04, y + 0.04, z + 0.06]], 0.025, { col: '#ffd76b' });
    }
  },
  newsstand(k) {
    k.box(0, 0, 0, 1.22, 1.24, 1.2, { col: (_x, y) => tint('#2b7f74', '#1c4c56', 0.8 * (1 - smooth(0, 0.7, y))), r: 0.04, div: 0.26 });
    k.box(0, 0.68, 0.6, 1.0, 0.48, 0.04, { col: (_x, y) => tint('#ffbe62', '#fff1c4', smooth(0.7, 1.1, y)), r: 0.01, surf: lit(0.36) });
    k.box(0, 0.6, 0.72, 1.12, 0.05, 0.28, { col: '#e8c27a', r: 0.015 });
    ['#e2483d', '#f2c33e', '#5fb8ff', '#ff9ec2'].forEach((c, i) => {
      k.at([-0.39 + i * 0.26, 0.24, 0.63], () => {
        k.box(0, 0, 0, 0.21, 0.29, 0.03, { col: c, r: 0.008 });
        k.box(0, 0.19, 0.018, 0.17, 0.05, 0.008, { col: '#ffffff', r: 0 });
      }, { rx: -0.16 });
      k.box(-0.39 + i * 0.26, 0.65, 0.7, 0.2, 0.06 + (i % 3) * 0.025, 0.2, { col: tint(c, '#f3ead7', 0.55), r: 0.01 });
    });
    for (let i = 0; i < 7; i++) k.at([-0.6 + i * 0.2, 1.52, -0.02], () => k.box(0, 0, 0.42, 0.195, 0.035, 0.9, { col: i % 2 ? '#fff1dc' : '#e8a83a', r: 0.01 }), { rx: 0.42 });
    k.at([0, 1.52, 0], () => k.box(0, 0, -0.32, 1.4, 0.05, 0.72, { col: '#e8a83a', r: 0.02 }), { rx: -0.28 });
    k.box(0, 1.5, 0, 0.9, 0.2, 0.06, { col: '#1c4c56', r: 0.02 });
    k.neon('NOTES', -0.36, 1.53, 0.05, 0.13, '#ffe2a0', 0.011, 0.8);
  },
  bench(k) {
    for (const x of [-0.82, 0.82]) {
      k.tube([[x, 0.02, 0.32], [x, 0.36, 0.3], [x, 0.4, 0.24]], 0.035, { col: '#333b70', surf: METAL, seg: 8 });
      k.tube([[x, 0.02, -0.3], [x, 0.4, -0.24], [x, 0.82, -0.38]], 0.035, { col: '#333b70', surf: METAL, seg: 8 });
      k.tube([[x, 0.36, 0.3], [x, 0.4, -0.24]], 0.03, { col: '#333b70', surf: METAL, seg: 8 });
      k.tube([[x, 0.6, -0.31], [x, 0.63, 0.1], [x, 0.58, 0.28], [x, 0.4, 0.3]], 0.026, { col: '#333b70', surf: METAL, seg: 8 });
    }
    const plank = (y: number, z: number, rx: number, i: number) => k.at([0, y, z], () => k.box(0, 0, 0, 2.16, 0.055, 0.15, { col: (x) => tint('#c98a50', '#9a5f3c', 0.7 * speck(x, i, 3, 3.2)), r: 0.02, div: 0.3, surf: [0.55, 0, 0, 0] }), { rx });
    for (let i = 0; i < 4; i++) plank(0.42, 0.27 - i * 0.17, 0.03, i);
    for (let i = 0; i < 3; i++) plank(0.52 + i * 0.15, -0.27 - i * 0.045, PI / 2 - 0.3, i + 5);
  },
  car: (k) => car(k, '#f4f0f6', '#8d86a8', false),
  taxi: (k) => car(k, '#ffbe2e', '#c4761c', true),
  vending(k) {
    k.box(0, 0.04, 0, 0.94, 1.76, 0.78, { col: (_x, y) => tint('#d5305a', '#7d1c48', 0.75 * (1 - smooth(0.05, 1, y))), r: 0.06, div: 0.28, surf: [0.32, 0, 0, 0] });
    k.box(0, 0, 0, 0.86, 0.05, 0.7, { col: INK, r: 0 });
    k.box(-0.1, 0.62, 0.385, 0.62, 1.0, 0.04, { col: '#241a4a', r: 0.02 });
    k.box(-0.1, 0.65, 0.4, 0.56, 0.94, 0.03, { col: (_x, y) => tint('#bfe9ff', '#ffffff', smooth(0.7, 1.5, y)), r: 0, surf: lit(0.3) });
    const cans = ['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) k.post(-0.31 + c * 0.14, 0.68 + r * 0.23, 0.44, 0.05, 0.05, 0.15, { col: cans[(r * 3 + c) % 4]!, surf: [0.25, 0.4, 0.06, 0], seg: 8 });
    k.box(0.35, 1.2, 0.4, 0.14, 0.2, 0.03, { col: '#1b2148', r: 0.01 });
    k.box(0.35, 1.31, 0.42, 0.1, 0.06, 0.01, { col: '#6ff2cf', r: 0, surf: lit(0.7) });
    for (let i = 0; i < 6; i++) k.box(0.32 + (i % 2) * 0.06, 1.02 + floor(i / 2) * 0.055, 0.41, 0.04, 0.035, 0.02, { col: '#dfe6ff', r: 0.005 });
    k.box(-0.1, 0.24, 0.39, 0.6, 0.22, 0.04, { col: '#150f30', r: 0.02 });
    k.box(0, 1.66, 0.385, 0.84, 0.1, 0.03, { col: '#ffe2a0', r: 0.01, surf: lit(0.5) });
  },
  // Each street's own machines. All of them face +z.
  /** The one with the claw in it. It has been let out. */
  cabinet(k) {
    const side: Col = (_x, y) => tint('#3f63d8', '#22317c', 0.7 * (1 - smooth(0, 0.8, y)));
    k.box(0, 0.04, 0, 0.88, 0.82, 0.9, { col: side, r: 0.05, div: 0.3, surf: [0.3, 0, 0, 0] });
    k.box(0, 0, 0, 0.8, 0.05, 0.82, { col: INK, r: 0 });
    // Glass on three sides, and everything you will never win.
    k.box(0, 0.86, -0.41, 0.86, 0.82, 0.05, { col: '#5a46b8', r: 0.01, surf: lit(0.35) });
    for (const x of [-0.41, 0.41]) for (const z of [-0.4, 0.4]) k.box(x, 0.86, z, 0.06, 0.82, 0.06, { col: '#ffd45c', r: 0.015, surf: METAL });
    for (const [x, y, z, r, c] of [[-0.24, 0.98, 0.1, 0.16, '#ff8ab8'], [0.06, 0.96, 0.18, 0.15, '#ffd45c'], [0.27, 0.99, -0.02, 0.16, '#6ff2cf'], [-0.08, 1.02, -0.14, 0.18, '#8fb8ff'], [0.16, 1.14, 0.08, 0.13, '#ff7a5c'], [-0.22, 1.18, -0.06, 0.12, '#c9a2ff']] as const) {
      k.clay(blend(0.03, ball([x, y, z], r), ball([x - r * 0.6, y + r * 0.8, z], r * 0.34), ball([x + r * 0.6, y + r * 0.8, z], r * 0.34)), [[x - r * 1.3, y - r * 1.1, z - r * 1.1], [x + r * 1.3, y + r * 1.5, z + r * 1.1]], 0.05, { col: c, surf: [0.9, 0, 0.08, 0] });
      for (const e of [-1, 1]) k.clay(ball([x + e * r * 0.32, y + r * 0.18, z + r * 0.92], r * 0.13), [[x + e * r * 0.32 - 0.04, y - 0.02, z + r * 0.7], [x + e * r * 0.32 + 0.04, y + 0.09, z + r * 1.1]], 0.022, { col: INK, surf: GLOSS });
    }
    k.tube([[0.02, 1.66, 0], [0.02, 1.48, 0]], 0.02, { col: '#dfe6ff', surf: METAL });
    k.box(0, 1.68, 0, 0.9, 0.24, 0.92, { col: '#ff4f9a', r: 0.05, div: 0.3, surf: lit(0.5) });
    k.neon('CLAW', -0.33, 1.72, 0.475, 0.15, '#fff3cf', 0.016, 0.95, 0.9);
    // A panel to lean on, a stick, and a button that has been pressed too hard for years.
    k.at([0, 0.86, 0.5], () => k.box(0, -0.04, 0, 0.8, 0.07, 0.26, { col: '#1b2148', r: 0.02 }), { rx: 0.3 });
    k.tube([[-0.2, 0.86, 0.5], [-0.18, 1, 0.53]], 0.018, { col: '#dfe6ff', surf: METAL });
    k.clay(ball([-0.18, 1.02, 0.53], 0.05), [[-0.25, 0.95, 0.46], [-0.11, 1.09, 0.6]], 0.03, { col: '#ff3b4e', surf: GLOSS });
    k.post(0.18, 0.86, 0.52, 0.06, 0.055, 0.05, { col: '#ffd45c', surf: lit(0.5), seg: 12 });
    k.box(0.12, 0.2, 0.455, 0.44, 0.34, 0.02, { col: '#0d1030', r: 0.02 });
    for (let i = 0; i < 5; i++) k.box(-0.34 + i * 0.17, 0.66, 0.458, 0.08, 0.08, 0.012, { col: i % 2 ? '#ffd45c' : '#6ff2cf', r: 0, surf: lit(0.5) });
  },
  slots(k) {
    const red: Col = (_x, y) => tint('#c8213f', '#6a1030', 0.75 * (1 - smooth(0, 1.4, y)));
    k.box(0, 0.05, 0, 1.62, 2.02, 0.8, { col: red, r: 0.1, div: 0.3, surf: [0.25, 0.1, 0, 0] });
    k.box(0, 0, 0, 1.5, 0.06, 0.72, { col: INK, r: 0 });
    for (const x of [-0.8, 0.8]) k.box(x, 0.1, 0.34, 0.08, 1.9, 0.12, { col: '#ffcf4a', r: 0.03, surf: GOLD });
    // Three reels, not one of them on your side.
    k.box(0, 1.02, 0.39, 1.36, 0.66, 0.05, { col: '#ffcf4a', r: 0.03, surf: GOLD });
    for (let i = 0; i < 3; i++) {
      const x = -0.42 + i * 0.42;
      k.box(x, 1.08, 0.41, 0.37, 0.54, 0.05, { col: (_x, y) => tint('#fffbe8', '#b9a9c8', smooth(0.16, 0.3, abs(y - 1.35))), r: 0.01, surf: lit(0.35) });
      if (i === 1) k.clay(blend(0.04, egg([x, 1.3, 0.47], [0.12, 0.08, 0.05]), ball([x + 0.07, 1.42, 0.47], 0.06), egg([x + 0.14, 1.41, 0.48], [0.05, 0.02, 0.03])), [[x - 0.16, 1.2, 0.4], [x + 0.2, 1.5, 0.55]], 0.03, { col: (a) => (a > x + 0.125 ? '#ff7a2c' : '#ffd23f'), surf: [0.3, 0, 0.12, 0] });
      else for (const [a, b, c, d] of [[-0.09, 1.45, 0.09, 1.45], [0.09, 1.45, -0.02, 1.2]] as const) k.tube([[x + a, b, 0.47], [x + c, d, 0.47]], 0.03, { col: '#e8203c', surf: lit(0.3), seg: 6 });
    }
    k.box(0, 0.62, 0.42, 1.2, 0.2, 0.18, { col: '#ffcf4a', r: 0.05, surf: GOLD });
    k.box(0, 0.7, 0.5, 1, 0.12, 0.08, { col: '#1a0a1e', r: 0.02 });
    for (let i = 0; i < 9; i++) k.post(-0.42 + i * 0.105, 0.68 + (i % 3) * 0.02, 0.5, 0.055, 0.055, 0.02, { col: '#ffd45c', surf: GOLD, seg: 10 });
    for (let i = 0; i < 4; i++) k.post(-0.45 + i * 0.3, 0.9, 0.42, 0.07, 0.06, 0.05, { col: ['#6ff2cf', '#ffd45c', '#ff5fa8', '#8fb8ff'][i]!, surf: lit(0.6), seg: 12 });
    // The arm. People have dislocated things.
    k.tube([[0.84, 0.95, 0.05], [0.96, 0.98, 0.08], [0.98, 1.6, 0.14]], 0.045, { col: '#dfe6ff', surf: METAL });
    k.clay(ball([0.98, 1.68, 0.14], 0.12), [[0.84, 1.54, 0], [1.12, 1.82, 0.28]], 0.05, { col: '#ff2d4a', surf: GLOSS });
    // And a sunrise on top, with a word nobody has seen it mean.
    k.clay(both(egg([0, 2.0, 0], [0.8, 0.58, 0.3]), (_x, y) => 2.02 - y), [[-0.84, 1.98, -0.34], [0.84, 2.62, 0.34]], 0.07, { col: (x, y) => tint('#ff9d2e', '#ffd45c', smooth(2.0, 2.5, y) * (floor(atan2(y - 1.9, x) * 5) % 2 ? 1 : 0.3)), surf: lit(0.28) });
    k.neon('LUCKY', -0.52, 2.1, 0.32, 0.27, '#fff3cf', 0.024, 0.95, 0.95);
  },
  speaker(k) {
    k.box(0, 0.02, 0, 1.08, 1.96, 1.06, { col: (_x, y) => tint('#2a2550', '#15122e', 1 - smooth(0, 1, y)), r: 0.07, div: 0.4, surf: [0.8, 0, 0, 0] });
    const cone = (y: number, r: number) => k.at([0, y, 0.52], () => {
      k.turned(0, 0, 0, [[r * 1.12, 0], [r * 1.12, 0.04], [r, 0.05], [r * 0.9, 0.01], [r * 0.34, -0.12], [r * 0.3, -0.06], [0, -0.03]], { col: (x, _y, z) => tint('#3d3870', '#0f0d24', smooth(r * 0.95, r * 0.3, hypot(x, z))), seg: 26, surf: [0.6, 0, 0, 0] });
      k.turned(0, 0.052, 0, [[r * 1.1, 0], [r * 1.02, 0.012]], { col: '#ff5fa8', surf: lit(0.8), seg: 26 });
    }, { rx: PI / 2 });
    cone(0.62, 0.4);
    cone(1.5, 0.25);
    for (const s of [-1, 1]) for (const y of [0.09, 1.9]) k.box(s * 0.5, y, 0.5, 0.12, 0.1, 0.1, { col: '#8f97c8', r: 0.03, surf: METAL });
  },
  ticket(k) {
    k.box(0, 0, 0, 0.64, 0.08, 0.54, { col: '#2b3158', r: 0.02 });
    k.box(0, 0.06, 0, 0.56, 1.16, 0.44, { col: (_x, y) => tint('#ffc233', '#a96a1c', 0.7 * (1 - smooth(0, 0.6, y))), r: 0.06, div: 0.3, surf: [0.3, 0, 0, 0] });
    k.box(0, 0.8, 0.215, 0.4, 0.24, 0.03, { col: '#10204a', r: 0.02 });
    k.box(0, 0.83, 0.228, 0.34, 0.18, 0.015, { col: '#6ff2cf', r: 0, surf: lit(0.55) });
    k.post(0, 0.56, 0.2, 0.1, 0.09, 0.05, { col: '#e8203c', surf: lit(0.35), seg: 16 });
    k.box(0, 0.34, 0.215, 0.3, 0.06, 0.03, { col: INK, r: 0.01 });
    k.at([0.02, 0.36, 0.25], () => k.box(0, -0.2, 0, 0.2, 0.2, 0.012, { col: '#fffbe8', r: 0 }), { rx: -0.35 });
    k.at([0, 1.36, 0], () => {
      k.box(0, -0.18, 0, 0.44, 0.44, 0.1, { col: '#2f6fe8', r: 0.06, surf: lit(0.3) });
      k.neon('P', -0.08, -0.12, 0.06, 0.3, '#ffffff', 0.032, 0.95, 1);
      k.neon('P', -0.08, -0.12, -0.06, 0.3, '#ffffff', 0.032, 0.95, 1);
    });
  },
  /** Hangs from its middle: the cable is up, the business end is down. */
  claw(k) {
    k.turned(0, 0, 0, [[0, 0], [0.3, 0], [0.36, 0.08], [0.36, 0.2], [0.24, 0.34], [0.12, 0.44], [0.1, 0.62], [0, 0.62]], { col: (_x, y) => (floor(y * 9) % 2 ? '#ffcf4a' : '#ff4f9a'), surf: [0.28, 0.6, 0, 0], seg: 20 });
    k.clay(ball([0, -0.02, 0], 0.14), [[-0.18, -0.2, -0.18], [0.18, 0.16, 0.18]], 0.05, { col: '#ff3b4e', surf: lit(0.6) });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      const [c, d] = [cos(a), sin(a)];
      k.clay(vine([[c * 0.24, 0.06, d * 0.24], [c * 0.72, -0.12, d * 0.72], [c * 0.78, -0.55, d * 0.78], [c * 0.4, -0.86, d * 0.4]], [0.07, 0.075, 0.07, 0.045], 0.03), [[min(c, 0) * 0.92 - 0.1, -0.98, min(d, 0) * 0.92 - 0.1], [max(c, 0) * 0.92 + 0.1, 0.18, max(d, 0) * 0.92 + 0.1]], 0.055, { col: '#d6defa', surf: [0.25, 0.85, 0, 0] });
    }
  },
  /** Hangs from its middle as well, and weighs what it looks like. */
  ball(k) {
    k.clay(relief(ball([0, 0, 0], 0.78), (x, y, z) => 0.012 * abs(sin(x * 9 + 2) * sin(y * 8) * sin(z * 9))), [[-0.84, -0.84, -0.84], [0.84, 0.84, 0.84]], 0.11, { col: (x, y, z) => tint(tint('#565f86', '#2b3052', 0.8 * (1 - smooth(-0.6, 0.6, y))), '#a0563c', 0.55 * smooth(0.55, 0.85, speck(x, y, z, 4))), surf: [0.42, 0.6, 0, 0] });
    k.turned(0, -0.09, 0, [[0.77, 0], [0.82, 0.03], [0.82, 0.15], [0.77, 0.18]], { col: (x, _y, z) => (floor((atan2(z, x) / PI) * 8 + 40) % 2 ? '#ffcb45' : '#1c2142'), seg: 32, surf: [0.5, 0.2, 0, 0] });
    k.post(0, 0.72, 0, 0.2, 0.16, 0.2, { col: '#8f97c8', surf: METAL, seg: 14 });
    k.tube(Array.from({ length: 13 }, (_, i) => [cos((i / 12) * PI * 2) * 0.13, 1.02 + sin((i / 12) * PI * 2) * 0.13, 0] as V3), 0.04, { col: '#c9d2f2', surf: METAL });
  },
  /* ---------- what the big events bring ---------- */
  egg(k) {
    k.clay(egg([0, 0.3, 0], [0.225, 0.3, 0.225]), [[-0.28, -0.02, -0.28], [0.28, 0.64, 0.28]], 0.036, { col: (x, y, z) => (speck(x, y, z, 13) > 0.72 ? '#8fb6a8' : tint('#fff6e2', '#e2cfc0', smooth(0.3, 0, y))), surf: [0.32, 0, 0.04, 0] });
  },
  /** It has been under a taxi, and then under the ground, and it is hungry. */
  pigeon(k) {
    const body = blend(0.07, egg([0, 0.36, -0.04], [0.2, 0.2, 0.27]), limb([0, 0.44, 0.1], [0.03, 0.66, 0.17], 0.12, 0.09), egg([0.03, 0.73, 0.2], [0.115, 0.11, 0.12]));
    k.clay(body, [[-0.26, 0.1, -0.36], [0.26, 0.88, 0.36]], 0.035, {
      col: (x, y, z) => {
        // Oil on a wet road, which is what the neck of a pigeon always was.
        if (y > 0.47 && y < 0.63) return tint('#3f8f6a', '#7c4f9c', smooth(0.5, 0.6, y));
        if (speck(x, y, z, 9) > 0.8) return '#5a7a4a';
        return tint('#8b93ad', '#5c6480', speck(x, y, z, 20) * 0.7 + (y < 0.26 ? 0.3 : 0));
      },
      surf: [0.8, 0, 0, 0],
    });
    // One wing is where it should be.
    k.clay(egg([0.2, 0.38, -0.08], [0.06, 0.14, 0.25]), [[0.1, 0.2, -0.36], [0.3, 0.56, 0.2]], 0.03, { col: (_x, _y, z) => (sin(z * 34) > 0.55 ? '#2e3450' : '#6d7592'), surf: [0.85, 0, 0, 0] });
    k.at([-0.2, 0.42, -0.02], () => k.clay(egg([-0.12, 0, -0.06], [0.16, 0.045, 0.2]), [[-0.32, -0.08, -0.3], [0.08, 0.08, 0.18]], 0.03, { col: (_x, _y, z) => (sin(z * 30) > 0.5 ? '#2e3450' : '#6d7592'), surf: [0.85, 0, 0, 0] }), { rz: -0.5 });
    // Ribs, on the side that got caught on something.
    for (let i = 0; i < 3; i++) k.tube([[0.12, 0.27 + i * 0.075, 0.12], [0.2, 0.28 + i * 0.075, 0.06], [0.19, 0.285 + i * 0.075, -0.02]], 0.014, { col: '#efe6d0', seg: 5 });
    k.clay(egg([0, 0.32, -0.36], [0.12, 0.05, 0.18]), [[-0.16, 0.24, -0.58], [0.16, 0.4, -0.16]], 0.032, { col: '#3a4060' });
    // Eyes: two sizes, both lit.
    for (const [s, r] of [[1, 0.05], [-1, 0.036]] as const) {
      k.clay(ball([0.03 + s * 0.09, 0.755, 0.24], r), [[0.03 + s * 0.09 - 0.07, 0.69, 0.18], [0.03 + s * 0.09 + 0.07, 0.82, 0.31]], 0.02, { col: '#b9ff5a', surf: lit(0.95) });
      k.clay(ball([0.03 + s * 0.1, 0.755, 0.24 + r * 0.86], r * 0.36), [[0.03 + s * 0.1 - 0.03, 0.72, 0.22], [0.03 + s * 0.1 + 0.03, 0.79, 0.32]], 0.012, { col: '#10141f' });
    }
    k.clay(limb([0.03, 0.72, 0.29], [0.05, 0.67, 0.42], 0.04, 0.012), [[-0.04, 0.62, 0.24], [0.12, 0.78, 0.46]], 0.018, { col: '#d8b04a', surf: GLOSS });
    for (const [x, kink] of [[0.08, 0], [-0.08, 0.05]] as const) {
      k.tube([[x, 0.2, -0.02], [x + kink, 0.1, 0.02], [x, 0.02, 0]], 0.018, { col: '#d9705a', seg: 6 });
      for (const a of [-0.6, 0, 0.6]) k.tube([[x, 0.018, 0], [x + sin(a) * 0.1, 0.014, cos(a) * 0.1]], 0.013, { col: '#d9705a', seg: 5 });
    }
    // The tag from the last place that had it.
    k.at([-0.06, 0.12, 0], () => k.box(0, 0, 0.03, 0.09, 0.06, 0.012, { col: '#fff1c9', r: 0.004 }), { rx: 0.4 });
  },
  /** Waist high, strapped shut, and stamped by three different post offices. */
  parcel(k) {
    k.box(0, 0.04, 0, 1.46, 1.3, 1.46, { col: (x, y, z) => tint('#e8433c', '#a8263a', 0.5 * speck(x, y, z, 5) + 0.35 * (1 - smooth(0, 0.6, y))), r: 0.06, div: 0.22, surf: [0.5, 0.05, 0, 0] });
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) k.box(x, 0, z, 0.2, 1.4, 0.2, { col: '#ffd45c', r: 0.04, surf: [0.35, 0.6, 0, 0] });
    for (const y of [0, 1.22]) for (const s of [-0.71, 0.71]) {
      k.box(0, y, s, 1.4, 0.17, 0.12, { col: '#ffd45c', r: 0.03, surf: [0.35, 0.6, 0, 0] });
      k.box(s, y, 0, 0.12, 0.17, 1.4, { col: '#ffd45c', r: 0.03, surf: [0.35, 0.6, 0, 0] });
    }
    // A heart on every side, so you know somebody cares.
    for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => {
      k.at([0, 0.7, 0.735], () => k.turned(0, 0, 0, [[0.4, 0], [0.4, 0.02], [0, 0.02]], { col: '#fff6e2', seg: 26, surf: lit(0.2) }), { rx: PI / 2 });
      k.clay(blend(0.03, ...[-1, 1].map((s) => limb([s * 0.105, 0.77, 0.76], [0, 0.55, 0.76], 0.115, 0.03))), [[-0.28, 0.46, 0.7], [0.28, 0.94, 0.86]], 0.04, { col: '#ff4f86', surf: lit(0.2) });
    }, { ry: (i * PI) / 2 });
    k.at([0, 1.36, 0], () => {
      for (const s of [-1, 1]) k.tube(Array.from({ length: 9 }, (_, i) => [s * 0.18 - cos((i / 8) * PI) * 0.16 * s, sin((i / 8) * PI) * 0.2, 0] as V3), 0.035, { col: '#c9d2f2', surf: METAL });
      k.post(0, 0, 0, 0.1, 0.08, 0.1, { col: '#6ff2cf', surf: lit(0.9), seg: 14 });
    });
  },
  lamp(k) {
    lampPost(k, false);
  },
  hydrant(k) {
    const red: Col = (_x, y) => tint('#ea4434', '#94243a', 0.7 * (1 - smooth(0, 0.35, y)));
    const S = { col: red, surf: [0.32, 0, 0, 0] as [number, number, number, number], seg: 16 };
    k.turned(0, 0, 0, [[0, 0], [0.25, 0], [0.26, 0.05], [0.2, 0.09], [0.17, 0.11], [0.165, 0.46], [0.21, 0.49], [0.215, 0.53], [0.18, 0.56], [0.15, 0.68], [0.08, 0.74], [0, 0.75]], S);
    k.turned(0, 0.73, 0, [[0.06, 0], [0.06, 0.07], [0.03, 0.09], [0, 0.09]], { ...S, col: '#ffd27a', seg: 6 });
    for (const s of [-1, 1]) k.at([s * 0.15, 0.36, 0], () => k.turned(0, 0, 0, [[0.085, 0], [0.085, 0.08], [0.1, 0.09], [0.1, 0.13], [0.05, 0.15], [0, 0.15]], { ...S, col: s > 0 ? '#ffd27a' : red }), { rz: (-s * PI) / 2 });
    k.at([0, 0.34, 0.14], () => k.turned(0, 0, 0, [[0.11, 0], [0.11, 0.07], [0.125, 0.08], [0.125, 0.12], [0, 0.14]], S), { rx: PI / 2 });
    k.tube([[0.12, 0.38, 0.17], [0.17, 0.3, 0.2], [0.18, 0.2, 0.2]], 0.012, { col: '#c9d2f2', surf: METAL });
  },
  /** Three bowls and a bronze owl who has been moulting since it was put up. */
  fountain(k) {
    const marble = (x: number, y: number, z: number) => tint('#c9c2dc', '#8f8ab4', 0.55 * speck(x, y, z, 9) + 0.3 * (1 - smooth(0, 0.5, y)));
    k.turned(0, 0, 0, [[1.42, 0], [1.46, 0.06], [1.4, 0.12], [1.36, 0.4], [1.46, 0.48], [1.44, 0.56], [1.24, 0.56], [1.2, 0.4], [0, 0.38]], { col: marble, seg: 40, surf: [0.5, 0, 0, 0] });
    k.turned(0, 0.4, 0, [[1.21, 0], [0, 0.012]], { col: '#3f78c8', seg: 34, surf: [0.04, 0.25, 0.12, 0] });
    k.turned(0, 0.38, 0, [[0.34, 0], [0.24, 0.12], [0.2, 0.5], [0.3, 0.6], [0.72, 0.74], [0.76, 0.82], [0.66, 0.82], [0.6, 0.76], [0, 0.75]], { col: marble, seg: 28, surf: [0.5, 0, 0, 0] });
    k.turned(0, 1.13, 0, [[0.62, 0], [0, 0.012]], { col: '#5b96e0', seg: 26, surf: [0.04, 0.25, 0.14, 0] });
    const bronze = (x: number, y: number, z: number) => tint('#6b4a2e', '#4fa890', smooth(0.42, 0.8, speck(x, y, z, 7) * 0.6 + 0.35 * smooth(1.5, 2.2, y)));
    k.clay(blend(0.05, egg([0, 1.5, 0], [0.27, 0.36, 0.24]), egg([0, 1.92, 0.03], [0.22, 0.18, 0.19]), ...[-1, 1].flatMap((s) => [limb([s * 0.12, 2.02, 0], [s * 0.2, 2.16, -0.02], 0.05, 0.012), limb([s * 0.2, 1.62, 0], [s * 0.52, 1.98, 0.02], 0.09, 0.03)])), [[-0.6, 1.1, -0.32], [0.6, 2.24, 0.34]], 0.055, { col: bronze, surf: [0.42, 0.6, 0, 0] });
    for (const s of [-1, 1]) k.clay(ball([s * 0.085, 1.95, 0.19], 0.05), [[s * 0.085 - 0.07, 1.88, 0.12], [s * 0.085 + 0.07, 2.02, 0.26]], 0.03, { col: '#d9e8d2', surf: [0.4, 0.3, 0, 0] });
  },
  /** One round tree, from a book about trees. */
  tree(k) {
    k.turned(0, 0, 0, [[0.62, 0.02], [0.6, 0.07], [0.46, 0.08], [0.44, 0.03]], { col: '#8f86b0', seg: 20 });
    k.clay(blend(0.06, limb([0, 0, 0], [0.04, 0.9, 0.02], 0.17, 0.11), limb([0.04, 0.9, 0.02], [-0.04, 1.6, 0], 0.11, 0.08), limb([0.03, 1.05, 0], [0.34, 1.5, 0.1], 0.07, 0.04), limb([0, 1.15, 0], [-0.3, 1.6, -0.08], 0.06, 0.035), limb([0, 0.05, 0], [0.26, 0, 0.12], 0.08, 0.03), limb([0, 0.05, 0], [-0.22, 0, 0.16], 0.08, 0.03)), [[-0.45, -0.02, -0.3], [0.5, 1.75, 0.35]], 0.062, { col: (x, y, z) => tint('#6b4636', '#4a2e36', speck(floor(x * 9), floor(y * 4), floor(z * 9), 1)) });
    const leaf = (x: number, y: number, z: number, r: number, c: string): void => void k.clay(relief(egg([x, y, z], [r, r * 0.86, r * 0.95]), (a, b, d) => 0.07 * abs(sin(a * 9 + b * 4) * sin(b * 10) * sin(d * 9 + a * 3))), [[x - r - 0.1, y - r, z - r - 0.1], [x + r + 0.1, y + r + 0.06, z + r + 0.1]], 0.085, { col: (a, b, d, _nx, ny) => tint(tint(c, '#17314a', 0.5 * smooth(0.1, -0.7, ny)), '#d2ff9a', 0.3 * smooth(0.1, 1, ny) + 0.14 * speck(a, b, d, 11)), surf: [0.82, 0, 0, 0] });
    leaf(0.02, 2.12, 0, 0.66, '#2f8a63');
    leaf(0.46, 1.78, 0.2, 0.42, '#3a9a68');
    leaf(-0.44, 1.84, 0.12, 0.44, '#2c7d62');
    leaf(0.05, 1.7, 0.42, 0.38, '#43a86e');
  },
  hydrant_x(k) {
    k.turned(0, 0, 0, [[0, 0.06], [0.1, 0.06], [0.14, 0.1], [0.19, 0.16], [0.21, 0.08], [0.26, 0.04], [0.26, 0]].toReversed() as Array<[number, number]>, { col: '#94243a', seg: 14 });
    for (let i = 0; i < 5; i++) k.at([0.42 * sin(i * 1.4), 0.04, 0.4 * cos(i * 1.4)], () => k.box(0, 0, 0, 0.16, 0.07, 0.1, { col: '#c4362f', r: 0.02 }), { ry: i * 2.1, rx: 0.3 });
  },
  sign(k) {
    k.box(0, 0, 0, 1.52, 0.56, 0.12, { col: '#232a55', r: 0.05, div: 0.4, surf: [0.4, 0, 0, 0] });
    k.box(0, -0.02, 0, 1.6, 0.6, 0.07, { col: '#ffc857', r: 0.03, surf: [0.35, 0.5, 0, 0] });
  },
  trash(k) {
    k.turned(0, 0, 0, [[0, 0.02], [0.24, 0.02], [0.26, 0.05], [0.31, 0.62], [0.33, 0.64], [0.33, 0.68], [0.3, 0.68]], { col: (x, y, z) => tint('#a5afdb', '#6872a8', 0.55 * (0.5 + 0.5 * cos(atan2(x, z) * 14)) + 0.3 * (1 - smooth(0, 0.3, y))), surf: [0.38, 0.55, 0, 0], seg: 28 });
    k.turned(0, 0.68, 0, [[0.355, 0], [0.36, 0.03], [0.3, 0.07], [0.08, 0.12], [0, 0.125]], { col: '#c3ccf2', surf: [0.34, 0.6, 0, 0], seg: 22 });
    k.tube([[-0.08, 0.79, 0], [-0.06, 0.86, 0], [0.06, 0.86, 0], [0.08, 0.79, 0]], 0.02, { col: '#8e98cc', surf: METAL });
    for (const s of [-1, 1]) k.tube([[s * 0.3, 0.5, -0.07], [s * 0.37, 0.49, -0.05], [s * 0.37, 0.49, 0.05], [s * 0.3, 0.5, 0.07]], 0.017, { col: '#8e98cc', surf: METAL });
  },
  mailbox(k) {
    const blue: Col = (_x, y) => tint('#3c7be0', '#23407f', 0.8 * (1 - smooth(0.05, 0.6, y)));
    k.box(0, 0.16, 0, 0.58, 0.5, 0.5, { col: blue, r: 0.05, div: 0.25, surf: [0.35, 0, 0, 0] });
    k.at([0, 0.64, 0], () => k.turned(0, -0.29, 0, [[0, 0], [0.22, 0], [0.25, 0.03], [0.25, 0.55], [0.22, 0.58], [0, 0.58]], { col: blue, surf: [0.35, 0, 0, 0], seg: 20 }), { rz: PI / 2 });
    k.box(0, 0.62, 0.225, 0.4, 0.05, 0.07, { col: '#15214c', r: 0.015 });
    k.tube([[-0.12, 0.7, 0.26], [-0.1, 0.73, 0.29], [0.1, 0.73, 0.29], [0.12, 0.7, 0.26]], 0.015, { col: '#dfe6ff', surf: METAL });
    k.box(0, 0.3, 0.252, 0.28, 0.18, 0.012, { col: '#fff3cf', r: 0.004 });
    for (const x of [-0.22, 0.22]) for (const z of [-0.18, 0.18]) k.box(x, 0, z, 0.08, 0.2, 0.08, { col: '#23407f', r: 0.015 });
  },
  table(k) {
    k.post(0, 0, 0, 0.24, 0.2, 0.05, { col: '#3a3f6e', surf: METAL, seg: 14 });
    k.post(0, 0.04, 0, 0.04, 0.04, 0.56, { col: '#3a3f6e', surf: METAL, seg: 8 });
    k.turned(0, 0.42, 0, [[0.53, 0], [0.5, 0.1], [0.47, 0.2], [0.44, 0.215], [0, 0.22]], { col: (x, _y, z) => ((floor(x * 7 + 50) + floor(z * 7 + 50)) % 2 ? '#d8402c' : '#fff3e4'), seg: 26, surf: [0.85, 0, 0, 0] });
    for (let i = 0; i < 4; i++) k.turned(0, 0.545 + i * 0.024, 0, [[0.11 + i * 0.085, 0.07 - i * 0.0236], [0.19 + i * 0.085, 0.07 - i * 0.0236]], { col: (x, _y, z) => ((floor(x * 7 + 50) + floor(z * 7 + 50)) % 2 ? '#d8402c' : '#fff3e4'), seg: 26 });
    k.turned(0.12, 0.64, 0.08, [[0, 0], [0.16, 0], [0.17, 0.02], [0, 0.025]], { col: '#dfe6ff', seg: 14, surf: GLOSS });
    k.post(-0.18, 0.64, -0.05, 0.05, 0.03, 0.2, { col: '#c42f45', surf: GLOSS, seg: 8 });
    k.turned(-0.18, 0.84, -0.05, [[0.02, 0], [0.012, 0.05], [0, 0.07]], { col: '#ffb14a', surf: lit(1), seg: 6 });
  },
  cone(k) {
    k.box(0, 0, 0, 0.44, 0.05, 0.44, { col: '#e05c20', r: 0.02 });
    k.turned(0, 0.04, 0, [[0.17, 0], [0.13, 0.17]], { col: '#ff7a2a', seg: 18, surf: [0.5, 0, 0, 0] });
    k.turned(0, 0.21, 0, [[0.132, 0], [0.095, 0.15]], { col: '#ffffff', seg: 18, surf: [0.4, 0, 0.05, 0] });
    k.turned(0, 0.36, 0, [[0.093, 0], [0.045, 0.22], [0.03, 0.24], [0, 0.245]], { col: '#ff7a2a', seg: 18, surf: [0.5, 0, 0, 0] });
  },
  tire(k) {
    k.turned(0, -0.11, 0, [[0.2, 0], [0.3, 0.005], [0.34, 0.05], [0.34, 0.17], [0.3, 0.215], [0.2, 0.22], [0.17, 0.18], [0.17, 0.04], [0.2, 0]], { col: (x, _y, z) => tint('#2d2d48', '#1a1a2c', 0.5 + 0.5 * cos(atan2(x, z) * 24)), seg: 26 });
    k.turned(0, -0.05, 0, [[0.18, 0], [0.12, 0.02], [0.05, 0.05], [0, 0.05]], { col: '#c9d2f2', surf: METAL, seg: 14 });
    k.turned(0, 0.05, 0, [[0, 0], [0.05, 0], [0.12, 0.03], [0.18, 0.05]], { col: '#c9d2f2', surf: METAL, seg: 14 });
  },
  can(k) {
    k.turned(0, -0.15, 0, [[0, 0.01], [0.09, 0], [0.12, 0.03], [0.12, 0.26], [0.09, 0.3], [0, 0.29]], { col: (_x, y) => (y > 0.24 || y < 0.03 ? '#dfe6ff' : '#ff5d8f'), surf: [0.2, 0.65, 0, 0], seg: 14 });
    k.turned(0, -0.04, 0, [[0.1215, 0], [0.1215, 0.08]], { col: '#ffffff', surf: [0.25, 0.4, 0, 0], seg: 14 });
  },
  fridge(k) {
    const w: Col = (_x, y) => tint('#eaf0ff', '#aeb8e0', 0.6 * (1 - smooth(0, 0.8, y)));
    k.box(0, 0.05, 0, 0.98, 1.62, 0.86, { col: w, r: 0.09, div: 0.3, surf: [0.24, 0, 0, 0] });
    k.box(0, 0.12, 0.44, 0.92, 0.95, 0.09, { col: w, r: 0.045, surf: [0.24, 0, 0, 0] });
    k.box(0, 1.1, 0.44, 0.92, 0.52, 0.09, { col: w, r: 0.045, surf: [0.24, 0, 0, 0] });
    for (const [y, h] of [[0.7, 0.3], [1.18, 0.2]] as const) k.tube([[-0.35, y, 0.49], [-0.35, y, 0.55], [-0.35, y + h, 0.55], [-0.35, y + h, 0.49]], 0.022, { col: '#8e98cc', surf: METAL });
    for (const [x, y, c] of [[0.15, 1.35, '#ff5d8f'], [0.3, 1.28, '#ffc857'], [0.05, 0.85, '#6ff2cf']] as const) k.box(x, y, 0.49, 0.1, 0.1, 0.02, { col: c, r: 0.01 });
    k.box(0.25, 0.62, 0.487, 0.22, 0.28, 0.008, { col: '#fff3cf', r: 0 });
  },
  peel(k) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * PI + 0.4;
      k.clay(vine([[0, 0.12, 0], [0.12 * sin(a), 0.11, 0.12 * cos(a)], [0.27 * sin(a), 0.035, 0.27 * cos(a)], [0.35 * sin(a), 0.05, 0.35 * cos(a)]], [0.045, 0.05, 0.036, 0.012], 0.03), [[-0.42, 0, -0.42], [0.42, 0.2, 0.42]], 0.032, { col: (x, _y, z) => tint('#ffd83a', '#8a5a1c', smooth(0.27, 0.36, hypot(x, z))), surf: [0.45, 0, 0, 0] });
    }
    k.post(0, 0.12, 0, 0.03, 0.022, 0.1, { col: '#a8782a', seg: 6 });
  },
  raccoon(k) {
    const body = blend(0.08, egg([0, 0.22, -0.03], [0.17, 0.17, 0.22]), egg([0, 0.35, 0.2], [0.155, 0.13, 0.14]), mirror(limb([0.09, 0.44, 0.17], [0.12, 0.5, 0.15], 0.045, 0.03)), limb([0, 0.31, 0.3], [0, 0.3, 0.37], 0.06, 0.035));
    const legs = join(...[[0.09, 0.1], [-0.09, 0.1], [0.09, -0.14], [-0.09, -0.14]].map(([x, z]) => limb([x!, 0.16, z!], [x!, 0.03, z! + 0.02], 0.045, 0.04)));
    const tail = vine([[0, 0.25, -0.2], [0.02, 0.36, -0.36], [0.05, 0.54, -0.42], [0.04, 0.68, -0.36]], [0.06, 0.09, 0.09, 0.03], 0.04);
    k.clay(blend(0.04, body, legs, tail), [[-0.24, 0, -0.56], [0.24, 0.76, 0.42]], 0.032, {
      col: (x, y, z) => {
        if (z < -0.26 || y > 0.55) return sin((y - z) * 26) > 0 ? '#3a3a58' : '#9a9fc0';
        const mask = z > 0.2 && abs(y - 0.37) < 0.045 && abs(x) < 0.14;
        if (mask) return '#24243c';
        if (z > 0.24 && y > 0.26) return '#e8e6f2';
        return y < 0.09 ? '#3a3a58' : tint('#8a8fb4', '#6c7098', speck(x, y, z, 24) * 0.6);
      },
      surf: [0.85, 0, 0, 0],
    });
    for (const s of [-1, 1]) k.clay(ball([s * 0.06, 0.375, 0.32], 0.022), [[s * 0.06 - 0.03, 0.34, 0.29], [s * 0.06 + 0.03, 0.41, 0.35]], 0.016, { col: '#ffffff', surf: lit(0.5) });
    k.clay(ball([0, 0.32, 0.405], 0.022), [[-0.03, 0.29, 0.37], [0.03, 0.35, 0.44]], 0.018, { col: '#16162a', surf: GLOSS });
  },

  /* ---------- weapons ---------- */
  pan(k) {
    k.at([0, 0.62, 0], () => {
      k.turned(0, -0.04, 0, [[0, 0], [0.23, 0], [0.27, 0.02], [0.32, 0.1], [0.3, 0.1], [0.245, 0.03], [0, 0.025]], { col: (x, y, z) => tint('#474c78', '#23274a', 0.6 * speck(x, y, z, 16) * (hypot(x, z) < 0.24 ? 1 : 0.2)), surf: [0.34, 0.75, 0, 0], seg: 26 });
      k.turned(0, 0.061, 0, [[0.318, 0], [0.33, 0.008], [0.318, 0.018], [0.3, 0.012]], { col: '#8a92c8', surf: [0.2, 0.9, 0, 0], seg: 26 });
    }, { rx: PI / 2 });
    k.tube([[0, 0.34, 0.0], [0, 0.24, 0.0], [0, 0.18, 0]], 0.026, { col: '#8a92c8', surf: METAL, seg: 8 });
    k.clay(limb([0, 0.18, 0], [0, -0.12, 0], 0.036, 0.046), [[-0.06, -0.2, -0.06], [0.06, 0.24, 0.06]], 0.022, { col: '#b5512f', surf: [0.5, 0, 0, 0] });
  },
  bat(k) {
    k.turned(0, -0.16, 0, [[0, 0], [0.06, 0.005], [0.065, 0.03], [0.035, 0.05], [0.034, 0.3], [0.05, 0.52], [0.085, 0.82], [0.092, 1.02], [0.075, 1.1], [0.03, 1.13], [0, 1.13]], { col: (x, y, z) => (y < 0.3 ? (sin(y * 90 + atan2(x, z)) > 0 ? '#3a3557' : '#5a5280') : tint('#e0a662', '#b87840', 0.6 * speck(atan2(x, z), y * 0.3, 0, 5))), surf: [0.34, 0, 0, 0], seg: 16 });
    k.turned(0, 0.55, 0, [[0.0735, 0], [0.08, 0.05]], { col: '#d8402c', seg: 16, surf: GLOSS });
  },
  duck(k) {
    const body = blend(0.07, egg([0, 0.17, -0.03], [0.2, 0.165, 0.25]), limb([0, 0.24, -0.22], [0, 0.33, -0.32], 0.07, 0.02), egg([0, 0.4, 0.1], [0.145, 0.14, 0.145]));
    const wings = mirror(vine([[0.17, 0.2, 0.03], [0.21, 0.2, -0.1], [0.2, 0.26, -0.2]], [0.05, 0.07, 0.02], 0.04));
    k.clay(blend(0.02, body, wings), [[-0.3, 0, -0.38], [0.3, 0.58, 0.28]], 0.027, { col: (_x, y) => tint('#f0a51e', '#ffe04a', smooth(0.02, 0.3, y)), surf: [0.18, 0, 0, 0] });
    k.clay(blend(0.03, egg([0, 0.37, 0.25], [0.08, 0.032, 0.075]), egg([0, 0.345, 0.235], [0.065, 0.024, 0.06])), [[-0.1, 0.3, 0.15], [0.1, 0.42, 0.34]], 0.02, { col: '#ff7a2a', surf: [0.25, 0, 0, 0] });
    // It knows what it is.
    for (const s of [-1, 1]) {
      k.clay(ball([s * 0.066, 0.44, 0.205], 0.036), [[s * 0.066 - 0.05, 0.39, 0.15], [s * 0.066 + 0.05, 0.49, 0.26]], 0.018, { col: (_x, _y, z) => (z > 0.226 ? '#16162a' : '#ffffff'), surf: GLOSS });
      k.clay(limb([s * 0.03, 0.475, 0.225], [s * 0.115, 0.505, 0.185], 0.015, 0.012), [[min(s * 0.01, s * 0.14), 0.44, 0.15], [max(s * 0.01, s * 0.14), 0.54, 0.26]], 0.014, { col: '#5a3410' });
    }
    k.tube([[0, 0.52, 0.08], [0.01, 0.6, 0.06], [0.05, 0.66, 0.05], [0.06, 0.7, 0.04]], 0.016, { col: '#3a3557', seg: 6 });
    k.clay(ball([0.06, 0.72, 0.04], 0.03), [[0.02, 0.68, 0], [0.1, 0.76, 0.08]], 0.02, { col: '#ffb14a', surf: lit(1) });
  },
  button(k) {
    k.box(0, 0, 0, 0.5, 0.13, 0.5, { col: (x, _y, z) => (sin((x + z) * 30) > 0 ? '#ffd23f' : '#1b1b30'), r: 0.03, div: 0.045 });
    k.turned(0, 0.12, 0, [[0.2, 0], [0.2, 0.03], [0.17, 0.045]], { col: '#c9d2f2', surf: METAL, seg: 20 });
    k.turned(0, 0.14, 0, [[0.155, 0], [0.155, 0.05], [0.13, 0.09], [0.06, 0.115], [0, 0.12]], { col: '#ff2f4a', surf: [0.2, 0, 0.22, 0], seg: 20 });
  },

  plunger(k) {
    k.post(0, -0.18, 0, 0.032, 0.03, 0.82, { col: (x, y, z) => tint('#e0a662', '#a8703a', 0.6 * speck(atan2(x, z), y * 0.3, 0, 5)), surf: [0.45, 0, 0, 0], seg: 10 });
    k.turned(0, 0.6, 0, [[0.045, 0], [0.09, 0.05], [0.13, 0.13], [0.235, 0.24], [0.262, 0.32], [0.25, 0.345], [0.225, 0.33], [0.19, 0.24], [0.08, 0.15], [0, 0.14]], { col: (_x, y) => tint('#ff5545', '#b3261f', smooth(0.3, 0, y) * 0.7), surf: [0.42, 0, 0, 0], seg: 24 });
    // Rope, coiled by somebody in a hurry.
    for (let i = 0; i < 4; i++) k.tube(Array.from({ length: 13 }, (_, j) => [sin((j / 12) * 2 * PI) * (0.075 + (i % 2) * 0.012), 0.12 + i * 0.045 + 0.02 * sin((j / 12) * 2 * PI + i), cos((j / 12) * 2 * PI) * 0.075] as V3), 0.021, { col: i % 2 ? '#fff1dc' : '#dcc7a4', seg: 6 });
  },
  soda(k) {
    k.turned(0, 0, 0, [[0, 0.015], [0.12, 0], [0.155, 0.03], [0.16, 0.12], [0.16, 0.135], [0.158, 0.15], [0.158, 0.19], [0.158, 0.205], [0.158, 0.245], [0.158, 0.26], [0.158, 0.3], [0.16, 0.315], [0.16, 0.33], [0.13, 0.41], [0.065, 0.5], [0.055, 0.57], [0, 0.57]], { col: (_x, y) => (y > 0.14 && y < 0.31 ? (y > 0.2 && y < 0.25 ? '#ffd23f' : '#ffffff') : tint('#ff3f7d', '#ff9dc0', smooth(0.33, 0.55, y))), surf: [0.12, 0, 0.04, 0], seg: 20 });
    k.turned(0, 0.56, 0, [[0.068, 0], [0.068, 0.065], [0.055, 0.08], [0, 0.08]], { col: '#ffd23f', surf: GLOSS, seg: 14 });
    // It would like to come out.
    for (const [x, y, z, r] of [[0.05, 0.66, 0.02, 0.035], [-0.04, 0.68, 0.03, 0.028], [0, 0.71, -0.03, 0.03]] as const) k.clay(ball([x, y, z], r), [[x - r - 0.02, y - r - 0.02, z - r - 0.02], [x + r + 0.02, y + r + 0.02, z + r + 0.02]], 0.018, { col: '#ffffff', surf: lit(0.15) });
  },
  mic(k) {
    k.turned(0, -0.18, 0, [[0, 0], [0.04, 0], [0.046, 0.02], [0.062, 0.6], [0.07, 0.63]], { col: '#2b2f55', surf: [0.36, 0.4, 0, 0], seg: 16 });
    k.box(0, 0.24, 0.05, 0.035, 0.07, 0.03, { col: '#6ff2cf', r: 0.01, surf: lit(0.7) });
    k.turned(0, 0.44, 0, [[0.078, 0], [0.09, 0.02], [0.09, 0.055], [0.078, 0.075]], { col: '#ff5d98', surf: lit(0.45), seg: 18 });
    k.turned(0, 0.51, 0, Array.from({ length: 13 }, (_, i) => [0.158 * sin(0.42 + (i / 12) * (PI - 0.42)), 0.15 - 0.158 * cos(0.42 + (i / 12) * (PI - 0.42))] as [number, number]), { col: (x, y, z) => ((floor((atan2(x, z) / (2 * PI)) * 32 + 32.5) + floor(((0.66 - y) / 0.158) * 6 + 20.5)) % 2 ? '#f2f5ff' : '#7681b8'), surf: [0.3, 0.8, 0, 0], seg: 32 });
  },
  disco(k) {
    const cols = ['#ffffff', '#ff8ab8', '#8fe8ff', '#ffe08a', '#c9a6ff', '#9fb2ee'];
    const ringAt = (i: number) => -PI / 2 + (i / 11) * PI;
    for (let i = 0; i < 11; i++) {
      const [a, b] = [ringAt(i), ringAt(i + 1)];
      const n = max(4, floor(18 * cos((a + b) / 2)));
      for (let j = 0; j < n; j++) {
        const m = (a + b) / 2;
        const t = ((j + 0.5) / n) * 2 * PI;
        const p: V3 = [0.236 * cos(m) * sin(t), 0.27 + 0.236 * sin(m), 0.236 * cos(m) * cos(t)];
        k.at(p, () => k.box(0, -0.031, 0, (2 * PI * 0.236 * cos(m)) / n - 0.008, 0.062, 0.02, { col: cols[floor(speck(i * 3.1, j * 1.7, 2, 1) * 5.99)]!, r: 0, surf: [0.08, 0.7, 0.14, 0] }), { rx: -m, ry: t });
      }
    }
    k.turned(0, 0.27, 0, Array.from({ length: 11 }, (_, i) => [0.23 * sin((i / 10) * PI), -0.23 * cos((i / 10) * PI)] as [number, number]), { col: '#3a4270', surf: [0.3, 0.6, 0, 0], seg: 18 });
    k.post(0, 0.49, 0, 0.06, 0.05, 0.09, { col: '#5a6794', surf: METAL, seg: 12 });
    k.tube(Array.from({ length: 11 }, (_, j) => [0.09 + 0.055 * sin((j / 10) * 2 * PI), 0.56 + 0.055 * cos((j / 10) * 2 * PI), 0] as V3), 0.014, { col: '#ffc857', surf: METAL, seg: 6 });
  },
  balloons(k) {
    for (const [x, y, z, col] of [[-0.24, 1.02, 0.04, '#ff5d98'], [0.25, 1.06, 0.02, '#5fb8ff'], [0, 1.3, -0.12, '#ffd23f']] as const) {
      k.tube([[0, 0, 0], [x * 0.16, y * 0.35, z * 0.3], [x * 0.7, y * 0.65, z * 0.8], [x, y - 0.27, z]], 0.008, { col: '#fff1dc', seg: 5 });
      k.turned(x, y - 0.29, z, [[0.035, 0], [0.012, 0.035], [0.06, 0.07], [0.17, 0.18], [0.215, 0.31], [0.2, 0.42], [0.13, 0.5], [0.05, 0.54], [0, 0.545]], { col: (_x, h) => tint(col, '#ffffff', 0.35 * smooth(y + 0.05, y + 0.3, h)), surf: [0.12, 0, 0.05, 0], seg: 20 });
    }
  },
  eyes(k) {
    for (const s of [-1, 1]) k.at([s * 0.19, 0.2, 0], () => PIECES.eye!(k), { rz: s * 0.7, s: 0.95 });
  },
  /** One of them, looking at you, with the pupil hanging low. Roll it and it rattles round. */
  eye(k) {
    k.at([0, 0, 0], () => {
      k.turned(0, -0.03, 0, [[0, 0], [0.18, 0], [0.185, 0.02], [0.165, 0.06], [0.11, 0.095], [0, 0.11]], { col: '#ffffff', surf: [0.1, 0, 0.12, 0], seg: 24 });
      k.turned(0, 0.03, 0.062, [[0.1, 0], [0.1, 0.045], [0.085, 0.056], [0, 0.058]], { col: '#0d1026', surf: GLOSS, seg: 18 });
    }, { rx: PI / 2 });
  },
  drink(k) {
    k.turned(0, 0, 0, [[0, 0.012], [0.09, 0], [0.12, 0.03], [0.12, 0.05], [0.12, 0.16], [0.12, 0.28], [0.12, 0.375], [0.12, 0.395], [0.095, 0.44], [0.085, 0.43], [0, 0.43]], { col: (_x, y) => (y > 0.385 || y < 0.035 ? '#dfe6ff' : tint('#16a34c', '#4fe07f', smooth(0.05, 0.38, y))), surf: [0.18, 0.5, 0.05, 0], seg: 22 });
    // Lightning, by a lawyer's cousin.
    for (const r of [0, PI]) k.at([0, 0, 0], () => {
      k.poly([[0.05, 0.35, 0.126], [-0.06, 0.2, 0.126], [0.005, 0.2, 0.126], [0.005, 0.24, 0.126]], [0, 0, 1], { col: '#131c38' });
      k.poly([[-0.04, 0.08, 0.126], [0.065, 0.24, 0.126], [0, 0.24, 0.126], [0, 0.2, 0.126]], [0, 0, 1], { col: '#131c38' });
    }, { ry: r });
    for (const [x, y, r] of [[0.03, 0.5, 0.032], [-0.03, 0.56, 0.026], [0.02, 0.62, 0.018]] as const) k.clay(ball([x, y, 0], r), [[x - r - 0.02, y - r - 0.02, -r - 0.02], [x + r + 0.02, y + r + 0.02, r + 0.02]], 0.014, { col: '#b6ff5a', surf: lit(0.8) });
  },

  /** Shut. Somebody has cut two holes in a newspaper before now, and it was this somebody. */
  umbrella(k) {
    duckHandle(k);
    k.post(0, -0.02, 0, 0.022, 0.02, 0.5, { col: '#8a5a34', surf: [0.4, 0, 0, 0], seg: 10 });
    // Furled, and not very well.
    k.clay(relief(limb([0, 0.34, 0], [0, 1.02, 0], 0.085, 0.022), (x, y, z) => 0.022 * sin(atan2(x, z) * 8 + y * 9)), [[-0.17, 0.2, -0.17], [0.17, 1.1, 0.17]], 0.028, { col: (x, y, z) => canopy(atan2(x, z) + y * 1.1), surf: [0.55, 0, 0, 0] });
    k.turned(0, 0.56, 0, [[0.082, 0], [0.09, 0.02], [0.082, 0.045]], { col: '#ffc857', surf: GOLD, seg: 14 });
    k.post(0, 1.02, 0, 0.022, 0.006, 0.2, { col: '#e8edff', surf: METAL, seg: 10 });
    k.clay(ball([0, 1.05, 0], 0.03), [[-0.05, 1, -0.05], [0.05, 1.1, 0.05]], 0.018, { col: '#ff2f4a', surf: lit(0.9) });
  },
  /** Up. It is looking at you. */
  umbrella_open(k) {
    duckHandle(k);
    k.post(0, -0.02, 0, 0.022, 0.02, 0.96, { col: '#8a5a34', surf: [0.4, 0, 0, 0], seg: 10 });
    const R = 0.92;
    // A dome that dips between the ribs, the way they do.
    const rim = (a: number) => 1 - 0.045 * (0.5 + 0.5 * cos(a * 8));
    const top = (r: number, a: number): number => 0.98 - 0.5 * (r / R) ** 2.2 - 0.05 * (r / R) ** 2 * (0.5 - 0.5 * cos(a * 8));
    const [N, M] = [40, 7];
    for (const inside of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const at = (u: number, v: number): V3 => {
        const a = (u / N) * 2 * PI + PI / 8;
        const r = (v / M) * R * rim(a);
        return [sin(a) * r, top(r, a) - inside * 0.02, cos(a) * r];
      };
      const [p, q, s, t] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const a = ((i + 0.5) / N) * 2 * PI + PI / 8;
      const r = ((j + 0.5) / M) * R;
      const n: V3 = [sin(a) * r * 1.1, 1 - 0.4 * (r / R), cos(a) * r * 1.1];
      const l = hypot(...n) * (inside ? -1 : 1);
      k.poly(inside ? [p, q, s, t] : [t, s, q, p], [n[0] / l, n[1] / l, n[2] / l], { col: inside ? tint(canopy(a), '#0d1026', 0.35) : j === M - 1 ? '#ff5d98' : canopy(a), surf: [0.5, 0, 0, 0] });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      const end = R * rim(a);
      k.tube([[0, 0.9, 0], [sin(a) * end * 0.5, top(end * 0.5, a) - 0.045, cos(a) * end * 0.5], [sin(a) * end, top(end, a) - 0.03, cos(a) * end]], 0.011, { col: '#c3ccf2', surf: METAL, seg: 5 });
      k.tube([[0, 0.58, 0], [sin(a) * end * 0.5, top(end * 0.5, a) - 0.05, cos(a) * end * 0.5]], 0.008, { col: '#8e98cc', surf: METAL, seg: 5 });
      k.clay(ball([sin(a) * end, top(end, a) - 0.03, cos(a) * end], 0.026), [[sin(a) * end - 0.05, 0.3, cos(a) * end - 0.05], [sin(a) * end + 0.05, 0.62, cos(a) * end + 0.05]], 0.02, { col: '#ffc857', surf: GOLD });
    }
    // Eyes. Half shut, both of them, and pointing the same way as the sharp end.
    for (const s of [-1, 1]) {
      const [x, z] = [s * 0.27, -0.1];
      const y = top(hypot(x, z), atan2(x, z));
      k.clay(egg([x, y, z], [0.15, 0.045, 0.1]), [[x - 0.18, y - 0.08, z - 0.14], [x + 0.18, y + 0.08, z + 0.14]], 0.028, { col: '#fff6e2', surf: GLOSS });
      k.clay(egg([x - s * 0.02, y + 0.03, z + 0.025], [0.052, 0.03, 0.06]), [[x - 0.12, y - 0.02, z - 0.06], [x + 0.12, y + 0.09, z + 0.12]], 0.022, { col: '#16122e', surf: GLOSS });
      k.clay(limb([x - s * 0.15, y + 0.03, z - 0.035], [x + s * 0.16, y + 0.015, z - 0.09], 0.036, 0.028), [[x - 0.22, y - 0.05, z - 0.16], [x + 0.22, y + 0.1, z + 0.04]], 0.028, { col: '#1b1538', surf: [0.6, 0, 0, 0] });
    }
    k.post(0, 0.96, 0, 0.03, 0.006, 0.2, { col: '#e8edff', surf: METAL, seg: 10 });
    k.clay(ball([0, 1, 0], 0.036), [[-0.06, 0.95, -0.06], [0.06, 1.05, 0.06]], 0.018, { col: '#ff2f4a', surf: lit(0.9) });
  },
  /** A shopping cart, facing +x. One of the wheels has its own ideas. */
  trolley(k) {
    const wire = { col: '#dfe6ff', surf: METAL, seg: 5 } as const;
    const frame = { col: '#aab4e4', surf: METAL, seg: 6 } as const;
    // Wider at the back and the top. Corner: along, up, out.
    const c = (u: number, v: number, s: number): V3 => [mix(-0.42 - 0.05 * v, 0.44 + 0.1 * v, u), 0.4 + 0.46 * v + 0.05 * u * (1 - v), s * mix(0.3 + 0.05 * v, 0.23 + 0.05 * v, u)];
    for (const s of [-1, 1]) {
      for (const v of [0, 0.34, 0.67, 1]) k.tube([c(0, v, s), c(0.5, v, s), c(1, v, s)], v === 1 ? 0.024 : 0.012, wire);
      for (let i = 0; i <= 8; i++) k.tube([c(i / 8, 0, s), c(i / 8, 1, s)], 0.011, wire);
    }
    for (const u of [0, 1]) for (let i = 0; i <= 5; i++) {
      const s = -1 + (i / 5) * 2;
      k.tube([c(u, 0, s), c(u, 1, s)], 0.011, wire);
    }
    for (const u of [0, 1]) for (const v of [0, 0.5, 1]) k.tube([c(u, v, -1), c(u, v, 1)], v === 1 ? 0.024 : 0.012, wire);
    for (let i = 0; i <= 7; i++) k.tube([c(i / 7, 0, -1), c(i / 7, 0, 1)], 0.011, wire);
    for (let i = 0; i <= 4; i++) k.tube([c(0, 0, -1 + i / 2), c(1, 0, -1 + i / 2)], 0.011, wire);
    // What it stands on, and what you hold on to.
    for (const s of [-1, 1]) {
      k.tube([[-0.56, 0.98, s * 0.33], [-0.47, 0.84, s * 0.34], [-0.4, 0.42, s * 0.29], [-0.36, 0.16, s * 0.27], [0.42, 0.14, s * 0.22]], 0.024, frame);
      k.tube([[0.42, 0.14, s * 0.22], [0.36, 0.42, s * 0.23]], 0.022, frame);
    }
    for (const x of [-0.3, -0.05, 0.2, 0.42]) k.tube([[x, 0.15, -0.25], [x, 0.15, 0.25]], 0.014, wire);
    k.tube([[-0.56, 0.98, -0.36], [-0.56, 0.98, 0.36]], 0.04, { col: '#ff3f5f', surf: GLOSS, seg: 10 });
    k.box(-0.56, 0.955, 0, 0.05, 0.1, 0.3, { col: '#ffd23f', r: 0.015 });
    for (const [x, z, a] of [[-0.36, 0.27, 0], [-0.36, -0.27, 0], [0.42, 0.22, 0], [0.42, -0.22, 0.95]] as const) k.at([x, 0, z], () => {
      k.box(0, 0.1, 0, 0.06, 0.09, 0.07, { col: '#5a6794', surf: METAL, r: 0.01 });
      k.at([0, 0.075, 0], () => k.turned(0, -0.025, 0, [[0, 0], [0.068, 0], [0.078, 0.012], [0.078, 0.038], [0.068, 0.05], [0, 0.05]], { col: (px, _y, pz) => (hypot(px - x, pz - z) < 0 ? '#fff' : RUBBER), surf: [0.6, 0, 0, 0], seg: 14 }), { rx: PI / 2 });
    }, { ry: a });
    // Somebody was going to come back for this.
    k.clay(blend(0.03, egg([0.2, 0.52, 0.04], [0.13, 0.11, 0.12]), egg([0.13, 0.55, 0.06], [0.08, 0.09, 0.09])), [[0, 0.38, -0.12], [0.36, 0.68, 0.2]], 0.032, { col: (x, y, z) => tint('#3f9b4f', '#9be06a', speck(x * 9, y * 9, z * 9, 1)) });
    k.at([-0.1, 0.5, -0.08], () => k.clay(limb([-0.22, 0, 0], [0.24, 0.2, 0.02], 0.05, 0.045), [[-0.3, -0.08, -0.08], [0.32, 0.28, 0.1]], 0.028, { col: (x, y) => tint('#e0a04a', '#b86f28', 0.5 + 0.5 * sin(x * 60 + y * 25)) }));
  },
  /** Ergonomic, once. It faces +x, for now. */
  chair(k) {
    const iron = { col: '#3d4670', surf: METAL, seg: 8 } as const;
    const cloth: Col = (x, y, z) => tint('#1fa39a', '#157a78', 0.55 * speck(x, y, z, 9));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2 + 0.3;
      const [x, z] = [cos(a) * 0.37, sin(a) * 0.37];
      k.tube([[0, 0.17, 0], [x * 0.55, 0.16, z * 0.55], [x, 0.115, z]], 0.034, iron);
      k.at([x, 0.055, z], () => {
        for (const s of [-1, 1]) k.at([0, 0, s * 0.026], () => k.turned(0, -0.014, 0, [[0, 0], [0.046, 0], [0.055, 0.01], [0.055, 0.02], [0.046, 0.028], [0, 0.028]], { col: RUBBER, surf: [0.6, 0, 0, 0], seg: 12 }), { rx: PI / 2 });
      }, { ry: -a * 2.3 });
    }
    k.post(0, 0.13, 0, 0.055, 0.045, 0.2, { col: '#23233a', surf: METAL, seg: 12 });
    k.post(0, 0.3, 0, 0.03, 0.03, 0.14, { col: '#dfe6ff', surf: METAL, seg: 10 });
    k.box(0, 0.4, 0, 0.3, 0.04, 0.26, { col: '#3d4670', r: 0.015, surf: METAL });
    // Whoever had it before you has left a shape.
    k.clay(relief(egg([0.02, 0.5, 0], [0.33, 0.085, 0.31]), (x, _y, z) => -0.022 * smooth(0.2, 0, hypot(x - 0.02, z))), [[-0.36, 0.38, -0.35], [0.4, 0.62, 0.35]], 0.05, { col: cloth, surf: [0.85, 0, 0.02, 0] });
    k.tube([[-0.16, 0.42, 0], [-0.36, 0.46, 0], [-0.39, 0.62, 0], [-0.37, 0.86, 0]], 0.034, iron);
    k.clay(relief(egg([-0.34, 0.9, 0], [0.075, 0.27, 0.27]), (_x, y) => 0.012 * sin(y * 34)), [[-0.46, 0.58, -0.32], [-0.22, 1.22, 0.32]], 0.05, { col: cloth, surf: [0.85, 0, 0.02, 0] });
    // Tape, where the back has given up.
    k.box(-0.262, 0.96, 0.1, 0.02, 0.1, 0.17, { col: '#dfe6ff', r: 0.008, surf: METAL });
    for (const s of [-1, 1]) {
      k.tube([[0.0, 0.44, s * 0.27], [0.0, 0.5, s * 0.36], [-0.02, 0.69, s * 0.36]], 0.024, iron);
      k.clay(limb([-0.17, 0.71, s * 0.355], [0.17, 0.71, s * 0.355], 0.044, 0.044), [[-0.24, 0.64, s * 0.355 - 0.07], [0.24, 0.78, s * 0.355 + 0.07]], 0.032, { col: '#23233a', surf: [0.55, 0, 0, 0] });
    }
    k.tube([[0.08, 0.42, 0.2], [0.16, 0.41, 0.36]], 0.014, { col: '#ff3f5f', surf: GLOSS, seg: 6 });
  },
  /** Fill in both sides. Stamped already. */
  label(k) {
    const card: Col = (x, y) => tint('#f0c98a', '#d9a55e', 0.45 * speck(x * 3, y * 3, 0, 6));
    k.at([0, 0.44, 0], () => {
      k.box(0, -0.34, 0, 0.5, 0.56, 0.035, { col: card, r: 0.012 });
      k.poly([[-0.25, 0.22, 0.017], [0.25, 0.22, 0.017], [0.12, 0.38, 0.017], [-0.12, 0.38, 0.017]], [0, 0, 1], { col: card });
      k.poly([[-0.12, 0.38, -0.017], [0.12, 0.38, -0.017], [0.25, 0.22, -0.017], [-0.25, 0.22, -0.017]], [0, 0, -1], { col: card });
      for (const [a, b] of [[[-0.25, 0.22], [-0.12, 0.38]], [[-0.12, 0.38], [0.12, 0.38]], [[0.12, 0.38], [0.25, 0.22]]] as const) k.tube([[a[0], a[1], 0], [b[0], b[1], 0]], 0.0175, { col: '#d9a55e', seg: 6 });
      for (const s of [-1, 1]) k.at([0, 0.27, s * 0.014], () => k.turned(0, 0, 0, [[0.028, 0], [0.058, 0], [0.058, 0.012], [0.028, 0.014]], { col: '#ff3f5f', surf: GLOSS, seg: 16 }), { rx: (s * PI) / 2 });
      k.tube([[0, 0.27, 0], [0.05, 0.42, 0.05], [0.16, 0.47, 0.02], [0.1, 0.56, -0.03]], 0.012, { col: '#fff1dc', seg: 6 });
      for (const s of [1, -1]) k.at([0, 0, 0], () => {
        // Going this way. No, this way.
        const red = { col: '#e0243f', surf: lit(0.35), seg: 6 } as const;
        k.tube([[0.16, -0.02, 0.026], [0.17, 0.1, 0.026], [0.06, 0.15, 0.026], [-0.12, 0.15, 0.026]], 0.024, red);
        k.poly([[-0.1, 0.225, 0.034], [-0.21, 0.15, 0.034], [-0.1, 0.075, 0.034]], [0, 0, 1], red);
        k.neon('NO', -k.width('NO', 0.15) / 2, -0.12, 0.03, 0.15, '#e0243f', 0.014, 0.35);
        for (let i = 0; i < 2; i++) k.box(0, -0.2 - i * 0.06, 0.022, 0.34 - i * 0.1, 0.022, 0.008, { col: '#8a5a30', r: 0 });
      }, { ry: s > 0 ? 0 : PI });
    });
  },
  /** On duty. Looking along +x, and not pleased with what is there. */
  goose(k) {
    const white: Col = (x, y, z) => tint('#fbf7f0', '#bfc4de', 0.3 * speck(x, y, z, 8) + 0.4 * smooth(0.4, 0.15, y));
    const neck: V3[] = [[0.2, 0.46, 0], [0.32, 0.64, 0], [0.25, 0.84, 0], [0.31, 0.98, 0]];
    k.clay(blend(0.07, egg([-0.02, 0.38, 0], [0.33, 0.2, 0.22]), vine(neck, [0.115, 0.085, 0.07, 0.07], 0.05), egg([0.34, 1.01, 0], [0.115, 0.09, 0.085]), limb([-0.24, 0.42, 0], [-0.46, 0.56, 0], 0.11, 0.03)), [[-0.54, 0.12, -0.28], [0.5, 1.14, 0.28]], 0.052, { col: white, surf: [0.7, 0, 0.03, 0] });
    k.clay(blend(0.02, limb([0.42, 1.0, 0], [0.58, 0.965, 0], 0.052, 0.024), egg([0.44, 1.035, 0], [0.05, 0.035, 0.035])), [[0.36, 0.9, -0.08], [0.64, 1.1, 0.08]], 0.026, { col: '#ff9a2e', surf: GLOSS });
    for (const s of [-1, 1]) {
      // Folded, for the moment.
      k.clay(blend(0.04, egg([-0.08, 0.42, s * 0.205], [0.25, 0.12, 0.05]), limb([-0.2, 0.42, s * 0.2], [-0.42, 0.46, s * 0.12], 0.06, 0.02)), [[-0.48, 0.26, s * 0.18 - 0.12], [0.2, 0.58, s * 0.18 + 0.12]], 0.044, { col: (x, y, z) => (x < -0.2 ? tint('#5b6188', '#8a90b4', speck(x, y, z, 9)) : tint('#e3e6f4', '#a9b0d0', 0.6 * speck(x, y, z, 7))), surf: [0.75, 0, 0.02, 0] });
      k.clay(ball([0.385, 1.035, s * 0.068], 0.026), [[0.34, 0.99, s * 0.068 - 0.045], [0.43, 1.08, s * 0.068 + 0.045]], 0.017, { col: '#12142e', surf: GLOSS });
      k.clay(limb([0.33, 1.1, s * 0.075], [0.45, 1.05, s * 0.058], 0.019, 0.015), [[0.29, 1.0, s * 0.07 - 0.05], [0.49, 1.15, s * 0.07 + 0.05]], 0.018, { col: '#23264a', surf: [0.6, 0, 0, 0] });
      k.tube([[0.02, 0.24, s * 0.09], [0.0, 0.12, s * 0.1], [0.03, 0.03, s * 0.1]], 0.022, { col: '#ff9a2e', seg: 6 });
      for (const t of [-1, 0, 1]) k.tube([[0.02, 0.022, s * 0.1], [0.15, 0.016, s * 0.1 + t * 0.055]], 0.017, { col: '#ff9a2e', seg: 5 });
      // The vest. It is official. It says so.
      k.at([-0.02, 0.4, s * 0.262], () => {
        k.box(0.02, -0.05, 0, 0.2, 0.1, 0.012, { col: '#fff6e2', r: 0.006 });
        k.neon('OK', -k.width('OK', 0.07) / 2 + 0.02, -0.035, 0.012, 0.07, '#e0243f', 0.009, 0.3);
      }, { ry: s > 0 ? 0 : PI });
    }
    k.clay(both(egg([0.0, 0.39, 0], [0.3, 0.222, 0.252]), (x) => max(x - 0.17, -0.16 - x)), [[-0.2, 0.12, -0.3], [0.22, 0.64, 0.3]], 0.05, { col: (x) => (abs(x) > 0.13 ? '#ffd23f' : '#e8344f'), surf: [0.75, 0, 0, 0] });
  },
  /** Portable. It says so. Nobody has ever tested how portable. */
  loo(k) {
    const blue = (_x: number, y: number) => tint('#2f62c8', '#57a0ff', smooth(0.1, 1.7, y));
    k.box(0, 0.05, 0, 1, 1.72, 0.98, { col: blue, r: 0.05, div: 0.25, surf: [0.5, 0, 0, 0] });
    k.box(0, 0, 0, 1.05, 0.08, 1.05, { col: '#23315f', r: 0.02 });
    k.box(0, 1.74, 0, 1.06, 0.09, 1.04, { col: '#e8edff', r: 0.03 });
    k.clay(egg([0, 1.8, 0], [0.5, 0.18, 0.48]), [[-0.55, 1.78, -0.55], [0.55, 2.02, 0.55]], 0.08, { col: '#f6f8ff' });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(s * 0.5, 0.3 + i * 0.34, 0, 0.03, 0.2, 0.7, { col: '#2550a8', r: 0.01 });
    // The door. Shut, technically.
    k.box(0, 0.12, 0.49, 0.74, 1.52, 0.035, { col: '#79b6ff', r: 0.02 });
    k.box(0.29, 0.86, 0.52, 0.06, 0.16, 0.05, { col: '#e8edff', r: 0.015, surf: METAL });
    k.box(0.22, 1.08, 0.515, 0.2, 0.09, 0.02, { col: '#ff2f4a', r: 0.01, surf: lit(0.55) });
    k.box(0, 1.34, 0.515, 0.46, 0.14, 0.02, { col: '#152149', r: 0.01 });
    const w = k.width('OW', 0.09);
    k.neon('OW', -w / 2, 1.365, 0.535, 0.09, '#fff6cf', 0.012, 0.6);
    for (let i = 0; i < 3; i++) k.box(0, 0.24 + i * 0.07, 0.515, 0.4, 0.03, 0.015, { col: '#23315f', r: 0 });
    k.post(-0.36, 1.8, -0.34, 0.055, 0.055, 0.42, { col: '#c3ccf2', surf: METAL, seg: 12 });
    k.turned(-0.36, 2.2, -0.34, [[0.09, 0], [0.09, 0.02], [0, 0.07]], { col: '#8e98cc', surf: METAL, seg: 12 });
  },

  /* ---------- deliveries, and what was by the window ---------- */
  crate(k) {
    const wood: Col = (x, y, z) => tint('#d79a5c', '#9a6536', 0.7 * speck(floor(y * 6.5), x * 1.4, z * 1.4, 4));
    k.box(0, 0.03, 0, 0.84, 0.84, 0.84, { col: wood, r: 0.02, div: 0.14 });
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) k.box(x, 0, z, 0.13, 0.9, 0.13, { col: '#8a5a30', r: 0.02 });
    for (const y of [0.0, 0.78]) for (const s of [-0.43, 0.43]) {
      k.box(0, y, s, 0.84, 0.12, 0.08, { col: '#a56c3a', r: 0.015 });
      k.box(s, y, 0, 0.08, 0.12, 0.84, { col: '#a56c3a', r: 0.015 });
    }
    // Gift-wrapped, up to a point.
    k.box(0, 0.02, 0, 0.17, 0.875, 0.9, { col: '#ff5d98', r: 0.012, surf: [0.3, 0, 0.12, 0] });
    k.box(0, 0.02, 0, 0.9, 0.875, 0.17, { col: '#ff5d98', r: 0.012, surf: [0.3, 0, 0.12, 0] });
    for (const s of [-1, 1]) k.at([s * 0.13, 0.95, 0], () => k.turned(0, -0.05, 0, [[0.05, 0], [0.12, 0.02], [0.12, 0.08], [0.05, 0.1]], { col: '#ff8ab8', surf: [0.3, 0, 0.12, 0], seg: 14 }), { rx: PI / 2, rz: s * 0.3 });
    k.box(0, 0.88, 0, 0.12, 0.13, 0.12, { col: '#ff5d98', r: 0.04, surf: [0.3, 0, 0.12, 0] });
  },
  lid(k) {
    k.turned(0, 0, 0, [[0, 0], [0.42, 0], [0.44, 0.02], [0.44, 0.05], [0.42, 0.07], [0.36, 0.07], [0.35, 0.055], [0, 0.055]], { col: (x, _y, z) => tint('#8a93bb', '#4e567f', 0.7 * speck(x, 0, z, 14)), surf: [0.42, 0.7, 0, 0], seg: 28 });
    for (const r of [0.1, 0.2, 0.29]) k.turned(0, 0.05, 0, [[r - 0.022, 0], [r - 0.014, 0.022], [r + 0.014, 0.022], [r + 0.022, 0]], { col: '#a5afdb', surf: METAL, seg: 26 });
    for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.box(0, 0.05, 0.22, 0.035, 0.02, 0.2, { col: '#a5afdb', r: 0.006, surf: METAL }), { ry: (i / 6) * 2 * PI });
  },
  /** What is under the lid, more or less. */
  hole(k) {
    k.turned(0, 0, 0, [[0.62, 0], [0.61, 0.035], [0.5, 0.045], [0.475, 0.016]], { col: '#8a93bb', surf: [0.42, 0.7, 0, 0], seg: 32 });
    k.turned(0, 0.014, 0, [[0.48, 0], [0, 0.002]], { col: (x, _y, z) => tint('#020309', '#1a2146', smooth(0.1, 0.5, x + z) * 0.8), surf: [1, 0, 0, 0], seg: 30 });
  },
  boot(k) {
    k.clay(blend(0.05, limb([0, 0.42, -0.1], [0, 0.14, -0.09], 0.105, 0.095), limb([0, 0.105, -0.08], [0, 0.085, 0.17], 0.09, 0.085)), [[-0.16, 0, -0.24], [0.16, 0.54, 0.3]], 0.03, { col: (_x, y) => (y > 0.44 ? '#e8c89a' : tint('#7a4738', '#a5654c', smooth(0.05, 0.3, y))), surf: [0.5, 0, 0, 0] });
    k.box(0, 0, 0.04, 0.2, 0.05, 0.44, { col: '#1c1f3a', r: 0.02 });
    for (let i = 0; i < 4; i++) k.tube([[-0.05, 0.2 + i * 0.055, 0.0 - i * 0.006], [0.05, 0.215 + i * 0.055, 0.0 - i * 0.006]], 0.011, { col: '#fff1dc', seg: 5 });
  },
  pot(k) {
    k.turned(0, 0, 0, [[0, 0.01], [0.13, 0], [0.15, 0.02], [0.2, 0.24], [0.235, 0.25], [0.235, 0.32], [0.2, 0.325], [0.19, 0.28], [0, 0.28]], { col: (x, y, z) => (hypot(x, z) < 0.18 && y > 0.26 ? '#4a2e36' : tint('#d9693a', '#a8482a', 0.6 * speck(x, y, z, 10))), seg: 22 });
    k.tube([[0, 0.28, 0], [0.02, 0.42, 0.01], [0, 0.56, 0]], 0.018, { col: '#2f9a6c', seg: 6 });
    for (let i = 0; i < 5; i++) k.at([0, 0.28, 0], () => k.clay(limb([0, 0.02, 0.03], [0, 0.17, 0.15], 0.035, 0.012), [[-0.06, -0.03, -0.03], [0.06, 0.2, 0.19]], 0.025, { col: '#3fb980' }), { ry: (i / 5) * 2 * PI });
    for (let i = 0; i < 6; i++) k.at([0, 0.59, 0], () => k.clay(ball([0, 0, 0.07], 0.05), [[-0.06, -0.06, 0.01], [0.06, 0.06, 0.13]], 0.025, { col: '#ff5d98' }), { ry: (i / 6) * 2 * PI });
    k.clay(ball([0, 0.6, 0], 0.055), [[-0.07, 0.53, -0.07], [0.07, 0.67, 0.07]], 0.025, { col: '#ffd23f' });
  },
  toaster(k) {
    k.box(0, 0.03, 0, 0.5, 0.32, 0.32, { col: '#dfe6ff', r: 0.09, div: 0.12, surf: [0.16, 0.85, 0, 0] });
    k.box(0, 0, 0, 0.46, 0.05, 0.28, { col: '#23274a', r: 0.02 });
    for (const z of [-0.065, 0.065]) {
      k.box(0, 0.335, z, 0.34, 0.018, 0.06, { col: '#16162a', r: 0.004 });
      k.box(z * 0.3, 0.3, z, 0.27, 0.16, 0.042, { col: (x, y) => (abs(x) > 0.115 || y > 0.055 ? '#a5652f' : '#f0c070'), r: 0.018 });
    }
    k.box(0.27, 0.2, 0, 0.05, 0.035, 0.09, { col: '#23274a', r: 0.01 });
    k.turned(0.2, 0.1, 0.16, [[0, 0], [0.03, 0.005], [0.03, 0.02], [0, 0.02]], { col: '#ff5d8f', seg: 10 });
  },
  piano(k) {
    const lacquer: Col = (x, y, z) => tint('#4a2a3a', '#2c1826', 0.6 * speck(x * 0.6, y * 3, z, 5));
    const sheen: Surface = [0.16, 0, 0, 0];
    k.box(0, 0.08, -0.12, 1.5, 1.12, 0.42, { col: lacquer, r: 0.03, div: 0.3, surf: sheen });
    k.box(0, 1.19, -0.11, 1.58, 0.05, 0.5, { col: '#5a3448', r: 0.02, surf: sheen });
    k.box(0, 0.54, 0.2, 1.5, 0.1, 0.34, { col: lacquer, r: 0.02, surf: sheen });
    k.box(0, 0.635, 0.22, 1.36, 0.03, 0.22, { col: (x) => (abs(((x + 5) * 18) % 1) < 0.1 ? '#a5a5b8' : '#ffffff'), r: 0, div: 0.028, surf: GLOSS });
    for (let i = 0; i < 24; i++) if (![2, 6].includes(i % 7)) k.box(-0.64 + i * 0.0555, 0.66, 0.175, 0.03, 0.022, 0.13, { col: '#16162a', r: 0, surf: GLOSS });
    for (const x of [-0.68, 0.68]) {
      k.box(x, 0, 0.3, 0.08, 0.56, 0.08, { col: '#3a2030', r: 0.02, surf: sheen });
      k.box(x, 0, 0.02, 0.1, 0.09, 0.66, { col: '#3a2030', r: 0.02, surf: sheen });
    }
    // Somebody was in the middle of something.
    k.box(0.05, 0.82, 0.115, 0.42, 0.28, 0.02, { col: '#fff6e4', r: 0 });
    for (let i = 0; i < 5; i++) k.box(0.05, 0.86 + i * 0.045, 0.127, 0.34, 0.012, 0.004, { col: '#8a86a8', r: 0 });
    for (const x of [-0.1, 0, 0.1]) k.box(x, 0.06, 0.12, 0.05, 0.02, 0.1, { col: '#ffc857', r: 0.008, surf: GOLD });
  },

  /* ---------- Hoot Loot ---------- */
  token(k) {
    const R = 0.27, T = 0.052;
    k.clay(coin(R, T, owlFace(0.24), 0.038), [[-0.3, -0.3, -0.09], [0.3, 0.3, 0.09]], 0.0158, {
      col: (x, y, z) => {
        const r = hypot(x, y);
        const up = abs(z) > T - 0.012;
        return r < R - 0.04 && !up ? '#d98a1f' : r > R - 0.045 ? '#ffd257' : '#ffe07a';
      },
      surf: [0.24, 0.92, 0.07, 0],
    });
    // Milled edge.
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * PI;
      k.at([R * sin(a), R * cos(a), 0], () => k.box(0, -0.004, 0, 0.018, 0.012, T * 1.5, { col: '#f0b23a', r: 0, surf: GOLD }), { rz: -a });
    }
  },
  /* ---------- food ---------- */
  /** Point down, crust up, so that it reads as pizza from across the road. */
  slice(k) {
    const [TIP, LONG, HALF] = [-0.4, 0.86, 0.4];
    const topping: ReadonlyArray<readonly [number, number, number]> = [[0.02, 0.02, 0.095], [-0.13, 0.22, 0.09], [0.15, 0.21, 0.085]];
    const shape: Sdf = (x, y, z) => {
      const r = hypot(x, y - TIP);
      const a = abs(atan2(x, y - TIP));
      const crust = r > LONG - 0.15;
      const thick = crust ? 0.085 - 0.9 * max(0, abs(r - LONG + 0.075) - 0.03) : 0.05;
      // Cheese has opinions about gravity.
      const drip = 0.03 * sin(x * 26) * smooth(0.12, 0.5, r);
      return max(abs(z) - thick, r - LONG, (a - HALF) * r * 0.9 - (crust ? 0.02 : drip * 0.5) - 0.012);
    };
    k.clay(shape, [[-0.46, -0.46, -0.13], [0.46, 0.5, 0.13]], 0.019, {
      col: (x, y, z) => {
        const r = hypot(x, y - TIP);
        if (r > LONG - 0.16) return tint('#e8a24c', '#a85f2a', 0.6 * speck(floor(x * 16), floor(y * 16), 1, 3));
        if (abs(z) < 0.03) return '#f2c77a';
        return tint('#ffcf4d', '#ff9d3a', 0.75 * speck(floor(x * 13), floor(y * 13), 2, 5));
      },
      surf: [0.42, 0, 0.06, 0],
    });
    for (const [x, y, r] of topping) for (const s of [-1, 1]) k.at([x, y, s * 0.048], () => k.turned(0, 0, 0, [[r, 0], [r, 0.016], [r * 0.8, 0.028], [0, 0.026]], { col: '#d43d33', surf: [0.35, 0, 0.05, 0], seg: 14 }), { rx: (s * PI) / 2 });
  },
  /** All of it, on the pan it came on. */
  feast(k) {
    k.turned(0, 0, 0, [[0.2, 0], [0.62, 0.02], [0.68, 0.07], [0.64, 0.08], [0.6, 0.05], [0, 0.045]], { col: '#8e98cc', surf: METAL, seg: 30 });
    k.turned(0, 0.05, 0, [[0.5, 0], [0.585, 0.03], [0.59, 0.09], [0.53, 0.115], [0.48, 0.075], [0, 0.07]], { col: (x: number, y: number, z: number) => (hypot(x, z) > 0.475 ? tint('#e8a24c', '#a85f2a', 0.6 * speck(floor(x * 16), 1, floor(z * 16), 3)) : tint('#ffcf4d', '#ff9d3a', 0.75 * speck(floor(x * 12), 2, floor(z * 12), 5))), surf: [0.42, 0, 0.08, 0], seg: 34 });
    for (let i = 0; i < 9; i++) {
      const [a, r] = [i * 2.4, i ? 0.17 + 0.03 * i : 0];
      k.turned(r * sin(a), 0.115, r * cos(a), [[0.095, 0], [0.095, 0.014], [0.08, 0.026], [0, 0.024]], { col: '#d43d33', surf: [0.35, 0, 0.05, 0], seg: 14 });
    }
    // Eight people, eight slices. That is the idea, anyway.
    for (let i = 0; i < 4; i++) k.at([0, 0.121, 0], () => k.box(0, 0, 0, 0.012, 0.004, 0.98, { col: '#c9782f', r: 0 }), { ry: (i / 4) * PI });
  },
  chip(k) {
    const R = 0.36, T = 0.07;
    const spot = (x: number, y: number) => cos(atan2(x, y) * 8) > 0.35;
    k.clay(coin(R, T, owlFace(0.27), 0.08), [[-0.4, -0.4, -0.11], [0.4, 0.4, 0.11]], 0.0212, {
      col: (x, y, z) => {
        const r = hypot(x, y);
        if (r > R - 0.085) return spot(x, y) ? '#fff6e6' : '#8a3fe0';
        return abs(z) > T - 0.014 ? '#ffe07a' : '#6a2ac0';
      },
      surf: [0.32, 0.12, 0.08, 0],
    });
  },
  /** Worth five. Cut like a stone, with the house owl inside it. */
  gem(k) {
    const face = owlFace(0.2);
    const cut: Sdf = (x, y, z) => {
      let d = y - 0.25;
      // Eight sides, a shallow crown and a deep point.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI + PI / 8;
        const out = x * cos(a) + z * sin(a) * 1.35;
        d = max(d, out * 0.62 + y * 0.78 - 0.31, out * 0.8 - (y + 0.42) * 0.6);
      }
      return d;
    };
    k.clay((x, y, z) => min(cut(x, y, z), max(face(x, y - 0.03, abs(z) - 0.24), abs(z) - 0.285)), [[-0.46, -0.48, -0.36], [0.46, 0.32, 0.36]], 0.0235, {
      col: (x, y, z) => (cut(x, y, z) > 0.006 ? '#ffffff' : tint(cos(atan2(x, z) * 8) > 0 ? '#1277d6' : '#3fb4f2', cos(atan2(x, z) * 8) > 0 ? '#7fdcff' : '#d3f6ff', smooth(-0.02, 0.25, y))),
      surf: [0.06, 0.2, 0.05, 0],
    });
  },
  /** Worth ten. Somebody's best feather, dipped. */
  plume(k) {
    const leaf: Sdf = (x, y, z) => {
      const t = clamp((y + 0.4) / 1.05);
      const bend = 0.2 * sin(t * 2.5) - 0.06;
      const u = abs(x - bend);
      const wide = 0.215 * sin(PI * clamp(0.1 + t * 0.9)) ** 0.7 * (1 - 0.12 * max(0, sin(y * 34 + u * 30)));
      const barb = 0.007 * sin(y * 62 - u * 70);
      return max(max(u - wide, -y - 0.3, y - 0.65), abs(z + u * u * 1.6) - 0.028 - barb * smooth(0.02, 0.05, u)) * 0.7;
    };
    const quill = vine([[0.02, -0.52, 0], [-0.05, -0.32, 0], [0.07, 0.1, 0.01], [0.09, 0.4, 0.01], [0.02, 0.62, 0]], [0.02, 0.032, 0.028, 0.02, 0.008], 0.01);
    k.clay(join(leaf, quill), [[-0.32, -0.56, -0.16], [0.4, 0.7, 0.1]], 0.0225, { col: (x, y, z) => (quill(x, y, z) < 0.004 ? '#fff0b8' : tint('#d98a1f', '#ffe07a', smooth(-0.3, 0.45, y))), surf: [0.2, 0.9, 0.14, 0] });
  },
  feather(k) {
    // A folded leaf with a quill. Flat enough to flutter, simple enough to throw two hundred.
    const n = 7;
    const row = (i: number): [y: number, w: number, z: number] => {
      const f = i / n;
      return [0.05 + f * 0.33, 0.068 * Math.pow(sin(PI * min(1, f * 0.93 + 0.07)), 0.7), 0.5 * (f - 0.4) ** 2 * 0.22];
    };
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const face of [1, -1]) {
      const [y0, w0, z0] = row(i);
      const [y1, w1, z1] = row(i + 1);
      const quad: V3[] = [[0, y0, z0], [s * w0, y0 - 0.02, z0 + 0.022], [s * w1, y1 - 0.02, z1 + 0.022], [0, y1, z1]];
      k.poly(s * face > 0 ? quad : quad.toReversed(), [-s * 0.3 * face, 0, face], { col: (x, _y) => tint('#ffffff', '#b9b7d2', (abs(x) / 0.07) * 0.5 + (i % 2) * 0.14), surf: [0.8, 0, 0, 1] });
    }
    k.tube([[0, 0, 0.02], [0, 0.09, 0.006]], 0.006, { col: '#e9e6f4' });
  },
  shard(k) {
    k.poly([[0, 0.09, 0], [-0.06, -0.05, 0.01], [0.07, -0.06, -0.01]], [0, 0, 1], { col: '#dff1ff', surf: [0.05, 0.2, 0.12, 0] });
    k.poly([[0.07, -0.06, -0.01], [-0.06, -0.05, 0.01], [0, 0.09, 0]], [0, 0, -1], { col: '#dff1ff', surf: [0.05, 0.2, 0.12, 0] });
  },
  chunk: (k) => k.clay(relief(egg([0, 0, 0], [0.1, 0.075, 0.085]), (x, y, z) => 0.03 * sin(x * 40) * sin(y * 35 + 1) * sin(z * 38)), [[-0.14, -0.12, -0.13], [0.14, 0.12, 0.13]], 0.04, { col: '#ffffff', surf: [0.85, 0, 0, 1] }),
  puff: (k) => k.clay(relief(ball([0, 0, 0], 0.42), (x, y, z) => 0.06 * abs(sin(x * 9 + 1) * sin(y * 8) * sin(z * 9))), [[-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]], 0.11, { col: '#ffffff', surf: [1, 0, 0, 1] }),

  /* ---------- what the afterlife is made of ---------- */
  skeleton(k) {
    const bone = { col: '#f4f7ff', surf: [0.6, 0, 0.35, 0] as [number, number, number, number] };
    k.clay(blend(0.04, egg([0, 1.0, 0.02], [0.24, 0.22, 0.22]), egg([0, 0.86, 0.1], [0.12, 0.08, 0.1])), [[-0.3, 0.72, -0.25], [0.3, 1.26, 0.27]], 0.036, { ...bone, col: (x, y, z) => (z > 0.08 && hypot(abs(x) - 0.1, y - 1.0) < 0.075 ? '#0c0f24' : '#f4f7ff') });
    k.clay(limb([0, 0.93, 0.2], [0, 0.85, 0.33], 0.045, 0.012), [[-0.07, 0.8, 0.12], [0.07, 1.0, 0.37]], 0.022, bone);
    k.tube([[0, 0.8, -0.02], [0, 0.5, -0.05], [0, 0.32, 0]], 0.035, { ...bone, seg: 8 });
    for (let i = 0; i < 4; i++) k.tube(Array.from({ length: 11 }, (_, q) => {
      const a = (q / 10) * 2 * PI * 0.86 + 0.44;
      const r = 0.2 - abs(i - 1) * 0.022;
      return [sin(a + PI) * r, 0.74 - i * 0.095, 0.02 + cos(a + PI) * r * 0.8] as V3;
    }), 0.018, bone);
    for (const s of [-1, 1]) {
      k.tube([[s * 0.17, 0.74, 0], [s * 0.36, 0.62, 0.02], [s * 0.47, 0.42, 0.06]], 0.022, bone);
      k.tube([[s * 0.08, 0.32, 0], [s * 0.12, 0.17, 0.05], [s * 0.12, 0.03, 0]], 0.024, bone);
      for (const d of [-0.05, 0, 0.05]) k.tube([[s * 0.12, 0.03, 0], [s * 0.12 + d, 0.02, 0.12]], 0.014, bone);
    }
  },
  roast(k) {
    k.turned(0, 0, 0, [[0, 0], [0.42, 0.0], [0.55, 0.05], [0.53, 0.065], [0.4, 0.03], [0, 0.03]], { col: '#e6ecff', seg: 28, surf: [0.2, 0.4, 0, 0] });
    for (let i = 0; i < 14; i++) k.clay(egg([0.4 * sin(i * 0.449), 0.07, 0.4 * cos(i * 0.449)], [0.1, 0.035, 0.08]), [[0.4 * sin(i * 0.449) - 0.12, 0.02, 0.4 * cos(i * 0.449) - 0.12], [0.4 * sin(i * 0.449) + 0.12, 0.13, 0.4 * cos(i * 0.449) + 0.12]], 0.04, { col: '#5fb84a' });
    k.clay(blend(0.08, egg([0, 0.24, 0], [0.27, 0.2, 0.32]), mirror(limb([0.2, 0.24, 0.14], [0.26, 0.3, 0.32], 0.1, 0.045))), [[-0.42, 0.02, -0.36], [0.42, 0.52, 0.46]], 0.043, { col: (x, y, z) => tint('#a3501c', '#e59a3e', 0.3 + 0.7 * smooth(0.1, 0.42, y) * (0.7 + 0.3 * speck(x, y, z, 12))), surf: [0.22, 0, 0, 0] });
    for (const s of [-1, 1]) k.clay(blend(0.02, limb([s * 0.27, 0.31, 0.34], [s * 0.29, 0.34, 0.45], 0.022), ball([s * 0.28, 0.36, 0.47], 0.033), ball([s * 0.31, 0.335, 0.47], 0.033)), [[s * 0.29 - 0.08, 0.26, 0.28], [s * 0.29 + 0.08, 0.42, 0.53]], 0.02, { col: '#fff6e6' });
  },
  ufo(k) {
    k.turned(0, 0, 0, [[0, 0], [0.4, 0], [0.55, 0.08], [1.05, 0.2], [1.1, 0.25], [1.05, 0.3], [0.5, 0.46], [0.42, 0.48]], { col: (x, y, z) => tint('#a9b4e6', '#6f7bbb', 0.5 + 0.5 * cos(atan2(x, z) * 10) * (y > 0.3 ? 1 : 0)), seg: 32, surf: [0.24, 0.8, 0, 0] });
    k.turned(0, 0.45, 0, Array.from({ length: 7 }, (_, i) => [0.42 * cos((i / 6) * PI * 0.5), 0.36 * sin((i / 6) * PI * 0.5)] as [number, number]), { col: '#9ff5dc', seg: 24, surf: [0.08, 0.1, 0.22, 0] });
    for (let i = 0; i < 12; i++) k.clay(ball([1.0 * sin(i * 0.5236), 0.18, 1.0 * cos(i * 0.5236)], 0.055), [[1.0 * sin(i * 0.5236) - 0.07, 0.11, 1.0 * cos(i * 0.5236) - 0.07], [1.0 * sin(i * 0.5236) + 0.07, 0.25, 1.0 * cos(i * 0.5236) + 0.07]], 0.036, { col: i % 2 ? '#6ff2cf' : '#ffd76b', surf: lit(1) });
  },
  halo: (k) => void k.tube(Array.from({ length: 29 }, (_, i) => [0.2 * sin((i / 28) * 2 * PI), 0, 0.2 * cos((i / 28) * 2 * PI)] as V3), 0.026, { col: '#ffe9a0', surf: lit(1), seg: 8 }),
  flower(k) {
    k.tube([[0, 0, 0], [0.02, 0.16, 0], [0, 0.3, 0.02]], 0.014, { col: '#4aa85a' });
    for (let i = 0; i < 6; i++) k.clay(egg([0.085 * sin(i * 1.047), 0.32, 0.02 + 0.085 * cos(i * 1.047)], [0.05, 0.02, 0.05]), [[0.085 * sin(i * 1.047) - 0.06, 0.29, 0.085 * cos(i * 1.047) - 0.05], [0.085 * sin(i * 1.047) + 0.06, 0.35, 0.085 * cos(i * 1.047) + 0.09]], 0.03, { col: '#ffffff' });
    k.clay(ball([0, 0.335, 0.02], 0.045), [[-0.06, 0.28, -0.04], [0.06, 0.39, 0.08]], 0.026, { col: '#ffc857' });
  },
  /**
   * Everything you own, over your shoulder. Hangs from its knot, which is the
   * origin, with the picture facing backwards so the person chasing you can see it.
   */
  swag(k) {
    const sack: Sdf = relief(blend(0.16, egg([0, -0.46, 0], [0.37, 0.36, 0.34]), limb([0, -0.2, 0], [0, 0.0, 0], 0.17, 0.07), egg([0, 0.1, 0], [0.13, 0.05, 0.13])), (x, y, z) => 0.02 * sin(atan2(x, z) * 9 + y * 3) * smooth(-0.6, -0.02, y) + 0.008 * speck(x, y, z, 14));
    k.clay(sack, [[-0.46, -0.9, -0.44], [0.46, 0.2, 0.44]], 0.046, { col: (x, y, z) => tint(tint('#cf9f62', '#ffeec2', smooth(-0.85, -0.3, y)), '#a3713f', 0.2 * speck(x, y, z, 9)), surf: [0.88, 0, 0, 0] });
    k.tube(Array.from({ length: 19 }, (_, i) => [0.092 * sin((i / 9) * PI), -0.005 + (i > 9 ? 0.026 : 0), 0.092 * cos((i / 9) * PI)] as V3), 0.026, { col: '#c8443a', surf: [0.8, 0, 0, 0], seg: 7 });
    for (const s of [-1, 1]) k.tube([[0, 0, -0.09], [s * 0.07, -0.06, -0.13], [s * 0.1, -0.17, -0.19]], 0.018, { col: '#c8443a', surf: [0.8, 0, 0, 0], seg: 6 });
    // An owl on it, so nobody can say they did not know whose money it was.
    k.at([0, -0.46, -0.335], () => k.clay(both(owlFace(0.27), (_x, _y, z) => abs(z) - 0.026), [[-0.3, -0.3, -0.06], [0.3, 0.3, 0.06]], 0.017, { col: '#5a3018', surf: [0.85, 0, 0, 0] }), { ry: PI });
    // A patch. It has been a long career.
    k.at([0.27, -0.6, -0.17], () => k.box(0, 0, 0, 0.17, 0.15, 0.03, { col: '#7f9ad0', r: 0.012 }), { ry: 2.1, rz: 0.2 });
  },
  crown(k) {
    k.turned(0, 0, 0, [[0.17, 0], [0.175, 0.01], [0.18, 0.07], [0.165, 0.07], [0.16, 0]], { col: '#ffcf4a', surf: GOLD, seg: 24 });
    for (let i = 0; i < 5; i++) k.at([0.172 * sin(i * 1.2566), 0.06, 0.172 * cos(i * 1.2566)], () => {
      k.turned(0, 0, 0, [[0.055, 0], [0.008, 0.13]], { col: '#ffcf4a', surf: GOLD, seg: 6 });
      k.turned(0, 0.12, 0, [[0, 0], [0.024, 0.02], [0, 0.045]], { col: i % 2 ? '#ff5d8f' : '#6ff2cf', surf: [0.1, 0.1, 0.35, 0], seg: 8 });
    }, { ry: i * 1.2566 });
  },

  /* ---------- hats: the seat is the origin ---------- */
  hat_beanie(k) {
    k.clay(relief(both(egg([0, 0.02, 0], [0.24, 0.23, 0.24]), (_x, y) => -y), (x, _y, z) => 0.007 * sin(atan2(x, z) * 26)), [[-0.27, -0.02, -0.27], [0.27, 0.28, 0.27]], 0.032, { col: '#2f7fd0', surf: [0.92, 0, 0, 0] });
    k.clay(relief((x, y, z) => hypot(hypot(x, z) - 0.235, (y - 0.02) * 0.7) - 0.034, (x, _y, z) => 0.008 * sin(atan2(x, z) * 34)), [[-0.3, -0.06, -0.3], [0.3, 0.1, 0.3]], 0.029, { col: '#f3f6ff', surf: [0.92, 0, 0, 0] });
    k.clay(relief(ball([0, 0.28, 0], 0.075), (x, y, z) => 0.016 * speck(x, y, z, 40)), [[-0.1, 0.18, -0.1], [0.1, 0.38, 0.1]], 0.026, { col: '#f3f6ff', surf: [0.95, 0, 0, 0] });
  },
  hat_cone: (k) => void k.at([0, -0.02, 0], () => PIECES.cone!(k), { s: 1.05 }),
  /** Worn on the eyes: lens centres 0.2 apart, origin between them. The game scales it to the face. */
  hat_shades(k) {
    for (const s of [-1, 1]) {
      k.clay(both(egg([s * 0.1, -0.012, 0], [0.092, 0.075, 0.05]), (_x, y) => y - 0.042), [[s * 0.1 - 0.11, -0.1, -0.06], [s * 0.1 + 0.11, 0.06, 0.06]], 0.013, { col: (_x, y) => tint('#0b0d1f', '#3a2f72', smooth(-0.08, 0.05, y)), surf: [0.05, 0.35, 0, 0] });
      k.tube([[s * 0.18, 0.03, 0.01], [s * 0.225, 0.034, -0.05], [s * 0.235, 0.02, -0.2]], 0.011, { col: '#11142b', surf: GLOSS, seg: 6 });
    }
    k.box(0, 0.022, 0.012, 0.4, 0.024, 0.05, { col: '#11142b', r: 0.008, surf: GLOSS });
  },
  hat_party(k) {
    k.turned(0, 0, 0, [[0.19, 0], [0.012, 0.42]], { col: (x, y, z) => (sin(y * 34 + atan2(x, z)) > 0 ? '#ff5d8f' : '#ffd76b'), seg: 20, surf: [0.45, 0, 0, 0] });
    k.clay(relief(ball([0, 0.44, 0], 0.055), (x, y, z) => 0.015 * speck(x, y, z, 50)), [[-0.08, 0.36, -0.08], [0.08, 0.52, 0.08]], 0.022, { col: '#6ff2cf', surf: [0.9, 0, 0.05, 0] });
  },
  hat_topper(k) {
    k.turned(0, 0, 0, [[0, 0], [0.31, 0.0], [0.33, 0.015], [0.31, 0.035], [0.2, 0.035], [0.195, 0.09]], { col: '#2a2f5c', seg: 24, surf: [0.4, 0, 0, 0] });
    k.turned(0, 0.085, 0, [[0.198, 0], [0.198, 0.07]], { col: '#ff5d8f', seg: 24, surf: [0.5, 0, 0, 0] });
    k.turned(0, 0.15, 0, [[0.195, 0], [0.215, 0.22], [0.205, 0.24], [0, 0.24]], { col: '#2a2f5c', seg: 24, surf: [0.4, 0, 0, 0] });
  },
  hat_chef(k) {
    k.turned(0, 0, 0, [[0.19, 0], [0.2, 0.01], [0.2, 0.15]], { col: '#eef2ff', seg: 22 });
    k.clay(blend(0.05, ...Array.from({ length: 6 }, (_, i) => egg([0.13 * sin((i / 6) * 2 * PI), 0.25, 0.13 * cos((i / 6) * 2 * PI)], [0.125, 0.12, 0.125])), egg([0, 0.3, 0], [0.16, 0.12, 0.16])), [[-0.3, 0.1, -0.3], [0.3, 0.45, 0.3]], 0.034, { col: '#ffffff', surf: [0.85, 0, 0, 0] });
  },
  hat_headphones(k) {
    k.tube(Array.from({ length: 13 }, (_, i) => [0.27 * cos((i / 12) * PI), -0.12 + 0.24 * sin((i / 12) * PI), 0] as V3), 0.026, { col: '#eef2ff', surf: [0.3, 0, 0, 0], seg: 8 });
    for (const s of [-1, 1]) k.at([s * 0.25, -0.16, 0], () => k.turned(0, 0, 0, [[0, 0], [0.1, 0], [0.11, 0.03], [0.1, 0.09], [0.05, 0.11], [0, 0.11]], { col: (_x, y) => (y < 0.03 ? '#2a2f5c' : '#ff5d8f'), seg: 16, surf: [0.35, 0, 0, 0] }), { rz: (-s * PI) / 2 });
  },
};

/** The colours of an umbrella that would like not to be noticed, except for one of them. */
const canopy = (a: number): string => {
  const n = ((floor(((a + PI / 8) / (2 * PI)) * 8) % 8) + 8) % 8;
  return n === 3 ? '#ff5d98' : n % 2 ? '#5a46b8' : '#33277a';
};
/** What you hold it by. It has seen what you are about to do. */
function duckHandle(k: Kit): void {
  const body = blend(0.035, vine([[0, 0, 0], [0, -0.12, 0], [0.015, -0.2, 0.05], [0.0, -0.215, 0.13]], [0.034, 0.036, 0.04, 0.045], 0.03), ball([0, -0.185, 0.17], 0.066));
  k.clay(body, [[-0.12, -0.3, -0.08], [0.12, 0.05, 0.28]], 0.026, { col: (_x, y) => tint('#a8703a', '#e0a662', smooth(-0.26, -0.05, y)), surf: [0.3, 0, 0, 0] });
  k.clay(egg([0, -0.2, 0.25], [0.042, 0.018, 0.05]), [[-0.07, -0.24, 0.18], [0.07, -0.16, 0.32]], 0.014, { col: '#ff9a2e', surf: GLOSS });
  for (const s of [-1, 1]) k.clay(ball([s * 0.05, -0.16, 0.2], 0.017), [[s * 0.05 - 0.03, -0.19, 0.17], [s * 0.05 + 0.03, -0.13, 0.23]], 0.01, { col: '#16122e', surf: GLOSS });
}

function lampPost(k: Kit, broken: boolean): void {
  const S = { col: '#3d467f', surf: [0.42, 0.45, 0, 0] as [number, number, number, number], seg: 12 };
  k.turned(0, 0, 0, [[0, 0], [0.21, 0], [0.22, 0.05], [0.16, 0.1], [0.13, 0.26], [0.09, 0.32], [0.065, 0.4]], S);
  if (broken) {
    // Bent double, still sparking, still somehow on the clock.
    const pts: V3[] = [[0, 0.38, 0], [0, 1.2, 0], [0.12, 1.75, 0.04], [0.5, 2.05, 0.1], [0.92, 1.9, 0.16], [1.12, 1.45, 0.2]];
    k.tube(pts, 0.055, { ...S, seg: 10 });
    k.at([1.14, 1.4, 0.2], () => {
      k.turned(0, -0.4, 0, [[0.1, 0.4], [0.24, 0.32], [0.26, 0.28], [0.17, 0.02], [0.12, 0]].toReversed() as Array<[number, number]>, { col: '#2b2f52', seg: 8 });
      k.tube([[0.04, -0.4, 0], [0.1, -0.52, 0.05], [0.02, -0.62, 0.1]], 0.012, { col: '#ffc857', surf: lit(0.8) });
    }, { rz: 0.35 });
    return;
  }
  k.tube([[0, 0.38, 0], [0, 2.42, 0]], 0.05, S);
  k.turned(0, 1.3, 0, [[0.05, 0], [0.085, 0.025], [0.05, 0.05]], S);
  k.turned(0, 2.4, 0, [[0.05, 0], [0.13, 0.05], [0.16, 0.1]], S);
  k.turned(0, 2.5, 0, [[0.13, 0], [0.21, 0.34]], { col: '#ffe6ae', surf: lit(1), seg: 8 });
  for (let i = 0; i < 4; i++) k.tube([[0.14 * sin((i / 4 + 0.125) * 2 * PI), 2.49, 0.14 * cos((i / 4 + 0.125) * 2 * PI)], [0.225 * sin((i / 4 + 0.125) * 2 * PI), 2.85, 0.225 * cos((i / 4 + 0.125) * 2 * PI)]], 0.014, { ...S, seg: 5 });
  k.turned(0, 2.84, 0, [[0.27, 0], [0.28, 0.03], [0.12, 0.16], [0.05, 0.2], [0.04, 0.26], [0, 0.28]], { ...S, seg: 8 });
}

/**
 * The Nest Egg bank's van. Nose toward +x. It has a golden egg on the roof,
 * in a nest, because somebody in marketing was not going to be talked out of it.
 */
function cashVan(k: Kit, open: boolean): void {
  const S: [number, number, number, number] = [0.32, 0.1, 0, 0];
  const mint: Col = (x, y, z) => tint(tint('#4fbf9f', '#b4f7da', smooth(0.3, 1.3, y)), '#ffffff', 0.06 * speck(x, y, z, 5));
  const green = '#12503f';
  k.box(-0.44, 0.3, 0, 2.12, 1.3, 1.44, { col: mint, r: 0.13, div: 0.3, surf: S });
  k.box(-0.44, 0.27, 0, 2.18, 0.24, 1.5, { col: green, r: 0.06, div: 0.4, surf: S });
  // A pale lid with a dark edge: it is mostly seen from above.
  k.box(-0.44, 1.5, 0, 2.18, 0.09, 1.5, { col: green, r: 0.04, div: 0.4, surf: S });
  k.box(-0.44, 1.56, 0, 1.98, 0.08, 1.3, { col: '#c4fbe4', r: 0.04, div: 0.3, surf: S });
  for (const s of [-1, 1]) k.box(-0.44, 1.6, s * 0.56, 1.8, 0.05, 0.07, { col: '#f0b93a', r: 0.02, surf: GOLD });
  k.box(-0.44, 0.62, 0, 2.15, 0.07, 1.475, { col: '#f0b93a', r: 0.02, div: 0.4, surf: GOLD });
  // Cab, with armour where most vans have optimism.
  k.box(1.04, 0.3, 0, 1.02, 0.66, 1.4, { col: mint, r: 0.13, div: 0.3, surf: S });
  k.box(1.04, 0.27, 0, 1.08, 0.22, 1.46, { col: green, r: 0.06, div: 0.4, surf: S });
  k.clay(both(egg([0.78, 0.86, 0], [0.62, 0.64, 0.74]), (_x, y) => max(0.84 - y, y - 1.34)), [[0.4, 0.78, -0.78], [1.45, 1.4, 0.78]], 0.08, { col: (_x, y) => tint('#141a3c', '#5a72c4', smooth(0.9, 1.35, y)), surf: [0.08, 0.1, 0, 0] });
  k.box(0.84, 1.28, 0, 0.98, 0.16, 1.22, { col: mint, r: 0.07, div: 0.3, surf: S });
  // Heavy brows over the windscreen. It has had a long week.
  for (const s of [-1, 1]) {
    k.at([1.33, 1.2, s * 0.32], () => k.box(0, 0, 0, 0.16, 0.13, 0.56, { col: green, r: 0.05 }), { rx: s * 0.2 });
    k.at([1.56, 0.66, s * 0.47], () => k.turned(0, 0, 0, [[0, 0.05], [0.12, 0.035], [0.14, 0]], { col: '#fff3cf', surf: lit(0.75), seg: 14 }), { rz: -PI / 2 });
    k.tube([[1.62, 0.34, s * 0.3], [1.7, 0.5, s * 0.3], [1.66, 0.82, s * 0.3]], 0.035, { col: '#dfe6ff', surf: METAL });
    for (const x of [-1.05, 1.02]) wheel(k, x, s * 0.66, 0.32, s as 1 | -1);
    k.box(1.0, 0.86, s * 0.705, 0.2, 0.05, 0.03, { col: '#f0b93a', r: 0.012, surf: GOLD });
  }
  k.box(1.64, 0.28, 0, 0.14, 0.16, 1.42, { col: '#dfe6ff', r: 0.05, surf: METAL });
  k.tube([[1.69, 0.56, -0.42], [1.69, 0.56, 0.42]], 0.035, { col: '#dfe6ff', surf: METAL });
  // Rivets, evenly spaced, all of them load-bearing.
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (const y of [0.76, 1.42]) k.at([-1.36 + i * 0.265, y, s * 0.722], () => k.turned(0, 0, 0, [[0.032, 0], [0.024, 0.018], [0, 0.024]], { col: '#e6fff4', seg: 7, surf: METAL }), { rx: (s * PI) / 2 });
  // The name on both sides, the right way round on both.
  const w = k.width('NEST EGG', 0.27);
  for (const s of [-1, 1]) k.box(-0.44, 0.84, s * 0.71, 1.94, 0.46, 0.05, { col: green, r: 0.03, div: 0.4, surf: S });
  for (const s of [-1, 1]) k.at([-0.44, 0, s * 0.72], () => k.neon('NEST EGG', -w / 2, 0.935, 0.035, 0.27, '#ffe08a', 0.026, 0.5), { ry: s > 0 ? 0 : PI });
  // Lights on the cab roof. They have been flashing since Tuesday.
  k.box(0.98, 1.43, 0, 0.2, 0.05, 0.74, { col: '#1a1f3d', r: 0.02 });
  for (const s of [-1, 1]) k.box(0.98, 1.46, s * 0.2, 0.17, 0.12, 0.28, { col: '#ffae2b', r: 0.05, surf: lit(0.85) });

  // The egg.
  const twig: Sdf = (x, y, z) => hypot(hypot(x + 0.44, z) - 0.4, (y - 1.7) * 1.15) - 0.13;
  k.clay(relief(twig, (x, y, z) => 0.035 * sin(atan2(x + 0.44, z) * 23 + y * 30) + 0.02 * speck(x, y, z, 26)), [[-1.06, 1.52, -0.62], [0.18, 1.92, 0.62]], 0.072, { col: (x, y, z) => tint('#8a5b34', '#d9a85c', speck(x, y, z, 14)), surf: [0.85, 0, 0, 0] });
  const gold: Col = (_x, y) => tint('#e0961c', '#ffdf62', smooth(1.7, 2.35, y));
  const jag = (x: number, z: number) => 2.06 + 0.07 * abs((((atan2(x + 0.44, z) / PI) * 5.5 + 20) % 1) * 2 - 1);
  const shell = egg([-0.44, 2.0, 0], [0.35, 0.47, 0.35]);
  k.clay(open ? both(shell, (x, y, z) => y - jag(x, z)) : shell, [[-0.86, 1.48, -0.42], [-0.02, 2.54, 0.42]], 0.07, { col: gold, surf: GOLD });

  // Round the back.
  const doors = '#7fd6bb';
  if (!open) {
    for (const s of [-1, 1]) {
      k.box(-1.51, 0.5, s * 0.335, 0.07, 0.98, 0.62, { col: doors, r: 0.03, surf: S });
      for (const y of [0.66, 1.3]) k.box(-1.55, y, s * 0.6, 0.05, 0.09, 0.12, { col: '#dfe6ff', r: 0.015, surf: METAL });
    }
    k.at([-1.56, 0.98, 0], () => {
      k.tube(Array.from({ length: 17 }, (_, i) => [0, 0.2 * sin((i / 8) * PI), 0.2 * cos((i / 8) * PI)] as V3), 0.028, { col: '#f0b93a', surf: GOLD });
      for (let i = 0; i < 3; i++) k.tube([[0, 0.2 * sin((i / 3) * PI), 0.2 * cos((i / 3) * PI)], [0, -0.2 * sin((i / 3) * PI), -0.2 * cos((i / 3) * PI)]], 0.018, { col: '#f0b93a', surf: GOLD });
    });
  } else {
    // Whatever was in there has places to be.
    k.box(-1.5, 0.52, 0, 0.05, 0.94, 1.18, { col: (_x, y) => tint('#ffcf5a', '#3a2410', smooth(0.55, 1.35, y)), r: 0, surf: lit(0.35) });
    for (const s of [-1, 1]) k.at([-1.5, 0, s * 0.66], () => {
      k.box(-0.3, 0.5, 0, 0.62, 0.98, 0.07, { col: doors, r: 0.03, surf: S });
      k.tube([[-0.5, 0.86, s * 0.05], [-0.5, 1.14, s * 0.05]], 0.022, { col: '#f0b93a', surf: GOLD });
    }, { ry: s * 0.62 });
    const q = (i: number, j: number) => speck(i * 1.9 + 3, j * 2.1, 4, 1);
    for (let i = 0; i < 26; i++) k.at([-1.56 - 0.24 * q(i, 1), 0.5 + 0.34 * q(i, 2) * (1 - q(i, 1)), (q(i, 3) - 0.5) * 1.0], () => k.turned(0, 0, 0, [[0, 0], [0.1, 0], [0.11, 0.015], [0.1, 0.035], [0, 0.035]], { col: '#ffcb45', seg: 10, surf: GOLD }), { rx: (q(i, 4) - 0.5) * 2, rz: (q(i, 5) - 0.5) * 2 });
    for (let i = 0; i < 9; i++) k.at([-0.44 + (q(i, 6) - 0.5) * 0.34, 2.0 + 0.1 * q(i, 7), (q(i, 8) - 0.5) * 0.34], () => k.turned(0, 0, 0, [[0, 0], [0.1, 0], [0.11, 0.015], [0.1, 0.035], [0, 0.035]], { col: '#ffcb45', seg: 10, surf: GOLD }), { rx: (q(i, 4) - 0.5) * 1.6, rz: (q(i, 5) - 0.5) * 1.6 });
  }
}

/** What is left of something wooden, brick or paper. */
function heap(k: Kit, w: number, d: number, cols: string[], n: number, seed: number): void {
  const q = (i: number, j: number) => speck(i * 1.7 + seed, j * 2.3, seed, 1);
  for (let i = 0; i < n; i++) {
    const [x, z] = [(q(i, 1) - 0.5) * w * 1.15, (q(i, 2) - 0.5) * d * 1.25];
    const s = 0.1 + q(i, 3) * 0.2;
    k.at([x, 0.02 + 0.12 * q(i, 4) * (1 - hypot(x / w, z / d)), z], () => k.box(0, 0, 0, s * 1.7, s * 0.55, s * 0.9, { col: cols[i % cols.length]!, r: 0.015 }), { ry: q(i, 5) * 6, rx: (q(i, 6) - 0.5) * 0.9, rz: (q(i, 7) - 0.5) * 0.9 });
  }
}

const merge = (k: Kit): Geo => k.geo;
const make = (f: (k: Kit) => void): Geo => {
  const k = new Kit();
  f(k);
  return merge(k);
};

export function props(): Part[] {
  const out: Part[] = Object.entries({ ...PIECES, ...FAME }).map(([name, f]) => ({ name, geo: make(f) }));
  const add = (name: string, geo: Geo) => out.push({ name, geo });
  add('lamp_x', make((k) => lampPost(k, true)));
  add('car_x', wreck(make(PIECES.car!), { seed: 3, sag: 0.32, dent: 0.13, burn: 0.95 }));
  add('taxi_x', wreck(make(PIECES.taxi!), { seed: 7, sag: 0.34, dent: 0.14, burn: 0.92 }));
  add('vending_x', wreck(make(PIECES.vending!), { seed: 5, sag: 0.1, dent: 0.11, burn: 0.42 }));
  add('van', make((k) => cashVan(k, false)));
  add('van_x', make((k) => cashVan(k, true)));
  add('planter_x', make((k) => {
    heap(k, 2, 0.9, ['#a86a48', '#7a4738', '#3b2434', '#3b2434'], 22, 2);
    for (const [x, z] of [[-0.6, 0.1], [0.1, 0.35], [0.7, -0.2]] as const) k.clay(relief(egg([x, 0.12, z], [0.24, 0.15, 0.2]), (a, b, c) => 0.04 * abs(sin(a * 16) * sin(b * 15) * sin(c * 16))), [[x - 0.3, 0, z - 0.3], [x + 0.3, 0.34, z + 0.3]], 0.06, { col: '#2f7a5c' });
  }));
  add('newsstand_x', make((k) => heap(k, 1.5, 1.5, ['#2b7f74', '#e8a83a', '#fff1dc', '#1c4c56', '#e2483d', '#f3ead7'], 34, 5)));
  // Not things: the big events draw these themselves.
  add('gander', make((k) => {
    // Flying, neck out, nose toward +x. In formation, and in a mood.
    const white: Col = (x, y, z) => tint('#fbf7f0', '#b9bdd8', 0.35 * speck(x, y, z, 8) + 0.4 * smooth(0.05, -0.3, y));
    k.clay(blend(0.12, egg([-0.1, 0, 0], [0.62, 0.32, 0.34]), limb([0.35, 0.06, 0], [1.15, 0.2, 0], 0.17, 0.1), egg([1.26, 0.22, 0], [0.19, 0.14, 0.13]), limb([-0.55, 0.06, 0], [-1, 0.12, 0], 0.17, 0.05)), [[-1.1, -0.4, -0.42], [1.5, 0.42, 0.42]], 0.074, { col: white, surf: [0.7, 0, 0.03, 0] });
    k.clay(limb([1.4, 0.2, 0], [1.68, 0.14, 0], 0.085, 0.035), [[1.32, 0.04, -0.12], [1.76, 0.32, 0.12]], 0.035, { col: '#ff9a2e', surf: GLOSS });
    // A flying helmet, and goggles. Somebody issued these.
    k.clay(both(egg([1.23, 0.24, 0], [0.215, 0.165, 0.155]), (x, y) => max(x - 1.3, 0.16 - y)), [[1, 0.12, -0.2], [1.36, 0.46, 0.2]], 0.034, { col: '#7a4a2c', surf: [0.55, 0, 0, 0] });
    for (const s of [-1, 1]) {
      k.at([1.3, 0.28, s * 0.11], () => k.turned(0, 0, 0, [[0.075, 0], [0.085, 0.02], [0.06, 0.045], [0, 0.05]], { col: '#8fe8ff', surf: lit(0.35), seg: 14 }), { rx: (s * PI) / 2, ry: s * 0.4 });
      for (let i = 0; i < 3; i++) k.tube([[-0.45, -0.24, s * 0.13], [-0.85, -0.2 - i * 0.02, s * (0.13 + (i - 1) * 0.06)]], 0.028, { col: '#ff9a2e', seg: 5 });
    }
  }));
  // One wing, hinged at its root, reaching toward +z. Drawn twice.
  add('goosewing', make((k) => {
    k.clay(blend(0.05, vine([[0.12, 0, 0], [0.2, 0.05, 0.6], [0, 0.02, 1.35]], [0.1, 0.085, 0.03], 0.05), egg([-0.08, 0, 0.5], [0.34, 0.045, 0.55]), egg([-0.14, 0, 1.02], [0.24, 0.035, 0.42])), [[-0.5, -0.12, -0.12], [0.4, 0.2, 1.5]], 0.055, { col: (x, _y, z) => (z > 1 || x < -0.28 ? tint('#3a3f5e', '#6b7292', speck(x, 0, z, 9)) : tint('#fbf7f0', '#c5cae2', 0.4 * speck(x, 0, z, 9))), surf: [0.75, 0, 0.02, 0] });
  }));
  add('chute', make((k) => {
    const gores = 12;
    k.turned(0, 0, 0, [[1.72, 0], [1.76, 0.05], [1.62, 0.55], [1.22, 1.02], [0.62, 1.32], [0, 1.42]], { col: (x, _y, z) => (floor(((atan2(z, x) / PI + 1) * gores) / 2) % 2 ? '#fff3e0' : '#ff5d98'), seg: 36, surf: [0.8, 0, 0.1, 0] });
    k.turned(0, 0.0, 0, [[0, 1.34], [0.6, 1.24], [1.18, 0.95], [1.56, 0.5], [1.7, 0.02]], { col: '#a8326a', seg: 24, surf: [0.9, 0, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      k.tube([[cos(a) * 1.7, 0.03, sin(a) * 1.7], [cos(a) * 0.5, -1.7, sin(a) * 0.5]], 0.016, { col: '#f1e8ff', seg: 4 });
    }
  }));
  // Size four hundred. The heel is at -x, the sole at the bottom, and nobody has ever seen the foot.
  add('slipper', make((k) => {
    const sole = (x: number): number => 1.05 + 0.24 * smooth(-0.6, 1.4, x) - 0.12 * smooth(0.6, -1.2, abs(x + 0.4) - 0.3);
    const foot: Sdf = (x, y, z) => {
      const e = hypot(x / 2.45, z / sole(x)) - 1;
      return max(e * 1.05, abs(y - 0.19) - 0.19) - 0.05;
    };
    k.clay(foot, [[-2.65, -0.1, -1.45], [2.65, 0.5, 1.45]], 0.16, { col: (_x, y) => (y < 0.2 ? '#6a3a2c' : '#f7e3c8'), surf: [0.8, 0, 0, 0] });
    // Grip, for getting up the stairs quickly.
    for (let i = 0; i < 9; i++) k.box(-1.9 + i * 0.47, -0.08, 0, 0.18, 0.06, sole(-1.9 + i * 0.47) * 1.5 * Math.sqrt(max(0.1, 1 - ((-1.9 + i * 0.47) / 2.45) ** 2)), { col: '#4a261c', r: 0.02 });
    // Quilted, pink, and worn through at the toe.
    const upper: Sdf = (x, y, z) => {
      const shell = hypot((x - 0.95) / 1.72, (y - 0.25) / 1.28, z / 1.3) - 1;
      return max(max(shell, -(hypot((x - 0.75) / 1.62, (y - 0.2) / 1.14, z / 1.16) - 1)), max(0.3 - y, 0.1 - x));
    };
    k.clay(relief(upper, (x, _y, z) => 0.05 * abs(sin((x + z) * 4.4) * sin((x - z) * 4.4))), [[-0.05, 0.2, -1.5], [2.8, 1.7, 1.5]], 0.15, { col: (x, y, z) => (x > 2.3 && y < 0.8 && z > 0.1 ? '#e8b89a' : tint('#ff7fb4', '#d8488c', 0.5 * speck(x, y, z, 3) + 0.4 * smooth(0.9, 0.3, y))), surf: [0.92, 0, 0, 0] });
    // A pompom. It does not make it any better.
    k.clay(relief(ball([1.35, 1.62, 0], 0.4), (x, y, z) => 0.07 * abs(sin(x * 17) * sin(y * 16) * sin(z * 18))), [[0.85, 1.12, -0.5], [1.85, 2.12, 0.5]], 0.14, { col: '#fff1f6', surf: [1, 0, 0.06, 0] });
    // Fluff round the way in.
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI;
      const p: V3 = [0.12, 0.34 + sin(a) * 1.08, cos(a) * 1.2];
      k.clay(relief(ball(p, 0.2), (x, y, z) => 0.05 * abs(sin(x * 19) * sin(y * 17) * sin(z * 18))), [[p[0] - 0.28, p[1] - 0.28, p[2] - 0.28], [p[0] + 0.28, p[1] + 0.28, p[2] + 0.28]], 0.17, { col: '#fff1f6', surf: [1, 0, 0.05, 0] });
    }
  }));
  // Snapped halfway, and still standing about.
  add('tree_x', make((k) => {
    k.turned(0, 0, 0, [[0.62, 0.02], [0.6, 0.07], [0.46, 0.08], [0.44, 0.03]], { col: '#8f86b0', seg: 20 });
    k.clay(blend(0.05, limb([0, 0, 0], [0.04, 0.7, 0.02], 0.17, 0.12), limb([0.02, 0.6, 0], [0.1, 0.98, 0.03], 0.06, 0.012), limb([0.04, 0.6, 0.04], [-0.06, 0.9, 0.06], 0.05, 0.012)), [[-0.3, -0.02, -0.26], [0.34, 1.04, 0.3]], 0.05, { col: (x, y, z) => tint(y > 0.66 ? '#d9a878' : '#6b4636', '#4a2e36', 0.7 * speck(floor(x * 9), floor(y * 5), floor(z * 9), 1)) });
    for (const [x, z, r] of [[0.7, 0.3, 0.3], [-0.6, 0.5, 0.26], [0.2, 0.8, 0.22]] as const) k.clay(relief(egg([x, r * 0.5, z], [r, r * 0.6, r]), (a, b, c) => 0.06 * abs(sin(a * 12) * sin(b * 11) * sin(c * 12))), [[x - r - 0.1, 0, z - r - 0.1], [x + r + 0.1, r * 1.2 + 0.1, z + r + 0.1]], 0.075, { col: '#2f7a5c' });
  }));
  // Half of everywhere has one of these by now, and nobody has asked why.
  add('barrel', merge(barrel()));
  add('bench_x', make((k) => heap(k, 2.2, 0.9, ['#c98a50', '#9a5f3c', '#333b70'], 18, 8)));
  add('trash_x', make((k) => heap(k, 0.7, 0.7, ['#a5afdb', '#f3ead7', '#c98a50'], 8, 3)));
  add('loo_x', make((k) => heap(k, 1.3, 1.3, ['#2f62c8', '#57a0ff', '#e8edff', '#23315f', '#79b6ff'], 26, 12)));
  add('swivel_x', make((k) => heap(k, 0.9, 0.9, ['#1fa39a', '#157a78', '#3d4670', '#23233a'], 12, 9)));
  add('basket_x', make((k) => heap(k, 1, 0.7, ['#dfe6ff', '#aab4e4', '#ff3f5f', '#23233a'], 14, 4)));
  add('window_x', make((k) => {
    // Unit pane: 1.6 wide, 0.92 tall, hung from its top edge.
    k.box(0, -0.92, 0.02, 1.62, 0.94, 0.05, { col: '#0c1030', r: 0 });
    const pts: Array<[number, number]> = [[-0.8, 0], [-0.46, -0.3], [-0.3, 0], [-0.02, -0.34], [0.3, 0], [0.45, -0.28], [0.8, 0], [0.8, -0.5], [0.58, -0.62], [0.8, -0.92], [0.25, -0.7], [0, -0.92], [-0.28, -0.66], [-0.8, -0.92], [-0.6, -0.5]];
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = [pts[i]!, pts[(i + 1) % pts.length]!];
      const edge = (p: [number, number]): V3 => [clamp(p[0] * 1.02, -0.8, 0.8), clamp(p[1] < -0.46 ? -0.92 : 0, -0.92, 0), 0.055];
      k.poly([edge(a), [a[0] * 0.9, -0.46 + (a[1] + 0.46) * 0.86, 0.055], [b[0] * 0.9, -0.46 + (b[1] + 0.46) * 0.86, 0.055], edge(b)], [0, 0, 1], { col: '#cfe2ff', surf: [0.06, 0.2, 0.05, 0] });
    }
  }));
  for (const [i, text] of ['PIZZA', 'SING', 'ROOMS'].entries()) {
    add(`sign${i}`, make((k) => {
      const col = ['#ff7a4d', '#6fc6ff', '#ffc857'][i]!;
      PIECES.sign!(k);
      for (const s of [0, PI]) k.at([0, 0, 0], () => {
        const w = k.width(text, 0.3);
        k.neon(text, -w / 2, 0.13, 0.085, 0.3, col, 0.022);
      }, { ry: s });
      for (const x of [-0.5, 0.5]) k.tube([[x, 0.56, 0], [x, 0.78, 0]], 0.016, { col: '#8e98cc', surf: METAL });
    }));
  }
  // Baked against itself and an imaginary floor, except things too small to matter.
  for (const p of out) {
    if (/token|chip|slice|gem|plume|feather|shard|puff|chunk|window|halo|crown|flower|ufo|balloons|^eye|hole|^bee$|pencil|rotor|chopper/.test(p.name)) continue;
    const floorTile = make((k) => k.box(0, -0.2, 0, 5, 0.2, 5, { r: 0 }));
    occlude([p.geo], new Caster(/hat|pan|bat|can|tire|sign|plunger|mic|disco|soda|drink|lid|umbrella/.test(p.name) || p.name in FAME ? [p.geo] : [p.geo, floorTile]), 0.7, 0.95);
  }
  return out;
}
