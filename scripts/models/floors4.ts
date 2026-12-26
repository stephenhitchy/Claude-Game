import { LOOKS, type Job, lay, lip, mottle, worn } from './floors.ts';
import { pick, rnd } from './city.ts';
import { GLOSS, type Kit, lit, METAL } from './kit.ts';
import { abs, floor, max, min, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/** What the scrapyard is made of. */
const CARS = ['#c9566b', '#4a8ad0', '#ffb13b', '#3f9f8c', '#8a7ac8', '#e8e0d0', '#d8705a', '#5a8f5a', '#6f9fc8', '#c98a4a'];
const RUST = ['#8a4f3a', '#a8603a', '#6a3f38'];

/** One car, after something fell on it. Along x, its middle here, and flat on top so that the next one fits. */
export function pancake(k: Kit, y: number, long: number, wide: number, h: number, col: string): void {
  const shell = worn(tint(col, pick(RUST), 0.1 + 0.16 * rnd()), 0.35);
  const [low, sill] = [h * 0.5, h * 0.74];
  k.box(0, y + 0.03, 0, long - 0.06, low, wide - 0.04, { col: shell, r: 0.05, div: 0.85, surf: GLOSS });
  // Where there were windows. There are bits of window.
  k.box(0.06, y + low, 0, long * 0.74, sill - low + 0.02, wide - 0.2, { col: (x, _y, z) => tint('#1c1a30', '#7fc4e8', speck(x, 0, z, 7) > 0.72 ? 0.55 : 0.08), r: 0, div: 0.6, surf: [0.2, 0.1, 0, 0] });
  for (const u of [-0.36, -0.02, 0.34]) for (const s of [-1, 1]) k.at([u * long, y + (low + sill) / 2, s * (wide / 2 - 0.07)], () => k.box(0, -(sill - low) / 2 - 0.02, 0, 0.09, sill - low + 0.05, 0.05, { col: shell, r: 0 }), { rz: (rnd() - 0.5) * 0.7 });
  // The bonnet and the boot, folded over the edge.
  for (const s of [-1, 1]) k.box(s * long * 0.43, y + low - 0.02, 0, long * 0.13, 0.12, wide - 0.1, { col: shell, r: 0, surf: GLOSS });
  k.box(0, y + sill, 0, long - 0.1 - rnd() * 0.06, h - sill, wide - 0.06, { col: worn(tint(col, pick(RUST), 0.14 + 0.2 * rnd()), 0.35), r: 0.03, div: 0.8, surf: GLOSS });
  for (const s of [-1, 1]) {
    k.box(s * (long / 2 - 0.03), y + 0.1, 0, 0.09, 0.1, wide - 0.1, { col: '#c7cff2', r: 0, surf: METAL });
    for (const z of [-1, 1]) if (rnd() < 0.75) k.box(s * (long / 2 - 0.01), y + 0.25, z * (wide / 2 - 0.2), 0.05, 0.11, 0.2, { col: s > 0 ? '#ffe9ae' : '#e8485e', r: 0, surf: lit(rnd() < 0.2 ? 0.7 : 0.04) });
    // Arches, and nothing in them.
    for (const x of [-0.29, 0.29]) k.box(x * long, y + 0.02, s * (wide / 2 - 0.02), 0.44, 0.24, 0.05, { col: '#17152a', r: 0 });
  }
}
LOOKS.scrap = (j: Job) => {
  const { k, p, w, d, h } = j;
  const n = max(1, Math.round(h / 0.95));
  const [long, wide] = w > d ? [w, d] : [d, w];
  k.at([0, 0, 0], () => {
    for (let i = 0; i < n; i++) k.at([(i ? rnd() - 0.5 : 0) * 0.04, 0, 0], () => pancake(k, (i * h) / n, long - (i === n - 1 ? 0 : 0.05), wide, h / n, i === n - 1 ? p.paint ?? CARS[0]! : pick(CARS)), { ry: i % 2 ? PI : 0 });
  }, { ry: w > d ? 0 : PI / 2 });
  lip(j, 0.05);
};
/** Several hundred of them. They remember everything, and send it back. */
LOOKS.tires = (j: Job) => {
  const { k, w, h } = j;
  const R = w / 2;
  const r = 0.36;
  const tire = (x: number, y: number, z: number, tilt: number, turn: number) => k.at([x, y, z], () => {
    k.turned(0, -0.11, 0, [[r * 0.5, 0.02], [r * 0.86, 0], [r, 0.05], [r, 0.17], [r * 0.86, 0.22], [r * 0.5, 0.2], [r * 0.46, 0.11]], { col: (px, py, pz) => (abs(py) < 0.06 && floor(Math.atan2(px, pz) * 6) & 1 ? '#17152a' : tint('#34344a', '#4c4c66', 0.5 * speck(px, py, pz, 6))), seg: 11, surf: [0.92, 0, 0, 0] });
  }, { rz: tilt, ry: turn });
  const rows = max(1, Math.round(h / 0.24));
  for (let q = 0; q < rows; q++) {
    const n = Math.round((2 * PI * (R - r * 0.8)) / (r * 1.75));
    for (let i = 0; i < n; i++) {
      const a = ((i + (q % 2) * 0.5) / n) * 2 * PI;
      tire(sin(a) * (R - r * 0.85), 0.12 + (q * (h - 0.24)) / max(1, rows - 1), Math.cos(a) * (R - r * 0.85), (rnd() - 0.5) * 0.24, a);
    }
  }
  // Conveyor rubber, laced over the top of them. Somebody has been here before you, and enjoyed it.
  k.turned(0, h - 0.07, 0, [[R * 0.9, 0], [R * 0.9, 0.05], [R * 0.86, 0.07], [0, 0.07]], { col: (x, _y, z) => { const v = Math.hypot(x, z) / R; return abs(v - 0.62) < 0.05 ? '#ffcb45' : v < 0.22 ? '#e8485e' : tint('#3c3c54', '#54546e', 0.6 * speck(x, 0, z, 4)); }, seg: 30, surf: [0.7, 0, 0, 0] });
  for (let i = 0; i < 12; i++) k.turned(sin((i / 12) * 2 * PI) * R * 0.8, h - 0.01, Math.cos((i / 12) * 2 * PI) * R * 0.8, [[0.05, 0], [0.04, 0.025], [0, 0.03]], { col: '#c7cff2', seg: 6, surf: METAL });
};
/** Its floor, its sides or its seats, depending on how big a piece it is. */
LOOKS.bus = (j: Job) => {
  const { k, p, w, d, h } = j;
  if (h < 0.3) {
    k.box(0, 0, 0, w, h - 0.04, d, { col: worn('#c98a2c', 0.3), r: 0.02, div: 0.6 });
    lay(k, -w / 2, -d / 2, w, d, h, 0.42, d, (i) => mottle(tint(i % 2 ? '#5f6484' : '#6d7294', '#3a3d5c', 0.2 * rnd()), 0.3), { gap: 0.012, sink: 0.004, div: 0.6 });
    // The aisle, down the middle, worn by eleven thousand mornings.
    k.box(0, h - 0.004, 0, w - 0.3, 0.012, 0.7, { col: (x, _y, z) => tint('#8f94b8', '#b8bcd8', 0.6 * speck(x, 0, z, 2)), r: 0, div: 0.4 });
    lip(j, 0.05);
    return;
  }
  if (p.paint === '#3f8f7a') {
    k.box(0.02, 0, 0, w - 0.06, h * 0.55, d - 0.04, { col: worn('#3f8f7a', 0.25), r: 0.05, div: 0.3 });
    k.box(-w / 2 + 0.1, h * 0.3, 0, 0.18, h * 0.7, d - 0.04, { col: worn('#4aa88f', 0.25), r: 0.06, div: 0.3 });
    k.box(0.06, h * 0.5, 0, w - 0.16, h * 0.5 - 0.004, d - 0.08, { col: worn('#4aa88f', 0.3), r: 0.05, div: 0.25 });
    // Somebody was here. He says so.
    if (rnd() < 0.7) k.box(-w / 2 + 0.005, h * 0.6, (rnd() - 0.5) * 0.4, 0.01, 0.08, 0.26, { col: '#1c2142', r: 0 });
    return;
  }
  const along = w > d;
  const long = along ? w : d;
  k.at([0, 0, 0], () => {
    const t = min(w, d);
    k.box(0, 0, 0, long, h - 0.07, t, { col: worn('#ffc23b', 0.22), r: 0.03, div: 0.5, surf: GLOSS });
    k.box(0, h - 0.09, 0, long, 0.09, t + 0.05, { col: '#fff1c9', r: 0.03, div: 0.6, surf: GLOSS });
    for (const y of [0.16, 0.3]) if (h > y + 0.2) for (const s of [-1, 1]) k.box(0, y, s * (t / 2), long, 0.05, 0.02, { col: '#1c1a30', r: 0, div: 0.8 });
  }, { ry: along ? 0 : PI / 2 });
  void smooth;
};
LOOKS.kennel = (j: Job) => {
  const { k, w, d, h } = j;
  const n = Math.round(w / 0.27);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.box(-w / 2 + ((i + 0.5) * w) / n, 0, s * (d / 2 - 0.05), w / n - 0.02, h - 0.12 - 0.02 * rnd(), 0.08, { col: worn(tint('#d8705a', '#a84a3a', rnd() * 0.5), 0.25), r: 0.01, div: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.box(s * (w / 2 - 0.05), 0, -d / 2 + ((i + 0.5) * d) / n, 0.08, h - 0.12, d / n - 0.02, { col: worn(tint('#d8705a', '#a84a3a', rnd() * 0.5), 0.25), r: 0.01, div: 0.5 });
  // The way in, and whose it is.
  k.at([0, 0.02, d / 2 - 0.02], () => {
    k.poly(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [Math.cos(a) * 0.36, 0.4 + sin(a) * 0.36, 0.022] as V3; }).concat([[-0.36, 0, 0.022], [0.36, 0, 0.022]]), [0, 0, 1], { col: '#1a1226' });
    k.box(0, 0.84, 0.02, 1.16, 0.2, 0.04, { col: '#fff1c9', r: 0.015 });
    k.neon('BISCUIT', -k.width('BISCUIT', 0.13) / 2, 0.88, 0.05, 0.13, '#5a2a2a', 0.012, 0);
  });
  for (let i = 0; i < 5; i++) k.box(0, h - 0.12, -d / 2 - 0.08 + ((i + 0.5) * (d + 0.16)) / 5, w + 0.2, 0.12, (d + 0.16) / 5 - 0.012, { col: worn(tint('#6a7096', '#4a4f74', rnd()), 0.3), r: 0.015, div: 0.5 });
  lip(j, 0.05);
};
/** Red leather, stripes, and a label that somebody has picked off. */
LOOKS.ejector = (j: Job) => {
  const { k, w, d, h } = j;
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box(-w / 2 + ((i + 0.5) * w) / 6, 0, s * (d / 2 - 0.03), w / 6 + 0.002, h, 0.07, { col: i % 2 ? '#ffcb45' : '#1c1a30', r: 0 });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box(s * (w / 2 - 0.03), 0, -d / 2 + ((i + 0.5) * d) / 6, 0.07, h, d / 6 + 0.002, { col: i % 2 ? '#ffcb45' : '#1c1a30', r: 0 });
  k.box(0, 0.02, 0, w - 0.13, h - 0.02, d - 0.13, { col: (x, _y, z) => tint('#d8344a', '#8a1a30', max(smooth(0.04, 0.01, abs(((x + 9) % 0.22) - 0.11)), smooth(0.04, 0.01, abs(((z + 9) % 0.22) - 0.11)))), r: 0.05, div: 0.05, surf: GLOSS });
};
/** Room for two, or for one with somewhere to put the prize. It hangs from an arm, on the side away from you. */
LOOKS.gondola = (j: Job) => {
  const { k, p, w, d, h } = j;
  const col = p.paint ?? '#ffcb45';
  k.box(0, 0.02, 0, w - 0.06, h - 0.07, d - 0.06, { col: worn(col, 0.2), r: 0.04, div: 0.5, surf: GLOSS });
  lay(k, -w / 2 + 0.05, -d / 2 + 0.05, w - 0.1, d - 0.1, h, 0.26, d, (i) => mottle(tint(i % 2 ? '#fff1c9' : '#f0d8a0', '#a8784a', 0.14 * rnd()), 0.2), { gap: 0.01, sink: 0.004, div: 0.6 });
  // A lip to hold on to, on the two sides nobody gets off by.
  k.box(-w / 2 + 0.04, h, 0, 0.09, 0.42, d - 0.04, { col: worn(col, 0.2), r: 0.03, div: 0.4, surf: GLOSS });
  k.box(-w / 2 + 0.04, h + 0.4, 0, 0.12, 0.07, d, { col: '#fff1c9', r: 0.03, surf: GLOSS });
  k.tube([[-w / 2 + 0.02, h, 0], [-w / 2 + 0.02, h + 1.3, 0], [-w / 2 + 0.16, h + 1.7, 0], [0, h + 1.85, 0]], 0.045, { col: '#eef2ff', seg: 7, surf: METAL });
  k.turned(0, h + 1.79, 0, [[0, 0], [0.09, 0.03], [0.09, 0.1], [0, 0.13]], { col: '#ffcb45', seg: 10, surf: METAL });
  for (let i = 0; i < 5; i++) k.turned(-w / 2 + 0.04, h + 0.5, -d / 2 + 0.16 + (i * (d - 0.32)) / 4, [[0, 0], [0.045, 0.02], [0, 0.08]], { col: ['#ffd58a', '#ff9ec2', '#7ff0ff'][i % 3]!, seg: 7, surf: lit(1) });
  lip(j, 0.05);
};
