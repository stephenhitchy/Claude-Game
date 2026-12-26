import { AIRPORT, AIRPORT_GIGS, CABIN, ENGINE, PLANE, RADAR, TOWER } from '../../src/shared/sim/chaos/airport.ts';
import { rideAt } from '../../src/shared/sim/movement.ts';
import { lever } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, type Job, lay, lip, LOOKS, mottle, movers, sides, worn } from './floors.ts';
import { ringLip } from './floors2.ts';
import './floors3.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, cos, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { outline } from './shape.ts';
import { rail, tower } from './town.ts';

/** Gate 13. The airplane has been about to leave since the building opened. */
const W = 38, D = 30, UP = 2.4, DEEP = 2.8;
const RED = '#ff5d6e';

/** The outside of an airplane, one piece at a time. White, a stripe, and round windows. */
LOOKS.plane = (j: Job) => {
  const { k, p, w, d, h } = j;
  if (p.paint === RED) {
    // The tail. Somebody has painted an owl on it, looking the other way.
    k.box(0, 0, 0, w, h, d * 0.7, { col: (x, y) => tint(RED, '#c93a5a', smooth(0, h, y) * 0.4 + 0.1 * speck(x, y, 0, 3)), r: 0.12, div: 0.3, surf: GLOSS });
    k.at([0, 0, d * 0.35], () => {
      k.turned(0, 0, 0, [[0, 0], [0.01, 0]], { col: '#ffffff', seg: 6 });
      for (const s of [-1, 1]) k.at([s * 0.24, h * 0.62, 0.0], () => k.at([0, 0, 0], () => { k.turned(0, 0, 0, [[0.24, 0], [0.24, 0.03], [0, 0.03]], { col: '#ffffff', seg: 18 }); k.turned(0, 0.02, 0, [[0.11, 0], [0.11, 0.03], [0, 0.03]], { col: '#1a1a3a', seg: 14 }); }, { rx: PI / 2 }));
      k.at([0, h * 0.5, 0.05], () => k.box(0, -0.1, 0, 0.14, 0.14, 0.06, { col: '#ffcf4a', r: 0.02 }), { rz: PI / 4 });
    });
    return lip(j, 0.05);
  }
  if (h > 1) {
    // The belly, and on top of it, carpet.
    k.box(0, 0.12, 0, w + 0.004, h - 0.14, d - 0.1, { col: (_x, y) => tint('#eef2ff', '#8f9ad8', smooth(0.8, 0.1, y)), r: 0.02, div: 0.4, surf: GLOSS });
    k.box(0, h * 0.5, d / 2 - 0.03, w + 0.004, 0.16, 0.05, { col: RED, r: 0, div: 0.8, surf: GLOSS });
    lay(k, -w / 2, -d / 2, w, d, h, 1.1, d, () => mottle('#3f5fb8', 0.4, '#1f2f6a'), { flat: true, gap: 0, sink: 0, div: 0.4, surf: [0.97, 0, 0, 0] });
    k.box(0, h - 0.004, 0.35, w, 0.01, 1.1, { col: mottle('#5f7fd8', 0.3, '#2f4a9a'), r: 0, div: 0.4, surf: [0.97, 0, 0, 0] });
    return;
  }
  k.box(0, 0, 0, w - 0.02, h - 0.02, d - 0.04, { col: '#eef2ff', r: 0.02, div: 0.6, surf: GLOSS });
  sides(j, 0.74, (u, len) => {
    if (len < 0.5) return;
    k.box(u, 0, 0.0, len, 0.13, 0.05, { col: RED, r: 0, surf: GLOSS });
    k.box(u, 0.34, 0.0, 0.32, 0.4, 0.05, { col: '#c7cff2', r: 0.05, surf: GLOSS });
    k.box(u, 0.38, 0.02, 0.24, 0.32, 0.045, { col: (_x, y) => tint('#ffcf8a', '#8fd0ee', smooth(0.38, 0.7, y)), r: 0.04, surf: lit(0.3) });
  });
  lip(j, 0.05);
};
LOOKS.wing = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.04, h - 0.03, d - 0.04, { col: '#a9b4e6', r: 0.06, div: 0.8, surf: GLOSS });
  lay(k, -w / 2, -d / 2, w, d, h, w / 3, 1.2, (i) => mottle(i === 1 ? '#d8dff6' : '#c7cff2', 0.18, '#7d88be'), { flat: true, gap: 0.03, sink: 0, div: 0.6, surf: [0.4, 0.3, 0, 0] });
  // Do not step. Everybody steps.
  for (let z = -d / 2 + 0.7; z < d / 2 - 0.4; z += 1.6) k.box(-w / 2 + 0.34, h - 0.006, z, 0.08, 0.012, 1, { col: '#ff5d6e', r: 0 });
  lip(j, 0.07);
};
LOOKS.engine = (j: Job) => {
  const { k, w, h } = j;
  const r = h / 2 + 0.06;
  k.at([0, r - 0.05, 0], () => k.at([-w / 2 - 0.15, 0, 0], () => {
    k.turned(0, 0, 0, [[r * 0.5, 0], [r * 0.62, 0.02], [r * 0.86, 0.9], [r * 1.1, 1.6], [r * 1.14, w - 0.1], [r * 1.04, w + 0.24], [r * 0.9, w + 0.2], [r * 0.86, w - 0.2]], { col: (_x, y) => (y > w - 0.12 ? '#dfe6ff' : y < 0.5 ? '#3a3f5c' : tint('#5a6fb0', '#8fa4e0', 0.3)), seg: 30, surf: GLOSS });
    // A fan. It is always about to stop.
    k.turned(0, w - 0.22, 0, [[r * 0.88, 0], [0, 0.002]], { col: '#1a1a34', seg: 26 });
    for (let i = 0; i < 12; i++) k.at([0, w - 0.18, 0], () => k.at([r * 0.48, 0, 0], () => k.box(0, 0, 0, r * 0.72, 0.03, 0.16, { col: '#a9b4d8', r: 0.01, surf: METAL }), { rx: 0.5 }), { ry: (i / 12) * 2 * PI });
    k.turned(0, w - 0.14, 0, [[0.18, 0], [0.12, 0.12], [0, 0.22]], { col: (x, _y, z) => (floor((Math.atan2(z, x) / PI) * 2 + hypot(x, z) * 14) & 1 ? '#ffffff' : '#2a2a4a'), seg: 18 });
  }, { rz: -PI / 2 }));
  lip(j, 0.05);
};
LOOKS.seat = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#4f63d8';
  for (const z of [-0.27, 0.27]) {
    k.box(0.04, 0.1, z * d, w * 0.8, h * 0.6, d * 0.46, { col: worn(col, 0.1), r: 0.06, div: 0.2, surf: [0.95, 0, 0, 0] });
    k.box(-w * 0.34, 0.1, z * d, w * 0.26, h + 0.24, d * 0.46, { col: worn(tint(col, '#ffffff', 0.08), 0.1), r: 0.06, div: 0.2, surf: [0.95, 0, 0, 0] });
    k.box(-w * 0.36, h + 0.18, z * d, w * 0.27, 0.12, d * 0.36, { col: '#ffffff', r: 0.03 });
  }
};
LOOKS.apron = ({ k, p, w, d, h }: Job) => {
  // A box on the ground, and a great deal of paint about not being in it.
  const c = p.paint ?? '#ffcb45';
  for (const s of [-1, 1]) for (let u = -w / 2 + 0.2; u < w / 2 - 0.2; u += 0.5) k.box(u + 0.16, 0, s * (d / 2 - 0.08), 0.3, h - 0.012, 0.13, { col: mottle(c, 0.3), r: 0 });
  for (let u = -w / 2 + 0.6; u < w / 2 - 0.4; u += 1.5) for (const s of [-1, 1]) k.at([u, 0, s * 0.24], () => k.box(0, 0, 0, 0.7, h - 0.012, 0.15, { col: mottle(c, 0.3), r: 0 }), { ry: s * 0.72 });
};
LOOKS.tower = (j: Job) => {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r * 1.0, 0], [r * 0.96, 0.3], [r * 0.8, 0.8], [r * 0.72, h - 2], [r * 0.98, h - 1.55], [r, h - 1.5]], { col: (x, y, z) => tint(tint('#dfe6ff', '#8f9ad8', 0.3 * speck(x, y, z, 2)), RED, floor(y / 0.7) % 2 && y < h - 1.8 ? 0.72 : 0), seg: 34, surf: [0.7, 0, 0, 0] });
  // Glass all the way round, and one person awake.
  k.turned(0, h - 1.5, 0, [[r * 0.97, 0], [r * 1.0, 1.1]], { col: (_x, y) => tint('#ffcf8a', '#7fc8f0', smooth(h - 1.5, h - 0.5, y)), seg: 34, surf: lit(0.36) });
  for (let i = 0; i < 14; i++) k.at([0, h - 1.5, 0], () => k.box(r * 0.99, 0, 0, 0.06, 1.1, 0.06, { col: '#3a4276', r: 0 }), { ry: (i / 14) * 2 * PI });
  k.turned(0, h - 0.42, 0, [[r * 1.02, 0], [r * 1.04, 0.1], [r, h > 1 ? 0.4 : 0.1], [0, 0.42]], { col: worn('#8f9ad8', 0), seg: 34 });
  ringLip(k, r, h, 40);
};

/** A tug, pulling nothing, quickly. */
function tug(j: Job): void {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#6fd08a';
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.at([x * (w / 2 - 0.08), 0.18, z * (d * 0.3)], () => k.turned(0, -0.08, 0, [[0.08, 0], [0.2, 0.02], [0.2, 0.14], [0.08, 0.16]], { col: '#2a2a3c', seg: 12 }), { rz: PI / 2 });
  k.box(0, 0.14, 0, w - 0.06, 0.34, d, { col: worn(col, 0.3), r: 0.08, div: 0.3, surf: GLOSS });
  k.box(0, 0.44, -0.1, w - 0.1, h - 0.5, d * 0.66, { col: '#7a5a4a', r: 0.03 });
  // Luggage, stacked by somebody with somewhere to be.
  for (let i = 0; i < 7; i++) k.box((rnd() - 0.5) * (w - 0.6), h - 0.14 - 0.04 * (i % 2), (rnd() - 0.6) * (d - 0.6), 0.42, 0.14, 0.32, { col: pick(['#c93a5a', '#3f8a8a', '#d8a63f', '#6a5fb0', '#5a8fd6']), r: 0.05 });
  for (const x of [-0.34, 0.34]) k.turned(x * w, 0.32, d * 0.48, [[0, 0], [0.08, 0.02], [0.08, 0.08], [0, 0.1]], { col: '#ffe9ae', seg: 9, surf: lit(0.95) });
  k.turned(0, h, d * 0.3, [[0.08, 0], [0.08, 0.08], [0, 0.14]], { col: '#ff8a3c', seg: 9, surf: lit(1) });
  lip(j, 0.05);
}
/** A small one. It has clearance. */
function cub(j: Job): void {
  const { k, w, d, h } = j;
  const c = '#e8453c';
  k.box(0, 0.34, -0.1, 0.62, h - 0.4, d * 0.92, { col: (_x, y) => tint(c, '#8f1f2c', smooth(0.7, 0.3, y) * 0.5), r: 0.16, div: 0.2, surf: GLOSS });
  k.box(0, h - 0.16, 0.24, w, 0.14, 0.86, { col: (x) => (abs(x) > w / 2 - 0.3 ? '#ffffff' : c), r: 0.05, div: 0.3, surf: GLOSS });
  k.box(0, h - 0.18, -d / 2 + 0.3, 1.1, 0.1, 0.44, { col: c, r: 0.04, surf: GLOSS });
  k.box(0, h - 0.1, -d / 2 + 0.22, 0.09, 0.6, 0.4, { col: '#ffffff', r: 0.03, surf: GLOSS });
  k.box(0, 0.56, 0.42, 0.66, 0.26, 0.5, { col: '#ffd58a', r: 0.05, surf: lit(0.4) });
  for (const x of [-0.42, 0.42]) k.at([x, 0.16, 0.4], () => k.turned(0, -0.05, 0, [[0.08, 0], [0.17, 0.01], [0.17, 0.09], [0.08, 0.1]], { col: '#2a2a3c', seg: 12 }), { rz: PI / 2 });
  k.at([0, 0.6, d / 2 - 0.06], () => {
    k.at([0, 0, 0], () => k.turned(0, 0, 0, [[0.16, 0], [0.1, 0.12], [0, 0.18]], { col: '#ffcf4a', seg: 12, surf: GOLD }), { rx: PI / 2 });
    for (let i = 0; i < 18; i++) k.at([0, 0, 0.08], () => k.box(0.36, -0.016, 0, 0.7, 0.03, 0.01, { col: tint('#dfe6ff', '#8f9ad8', i / 18), r: 0 }), { rz: (i / 18) * 2 * PI });
  });
  k.at([0, h - 0.004, 0], () => { for (const [x, z, a, b2] of [[0, 0.66, w - 0.1, 0.05], [0, -0.18, w - 0.1, 0.05], [-w / 2 + 0.05, 0.24, 0.05, 0.84], [w / 2 - 0.05, 0.24, 0.05, 0.84]] as const) k.box(x, 0, z, a, 0.02, b2, { col: '#f4ead0', r: 0 }); });
}
/** Waist high, or head high. Either way there is a sign on it saying which way you were not meant to go. */
function partition(j: Job): void {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.02, h - 0.04, d - 0.02, { col: worn('#dfe6fa', 0.25), r: 0.01, div: 0.8, surf: GLOSS });
  sides(j, 0.9, (u, len, i) => {
    k.box(u, 0.08, 0.005, len - 0.03, h * 0.46, 0.02, { col: i % 2 ? '#5a6fb0' : '#6a80c4', r: 0, surf: [0.5, 0, 0, 0] });
    if (h > 1.7 && len > 0.5) k.box(u, h * 0.62, 0.005, len - 0.16, h * 0.24, 0.025, { col: '#8fd0ee', r: 0.01, surf: [0.08, 0.2, 0.12, 0] });
  });
  k.box(0, h - 0.1, 0, w + 0.03, 0.09, d + 0.03, { col: '#c7cff2', r: 0.01, surf: METAL });
  lip(j, 0.05);
}
/** You could win this floor. */
function podium(j: Job): void {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r, 0], [r, h - 0.02], [r - 0.03, h - 0.004]], { col: '#c98a2c', seg: 44, surf: GOLD });
  for (let q = 0; q < 4; q++) for (let i = 0; i < 30; i++) {
    const [a, b2] = [(i / 30) * 2 * PI, ((i + 1) / 30) * 2 * PI];
    const [r0, r1] = [(r * q) / 4 + 0.012, (r * (q + 1)) / 4 - 0.012];
    k.poly([[sin(a) * r1, h, cos(a) * r1], [sin(b2) * r1, h, cos(b2) * r1], [sin(b2) * r0, h, cos(b2) * r0], [sin(a) * r0, h, cos(a) * r0]], [0, 1, 0], { col: floor(i / 3) % 2 === q % 2 ? '#ffcf4a' : '#fff6ea', surf: [0.22, 0.1, 0.06, 0] });
  }
  for (let i = 0; i < 20; i++) k.turned(sin((i / 20) * 2 * PI) * (r - 0.02), h - 0.07, cos((i / 20) * 2 * PI) * (r - 0.02), [[0, 0], [0.05, 0.02], [0, 0.07]], { col: i % 2 ? '#ff5d8f' : '#7ff0ff', seg: 6, surf: lit(1) });
  ringLip(k, r - 0.06, h, 44);
}
/** Perfume, chocolate, and a bear with a passport. */
function duty(j: Job): void {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.02, h - 0.04, d, { col: worn('#dfe6ff', 0.2), r: 0.02, div: 0.6 });
  sides(j, 0.3, (u, len, i, face) => {
    if (!face) return;
    for (const y of [0.16, 0.66, 1.16]) {
      if (i === 0) k.box(0, y - 0.05, 0.02, d - 0.06, 0.03, 0.16, { col: '#8f9ad8', r: 0 });
      const c = pick(['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#b06bff', '#ff8a3c', '#ffffff']);
      k.box(u, y - 0.02, 0.06, len * 0.66, 0.2 + 0.14 * rnd(), 0.1, { col: c, r: 0.02, surf: [0.2, 0, 0.12, 0] });
    }
  });
  k.box(0, h - 0.2, 0, w + 0.03, 0.18, d + 0.02, { col: '#ffcf4a', r: 0.02, surf: lit(0.2) });
  lip(j, 0.05);
}
/** Paper, wire, and a hundred years of not being dusted. */
const biplane = (): Kit => {
  const k = new Kit();
  const c = '#ffb13b';
  k.box(0, 0.5, -0.1, 0.5, 0.46, 2.5, { col: (_x, _y, z) => tint(c, '#c97a2a', z < -0.6 ? 0.4 : 0.1), r: 0.16, div: 0.2 });
  for (const y of [0.42, 1.28]) k.box(0, y, 0.42, 3.4, 0.07, 0.72, { col: (x) => (floor((x + 9) / 0.42) & 1 ? '#fff0d0' : '#f4d8a0'), r: 0.02, div: 0.21 });
  for (const x of [-1.3, -0.6, 0.6, 1.3]) for (const z of [0.18, 0.68]) k.tube([[x, 0.46, z], [x, 1.3, z]], 0.022, { col: '#8f5c3c', seg: 5 });
  k.box(0, 0.66, -1.2, 1.2, 0.05, 0.4, { col: '#f4d8a0', r: 0.02 });
  k.box(0, 0.7, -1.24, 0.05, 0.56, 0.42, { col: RED, r: 0.02 });
  k.at([0, 0.72, 1.16], () => {
    k.at([0, 0, 0], () => k.turned(0, 0, 0, [[0.24, 0], [0.2, 0.12], [0, 0.18]], { col: '#c7cff2', seg: 14, surf: METAL }), { rx: PI / 2 });
    k.at([0, 0, 0.18], () => k.box(0, -0.05, 0, 1.3, 0.1, 0.04, { col: '#8f5c3c', r: 0.02 }), { rz: 0.5 });
  });
  for (const s of [-1, 1]) {
    k.at([s * 0.44, 0.12, 0.5], () => k.turned(0, -0.04, 0, [[0.06, 0], [0.2, 0], [0.2, 0.08], [0.06, 0.08]], { col: '#2a2a3c', seg: 14 }), { rz: PI / 2 });
    k.tube([[s * 0.2, 0.5, 0.4], [s * 0.4, 0.14, 0.5]], 0.025, { col: '#8f5c3c', seg: 5 });
  }
  // The pilot. He has been asked to stay in his seat.
  k.turned(0, 0.9, -0.3, [[0.12, 0], [0.17, 0.12], [0.15, 0.26], [0, 0.34]], { col: '#a87a5a', seg: 12 });
  for (const s of [-1, 1]) k.turned(s * 0.07, 1.05, -0.17, [[0, 0], [0.05, 0.02], [0, 0.04]], { col: '#ffffff', seg: 8 });
  k.tube([[0, 1.32, 0.3], [0, 1.7, 0.1], [0, 2.1, 0]], 0.02, { col: '#dfe6ff', seg: 4, surf: METAL });
  return k;
};
/** Ring for service. */
export const desk = (): Kit => {
  const k = new Kit();
  k.box(0, 0, 0, 0.9, 0.86, 0.6, { col: worn('#4f63b8', 0.3), r: 0.04, div: 0.4 });
  k.box(0, 0.86, 0, 1, 0.07, 0.7, { col: '#eef2ff', r: 0.02 });
  k.turned(0, 0.93, 0, [[0.3, 0], [0.3, 0.04], [0.27, 0.05], [0.24, 0.17], [0.12, 0.26], [0, 0.28]], { col: '#ffcf4a', seg: 20, surf: GOLD });
  k.turned(0, 1.2, 0, [[0.05, 0], [0.05, 0.06], [0, 0.08]], { col: RED, seg: 10, surf: GLOSS });
  k.box(0, 0.3, 0.31, 0.62, 0.34, 0.02, { col: '#fff6ea', r: 0.01 });
  k.turned(0, 0.32, 0.31, [[0, 0], [0.01, 0]], { col: RED, seg: 5 });
  return k;
};
const dish = (): Kit => {
  const k = new Kit();
  k.box(0, 0.1, 0, 3.3, 0.3, 0.1, { col: (x) => (floor((x + 9) / 0.4) & 1 ? '#ffffff' : RED), r: 0.03, div: 0.2, surf: GLOSS });
  for (let i = 0; i < 9; i++) k.box(-1.5 + i * 0.375, 0.02, 0.1, 0.04, 0.46, 0.14, { col: '#c7cff2', r: 0, surf: METAL });
  k.turned(0, -0.44, 0, [[0.3, 0], [0.18, 0.2], [0.14, 0.6], [0.2, 0.7], [0, 0.9]], { col: '#c7cff2', seg: 16, surf: METAL });
  k.turned(0, 0.44, 0, [[0.07, 0], [0.07, 0.08], [0, 0.16]], { col: '#ff4a5e', seg: 9, surf: lit(1) });
  return k;
};
/** A light on a stick, of the kind airports have. */
const globe = (): Kit => {
  const k = new Kit();
  k.turned(0, 0, 0, [[0.24, 0], [0.24, 0.05], [0.06, 0.1], [0.045, 1.9]], { col: '#eef2ff', seg: 14, surf: GLOSS });
  k.turned(0, 1.88, 0, [[0, 0], [0.16, 0.05], [0.21, 0.2], [0.16, 0.35], [0, 0.41]], { col: '#fff6d8', seg: 16, surf: lit(1) });
  return k;
};

export function airport(): Part[] {
  reseed(1313);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(AIRPORT, W, D);

  /* ---------- underfoot ---------- */
  const g = kit('ground');
  const tar: Col = (x, _y, z) => tint(tint('#565c78', '#666c8a', 0.6 * speck(x, 1, z, 16) + 0.3 * speck(x, 1, z, 3)), '#3a3f5c', 0.5 * smooth(0.66, 0.86, speck(x, 5, z, 0.9)));
  lay(g, 0, 9.7, W, D - 9.7, 0, 2.6, 2.6, () => tar, { flat: true, gap: 0.05, sink: 0, div: 0.65, surf: [0.85, 0, 0, 0], skip: (x, z, a, b) => shape.skip(x, z, a, b) || (x - a > 24.6 && x + a < 30 && z + b < 21.9) });
  g.box(15, -0.2, 19.6, 30, 0.17, 20, { col: '#33385a', r: 0, div: 4 });
  // Terrazzo. It has been polished every night, and slept on every day.
  lay(g, 0.1, 0.1, 23.9, 9.7, 0, 1.2, 1.2, (i, n) => {
    const c = tint((i + n) % 2 ? '#d4dcf0' : '#bfc9e6', pick(['#ffffff', '#a8b4dc', '#e8d8e8']), rnd() * 0.25);
    return (x, _y, z) => tint(c, '#7d88be', 0.3 * smooth(0.6, 0.8, speck(x, 0, z, 12)));
  }, { flat: true, gap: 0.012, sink: 0, div: 0.6, surf: [0.16, 0.05, 0, 0] });
  const mark = (x: number, z: number, w: number, d: number, col: string, ry = 0) => g.at([x, 0.012, z], () => g.box(0, -0.014, 0, w, 0.016, d, { col: mottle(col, 0.4), r: 0, div: 0.5 }), { ry });
  // The runway, which is as long as it is.
  for (let x = 1.4; x < 29; x += 2.6) mark(x + 0.6, 26.9, 1.5, 0.22, '#f4f6ff');
  for (const z of [25.3, 28.5]) mark(18, z, 23.6, 0.1, '#f4f6ff');
  for (let i = 0; i < 5; i++) mark(28.9, 25.6 + i * 0.62, 1.6, 0.34, '#f4f6ff');
  // Follow the yellow line. It goes round the airplane and comes back.
  const line: V3[] = [[2.4, 0, 25], [4.2, 0, 18.7], [7.4, 0, 14.4], [14, 0, 11.4], [20.4, 0, 12], [21, 0, 18], [22, 0, 22], [22.4, 0, 25]];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const l = hypot(b[0] - a[0], b[2] - a[2]);
    mark((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, l, 0.11, '#ffcb45', -Math.atan2(b[2] - a[2], b[0] - a[0]));
  }
  for (const [x, z] of [[31.2, 11], [36.6, 11], [36.6, 17], [31.2, 17]] as const) for (const s of [0, 1]) mark(x + (s ? 0 : x < 34 ? 0.9 : -0.9), z + (s ? (z < 14 ? 0.9 : -0.9) : 0), s ? 0.1 : 1.6, s ? 1.6 : 0.1, '#6fe0a8');
  for (const [x, z, r] of [[8, 13.4, 0.6], [16.4, 23, 0.7], [20.8, 26.4, 0.6], [32.4, 19.4, 0.5], [25, 27.4, 0.6]] as const) g.poly(Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * 2 * PI;
    const q = r * (0.78 + 0.2 * sin(a * 3 + x) + 0.1 * sin(a * 5));
    return [x + sin(a) * q, 0.014, z + cos(a) * q * 0.7] as V3;
  }), [0, 1, 0], { col: '#2a2e4e', surf: [0.04, 0.3, 0, 0] });
  // Lights, set in the ground, in case anybody ever lands.
  for (let i = 0; i < 18; i++) for (const z of [25.05, 28.75]) if (shape.solid(1 + i * 1.65, z)) g.turned(1 + i * 1.65, 0, z, [[0.1, 0], [0.09, 0.03], [0, 0.06]], { col: i % 6 === 0 ? '#6fffb0' : '#fff6d8', seg: 8, surf: lit(1) });

  /* ---------- the sea ---------- */
  const e = kit('edge');
  const wall: Col = (x, y, z) => tint(tint('#8f9ad8', '#5a6496', 0.5 * speck(x, y, z, 2)), y < -1.9 ? '#2a4a4a' : '#1a2048', 0.55 * smooth(-0.6, -DEEP, y));
  for (const s of shape.sides) {
    const len = s.to - s.from;
    e.at(s.face ? [s.at, 0, s.to] : [s.from, 0, s.at], () => {
      const n = max(1, Math.round(len / 1.9));
      for (let i = 0; i < n; i++) e.box(((i + 0.5) * len) / n, -DEEP, -0.2, len / n - 0.05, DEEP - 0.02, 0.44, { col: wall, r: 0.03, div: 0.6 });
      e.box(len / 2, -0.24, 0.02, len, 0.23, 0.3, { col: (x) => (floor((x + 99) / 0.6) & 1 ? '#ffcb45' : '#2a2e4e'), r: 0.02, div: 0.3 });
      // What keeps the sea off: four-legged things, dropped from a height.
      for (let i = 0; i < len * 1.1; i++) e.at([rnd() * len, -DEEP - 0.1 + rnd() * 0.5, 0.5 + rnd() * 0.9], () => {
        for (let q = 0; q < 4; q++) e.at([0, 0.3, 0], () => e.at([0, 0, 0], () => e.turned(0, 0, 0, [[0.17, 0], [0.12, 0.5], [0, 0.52]], { col: tint('#a8aed0', '#5a6496', rnd() * 0.7), seg: 6 }), { rz: q ? 1.9 : 0 }), { ry: q * 2.1 + i });
      });
    }, { ry: s.face ? PI / 2 : 0 });
    if (len > 1.5 && !(s.face && s.at === 3)) s.face ? rail(e, s.at - 0.08, s.from + 0.1, s.at - 0.08, s.to - 0.1) : rail(e, s.from + 0.1, s.at - 0.08, s.to - 0.1, s.at - 0.08);
  }

  /* ---------- the terminal ---------- */
  const t = kit('town');
  const back = (x0: number, x1: number, z0: number, h: number, col: string) => {
    const len = x1 - x0;
    t.box((x0 + x1) / 2, z0, -0.14, len, h, 0.26, { col: worn(col, 0.2), r: 0, div: 1.4 });
    t.box((x0 + x1) / 2, z0 + h, -0.14, len + 0.1, 0.14, 0.4, { col: '#eef2ff', r: 0.03, div: 2 });
    const n = Math.round(len / 1.7);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * len) / n;
      t.box(x, z0 + h * 0.42, 0, len / n - 0.24, h * 0.48, 0.06, { col: (_x, y) => tint('#23306a', '#6f86d0', smooth(z0 + h * 0.4, z0 + h, y)), r: 0.02, surf: [0.08, 0.1, 0.05, 0] });
      t.box(x, z0 + h * 0.66, 0.02, len / n - 0.2, 0.04, 0.06, { col: '#c7cff2', r: 0 });
    }
  };
  back(0, 24, 0, 4.4, '#5a6fb0');
  back(24, 38, UP, 2.7, '#6a5fb0');
  t.at([0, 0, 9.9], () => t.at([0, 0, 0], () => {
    t.box(4.95, 0, -0.14, 9.9, 4.4, 0.26, { col: worn('#4f63a0', 0.2), r: 0, div: 1.4 });
    t.box(4.95, 4.4, -0.14, 10, 0.14, 0.4, { col: '#eef2ff', r: 0.03 });
    for (const [u, c, w] of [[1.6, '#ff7fb4', 'SUN'], [4.6, '#ffd45c', 'SEA'], [7.6, '#6fe0a8', 'SNACKS']] as const) {
      t.box(u, 1.5, 0, 2, 2.1, 0.08, { col: '#eef2ff', r: 0.03 });
      t.box(u, 1.58, 0.03, 1.84, 1.94, 0.06, { col: (_x, y) => tint(c, '#4f63b8', smooth(2.6, 3.6, y)), r: 0, div: 0.4, surf: lit(0.2) });
      t.neon(w, u - t.width(w, 0.36) / 2, 1.8, 0.08, 0.36, '#ffffff', 0.034, 0.5);
      t.turned(u, 2.7, 0.07, [[0, 0], [0.01, 0]], { col: '#ffffff', seg: 5 });
    }
  }), { ry: PI / 2 });
  // Departures. All of them.
  t.at([12, 2, 0.12], () => {
    t.box(0, 0, 0, 7.4, 1.6, 0.18, { col: '#14142c', r: 0.04 });
    for (let r = 0; r < 4; r++) for (let q = 0; q < 24; q++) {
      const late = q > 17;
      if ((q === 7 || q === 17) || rnd() < 0.08) continue;
      t.box(-3.44 + q * 0.3, 0.14 + r * 0.36, 0.1, 0.23, 0.27, 0.02, { col: late ? '#ff5d6e' : q < 7 ? '#ffd45c' : '#dfe6ff', r: 0.01, surf: lit(late ? 0.5 : 0.24) });
    }
    t.neon('DELAYED', -t.width('DELAYED', 0.42) / 2, 1.76, 0.08, 0.42, '#ff5d6e', 0.036);
  });
  t.neon('BAGS', 18 - t.width('BAGS', 0.5) / 2, 3.2, 0.12, 0.5, '#6ff2cf', 0.04);
  t.neon('DUTY FREE', 32.6 - t.width('DUTY FREE', 0.6) / 2, UP + 1.8, 0.12, 0.6, '#ffd45c', 0.046);
  t.neon('GATE 13', 27.3 - t.width('GATE 13', 0.46) / 2, UP + 1.86, 0.12, 0.46, '#6ff2cf', 0.038);

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  const own = (p: (typeof AIRPORT)[number]) => (p.look === 'cart' ? (p.paint === '#e8453c' ? cub : tug) : p.look === 'shelf' ? duty : p.look === 'panel' ? partition : p.look === 'tile' && p.turns ? podium : undefined);
  floors(f, AIRPORT, own);
  // Carpet, of the pattern that hides what happened to it.
  const weave: Col = (x, _y, z) => {
    const q = floor(x / 0.42 + 0.6 * sin(z * 2.4)) + floor(z / 0.42);
    return tint(q % 3 === 0 ? '#8a5fc0' : q % 3 === 1 ? '#5a4a9a' : '#6a55b0', '#ffb13b', speck(x, 0, z, 7) > 0.78 ? 0.6 : 0);
  };
  for (const [x0, z0, x1, z1] of [[24.1, 0.3, 37.7, 9.6], [24.7, 9.6, 29.9, 21.7]] as const) f.box((x0 + x1) / 2, UP - 0.02, (z0 + z1) / 2, x1 - x0, 0.026, z1 - z0, { col: weave, r: 0, div: 0.3, surf: [0.98, 0, 0, 0] });
  // The rest of the airplane.
  const [mz, r] = [(PLANE.y0 + PLANE.y1) / 2, (PLANE.y1 - PLANE.y0) / 2];
  f.at([PLANE.x1 - 0.05, 1.56, mz], () => {
    f.turned(0, 0, 0, [[r + 0.02, 0], [r * 0.965, 0.48], [r * 0.96, 0.52], [r * 0.86, 1.06], [r * 0.85, 1.1], [r * 0.78, 1.3], [r * 0.46, 1.9], [r * 0.16, 2.2], [0, 2.24]], { col: (x, y, z) => (y > 0.5 && y < 1.08 && x < -0.5 ? '#1d2a5a' : tint('#f4f7ff', '#8f9ad8', smooth(0.2, 1.1, x)) && (abs(x - 0.34) < 0.12 ? RED : tint('#f4f7ff', '#8f9ad8', smooth(0.2, 1.1, x)))), seg: 34, surf: GLOSS });
  }, { rz: -PI / 2 });
  f.at([PLANE.x0 + 0.05, 1.56, mz], () => f.turned(0, 0, 0, [[r + 0.02, 0], [r * 0.86, 0.8], [r * 0.5, 1.9], [r * 0.16, 2.7], [0, 2.8]], { col: (x) => (abs(x + 0.34) < 0.12 ? RED : tint('#f4f7ff', '#8f9ad8', smooth(-0.2, -1.1, x))), seg: 30, surf: GLOSS }), { rz: PI / 2 });
  for (const s of [-1, 1]) f.box(4, 2.3, mz + s * 1.9, 1.4, 0.12, 2.4, { col: '#c7cff2', r: 0.04, surf: GLOSS });
  f.at([12, 1.06, PLANE.y1 - 0.02], () => f.neon('AIR HOOT', -2.6, -0.24, 0.06, 0.4, '#4f63d8', 0.04, 0.1));
  for (const [x, z] of [[17.6, mz], [9.4, mz - 0.9], [9.4, mz + 0.9]] as const) {
    f.post(x, 0.2, z, 0.08, 0.08, 0.6, { col: '#c7cff2', seg: 8, surf: METAL });
    for (const s of [-1, 1]) f.at([x, 0.26, z + s * 0.2], () => f.turned(0, -0.08, 0, [[0.08, 0], [0.26, 0.02], [0.26, 0.14], [0.08, 0.16]], { col: '#22222e', seg: 14 }), { rx: PI / 2 });
  }
  f.box((ENGINE.x0 + ENGINE.x1) / 2, 1.2, (ENGINE.y0 + ENGINE.y1) / 2, 1.8, 0.2, 0.26, { col: '#a9b4e6', r: 0.03, surf: GLOSS });
  for (const [x, z, c] of [[9.8, 24.8, '#ff4a5e'], [9.8, 10.8, '#6fffb0']] as const) f.turned(x, CABIN, z, [[0.08, 0], [0.07, 0.08], [0, 0.13]], { col: c, seg: 9, surf: lit(1) });
  // The arches. They go beep. They have never been seen to do anything else.
  for (const x of [11.1]) f.at([x, 0, 2.3], () => {
    for (const s of [-1, 1]) f.box(0, 0, s * 0.95, 0.6, 2.1, 0.14, { col: '#eef2ff', r: 0.03, surf: GLOSS });
    f.box(0, 2.08, 0, 0.64, 0.24, 2.06, { col: '#eef2ff', r: 0.04, surf: GLOSS });
    for (let i = 0; i < 7; i++) f.turned(0.33, 2.16, -0.7 + i * 0.23, [[0, 0], [0.04, 0.02], [0, 0.05]], { col: i < 4 ? '#6fffb0' : '#ff4a5e', seg: 7, surf: lit(1) });
  });
  for (const x of [3.4, 5.4, 7.4]) f.at([x, 1, 2.4], () => {
    f.box(0, 0, -0.1, 0.5, 0.36, 0.05, { col: '#2a2e4e', r: 0.02 });
    f.box(0, 0.03, -0.06, 0.44, 0.29, 0.02, { col: '#6ff2cf', r: 0, surf: lit(0.4) });
  });
  f.at([9.6, 0, 1.05], () => {
    // Where the bags go. Strips, so that you cannot see.
    f.box(0, 0, 0, 0.5, 1.5, 1.7, { col: '#3a4276', r: 0.04 });
    f.box(-0.25, 0.2, 0, 0.04, 1.1, 1.4, { col: '#0c0e22', r: 0 });
    for (let i = 0; i < 7; i++) f.box(-0.29, 0.24, -0.6 + i * 0.2, 0.02, 1.04, 0.17, { col: i % 2 ? '#2a2a3c' : '#4a4a5c', r: 0 });
  });
  // The middle of the carousel, and the one bag that has been here longest.
  f.at([18, 0.9, 3], () => {
    f.turned(1.5, 0, 0, [[0.3, 0], [0.26, 0.5], [0.4, 0.7], [0.4, 0.8], [0, 0.82]], { col: '#c7cff2', seg: 14, surf: METAL });
    f.box(-1.4, 0, 0.2, 0.7, 0.5, 0.34, { col: '#c93a5a', r: 0.08, div: 0.2 });
    f.box(-1.4, 0.5, 0.2, 0.24, 0.1, 0.05, { col: '#2a2a3c', r: 0.02 });
    for (const [x, y, c] of [[-1.5, 0.2, '#ffd45c'], [-1.24, 0.34, '#6ff2cf']] as const) f.box(x, y, 0.38, 0.15, 0.11, 0.01, { col: c, r: 0.02 });
  });
  // A sock, saying which way the wind is.
  f.at([1.6, 0, 27.6], () => {
    f.post(0, 0, 0, 0.05, 0.035, 3, { col: '#eef2ff', seg: 8 });
    for (let i = 0; i < 5; i++) f.at([0.2 + i * 0.34, 2.86 - i * i * 0.03, 0], () => f.turned(0, 0, 0, [[0.24 - i * 0.03, 0], [0.21 - i * 0.03, 0.34]], { col: i % 2 ? '#ffffff' : '#ff7a3c', seg: 12 }), { rz: -PI / 2 - 0.1 * i });
  });
  for (const q of AIRPORT_GIGS.rides!) {
    t.tube(Array.from({ length: 14 }, (_, i) => {
      const p = rideAt(q, false, i / 13);
      return [p.x, p.z + 1.55, p.y] as V3;
    }), 0.022, { col: '#dfe6ff', seg: 4, surf: METAL });
    for (const [x, z, y] of [q.a, q.b]) t.box(x, y - 0.5, z, 0.1, 2.2, 0.1, { col: '#3a4276', r: 0.015, surf: METAL });
  }
  void RADAR, TOWER;
  Object.assign(parts, movers(AIRPORT, own), { prop_lever: lever(), prop_bell: desk(), prop_chandelier: biplane(), prop_lamp: globe(), prop_spin_radar: dish() });

  /* ---------- further out ---------- */
  const far = kit('far');
  const sea = -DEEP;
  far.box(W / 2, sea - 0.25, D / 2, 170, 0.25, 170, { col: (x, _y, z) => tint('#0f2148', '#1b3a6c', 0.6 * speck(x, 0, z, 0.35)), r: 0, div: 4, surf: [0.14, 0.1, 0, 0] });
  for (let i = 0; i < 260; i++) {
    const [x, z] = [-14 + rnd() * (W + 46), -14 + rnd() * (D + 44)];
    if (x > -1 && z > -1 && x < W + 2 && z < D + 2) continue;
    const l = 0.4 + rnd() * 1.3;
    far.poly([[x, sea + 0.02, z + 0.07], [x + l, sea + 0.02, z + 0.07], [x + l, sea + 0.02, z], [x, sea + 0.02, z]], [0, 1, 0], { col: rnd() < 0.3 ? '#c98a4a' : rnd() < 0.5 ? '#5c8fd0' : '#8fd0ff', surf: lit(0.3) });
  }
  // The approach: lights on legs, out over the water, for airplanes that are late.
  for (let i = 0; i < 9; i++) {
    const x = 33 + i * 3;
    for (const z of [25.6, 26.9, 28.2]) {
      far.post(x, sea, z, 0.07, 0.06, 2.6 - i * 0.1, { col: '#8f9ad8', seg: 6 });
      far.turned(x, sea + 2.6 - i * 0.1, z, [[0, 0], [0.16, 0.05], [0, 0.2]], { col: z === 26.9 ? '#ffffff' : '#ff8a6b', seg: 8, surf: lit(1) });
    }
    far.box(x, sea + 2.3 - i * 0.1, 26.9, 0.12, 0.1, 2.9, { col: '#8f9ad8', r: 0 });
  }
  // One that got away. It is holding.
  far.at([W + 15, 3.4, 5], () => {
    far.at([0, 0, 0], () => far.turned(0, -2.6, 0, [[0, 0], [0.5, 0.5], [0.62, 1.4], [0.62, 3.8], [0.3, 5], [0, 5.4]], { col: (_x, y) => (y < -1.5 ? '#ffd45c' : '#eef2ff'), seg: 16, surf: GLOSS }), { rz: -PI / 2 });
    far.box(0.1, -0.1, 0, 1.3, 0.12, 6.4, { col: '#c7cff2', r: 0.03 });
    far.box(-2.2, 0.3, 0, 0.8, 1.4, 0.12, { col: '#ffd45c', r: 0.03 });
    for (const s of [-1, 1]) far.turned(0.1, 0, s * 3.2, [[0, 0], [0.12, 0.05], [0, 0.16]], { col: s > 0 ? '#ff4a5e' : '#6fffb0', seg: 7, surf: lit(1) });
  }, { ry: -0.5 });
  for (const [x, z, a] of [[9, D + 7, 0.2], [W + 8, 17, 1.7], [20, D + 10, -0.3]] as const) far.at([x, sea - 0.1, z], () => {
    far.box(0, 0, 0, 3.4, 0.8, 1.2, { col: (_x, y) => (y < sea + 0.2 ? '#8c2f38' : '#eef2ff'), r: 0.1, div: 0.4 });
    far.box(-0.4, 0.8, 0, 1.3, 0.7, 0.8, { col: '#5a8fd6', r: 0.05 });
    far.box(-0.4, 1.1, 0.41, 1, 0.26, 0.02, { col: '#ffd58a', r: 0, surf: lit(0.7) });
  }, { ry: a });
  for (let i = 0; i < 14; i++) {
    tower(far, -18 + i * 4.8, -15 - (i % 3) * 2.2, 3.8, 4, sea, 4.6 + ((i * 7) % 5) * 1.1, 0.3);
    if (i < 10) tower(far, -16 - (i % 3) * 2.2, -9 + i * 4.8, 4, 3.8, sea, 4.4 + ((i * 5) % 6) * 0.9, 0.3);
  }
  return finish('airport', parts, ['prop_spin_radar', 'prop_chandelier', ...AIRPORT.flatMap((p, i) => (p.look === 'door' || p.turns || p.gives?.topples || p.path?.loop ? [`slab_${i}`] : []))]);
}
