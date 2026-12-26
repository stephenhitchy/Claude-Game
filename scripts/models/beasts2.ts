import { rnd } from './city.ts';
import { worn } from './floors.ts';
import { GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { ball, blend, egg, floor, limb, PI, sin, smooth, speck, tint } from './sculpt.ts';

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
