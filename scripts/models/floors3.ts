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
  if (h < 0.3) {
    // To stand on. There is a great deal of nothing under it, and you can see all of it.
    k.box(0, h - 0.05, 0, w - 0.06, 0.045, d - 0.06, { col: (x, _y, z) => tint('#8fd0ee', '#e8fbff', smooth(0.35, 0.7, 0.5 + 0.5 * sin((x + z) * 4))), r: 0, div: 0.16, surf: [0.05, 0.2, 0.14, 0] });
    for (const s of [-1, 1]) {
      k.box(0, 0, s * (d / 2 - 0.05), w, h, 0.09, { col: '#eef2ff', r: 0.012, surf: METAL });
      k.box(s * (w / 2 - 0.04), 0, 0, 0.07, h, d, { col: '#c7cff2', r: 0.012, surf: METAL });
      for (const x of [-1, 1]) k.turned(x * (w / 2 - 0.12), h, s * (d / 2 - 0.12), [[0.05, 0], [0.04, 0.03], [0, 0.035]], { col: '#ffcf4a', seg: 8, surf: GOLD });
    }
    return;
  }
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
/** Corrugated, and patched with whatever was on the last one. */
LOOKS.tin = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.06, h - 0.07, d - 0.06, { col: worn('#5a4030', 0), r: 0.01, div: 1.4 });
  const n = Math.round(w / 0.24);
  for (let i = 0; i < n; i++) k.box(-w / 2 + ((i + 0.5) * w) / n, h - 0.075, 0, w / n - 0.01, 0.07 - (i % 2) * 0.022, d - 0.02, { col: mottle(i % 9 === 4 ? '#b06a4a' : '#8e98b8', 0.5, '#5a6080'), r: 0.012, div: 0.6, surf: [0.5, 0.4, 0, 0] });
  sides(j, 1.2, (u, len) => k.box(u, 0.01, 0, len - 0.02, h - 0.09, 0.05, { col: worn('#8a5a38', 0), r: 0.01 }));
  lip(j, 0.06);
};
/** Bars, and something warm a long way under them. */
LOOKS.grate = ({ k, w, d, h }: Job) => {
  k.box(0, 0, 0, w, h - 0.012, d, { col: '#0a0c22', r: 0 });
  k.box(0, h - 0.02, 0, w - 0.3, 0.012, d - 0.3, { col: (x, _y, z) => tint('#ff9a3c', '#3a1a2c', smooth(0, w * 0.5, Math.hypot(x, z))), r: 0, div: 0.2, surf: lit(0.55) });
  for (const s of [-1, 1]) {
    k.box(0, 0, s * (d / 2 - 0.07), w, h + 0.03, 0.14, { col: worn('#7a84b0', 0), r: 0.015, surf: METAL });
    k.box(s * (w / 2 - 0.07), 0, 0, 0.14, h + 0.03, d, { col: worn('#7a84b0', 0), r: 0.015, surf: METAL });
    k.box(0, h + 0.022, s * (d / 2 - 0.02), w, 0.014, 0.05, { col: '#ffcb45', r: 0 });
    k.box(s * (w / 2 - 0.02), h + 0.022, 0, 0.05, 0.014, d, { col: '#ffcb45', r: 0 });
  }
  const n = Math.round((w - 0.3) / 0.2);
  for (let i = 0; i <= n; i++) k.box(-w / 2 + 0.16 + (i * (w - 0.32)) / n, h - 0.02, 0, 0.055, 0.045, d - 0.2, { col: '#8f97c8', r: 0, surf: METAL });
};
const mossy = (c: string, k = 0.75): Col => (x, y, z) => tint(tint(c, '#1d2a2c', 0.3 * (1 - smooth(0, 0.8, y))), '#5f8f4a', k * smooth(0.58, 0.78, speck(x, y, z, 1.7)));
/** Laid by people who had never seen a spirit level, and thought about it a great deal. */
LOOKS.flags = (j: Job) => {
  const { k, w, d, h } = j;
  if (h > 0.1) {
    k.box(0, 0, 0, w - 0.05, h - 0.06, d - 0.05, { col: mossy('#6a7a66'), r: 0.02, div: 1 });
    sides(j, 1.1, (u, len) => k.box(u, 0.01, 0, len - 0.04, h - 0.07, 0.07, { col: mossy(pick(['#8f9f86', '#7f8f7a', '#a0ac94'])), r: 0.02, div: 0.6 }));
  }
  lay(k, -w / 2, -d / 2, w, d, h, 0.95, 0.95, () => mossy(pick(['#94a38c', '#8a9a84', '#a4b09a', '#7f9080']), 0.6), { bond: true, r: h > 0.1 ? 0.02 : 0.012, gap: 0.03, thick: Math.min(0.06, h + 0.02), div: 0.5, sink: 0.01, surf: [0.85, 0, 0, 0] });
  if (h > 0.1) lip(j, 0.07);
};
/** It has had a cold for eleven hundred years. */
LOOKS.totem = (j: Job) => {
  const { k, w, d, h } = j;
  const c = mossy('#8f9f86', 0.6);
  k.box(0, 0, 0, w, 0.4, d, { col: c, r: 0.06, div: 0.4 });
  k.box(0, 0.38, 0, w - 0.14, h - 0.62, d - 0.14, { col: c, r: 0.1, div: 0.35 });
  k.box(0, h - 0.32, 0, w + 0.02, 0.32, d + 0.02, { col: c, r: 0.07, div: 0.4 });
  // A face on the front, and the same face on the side, in case.
  for (const ry of [0, PI / 2]) k.at([0, 0, 0], () => {
    const z = (ry ? w : d) / 2 - 0.06;
    for (const s of [-1, 1]) {
      k.box(s * 0.26, h * 0.62, z, 0.3, 0.17, 0.08, { col: '#1d2a2c', r: 0.03 });
      k.box(s * 0.26, h * 0.65, z + 0.03, 0.13, 0.09, 0.05, { col: '#6ff2cf', r: 0.02, surf: lit(0.8) });
      k.at([s * 0.27, h * 0.77, z + 0.05], () => k.box(0, 0, 0, 0.4, 0.11, 0.12, { col: c, r: 0.03 }), { rz: s * 0.22 });
    }
    k.box(0, h * 0.42, z + 0.06, 0.26, 0.42, 0.22, { col: c, r: 0.07 });
    k.box(0, h * 0.2, z + 0.02, 0.62, 0.36, 0.1, { col: '#14201f', r: 0.1 });
    for (let i = 0; i < 4; i++) k.box(-0.2 + i * 0.133, h * 0.2 + 0.26, z + 0.05, 0.1, 0.1, 0.07, { col: '#cfd8c4', r: 0.02 });
  }, { ry });
  lip(j, 0.06);
};
/** Small, gold, and looking at you as if you were late. */
LOOKS.idol = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w, h * 0.3, d, { col: mossy('#7f8f7a'), r: 0.04, div: 0.4 });
  k.box(0, h * 0.28, 0, w - 0.2, h * 0.5, d - 0.2, { col: mossy('#94a38c'), r: 0.04, div: 0.4 });
  k.box(0, h * 0.76, 0, w, h * 0.24 - 0.02, d, { col: mossy('#a4b09a', 0.4), r: 0.04, div: 0.4 });
  for (const ry of [0, PI / 2]) k.at([0, 0, 0], () => {
    for (let i = 0; i < 3; i++) k.box(-0.28 + i * 0.28, h * 0.36, (ry ? w : d) / 2 - 0.09, 0.16, h * 0.3, 0.03, { col: '#ffcf4a', r: 0.02, surf: GOLD });
  }, { ry });
  lip(j, 0.06);
};
/** Whatever this tree is holding on to, it is not going to let go of it. */
LOOKS.root = (j: Job) => {
  const { k, p, w, d, h } = j;
  const c: Col = (x, y, z) => tint(tint(p.paint ?? '#6f5a44', '#3a2e30', 0.5 * abs(sin(x * 7 + z * 3))), '#5f8f4a', 0.7 * smooth(0.6, 0.8, speck(x, y, z, 1.4)));
  k.box(0, 0, 0, w - 0.1, h - 0.03, d - 0.1, { col: c, r: 0.16, div: 0.3 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI + 0.3;
    const [x, z] = [sin(a) * w * 0.42, Math.cos(a) * d * 0.44];
    k.tube([[x * 0.6, h - 0.06, z * 0.6], [x, h * 0.6, z], [x * 1.12, 0.1, z * 1.1], [x * 1.3, -0.05, z * 1.24]], 0.11, { col: c, seg: 7 });
  }
  lip(j, 0.05);
};
/** Warm, wet, and regular. */
LOOKS.blowhole = ({ k, w, h }: Job) => {
  const r = w / 2;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 2 * PI;
    k.turned(sin(a) * r * 0.82, -0.02, Math.cos(a) * r * 0.82, [[0.26, 0], [0.27, 0.1], [0.16, 0.2], [0, 0.22]], { col: mossy(pick(['#7f8f7a', '#94a38c', '#6a7a66'])), seg: 7 });
  }
  k.turned(0, 0, 0, [[r * 0.74, h], [r * 0.4, h - 0.02], [0, h - 0.03]], { col: (x, _y, z) => tint('#0c1c1e', '#4fb09a', smooth(r * 0.3, r * 0.75, Math.hypot(x, z))), seg: 20, surf: [0.2, 0, 0.12, 0] });
};
/** Somebody has polished it, or left the door open. */
LOOKS.ice = ({ k, w, d, h }: Job) => {
  k.box(0, -0.06, 0, w, h + 0.06, d, { col: (x, _y, z) => tint(tint('#cfeefa', '#ffffff', smooth(0.45, 0.75, speck(x, 0, z, 1.6))), '#7fc4e2', 0.5 * smooth(0.7, 0.85, speck(x, 5, z, 3.4))), r: 0, div: 0.22, surf: [0.05, 0.1, 0.05, 0] });
  for (let i = 0; i < w * d * 0.7; i++) {
    const [x, z, a] = [(rnd() - 0.5) * (w - 0.6), (rnd() - 0.5) * (d - 0.6), rnd() * 6];
    k.at([x, h + 0.003, z], () => k.box(0, 0, 0, 0.3 + rnd() * 0.5, 0.004, 0.018, { col: '#ffffff', r: 0 }), { ry: a });
  }
};
/** Oak, iron, and a hundred and forty years of people leaning on it. */
LOOKS.lock = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w, h - 0.06, d - 0.16, { col: (x, y, z) => tint(tint('#6a4a40', '#3a2a30', speck(x * 0.4, y * 3, z, 4)), '#2f5a4a', 0.6 * smooth(0.8, 0.5, y)), r: 0, div: 0.4 });
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) k.at([u * w * 0.24, h * 0.5, s * (d / 2 - 0.06)], () => k.box(0, -0.06, 0, w * 0.44, 0.13, 0.06, { col: worn('#8a5a44', 0.2), r: 0.01 }), { rz: u * 0.32 });
    for (let i = 0; i <= 4; i++) k.box(-w / 2 + 0.1 + (i * (w - 0.2)) / 4, 0, s * (d / 2 - 0.05), 0.14, h - 0.06, 0.08, { col: worn('#7a5040', 0.3), r: 0.01 });
  }
  k.box(0, h - 0.1, 0, w + 0.1, 0.1, d, { col: worn('#a5714c', 0.1), r: 0.02, div: 0.6 });
  for (const s of [-1, 1]) k.box(s * 0.1, h - 0.11, 0, 0.12, 0.125, d + 0.02, { col: '#e8e2f0', r: 0.01 });
  lip(j, 0.06);
};
/** In a box, so that you know where it is meant to be. */
LOOKS.sand = ({ k, w, d, h }: Job) => {
  k.box(0, -0.03, 0, w, h + 0.03, d, { col: (x, _y, z) => tint('#f0d79a', '#c9a060', 0.7 * speck(x, 0, z, 4)), r: 0, div: 0.24, surf: [0.98, 0, 0, 0] });
  for (const s of [-1, 1]) {
    k.box(0, 0, s * (d / 2), w + 0.2, 0.13, 0.14, { col: worn('#c98a55', 0.2), r: 0.02 });
    k.box(s * (w / 2), 0, 0, 0.14, 0.13, d, { col: worn('#b87a48', 0.2), r: 0.02 });
  }
  for (const [x, z] of [[-0.8, -0.6], [-0.45, -0.72], [0.7, 0.5]] as const) k.turned(x, h, z, [[0.17, 0], [0.13, 0.2], [0.15, 0.22], [0, 0.2]], { col: '#e0c080', seg: 9, surf: [0.98, 0, 0, 0] });
  k.turned(0.1, h, -0.3, [[0.1, 0], [0.13, 0.16], [0.11, 0.16], [0, 0.05]], { col: '#e8453c', seg: 10, surf: GLOSS });
};
/** Hired. There is a deposit. */
LOOKS.castle = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#ff7fb4';
  k.box(0, 0, 0, w, h, d, { col: (x, y) => (floor((x + 9) / 0.44) & 1 ? tint('#ffd45c', '#a8506a', 0.25 * (1 - y)) : tint(col, '#7a2a5a', 0.3 * (1 - y))), r: 0.16, div: 0.22, surf: GLOSS });
  const tower = (x: number, z: number, tall: number) => {
    k.turned(x, 0, z, [[0.34, 0], [0.38, 0.2], [0.34, 0.5], [0.38, 0.8], [0.34, 1.1], [0.38, tall - 0.2], [0.34, tall], [0, tall]], { col: (_x, y) => (floor(y / 0.42) & 1 ? '#8fe0ff' : '#5fb8ff'), seg: 14, surf: GLOSS });
    k.turned(x, tall - 0.04, z, [[0.44, 0], [0.4, 0.08], [0, 0.72]], { col: '#ffd45c', seg: 14, surf: GLOSS });
  };
  tower(-w / 2 + 0.3, -d / 2 + 0.3, 2);
  tower(w / 2 - 0.3, -d / 2 + 0.3, 1.7);
  tower(-w / 2 + 0.3, d / 2 - 0.3, 1.7);
  k.box(0, h - 0.1, -d / 2 + 0.24, w - 1.1, 1, 0.36, { col, r: 0.15, div: 0.24, surf: GLOSS });
  k.box(-w / 2 + 0.24, h - 0.1, 0, 0.36, 1, d - 1.1, { col: '#b06bff', r: 0.15, div: 0.24, surf: GLOSS });
  lip(j, 0.06);
};
/** Boards, a ring, and nobody saying anything about it. */
LOOKS.trapdoor = (j: Job) => {
  const { k, w, d, h } = j;
  for (let i = 0; i < 5; i++) k.box(-w / 2 + ((i + 0.5) * w) / 5, h - 0.05, 0, w / 5 - 0.02, 0.05, d - 0.06, { col: worn(tint('#8a5638', '#5a3828', rnd() * 0.6), 0), r: 0.01, div: 0.6 });
  for (const z of [-0.3, 0.3]) k.box(0, h - 0.01, z * d, w - 0.1, 0.02, 0.12, { col: '#4a4a5a', r: 0.005, surf: METAL });
  k.tube(Array.from({ length: 13 }, (_, i) => [0.13 * sin((i / 12) * 2 * PI), h + 0.02, 0.5 * d * 0.3 + 0.13 * Math.cos((i / 12) * 2 * PI)] as [number, number, number]), 0.022, { col: '#c7cff2', seg: 5, surf: METAL });
};
/** Slates, most of them where they were put. */
LOOKS.shingle ??= (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#5a5a7a';
  k.box(0, 0, 0, w - 0.06, h - 0.05, d - 0.06, { col: worn(tint(col, '#1a1030', 0.4), 0.2), r: 0, div: 1 });
  lay(k, -w / 2, -d / 2, w, d, h, 0.44, 0.34, () => mottle(tint(col, pick(['#ffffff', '#1a1030', '#c98a8a']), rnd() * 0.25), 0.3), { flat: true, bond: true, gap: 0.02, sink: 0.012, div: 0.5 });
  lip(j, 0.07);
};
/** Plasterboard, taped, not yet painted, and never going to be. */
LOOKS.stud = (j: Job) => {
  const { k, w, d, h } = j;
  k.box(0, 0, 0, w - 0.05, h - 0.05, d - 0.05, { col: '#c9a878', r: 0, div: 1.4 });
  const papers = ['#efe6d8', '#e6dccb', '#f4eee2'];
  sides(j, 0.95, (u, len, i, face) => {
    if (len < 0.3) return void k.box(u, 0, -0.005, len, h - 0.05, 0.03, { col: '#d8b98a', r: 0, div: 1 });
    k.box(u, 0.03, 0, len - 0.012, h - 0.09, 0.05, { col: (x, y, z) => tint(papers[(i + face) % 3]!, '#a89a8a', 0.25 * speck(x, y, z, 3) + 0.2 * smooth(0.3, 0, y)), r: 0, div: 0.5, surf: [0.95, 0, 0, 0] });
    // Tape, filler, and a measurement somebody wrote down and did not use.
    if (i % 2 === 0) k.box(u + len / 2, 0.03, 0.026, 0.09, h - 0.1, 0.006, { col: '#ffffff', r: 0 });
    for (const y of [0.4, 1.0, 1.6]) if (y < h - 0.2) k.box(u, y, 0.028, 0.06, 0.05, 0.005, { col: '#ffffff', r: 0 });
    if (rnd() < 0.2) k.at([u, h * 0.62, 0.03], () => k.box(0, 0, 0, len * 0.5, 0.03, 0.005, { col: '#4f63b8', r: 0 }), { rz: (rnd() - 0.5) * 0.4 });
  });
  k.box(0, h - 0.07, 0, w, 0.06, d, { col: '#d8b98a', r: 0, div: 1.6 });
  lip(j, 0.05);
};
/** Concrete. Reinforced, in places. */
LOOKS.slab = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#a9a6b8';
  const rough: Col = (x, y, z) => tint(tint(col, '#5f5a78', 0.4 * speck(x, y, z, 2.6)), '#ffffff', 0.12 * smooth(0.6, 0.85, speck(z, y, x, 6)));
  k.box(0, 0, 0, w, h - 0.004, d, { col: rough, r: h < 0.5 ? 0.02 : 0.03, div: max(0.5, min(1.1, w / 6)), surf: [0.95, 0, 0, 0] });
  if (h < 0.5) {
    // Day joints, and the wire that was meant to be inside.
    for (let x = -w / 2 + 2.4; x < w / 2 - 0.4; x += 2.4) k.box(x, h - 0.012, 0, 0.03, 0.014, d - 0.1, { col: '#6a6580', r: 0 });
    for (let z = -d / 2 + 2.4; z < d / 2 - 0.4; z += 2.4) k.box(0, h - 0.012, z, w - 0.1, 0.014, 0.03, { col: '#6a6580', r: 0 });
    sides(j, 0.42, (u) => {
      if (rnd() < 0.55) k.at([u, h * 0.4, 0], () => k.tube([[0, 0, -0.05], [0, 0.01, 0.18 + rnd() * 0.16], [0.02, 0.1 * rnd() - 0.06, 0.34 + rnd() * 0.12]], 0.016, { col: '#a8603a', seg: 4, surf: METAL }));
    });
  }
  lip(j, 0.06);
};
/** It said half an hour on the bag. That was some time ago. */
LOOKS.cement = ({ k, p, w, d, h }: Job) => {
  k.box(0, -0.02, 0, w, h + 0.02, d, { col: '#7d798c', r: 0, div: 1.2 });
  const n = 40;
  for (let i = 0; i < n; i++) {
    // Boards round the edge, holding it in, mostly.
    const u = (i / n) * 2 * (w + d);
    const [x, z, a] = u < w ? [u - w / 2, -d / 2, 0] : u < w + d ? [w / 2, u - w - d / 2, 1] : u < 2 * w + d ? [w / 2 - (u - w - d), d / 2, 0] : [-w / 2, d / 2 - (u - 2 * w - d), 1];
    k.box(x, 0, z, a ? 0.08 : (2 * (w + d)) / n + 0.02, 0.34 + 0.03 * rnd(), a ? (2 * (w + d)) / n + 0.02 : 0.08, { col: worn(tint('#c98a50', '#8f5c3c', rnd()), 0.2), r: 0.01 });
  }
  void p;
};
/** On its end, going round, and full. */
LOOKS.mixer = (j: Job) => {
  const { k, p, w, h } = j;
  const r = w / 2;
  const col = p.paint ?? '#e8963a';
  k.turned(0, 0, 0, [[r * 0.8, 0], [r * 0.94, 0.12], [r, 0.4], [r, h - 0.06], [r - 0.05, h]], { col: (x, _y, z) => (Math.abs((((Math.atan2(z, x) / PI) * 3 + _y * 1.6) % 1) - 0.5) < 0.16 ? '#fff6ea' : col), seg: 40, surf: GLOSS });
  for (let q = 0; q < 3; q++) for (let i = 0; i < 24; i++) {
    const [a, b2] = [(i / 24) * 2 * PI, ((i + 1) / 24) * 2 * PI];
    const [r0, r1] = [(r * q) / 3, (r * (q + 1)) / 3];
    k.poly([[sin(a) * r1, h, Math.cos(a) * r1], [sin(b2) * r1, h, Math.cos(b2) * r1], [sin(b2) * r0, h, Math.cos(b2) * r0], [sin(a) * r0, h, Math.cos(a) * r0]], [0, 1, 0], { col: tint((i + q * 4) % 8 < 2 ? '#c9c4d4' : '#a29eb0', '#7d798c', 0.3 * rnd()), surf: [0.6, 0, 0, 0] });
  }
  for (let i = 0; i < 3; i++) k.at([0, h, 0], () => k.box(r * 0.5, 0, 0, r * 0.8, 0.05, 0.1, { col: '#8f8ca0', r: 0.02 }), { ry: (i / 3) * 2 * PI });
  for (let i = 0; i < 36; i++) {
    const [a, b2] = [(i / 36) * 2 * PI, ((i + 1) / 36) * 2 * PI];
    k.poly([[sin(a) * r, h + 0.01, Math.cos(a) * r], [sin(b2) * r, h + 0.01, Math.cos(b2) * r], [sin(b2) * (r - 0.12), h + 0.01, Math.cos(b2) * (r - 0.12)], [sin(a) * (r - 0.12), h + 0.01, Math.cos(a) * (r - 0.12)]], [0, 1, 0], { col: '#f4ead0', surf: [0.62, 0, 0.03, 0] });
  }
};
/** Painted orange, so that nobody can say they did not see it. */
LOOKS.girder = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#e8703c';
  const long = w > d;
  k.at([0, 0, 0], () => {
    const [l, b2] = long ? [w, d] : [d, w];
    k.box(0, h - 0.07, 0, l, 0.066, b2, { col: worn(col, 0), r: 0.01, div: 1.2, surf: METAL });
    k.box(0, 0, 0, l, 0.06, b2 * 0.9, { col: worn(tint(col, '#5a2a3a', 0.3), 0), r: 0.01, div: 1.2, surf: METAL });
    k.box(0, 0.04, 0, l, h - 0.08, 0.1, { col: tint(col, '#5a2a3a', 0.4), r: 0, div: 1.2, surf: METAL });
    for (let u = -l / 2 + 0.3; u < l / 2 - 0.2; u += 0.9) for (const z of [-0.16, 0.16]) k.turned(u, h - 0.004, z, [[0.035, 0], [0.03, 0.012], [0, 0.016]], { col: '#ffd0a8', seg: 6 });
  }, { ry: long ? 0 : PI / 2 });
  lip(j, 0.045);
};
/** Contents: this way up. */
LOOKS.crate = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#b98a5a';
  k.box(0, 0, 0, w - 0.08, h - 0.04, d - 0.08, { col: worn(tint(col, '#3a2a30', 0.35), 0.4), r: 0, div: 0.6 });
  sides(j, 0.28, (u, len, i) => k.box(u, 0.06, 0, len - 0.02, h - 0.12, 0.03, { col: worn(tint(col, i % 2 ? '#ffffff' : '#3a2a30', 0.12 * rnd()), 0.3), r: 0.006 }));
  sides(j, 9, (_u, _l, _i, _f, full) => {
    for (const y of [0.02, h - 0.15]) k.box(0, y, 0.02, full, 0.13, 0.05, { col: worn(tint(col, '#ffffff', 0.12), 0.2), r: 0.01, div: 0.6 });
    for (const s of [-1, 1]) k.box(s * (full / 2 - 0.07), 0.02, 0.02, 0.13, h - 0.04, 0.05, { col: worn(tint(col, '#ffffff', 0.12), 0.2), r: 0.01 });
  });
  lay(k, -w / 2, -d / 2, w, d, h, 0.3, d / 2, () => mottle(tint(col, '#ffffff', 0.12 + rnd() * 0.12), 0.3), { r: 0.012, gap: 0.014 });
  lip(j, 0.05);
};
/** Knee deep, if you are lucky, and if you have knees. */
LOOKS.mire = ({ k, w, d, h }: Job) => {
  k.box(0, -0.02, 0, w, h + 0.02, d, { col: (x, _y, z) => tint('#4a4a34', '#26342c', 0.8 * speck(x, 0, z, 2)), r: 0, div: 0.5 });
  for (let i = 0; i < 26; i++) {
    const [x, z] = [(rnd() - 0.5) * (w - 0.4), (rnd() - 0.5) * (d - 0.4)];
    const r = 0.16 + rnd() * 0.22;
    if (i % 3) {
      k.turned(x, h + 0.262, z, [[r, 0], [r * 0.96, 0.012], [0, 0.014]], { col: tint('#57b05f', '#2f7a50', rnd() * 0.6), seg: 11, surf: [0.5, 0, 0.02, 0] });
      if (i % 6 === 1) k.turned(x, h + 0.27, z, [[0, 0], [0.09, 0.03], [0.07, 0.1], [0, 0.07]], { col: pick(['#ff9ec2', '#ffe9ae', '#ffffff']), seg: 7, surf: [0.5, 0, 0.1, 0] });
    } else for (let q = 0; q < 4; q++) k.at([x + 0.07 * sin(q * 2), 0, z + 0.07 * Math.cos(q * 2)], () => {
      k.turned(0, 0, 0, [[0.018, 0], [0.012, 0.8 + rnd() * 0.4], [0, 1.1]], { col: '#7a9a4a', seg: 4 });
      if (q === 0) k.turned(0, 0.72, 0, [[0.03, 0], [0.045, 0.05], [0.045, 0.24], [0, 0.28]], { col: '#6a4630', seg: 6 });
    }, { rz: 0.12 * sin(q * 3), rx: 0.12 * Math.cos(q * 2) });
  }
  // Round the edge, so that it has one.
  for (let i = 0; i < 46; i++) {
    const u = (i / 46) * 2 * (w + d);
    const [x, z] = u < w ? [u - w / 2, -d / 2] : u < w + d ? [w / 2, u - w - d / 2] : u < 2 * w + d ? [w / 2 - (u - w - d), d / 2] : [-w / 2, d / 2 - (u - 2 * w - d)];
    k.turned(x + 0.1 * (rnd() - 0.5), -0.04, z + 0.1 * (rnd() - 0.5), [[0.2 + rnd() * 0.12, 0], [0.24, 0.14 + rnd() * 0.1], [0, 0.34]], { col: mossy(pick(['#7f8f7a', '#6a7a66', '#8a9a84'])), seg: 7 });
  }
};
/** It goes over, and it comes back. */
LOOKS.leaf = (j: Job) => {
  const { k, w, d, h } = j;
  // Squarer than a real one, so that where it looks as if you can stand, you can.
  const at = (a: number, r: number): [number, number, number] => {
    const q = (0.52 * r) / (sin(a) ** 4 + Math.cos(a) ** 4) ** 0.25;
    return [sin(a) * w * q, h - 0.04 + 0.1 * r ** 8, Math.cos(a) * d * q];
  };
  for (let i = 0; i < 28; i++) {
    const [a0, a1] = [0.2 + (i / 28) * (2 * PI - 0.4), 0.2 + ((i + 1) / 28) * (2 * PI - 0.4)];
    for (const [r0, r1] of [[0, 0.55], [0.55, 0.9], [0.9, 1]] as const) k.poly([at(a0, r0), at(a0, r1), at(a1, r1), at(a1, r0)], [0, 1, 0], { col: tint(i % 4 === 0 ? '#8fd06a' : '#57b05f', '#2f7a50', r1 > 0.95 ? 0.4 : i % 2 ? 0.12 : 0), surf: [0.4, 0, 0.02, 0] });
    k.poly([at(a0, 1), [at(a0, 1)[0] * 0.98, 0, at(a0, 1)[2] * 0.98], [at(a1, 1)[0] * 0.98, 0, at(a1, 1)[2] * 0.98], at(a1, 1)], [sin(a0), 0, Math.cos(a0)], { col: '#2f7a50' });
  }
  k.turned(w * 0.1, h, d * -0.22, [[0, 0], [0.2, 0.05], [0.16, 0.16], [0, 0.12]], { col: '#ff9ec2', seg: 9, surf: [0.5, 0, 0.1, 0] });
};
void abs;
