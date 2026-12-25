import type { Persona } from '../personas.ts';
import type { Repertoire } from '../stunts.ts';
import { arc, seg, TAU } from '../ease.ts';

/**
 * Windows 98. Twelve poses a second, no in-betweens, and nothing bends that
 * was not told to. When something unexpected happens he stops responding,
 * and it all happens the moment he comes back.
 */
const { sin, cos, max, min, abs, floor, PI } = Math;
const snap = (v: number, n: number) => Math.round(v / n) * n;
const QUARTER = PI / 2;
/** The pose a model is in before anyone animates it. */
const reference = (r: Parameters<Persona['pose']>[0], k = 1) => r.pair('wing', 0, 0, 0.62 * k).pair('leg', 0, 0, 0);

export const win98: Persona = {
  tall: 1.56,
  thick: 0.36,
  sway: 0,
  frames: 12,
  grip: { y: 0.74, r: 0.8, size: 1.08 },
  stride: 1.05,
  hat: { bone: 'head', y: 1.5, z: 0, size: 0.96 },
  shades: { z: 0.07, size: 1 },
  face: { open: 1.0, brow: 0, tilt: 0 },
  acts: ['load', 'click', 'saver', 'defrag', 'pose'],
  every: 2.5,
  dangles: [],
  pose(r, m) {
    const { t, run, step } = m;
    // Two frames of breathing. It was a feature.
    const up = floor(t * 1.4) % 2;
    r.shift('chest', 0, 0.022 * up, 0).pair('wing', 0, 0, -0.1 + 0.07 * up).shift('crest', 0.05 * sin(t * 1.3), 0.05 * cos(t * 1.7), 0);
    // An eight-frame walk, elbows locked.
    const f = snap(step, PI / 4);
    r.turn('legL', sin(f) * 0.95 * run).turn('legR', -sin(f) * 0.95 * run).turn('wingL', -sin(f) * 1.1 * run).turn('wingR', sin(f) * 1.1 * run).turn('wingL2', -QUARTER * run).turn('wingR2', -QUARTER * run);
    r.shift('hips', 0, 0.07 * run * abs(cos(f)), 0).turn('chest', 0, snap(sin(f), 1) * 0.2 * run).turn('crest', 0, 0, -0.3 * run);
    switch (m.state) {
      case 'panicking':
        r.turn('head', 0, floor(t * 12) % 2 ? 0.6 : -0.6).pair('wing', 0, 0, floor(t * 12) % 2 ? 2.4 : 0.4);
        break;
      case 'doomed':
        reference(r);
        break;
      case 'celebrating': {
        // One dance. Four frames. Everyone had it.
        const n = floor(t * 5) % 4;
        r.turn('hips', 0, [0, QUARTER, 0, -QUARTER][n]!).turn('wingL', [-2.8, 0, -1.5, 0][n]!, 0, [0, 1.4, 0, 0.2][n]!).turn('wingR', [0, -1.5, -2.8, 0][n]!, 0, [-0.2, 0, 0, -1.4][n]!).shift('hips', 0, n % 2 ? 0.16 : 0, 0);
        break;
      }
      case 'taunting':
        r.turn('hips', 0, snap(t * 6, QUARTER / 2)).turn('wingR', -2.8).turn('crest', 0, snap(t * 9, QUARTER / 2));
        break;
      default:
    }
    const k = m.actK > 0.3 ? 1 : 0;
    // Thinking. The pointer goes round so you know.
    if (m.act === 'load') r.turn('crest', 0, 0, k * snap(m.actT * 7, PI / 4)).turn('head', 0.2 * k);
    if (m.act === 'click') r.shift('crest', 0, -0.16 * k * (floor(m.actT * 5) % 2), 0.1 * k).turn('head', 0.14 * k * (floor(m.actT * 5) % 2));
    if (m.act === 'saver') r.shift('crest', 0.45 * k * (abs(((m.actT * 0.9) % 2) - 1) * 2 - 1), 0.2 * k * abs(((m.actT * 1.7) % 2) - 1), 0).turn('head', 0, 0.5 * k * (abs(((m.actT * 0.9) % 2) - 1) * 2 - 1));
    if (m.act === 'defrag') r.turn('head', 0, k * QUARTER * (floor(m.actT * 4) % 4)).turn('chest', 0, -k * QUARTER * (floor(m.actT * 4 + 2) % 4));
    if (m.act === 'pose' && k) reference(r);
  },
};

export const win98Moves: Repertoire = {
  tumble: 0,
  gait({ b, r }, { state, age }) {
    if (state === 'sprinting') {
      // Same walk. Faster. Tilted, for speed.
      b.pitch = 0.26;
      r.turn('head', -0.26);
    }
    if (state === 'dashing') {
      b.spin = snap(TAU * min(1, age / 0.18), QUARTER);
      b.tall = 0.8;
    }
  },
  slip: {
    length: 1.2,
    play({ t, r, b, side, face, cue, once }) {
      reference(r);
      if (t < 0.12) {
        b.pitch = -0.5;
        b.lift = 0.3;
        face('scared', 1, 0);
        return;
      }
      if (t < 0.52) {
        // Has stopped responding, in mid air, at an angle.
        b.pitch = -1.1;
        b.lift = 0.55;
        b.left = floor(t * 26) % 5 === 0 ? 0.09 * side : 0;
        r.turn('crest', 0, 0, snap(t * 16, PI / 4));
        once('wait', () => cue('sweat', 1));
        face('bored', 1, 0);
        return;
      }
      // Everything since then, at once.
      const n = floor((t - 0.52) * 24);
      if (t < 0.76) {
        b.pitch = -1.1 - n * QUARTER * 1.02;
        b.spin = n * QUARTER * side;
        b.lift = 0.55 - 0.08 * n;
        face('scared', 1.6, 1);
        return;
      }
      once('slam', () => cue('slam', 1.25));
      b.pitch = -QUARTER;
      b.lay = 1;
      b.tall = t < 0.82 ? 0.7 : 1;
      r.pair('leg', -QUARTER);
      face('dead', 0.4, 0);
      if (t > 1.02) {
        // Off and on again.
        once('boot', () => cue('poof', 0.7));
        b.pitch = 0;
        b.lay = 0;
        b.tall = t < 1.1 ? 0.5 : 1;
        r.pair('leg', 0);
        face('happy', 0, 0);
      }
    },
  },
  land: {
    length: 1.05,
    play({ t, r, b, power, side, face, cue, once }) {
      // Collision detection was not in the budget.
      once('slam', () => cue('slam', min(1.35, power + 0.3)));
      if (t < 0.62) {
        reference(r);
        b.lift = -0.52;
        b.roll = side * 0.3;
        b.left = floor(t * 24) % 3 === 0 ? 0.05 : 0;
        r.turn('head', 0, snap(t * 20, QUARTER / 2));
        face(t < 0.2 ? 'ouch' : 'bored', 0.8, 0);
        return;
      }
      // Is ejected.
      once('pop', () => cue('poof', 1));
      const q = seg(t, 0.62, 0.92);
      b.lift = 0.9 * arc(q);
      b.spin = snap(TAU * q, QUARTER);
      reference(r, 1 - q);
      if (t > 0.92) once('t', () => cue('thump', 0.6));
      face('scared', 1 - q, 0);
    },
  },
  reel: {
    length: 0.9,
    play({ t, r, b, side, power, face, cue, once }) {
      // Comes apart along the seams, notices, and is put back.
      const e = min(1.4, 0.7 + power);
      const k = t < 0.36 ? 1 : max(0, 1 - floor(seg(t, 0.36, 0.7) * 4) / 4);
      r.shift('head', side * -0.16 * k * e, 0.3 * k * e, -0.08 * k).turn('head', 0, side * QUARTER * k, 0).shift('wingL', 0.22 * k * e, 0.06 * k, 0).shift('wingR', -0.22 * k * e, 0.06 * k, 0).shift('disk', 0, 0.1 * k, -0.3 * k * e).shift('crest', side * 0.4 * k, 0.24 * k, 0).turn('crest', 0, 0, snap(t * 22, PI / 4) * k);
      r.pair('wing', 0, 0, 1.1 * k);
      b.ahead = -0.12 * k;
      b.left = floor(t * 24) % 4 === 0 ? side * 0.1 * k : 0;
      if (t > 0.1) once('s', () => cue('stars', 1));
      face(k > 0.4 ? 'scared' : 'normal', 1.3 * k, 0.6 * k);
    },
  },
  fly({ t, r, b, side }) {
    // Reference pose, rotating, as if on a stand.
    reference(r);
    b.pitch = snap(t * 7, QUARTER / 2);
    b.roll = snap(t * 4.5, QUARTER / 2) * side;
  },
  strike({ r, b, face }, s) {
    // Three frames: back, forward, done.
    const live = s.through > 0;
    const back = live ? (s.rest < 0.6 ? 1 : 0) : 0;
    const w = s.wind > 0.35 ? 1 : 0.5;
    b.spin = live ? QUARTER * 0.8 * back : -QUARTER * 0.8 * w;
    b.pitch = live ? 0.35 * back : -0.24 * w;
    b.ahead = live ? 0.3 * back : -0.12 * w;
    r.turn('legL', live ? -0.8 * back : 0.5 * w).turn('legR', live ? 0.6 * back : -0.4 * w).turn('wingL', live ? 0.9 * back : -0.9 * w).turn('head', 0, live ? -0.6 * back : 0.8 * w);
    r.shift('crest', 0, live ? -0.2 * back : 0.16 * w, live ? 0.3 * back : 0);
    if (s.id === 'wing') r.size('wingR2', live ? 1 + 1.3 * back : 1);
    face('angry', 0, live ? 0.7 * back : 0);
  },
};
