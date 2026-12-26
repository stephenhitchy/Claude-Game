import { rnd } from './city.ts';
import { worn } from './floors.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { abs, atan2, ball, blend, carve, cos, egg, floor, hypot, limb, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** Things that live in one place, and the local version of things that live everywhere. */
export type Extra = Record<string, Kit>;
const kit = (fn: (k: Kit) => void): Kit => {
  const k = new Kit();
  fn(k);
  return k;
};
const hoop = (r: number, y: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => [sin((i / n) * 2 * PI) * r, y, cos((i / n) * 2 * PI) * r]);

export const barrel = (): Kit => kit((k) => {
  const stave: Col = (x, y, z) => tint(tint('#b0703c', '#8a4f2a', floor(atan2(x, z) * 3.2) & 1 ? 0.45 : 0.05), '#3a2028', 0.3 * speck(x, y * 0.4, z, 9));
  k.turned(0, 0, 0, [[0, 0], [0.3, 0], [0.33, 0.03], [0.39, 0.3], [0.4, 0.46], [0.39, 0.62], [0.33, 0.88], [0.3, 0.9], [0.28, 0.86], [0, 0.86]], { col: stave, seg: 24 });
  for (const [y, r] of [[0.1, 0.355], [0.3, 0.395], [0.58, 0.397], [0.78, 0.36]] as const) k.turned(0, y, 0, [[r, 0], [r + 0.016, 0.012], [r + 0.016, 0.05], [r, 0.062]], { col: '#5a6080', seg: 24, surf: METAL });
  // What it says on the side, in the only language everybody reads.
  for (const a of [0.78, 0.78 + PI]) k.at([sin(a) * 0.398, 0.45, cos(a) * 0.398], () => {
    k.turned(0, 0, 0, [[0.17, 0], [0.17, 0.02], [0, 0.03]], { col: '#ffcf4a', seg: 3 });
  }, { ry: a, rx: PI / 2 });
  for (const a of [0.78, 0.78 + PI]) k.at([sin(a) * 0.4, 0.4, cos(a) * 0.4], () => {
    k.box(0, 0.02, 0.03, 0.03, 0.09, 0.012, { col: '#1c2142', r: 0 });
    k.box(0, -0.03, 0.03, 0.03, 0.03, 0.012, { col: '#1c2142', r: 0 });
  }, { ry: a });
  k.tube([[0.08, 0.86, 0], [0.12, 0.98, 0.04], [0.05, 1.06, 0.1]], 0.018, { col: '#efe0c0', seg: 5 });
  k.turned(0.05, 1.05, 0.1, [[0, 0], [0.035, 0.02], [0, 0.07]], { col: '#ff9a3c', seg: 6, surf: lit(1) });
});
export const rock = (): Kit => kit((k) => {
  const f = blend(0.06, ball([0, 0.4, 0], 0.36), ball([0.16, 0.3, 0.1], 0.28), ball([-0.18, 0.34, -0.08], 0.27), ball([0.02, 0.56, -0.1], 0.25));
  k.clay(f, [[-0.55, -0.05, -0.55], [0.55, 0.9, 0.55]], 0.1, { col: (x, y, z) => tint(tint('#8a6a58', '#5a4048', 0.7 * speck(x, y, z, 6)), '#c9a080', smooth(0.5, 0.8, y) * 0.4), surf: [0.95, 0, 0, 0] });
  for (let i = 0; i < 4; i++) k.box(sin(i * 2) * 0.28, 0.24 + i * 0.1, cos(i * 2) * 0.3, 0.07, 0.06, 0.07, { col: '#ffcf4a', r: 0.015, surf: GOLD });
});
/** Hit it. Everybody does. */
export const ore = (): Kit => kit((k) => {
  const f = blend(0.12, ball([0, 0.45, -0.12], 0.56), ball([-0.48, 0.36, -0.04], 0.42), ball([0.5, 0.4, -0.06], 0.42), ball([0.1, 0.98, -0.16], 0.4), ball([-0.3, 0.8, -0.18], 0.34));
  k.clay(f, [[-1, -0.05, -0.75], [1, 1.5, 0.6]], 0.105, { col: (x, y, z) => tint(tint('#7a5a4c', '#4a3440', 0.7 * speck(x, y, z, 4)), '#b08a70', 0.4 * smooth(0.6, 1.3, y)), surf: [0.95, 0, 0, 0] });
  // The seam itself, winking.
  const seam: V3[] = [[-0.7, 0.5, 0.24], [-0.36, 0.68, 0.24], [0, 0.6, 0.42], [0.32, 0.84, 0.23], [0.66, 0.6, 0.27]];
  k.tube(seam, 0.075, { col: '#ffcf4a', seg: 6, surf: [0.24, 1, 0.24, 0] });
  for (let i = 0; i < 15; i++) {
    const t = (i / 15) * 3.99;
    const [a, b] = [seam[floor(t)]!, seam[floor(t) + 1]!];
    const u = t % 1;
    k.at([a[0] + (b[0] - a[0]) * u + (rnd() - 0.5) * 0.24, a[1] + (b[1] - a[1]) * u + (rnd() - 0.5) * 0.3, a[2] + (b[2] - a[2]) * u + 0.02], () => k.box(0, -0.05, 0, 0.11, 0.1, 0.11, { col: tint('#ffe07a', '#f0a82c', rnd()), r: 0.02, surf: [0.2, 1, 0.3, 0] }), { ry: i, rx: i * 1.7 });
  }
  // Somebody's pick, still in it.
  k.at([0.44, 1.02, 0.16], () => {
    k.tube([[0, 0, 0], [0.1, 0.5, 0.42]], 0.03, { col: '#a8764a', seg: 6 });
    k.tube([[-0.2, -0.06, 0.06], [0, 0.03, 0], [0.2, -0.02, -0.1]], 0.035, { col: '#aab4d8', seg: 6, surf: METAL });
  });
});
/** A lamp on a post, for people who work where there is no sky. */
export const lantern = (): Kit => kit((k) => {
  k.box(0, 0, 0, 0.42, 0.1, 0.42, { col: '#4a3440', r: 0.03 });
  k.box(0, 0.05, 0, 0.15, 2.75, 0.15, { col: worn('#8a5a38', 0.3), r: 0.02, div: 0.5 });
  k.box(0, 2.58, 0.24, 0.11, 0.11, 0.72, { col: worn('#8a5a38', 0), r: 0.02 });
  k.tube([[0, 2.2, 0.06], [0, 2.56, 0.38]], 0.035, { col: '#7a4a30', seg: 5 });
  k.at([0, 2.02, 0.46], () => {
    k.tube([[0, 0.56, 0], [0, 0.44, 0]], 0.014, { col: '#c7cff2', surf: METAL });
    k.turned(0, 0, 0, [[0.14, 0], [0.16, 0.05], [0.12, 0.07]], { col: '#4a5070', seg: 12, surf: METAL });
    k.turned(0, 0.07, 0, [[0.11, 0], [0.13, 0.12], [0.11, 0.26]], { col: '#ffd58a', seg: 12, surf: lit(0.95) });
    k.turned(0, 0.32, 0, [[0.17, 0], [0.15, 0.03], [0.05, 0.12], [0, 0.13]], { col: '#4a5070', seg: 12, surf: METAL });
  });
});
/** Bamboo, and something that glows if you ask it nicely. */
export const torch = (): Kit => kit((k) => {
  for (let i = 0; i < 6; i++) k.turned(0, i * 0.42, 0, [[0.075, 0], [0.062, 0.05], [0.06, 0.36], [0.078, 0.42]], { col: tint('#a8b45a', '#7a8a3f', rnd()), seg: 10 });
  k.turned(0, 0, 0, [[0.2, 0], [0.16, 0.08], [0.07, 0.12]], { col: '#6f8f7a', seg: 10 });
  k.turned(0, 2.44, 0, [[0.07, 0], [0.17, 0.12], [0.19, 0.22], [0.13, 0.22]], { col: worn('#8a6438', 0), seg: 12 });
  k.turned(0, 2.58, 0, [[0.12, 0], [0.16, 0.12], [0.1, 0.3], [0.03, 0.46], [0, 0.48]], { col: (_x, y) => tint('#7ff0c0', '#f4ffe0', smooth(2.6, 2.9, y)), seg: 12, surf: lit(1) });
  for (let i = 0; i < 5; i++) k.at([0, 2.5, 0], () => k.box(0, -0.16, 0.17, 0.05, 0.2, 0.012, { col: '#5f9a5a', r: 0 }), { ry: i * 1.26, rx: 0.1 });
});
export const candles = (): Kit => kit((k) => {
  k.turned(0, 0, 0, [[0, 0], [0.26, 0], [0.24, 0.05], [0.1, 0.1], [0.05, 0.2], [0.05, 0.9], [0.08, 0.95], [0.045, 1.02], [0.045, 1.9], [0.09, 1.96], [0.05, 2.04], [0, 2.06]], { col: '#d8a63f', seg: 14, surf: GOLD });
  for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => k.tube(Array.from({ length: 7 }, (_, q) => [0.42 * sin((q / 6) * 1.57), 1.98 + 0.26 * (q / 6) ** 2 - 0.16 * sin((q / 6) * PI), 0] as V3), 0.028, { col: '#d8a63f', seg: 6, surf: GOLD }), { ry: (i * PI) / 2 + 0.4 });
  for (const [x, z, y] of [...[0, 1, 2, 3].map((i) => [cos((i * PI) / 2 + 0.4) * 0.42, -sin((i * PI) / 2 + 0.4) * 0.42, 2.22] as const), [0, 0, 2.06] as const]) {
    k.turned(x, y, z, [[0.09, 0], [0.1, 0.03], [0.05, 0.04]], { col: '#d8a63f', seg: 10, surf: GOLD });
    k.turned(x, y + 0.03, z, [[0.045, 0], [0.045, 0.24], [0, 0.25]], { col: '#fff3de', seg: 8, surf: [0.7, 0, 0.2, 0] });
    k.turned(x, y + 0.27, z, [[0, 0], [0.045, 0.05], [0.02, 0.13], [0, 0.17]], { col: '#ffd98a', seg: 7, surf: lit(1) });
  }
});
/** It has been waiting. It is very good at waiting. */
const plant = (open: boolean): Kit => kit((k) => {
  const green: Col = (x, y, z) => tint(tint('#4f9a4a', '#2f6a44', 0.6 * speck(x, y, z, 4)), '#a8d05a', 0.3 * smooth(0.8, 1.4, y));
  for (let i = 0; i < 7; i++) k.at([0, 0.02, 0], () => k.clay(egg([0, 0.07, 0.52], [0.17, 0.045, 0.42]), [[-0.24, -0.04, 0.05], [0.24, 0.18, 1.02]], 0.08, { col: green, surf: [0.5, 0, 0, 0] }), { ry: (i / 7) * 2 * PI + 0.2, rx: -0.12 });
  k.clay(blend(0.08, limb([0, 0, 0], [0.05, 0.5, -0.12], 0.17, 0.13), limb([0.05, 0.5, -0.12], [0, 0.82, 0], 0.13, 0.16)), [[-0.3, -0.05, -0.4], [0.3, 1.02, 0.3]], 0.075, { col: green });
  // Two halves of a mouth, facing the camera, because it likes to be seen.
  k.at([0, 0.92, 0], () => {
    for (const s of [-1, 1]) k.at([0, 0, 0], () => {
      const lobe = carve(egg([0, 0.05, 0.5], [0.52, 0.2, 0.56]), egg([0, 0.24, 0.52], [0.44, 0.22, 0.47]), 0.03);
      k.clay(lobe, [[-0.6, -0.22, -0.14], [0.6, 0.32, 1.14]], 0.07, { col: (x, y, z) => (y > 0.03 && hypot(x / 0.5, (z - 0.5) / 0.56) < 1 ? tint('#ff4f7a', '#a8204f', smooth(0.5, 0, hypot(x, z - 0.5)) * 0.8) : tint(tint('#5fae4f', '#2f6a44', 0.5 * speck(x, y, z, 4)), '#ff8a8a', smooth(0.04, 0.12, y) * 0.5)), surf: [0.32, 0, 0.03, 0] });
      for (let i = 0; i < 11; i++) {
        const a = -1.35 + (i / 10) * 2.7;
        k.at([sin(a) * 0.5, 0.13, 0.5 + cos(a) * 0.54], () => k.turned(0, 0, 0, [[0.035, 0], [0.026, 0.1], [0, 0.24]], { col: '#fff6d8', seg: 6 }), { rz: -sin(a) * 0.4, rx: cos(a) * 0.4 });
      }
    }, { rx: s > 0 ? (open ? 0.28 : -0.3) : open ? -1.42 : -0.52, rz: s > 0 ? 0 : PI });
    if (open) k.clay(blend(0.05, egg([0, 0.12, 0.42], [0.13, 0.06, 0.34]), ball([0, 0.13, 0.74], 0.1)), [[-0.24, 0, 0], [0.24, 0.28, 0.92]], 0.06, { col: '#ff8ab0', surf: [0.2, 0, 0.04, 0] });
  }, { ry: PI / 4 });
});
export const flytrap = (): Kit => plant(true);
export const flytrapShut = (): Kit => plant(false);
/** A tree with somewhere to be. */
export const jungleTree = (): Kit => kit((k) => {
  const bark: Col = (x, y, z) => tint(tint('#6a4e3a', '#43322e', 0.6 * abs(sin(atan2(x, z) * 5 + y * 3))), '#6f9a52', 0.45 * smooth(0.55, 0.85, speck(x, y, z, 5)));
  k.clay(blend(0.1, limb([0, 0, 0], [0.1, 1.2, 0.02], 0.2, 0.15), limb([0.1, 1.2, 0.02], [-0.02, 2.5, 0], 0.15, 0.1), limb([0, 0.1, 0], [0.4, -0.04, 0.2], 0.13, 0.05), limb([0, 0.1, 0], [-0.36, -0.04, 0.26], 0.13, 0.05), limb([0, 0.1, 0], [0, -0.04, -0.42], 0.13, 0.05)), [[-0.6, -0.1, -0.6], [0.6, 2.66, 0.6]], 0.09, { col: bark });
  for (let i = 0; i < 9; i++) {
    // Leaves as long as an owl is tall, which some of them have noticed.
    const [a, droop] = [(i / 9) * 2 * PI + (i % 2) * 0.2, 0.3 + (i % 3) * 0.22];
    k.at([-0.02, 2.46 + (i % 3) * 0.08, 0], () => {
      const n = 6;
      const at = (q: number, s: number): V3 => {
        const u = q / n;
        return [s * 0.27 * sin(Math.min(1, u * 1.12) * PI) ** 0.7, 0.42 * sin(u * 2.1) - droop * u * u * 1.5 - abs(s) * 0.07, u * 1.42];
      };
      for (let q = 0; q < n; q++) for (const s of [-1, 1]) {
        const c = tint(i % 2 ? '#4fb366' : '#74c95f', '#2f7a50', 0.35 * (1 - q / n) + (s > 0 ? 0.12 : 0));
        const quad: V3[] = s > 0 ? [at(q, 0), at(q + 1, 0), at(q + 1, 1), at(q, 1)] : [at(q, -1), at(q + 1, -1), at(q + 1, 0), at(q, 0)];
        for (const side of [quad, quad.slice().reverse()]) k.poly(side, [0, 1, 0], { col: c, surf: [0.45, 0, 0.02, 0] });
      }
    }, { ry: a });
  }
  for (let i = 0; i < 3; i++) k.turned(0.13 * sin(i * 2.1), 2.24, 0.13 * cos(i * 2.1), [[0, 0], [0.1, 0.05], [0.11, 0.13], [0, 0.22]], { col: '#c98a3f', seg: 10 });
});
export const bell = (): Kit => kit((k) => {
  k.box(0, 0, 0, 0.5, 0.08, 0.5, { col: '#4a2c28', r: 0.02 });
  k.box(0, 0.06, 0, 0.14, 2.16, 0.14, { col: worn('#7a4a30', 0.2), r: 0.02, div: 0.5, surf: GLOSS });
  k.turned(0, 2.2, 0, [[0.1, 0], [0.12, 0.05], [0.05, 0.12], [0, 0.16]], { col: '#d8a63f', seg: 12, surf: GOLD });
  k.tube([[0, 2.1, 0], [0.12, 2.18, 0.12], [0.24, 2.08, 0.24]], 0.03, { col: '#d8a63f', surf: GOLD });
  k.turned(0.24, 1.76, 0.24, [[0.17, 0], [0.19, 0.02], [0.13, 0.1], [0.11, 0.22], [0.05, 0.29], [0, 0.3]], { col: '#ffcf4a', seg: 16, surf: GOLD });
  k.turned(0.24, 1.72, 0.24, [[0, 0], [0.04, 0.03], [0, 0.08]], { col: '#8a5a1c', seg: 8 });
  k.tube([[0.24, 1.76, 0.24], [0.25, 1.2, 0.25], [0.23, 0.86, 0.24]], 0.022, { col: '#b3264f', seg: 6 });
  k.turned(0.23, 0.58, 0.24, [[0.07, 0], [0.09, 0.16], [0.05, 0.22], [0.06, 0.27], [0, 0.3]], { col: (x, _y, z) => (floor(atan2(x - 0.23, z - 0.24) * 5) & 1 ? '#ffcf4a' : '#d83a6a'), seg: 14 });
});
/** Three tiers, forty candles, and one nail. */
export const chandelier = (): Kit => kit((k) => {
  for (const [r, y, n] of [[1.62, 0.34, 18], [1.0, 0.78, 11], [0.46, 1.14, 6]] as const) {
    k.tube(hoop(r, y, 30), 0.055, { col: '#d8a63f', seg: 7, surf: GOLD });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      const [x, z] = [sin(a) * r, cos(a) * r];
      k.turned(x, y + 0.03, z, [[0.09, 0], [0.1, 0.03], [0.05, 0.04]], { col: '#d8a63f', seg: 8, surf: GOLD });
      k.turned(x, y + 0.06, z, [[0.042, 0], [0.042, 0.2], [0, 0.21]], { col: '#fff3de', seg: 7, surf: [0.7, 0, 0.25, 0] });
      k.turned(x, y + 0.27, z, [[0, 0], [0.045, 0.05], [0.02, 0.12], [0, 0.17]], { col: '#ffd98a', seg: 6, surf: lit(1) });
      if (i % 2 === 0) k.turned(x, y - 0.3, z, [[0, 0], [0.055, 0.1], [0.03, 0.2], [0.012, 0.26]], { col: '#dff4ff', seg: 6, surf: [0.05, 0.1, 0.2, 0] });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI + r;
      k.tube([[sin(a) * r, y, cos(a) * r], [sin(a) * r * 0.55, y + 0.36, cos(a) * r * 0.55], [0, 1.52, 0]], 0.022, { col: '#d8a63f', seg: 5, surf: GOLD });
    }
  }
  k.turned(0, 0.02, 0, [[0, 0], [0.1, 0.08], [0.2, 0.26], [0.1, 0.5], [0.16, 0.7], [0.07, 1.0], [0.09, 1.4], [0, 1.6]], { col: '#d8a63f', seg: 16, surf: GOLD });
  // Beads, in loops, for the noise.
  for (let i = 0; i < 9; i++) for (let q = 0; q < 7; q++) {
    const a = ((i + q / 7) / 9) * 2 * PI;
    k.turned(sin(a) * 1.62, 0.26 - 0.24 * sin((q / 7) * PI), cos(a) * 1.62, [[0, 0], [0.035, 0.03], [0, 0.06]], { col: '#e8f6ff', seg: 5, surf: [0.05, 0.1, 0.2, 0] });
  }
  for (let i = 0; i < 26; i++) k.at([0, 1.6 + i * 0.27, 0], () => k.tube(Array.from({ length: 9 }, (_, q) => [0.06 * sin((q / 8) * 2 * PI), 0.13 + 0.17 * cos((q / 8) * 2 * PI), 0] as V3), 0.022, { col: '#a8842f', seg: 5, surf: METAL }), { ry: i % 2 ? PI / 2 : 0 });
});
/** Whoever it was. They are smiling, which does not help. */
export const ghost = (): Kit => kit((k) => {
  const body = blend(0.12, ball([0, 1.1, 0], 0.36), limb([0, 0.95, 0], [0, 0.4, 0], 0.34, 0.27), limb([0.26, 0.9, 0.08], [0.58, 1.1, 0.24], 0.1, 0.07), limb([-0.26, 0.9, 0.08], [-0.56, 0.98, 0.3], 0.1, 0.07), limb([0, 0.4, 0], [-0.12, -0.02, -0.3], 0.24, 0.03));
  const wavy = (x: number, y: number, z: number) => body(x, y, z) + (y < 0.5 ? 0.03 * sin(atan2(x, z) * 6) * smooth(0.5, 0.2, y) : 0);
  k.clay(wavy, [[-0.75, -0.1, -0.5], [0.75, 1.6, 0.5]], 0.08, { col: (_x, y) => tint('#8fd8ff', '#f4fbff', smooth(0, 1, y)), surf: [0.6, 0, 0.42, 0] });
  for (const s of [-1, 1]) k.clay(egg([s * 0.12, 1.18, 0.33], [0.055, 0.085, 0.04]), [[s * 0.12 - 0.08, 1.06, 0.26], [s * 0.12 + 0.08, 1.3, 0.4]], 0.035, { col: '#141833' });
  k.clay(egg([0, 0.99, 0.34], [0.09, 0.06, 0.04]), [[-0.12, 0.9, 0.27], [0.12, 1.08, 0.41]], 0.035, { col: '#141833' });
  // A nightcap. They were on their way to bed.
  k.clay(blend(0.05, limb([0, 1.38, -0.02], [0.16, 1.7, -0.08], 0.27, 0.12), limb([0.16, 1.7, -0.08], [0.4, 1.62, -0.06], 0.12, 0.05), ball([0.44, 1.56, -0.05], 0.09)), [[-0.36, 1.2, -0.4], [0.6, 1.9, 0.34]], 0.075, { col: (x, y) => (x > 0.36 && y < 1.64 ? '#ffffff' : floor(y * 9) & 1 ? '#ff8ab0' : '#fff1f6'), surf: [0.8, 0, 0.3, 0] });
});
