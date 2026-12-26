import { rnd } from './city.ts';
import { worn } from './floors.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { abs, ball, blend, cos, egg, floor, limb, max, PI, sin, smooth, speck, tint } from './sculpt.ts';

/** More of the staff. */
const kit = (fn: (k: Kit) => void): Kit => {
  const k = new Kit();
  fn(k);
  return k;
};
/** Nobody is in it. It faces +z, and its arm is a separate matter. */
export const armor = (): Kit => kit((k) => {
  const steel = (x: number, y: number, z: number) => tint('#b8c2e0', '#5a6488', 0.45 * (1 - smooth(0.1, 1.6, y)) + 0.1 * sin(x * 30 + z * 20));
  k.box(0, 0, 0, 0.92, 0.14, 0.92, { col: worn('#6a4230', 0.2), r: 0.03 });
  k.clay(blend(0.05, limb([-0.17, 0.14, 0.02], [-0.15, 0.75, 0], 0.13, 0.15), limb([0.17, 0.14, 0.02], [0.15, 0.75, 0], 0.13, 0.15), egg([0, 1.12, 0], [0.34, 0.4, 0.24]), egg([-0.17, 0.17, 0.12], [0.12, 0.07, 0.2]), egg([0.17, 0.17, 0.12], [0.12, 0.07, 0.2])), [[-0.5, 0.1, -0.4], [0.5, 1.6, 0.44]], 0.085, { col: steel, surf: METAL });
  for (const s of [-1, 1]) k.clay(ball([s * 0.38, 1.38, 0], 0.18), [[s * 0.38 - 0.22, 1.16, -0.22], [s * 0.38 + 0.22, 1.6, 0.22]], 0.07, { col: steel, surf: METAL });
  k.clay(limb([-0.4, 1.3, 0.02], [-0.42, 0.84, 0.16], 0.1, 0.09), [[-0.6, 0.68, -0.16], [-0.24, 1.46, 0.32]], 0.07, { col: steel, surf: METAL });
  // The helmet, and what is not in it.
  k.clay(blend(0.03, egg([0, 1.74, 0], [0.21, 0.25, 0.22]), egg([0, 1.66, 0.13], [0.15, 0.14, 0.13])), [[-0.28, 1.44, -0.28], [0.28, 2.06, 0.32]], 0.06, { col: steel, surf: METAL });
  k.box(0, 1.735, 0.2, 0.3, 0.05, 0.06, { col: '#0f0a18', r: 0.01 });
  for (const s of [-1, 1]) k.box(s * 0.07, 1.745, 0.232, 0.05, 0.03, 0.01, { col: '#6ff2cf', r: 0, surf: lit(1) });
  // A feather. Nobody says whose.
  k.clay(limb([0, 1.96, -0.04], [0.02, 2.3, -0.24], 0.09, 0.05), [[-0.14, 1.86, -0.36], [0.16, 2.38, 0.08]], 0.055, { col: '#d8264f', surf: [0.8, 0, 0.05, 0] });
  k.box(0, 0.9, 0.2, 0.4, 0.06, 0.1, { col: '#d8a63f', r: 0.02, surf: GOLD });
});
/** About the shoulder: the arm, and what it is holding. Points along +z, resting on the floor. */
export const armorBlade = (): Kit => kit((k) => {
  k.clay(limb([0, 0, 0], [0.02, -0.34, 0.34], 0.1, 0.09), [[-0.16, -0.5, -0.16], [0.18, 0.14, 0.5]], 0.07, { col: '#a8b2d4', surf: METAL });
  k.at([0.02, -0.36, 0.38], () => {
    k.box(0, -0.95, 0, 0.06, 2.3, 0.06, { col: worn('#7a4a30', 0), r: 0.015, div: 0.6 });
    // An axe is a wedge with ambitions.
    k.box(0, 0.94, 0.26, 0.05, 0.52, 0.5, { col: '#c7cff2', r: 0.02, surf: METAL });
    k.box(0, 0.86, 0.5, 0.04, 0.68, 0.12, { col: '#f0f4ff', r: 0.015, surf: METAL });
    k.box(0, 1.08, -0.14, 0.05, 0.2, 0.24, { col: '#c7cff2', r: 0.02, surf: METAL });
    k.turned(0, 1.34, 0, [[0.05, 0], [0.05, 0.05], [0, 0.26]], { col: '#c7cff2', seg: 8, surf: METAL });
  });
});
/** Third on the left. Pull. */
export const candlestick = (): Kit => kit((k) => {
  k.turned(0, 0, 0, [[0, 0], [0.24, 0], [0.22, 0.06], [0.09, 0.12], [0.06, 0.26], [0.06, 0.66], [0.1, 0.72], [0.05, 0.8], [0, 0.82]], { col: '#8a5638', seg: 14, surf: GLOSS });
  k.at([0, 0.78, 0], () => {
    k.turned(0, 0, 0, [[0.05, 0], [0.07, 0.06], [0.04, 0.14], [0.13, 0.2], [0.13, 0.23], [0.05, 0.24]], { col: '#ffcf4a', seg: 14, surf: GOLD });
    k.turned(0, 0.22, 0, [[0.06, 0], [0.06, 0.26], [0, 0.27]], { col: '#d8264f', seg: 10 });
    k.turned(0, 0.5, 0, [[0, 0], [0.06, 0.07], [0.03, 0.17], [0, 0.23]], { col: '#ffd98a', seg: 8, surf: lit(1) });
  }, { rz: -0.42 });
  k.turned(0, 0.3, 0.1, [[0, 0], [0.05, 0.02], [0, 0.06]], { col: '#6ff2cf', seg: 6, surf: lit(0.8) });
});
/** Whatever is in it wants to come out. It goes where the barrels go, and does what they do. */
export const cooker = (): Kit => kit((k) => {
  k.turned(0, 0, 0, [[0, 0], [0.32, 0], [0.38, 0.06], [0.4, 0.5], [0.36, 0.56], [0, 0.56]], { col: (_x, y) => tint('#8d97c8', '#3a3f5c', 0.5 * (1 - smooth(0, 0.4, y))), seg: 22, surf: METAL });
  k.turned(0, 0.55, 0, [[0.4, 0], [0.41, 0.05], [0.3, 0.13], [0.1, 0.19], [0, 0.2]], { col: '#c7cff2', seg: 22, surf: METAL });
  for (const s of [-1, 1]) {
    k.box(s * 0.44, 0.34, 0, 0.12, 0.08, 0.2, { col: '#2a2440', r: 0.02 });
    k.box(s * 0.3, 0.55, 0.2, 0.08, 0.12, 0.06, { col: '#e8403c', r: 0.015 });
  }
  k.turned(0, 0.73, 0, [[0.04, 0], [0.03, 0.1], [0.05, 0.12], [0, 0.16]], { col: '#ffcf4a', seg: 8, surf: GOLD });
  k.turned(0.2, 0.68, -0.05, [[0.02, 0], [0.02, 0.1], [0, 0.12]], { col: '#e8403c', seg: 6 });
  k.at([0.27, 0.3, 0.29], () => {
    k.turned(0, 0, 0, [[0.12, 0], [0.12, 0.02], [0, 0.03]], { col: '#fffaf0', seg: 14 });
    k.box(0.03, 0.03, 0, 0.09, 0.01, 0.02, { col: '#e8203c', r: 0 });
  }, { rx: PI / 2 - 0.1, ry: PI / 4 });
  void rnd;
});
/** Round, more or less. It has been waiting for somebody to touch that. */
export const handle = (): Kit => kit((k) => {
  const f = blend(0.12, ball([0, 0.95, 0], 0.86), ball([0.3, 1.2, 0.2], 0.62), ball([-0.32, 0.8, -0.2], 0.64), ball([0.1, 0.6, 0.35], 0.6));
  k.clay(f, [[-1.1, -0.1, -1.1], [1.1, 2.05, 1.1]], 0.16, { col: (x, y, z) => tint(tint('#94a38c', '#5a6a58', 0.6 * speck(x, y, z, 4)), '#5f8f4a', 0.6 * smooth(0.6, 0.8, speck(z, x, y, 2))), surf: [0.95, 0, 0, 0] });
  // Somebody carved a face on it. It is not a kind face, and it comes round and round.
  for (const s of [-1, 1]) k.box(s * 0.28, 1.12, 0.82, 0.24, 0.16, 0.2, { col: '#1d2a2c', r: 0.03 });
  k.box(0, 0.62, 0.9, 0.62, 0.2, 0.14, { col: '#1d2a2c', r: 0.04 });
  for (let i = 0; i < 4; i++) k.box(-0.2 + i * 0.133, 0.7, 0.95, 0.09, 0.1, 0.1, { col: '#dfe6d4', r: 0.015 });
});
/** A box with a handle. Everybody knows what it is for, including the people who should not. */
export const plunger = (): Kit => kit((k) => {
  k.box(0, 0, 0, 0.62, 0.5, 0.5, { col: worn('#c8443f', 0.25), r: 0.03 });
  k.box(0, 0.48, 0, 0.7, 0.06, 0.58, { col: worn('#8a2a30', 0), r: 0.015 });
  k.box(0, 0.12, 0.255, 0.42, 0.26, 0.02, { col: '#ffe9b0', r: 0.01 });
  for (const s of [-1, 1]) k.at([0, 0.25, 0.27], () => k.box(0, -0.11, 0, 0.05, 0.22, 0.012, { col: '#c8203c', r: 0 }), { rz: s * 0.78 });
  k.turned(0, 0.53, 0, [[0.09, 0], [0.07, 0.05], [0.035, 0.07], [0.035, 0.42]], { col: '#c7cff2', seg: 10, surf: METAL });
  k.at([0, 0.96, 0], () => k.turned(0, -0.27, 0, [[0.05, 0], [0.06, 0.03], [0.055, 0.51], [0, 0.54]], { col: '#ffcf4a', seg: 10 }), { rz: PI / 2 });
  // Wires, going somewhere.
  k.tube([[-0.24, 0.3, -0.25], [-0.4, 0.1, -0.4], [-0.66, 0.03, -0.3], [-0.9, 0.02, -0.5]], 0.018, { col: '#2a2440', seg: 5 });
  k.tube([[0.24, 0.3, -0.25], [0.42, 0.06, -0.46], [0.7, 0.03, -0.4]], 0.018, { col: '#ffcf4a', seg: 5 });
});
/** On, and more on. */
export const lever = (): Kit => kit((k) => {
  k.box(0, 0, 0, 0.6, 0.1, 0.5, { col: '#3a4276', r: 0.03, surf: METAL });
  k.box(0, 0.08, 0, 0.42, 0.62, 0.34, { col: (_x, y) => (floor((y + _x) / 0.12) % 2 ? '#ffcb45' : '#2a2a44'), r: 0.04, div: 0.06 });
  k.turned(0.12, 0.72, 0.17, [[0, 0], [0.04, 0.01], [0, 0.04]], { col: '#ff3b4e', seg: 8, surf: lit(0.9) });
  k.tube([[0, 0.66, 0], [0, 1.2, 0]], 0.045, { col: '#c7cff2', seg: 8, surf: METAL });
  k.turned(0, 1.14, 0, [[0, 0], [0.1, 0.04], [0.12, 0.12], [0.08, 0.2], [0, 0.23]], { col: '#ff3b4e', seg: 14, surf: GLOSS });
});
/** Biscuit. Everything about him is wide. Along x, which is the way he goes. */
const HIDE: Col = (x, y, z) => {
  const white = max(smooth(0.42, 0.62, x) * smooth(0.2, 0.05, abs(z)), smooth(0.34, 0.2, y) * smooth(0.0, 0.3, x));
  return tint(tint('#c9925a', '#8a5a38', 0.55 * smooth(0.5, 0.8, speck(x, y, z, 3)) + 0.3 * smooth(-0.2, -0.6, x)), '#fff1e0', 0.9 * white);
};
function mug(k: Kit, x: number, y: number, awake: boolean): void {
  // Jowls, an underbite, and two teeth he is proud of.
  k.clay(blend(0.07, ball([x, y, 0], 0.31), egg([x + 0.24, y - 0.09, 0.11], [0.2, 0.16, 0.16]), egg([x + 0.24, y - 0.09, -0.11], [0.2, 0.16, 0.16]), egg([x + 0.2, y - 0.2, 0], [0.22, 0.09, 0.2])), [[x - 0.4, y - 0.4, -0.45], [x + 0.55, y + 0.4, 0.45]], 0.05, { col: HIDE, surf: [0.9, 0, 0, 0] });
  k.clay(ball([x + 0.45, y + 0.04, 0], 0.075), [[x + 0.34, y - 0.08, -0.12], [x + 0.56, y + 0.16, 0.12]], 0.03, { col: '#241a2a', surf: GLOSS });
  for (const s of [-1, 1]) {
    k.box(x + 0.4, y - 0.17, s * 0.12, 0.05, 0.09, 0.05, { col: '#fffaf0', r: 0.012, surf: GLOSS });
    if (awake) {
      k.clay(ball([x + 0.22, y + 0.13, s * 0.15], 0.065), [[x + 0.12, y + 0.03, s * 0.15 - 0.1], [x + 0.32, y + 0.23, s * 0.15 + 0.1]], 0.026, { col: (px, py) => (px > x + 0.262 && py < y + 0.16 ? '#1a1226' : '#ffffff'), surf: GLOSS });
      // The eyebrows do most of the work.
      k.at([x + 0.25, y + 0.21, s * 0.15], () => k.box(0, 0, 0, 0.05, 0.045, 0.17, { col: '#6a4028', r: 0.015 }), { rx: s * 0.5 });
    } else k.box(x + 0.27, y + 0.1, s * 0.15, 0.03, 0.022, 0.13, { col: '#4a2c1c', r: 0.008 });
    k.clay(blend(0.03, egg([x - 0.08, y + 0.22, s * 0.25], [0.12, 0.1, 0.07]), egg([x - 0.06, y + 0.1, s * 0.31], [0.1, 0.14, 0.05])), [[x - 0.26, y - 0.1, s * 0.27 - 0.16], [x + 0.12, y + 0.38, s * 0.27 + 0.16]], 0.04, { col: '#7a4a30', surf: [0.92, 0, 0, 0] });
  }
}
function collar(k: Kit, x: number, y: number, tilt: number): void {
  k.at([x, y, 0], () => {
    k.turned(0, -0.05, 0, [[0.28, 0], [0.33, 0.015], [0.33, 0.085], [0.28, 0.1]], { col: '#d8344a', seg: 18, surf: GLOSS });
    for (let i = 0; i < 9; i++) k.at([sin((i / 9) * 2 * PI) * 0.33, 0, cos((i / 9) * 2 * PI) * 0.33], () => k.turned(0, 0, 0, [[0.03, 0], [0, 0.07]], { col: '#dfe6ff', seg: 6, surf: METAL }), { ry: (i / 9) * 2 * PI, rx: PI / 2 });
  }, { rz: tilt });
}
export const dog = (): Kit => kit((k) => {
  k.clay(blend(0.12, egg([-0.22, 0.52, 0], [0.42, 0.27, 0.27]), egg([0.2, 0.56, 0], [0.32, 0.33, 0.33]), limb([0.32, 0.66, 0], [0.52, 0.8, 0], 0.22, 0.2), ...[-1, 1].flatMap((s) => [limb([0.28, 0.44, s * 0.24], [0.33, 0.08, s * 0.27], 0.11, 0.085), limb([-0.42, 0.46, s * 0.18], [-0.44, 0.08, s * 0.2], 0.12, 0.08), egg([0.38, 0.06, s * 0.27], [0.13, 0.065, 0.1]), egg([-0.39, 0.06, s * 0.2], [0.13, 0.065, 0.1])]), limb([-0.6, 0.62, 0], [-0.74, 0.78, 0], 0.055, 0.035)), [[-0.85, -0.03, -0.5], [0.8, 1.1, 0.5]], 0.055, { col: HIDE, surf: [0.92, 0, 0, 0] });
  collar(k, 0.42, 0.74, -0.95);
  mug(k, 0.62, 0.86, true);
});
/** The same dog, poured. */
export const dogAsleep = (): Kit => kit((k) => {
  k.clay(blend(0.12, egg([-0.2, 0.24, 0], [0.48, 0.24, 0.36]), egg([0.2, 0.25, 0], [0.32, 0.25, 0.34]), ...[-1, 1].flatMap((s) => [limb([0.25, 0.12, s * 0.28], [0.62, 0.07, s * 0.3], 0.1, 0.075), limb([-0.4, 0.12, s * 0.34], [-0.66, 0.07, s * 0.42], 0.1, 0.075)]), limb([-0.62, 0.2, 0], [-0.82, 0.12, 0.12], 0.05, 0.03)), [[-0.95, -0.03, -0.62], [0.82, 0.6, 0.62]], 0.055, { col: HIDE, surf: [0.92, 0, 0, 0] });
  collar(k, 0.42, 0.3, -1.3);
  mug(k, 0.64, 0.33, false);
});
/** The size of a paddling pool. It does not care what is attached to what. */
export const magnet = (): Kit => kit((k) => {
  k.turned(0, 0, 0, [[0, 0.02], [0.82, 0.02], [0.84, 0], [1.02, 0], [1.05, 0.04], [1.05, 0.3], [0.98, 0.4], [0.5, 0.46], [0.44, 0.6], [0, 0.62]], { col: (x, y, z) => (y > 0.42 ? '#6a7096' : y > 0.28 ? '#8a94c4' : floor((Math.atan2(x, z) / (2 * PI) + 1) * 16) & 1 ? '#ffcb45' : '#c93a3a'), seg: 48, surf: METAL });
  k.turned(0, 0.01, 0, [[0, 0.012], [0.8, 0.012], [0.8, 0]], { col: '#4a4f74', seg: 30, surf: METAL });
  for (let i = 0; i < 3; i++) k.tube([[sin(i * 2.09) * 0.8, 0.4, cos(i * 2.09) * 0.8], [0, 1.3, 0]], 0.03, { col: '#c7cff2', seg: 6, surf: METAL });
  k.turned(0, 1.22, 0, [[0, 0], [0.12, 0.04], [0.12, 0.16], [0, 0.22]], { col: '#22222e', seg: 12, surf: METAL });
  k.turned(0, 0.6, 0, [[0.12, 0], [0.1, 0.08], [0, 0.12]], { col: '#8fb4ff', seg: 12, surf: lit(1) });
  // Things nobody has been able to get off it.
  for (const [a, r, c] of [[0.6, 0.6, '#c7cff2'], [2.2, 0.7, '#ffcb45'], [4, 0.5, '#e8485e']] as const) k.at([sin(a) * r, -0.05, cos(a) * r], () => k.box(0, 0, 0, 0.3, 0.05, 0.07, { col: c, r: 0.02, surf: METAL }), { ry: a * 2 });
});
/** The part that comes down, and what pushes it. Its underneath is at the bottom. */
export const press = (w: number, d: number): Kit => kit((k) => {
  k.box(0, 0, 0, w - 0.16, 0.16, d - 0.16, { col: worn('#6a7096', 0.35), r: 0.02, div: 0.4, surf: METAL });
  k.box(0, 0.16, 0, w - 0.1, 0.62, d - 0.1, { col: (x, y, z) => (floor((x + z + y + 20) / 0.36) & 1 ? '#ffcb45' : '#1c2142'), r: 0.04, div: 0.09, surf: GLOSS });
  k.box(0, 0.78, 0, w - 0.3, 0.14, d - 0.3, { col: worn('#8a94c4', 0.3), r: 0.03, div: 0.5, surf: METAL });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.turned(x * (w / 2 - 0.36), 0.92, z * (d / 2 - 0.36), [[0.1, 0], [0.1, 0.06], [0, 0.1]], { col: '#c7cff2', seg: 8, surf: METAL });
  k.turned(0, 0.9, 0, [[0.42, 0], [0.42, 0.18], [0.26, 0.22], [0.26, 5]], { col: '#dfe6ff', seg: 18, surf: METAL });
  for (const x of [-1, 1]) k.turned(x * (w / 2 - 0.5), 0.9, 0, [[0.09, 0], [0.09, 5]], { col: '#8a94c4', seg: 10, surf: METAL });
  // What is left of the last one.
  k.box(w * 0.2, 0.3, d / 2 - 0.05, 0.4, 0.14, 0.06, { col: '#e8485e', r: 0.02 });
  k.box(-w * 0.16, 0.2, d / 2 - 0.04, 0.1, 0.1, 0.08, { col: '#ffe9ae', r: 0.02, surf: lit(0.5) });
});
/** A drum of teeth on its side. There are two, and they have never disagreed. */
export const teeth = (r: number, arms: number): Kit => kit((k) => {
  k.turned(0, -0.5, 0, [[0.5, 0], [0.62, 0.05], [0.62, 0.7], [0.5, 0.75], [0, 0.75]], { col: worn('#6a7096', 0.4), seg: 18, surf: METAL });
  for (let i = 0; i < arms; i++) k.at([0, 0, 0], () => {
    for (const [y, u] of [[-0.4, 0], [-0.08, 0.26]] as const) k.at([0, 0, 0], () => {
      k.box(0.5 + (r - 0.5) / 2, y, 0, r - 0.5, 0.18, 0.26, { col: worn('#aab4dc', 0.4), r: 0.02, surf: METAL });
      k.at([r - 0.08, y + 0.09, 0], () => k.box(0.06, -0.12, 0.1, 0.24, 0.24, 0.14, { col: '#e8eeff', r: 0.01, surf: METAL }), { ry: -0.7 });
    }, { ry: u });
  }, { ry: -(i / arms) * 2 * PI });
  k.turned(0, 0.25, 0, [[0.3, 0], [0.26, 0.08], [0, 0.1]], { col: '#e8485e', seg: 12, surf: GLOSS });
});
