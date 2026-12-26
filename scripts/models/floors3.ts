import { pick, rnd } from './city.ts';
import { type Job, lay, lip, LOOKS, mottle, sides, worn } from './floors.ts';
import { type Col, GLOSS, GOLD, lit, METAL } from './kit.ts';
import { abs, floor, max, min, PI, sin, smooth, speck, tint } from './sculpt.ts';

/** Rooms: what divides them, what lets you through, and what lets you down. */
const PLASTER = '#efe2d0';

/** Paper over panels, the way it was left, with the top cut off so that you can see who is in. */
LOOKS.wall = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#5d3b63';
  k.box(0, 0, 0, w - 0.05, h - 0.06, d - 0.05, { col: tint(col, '#1a1030', 0.4), r: 0, div: 1.4 });
  const dado = min(0.78, h * 0.4);
  sides(j, 0.95, (u, len, i) => {
    k.box(u, dado, 0, len + 0.002, h - dado - 0.08, 0.05, { col: worn(i % 2 ? col : tint(col, '#1a1030', 0.12), 0), r: 0, div: 1.2 });
    k.box(u, 0, 0.012, len + 0.002, dado, 0.06, { col: worn('#6a4230', 0.4), r: 0, div: 0.8 });
    if (len > 0.5) k.box(u, 0.16, 0.034, len - 0.2, dado - 0.28, 0.03, { col: worn('#8f6044', 0.25), r: 0 });
  });
  k.box(0, 0, 0, w + 0.06, 0.11, d + 0.06, { col: '#4a2c28', r: 0 });
  k.box(0, dado, 0, w + 0.05, 0.05, d + 0.05, { col: '#c79a5e', r: 0 });
  k.box(0, h - 0.07, 0, w + 0.05, 0.065, d + 0.05, { col: PLASTER, r: 0.015, div: 1.6 });
  lip(j, 0.05);
};
/** Shut. It opens for anybody, and it has never been asked to be gentle about it. */
LOOKS.door = (j: Job) => {
  const { k, w, d, h } = j;
  const wide = w > d;
  const long = wide ? w : d;
  k.at([0, 0, 0], () => {
    k.box(0, 0, 0, long - 0.04, h - 0.02, 0.13, { col: worn('#8a5638', 0.3), r: 0.02, div: 0.6 });
    for (const s of [-1, 1]) for (const [x, y, a, b] of [[-0.25, 0.16, 0.38, 0.62], [0.25, 0.16, 0.38, 0.62], [-0.25, 0.92, 0.38, h - 1.12], [0.25, 0.92, 0.38, h - 1.12]] as const) {
      k.box(x * long, y, s * 0.062, a * long, b, 0.03, { col: worn('#a56a44', 0.2), r: 0.012 });
      k.box(x * long, y + 0.07, s * 0.078, a * long - 0.14, b - 0.14, 0.02, { col: worn('#7a4a30', 0.1), r: 0.01 });
    }
    for (const s of [-1, 1]) k.turned(long / 2 - 0.16, 0.94, s * 0.11, [[0, 0], [0.045, 0.02], [0.05, 0.06], [0, 0.1]], { col: '#ffcf4a', seg: 10, surf: GOLD });
    k.box(0, h - 0.03, 0, long, 0.03, 0.16, { col: '#c79a5e', r: 0.01 });
  }, { ry: wide ? 0 : PI / 2 });
};
/** It sounds different from the rest of the wall. Somebody has tried to tell you. */
LOOKS.crack = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#8a7a8a';
  k.box(0, 0, 0, w - 0.03, h - 0.03, d - 0.04, { col: mottle(col, 0.45), r: 0.03, div: 0.35 });
  const wide = w > d;
  const long = wide ? w : d;
  const thick = wide ? d : w;
  k.at([0, 0, 0], () => {
    const z = thick / 2;
    // Bricks where the plaster has come off, and a line of light where it should not be.
    for (let i = 0; i < 16; i++) k.box((rnd() - 0.5) * (long - 0.3), 0.2 + rnd() * (h - 0.5), z, 0.24, 0.1, 0.03, { col: tint('#b06a54', '#7a4a4a', rnd()), r: 0.012 });
    let [x, y] = [-0.1, h - 0.1];
    for (let i = 0; i < 9; i++) {
      const [a, b] = [x + (i % 2 ? 0.2 : -0.16), y - (h - 0.2) / 9];
      k.tube([[x, y, z + 0.025], [a, b, z + 0.025]], 0.022, { col: '#ffd98a', seg: 4, surf: lit(0.75) });
      [x, y] = [a, b];
    }
    for (const r of [0.5, -0.42]) k.at([0, h * 0.5, z + 0.05], () => k.box(0, -0.08, 0, long * 0.96, 0.17, 0.05, { col: worn('#a8764a', 0), r: 0.012, div: 0.5 }), { rz: r });
  }, { ry: wide ? 0 : PI / 2 });
  lip(j, 0.05);
};
/** You can see daylight through some of them, and it is not day. */
LOOKS.rotten = (j: Job) => {
  const { k, w, d, h } = j;
  const n = max(2, Math.round(w / 0.3));
  k.box(0, -0.12, 0, w - 0.06, 0.1, 0.12, { col: '#4a3028', r: 0.01 });
  for (let i = 0; i < n; i++) {
    const cut = rnd() < 0.4 ? 0.12 + rnd() * 0.3 : 0;
    const len = d - 0.03 - cut;
    k.at([-w / 2 + ((i + 0.5) * w) / n, h - 0.07, (rnd() < 0.5 ? 1 : -1) * cut * 0.5], () => k.box(0, 0, 0, w / n - 0.035 - rnd() * 0.02, 0.06, len, { col: worn(tint(pick(['#7a5a40', '#8f6a48', '#6a4a3a']), '#5f7a58', rnd() * 0.3), 0), r: 0.01, div: 0.35 }), { ry: (rnd() - 0.5) * 0.05, rx: (rnd() - 0.5) * 0.03 });
  }
  // Somebody has chalked round it. Nobody has read it.
  for (const s of [-1, 1]) k.box(0, h - 0.002, s * (d / 2 - 0.05), w - 0.1, 0.008, 0.05, { col: '#ffb13b', r: 0 });
  for (const s of [-1, 1]) k.box(s * (w / 2 - 0.05), h - 0.002, 0, 0.05, 0.008, d - 0.1, { col: '#ffb13b', r: 0 });
};
LOOKS.plate = ({ k, w, d, h }: Job) => {
  k.box(0, 0, 0, w, h, d, { col: mottle('#a8b094', 0.4, '#4a5a4a'), r: 0.03, div: 0.25 });
  k.turned(0, h, 0, [[w * 0.36, 0], [w * 0.36, 0.008], [w * 0.3, 0.008], [w * 0.3, 0]], { col: '#5f6f58', seg: 22 });
  k.turned(0, h, 0, [[w * 0.13, 0], [w * 0.11, 0.02], [0, 0.024]], { col: '#6ff2cf', seg: 10, surf: lit(0.45) });
};
/** Panes, for as long as they last. You can see through it, which is all it was ever for. */
LOOKS.glass = (j: Job) => {
  const { k, w, d, h } = j;
  const wide = w > d;
  const long = wide ? w : d;
  k.at([0, 0, 0], () => {
    k.box(0, 0, 0, long, 0.3, 0.16, { col: worn('#e6efe8', 0.4), r: 0.02 });
    const n = max(2, Math.round(long / 0.62));
    for (let i = 0; i <= n; i++) k.box(-long / 2 + 0.03 + (i * (long - 0.06)) / n, 0.28, 0, 0.05, h - 0.32, 0.07, { col: '#dfeee6', r: 0.01 });
    for (const y of [0.92, h - 0.06]) k.box(0, y, 0, long, 0.055, 0.08, { col: '#f4fbf6', r: 0.012 });
    // Reflections, one a pane.
    for (let i = 0; i < n; i++) if (i % 2 === 0) k.at([-long / 2 + ((i + 0.5) * long) / n, 0.62, 0.02], () => k.box(0, -0.2, 0, 0.035, 0.42, 0.004, { col: '#d8f4ff', r: 0, surf: lit(0.3) }), { rz: -0.6 });
  }, { ry: wide ? 0 : PI / 2 });
};
/** Clipped weekly, by nobody. */
LOOKS.hedge = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#3f8a5a';
  const leaf: Col = (x, y, z) => tint(tint(tint(col, '#1f4a44', 0.55 * (1 - smooth(0, 0.9, y))), '#8fd06a', 0.5 * smooth(0.55, 0.8, speck(x, y, z, 9))), '#14303a', 0.4 * smooth(0.6, 0.85, speck(z, x, y, 7)));
  k.box(0, 0, 0, w, h, d, { col: leaf, r: min(0.13, d * 0.3, w * 0.3), div: 0.2, surf: [0.85, 0, 0, 0] });
  for (let i = 0; i < w * d * 3; i++) k.turned((rnd() - 0.5) * (w - 0.2), h - 0.03, (rnd() - 0.5) * (d - 0.2), [[0, 0], [0.09, 0.02], [0.06, 0.07], [0, 0.09]], { col: tint(col, '#a8e07a', rnd() * 0.5), seg: 6 });
  sides(j, 0.8, (u) => {
    if (rnd() < 0.5) k.turned(u + (rnd() - 0.5) * 0.4, 0.3 + rnd() * (h - 0.6), 0.02, [[0, 0], [0.06, 0.02], [0, 0.07]], { col: pick(['#ff9ec2', '#ffffff', '#ffd45c']), seg: 6, surf: [0.7, 0, 0.1, 0] });
  });
  lip(j, 0.045);
};
/** Running since Tuesday. */
LOOKS.bath = ({ k, p, w, d, h }: Job) => {
  lay(k, -w / 2, -d / 2, w, d, h, 0.42, 0.42, (i, n) => tint((i + n) % 2 ? '#d8ecf0' : '#9fc6d0', '#5f8f9f', rnd() * 0.25), { flat: true, gap: 0.014, sink: 0.004, surf: [0.2, 0, 0, 0] });
  if (w < 3) return;
  k.at([-w * 0.2, 0, -d * 0.18], () => {
    k.box(0, 0.08, 0, 1.9, 0.5, 0.95, { col: '#f6f2ee', r: 0.18, div: 0.3, surf: GLOSS });
    k.box(0, 0.5, 0, 2.02, 0.1, 1.06, { col: '#ffffff', r: 0.05, div: 0.3, surf: GLOSS });
    k.box(0, 0.585, 0, 1.7, 0.03, 0.74, { col: '#8fdcf2', r: 0.01, div: 0.3, surf: [0.08, 0.1, 0.1, 0] });
    for (const x of [-0.8, 0.8]) for (const z of [-0.36, 0.36]) k.turned(x, 0, z, [[0.07, 0], [0.09, 0.05], [0.05, 0.12]], { col: '#d8a63f', seg: 8, surf: GOLD });
    for (const z of [-0.12, 0.12]) k.tube([[-0.98, 0.55, z], [-0.98, 0.86, z], [-0.78, 0.86, z]], 0.03, { col: '#d8a63f', seg: 7, surf: GOLD });
    for (let i = 0; i < 14; i++) k.turned(0.3 * sin(i * 2.4) * Math.sqrt(i), 0.6, 0.12 * Math.cos(i * 2.4) * Math.sqrt(i), [[0, 0], [0.08, 0.04], [0, 0.11]], { col: '#ffffff', seg: 7, surf: [0.4, 0, 0.12, 0] });
    k.turned(0.55, 0.62, 0.1, [[0, 0], [0.09, 0.03], [0.08, 0.09], [0.04, 0.12], [0.05, 0.19], [0, 0.22]], { col: '#ffd23f', seg: 9, surf: GLOSS });
  });
  void p;
};
/** Cupboards with a hot top. Something is always on. */
LOOKS.stove = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#c7cff2';
  k.box(0, 0, 0, w - 0.05, h - 0.06, d - 0.05, { col: tint(col, '#2a2440', 0.35), r: 0.01, div: 0.8 });
  sides(j, 0.75, (u, len, i) => {
    k.box(u, 0.1, 0.01, len - 0.05, h - 0.26, 0.05, { col: worn(i % 3 === 1 ? tint(col, '#3a3f5c', 0.55) : col, 0.3), r: 0.02, surf: GLOSS });
    k.tube([[u - len * 0.24, h - 0.26, 0.09], [u + len * 0.24, h - 0.26, 0.09]], 0.018, { col: '#e8ecff', seg: 5, surf: METAL });
    if (i % 3 === 1) k.box(u, 0.24, 0.045, len - 0.26, 0.3, 0.02, { col: '#ff9a3c', r: 0.01, surf: lit(0.7) });
  });
  k.box(0, h - 0.07, 0, w, 0.065, d, { col: '#e8dfe6', r: 0.015, div: 0.8, surf: GLOSS });
  const n = floor(w / 0.8);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    if (i % 2) k.turned(x, h, 0, [[0.2, 0], [0.2, 0.012], [0.14, 0.014], [0.14, 0.002], [0.08, 0.002], [0.08, 0.016], [0, 0.016]], { col: i % 4 === 1 ? '#ff5a3c' : '#2a2440', seg: 16, ...(i % 4 === 1 ? { surf: lit(0.6) } : {}) });
    else if (i % 4 === 0) {
      // Soup. It has been soup for a long time.
      k.turned(x, h, 0, [[0.18, 0], [0.2, 0.02], [0.2, 0.26], [0.22, 0.27], [0.18, 0.28], [0.18, 0.22], [0, 0.22]], { col: (_x, y) => (y > h + 0.215 && y < h + 0.225 ? '#8fe05a' : '#aab4d8'), seg: 16, surf: METAL });
      for (const s of [-1, 1]) k.box(x + s * 0.24, h + 0.2, 0, 0.08, 0.03, 0.09, { col: '#3a3f5c', r: 0.01 });
    }
  }
  lip(j, 0.05);
};
void abs;
