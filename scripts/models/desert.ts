import { CANYON, DESERT, DESERT_GIGS, MESA, RAIL, TOMB } from '../../src/shared/sim/chaos/desert.ts';
import { rideAt } from '../../src/shared/sim/movement.ts';
import { barrel, bell, lantern } from './beasts.ts';
import { plunger } from './beasts2.ts';
import { pick, reseed, rnd } from './city.ts';
import { floors, type Job, lay, lip, LOOKS, mottle, movers, sides, worn } from './floors.ts';
import { ringLip } from './floors2.ts';
import './floors3.ts';
import type { Part } from './glb.ts';
import { type Col, GLOSS, GOLD, Kit, lit, METAL } from './kit.ts';
import { finish } from './place.ts';
import { abs, ball, blend, carve, cos, egg, floor, hypot, limb, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';
import { outline } from './shape.ts';

/** High Noon. It is ten to twelve, and it has been for as long as anybody can remember. */
const W = 38, D = 30, DOWN = 8;
const BANDS = ['#e0a068', '#c97a4a', '#a8553a', '#d08a58', '#8a4438', '#6a3a40'];
/** Which layer this is, all the way round the canyon. They were laid down in order, and so is this. */
const strata = (x: number, y: number, z: number): V3 => {
  const v = max(0, -y + 0.35 * sin(x * 0.42 + z * 0.5) + 0.22 * speck(x, y, z, 0.9)) / 1.25;
  const n = min(BANDS.length - 1, floor(v));
  const c = tint(BANDS[n]!, BANDS[min(BANDS.length - 1, n + 1)]!, smooth(0.7, 1, v - n));
  return tint(tint(c, '#ffe0b8', 0.12 * speck(x, y * 3, z, 6)), '#2a1a3a', 0.6 * smooth(-1.5, -DOWN, y));
};

LOOKS.butte = (j: Job) => {
  const { k, p, w, d, h, shut } = j;
  const col = p.paint ?? '#c98a5a';
  if (h < 0.4) {
    // An arch, and the reason it has not fallen down is that it has not noticed.
    k.box(0, 0, 0, w, h, d, { col: worn(tint(col, '#a8553a', 0.3), 0), r: 0.06, div: 0.4 });
    for (let i = 0; i < w * 2.4; i++) k.turned(-w / 2 + 0.3 + rnd() * (w - 0.6), -0.28 - rnd() * 0.24, (rnd() - 0.5) * (d - 0.5), [[0, 0], [0.24, 0.12], [0.3, 0.4], [0, 0.5]], { col: tint(col, '#8a4438', rnd() * 0.7), seg: 7 });
  } else {
    k.box(0, 0, 0, w - 0.14, h - 0.05, d - 0.14, { col: tint(col, '#6a3a40', 0.5), r: 0, div: 1.8 });
    const rows = max(2, Math.round(h / 0.42));
    for (let r = 0; r < rows; r++) {
      const c = tint(BANDS[(r * 2 + floor(h)) % 4]!, col, 0.4);
      const out = 0.05 * sin(r * 2.1 + w);
      sides(j, 1.25, (u, len) => k.box(u + 0.1 * (rnd() - 0.5), (r * h) / rows - 0.01, -0.09 + out + 0.05 * rnd(), len * 1.05, h / rows + 0.01 - (r === rows - 1 ? 0.03 : 0), 0.24, { col: worn(tint(c, '#4a2a3a', rnd() * 0.2), 0.12), r: 0.05, surf: [0.95, 0, 0, 0] }), (r + 0.5) / rows);
    }
  }
  lay(k, -w / 2, -d / 2, w, d, h, 1.4, 1.4, () => mottle(tint('#e0a878', pick(['#ffe0b8', '#c98a5a', '#d89a78']), rnd() * 0.4), 0.26, '#a8603f'), { flat: true, bond: true, gap: 0.018, sink: 0.01, div: 0.7, surf: [0.95, 0, 0, 0], skip: (x, z, a, b) => shut(x - a * 0.9, h + 0.1, z) && shut(x + a * 0.9, h + 0.1, z) && shut(x, h + 0.1, z + b * 0.9) });
  lip(j);
};
LOOKS.sandstone = (j: Job) => {
  const { k, w, d, h, shut } = j;
  k.box(0, 0, 0, w - 0.08, h - 0.05, d - 0.08, { col: '#a8804a', r: 0, div: 1.6 });
  const rows = 2;
  for (let r = 0; r < rows; r++) sides(j, 0.95, (u, len, i) => {
    const x = u + (r ? 0 : 0);
    k.box(x, (r * (h - 0.05)) / rows + 0.01, 0.0, len - 0.03, (h - 0.05) / rows - 0.02, 0.12, { col: worn(tint('#d8b078', pick(['#ffe8c0', '#b8864a', '#c99a60']), rnd() * 0.4), 0.2), r: 0.03, div: 0.5, surf: [0.92, 0, 0, 0] });
    // Somebody's life story. It is mostly birds.
    if (r === 1 && i % 2 === 0) for (let q = 0; q < 3; q++) {
      const c = pick(['#3f8a8a', '#c93a4e', '#2f4a9a', '#d88a2c']);
      const [a, b2] = [x + (q - 1) * 0.24, (h - 0.05) / 2 + 0.12];
      if (q === 1) k.at([a, b2 + 0.06, 0.07], () => { k.turned(0, 0, 0, [[0, 0], [0.01, 0]], { col: c, seg: 5 }); k.at([0, 0.08, 0], () => k.turned(0, -0.01, 0, [[0.09, 0], [0.09, 0.02], [0, 0.02]], { col: c, seg: 14 }), { rx: PI / 2 }); });
      else k.box(a, b2, 0.066, 0.05 + 0.06 * rnd(), 0.1 + 0.12 * rnd(), 0.014, { col: c, r: 0 });
    }
  }, (r + 0.5) / rows);
  lay(k, -w / 2, -d / 2, w, d, h, 1, 0.8, () => mottle(tint('#e8c890', pick(['#ffe8c0', '#c99a60', '#d8a878']), rnd() * 0.35), 0.24, '#a8804a'), { flat: true, bond: true, gap: 0.02, sink: 0.006, div: 0.6, surf: [0.92, 0, 0, 0], skip: (x, z, a, b) => shut(x - a * 0.9, h + 0.1, z - b * 0.9) && shut(x + a * 0.9, h + 0.1, z + b * 0.9) && shut(x - a * 0.9, h + 0.1, z + b * 0.9) && shut(x + a * 0.9, h + 0.1, z - b * 0.9) });
  lip(j);
};
LOOKS.dust = ({ k, w, d, h }: Job) => {
  k.box(0, -0.05, 0, w, h + 0.044, d, { col: (x, _y, z) => {
    const rut = min(abs(z - 0.55 + 0.1 * sin(x * 0.8)), abs(z + 0.55 + 0.1 * sin(x * 0.7)));
    return tint(tint('#e8bc8a', '#d0986a', 0.7 * speck(x, 0, z, 3)), '#a8683f', 0.5 * smooth(0.16, 0.05, rut) + 0.25 * smooth(d / 2 - 0.5, d / 2, abs(z)));
  }, r: 0, div: 0.4, surf: [0.98, 0, 0, 0] });
};
LOOKS.quicksand = ({ k, w, h }: Job) => {
  const r = w / 2;
  for (let q = 0; q < 6; q++) for (let i = 0; i < 26; i++) {
    const at = (s: number, a: number): V3 => {
      const rr = (r * s) / 6 * (1 + 0.07 * sin(a * 3 + s));
      return [sin(a + s * 0.5) * rr, h + 0.012 - 0.02 * (1 - s / 6), cos(a + s * 0.5) * rr];
    };
    const [a, b2] = [(i / 26) * 2 * PI, ((i + 1) / 26) * 2 * PI];
    k.poly([at(q + 1, a), at(q + 1, b2), at(q, b2), at(q, a)], [0, 1, 0], { col: tint(q % 2 ? '#e8cc94' : '#c99a60', '#8a6038', 0.5 * smooth(3, 0, q)), surf: [0.9, 0, 0, 0] });
  }
  // The last thing anybody saw of him was his hat.
  k.at([0.2, h, -0.1], () => { k.turned(0, 0, 0, [[0.27, 0], [0.28, 0.02], [0.15, 0.03], [0.13, 0.16], [0, 0.17]], { col: '#6a4230', seg: 14 }); }, { rz: 0.22 });
};
LOOKS.grave = (j: Job) => {
  const { k, w, d, h } = j;
  k.at([0, 0, 0], () => {
    k.box(0, 0, 0, w, h - 0.24, d, { col: worn('#a8a0b4', 0.4), r: 0.03, div: 0.3 });
    k.box(0, h - 0.3, 0, w * 0.8, 0.28, d, { col: worn('#a8a0b4', 0), r: 0.1, div: 0.2 });
    for (const [y, l] of [[h - 0.3, 0.44], [h - 0.44, 0.3], [h - 0.58, 0.4]] as const) if (y > 0.1) k.box(0, y, d / 2 + 0.005, l, 0.05, 0.012, { col: '#5a5270', r: 0 });
  }, { rz: (rnd() - 0.5) * 0.12 });
  for (let i = 0; i < 3; i++) k.turned((rnd() - 0.5) * w, 0, d / 2 + 0.12, [[0, 0], [0.06, 0.03], [0, 0.1]], { col: pick(['#ff7a9c', '#ffd45c', '#ffffff']), seg: 6 });
};
/** It is leather, it is bolted down, and it hates everybody the same amount. */
LOOKS.bull = (j: Job) => {
  const { k, w, h } = j;
  const r = w / 2;
  k.turned(0, 0, 0, [[r * 0.4, 0], [r * 0.34, 0.14], [r * 0.4, h * 0.4], [r * 0.96, h * 0.55], [r, h * 0.72], [r - 0.06, h - 0.03], [r - 0.16, h]], { col: (x, y, z) => (y < h * 0.45 ? '#5a6078' : floor((Math.atan2(z, x) / PI) * 7) & 1 ? '#a85a3a' : '#8a4630'), seg: 34, surf: [0.5, 0, 0, 0] });
  for (let i = 0; i < 24; i++) {
    const [a, b2] = [(i / 24) * 2 * PI, ((i + 1) / 24) * 2 * PI];
    k.poly([[sin(a) * (r - 0.1), h, cos(a) * (r - 0.1)], [sin(b2) * (r - 0.1), h, cos(b2) * (r - 0.1)], [0, h + 0.001, 0], [0, h + 0.001, 0]], [0, 1, 0], { col: floor(i / 4) % 2 ? '#d88a5a' : '#c97a4a', surf: [0.5, 0, 0, 0] });
  }
  // Which end is the front. It matters less than you would think.
  k.at([r - 0.12, h - 0.1, 0], () => {
    k.box(0.16, 0, 0, 0.44, 0.34, 0.4, { col: '#7a3a2a', r: 0.1, div: 0.12 });
    k.box(0.36, 0.0, 0, 0.16, 0.2, 0.34, { col: '#e0b090', r: 0.06 });
    for (const s of [-1, 1]) {
      k.tube([[0.12, 0.28, s * 0.18], [0.14, 0.42, s * 0.4], [0.2, 0.62, s * 0.42]], 0.045, { col: '#fff0d0', seg: 7 });
      k.turned(0.37, 0.2, s * 0.13, [[0, 0], [0.05, 0.02], [0, 0.05]], { col: '#ffffff', seg: 7 });
    }
  });
  k.tube([[-r + 0.1, h - 0.1, 0], [-r - 0.2, h + 0.1, 0.1], [-r - 0.3, h - 0.2, 0.16]], 0.03, { col: '#5a2a1a', seg: 5 });
  ringLip(k, r - 0.02, h, 34);
};
LOOKS.well = (j: Job) => {
  const { k, w, h } = j;
  const r = w / 2;
  for (let y = 0; y < 3; y++) for (let i = 0; i < 11; i++) {
    const a = ((i + (y % 2) * 0.5) / 11) * 2 * PI;
    k.at([sin(a) * (r - 0.13), (y * h) / 3, cos(a) * (r - 0.13)], () => k.box(0, 0, 0, 0.47, h / 3 - 0.02, 0.28, { col: worn(tint('#a8a0b4', pick(['#ffffff', '#5a5270', '#c9a080']), rnd() * 0.35), 0.3), r: 0.05 }), { ry: a });
  }
  k.turned(0, h - 0.06, 0, [[r - 0.2, 0], [0, 0.002]], { col: (x, _y, z) => tint('#3fb0d8', '#1a3a6a', smooth(0.2, 0.7, hypot(x, z))), seg: 24, surf: [0.06, 0.2, 0.1, 0] });
  ringLip(k, r, h, 30);
};
LOOKS.trestle = (j: Job) => {
  const { k, w, d } = j;
  for (let i = 0; i < 4; i++) {
    const x = -w / 2 + 0.6 + (i * (w - 1.2)) / 3;
    for (const s of [-1, 1]) k.at([x, -0.1, s * d * 0.3], () => k.box(0, -DOWN, 0, 0.18, DOWN, 0.18, { col: (_x, y) => tint('#7a4a34', '#2a1a3a', 0.8 * smooth(-1, -DOWN, y)), r: 0, div: 1.4 }), { rx: s * -0.1 });
    for (let y = -1.6; y > -DOWN + 1; y -= 1.7) for (const s of [-1, 1]) k.at([x, y, s * 0.02], () => k.box(0, -0.05, 0, 0.1, 0.1, d * 0.86, { col: tint('#6a4030', '#2a1a3a', 0.8 * smooth(-1, -DOWN, y)), r: 0 }), { rx: s * 0.6 });
  }
  for (const s of [-1, 1]) k.box(0, -0.3, s * d * 0.3, w, 0.28, 0.2, { col: worn('#8a5638', 0), r: 0.02, div: 0.9 });
};

/** A locomotive, long along z, and in front. */
function train(j: Job): void {
  const { k, p, h } = j;
  const [X, Z] = [1.5, 2.5];
  const col = p.paint ?? '#e8453c';
  for (const z of [-0.8, 0, 0.8]) for (const s of [-1, 1]) k.at([s * 0.66, 0.24, z], () => k.turned(0, -0.05, 0, [[0.05, 0], [0.26, 0.01], [0.26, 0.09], [0.05, 0.1]], { col: '#c93a3a', seg: 14, surf: METAL }), { rz: PI / 2 });
  k.box(0, 0.14, 0, X - 0.3, 0.18, Z, { col: '#2a2a3c', r: 0.02, surf: METAL });
  if (col === '#e8453c') {
    k.at([0, 0.72, 0.2], () => k.at([0, 0, 0], () => k.turned(0, -1.0, 0, [[0.4, 0], [0.42, 0.04], [0.42, 1.9], [0.38, 1.98], [0, 2.02]], { col: (_x, y) => (abs(y - 0.2) < 0.06 || abs(y - 1.1) < 0.06 ? '#ffcf4a' : '#33384f'), seg: 22, surf: METAL }), { rx: PI / 2 }));
    k.box(0, 0.3, -0.86, X, h - 0.32, 0.8, { col: worn(col, 0.2), r: 0.05, div: 0.4, surf: GLOSS });
    k.box(0, h * 0.62, -0.86, X + 0.02, 0.28, 0.5, { col: '#ffd58a', r: 0.02, surf: lit(0.5) });
    k.turned(0, 1.0, 0.86, [[0.12, 0], [0.12, 0.3], [0.24, 0.56], [0.22, 0.6], [0.1, 0.5]], { col: '#22222e', seg: 14, surf: METAL });
    k.turned(0, 1.08, 0.1, [[0.14, 0], [0.14, 0.1], [0, 0.2]], { col: '#ffcf4a', seg: 12, surf: GOLD });
    k.turned(0, 0.78, 1.24, [[0, 0], [0.16, 0.03], [0.16, 0.12], [0, 0.18]], { col: '#ffe9ae', seg: 10, surf: lit(1) });
    for (let i = -2; i <= 2; i++) k.at([i * 0.22, 0.06, 1.3], () => k.box(0, 0, 0.06, 0.09, 0.3, 0.09, { col: '#c93a3a', r: 0.01 }), { rx: 0.5 });
    k.box(0, h - 0.06, -0.2, X - 0.1, 0.06, Z - 0.5, { col: worn('#c93a3a', 0), r: 0.02 });
  } else {
    k.box(0, 0.3, 0, X, h - 0.36, Z - 0.16, { col: worn(col, 0.25), r: 0.03, div: 0.5 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) k.box(s * (X / 2), 0.32, -Z / 2 + 0.26 + i * 0.28, 0.03, h - 0.42, 0.24, { col: worn(tint(col, i % 2 ? '#ffffff' : '#2a1a3a', 0.12), 0.2), r: 0.005 });
      k.box(s * (X / 2 + 0.02), 0.34, 0, 0.04, h - 0.46, 0.6, { col: tint(col, '#2a1a3a', 0.4), r: 0.01 });
    }
    k.box(0, h - 0.08, 0, X + 0.04, 0.08, Z - 0.1, { col: worn(tint(col, '#ffffff', 0.15), 0), r: 0.02, div: 0.5 });
    if (col === '#c98a4a') for (let i = 0; i < 6; i++) k.box((rnd() - 0.5) * 0.9, h - 0.01, (rnd() - 0.5) * 1.8, 0.3, 0.05, 0.3, { col: '#ffcf4a', r: 0.01, surf: GOLD });
  }
  for (const [x, z, a, b2] of [[0, Z / 2 - 0.09, X, 0.06], [0, -Z / 2 + 0.05, X, 0.06], [X / 2 - 0.03, 0, 0.06, Z - 0.1], [-X / 2 + 0.03, 0, 0.06, Z - 0.1]] as const) k.box(x, h - 0.01, z, a, 0.02, b2, { col: '#f4ead0', r: 0 });
}
/** It waves. It does not mean it. */
const cactus = (): Kit => {
  const k = new Kit();
  const green: Col = (x, y, z) => tint(tint('#4f9a5f', '#2f6a54', 0.7 * smooth(0.3, 0.9, abs(sin(Math.atan2(z, x) * 5)))), '#a8d878', 0.24 * smooth(1.2, 2.3, y));
  k.clay(blend(0.1, limb([0, 0, 0], [0, 2.1, 0], 0.26, 0.24), limb([0, 0.9, 0], [0.56, 0.98, 0], 0.15, 0.16), limb([0.56, 0.98, 0], [0.6, 1.6, 0], 0.16, 0.14), limb([0, 1.24, 0], [-0.5, 1.3, 0.1], 0.13, 0.14), limb([-0.5, 1.3, 0.1], [-0.54, 1.86, 0.1], 0.14, 0.12)), [[-0.8, -0.05, -0.4], [0.85, 2.45, 0.4]], 0.09, { col: green, surf: [0.7, 0, 0, 0] });
  for (let i = 0; i < 34; i++) {
    const [a, y] = [rnd() * 6.28, 0.2 + rnd() * 1.9];
    k.at([sin(a) * 0.25, y, cos(a) * 0.25], () => k.box(0, 0, 0.04, 0.014, 0.014, 0.1, { col: '#fff6d8', r: 0 }), { ry: a });
  }
  for (const [x, y, z] of [[0, 2.32, 0], [0.6, 1.72, 0], [-0.54, 1.96, 0.1]] as const) k.turned(x, y, z, [[0, 0], [0.1, 0.02], [0.13, 0.09], [0.05, 0.08], [0, 0.12]], { col: '#ff7ab0', seg: 9, surf: [0.6, 0, 0.1, 0] });
  // Eyes. You did not notice them before.
  for (const s of [-1, 1]) k.at([0.17 + s * 0.08, 1.62, 0.17 - s * 0.08], () => { k.turned(0, 0, 0, [[0, 0], [0.065, 0.03], [0.05, 0.1], [0, 0.12]], { col: '#ffffff', seg: 9 }); k.at([0.03, 0.06, 0.03], () => k.turned(0, -0.03, 0, [[0, 0], [0.034, 0.02], [0, 0.06]], { col: '#1a1a2a', seg: 7 })); });
  return k;
};
/** Something that lives under the sand, and comes up for lunch. */
const worm = (open: boolean): Kit => {
  const k = new Kit();
  const hide: Col = (x, y, z) => tint(tint('#b06a7a', '#7a3a5a', 0.7 * smooth(0.35, 0.8, abs(sin(y * 11)))), '#ffb0a0', 0.3 * speck(x, y, z, 4));
  const bend = open ? 0.12 : -0.1;
  k.clay(blend(0.08, limb([0, -0.2, 0], [bend, 0.55, 0], 0.42, 0.38), limb([bend, 0.55, 0], [bend * 1.6, 1.15, 0.1], 0.38, open ? 0.44 : 0.3)), [[-0.7, -0.1, -0.65], [0.75, 1.75, 0.8]], 0.1, { col: hide, surf: [0.4, 0, 0, 0] });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI;
    k.turned(sin(a) * 0.62, -0.02, cos(a) * 0.62, [[0.2 + rnd() * 0.12, 0], [0.16, 0.1 + rnd() * 0.08], [0, 0.2]], { col: tint('#e8bc8a', '#c98a5a', rnd()), seg: 7 });
  }
  if (open) {
    k.at([bend * 1.6, 1.42, 0.12], () => {
      k.turned(0, 0, 0, [[0.52, -0.14], [0.58, 0.02], [0.5, 0.1], [0.4, 0.02], [0.24, -0.24], [0, -0.36]], { col: (x, _y, z) => (hypot(x, z) > 0.46 ? '#d88a8a' : tint('#c9304f', '#4a0c2a', smooth(0.42, 0.1, hypot(x, z)))), seg: 24, surf: [0.24, 0, 0.04, 0] });
      for (const [n, r, l] of [[12, 0.44, 0.22], [8, 0.3, 0.17]] as const) for (let i = 0; i < n; i++) k.at([0, r > 0.4 ? 0.05 : -0.08, 0], () => k.at([0, 0, r], () => k.turned(0, 0, 0, [[0.045, 0], [0.03, l * 0.5], [0, l]], { col: '#fff6d8', seg: 6 }), { rx: -0.7 }), { ry: (i / n) * 2 * PI });
    }, { rx: 0.3, rz: -0.16 });
  } else k.at([bend * 1.6, 1.3, 0.12], () => {
    k.turned(0, 0, 0, [[0.33, 0], [0.3, 0.14], [0.14, 0.24], [0, 0.26]], { col: '#d88a8a', seg: 18, surf: [0.3, 0, 0, 0] });
    for (let i = 0; i < 9; i++) k.at([0, 0.14, 0], () => k.at([0, 0, 0.22], () => k.turned(0, 0, 0, [[0.035, 0], [0, 0.16]], { col: '#fff6d8', seg: 5 }), { rx: -1.2 }), { ry: (i / 9) * 2 * PI });
  });
  return k;
};
/** Mostly air. */
const tumbleweed = (): Kit => {
  const k = new Kit();
  for (let i = 0; i < 46; i++) {
    const [a, b2, r] = [rnd() * 6.28, rnd() * 6.28, 0.55 + rnd() * 0.42];
    k.at([0, 0.95, 0], () => k.at([0, 0, 0], () => k.tube(Array.from({ length: 9 }, (_, q) => {
      const t = (q / 8) * (2.4 + rnd() * 0.1);
      const rr = r * (0.9 + 0.12 * sin(q * 2.1 + i));
      return [rr * cos(t), rr * sin(t), 0.1 * sin(q + i)] as V3;
    }), 0.022 + 0.014 * rnd(), { col: tint('#c99a5a', pick(['#8a6038', '#e8c88a', '#a87a48']), rnd() * 0.8), seg: 4, surf: [0.95, 0, 0, 0] }), { rx: b2 }), { ry: a });
  }
  return k;
};
/** Off a wagon. The wagon is somewhere in the canyon. */
const wheel = (): Kit => {
  const k = new Kit();
  for (const r of [1.5, 0.5]) k.tube(Array.from({ length: 29 }, (_, i) => [r * sin((i / 28) * 2 * PI), 0.4, r * cos((i / 28) * 2 * PI)] as V3), r > 1 ? 0.09 : 0.06, { col: r > 1 ? '#8a5638' : '#3a3f5c', seg: 7 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI;
    k.tube([[0, 0.4, 0], [1.5 * sin(a), 0.4, 1.5 * cos(a)]], 0.045, { col: '#a56a44', seg: 6 });
    k.turned(1.5 * sin(a), 0.46, 1.5 * cos(a), [[0.09, 0], [0.09, 0.06], [0.045, 0.06], [0.045, 0.26], [0, 0.27]], { col: '#fff3de', seg: 8 });
    k.turned(1.5 * sin(a), 0.72, 1.5 * cos(a), [[0, 0], [0.05, 0.06], [0, 0.2]], { col: '#ffd98a', seg: 7, surf: lit(1) });
  }
  for (let i = 0; i < 3; i++) k.tube([[sin(i * 2.09) * 1.4, 0.44, cos(i * 2.09) * 1.4], [0, 1.9, 0]], 0.02, { col: '#8f9ad8', seg: 4, surf: METAL });
  k.tube([[0, 1.9, 0], [0, 2.4, 0]], 0.03, { col: '#8f9ad8', seg: 5, surf: METAL });
  return k;
};

export function desert(): Part[] {
  reseed(1150);
  const parts: Record<string, Kit> = {};
  const kit = (name: string) => (parts[name] ??= new Kit());
  const shape = outline(DESERT, W, D);

  /* ---------- sand ---------- */
  const g = kit('ground');
  const dune: Col = (x, _y, z) => {
    const ripple = smooth(0.5, 0.9, 0.5 + 0.5 * sin(z * 5 + x * 1.6 + 2.2 * speck(x, 0, z, 0.7)));
    return tint(tint('#e0a874', '#c98a5a', 0.6 * speck(x, 1, z, 1.4)), '#ffd8a8', 0.3 * ripple);
  };
  lay(g, 0, 0, W, D, 0, 0.5, 0.5, () => dune, { flat: true, gap: 0, sink: 0, div: 0.5, surf: [0.98, 0, 0, 0], skip: shape.skip });
  lay(g, 0.2, 0.2, 10.8, 8.1, 0.012, 10.8, 0.32, () => mottle(tint(pick(['#9a6440', '#8a5638', '#a8704a']), '#3a2430', 0.12 * rnd()), 0.4, '#3a2430'), { flat: true, gap: 0.018, sink: 0.003, div: 0.8, surf: [0.7, 0, 0, 0] });
  lay(g, 12.6, 0.2, 7.8, 6.3, 0.012, 0.7, 0.7, (i, n) => tint((i + n) % 2 ? '#c96a4a' : '#e0c090', '#4a2a3a', 0.15 * rnd()), { flat: true, gap: 0.014, sink: 0, div: 0.7, surf: [0.4, 0, 0, 0] });
  for (const [x0, a, b] of [[19.5, '#c97a6a', '#e0a890'], [24.4, '#5fa8a0', '#8fd0c0'], [29.4, '#c9a04a', '#e8c878']] as const) lay(g, x0, 24.3, x0 > 29 ? 4.9 : x0 > 24 ? 5 : 4.9, 5.4, 0.012, 0.6, 0.6, (i, n) => tint((i + n) % 2 ? a : b, '#4a2a3a', 0.14 * rnd()), { flat: true, gap: 0.014, sink: 0, div: 0.6, surf: [0.5, 0, 0, 0] });
  // The line. Sleepers, two rails, and nobody has ever seen a station.
  const over = (x: number) => x > 14.4 && x < 18.6;
  for (let x = 0.3; x < W; x += 0.62) g.box(x, over(x) ? 0.02 : -0.02, RAIL, 0.24, 0.075, 1.9, { col: worn(tint('#6a4230', '#8a5638', rnd()), 0), r: 0.01 });
  for (const s of [-0.62, 0.62]) g.box(W / 2, 0.05, RAIL + s, W, 0.075, 0.1, { col: '#c7cff2', r: 0, div: 2, surf: METAL });
  const clear = (x: number, z: number) => shape.solid(x - 0.3, z - 0.3) && shape.solid(x + 0.3, z + 0.3) && abs(z - RAIL) > 1.3 && !DESERT.some((p) => p.size && !p.pit && (p.z ?? 0) < 0.3 && abs(x - p.x) < p.size.w / 2 + 0.2 && abs(z - p.y) < p.size.d / 2 + 0.2) && !(x < 20.6 && z < 8.6) && !(x > 19.2 && x < 34.6 && z > 24);
  for (let i = 0; i < 300; i++) {
    const [x, z] = [0.4 + rnd() * (W - 0.8), 0.4 + rnd() * (D - 0.8)];
    if (!clear(x, z)) continue;
    const r = 0.04 + rnd() * 0.09;
    if (i % 5) g.turned(x, 0, z, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.7]], { col: tint('#d89a68', '#8a5a48', rnd()), seg: 6 });
    else if (i % 10) for (let q = 0; q < 6; q++) g.at([x, 0, z], () => g.box(0, 0, 0.04, 0.025, 0.26 + 0.1 * rnd(), 0.02, { col: pick(['#a8a05a', '#8a9a5a', '#c9b06a']), r: 0 }), { ry: q * 1.05, rx: 0.4 });
    else if (i % 20) {
      // Somebody's cow. It was a very nice cow.
      g.at([x, 0.05, z], () => { g.box(0, 0, 0, 0.26, 0.18, 0.36, { col: '#f4ead8', r: 0.07 }); for (const s of [-1, 1]) g.tube([[s * 0.1, 0.12, -0.12], [s * 0.3, 0.18, -0.16], [s * 0.36, 0.34, -0.14]], 0.03, { col: '#e8dcc0', seg: 6 }); for (const s of [-1, 1]) g.box(s * 0.07, 0.1, 0.17, 0.07, 0.07, 0.04, { col: '#3a2430', r: 0.02 }); }, { ry: rnd() * 6 });
    }
  }

  /* ---------- the canyon ---------- */
  const e = kit('edge');
  for (const s of shape.sides) {
    const len = s.to - s.from;
    const n = max(1, Math.round(len / 1.15));
    e.at(s.face ? [s.at, 0, s.to] : [s.from, 0, s.at], () => {
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) * len) / n;
        const { at } = e.where([u, 0, 0]);
        // Ledges: a hard layer sticks out, and the soft one under it does not.
        for (let y = 0, q = 0; y > -DOWN; q++) {
          const t = min(DOWN + y, 0.7 + 0.5 * speck(q, 0, 0, 1));
          const out = (q % 2 ? -0.12 : 0.04) + 0.1 * rnd() - 0.02 * y;
          e.box(u, y - t, -0.45 + out, len / n + 0.02, t - (q ? 0 : 0.02), 0.9, { col: (x, v, z) => strata(x + at[0], v, z + at[2]), r: 0, div: 0.62, surf: [0.96, 0, 0, 0] });
          y -= t;
        }
      }
    }, { ry: s.face ? PI / 2 : 0 });
  }
  // What made it, a long way down, still at it.
  for (const [a, b, c, d] of CANYON) e.box((a + c) / 2 + 0.8, -DOWN - 0.1, (b + d) / 2, c - a - 0.4, 0.12, d - b + 0.6, { col: (x, _y, z) => tint('#2f8a9a', '#a8f0e8', 0.7 * smooth(0.6, 0.85, speck(x, 0, z * 0.5, 3))), r: 0, div: 0.7, surf: [0.1, 0.05, 0.2, 0] });

  /* ---------- the insides ---------- */
  const t = kit('town');
  const wall = (x0: number, x1: number, h: number, col: string) => {
    const n = Math.round((x1 - x0) / 0.42);
    for (let i = 0; i < n; i++) t.box(x0 + ((i + 0.5) * (x1 - x0)) / n, 0, -0.12, (x1 - x0) / n - 0.012, h - 0.1 * rnd(), 0.2, { col: worn(tint(col, i % 3 ? '#ffffff' : '#2a1a2a', 0.08 * rnd()), 0.3), r: 0.006, div: 1.6 });
    t.box((x0 + x1) / 2, h, -0.12, x1 - x0 + 0.1, 0.12, 0.34, { col: '#f0d0a0', r: 0.02, div: 2 });
  };
  wall(-0.2, 11.2, 5, '#8a5a3a');
  wall(12.4, 20.5, 4.6, '#e08a6a');
  t.at([0, 0, 8.4], () => wall(0, 8.5, 5, '#7a4e32'), { ry: PI / 2 });
  t.neon('SALOON', 5.6 - t.width('SALOON', 0.7) / 2, 3.9, 0.06, 0.7, '#ffb13b', 0.055);
  t.neon('BANK', 14.6 - t.width('BANK', 0.6) / 2, 3.5, 0.06, 0.6, '#6ff2cf', 0.045);
  for (const [x, y] of [[1.4, 3.1], [9.8, 3.1]] as const) t.at([x, y, 0.1], () => {
    // Trophies.
    t.box(0, 0, 0, 0.6, 0.7, 0.08, { col: '#6a4230', r: 0.1 });
    t.box(0, 0.16, 0.2, 0.3, 0.34, 0.36, { col: '#c98a5a', r: 0.1, div: 0.14 });
    for (const s of [-1, 1]) t.tube([[s * 0.1, 0.5, 0.14], [s * 0.42, 0.62, 0.1], [s * 0.5, 0.96, 0.1]], 0.035, { col: '#fff0d0', seg: 6 });
  });
  // Money. All of it.
  for (let i = 0; i < 26; i++) t.box(17.7 + (i % 6) * 0.42 + 0.04 * rnd(), 0.012 + floor(i / 12) * 0.13, 0.42 + (floor(i / 6) % 2) * 0.36, 0.34, 0.12, 0.2, { col: '#ffcf4a', r: 0.03, surf: GOLD });
  for (let i = 0; i < 4; i++) t.turned(17.8 + i * 0.6, 0.012, 1.3, [[0.2, 0], [0.24, 0.14], [0.12, 0.34], [0.16, 0.42], [0, 0.4]], { col: '#d8c09a', seg: 10 });

  /* ---------- what you stand on ---------- */
  const f = kit('floors');
  const own = (p: (typeof DESERT)[number]) => (p.look === 'cart' ? train : undefined);
  floors(f, DESERT, own);
  // The tank. The legs are the important part.
  f.at([9.4, 2.4, 16.6], () => {
    void 0;
  });
  // A bar, with a great many hats on it.
  for (let i = 0; i < 5; i++) f.turned(4.8 + i * 1, 0.99, 3.4, [[0.1, 0], [0.09, 0.02], [0.08, 0.2], [0.1, 0.22], [0, 0.22]], { col: pick(['#ffb13b', '#ff7a6a', '#6ff2cf']), seg: 9, surf: [0.15, 0, 0.16, 0] });
  f.at([5.6, 0, 2.5], () => {
    f.box(0, 1.1, 0, 5, 0.9, 0.14, { col: '#5a3428', r: 0.02 });
    for (let i = 0; i < 26; i++) f.turned(-2.3 + i * 0.184, 1.2 + (i % 2) * 0.4, 0.12, [[0.05, 0], [0.055, 0.02], [0.05, 0.16], [0.02, 0.2], [0.02, 0.27], [0, 0.28]], { col: pick(['#ff5d8f', '#ffc857', '#6ff2cf', '#5fb8ff', '#b06bff', '#ff8a3c']), seg: 7, surf: [0.15, 0, 0.18, 0] });
  });
  // Over the doors, in case anybody was in doubt.
  for (const [x, z, w, text, c] of [[5.4, 8.5, 3.4, 'JUICE', '#ff7a6a'], [16.4, 6.7, 2.4, 'LOANS', '#ffd45c']] as const) f.at([x, 2, z], () => {
    f.box(0, 0, 0, w, 0.62, 0.1, { col: '#4a2a28', r: 0.04 });
    f.neon(text, -f.width(text, 0.36) / 2, 0.13, 0.08, 0.36, c, 0.03);
  });
  // The motel, which has a vacancy.
  f.at([35.2, 0, 25.4], () => {
    for (const x of [-0.3, 0.9]) f.post(x, 0, 0, 0.06, 0.05, 4.6, { col: '#c7cff2', seg: 8, surf: METAL });
    f.box(0.3, 3.1, 0, 3.2, 1.0, 0.2, { col: '#2a3a7a', r: 0.12, div: 0.4 });
    f.neon('MOTEL', 0.3 - f.width('MOTEL', 0.62) / 2, 3.32, 0.14, 0.62, '#ff5fa8', 0.05);
    f.box(0.3, 2.5, 0, 2.4, 0.5, 0.16, { col: '#7a2a4a', r: 0.06 });
    f.neon('NO POOL', 0.3 - f.width('NO POOL', 0.26) / 2, 2.62, 0.11, 0.26, '#6ff2cf', 0.022);
    for (let i = 0; i < 7; i++) f.turned(1.9 + 0.13 * i, 4.2 - i * 0.24, 0.02, [[0, 0], [0.07, 0.03], [0, 0.1]], { col: i % 2 ? '#ffd45c' : '#ffffff', seg: 7, surf: lit(1) });
  });
  // The army left this.
  f.at([3.4, 0, 12.7], () => {
    for (const s of [-1, 1]) f.at([-0.1, 0.42, s * 0.36], () => { f.turned(0, -0.05, 0, [[0.08, 0], [0.42, 0], [0.42, 0.1], [0.08, 0.1]], { col: '#8a5638', seg: 18 }); }, { rx: PI / 2 });
    f.at([-0.1, 0.62, 0], () => f.turned(0, -0.5, 0, [[0, 0], [0.12, 0.04], [0.32, 0.2], [0.34, 0.5], [0.26, 1.5], [0.32, 1.64], [0.32, 1.76], [0.22, 1.76], [0.2, 1.3]], { col: '#3a3f5c', seg: 20, surf: METAL }), { rz: -PI / 2 + 0.52 });
    for (let i = 0; i < 6; i++) f.turned(-0.9 + (i % 3) * 0.26 + (i > 2 ? 0.13 : 0), i > 2 ? 0.22 : 0, 0.7, [[0, 0], [0.11, 0.04], [0.14, 0.14], [0.1, 0.24], [0, 0.28]], { col: '#2a2a3c', seg: 10, surf: METAL });
  }, { ry: 0.23 });
  // The way in. Nobody has come out of the way in.
  f.at([32.7, 0, 19.86], () => {
    f.box(0, 0, 0, 1.3, 0.98, 0.14, { col: '#e8c890', r: 0.02 });
    f.box(0, 0, 0.04, 0.84, 0.84, 0.14, { col: (_x, y) => tint('#1a0c24', '#6fffb0', 0.5 * smooth(0.8, 0, y)), r: 0, surf: lit(0.2) });
  });
  for (const s of [-1, 1]) f.at([TOMB.x + s * 1.6, 1, 19.3], () => {
    // They have been asked to look forward.
    f.box(0, 0, 0, 0.6, 0.2, 0.6, { col: worn('#c99a60', 0.2), r: 0.02 });
    f.clay(blend(0.06, egg([0, 0.55, 0], [0.24, 0.36, 0.22]), ball([0, 0.98, 0.02], 0.21)), [[-0.34, 0.1, -0.32], [0.34, 1.3, 0.34]], 0.08, { col: worn('#e0bc84', 0) });
    for (const q of [-1, 1]) f.turned(q * 0.08, 0.98, 0.2, [[0, 0], [0.05, 0.02], [0, 0.05]], { col: '#6fffb0', seg: 7, surf: lit(0.9) });
    f.box(0, 1.14, -0.02, 0.5, 0.1, 0.34, { col: '#2f4a9a', r: 0.03 });
  });
  for (const r of DESERT_GIGS.rides!) {
    t.tube(Array.from({ length: 14 }, (_, i) => {
      const p = rideAt(r, false, i / 13);
      return [p.x, p.z + 1.55, p.y] as V3;
    }), 0.022, { col: '#d9c7a0', seg: 4 });
    for (const [x, z, y] of [r.a, r.b]) t.box(x, max(0, y - 0.6), z, 0.12, min(2.4, y + 1.6), 0.12, { col: worn('#8a5638', 0), r: 0.02 });
  }
  void carve;
  void MESA;
  Object.assign(parts, movers(DESERT, own), { prop_lever: plunger(), prop_bell: bell(), prop_chandelier: wheel(), prop_lamp: lantern(), prop_barrel: barrel(), prop_tree: cactus(), prop_flytrap: worm(true), prop_flytrap_shut: worm(false), prop_boulder: tumbleweed() });

  /* ---------- and out there, more of it ---------- */
  const far = kit('far');
  const y0 = -DOWN;
  far.box(W / 2, y0 - 0.4, D / 2, 170, 0.4, 170, { col: (x, _y, z) => tint('#5a3448', '#7a4a4a', speck(x, 0, z, 0.3)), r: 0, div: 4 });
  for (let i = 0; i < 74; i++) {
    const [x, z] = [-30 + rnd() * (W + 66), -30 + rnd() * (D + 66)];
    const out = max(-x, -z, x - W, z - D);
    if (out < 4) continue;
    const front = max(x - W, z - D);
    const [r, h] = [1.6 + rnd() * 3.4, (1.4 + rnd() * 5) * (front > 0 && front < 14 ? 0.5 : 1)];
    const dim = min(0.6, 0.14 + out / 60);
    const col: Col = (px, y, pz) => tint(tint(strata(px, (y - y0 - h) * 1.1, pz), '#5a3448', dim * 0.7), '#ffd0a0', 0.05);
    far.turned(x, y0, z, [[r * 1.5, 0], [r * 1.2, h * 0.24], [r * 1.04, h * 0.3], [r, h * 0.6], [r * 1.06, h * 0.64], [r * 0.96, h * 0.96], [r * 0.9, h], [0, h]], { col, seg: 11, surf: [0.96, 0, 0, 0] });
  }
  for (let i = 0; i < 60; i++) {
    const [x, z] = [-14 + rnd() * (W + 34), -14 + rnd() * (D + 34)];
    if (x > -2 && z > -2 && x < W + 2 && z < D + 2) continue;
    far.turned(x, y0, z, [[0.16, 0], [0.18, 1.2], [0.1, 1.6], [0, 1.7]], { col: '#3f6a5a', seg: 6 });
    if (i % 2) far.box(x + 0.3, y0 + 0.7, z, 0.5, 0.18, 0.18, { col: '#3f6a5a', r: 0.05 });
  }
  return finish('desert', parts, ['prop_boulder', 'prop_chandelier', ...DESERT.flatMap((p, i) => (p.look === 'door' || p.turns || p.path?.loop ? [`slab_${i}`] : []))]);
}
