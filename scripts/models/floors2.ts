import { brick, pick, rnd, win } from './city.ts';
import { type Job, lay, lip, LOOKS, mottle, sides, worn } from './floors.ts';
import { type Col, GLOSS, GOLD, type Kit, lit, METAL } from './kit.ts';
import { abs, cos, egg, floor, hypot, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** Floors for places that are not a street: rock, mushrooms, and somebody's good furniture. */
const EDGE = '#fff1c9';
/** The promise, for something round. */
export function ringLip(k: Kit, r: number, h: number, n = 26, seed = 0, wob = 0): void {
  const at = (i: number, q: number): V3 => {
    const a = (i / n) * 2 * PI;
    const rr = r * q * (1 + wob * sin(a * 3 + seed) * 0.06);
    return [sin(a) * rr, h + 0.012, cos(a) * rr];
  };
  for (let i = 0; i < n; i++) k.poly([at(i, 1), at(i + 1, 1), at(i + 1, 0.93), at(i, 0.93)], [0, 1, 0], { col: EDGE, surf: [0.62, 0, 0.03, 0] });
}

LOOKS.pit = () => {};
LOOKS.mushroom = ({ k, p, w, h }: Job) => {
  const r = w / 2;
  const hue = p.paint ?? '#ff5d6e';
  const pale: Col = (_x, y, _z) => tint('#f6e6cd', '#6a8a7a', smooth(0, -2.6, y));
  // The stem goes down to wherever it is they come from.
  const deep = (p.z ?? 0) > 0.05 ? 7 : p.z ?? 0;
  if (deep > 1) k.turned(0, -deep, 0, [[r * 0.34, 0], [r * 0.26, deep * 0.5], [r * 0.24, deep - 0.7], [r * 0.34, deep]], { col: pale, seg: 16 });
  k.turned(0, 0, 0, [[r * 0.3, -0.02], [r * 0.62, 0.02], [r * 0.93, 0.1]], { col: (x, _y, z) => tint('#fff1dc', '#d8b8a0', floor(Math.atan2(x, z) * 14) & 1 ? 0.35 : 0), seg: 40 });
  k.turned(0, 0, 0, [[r * 0.92, 0.09], [r, 0.16], [r * 1.01, h * 0.55], [r * 0.985, h - 0.03], [r * 0.95, h]], { col: (x, y, z) => tint(hue, '#3a1440', 0.3 * smooth(h * 0.6, 0.1, y) + 0.06 * speck(x, y, z, 5)), seg: 34, surf: [0.32, 0, 0.05, 0] });
  k.turned(0, 0, 0, [[r * 0.95, h], [0, h + 0.012]], { col: tint(hue, '#ffffff', 0.1), seg: 34, surf: [0.32, 0, 0.05, 0] });
  for (let i = 0; i < 9; i++) {
    const [a, d] = [i * 2.4 + r, r * (0.24 + 0.6 * Math.sqrt((i + 0.3) / 9))];
    k.turned(sin(a) * d, h + 0.004, cos(a) * d, [[0.13 + 0.12 * speck(i, r, 1, 1), 0.012], [0.09, 0.03], [0, 0.034]], { col: '#fff6e8', seg: 10, surf: [0.5, 0, 0.1, 0] });
  }
  ringLip(k, r * 0.985, h, 30);
};
LOOKS.trunk = ({ k, w, h }: Job) => {
  const r = w / 2;
  const bark: Col = (x, y, z) => {
    const a = Math.atan2(x, z);
    return tint(tint('#5d4232', '#3a2a28', 0.6 * abs(sin(a * 7 + 0.5 * sin(y * 2)))), '#6f8f52', 0.7 * smooth(0.62, 0.82, speck(x, y, z, 1.6)));
  };
  k.turned(0, 0, 0, [[r * 1.28, 0], [r * 1.06, 0.16], [r * 0.98, 0.5], [r * 0.96, h - 0.06], [r * 0.98, h]], { col: bark, seg: 26 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI + 0.3;
    k.tube([[sin(a) * r * 0.95, 0.7, cos(a) * r * 0.95], [sin(a) * r * 1.2, 0.2, cos(a) * r * 1.2], [sin(a) * r * 1.65, -0.05, cos(a) * r * 1.65]], 0.13, { col: bark, seg: 7 });
  }
  k.turned(0, 0, 0, [[r * 0.98, h - 0.005], [0, h]], { col: (x, _y, z) => tint('#e0b47c', '#a87448', 0.5 + 0.5 * sin(hypot(x, z) * 24)), seg: 26 });
  ringLip(k, r * 0.98, h);
};
LOOKS.log = (j: Job) => {
  const { k, w, d, h } = j;
  // Half of a tree that fell the right way.
  k.at([0, h - w * 0.5, -d / 2 - 0.5], () => k.turned(0, 0, 0, [[w * 0.5, 0], [w * 0.53, 0.3], [w * 0.5, d * 0.5], [w * 0.52, d + 0.7], [w * 0.48, d + 1]], { col: (x, y, z) => tint(tint('#6a4a34', '#432f2a', 0.6 * abs(sin(Math.atan2(x, z) * 9))), '#6f8f52', 0.7 * smooth(0.6, 0.8, speck(x, y, z, 1.4))), seg: 20 }), { rx: PI / 2 });
  lay(k, -w / 2, -d / 2, w, d, h, w, 0.42, (i, n) => mottle(tint('#a87a50', '#8a6040', rnd() * 0.7), 0.2 + 0 * (i + n)), { r: 0.014, gap: 0.03, thick: 0.07, sink: 0.012 });
  lip(j, 0.08);
};
LOOKS.rock = (j: Job) => {
  const { k, p, w, d, h, shut } = j;
  const col = p.paint ?? '#7a5a48';
  k.box(0, 0, 0, w - 0.1, h - 0.05, d - 0.1, { col: worn(tint(col, '#1d1626', 0.35), 0.4), r: 0, div: 1.8 });
  // Faces of it, cut at slightly different times by people in slightly different moods.
  const rows = max(2, Math.round(h / 0.74));
  for (let r = 0; r < rows; r++) sides(j, 1.15, (u, len) => {
    const [ww, hh] = [len * (0.86 + 0.3 * rnd()), (h / rows) * (0.86 + 0.2 * rnd())];
    k.box(u + 0.12 * (rnd() - 0.5), max(0, (r * h) / rows - 0.03), -0.1 + 0.07 * rnd(), ww, min(hh, h - 0.05 - (r * h) / rows), 0.24, { col: worn(tint(tint(col, '#c9a080', rnd() * 0.3), '#2a1f30', rnd() * 0.3), 0.3), r: 0.05, surf: [0.92, 0, 0, 0] });
  }, (r + 0.5) / rows);
  if (h > 1.1) sides(j, 2.3, (u, _len, i) => {
    // The bits everybody came for. They are not it.
    if (i % 2) for (let q = 0; q < 4; q++) k.box(u + 0.3 * (rnd() - 0.5), 0.35 + rnd() * (h - 0.8), 0.11, 0.09 + 0.08 * rnd(), 0.08, 0.05, { col: '#ffcf4a', r: 0.02, surf: GOLD });
  });
  lay(k, -w / 2, -d / 2, w, d, h, 1.35, 1.3, () => mottle(tint(tint(col, '#d8b898', 0.4), pick(['#ffffff', '#3a2c38', '#c98a60']), rnd() * 0.2), 0.34, '#33283a'), { bond: true, r: 0.03, gap: 0.02, div: 0.66, surf: [0.92, 0, 0, 0], skip: (x, z, a, b) => shut(x - a * 0.9, h + 0.1, z) && shut(x + a * 0.9, h + 0.1, z) && shut(x, h + 0.1, z + b * 0.9) });
  lip(j);
};
LOOKS.ruin = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#7f8f7a';
  const moss = (c: string | V3): Col => (x, y, z) => tint(tint(c, '#1d2a2c', 0.3 * (1 - smooth(0, 0.8, y))), '#5f8f4a', 0.75 * smooth(0.6, 0.78, speck(x, y, z, 1.7)));
  k.box(0, 0, 0, w - 0.08, h - 0.05, d - 0.08, { col: tint(col, '#14202a', 0.45), r: 0, div: 0.6 });
  const rows = max(2, Math.round(h / 0.5));
  for (let r = 0; r < rows; r++) sides(j, 1.05, (u, len, _i, _f, full) => {
    const [a, b] = r % 2 ? [u, min(full / 2, u + len)] : [u - len / 2, u + len / 2];
    k.box((a + b) / 2, (r * (h - 0.06)) / rows, -0.05, b - a - 0.035, (h - 0.06) / rows - 0.03, 0.12 + 0.03 * rnd(), { col: moss(tint(col, pick(['#ffffff', '#3a4a48']), rnd() * 0.2)), r: 0.035, div: 0.5 });
  }, (r + 0.5) / rows);
  // Faces, every so often. All the same face. It is not pleased.
  sides(j, 2.9, (u) => {
    k.box(u, h * 0.16, 0.06, 0.8, h * 0.66, 0.1, { col: moss(tint(col, '#ffffff', 0.1)), r: 0.05 });
    for (const s of [-1, 1]) {
      k.turned(u + s * 0.19, h * 0.5, 0.115, [[0, 0], [0.12, 0.02], [0.12, 0.05], [0, 0.07]], { col: '#2a3a38', seg: 10 });
      k.box(u + s * 0.19, h * 0.54, 0.13, 0.06, 0.08, 0.03, { col: '#ffcf4a', r: 0, surf: lit(0.5) });
    }
    k.box(u, h * 0.3, 0.13, 0.14, 0.18, 0.08, { col: moss('#5f6f60'), r: 0.03 });
  });
  lay(k, -w / 2, -d / 2, w, d, h, 1.15, 1.15, () => {
    const c = tint(tint(col, '#d8e0c8', 0.35), pick(['#ffffff', '#4a5a50']), rnd() * 0.2);
    return (x, _y, z) => tint(tint(c, '#3f4f48', 0.2 * speck(x, 1, z, 5)), '#5f8f4a', 0.7 * smooth(0.6, 0.8, speck(x + 9, 2, z, 1.3)));
  }, { r: 0.03, gap: 0.04, bond: true, skip: (x, z, a, b) => j.shut(x - a * 0.9, h + 0.1, z) && j.shut(x + a * 0.9, h + 0.1, z) && j.shut(x, h + 0.1, z + b * 0.9) });
  lip(j);
};
LOOKS.thatch = (j: Job) => {
  const { k, w, d, h } = j;
  if (h < 0.6) {
    k.box(0, 0, 0, w - 0.3, h - 0.06, d - 0.3, { col: '#7a5236', r: 0.02 });
    for (let r = 0; r < 3; r++) sides(j, 0.26, (u, len) => k.at([u, h - 0.05 - r * 0.02, 0.05 + r * 0.05], () => k.box(0, -0.36, 0, len * 0.9, 0.38, 0.05, { col: tint('#d6b56c', '#8f6f3a', rnd() * 0.7), r: 0.01 }), { rx: -0.32, rz: (rnd() - 0.5) * 0.12 }));
    lay(k, -w / 2, -d / 2, w, d, h, 0.36, d / 4, () => mottle(tint('#d6b56c', '#b08a4a', rnd()), 0.3, '#7a5a30'), { r: 0.02, gap: 0.015, surf: [0.95, 0, 0, 0] });
    return lip(j);
  }
  // Poles, matting and a doorway with beads in it.
  k.box(0, 0, 0, w - 0.1, h - 0.3, d - 0.1, { col: (x, y, z) => tint('#c79a5e', '#8a6438', 0.6 * abs(sin(y * 26)) * (0.5 + 0.5 * speck(x, y, z, 6))), r: 0.02, div: 0.3 });
  sides(j, 0.62, (u) => k.post(u, 0, 0, 0.055, 0.05, h - 0.2, { col: worn('#7a5236', 0.3), seg: 8 }));
  sides(j, 1.7, (u, _l, i, f) => (!f && i === 1 ? undefined : win(k, u, h * 0.42, 0.62, 0.6, { frame: '#7a5236', on: true, life: 0 })));
  k.at([-w / 2 + w * 0.36, 0, d / 2], () => {
    k.box(0, 0, 0, 1.0, 1.6, 0.06, { col: '#2a1c2c', r: 0.02 });
    for (let i = 0; i < 9; i++) for (let q = 0; q < 8; q++) k.turned(-0.42 + i * 0.105, 1.42 - q * 0.17, 0.05, [[0, 0], [0.03, 0.02], [0, 0.05]], { col: ['#ff5d98', '#ffd45c', '#6ff2cf'][(i + q) % 3]!, seg: 5 });
  });
  for (let r = 0; r < 3; r++) sides(j, 0.24, (u, len) => k.at([u, h - 0.05 - r * 0.02, 0.05 + r * 0.05], () => k.box(0, -0.36, 0, len * 0.9, 0.38, 0.05, { col: tint('#d6b56c', '#8f6f3a', rnd() * 0.7), r: 0.01 }), { rx: -0.32, rz: (rnd() - 0.5) * 0.12 }));
  lay(k, -w / 2, -d / 2, w, d, h, 0.34, d / 3, () => mottle(tint('#d6b56c', '#b08a4a', rnd()), 0.3, '#7a5a30'), { r: 0.02, gap: 0.015, surf: [0.95, 0, 0, 0] });
  lip(j);
};
LOOKS.shack = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#8a5a3a';
  if (min(w, d) < 0.4) {
    // A wall of it, and not the whole hut.
    k.box(0, 0, 0, w - 0.04, h - 0.04, d - 0.04, { col: worn(tint(col, '#1d1626', 0.3), 0.4), r: 0, div: 1.6 });
    sides(j, 0.4, (u, len, i) => k.box(u, 0.02, 0.004 + 0.02 * rnd(), len - 0.03, h - 0.08 - 0.05 * rnd(), 0.04, { col: worn(tint(tint(col, '#c98a5a', rnd() * 0.4), '#3a2830', rnd() * 0.3), 0.35), r: i % 2 ? 0 : 0.01, div: 1.2 }));
    sides(j, 2, (u, len) => len > 1.7 && win(k, u, h * 0.42, 0.62, 0.56, { frame: '#c98a50', on: true }));
    return lip(j, 0.05);
  }
  k.box(0, 0, 0, w - 0.06, h - 0.05, d - 0.06, { col: worn(col, 0.4), r: 0, div: 0.6 });
  sides(j, 0.36, (u, len) => k.box(u, 0.02, -0.01 + 0.02 * rnd(), len - 0.03, h - 0.14 - 0.08 * rnd(), 0.05, { col: worn(tint(tint(col, '#c98a5a', rnd() * 0.4), '#3a2830', rnd() * 0.3), 0.35), r: 0.01, div: 0.8 }));
  sides(j, 1.5, (u, _len, i, f) => {
    if (f || i !== 1) return win(k, u, h * 0.4, 0.7, 0.62, { frame: '#c98a50', on: i % 3 !== 2 });
    k.box(u, 0, 0.03, 0.98, 1.6, 0.06, { col: '#c98a50', r: 0.02 });
    k.box(u, 0.02, 0.06, 0.8, 1.5, 0.05, { col: worn('#4f6f7a', 0.3), r: 0.015 });
    k.box(u, 1.0, 0.09, 0.4, 0.32, 0.012, { col: '#ffd58a', r: 0, surf: lit(0.5) });
  });
  k.at([0, 0, d / 2 + 0.03], () => {
    k.box(w * 0.18, h * 0.76, 0.05, 2.3, 0.42, 0.06, { col: '#e8d2a0', r: 0.02 });
    k.neon('ASSAY', w * 0.18 - k.width('ASSAY', 0.24) / 2, h * 0.76 + 0.09, 0.09, 0.24, '#5a3424', 0.022, 0);
  });
  // Tin, in sheets, one of them borrowed.
  lay(k, -w / 2, -d / 2, w, d, h, 0.26, d / 2, (i, n) => mottle(tint(i % 9 > 6 && n ? '#b8764a' : '#8e98b8', '#5a6488', i % 2 ? 0.4 : 0), 0.3, '#7a4a34'), { r: 0.012, gap: 0.03, surf: [0.45, 0.5, 0, 0], sink: 0.012 });
  lip(j);
};
LOOKS.cart = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#d9a441';
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) for (const ry of [0, PI / 2]) k.at([x * w * 0.3, 0.06, z * d * 0.3], () => k.at([0, 0, 0.09], () => k.turned(0, 0, 0, [[0.17, 0], [0.17, 0.04], [0.13, 0.05], [0.13, 0.09], [0, 0.09]], { col: '#4a5070', seg: 14, surf: METAL }), { rx: PI / 2 }), { ry });
  k.box(0, 0.1, 0, w * 0.8, 0.12, d * 0.8, { col: '#3a3f5c', r: 0.02, surf: METAL });
  // The tub: wider at the top, dented all over.
  for (let i = 0; i < 4; i++) k.box(0, 0.2 + i * 0.14, 0, w * (0.78 + i * 0.065), 0.145, d * (0.78 + i * 0.065), { col: worn(tint(col, '#2a2440', 0.1 * (3 - i)), 0.3), r: 0.04, div: 0.5, surf: [0.5, 0.35, 0, 0] });
  k.box(0, h - 0.16, 0, w, 0.1, d, { col: tint(col, '#ffffff', 0.2), r: 0.03, surf: METAL });
  for (const ry of [0, PI / 2]) k.at([0, 0, 0], () => {
    for (const x of [-0.42, 0, 0.42]) k.box(x * w, 0.24, d * 0.46, 0.05, h - 0.4, 0.07, { col: '#3a3f5c', r: 0.01, surf: METAL });
  }, { ry });
  for (const ry of [PI, PI * 1.5]) k.at([0, 0, 0], () => {
    for (const x of [-0.42, 0, 0.42]) k.box(x * w, 0.24, d * 0.46, 0.05, h - 0.4, 0.07, { col: '#3a3f5c', r: 0.01, surf: METAL });
  }, { ry });
  // It turns to face where it is going, so there is a front, with lights, and a back, with one.
  for (const x of [-0.3, 0.3]) k.turned(x * w, h * 0.42, d * 0.485, [[0, 0], [0.13, 0.04], [0.13, 0.14], [0, 0.18]], { col: '#ffe9ae', seg: 10, surf: lit(0.95) });
  k.turned(0, h * 0.42, -d * 0.485, [[0, 0], [0.1, 0.03], [0.1, 0.11], [0, 0.14]], { col: '#ff4f5e', seg: 10, surf: lit(0.8) });
  // Full, and heaped, and flat enough to stand on, which is the only honest thing about it.
  k.box(0, h - 0.12, 0, w - 0.12, 0.1, d - 0.12, { col: (x, _y, z) => tint('#ffcf4a', '#c98a1c', speck(x, 0, z, 9)), r: 0.02, div: 0.14, surf: GOLD });
  for (let i = 0; i < 16; i++) k.box((rnd() - 0.5) * (w - 0.3), h - 0.05, (rnd() - 0.5) * (d - 0.3), 0.14, 0.055 + 0.02 * rnd(), 0.13, { col: tint('#ffd95c', '#e0a02c', rnd()), r: 0.03, surf: GOLD });
  lip(j, 0.06);
};
/** Wallpaper, a rail, a skirting board, and a top you can put a drink on. Or a foot. */
LOOKS.panel = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#5d3b63';
  k.box(0, 0, 0, w - 0.03, h - 0.05, d - 0.03, { col: (x, y, z) => tint(y > 0.56 ? tint(col, '#8a5f8f', (floor((abs(x) > 0.2 ? x : z) / 0.16) & 1) * 0.35) : '#6a4230', '#14102a', 0.3 * (1 - smooth(0, 0.4, y))), r: 0, div: 0.16 });
  sides(j, 0.66, (u, len) => {
    k.box(u, 0.12, 0.005, len - 0.1, 0.36, 0.03, { col: worn('#7a4e36', 0.2), r: 0.012 });
    k.box(u, 0.18, 0.015, len - 0.24, 0.24, 0.03, { col: worn('#8f6044', 0.2), r: 0.012 });
  });
  k.box(0, 0, 0, w + 0.05, 0.1, d + 0.05, { col: '#4a2c28', r: 0.015 });
  k.box(0, 0.52, 0, w + 0.05, 0.06, d + 0.05, { col: '#c79a5e', r: 0.015 });
  k.box(0, h - 0.06, 0, w + 0.06, 0.055, d + 0.06, { col: mottle('#a8764a', 0.2), r: 0.015, div: 0.8, surf: GLOSS });
  lip(j, 0.07);
};
LOOKS.gallery = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#6b3f5c';
  if (h < 0.6) {
    // A floor with nothing under it: joists, a painted edge, and the same carpet.
    k.box(0, 0, 0, w - 0.02, h - 0.03, d - 0.02, { col: worn('#6a4030', 0), r: 0.01, div: 1.2 });
    sides(j, 1.1, (u, len) => {
      k.box(u, 0.02, 0.01, len - 0.03, h - 0.1, 0.05, { col: worn(tint(col, '#8f6044', 0.35), 0), r: 0.01 });
      k.turned(u, -0.14, -0.02, [[0, 0], [0.06, 0.04], [0.04, 0.14]], { col: '#d8a63f', seg: 7, surf: GOLD });
    });
    lay(k, -w / 2, -d / 2, w, d, h, 0.9, d, () => (x, _y, z) => (abs(z) > d / 2 - 0.3 ? '#d8a63f' : tint('#a3324f', '#6f1c3c', 0.5 * speck(x, 0, z, 16) + 0.3 * (floor((x + z) * 2.4) & 1))), { flat: true, gap: 0.004, div: 0.24, surf: [0.95, 0, 0, 0], sink: 0 });
    return lip(j);
  }
  k.box(0, 0, 0, w, h - 0.05, d, { col: worn(col, 0.3), r: 0.02, div: 0.5 });
  sides(j, 1.35, (u, len, i) => {
    if (abs(u) < 2.2 && len > 1) return;
    for (const [y, t] of [[0.2, 0.7], [1.05, h - 1.4]] as const) {
      k.box(u, y, 0.01, len - 0.18, t, 0.05, { col: '#7a4e36', r: 0.015 });
      k.box(u, y + 0.07, 0.03, len - 0.34, t - 0.14, 0.03, { col: worn(tint(col, '#8f6044', 0.4), 0.2), r: 0.012 });
    }
    // Family. Every one of them is looking at you.
    if (i % 2) {
      k.box(u, 1.2, 0.05, 0.5, 0.64, 0.06, { col: '#d8a63f', r: 0.02, surf: GOLD });
      k.box(u, 1.26, 0.08, 0.38, 0.52, 0.02, { col: '#2f3a34', r: 0 });
      k.clay(egg([u, 1.44, 0.09], [0.11, 0.15, 0.03]), [[u - 0.16, 1.24, 0.04], [u + 0.16, 1.64, 0.15]], 0.035, { col: pick(['#8a6a5a', '#b8a890', '#6a6a80']) });
      for (const s of [-1, 1]) k.box(u + s * 0.045, 1.49, 0.12, 0.034, 0.034, 0.012, { col: '#ffe9a0', r: 0, surf: lit(0.8) });
    }
  });
  k.box(0, h - 0.24, 0, w + 0.12, 0.12, d + 0.12, { col: '#8f6044', r: 0.03 });
  lay(k, -w / 2, -d / 2, w, d, h, 0.9, d, () => (x, _y, z) => (abs(z) > d / 2 - 0.34 ? '#d8a63f' : tint('#a3324f', '#6f1c3c', 0.5 * speck(x, 0, z, 16) + 0.3 * (floor((x + z) * 2.4) & 1))), { r: 0.008, gap: 0.004, div: 0.2, surf: [0.95, 0, 0, 0], sink: 0 });
  lip(j);
};
LOOKS.shelf = (j: Job) => {
  const { k, p, w, d, h } = j;
  const wood = p.paint ?? '#6a4630';
  k.box(0, 0, 0, w - 0.06, h - 0.05, d - 0.06, { col: tint(wood, '#1a1028', 0.5), r: 0, div: 0.8 });
  const rows = max(1, floor((h - 0.15) / 0.52));
  sides(j, 1.5, (u, len, i, _f, full) => {
    for (let r = 0; r <= rows; r++) k.box(u, 0.08 + (r * (h - 0.2)) / rows, 0.02, len, 0.05, 0.12, { col: worn(wood, 0.2), r: 0.012 });
    k.box(u - len / 2 + 0.03, 0, 0.02, 0.07, h - 0.08, 0.14, { col: worn(tint(wood, '#ffffff', 0.08), 0.2), r: 0.015 });
    if (i === Math.round(full / len) - 1) k.box(u + len / 2 - 0.03, 0, 0.02, 0.07, h - 0.08, 0.14, { col: worn(wood, 0.2), r: 0.015 });
    for (let r = 0; r < rows; r++) {
      let x = u - len / 2 + 0.1;
      const y = 0.13 + (r * (h - 0.2)) / rows;
      while (x < u + len / 2 - 0.14) {
        const t = 0.06 + rnd() * 0.07;
        const tall = ((h - 0.2) / rows - 0.12) * (0.68 + 0.3 * rnd());
        if (rnd() > 0.1) k.box(x + t / 2, y, 0.03, t - 0.006, tall, 0.07, { col: pick(['#a3324f', '#3f6f7a', '#c98a3f', '#4a5a9a', '#7a5a8a', '#4f7a5a', '#d8c8a8']), r: 0 });
        x += t;
      }
    }
  });
  k.box(0, h - 0.06, 0, w + 0.08, 0.055, d + 0.08, { col: mottle(tint(wood, '#d8a070', 0.35), 0.24), r: 0.015, div: 0.6 });
  lip(j);
};
LOOKS.dining = (j: Job) => {
  const { k, w, d, h } = j;
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [0, 1]] as const) k.turned(x * (w / 2 - 0.3), 0, z * (d / 2 - 0.3), [[0.1, 0], [0.07, 0.08], [0.12, 0.24], [0.06, 0.4], [0.11, h - 0.2], [0.1, h - 0.08]], { col: worn('#6a4030', 0.3), seg: 12, surf: GLOSS });
  k.box(0, 0.05, 0, w - 0.5, h - 0.2, d - 0.5, { col: '#241630', r: 0 });
  // The cloth, still ironed.
  k.box(0, h - 0.05, 0, w, 0.05, d, { col: mottle('#f3e8da', 0.1), r: 0.015, div: 0.3, surf: [0.9, 0, 0.02, 0] });
  sides(j, 0.42, (u, len) => k.turned(u, h - 0.36, -0.012, [[0, 0], [len / 2, 0.05], [len / 2 - 0.02, 0.32]], { col: '#e6d8c8', seg: 8, surf: [0.9, 0, 0, 0] }));
  k.box(0, h - 0.045, 0, w - 0.3, 0.05, 0.5, { col: (x) => tint('#a3324f', '#d8a63f', abs(abs(x) - w / 2 + 0.2) < 0.06 ? 1 : 0), r: 0.005, div: 0.3, surf: [0.95, 0, 0, 0] });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = -w / 2 + 0.6 + i * ((w - 1.2) / 3);
    k.turned(x, h, s * (d / 2 - 0.36), [[0.1, 0.005], [0.18, 0.02], [0.17, 0.026], [0.09, 0.014], [0, 0.014]], { col: '#eef2ff', seg: 16, surf: GLOSS });
    for (const q of [-0.24, 0.24]) k.box(x + q, h, s * (d / 2 - 0.36), 0.02, 0.014, 0.22, { col: '#d8dff5', r: 0, surf: METAL });
  }
  lip(j);
};
LOOKS.conservatory = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w, h - 0.05, d, { col: brick('#8f6a6a'), r: 0.02, div: 0.4 });
  sides(j, 0.92, (u, len) => {
    k.box(u, 0.12, 0.012, len - 0.1, h - 0.34, 0.05, { col: '#dfeee4', r: 0.02 });
    k.box(u, 0.18, 0.03, len - 0.22, h - 0.46, 0.04, { col: (_x, y) => tint('#2f6a5c', '#9fe0c0', smooth(0.1, h, y) * 0.6), r: 0.01, surf: [0.1, 0.1, 0.06, 0] });
    for (let i = 0; i < 3; i++) k.turned(u + (i - 1) * 0.18, 0.16, 0.055, [[0, 0], [0.08, 0.06], [0.06, 0.24 + 0.12 * (i % 2)], [0, 0.4]], { col: pick(['#4f9a5a', '#3f8a6a', '#6fb05a']), seg: 6 });
  });
  k.box(0, h - 0.14, 0, w + 0.1, 0.09, d + 0.1, { col: '#eef6f0', r: 0.025 });
  lay(k, -w / 2, -d / 2, w, d, h, 0.6, 0.6, (i, n) => mottle((i + n) % 2 ? '#dfeadf' : '#7fae98', 0.2, '#3f5a50'), { r: 0.012, gap: 0.02, surf: [0.4, 0, 0, 0] });
  lip(j);
};
LOOKS.bed = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#b3264f';
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    k.turned(x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), [[0.07, 0], [0.09, 0.1], [0.07, h - 0.04], [0.1, h], [0.06, h + 0.06], [0, h + 0.1]], { col: '#8f5c3c', seg: 10, surf: GLOSS });
  }
  k.box(0, 0.16, 0, w - 0.04, 0.2, d - 0.04, { col: worn('#7a4a30', 0.2), r: 0.03 });
  k.box(0, 0.32, 0, w - 0.1, h - 0.34, d - 0.1, { col: '#f6eef6', r: 0.1, div: 0.3 });
  // Headboard behind, so nobody trips on it.
  k.box(0, 0.1, -d / 2 + 0.02, w, h + 0.3, 0.08, { col: '#8f5c3c', r: 0.03, surf: GLOSS });
  // Turned down on one side. By whom is a question.
  k.box(0, h - 0.07, d * 0.13, w - 0.02, 0.07, d * 0.72, { col: (x, _y, z) => tint(tint(col, '#ffffff', (floor(x / 0.36) + floor(z / 0.36)) & 1 ? 0.18 : 0), '#1a1030', 0.12 * speck(x, 0, z, 5)), r: 0.03, div: 0.18, surf: [0.92, 0, 0.02, 0] });
  sides(j, 0.5, (u, len, _i, f, full) => {
    if (f && u > full / 2 - d * 0.3) return;
    k.box(u, h - 0.36, -0.02, len + 0.004, 0.34, 0.04, { col: worn(col, 0), r: 0.015, surf: [0.92, 0, 0, 0] });
  });
  for (const s of [-1, 1]) k.box(s * w * 0.24, h - 0.09, -d / 2 + 0.42, w * 0.42, 0.13, 0.52, { col: '#ffffff', r: 0.06, div: 0.2, surf: [0.92, 0, 0.03, 0] });
  lip(j, 0.06);
};
