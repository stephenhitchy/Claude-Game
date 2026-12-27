import { type Col, GOLD, type Kit, lit, METAL } from './kit.ts';
import { abs, atan2, ball, blend, cos, egg, hypot, limb, max, PI, sin, smooth, speck, tint, type V3 } from './sculpt.ts';

/**
 * The Hall of Fame (HALL_OF_FAME.md): fourteen things that feel like something famous. The owner wants these to look serious: dark steel, clean
 * edges, and something bright inside. Every one of them is our own design. None is a copy of anybody's model, name or logo.
 *
 * Whatever is swung is held at the origin and points up, like the rest of the weapons. Whatever is aimed stands on its handle and points along +Z.
 */
type S4 = [number, number, number, number];
const GUNMETAL = { col: '#757c94', surf: [0.32, 0.8, 0, 0] as S4 };
const DARK = { col: '#2b2e40', surf: [0.42, 0.45, 0, 0] as S4 };
const SILVER = { col: '#c9d2f2', surf: METAL };
const GILT = { col: '#ffdc62', surf: [0.22, 0.88, 0.07, 0] as S4 };
const VIOLET = '#a98bff', CYAN = '#7fe0ff', AMBER = '#ffb84a', EMBER = '#ff6420', MOON = '#bfe4ff', RED = '#ff1a26';
const on = (col: string, k = 1) => ({ col, surf: lit(k) });
/** Something round that lies along Z: a barrel, a scope, a collar. */
const along = (k: Kit, x: number, y: number, z: number, fn: () => void): void => void k.at([x, y, z], fn, { rx: PI / 2 });
const ring = (r: number, n: number, z = 0, y = 0): V3[] => Array.from({ length: n + 1 }, (_, i) => [r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI), z] as V3);

export const FAME: Record<string, (k: Kit) => void> = {
  /** Two slabs of steel, and a storm between them. */
  maul(k) {
    k.turned(0, -0.24, 0, [[0, 0], [0.05, 0.012], [0.062, 0.05], [0.04, 0.09], [0.034, 0.12], [0.034, 1.02]], { ...GUNMETAL, seg: 10 });
    for (let i = 0; i < 6; i++) k.turned(0, -0.1 + i * 0.05, 0, [[0.034, 0], [0.046, 0.012], [0.046, 0.032], [0.034, 0.044]], { col: '#241c3a', surf: [0.8, 0, 0, 0], seg: 10 });
    k.turned(0, 0.3, 0, [[0.04, 0], [0.058, 0.015], [0.058, 0.05], [0.04, 0.065]], { ...SILVER, seg: 10 });
    along(k, 0, 0.82, -0.17, () => k.turned(0, 0, 0, [[0, 0], [0.15, 0], [0.15, 0.34], [0, 0.34]], { ...on(VIOLET, 1), seg: 16 }));
    for (const s of [-1, 1]) {
      k.box(0, 0.6, s * 0.27, 0.4, 0.44, 0.22, { ...GUNMETAL, r: 0.055, div: 0.2 });
      k.box(0, 0.655, s * 0.41, 0.3, 0.33, 0.1, { ...SILVER, r: 0.04 });
      k.box(0, 0.7, s * 0.455, 0.2, 0.24, 0.04, { ...DARK, r: 0.02 });
      // The cage that holds it shut. Mostly.
      for (const y of [0.62, 0.98]) k.box(s * 0.155, y, 0, 0.06, 0.05, 0.42, { ...DARK, r: 0.015 });
      for (const t of [-1, 1]) k.box(s * 0.203, 0.72, t * 0.27, 0.008, 0.2, 0.05, { ...on(VIOLET, 0.8), r: 0 });
      k.box(0, 1.035, s * 0.27, 0.05, 0.012, 0.14, { ...on(VIOLET, 0.8), r: 0 });
    }
    k.post(0, 1.0, 0, 0.05, 0.03, 0.09, { ...SILVER, seg: 8 });
  },
  /** Two rails and a piece of daylight. It goes on the shoulder. */
  lance(k) {
    grip(k);
    for (const y of [0.23, 0.45]) {
      k.box(0, y, 0.28, 0.12, 0.075, 1.16, { ...GUNMETAL, r: 0.02 });
      k.box(0, y + (y > 0.3 ? 0.07 : -0.008), 0.34, 0.05, 0.014, 0.86, { ...DARK, r: 0 });
    }
    k.tube([[0, 0.378, -0.12], [0, 0.378, 0.74]], 0.034, { ...on('#ffd98a', 1), seg: 8 });
    for (let i = 0; i < 5; i++) along(k, 0, 0.378, 0.02 + i * 0.15, () => k.turned(0, 0, 0, [[0.045, 0], [0.066, 0.008], [0.066, 0.03], [0.045, 0.038]], { ...SILVER, seg: 12 }));
    // The end of it that matters.
    along(k, 0, 0.378, 0.8, () => {
      k.turned(0, 0, 0, [[0.09, 0], [0.15, 0.02], [0.155, 0.1], [0.12, 0.13], [0.1, 0.1]], { ...SILVER, seg: 6 });
      k.turned(0, 0.05, 0, [[0.1, 0.02], [0.05, 0.06], [0, 0.07]], { ...on(AMBER, 0.7), seg: 6 });
    });
    k.box(0, 0.2, -0.34, 0.22, 0.36, 0.36, { ...GUNMETAL, r: 0.045 });
    k.box(0, 0.16, -0.5, 0.18, 0.4, 0.07, { ...DARK, r: 0.03 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(s * 0.112, 0.28 + i * 0.055, -0.34, 0.01, 0.022, 0.2, { ...on(AMBER, 0.7), r: 0 });
    k.box(0, 0.56, -0.12, 0.07, 0.08, 0.2, { ...DARK, r: 0.02 });
    k.box(0, 0.575, -0.015, 0.045, 0.045, 0.01, { ...on(AMBER, 0.7), r: 0 });
    for (const s of [-1, 1]) k.tube([[s * 0.09, 0.3, -0.18], [s * 0.12, 0.27, 0], [s * 0.07, 0.26, 0.2]], 0.014, { ...DARK, seg: 5 });
  },
  /** Three claws round something that is still burning. */
  comet(k) {
    k.clay(ball([0, 0.17, 0], 0.112), [[-0.14, 0.03, -0.14], [0.14, 0.31, 0.14]], 0.04, on('#ffb36a', 1));
    for (let i = 0; i < 4; i++) k.tube(Array.from({ length: 9 }, (_, j) => {
      const t = -1.25 + (j / 8) * 2.5;
      const a = (i / 4) * 2 * PI + t * 0.55;
      return [0.142 * cos(t) * sin(a), 0.17 + 0.146 * sin(t), 0.142 * cos(t) * cos(a)] as V3;
    }), 0.027, { ...GUNMETAL, seg: 7 });
    k.turned(0, 0.155, 0, [[0.143, 0], [0.166, 0.006], [0.166, 0.024], [0.143, 0.03]], { ...SILVER, seg: 20 });
    k.turned(0, 0.3, 0, [[0.07, 0], [0.066, 0.03], [0.04, 0.045], [0, 0.048]], { ...SILVER, seg: 12 });
    k.turned(0, 0.0, 0, [[0, 0], [0.05, 0.002], [0.068, 0.03], [0.06, 0.045]], { ...SILVER, seg: 12 });
    k.tube([[0.03, 0.34, 0], [0.085, 0.35, 0], [0.13, 0.31, 0], [0.16, 0.24, 0]], 0.012, { ...SILVER, seg: 5 });
    k.box(0, 0.34, 0, 0.03, 0.018, 0.03, { ...on(EMBER, 0.55), r: 0.004 });
  },
  /** Slate grey, bolt action, and longer than it needs to be. */
  sniper(k) {
    const slate = { col: '#5a6078', surf: [0.5, 0.35, 0, 0] as S4 };
    grip(k);
    k.box(0, 0.27, 0.06, 0.085, 0.12, 0.5, { ...GUNMETAL, r: 0.02 });
    k.box(0, 0.24, 0.42, 0.075, 0.09, 0.36, { ...slate, r: 0.022 });
    along(k, 0, 0.345, 0.3, () => {
      k.turned(0, 0, 0, [[0.036, 0], [0.034, 0.3], [0.026, 0.36], [0.024, 0.82]], { ...GUNMETAL, seg: 10 });
      k.turned(0, 0.8, 0, [[0.024, 0], [0.046, 0.012], [0.046, 0.14], [0.03, 0.152], [0.016, 0.15]], { ...DARK, seg: 8 });
    });
    for (const z of [1.13, 1.18]) k.box(0, 0.33, z, 0.1, 0.03, 0.02, { ...SILVER, r: 0.004 });
    // The stock is mostly not there.
    k.tube([[0, 0.34, -0.17], [0, 0.35, -0.4], [0, 0.33, -0.56]], 0.026, { ...GUNMETAL, seg: 6 });
    k.tube([[0, 0.24, -0.06], [0, 0.17, -0.3], [0, 0.16, -0.56]], 0.02, { ...GUNMETAL, seg: 6 });
    k.box(0, 0.12, -0.58, 0.07, 0.26, 0.05, { ...DARK, r: 0.018 });
    k.box(0, 0.355, -0.36, 0.066, 0.045, 0.22, { ...slate, r: 0.018 });
    k.box(0, 0.11, 0.2, 0.055, 0.17, 0.13, { ...DARK, r: 0.014 });
    // The bolt.
    k.tube([[0.04, 0.35, -0.1], [0.1, 0.33, -0.11], [0.125, 0.28, -0.12]], 0.013, { ...SILVER, seg: 6 });
    k.clay(ball([0.13, 0.268, -0.122], 0.026), [[0.09, 0.23, -0.16], [0.17, 0.31, -0.08]], 0.022, SILVER);
    along(k, 0, 0.475, -0.16, () => {
      k.turned(0, 0, 0, [[0.03, 0.01], [0.046, 0], [0.046, 0.08], [0.03, 0.12], [0.03, 0.3], [0.056, 0.38], [0.058, 0.5], [0.048, 0.5]], { ...DARK, seg: 14 });
      k.turned(0, 0.49, 0, [[0.05, 0], [0.03, 0.006], [0, 0.008]], { ...on(CYAN, 0.7), seg: 14 });
    });
    k.post(0, 0.505, 0.05, 0.02, 0.018, 0.045, { ...SILVER, seg: 8 });
    for (const z of [-0.03, 0.11]) k.box(0, 0.385, z, 0.045, 0.07, 0.04, { ...SILVER, r: 0.008 });
    for (const s of [-1, 1]) k.tube([[s * 0.035, 0.25, 0.6], [s * 0.05, 0.215, 0.42], [s * 0.045, 0.21, 0.26]], 0.012, { ...SILVER, seg: 5 });
    for (const s of [-1, 1]) k.box(s * 0.0435, 0.3, 0.1, 0.004, 0.012, 0.34, { ...on(CYAN, 0.6), r: 0 });
  },
  /** Something to talk to the sky with. */
  gunship(k) {
    k.at([0, 0, 0], () => {
      k.box(0, 0.02, 0, 0.36, 0.34, 0.1, { ...GUNMETAL, r: 0.03 });
      for (const s of [-1, 1]) k.box(s * 0.185, 0.0, 0, 0.05, 0.38, 0.13, { ...DARK, r: 0.02 });
      k.box(0, 0.07, 0.048, 0.27, 0.235, 0.012, { ...on('#0f3d3a', 0.25), r: 0.006 });
      const line = { ...on('#7dffd0', 0.9), seg: 4 } as const;
      // What it can see: a gunship, and where it is looking.
      k.tube(ring(0.085, 14, 0.057, 0.19), 0.005, line);
      for (const [a, b] of [[[-0.11, 0.19], [-0.06, 0.19]], [[0.06, 0.19], [0.11, 0.19]], [[0, 0.3], [0, 0.25]], [[0, 0.08], [0, 0.13]]] as const) k.tube([[a[0], a[1], 0.057], [b[0], b[1], 0.057]], 0.005, line);
      k.poly([[-0.02, 0.175, 0.058], [0.02, 0.175, 0.058], [0.028, 0.2, 0.058], [0, 0.222, 0.058], [-0.028, 0.2, 0.058]], [0, 0, 1], on('#7dffd0', 0.9));
      k.turned(0.12, 0.36, 0, [[0.025, 0], [0.025, 0.03], [0.018, 0.04], [0, 0.042]], { ...on(RED, 0.5), seg: 10 });
    }, { rx: -0.12 });
    k.post(-0.13, 0.34, -0.01, 0.022, 0.018, 0.08, { ...DARK, seg: 8 });
    k.tube([[-0.13, 0.4, -0.01], [-0.135, 0.62, -0.02], [-0.14, 0.76, -0.03]], 0.01, { ...SILVER, seg: 5 });
    k.box(-0.14, 0.755, -0.03, 0.026, 0.026, 0.026, { ...on(RED, 0.5), r: 0.006 });
  },
  /** One case, one button, and a clock that only goes one way. */
  zerohour(k) {
    k.box(0, 0, 0.05, 0.58, 0.13, 0.4, { ...GUNMETAL, r: 0.03 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(x * 0.265, -0.008, 0.05 + z * 0.175, 0.07, 0.146, 0.07, { ...SILVER, r: 0.016 });
    k.box(0, 0.125, 0.05, 0.5, 0.012, 0.32, { ...DARK, r: 0 });
    // The lid, up, and the time on it.
    k.at([0, 0.13, -0.14], () => {
      k.box(0, 0, 0, 0.58, 0.36, 0.06, { ...GUNMETAL, r: 0.028 });
      k.box(0, 0.05, 0.03, 0.48, 0.25, 0.01, { col: '#0a0c18', r: 0.008, surf: [0.2, 0.2, 0, 0] });
      let x = -0.205;
      for (const ch of '00:10') {
        if (ch === ':') {
          for (const y of [0.13, 0.21]) k.box(x + 0.012, y, 0.036, 0.022, 0.022, 0.01, { ...on(RED, 0.5), r: 0 });
          x += 0.05;
          continue;
        }
        digit(k, x, 0.105, 0.036, 0.062, 0.15, ch);
        x += 0.1;
      }
      for (const s of [-1, 1]) k.box(s * 0.2, 0.3, 0.032, 0.09, 0.018, 0.008, { ...on(AMBER, 0.7), r: 0 });
    }, { rx: -0.2 });
    // Do not.
    k.turned(0.0, 0.135, 0.1, [[0.135, 0], [0.135, 0.02], [0.105, 0.03]], { col: (x, _y, z) => (sin(atan2(x, z - 0.1) * 10) > 0 ? '#ffd23f' : '#14182c'), seg: 30 });
    k.turned(0.0, 0.145, 0.1, [[0.088, 0], [0.088, 0.045], [0.07, 0.066], [0, 0.076]], { ...on(RED, 0.5), seg: 18 });
    for (const s of [-1, 1]) {
      k.box(s * 0.2, 0.135, 0.06, 0.05, 0.02, 0.09, { ...SILVER, r: 0.008 });
      k.tube([[s * 0.2, 0.15, 0.05], [s * 0.2, 0.2, 0.08]], 0.012, { ...DARK, seg: 6 });
    }
  },
  /** Strung, with one on it. */
  bow(k) {
    FAME.bow_bare!(k);
    k.tube([[0, 0.735, 0], [0, 0.28, -0.05], [0, -0.175, 0]], 0.009, { ...on(MOON, 1), seg: 5 });
    k.at([0, 0.28, 0.27], () => FAME.arrow!(k));
  },
  /** The same, for somebody who is pulling it. The string and the arrow are drawn where they have been pulled to. */
  bow_bare(k) {
    const wood: Col = (x, y, z) => tint('#4a3566', '#2a1d44', 0.7 * speck(x * 3, y * 0.7, z * 3, 6));
    for (const s of [-1, 1]) {
      const at = (y: number, z: number): V3 => [0, 0.28 + s * y, z];
      // Out, back, and forward again at the tips.
      k.tube([at(0.1, 0.31), at(0.2, 0.3), at(0.32, 0.22), at(0.42, 0.09)], 0.031, { col: wood, surf: [0.3, 0, 0, 0], seg: 8 });
      k.tube([at(0.4, 0.12), at(0.455, 0.02), at(0.5, 0.03), at(0.535, 0.1)], 0.021, { ...SILVER, seg: 7 });
      k.tube([at(0.17, 0.337), at(0.3, 0.27), at(0.4, 0.155)], 0.008, { ...on(MOON, 0.9), seg: 5 });
      k.turned(0, 0.28 + s * 0.13 - 0.02, 0.31, [[0.034, 0], [0.044, 0.01], [0.044, 0.03], [0.034, 0.04]], { ...SILVER, seg: 10 });
    }
    k.clay(blend(0.03, limb([0, 0.17, 0.31], [0, 0.39, 0.31], 0.04, 0.04), egg([0, 0.28, 0.335], [0.034, 0.07, 0.04])), [[-0.07, 0.1, 0.24], [0.07, 0.46, 0.4]], 0.032, { col: '#1c1630', surf: [0.75, 0, 0, 0] });
    k.box(0, 0.262, 0.372, 0.03, 0.036, 0.02, { ...on(MOON, 1), r: 0.006 });
  },
  arrow(k) {
    along(k, 0, 0, -0.32, () => {
      k.turned(0, 0, 0, [[0, 0], [0.013, 0.003], [0.013, 0.56]], { col: '#2a3054', surf: [0.4, 0.3, 0, 0], seg: 6 });
      k.turned(0, 0.54, 0, [[0.013, 0], [0.034, 0.02], [0, 0.14]], { ...on(MOON, 1), seg: 4 });
    });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + PI / 2;
      const [x, y] = [cos(a), sin(a)];
      for (const s of [1, -1]) k.poly([[x * 0.012, y * 0.012, -0.3], [x * 0.05, y * 0.05, -0.32], [x * 0.05, y * 0.05, -0.22], [x * 0.012, y * 0.012, -0.14]] as V3[], [-y * s, x * s, 0], { col: '#8fb8ff', surf: lit(0.25) });
    }
  },
  /** It moves when nobody is touching it. */
  veil(k) {
    const swirl: Col = (x, y, z) => {
      const w = 0.5 + 0.5 * sin(atan2(x, z) * 2 + y * 26 + 2 * sin(y * 17));
      return y > 0.285 ? '#e6defc' : tint('#5a3fd0', '#d9ccff', w * 0.85);
    };
    k.turned(0, 0, 0, [[0, 0.012], [0.07, 0], [0.13, 0.03], [0.165, 0.09], [0.168, 0.15], [0.14, 0.22], [0.085, 0.275], [0.052, 0.31], [0.048, 0.4], [0.064, 0.415], [0.064, 0.44], [0.044, 0.45], [0, 0.45]], { col: swirl, surf: [0.06, 0.1, 0.3, 0], seg: 28 });
    k.turned(0, 0.435, 0, [[0.045, 0], [0.05, 0.02], [0.052, 0.075], [0.04, 0.09], [0, 0.092]], { col: '#8a6a4a', surf: [0.8, 0, 0, 0], seg: 12 });
    for (const y of [0.315, 0.335]) k.turned(0, y, 0, [[0.052, 0], [0.062, 0.008], [0.052, 0.016]], { ...SILVER, seg: 14 });
    // A moon on a wire.
    k.tube([[0.055, 0.33, 0.02], [0.09, 0.29, 0.07], [0.1, 0.22, 0.115]], 0.006, { ...SILVER, seg: 4 });
    k.tube(Array.from({ length: 9 }, (_, i) => [0.1 + 0.032 * cos(0.6 + i * 0.6), 0.185 + 0.032 * sin(0.6 + i * 0.6), 0.142] as V3), 0.009, { ...on('#f2ecff', 0.9), seg: 5 });
  },
  /** Blued steel, walnut, and six. */
  magnum(k) {
    const blued = { col: '#505872', surf: [0.24, 0.9, 0, 0] as S4 };
    const walnut: Col = (x, y, z) => tint('#7a4426', '#4a2412', 0.8 * speck(x * 4, y * 1.2, z * 4, 6));
    k.clay(blend(0.02, limb([0, 0.03, -0.17], [0, 0.23, -0.05], 0.052, 0.044), limb([0, 0.03, -0.17], [0, 0.0, -0.13], 0.05, 0.05)), [[-0.08, -0.08, -0.26], [0.08, 0.3, 0.03]], 0.033, { col: walnut, surf: [0.32, 0, 0, 0] });
    for (const s of [-1, 1]) k.at([s * 0.05, 0.15, -0.1], () => k.turned(0, 0, 0, [[0, 0.004], [0.022, 0.003], [0.024, 0]].toReversed() as Array<[number, number]>, { ...GILT, seg: 10 }), { rz: (-s * PI) / 2 });
    k.box(0, 0.24, 0.05, 0.078, 0.175, 0.3, { ...blued, r: 0.022 });
    k.box(0, 0.4, 0.06, 0.05, 0.03, 0.3, { ...blued, r: 0.01 });
    along(k, 0, 0.325, 0.045, () => {
      // The part that goes round.
      k.turned(0, -0.02, 0, [[0, 0], [0.09, 0], [0.095, 0.012], [0.095, 0.2], [0.08, 0.215], [0, 0.215]], { ...blued, seg: 18 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        k.turned(0.058 * sin(a), -0.032, 0.058 * cos(a), [[0, 0], [0.024, 0], [0.024, 0.014]], { ...GILT, seg: 8 });
        k.at([0.095 * sin(a + PI / 6), 0.12, 0.095 * cos(a + PI / 6)], () => k.box(0, -0.06, 0, 0.026, 0.13, 0.012, { ...DARK, r: 0.004 }), { ry: a + PI / 6 });
      }
    });
    along(k, 0, 0.36, 0.2, () => {
      k.turned(0, 0, 0, [[0.05, 0], [0.043, 0.03], [0.04, 0.5], [0.036, 0.515], [0.02, 0.515], [0.02, 0.49]], { ...blued, seg: 14 });
      k.turned(0, 0.47, 0, [[0.041, 0], [0.047, 0.008], [0.047, 0.03], [0.041, 0.038]], { ...SILVER, seg: 14 });
    });
    k.box(0, 0.395, 0.44, 0.03, 0.035, 0.52, { ...blued, r: 0.006 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(s * 0.0155, 0.402, 0.3 + i * 0.105, 0.002, 0.014, 0.06, { ...DARK, r: 0 });
    k.box(0, 0.27, 0.42, 0.045, 0.055, 0.42, { ...blued, r: 0.016 });
    k.poly([[0.006, 0.43, 0.64], [0.006, 0.43, 0.7], [0.006, 0.47, 0.695]], [1, 0, 0], on(RED, 0.5));
    k.poly([[-0.006, 0.47, 0.695], [-0.006, 0.43, 0.7], [-0.006, 0.43, 0.64]], [-1, 0, 0], on(RED, 0.5));
    k.tube([[0, 0.41, -0.09], [0, 0.45, -0.13], [0, 0.455, -0.17]], 0.018, { ...SILVER, seg: 6 });
    k.tube([[0, 0.24, 0.13], [0, 0.15, 0.13], [0, 0.13, 0.05], [0, 0.17, -0.02], [0, 0.24, -0.03]], 0.014, { ...SILVER, seg: 6 });
    k.tube([[0, 0.24, 0.05], [0, 0.18, 0.065]], 0.011, { ...SILVER, seg: 5 });
  },
  /** Something very heavy, very small, and held very carefully. */
  graviton(k) {
    grip(k);
    k.box(0, 0.25, -0.06, 0.17, 0.2, 0.44, { ...GUNMETAL, r: 0.045 });
    k.box(0, 0.42, -0.04, 0.09, 0.06, 0.3, { ...DARK, r: 0.02 });
    along(k, 0, 0.35, -0.42, () => {
      k.turned(0, 0, 0, [[0, 0], [0.09, 0], [0.14, 0.03], [0.145, 0.15], [0.11, 0.19], [0, 0.19]], { ...DARK, seg: 16 });
      for (let i = 0; i < 3; i++) k.turned(0, 0.035 + i * 0.045, 0, [[0.146, 0], [0.158, 0.006], [0.158, 0.02], [0.146, 0.026]], { ...(i === 1 ? on(CYAN, 0.9) : SILVER), seg: 16 });
    });
    // Two arms that do not touch what is between them.
    for (const s of [-1, 1]) {
      k.tube([[s * 0.07, 0.35, 0.12], [s * 0.2, 0.36, 0.26], [s * 0.235, 0.36, 0.44], [s * 0.19, 0.36, 0.6]], 0.026, { ...GUNMETAL, seg: 7 });
      k.tube([[s * 0.09, 0.372, 0.14], [s * 0.205, 0.384, 0.27], [s * 0.238, 0.384, 0.43]], 0.009, { ...on(CYAN, 0.9), seg: 5 });
      k.box(s * 0.175, 0.325, 0.6, 0.05, 0.07, 0.07, { ...SILVER, r: 0.014 });
    }
    k.tube(ring(0.165, 24, 0.42, 0.355), 0.016, { ...SILVER, seg: 6 });
    k.tube(ring(0.115, 20, 0.52, 0.355), 0.011, { ...on(CYAN, 1), seg: 6 });
    k.clay(ball([0, 0.355, 0.44], 0.062), [[-0.09, 0.27, 0.35], [0.09, 0.45, 0.53]], 0.028, { col: '#0b0d22', surf: [0.04, 0.6, 0, 0] });
    k.tube(ring(0.074, 16, 0.44, 0.355), 0.007, { ...on('#e8fbff', 1), seg: 5 });
    k.tube([[0, 0.45, 0.02], [0, 0.55, 0.02], [0, 0.56, 0.14], [0, 0.44, 0.16]], 0.017, { ...DARK, seg: 6 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(s * 0.087, 0.31, -0.18 + i * 0.09, 0.008, 0.07, 0.03, { ...on(CYAN, 0.7), r: 0 });
  },
  /** Solid. The wing on the side is ours. */
  aurum(k) {
    grip(k, '#1a1626');
    k.box(0, 0.26, -0.18, 0.1, 0.17, 0.62, { ...GILT, r: 0.03 });
    k.box(0, 0.24, 0.24, 0.085, 0.13, 0.36, { ...GILT, r: 0.022 });
    k.box(0, 0.425, 0.02, 0.05, 0.03, 0.78, { ...DARK, r: 0.006 });
    for (let i = 0; i < 9; i++) k.box(0, 0.45, -0.3 + i * 0.08, 0.052, 0.014, 0.04, { ...DARK, r: 0 });
    k.box(0, 0.2, -0.5, 0.085, 0.26, 0.06, { ...DARK, r: 0.018 });
    // Behind the grip, where there was room for it.
    k.at([0, 0.14, -0.24], () => k.box(0, -0.12, 0, 0.066, 0.26, 0.13, { ...DARK, r: 0.016 }), { rx: 0.22 });
    k.at([0, 0.14, -0.24], () => k.box(0, -0.135, 0, 0.076, 0.035, 0.145, { ...GILT, r: 0.012 }), { rx: 0.22 });
    along(k, 0, 0.33, 0.4, () => {
      k.turned(0, 0, 0, [[0.034, 0], [0.03, 0.03], [0.026, 0.24]], { ...GILT, seg: 10 });
      k.turned(0, 0.22, 0, [[0.026, 0], [0.042, 0.01], [0.042, 0.11], [0.034, 0.12], [0.018, 0.12]], { ...DARK, seg: 10 });
    });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) k.box(s * 0.0435, 0.28, 0.14 + i * 0.09, 0.004, 0.045, 0.05, { ...DARK, r: 0 });
      // Five feathers.
      for (let i = 0; i < 5; i++) k.tube([[s * 0.053, 0.31 + i * 0.012, -0.02], [s * 0.053, 0.3 + i * 0.022, -0.16 - i * 0.02], [s * 0.053, 0.295 + i * 0.026, -0.27 - i * 0.03]], 0.006, { col: '#fff6cf', surf: GOLD, seg: 4 });
    }
    k.box(0, 0.45, 0.06, 0.06, 0.07, 0.1, { ...DARK, r: 0.012 });
    k.box(0, 0.468, 0.112, 0.036, 0.036, 0.004, { ...on(RED, 0.5), r: 0 });
    k.box(0, 0.13, 0.3, 0.042, 0.12, 0.05, { ...DARK, r: 0.014 });
  },
  /** Six sides, a steel cage, and something in it that would rather be outside. */
  aegis(k) {
    k.turned(0, 0.02, 0, [[0, 0], [0.13, 0], [0.168, 0.05], [0.168, 0.22], [0.12, 0.3], [0.06, 0.34], [0.06, 0.4]], { col: (_x, y) => tint('#1f7bd8', '#9ff4ff', smooth(0.02, 0.34, y)), surf: [0.05, 0.1, 0.42, 0], seg: 6 });
    for (let i = 0; i < 6; i += 2) {
      const a = (i / 6) * PI * 2;
      const at = (r: number, y: number): V3 => [sin(a) * r, y, cos(a) * r];
      k.tube([at(0.12, 0.0), at(0.18, 0.05), at(0.182, 0.24), at(0.13, 0.33), at(0.066, 0.38)], 0.016, { ...GUNMETAL, seg: 6 });
    }
    k.turned(0, -0.005, 0, [[0, 0], [0.145, 0], [0.155, 0.014], [0.145, 0.035]], { ...GUNMETAL, seg: 6 });
    k.turned(0, 0.39, 0, [[0.07, 0], [0.085, 0.012], [0.085, 0.07], [0.06, 0.09], [0, 0.092]], { ...GUNMETAL, seg: 6 });
    k.turned(0, 0.425, 0, [[0.0855, 0], [0.092, 0.006], [0.0855, 0.018]], { ...on(CYAN, 0.9), seg: 6 });
    // On two of the sides, what it is for.
    for (const a of [PI / 6 + PI / 6, PI + PI / 3]) k.at([sin(a) * 0.1475, 0.16, cos(a) * 0.1475], () => k.poly([[0, -0.07, 0.004], [0.05, -0.015, 0.004], [0.05, 0.05, 0.004], [0, 0.066, 0.004], [-0.05, 0.05, 0.004], [-0.05, -0.015, 0.004]], [0, 0, 1], on('#eafcff', 0.8)), { ry: a });
  },
  /** The half that stays with you. The game puts the two of them together (library.ts). */
  piston_box(k) {
    grip(k);
    k.box(0, 0.21, -0.1, 0.24, 0.26, 0.38, { ...GUNMETAL, r: 0.045 });
    for (const s of [-1, 1]) {
      k.box(s * 0.122, 0.3, -0.1, 0.012, 0.07, 0.26, { ...on(EMBER, 0.55), r: 0 });
      k.tube([[s * 0.09, 0.46, 0.04], [s * 0.1, 0.5, -0.12], [s * 0.1, 0.49, -0.3]], 0.024, { ...SILVER, seg: 7 });
    }
    k.box(0, 0.24, -0.31, 0.17, 0.2, 0.06, { ...DARK, r: 0.02 });
    along(k, 0, 0.34, 0.08, () => {
      k.turned(0, 0, 0, [[0.12, 0], [0.135, 0.012], [0.135, 0.05], [0.115, 0.06], [0.06, 0.055]], { ...SILVER, seg: 16 });
      k.turned(0, 0.04, 0, [[0.036, 0], [0.036, 0.26]], { ...SILVER, seg: 10 });
    });
    spring(k, 0.14, 0.36, 4);
  },
  /** The half that goes and sees about it. */
  piston_fist(k) {
    k.box(0, -0.125, 0.06, 0.27, 0.25, 0.2, { ...GUNMETAL, r: 0.05 });
    for (let i = 0; i < 4; i++) {
      k.box(0, -0.12 + i * 0.061, 0.215, 0.25, 0.056, 0.13, { ...DARK, r: 0.02 });
      k.box(0.0, -0.107 + i * 0.061, 0.278, 0.23, 0.03, 0.02, { ...SILVER, r: 0.008 });
    }
    for (const s of [-1, 1]) k.box(s * 0.095, 0.115, 0.14, 0.05, 0.03, 0.12, { ...SILVER, r: 0.01 });
    k.box(0, 0.12, 0.08, 0.1, 0.012, 0.1, { ...on(EMBER, 0.55), r: 0 });
    k.at([-0.145, -0.02, 0.12], () => k.box(0, -0.05, 0, 0.07, 0.1, 0.17, { ...DARK, r: 0.026 }), { ry: 0.3 });
    along(k, 0, 0, -0.1, () => k.turned(0, 0, 0, [[0, 0], [0.09, 0], [0.12, 0.02], [0.125, 0.1], [0.1, 0.13]], { ...SILVER, seg: 14 }));
    k.tube(ring(0.128, 16, -0.05), 0.009, { ...on(EMBER, 0.55), seg: 5 });
  },
  /** Grey paper, and a light on inside. */
  hive(k) {
    const rows: Array<[number, number]> = [];
    const wide = (y: number) => 0.235 * Math.sqrt(Math.max(0, 1 - ((y - 0.27) / 0.29) ** 2)) * (1 - 0.18 * smooth(0.25, 0, y));
    for (let i = 0; i <= 8; i++) {
      const y = 0.015 + i * 0.062;
      rows.push([wide(y) + 0.014, y], [wide(y + 0.045) + 0.002, y + 0.045]);
    }
    k.turned(0, 0, 0, [[0, 0.0], ...rows, [0.03, 0.56], [0, 0.565]], { col: (x, y, z) => tint('#8d8198', '#3c3350', 0.5 + 0.5 * sin(y * 74 + 2.4 * sin(atan2(x, z) * 3) + speck(x, y, z, 9) * 2)), surf: [0.88, 0, 0, 0], seg: 22 });
    // Cells, and what is keeping them warm.
    for (const [a, y] of [[0.05, 0.12], [0.62, 0.2], [-0.6, 0.17], [0.3, 0.31], [-0.32, 0.29], [1.5, 0.27], [2.6, 0.2], [-1.5, 0.3], [-2.5, 0.16], [3.1, 0.34], [0.0, 0.42], [1.2, 0.4]] as const) {
      const r = wide(y) + 0.002;
      k.at([sin(a) * r, y, cos(a) * r], () => {
        k.at([0, 0, 0], () => k.turned(0, 0, 0, [[0.047, -0.01], [0.047, 0.014], [0.034, 0.014]], { col: '#4a3f5c', seg: 6 }).turned(0, 0, 0, [[0.034, 0.009], [0, 0.009]], { ...on('#ff9d1e', 0.75), seg: 6 }), { rx: PI / 2 });
      }, { ry: a });
    }
    k.tube([[0, 0.54, 0], [0.03, 0.62, 0.01], [-0.02, 0.68, 0]], 0.028, { col: '#4a3428', seg: 6 });
    for (const [x, y, z] of [[0.17, 0.42, 0.14], [-0.2, 0.36, 0.13], [0.12, 0.24, 0.23]] as const) hornet(k, x, y, z, 1.2);
  },
  /** One of them. There are more. */
  bee(k) {
    hornet(k, 0, 0, 0, 1.9);
  },
  /** Nightjar. Faces +Z. The part that goes round is the other one. */
  chopper(k) {
    const hull: Col = (_x, y, z) => (y < -0.2 ? '#343a4e' : z > 0.35 && y > 0.02 ? '#0f1530' : '#565e76');
    k.clay(blend(0.12, egg([0, -0.04, 0.25], [0.36, 0.4, 0.95]), egg([0, 0.12, -0.35], [0.33, 0.34, 0.62])), [[-0.55, -0.6, -1.1], [0.55, 0.6, 1.35]], 0.1, { col: hull, surf: [0.32, 0.45, 0, 0] });
    for (const s of [-1, 1]) {
      // Engines, wings, and what is under the wings.
      along(k, s * 0.33, 0.26, -0.75, () => k.turned(0, 0, 0, [[0, 0.03], [0.11, 0], [0.15, 0.08], [0.16, 0.62], [0.12, 0.72], [0, 0.7]], { ...DARK, seg: 12 }));
      along(k, s * 0.33, 0.26, -0.76, () => k.turned(0, 0, 0, [[0, 0.0], [0.09, 0.0], [0.1, 0.03]].toReversed() as Array<[number, number]>, { ...on(EMBER, 0.55), seg: 12 }));
      k.at([s * 0.66, -0.12, -0.12], () => k.box(0, 0, 0, 0.78, 0.07, 0.36, { ...GUNMETAL, r: 0.03 }), { rz: -s * 0.1 });
      for (const x of [0.62, 0.92]) along(k, s * x, -0.26, -0.36, () => k.turned(0, 0, 0, [[0, 0], [0.07, 0.02], [0.085, 0.08], [0.085, 0.46], [0.06, 0.54], [0, 0.56]], { ...DARK, seg: 10 }));
      k.box(s * 1.05, -0.16, 0.05, 0.05, 0.05, 0.08, { ...on(s > 0 ? '#5dff9a' : RED, 0.5), r: 0.01 });
      k.box(s * 0.33, -0.02, 0.62, 0.012, 0.05, 0.62, { ...on(RED, 0.5), r: 0 });
    }
    k.tube([[0, 0.14, -0.7], [0, 0.2, -1.4], [0, 0.26, -2.1]], 0.13, { ...GUNMETAL, seg: 8 });
    for (const s of [1, -1]) {
      k.poly([[s * 0.03, 0.2, -1.72], [s * 0.03, 0.9, -2.34], [s * 0.03, 0.9, -2.1], [s * 0.03, 0.3, -1.45]] as V3[], [s, 0, 0], { col: '#39436c' });
      k.box(s * 0.28, 0.2, -1.9, 0.5, 0.04, 0.2, { ...GUNMETAL, r: 0.015 });
    }
    k.post(0, 0.42, 0, 0.1, 0.06, 0.28, { ...SILVER, seg: 10 });
    // The cannon.
    k.clay(ball([0, -0.46, 0.72], 0.15), [[-0.2, -0.66, 0.52], [0.2, -0.26, 0.92]], 0.09, { ...DARK });
    k.tube([[0, -0.5, 0.8], [0, -0.56, 1.35]], 0.042, { ...SILVER, seg: 7 });
    k.box(0.11, -0.44, 0.84, 0.05, 0.05, 0.02, { ...on(RED, 0.5), r: 0 });
  },
  rotor(k) {
    for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => k.box(0, 0, 1.05, 0.13, 0.022, 2.0, { col: (_x, _y, z) => (z > 1.8 ? AMBER : '#1a1f3a'), r: 0 }), { ry: (i / 4) * PI * 2 });
    k.post(0, -0.05, 0, 0.12, 0.09, 0.12, { ...SILVER, seg: 10 });
  },
};

/** Something to hold on to, for anything that points. */
function grip(k: Kit, col = '#1a1e38'): void {
  k.clay(limb([0, 0.05, -0.07], [0, 0.26, 0], 0.05, 0.046), [[-0.08, -0.02, -0.15], [0.08, 0.33, 0.07]], 0.036, { col, surf: [0.6, 0.1, 0, 0] });
  k.tube([[0, 0.26, 0.05], [0, 0.17, 0.07], [0, 0.16, 0.13], [0, 0.26, 0.15]], 0.013, { ...SILVER, seg: 5 });
}
function spring(k: Kit, from: number, to: number, turns: number): void {
  const n = turns * 8;
  k.tube(Array.from({ length: n + 1 }, (_, i) => [0.082 * cos((i / 8) * 2 * PI), 0.34 + 0.082 * sin((i / 8) * 2 * PI), from + ((to - from) * i) / n] as V3), 0.017, { ...DARK, seg: 5 });
}
/** Seven bars, some of them on. */
function digit(k: Kit, x: number, y: number, z: number, w: number, h: number, ch: string): void {
  const bars = { '0': 'abcdef', '1': 'bc' }[ch] ?? '';
  const t = 0.014;
  const put = (id: string, px: number, py: number, pw: number, ph: number) => void (bars.includes(id) && k.box(x + px, y + py, z, pw, ph, 0.01, { ...on(RED, 0.5), r: 0 }));
  put('a', w / 2, h - t, w, t);
  put('d', w / 2, 0, w, t);
  put('b', w - t / 2, h / 2, t, h / 2);
  put('c', w - t / 2, 0, t, h / 2);
  put('f', t / 2, h / 2, t, h / 2);
  put('e', t / 2, 0, t, h / 2);
}
function hornet(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.at([x, y, z], () => {
    along(k, 0, 0, -0.055, () => {
      const [ink, gold] = [{ col: '#1c1833', surf: [0.3, 0.1, 0, 0] as S4, seg: 7 }, { ...on('#ffa81e', 0.25), seg: 7 }];
      k.turned(0, 0, 0, [[0, 0], [0.011, 0.018]], ink);
      k.turned(0, 0.018, 0, [[0.011, 0], [0.02, 0.014]], gold);
      k.turned(0, 0.032, 0, [[0.02, 0], [0.021, 0.012]], ink);
      k.turned(0, 0.044, 0, [[0.021, 0], [0.012, 0.014]], gold);
      k.turned(0, 0.058, 0, [[0.012, 0], [0.022, 0.012], [0.02, 0.028], [0.01, 0.036]], ink);
      k.turned(0, 0.09, 0, [[0.012, 0], [0.018, 0.008], [0, 0.022]], gold);
    });
    for (const w of [-1, 1]) {
      k.box(w * 0.012, 0.003, 0.043, 0.008, 0.009, 0.008, { ...on('#ff5a2e', 1), r: 0 });
      k.poly([[w * 0.006, 0.018, 0.02], [w * 0.05, 0.04, 0.005], [w * 0.058, 0.036, -0.03], [w * 0.01, 0.018, -0.01]], [0, 1, 0], { col: '#ffe0a8', surf: lit(0.3) });
    }
  }, { s });
}
