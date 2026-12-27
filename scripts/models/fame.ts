import { type Col, GLOSS, GOLD, type Kit, lit, METAL } from './kit.ts';
import { abs, atan2, ball, blend, cos, egg, floor, hypot, limb, PI, relief, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/**
 * The Hall of Fame (HALL_OF_FAME.md): fourteen things that feel like something famous, and look like something else. None of them is a copy
 * of anybody's model, or of anybody's anything. They came out of an office, a kitchen, a courtroom and a pub.
 *
 * Whatever is swung is held at the origin and points up, like the rest of the weapons. Whatever is aimed stands on its handle and points along +Z.
 */
const INK = '#1a1f3d';
const WOOD: Col = (x, y, z) => tint('#a8602e', '#6f3718', 0.7 * speck(x * 3, y * 0.6, z * 3, 5));
const BRASS = { col: '#ffc857', surf: GOLD } as const;
const STEEL = { col: '#c9d2f2', surf: METAL } as const;
/** Something round that lies along Z: a barrel, a bottle, a telescope. */
const along = (k: Kit, x: number, y: number, z: number, fn: () => void): void => void k.at([x, y, z], fn, { rx: PI / 2 });

export const FAME: Record<string, (k: Kit) => void> = {
  /** Borrowed from a courtroom, along with the courtroom's opinion of you. */
  gavel(k) {
    k.turned(0, -0.18, 0, [[0, 0], [0.045, 0], [0.05, 0.03], [0.032, 0.07], [0.034, 0.3], [0.046, 0.42], [0.034, 0.54], [0.04, 0.86]], { col: WOOD, surf: [0.3, 0.05, 0, 0], seg: 12 });
    k.turned(0, 0.2, 0, [[0.05, 0], [0.056, 0.02], [0.05, 0.045]], { ...BRASS, seg: 12 });
    // A little too much hammer.
    along(k, 0, 0.8, 0, () => {
      k.turned(0, -0.36, 0, [[0, 0], [0.2, 0], [0.235, 0.03], [0.235, 0.12], [0.19, 0.16], [0.175, 0.2], [0.21, 0.27], [0.21, 0.45], [0.175, 0.52], [0.19, 0.56], [0.235, 0.6], [0.235, 0.69], [0.2, 0.72], [0, 0.72]], { col: WOOD, surf: [0.26, 0.05, 0, 0], seg: 22 });
      for (const y of [-0.27, 0.21]) k.turned(0, y, 0, [[0.236, 0], [0.246, 0.012], [0.246, 0.05], [0.236, 0.062]], { ...BRASS, seg: 22 });
      k.turned(0, -0.03, 0, [[0.21, 0], [0.222, 0.01], [0.222, 0.05], [0.21, 0.06]], { ...BRASS, seg: 22 });
    });
    // A tassel, because it is ceremonial.
    k.tube([[0.03, 0.3, 0.03], [0.1, 0.24, 0.05], [0.12, 0.12, 0.05]], 0.012, { col: '#ff3f5f', seg: 5 });
    k.turned(0.12, 0.0, 0.05, [[0.04, 0], [0.03, 0.08], [0.012, 0.13], [0, 0.135]], { col: '#ff3f5f', surf: [0.8, 0, 0, 0], seg: 8 });
  },
  /** From a conference. It came with a lanyard. */
  pointer(k) {
    grip(k, '#2b2f55');
    along(k, 0, 0.36, 0.12, () => {
      k.turned(0, -0.52, 0, [[0, 0], [0.09, 0], [0.12, 0.03], [0.125, 0.3], [0.125, 0.62], [0.14, 0.66], [0.14, 0.92], [0.12, 0.98], [0.1, 0.985]], { col: (_x, _y, z) => tint('#2f6bff', '#1b3aa8', smooth(0.1, -0.5, z)), surf: [0.18, 0.3, 0, 0], seg: 20 });
      k.turned(0, 0.12, 0, [[0.141, 0], [0.15, 0.012], [0.15, 0.05], [0.141, 0.062]], { ...STEEL, seg: 20 });
      k.turned(0, 0.42, 0, [[0.1, 0.045], [0.1, 0.02], [0, 0.0]], { col: '#ff2338', surf: lit(1), seg: 18 });
      k.turned(0, -0.53, 0, [[0, 0], [0.06, 0], [0.07, 0.02]], { col: '#c9d2f2', surf: METAL, seg: 14 });
    });
    // The clip, for a shirt pocket the size of a door, and the button everybody presses by accident.
    k.tube([[0, 0.5, -0.3], [0, 0.56, -0.24], [0, 0.545, 0.16]], 0.022, { ...STEEL, seg: 6 });
    k.turned(0, 0.48, 0.3, [[0.055, 0], [0.055, 0.03], [0.04, 0.045], [0, 0.05]], { col: '#ff2f4a', surf: lit(0.35), seg: 14 });
    k.box(0.128, 0.3, -0.05, 0.012, 0.1, 0.3, { col: '#fff1dc', r: 0 });
    for (let i = 0; i < 4; i++) k.box(0.136, 0.33 + (i % 2) * 0.03, -0.15 + i * 0.065, 0.006, 0.012, 0.045, { col: INK, r: 0 });
  },
  /** Extra icing. */
  bun(k) {
    const swirl: Col = (x, _y, z) => (sin(hypot(x, z) * 62 - atan2(x, z)) > 0.35 ? '#8a4a20' : '#e8a95c');
    k.turned(0, 0, 0, [[0, 0], [0.15, 0], [0.185, 0.04], [0.19, 0.11], [0.16, 0.16], [0.1, 0.185], [0.05, 0.19], [0, 0.19]], { col: swirl, surf: [0.5, 0, 0, 0], seg: 30 });
    k.clay(relief(egg([0, 0.165, 0], [0.155, 0.05, 0.155]), (x, _y, z) => 0.022 * sin(atan2(x, z) * 5) * smooth(0.05, 0.16, hypot(x, z))), [[-0.2, 0.1, -0.2], [0.2, 0.25, 0.2]], 0.026, { col: '#fff6ee', surf: [0.14, 0, 0.05, 0] });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3;
      k.tube([[sin(a) * 0.14, 0.17, cos(a) * 0.14], [sin(a) * 0.188, 0.12, cos(a) * 0.188], [sin(a) * 0.195, 0.055 + (i % 2) * 0.03, cos(a) * 0.195]], 0.022, { col: '#fff6ee', surf: GLOSS, seg: 6 });
    }
    // It is not a cherry.
    k.clay(ball([0, 0.235, 0], 0.05), [[-0.07, 0.17, -0.07], [0.07, 0.3, 0.07]], 0.026, { col: '#ff2338', surf: lit(0.9) });
    k.tube([[0, 0.27, 0], [0.01, 0.33, 0], [0.05, 0.37, 0]], 0.009, { col: '#2a7a3a', seg: 5 });
  },
  /** For looking at owls. A brass telescope in a waxed jacket. */
  birder(k) {
    grip(k, '#6b4a2e');
    const jacket: Col = (x, y, z) => tint('#54703c', '#3a5230', 0.7 * speck(x * 4, y * 4, z * 4, 5));
    along(k, 0, 0.34, 0.1, () => {
      k.turned(0, -0.46, 0, [[0, 0], [0.05, 0], [0.066, 0.02], [0.066, 0.09], [0.05, 0.12], [0.056, 0.13]], { col: INK, surf: [0.5, 0.2, 0, 0], seg: 16 });
      k.turned(0, -0.33, 0, [[0.056, 0], [0.056, 0.34], [0.062, 0.35]], { ...BRASS, seg: 16 });
      k.turned(0, 0.0, 0, [[0.066, 0], [0.078, 0.01], [0.078, 0.42], [0.086, 0.44]], { col: jacket, surf: [0.7, 0, 0, 0], seg: 16 });
      k.turned(0, 0.42, 0, [[0.086, 0], [0.098, 0.02], [0.1, 0.34], [0.118, 0.4], [0.118, 0.5], [0.108, 0.51], [0.1, 0.48]], { ...BRASS, seg: 18 });
      k.turned(0, 0.86, 0, [[0.102, 0.03], [0.06, 0.05], [0, 0.056]], { col: '#8fe8ff', surf: [0.04, 0.4, 0.5, 0], seg: 18 });
    });
    // Two little legs, folded, for when it is in a hedge.
    for (const s of [-1, 1]) k.tube([[s * 0.05, 0.27, 0.62], [s * 0.07, 0.2, 0.4], [s * 0.05, 0.2, 0.16]], 0.016, { ...STEEL, seg: 5 });
    k.turned(0, 0.385, 0.02, [[0.03, 0], [0.036, 0.02], [0.03, 0.05], [0, 0.052]], { col: INK, seg: 10 });
    // It has seen some things, and written them down.
    k.at([0.09, 0.27, 0.32], () => {
      k.box(0, 0, 0, 0.03, 0.13, 0.17, { col: '#d8402c', r: 0.008 });
      k.box(0.004, 0.008, 0.006, 0.03, 0.114, 0.17, { col: '#fff1dc', r: 0 });
    });
  },
  /** A telephone from when they were heavy. */
  news(k) {
    k.box(0, 0, 0, 0.24, 0.46, 0.15, { col: '#e9edf8', r: 0.04, surf: [0.35, 0, 0, 0] });
    k.box(0, 0.04, 0.074, 0.19, 0.2, 0.012, { col: INK, r: 0.006 });
    for (let i = 0; i < 12; i++) k.box(-0.055 + (i % 3) * 0.055, 0.055 + floor(i / 3) * 0.046, 0.084, 0.038, 0.03, 0.014, { col: i === 1 ? '#ff2f4a' : '#c9d2f2', r: 0.006 });
    k.box(0, 0.28, 0.074, 0.19, 0.12, 0.014, { col: '#ff3b2e', r: 0.006, surf: lit(0.75) });
    // LIVE, as far as anybody can tell from here.
    const ink = { col: '#ffffff', surf: lit(0.6), seg: 4 } as const;
    for (const line of [[[-0.07, 0.36], [-0.07, 0.315], [-0.046, 0.315]], [[-0.026, 0.36], [-0.026, 0.315]], [[-0.006, 0.36], [0.011, 0.315], [0.028, 0.36]], [[0.07, 0.36], [0.047, 0.36], [0.047, 0.315], [0.07, 0.315]], [[0.047, 0.338], [0.066, 0.338]]]) k.tube(line.map(([x, y]) => [x!, y!, 0.09] as V3), 0.0065, ink);
    k.post(0.075, 0.45, 0, 0.024, 0.02, 0.08, { col: INK, seg: 8 });
    k.tube([[0.075, 0.5, 0], [0.085, 0.72, 0.01], [0.1, 0.86, 0.02]], 0.011, { ...STEEL, seg: 5 });
    k.clay(ball([0.1, 0.87, 0.02], 0.026), [[0.06, 0.83, -0.02], [0.14, 0.91, 0.06]], 0.022, { col: '#ff3b2e', surf: lit(1) });
  },
  /** It has been over the bar since before the bar. */
  lastcall(k) {
    k.box(0, 0, -0.17, 0.26, 0.6, 0.05, { col: WOOD, r: 0.02, surf: [0.4, 0, 0, 0] });
    k.tube([[0, 0.53, -0.15], [0, 0.57, -0.06], [0, 0.55, 0.05]], 0.026, { col: '#3d4670', surf: METAL, seg: 7 });
    k.turned(0, 0.14, 0.05, [[0.19, 0], [0.205, 0.015], [0.17, 0.07], [0.13, 0.17], [0.115, 0.27], [0.085, 0.34], [0.03, 0.37], [0, 0.375]], { ...BRASS, seg: 22 });
    k.turned(0, 0.15, 0.05, [[0, 0.28], [0.1, 0.24], [0.12, 0.14], [0.185, 0]], { col: '#8a5a1c', surf: METAL, seg: 18 });
    k.clay(ball([0, 0.13, 0.05], 0.045), [[-0.07, 0.07, -0.02], [0.07, 0.19, 0.12]], 0.026, { ...BRASS });
    k.tube([[0, 0.12, 0.05], [0.02, 0.03, 0.07], [0.05, -0.02, 0.1]], 0.016, { col: '#fff1dc', seg: 6 });
    k.turned(0, 0.24, 0.05, [[0.142, 0], [0.15, 0.012], [0.138, 0.03]], { col: '#ff3f5f', surf: lit(0.3), seg: 22 });
  },
  /** A coat hanger with its hook in front, an elastic band, and somebody's pencil. */
  bow(k) {
    FAME.bow_bare!(k);
    k.tube([[0, 0.735, 0], [0, 0.28, -0.05], [0, -0.175, 0]], 0.011, { col: '#d8402c', seg: 5 });
    k.at([0, 0.28, 0.24], () => FAME.pencil!(k));
  },
  /** The same, for somebody who is pulling it. The elastic and the pencil are drawn where they have been pulled to. */
  bow_bare(k) {
    const wire = { ...STEEL, seg: 6 } as const;
    // Up and down is where the coat goes.
    k.tube([[0, 0.28, 0.34], [0, 0.5, 0.26], [0, 0.72, 0.04], [0, 0.75, -0.02]], 0.02, wire);
    k.tube([[0, 0.28, 0.34], [0, 0.06, 0.26], [0, -0.16, 0.04], [0, -0.19, -0.02]], 0.02, wire);
    k.tube([[0, 0.28, 0.33], [0, 0.28, 0.42], [0, 0.32, 0.5], [0, 0.4, 0.5], [0, 0.43, 0.43]], 0.02, wire);
    k.turned(0, 0.18, 0.34, [[0.034, 0], [0.042, 0.02], [0.042, 0.18], [0.034, 0.2]], { col: '#ff5d98', surf: [0.8, 0, 0, 0], seg: 10 });
    for (const s of [-1, 1]) k.tube([[0, 0.28 + s * 0.46, 0], [0.02, 0.28 + s * 0.455, 0.03], [-0.02, 0.28 + s * 0.45, 0.02]], 0.03, { col: '#d8402c', seg: 6 });
  },
  /** Good for elbows. */
  cream(k) {
    k.turned(0, 0, 0, [[0, 0.01], [0.15, 0], [0.175, 0.03], [0.175, 0.15], [0.16, 0.17], [0.15, 0.17], [0.148, 0.14], [0, 0.14]], { col: (_x, y) => (y > 0.06 && y < 0.115 ? '#ffffff' : '#ff9ec8'), surf: [0.12, 0, 0.04, 0], seg: 22 });
    k.clay(blend(0.03, egg([0, 0.165, 0], [0.13, 0.05, 0.13]), egg([0.02, 0.22, 0.01], [0.07, 0.045, 0.065]), limb([0.02, 0.24, 0.01], [-0.02, 0.29, 0], 0.028, 0.006)), [[-0.16, 0.1, -0.16], [0.16, 0.33, 0.16]], 0.026, { col: '#ffffff', surf: [0.3, 0, 0.12, 0] });
    // The lid. You can see through half of it already.
    k.at([0.2, 0.09, 0.02], () => k.turned(0, -0.03, 0, [[0, 0], [0.16, 0], [0.168, 0.012], [0.168, 0.05], [0.155, 0.062], [0, 0.066]], { ...STEEL, seg: 20 }), { rz: -1.15 });
    for (const [x, z] of [[-0.03, 0.176], [0.03, 0.176]] as const) k.box(x, 0.078, z, 0.03, 0.022, 0.006, { col: INK, r: 0 });
  },
  /** Six corks and no questions. */
  magnum(k) {
    const glass: Col = (_x, _y, z) => tint('#1f6b3a', '#0e3a22', smooth(0.05, -0.3, z));
    // A corkscrew, bent into a handle by somebody determined.
    k.clay(limb([0, 0.03, -0.1], [0, 0.22, -0.02], 0.05, 0.046), [[-0.08, -0.04, -0.18], [0.08, 0.29, 0.06]], 0.032, { col: WOOD, surf: [0.4, 0, 0, 0] });
    k.tube([[0, 0.2, 0.02], [0, 0.1, 0.06], [0, 0.12, 0.13], [0, 0.22, 0.13]], 0.016, { ...STEEL, seg: 6 });
    along(k, 0, 0.33, 0.12, () => {
      k.turned(0, -0.42, 0, [[0, 0.04], [0.07, 0.02], [0.12, 0], [0.145, 0.03], [0.148, 0.36], [0.13, 0.45], [0.075, 0.56], [0.06, 0.64]], { col: glass, surf: [0.08, 0.1, 0, 0], seg: 20 });
      k.turned(0, 0.18, 0, [[0.066, 0], [0.066, 0.2], [0.074, 0.21], [0.074, 0.25], [0.056, 0.26]], { ...BRASS, seg: 16 });
      k.turned(0, 0.42, 0, [[0.05, 0], [0.05, 0.05], [0.072, 0.07], [0.076, 0.12], [0.05, 0.15], [0, 0.152]], { col: (x, y, z) => tint('#e6bd86', '#b98650', 0.7 * speck(x * 5, y * 5, z * 5, 5)), surf: [0.8, 0, 0, 0], seg: 12 });
      k.turned(0, -0.3, 0, [[0.1495, 0], [0.152, 0.01], [0.152, 0.2], [0.1495, 0.21]], { col: '#fff1dc', surf: [0.6, 0, 0, 0], seg: 20 });
    });
    k.at([0.153, 0.33, -0.08], () => k.turned(0, 0, 0, [[0, 0.004], [0.05, 0.002], [0.05, 0]], { col: '#ff3f5f', seg: 10 }), { rz: -PI / 2 });
  },
  /** One switch. Two opinions. */
  vacuum(k) {
    grip(k, '#23233a');
    along(k, 0, 0.36, 0, () => {
      k.turned(0, -0.46, 0, [[0, 0.02], [0.1, 0], [0.16, 0.05], [0.17, 0.2], [0.15, 0.32], [0.1, 0.38]], { col: (_x, _y, z) => (z < -0.24 ? '#ff7a2a' : '#ffb14a'), surf: [0.2, 0, 0, 0], seg: 20 });
      k.turned(0, -0.1, 0, [[0.1, 0], [0.105, 0.02], [0.105, 0.24], [0.085, 0.28]], { col: '#8fe8ff', surf: [0.05, 0.2, 0.18, 0], seg: 16 });
      k.turned(0, 0.17, 0, [[0.07, 0], [0.07, 0.24], [0.08, 0.26]], { ...STEEL, seg: 14 });
      // The end that has the opinions.
      k.turned(0, 0.4, 0, [[0.075, 0], [0.16, 0.14], [0.21, 0.2], [0.21, 0.24], [0.19, 0.24], [0.14, 0.14], [0.05, 0.02], [0, 0.02]], { col: (_x, _y, z) => (z > 0.58 ? '#23233a' : '#ff7a2a'), surf: [0.4, 0, 0, 0], seg: 20 });
      for (let i = 0; i < 4; i++) k.turned(0, -0.38 + i * 0.045, 0, [[0.165, 0], [0.176, 0.01], [0.165, 0.02]], { col: '#23233a', seg: 20 });
    });
    // The bag. It is nearly full.
    k.clay(relief(egg([0, 0.24, -0.33], [0.1, 0.16, 0.13]), (x, y) => 0.008 * sin(y * 50 + x * 20)), [[-0.14, 0.04, -0.5], [0.14, 0.42, -0.16]], 0.036, { col: '#6a55c8', surf: [0.9, 0, 0, 0] });
    k.box(0, 0.51, -0.18, 0.05, 0.035, 0.09, { col: '#ff2f4a', r: 0.012, surf: lit(0.4) });
  },
  /** For services to filing. */
  stapler(k) {
    const gold = { col: '#ffdc62', surf: [0.24, 0.85, 0.07, 0] as [number, number, number, number] } as const;
    grip(k, '#5a2a1a');
    k.box(0, 0.24, 0.1, 0.13, 0.055, 0.92, { ...gold, r: 0.02 });
    k.box(0, 0.3, 0.12, 0.09, 0.05, 0.84, { ...STEEL, r: 0.01 });
    k.at([0, 0.35, -0.3], () => {
      k.box(0, 0, 0.42, 0.125, 0.085, 0.86, { ...gold, r: 0.035 });
      k.box(0, 0.075, 0.5, 0.09, 0.03, 0.5, { col: '#fff3b8', surf: GOLD, r: 0.014 });
    }, { rx: -0.05 });
    along(k, 0, 0.37, -0.32, () => k.turned(-0, -0.02, 0, [[0, 0], [0.07, 0], [0.08, 0.02], [0.07, 0.05], [0, 0.05]], { ...gold, seg: 14 }));
    k.box(0, 0.285, 0.55, 0.1, 0.075, 0.04, { col: INK, r: 0.01 });
    // More where those came from. Thirty-two, in fact.
    k.at([0, 0.02, 0.24], () => {
      k.box(0, 0, 0, 0.075, 0.24, 0.13, { col: '#ffe08a', surf: GOLD, r: 0.012 });
      for (let i = 0; i < 5; i++) k.box(0.039, 0.03 + i * 0.04, 0, 0.006, 0.014, 0.1, { ...STEEL, r: 0 });
    }, { rx: 0.18 });
    // Engraved. Thirty years.
    k.box(0.066, 0.375, 0.1, 0.006, 0.045, 0.2, { col: '#fff1dc', r: 0 });
    for (const z of [0.04, 0.08, 0.12, 0.16]) k.box(0.07, 0.39, z, 0.004, 0.014, 0.024, { col: '#8a5a1c', r: 0 });
  },
  /** Large. */
  tea(k) {
    k.turned(0, 0, 0, [[0, 0.01], [0.1, 0], [0.112, 0.02], [0.15, 0.36], [0.158, 0.37]], { col: (x, y, z) => tint('#a56ad8', '#f6d3ec', smooth(0.04, 0.34, y)), surf: [0.12, 0, 0.08, 0], seg: 26 });
    k.turned(0, 0.36, 0, [[0.158, 0], [0.168, 0.012], [0.16, 0.03], [0.14, 0.09], [0.085, 0.135], [0, 0.145]], { col: '#dff4ff', surf: [0.04, 0.1, 0.12, 0], seg: 22 });
    k.tube([[0.02, 0.3, 0.02], [0.05, 0.52, 0.02], [0.1, 0.78, 0.03]], 0.032, { col: (_x, y) => (sin(y * 70) > 0 ? '#ff5d98' : '#ffffff'), surf: GLOSS, seg: 8 });
    // Extra pearls. They sank.
    for (let i = 0; i < 14; i++) {
      const a = i * 0.9;
      const y = 0.035 + (i % 3) * 0.042 + (i % 2) * 0.012;
      const r = 0.106 + y * 0.1;
      k.at([sin(a) * r, y, cos(a) * r], () => k.turned(0, 0, 0, [[0.021, -0.004], [0.017, 0.01], [0, 0.015]], { col: '#2a1424', surf: GLOSS, seg: 7 }), { rx: PI / 2, ry: a });
    }
    // The bubble has a face. It is happy for you.
    for (const s of [-1, 1]) k.box(s * 0.045, 0.24, 0.138, 0.024, 0.034, 0.012, { col: INK, r: 0.004 });
    k.tube([[-0.02, 0.215, 0.138], [0, 0.205, 0.139], [0.02, 0.215, 0.138]], 0.006, { col: INK, seg: 5 });
  },
  /** A box with a button on it. What happens next is on the end of a spring. The game puts the two of them together (library.ts). */
  glove_box(k) {
    grip(k, '#23233a');
    k.box(0, 0.22, -0.04, 0.27, 0.25, 0.26, { col: (x, y, z) => (abs(z + 0.04) > 0.11 || abs(x) > 0.12 || y < 0.24 || y > 0.45 ? '#ffd23f' : '#ff9d2e'), r: 0.03 });
    k.turned(0, 0.46, -0.04, [[0.06, 0], [0.06, 0.02], [0.045, 0.045], [0, 0.05]], { col: '#ff2f4a', surf: lit(0.35), seg: 14 });
    for (const s of [-1, 1]) k.box(s * 0.137, 0.29, -0.04, 0.012, 0.1, 0.14, { col: INK, r: 0.004 });
    along(k, 0, 0.34, 0.08, () => k.turned(0, 0, 0, [[0.1, 0], [0.11, 0.015], [0.1, 0.03], [0.07, 0.03]], { ...STEEL, seg: 16 }));
    spring(k, 0.13, 0.36, 5);
  },
  /** On its own, because for a moment it is. */
  glove_fist(k) {
    const red: Col = (x, y, z) => tint('#ff3b4e', '#b3182e', smooth(0.02, -0.16, y) + 0.2 * speck(x * 3, y * 3, z * 3, 4));
    k.clay(blend(0.05, egg([0, 0.01, 0.17], [0.17, 0.16, 0.17]), egg([0, -0.01, 0.05], [0.13, 0.13, 0.12]), limb([-0.12, 0.03, 0.05], [-0.15, 0.06, 0.18], 0.06, 0.055)), [[-0.25, -0.2, -0.1], [0.22, 0.22, 0.38]], 0.044, { col: red, surf: [0.16, 0, 0, 0] });
    along(k, 0, 0, -0.1, () => k.turned(0, 0, 0, [[0, 0], [0.115, 0], [0.125, 0.02], [0.125, 0.08], [0.112, 0.1]], { col: '#fff1dc', surf: [0.7, 0, 0, 0], seg: 18 }));
    k.tube([[-0.05, 0.118, -0.03], [0.05, 0.118, -0.03]], 0.012, { col: INK, seg: 5 });
  },
  /** Somebody's. There is a doormat. */
  hive(k) {
    // Straw, wound round and round by somebody patient.
    const rows: Array<[number, number]> = [];
    for (let i = 0; i <= 7; i++) {
      const y = i * 0.058;
      const r = 0.225 * Math.sqrt(Math.max(0, 1 - (y / 0.43) ** 2.6));
      rows.push([r, y], [r + 0.02, y + 0.029]);
    }
    k.turned(0, 0.03, 0, [[0, 0], ...rows, [0.03, 0.445], [0, 0.45]], { col: (x, y, z) => tint('#f0b93f', '#b87a1e', 0.5 + 0.5 * sin(atan2(x, z) * 26 + y * 110)), surf: [0.85, 0, 0, 0], seg: 26 });
    k.turned(0, 0, 0, [[0, 0], [0.27, 0], [0.27, 0.035], [0, 0.035]], { col: WOOD, seg: 18 });
    along(k, 0, 0.125, 0.19, () => k.turned(0, 0, 0, [[0, 0.056], [0.05, 0.056], [0.05, 0.068], [0.07, 0.068], [0.07, 0]], { col: (x, y) => (hypot(x, y - 0.125) < 0.055 ? '#1b0f06' : '#8a5a1c'), seg: 14 }));
    k.box(0, 0.035, 0.25, 0.13, 0.012, 0.07, { col: '#ff5d98', r: 0.004 });
    for (const [x, y, z] of [[0.16, 0.32, 0.12], [-0.12, 0.38, 0.12], [0.08, 0.2, 0.235]] as const) bee(k, x, y, z);
  },
  /** One of them. There are more. */
  bee(k) {
    bee(k, 0, 0, 0, 1.9);
  },
  pencil(k) {
    along(k, 0, 0, -0.32, () => {
      k.turned(0, 0, 0, [[0, 0], [0.03, 0.004], [0.032, 0.07]], { col: '#ff8ab8', seg: 6 });
      k.turned(0, 0.07, 0, [[0.034, 0], [0.034, 0.05]], { ...STEEL, seg: 6 });
      k.turned(0, 0.12, 0, [[0.033, 0], [0.033, 0.4]], { col: '#ffc83a', surf: GLOSS, seg: 6 });
      k.turned(0, 0.52, 0, [[0.033, 0], [0.012, 0.085]], { col: '#f2cf9b', seg: 6 });
      k.turned(0, 0.605, 0, [[0.012, 0], [0, 0.035]], { col: INK, seg: 6 });
    });
  },
  /** Channel something. Faces +Z. The bit that goes round is the other one. */
  chopper(k) {
    const body: Col = (_x, y, z) => (y < -0.12 ? '#e0243f' : z > 0.42 && y > -0.06 ? '#23305e' : y < -0.06 ? '#ffd23f' : '#f6f4ff');
    k.clay(blend(0.2, egg([0, 0, 0.1], [0.5, 0.48, 0.72]), egg([0, 0.12, -0.5], [0.24, 0.22, 0.4])), [[-0.6, -0.56, -1], [0.6, 0.58, 0.9]], 0.1, { col: body, surf: [0.2, 0.1, 0, 0] });
    k.tube([[0, 0.12, -0.7], [0, 0.2, -1.3], [0, 0.34, -1.9]], 0.1, { col: '#f6f4ff', surf: GLOSS, seg: 10 });
    k.poly([[0.01, 0.3, -1.62], [0.01, 0.95, -2.08], [0.01, 0.95, -1.86], [0.01, 0.3, -1.3]], [1, 0, 0], { col: '#e0243f' });
    k.poly([[-0.01, 0.3, -1.3], [-0.01, 0.95, -1.86], [-0.01, 0.95, -2.08], [-0.01, 0.3, -1.62]], [-1, 0, 0], { col: '#e0243f' });
    for (const s of [-1, 1]) {
      k.tube([[s * 0.42, -0.62, 0.72], [s * 0.42, -0.7, 0.5], [s * 0.42, -0.7, -0.55]], 0.035, { ...STEEL, seg: 6 });
      for (const z of [0.36, -0.34]) k.tube([[s * 0.26, -0.36, z], [s * 0.42, -0.7, z]], 0.026, { ...STEEL, seg: 5 });
      k.box(s * 0.47, -0.2, 0.1, 0.06, 0.3, 0.46, { col: INK, r: 0.02 });
    }
    k.post(0, 0.42, 0, 0.09, 0.05, 0.26, { col: '#5a6794', surf: METAL, seg: 10 });
    // The camera. It is looking at you.
    k.clay(ball([0, -0.5, 0.52], 0.15), [[-0.2, -0.7, 0.32], [0.2, -0.3, 0.72]], 0.08, { col: INK, surf: GLOSS });
    along(k, 0, -0.52, 0.62, () => k.turned(0, 0, 0, [[0.08, 0], [0.08, 0.08], [0, 0.085]], { col: '#8fe8ff', surf: lit(0.7), seg: 12 }));
  },
  rotor(k) {
    for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box(0, 0, 0.95, 0.15, 0.025, 1.8, { col: (_x, _y, z) => (z > 1.6 ? '#ffd23f' : '#3d4670'), r: 0 }), { ry: (i / 3) * PI * 2 });
    k.post(0, -0.04, 0, 0.1, 0.08, 0.1, { col: '#c9d2f2', surf: METAL, seg: 10 });
  },
};

/** Something to hold on to, for anything that points. */
function grip(k: Kit, col: string): void {
  k.clay(limb([0, 0.05, -0.07], [0, 0.26, 0], 0.052, 0.048), [[-0.08, -0.02, -0.15], [0.08, 0.33, 0.07]], 0.034, { col, surf: [0.55, 0, 0, 0] });
  k.tube([[0, 0.26, 0.05], [0, 0.17, 0.07], [0, 0.16, 0.13], [0, 0.26, 0.15]], 0.014, { ...STEEL, seg: 5 });
}
function spring(k: Kit, from: number, to: number, turns: number): void {
  const n = turns * 8;
  k.tube(Array.from({ length: n + 1 }, (_, i) => [0.075 * cos((i / 8) * 2 * PI), 0.34 + 0.075 * sin((i / 8) * 2 * PI), from + ((to - from) * i) / n] as V3), 0.014, { ...STEEL, seg: 5 });
}
function bee(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.at([x, y, z], () => {
    along(k, 0, 0, -0.035, () => k.turned(0, 0, 0, [[0, 0], [0.018, 0.012], [0.024, 0.03], [0.022, 0.05], [0, 0.07]], { col: (_x, _y, q) => (sin((q - z) * 190 / s) > 0 ? '#1b1b30' : '#ffc832'), surf: [0.5, 0, 0.1, 0], seg: 7 }));
    for (const w of [-1, 1]) k.poly([[w * 0.008, 0.02, 0.01], [w * 0.045, 0.045, 0.02], [w * 0.05, 0.045, -0.012], [w * 0.01, 0.022, -0.01]], [0, 1, 0], { col: '#eaf6ff', surf: lit(0.2) });
  }, { s });
}
