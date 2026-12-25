import type { Persona } from '../personas.ts';
import type { Repertoire } from '../stunts.ts';
import { arc, inn, mix, out, seg, TAU } from '../ease.ts';

/** Vex. Perfect form, right up to the moment it is not, and then a very straight face. */
const { sin, cos, max, abs, exp, PI } = Math;

export const vex: Persona = {
  tall: 1.76,
  thick: 0.2,
  sway: 0.55,
  grip: { y: 0.92, r: 0.62, size: 1.05 },
  stride: 1.7,
  hat: { bone: 'head', y: 1.71, z: 0.02, size: 0.66 },
  lit: [1.65, 1.15],
  shades: { z: 0.06, size: 1.1 },
  face: { open: 0.62, brow: -0.012, tilt: 0.16 },
  acts: ['cross', 'glance', 'cloak', 'lean', 'cross', 'flick'],
  every: 2.8,
  dangles: [
    { bone: 'ribbonL', stiff: 34, damp: 2.4, pull: 1.3, limit: 1.2 },
    { bone: 'ribbonL2', stiff: 26, damp: 1.9, pull: 1.6, limit: 1.4 },
    { bone: 'ribbonR', stiff: 30, damp: 2.2, pull: 1.4, limit: 1.2 },
    { bone: 'ribbonR2', stiff: 22, damp: 1.7, pull: 1.7, limit: 1.4 },
    { bone: 'tail', stiff: 90, damp: 6, pull: 0.5, limit: 0.5 },
    { bone: 'tail2', stiff: 60, damp: 4, pull: 0.8, limit: 0.7 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    // Weight on one leg. Chin down. Aware of the light.
    const still = 1 - run;
    r.turn('hips', 0, 0.12 * still, 0.05 * still).turn('spine', -0.04, -0.06 * still, -0.05 * still).turn('head', 0.07, 0.04 * sin(t * 0.5), 0).pair('wing', 0.04, 0, 0.07 + 0.012 * sin(t * 1.3));
    r.turn('ribbonL', 0.12 + 0.1 * sin(t * 1.9), 0, 0.12 * sin(t * 1.3)).turn('ribbonR', 0.12 + 0.1 * sin(t * 1.7 + 1), 0, 0.12 * sin(t * 1.1 + 2));
    r.turn('ribbonL2', 0.16 * sin(t * 1.9 - 0.9)).turn('ribbonR2', 0.16 * sin(t * 1.7));
    // Does not run. Arrives.
    r.turn('hips', 0.34 * run).turn('chest', 0.12 * run).turn('head', -0.42 * run).pair('wing', 1.15 * run, 0, 0.3 * run).turn('wingL2', 0.2 * run).turn('wingR2', 0.2 * run);
    r.turn('legL', sin(step) * 1.05 * run - 0.2 * run).turn('legR', -sin(step) * 1.05 * run - 0.2 * run);
    r.turn('shinL', max(0, sin(step - 1.3)) * 1.35 * run).turn('shinR', max(0, -sin(step - 1.3)) * 1.35 * run);
    r.turn('ribbonL', 0.75 * run + 0.2 * sin(t * 15) * run).turn('ribbonR', 0.75 * run + 0.2 * sin(t * 15 + 1.4) * run).turn('ribbonL2', 0.35 * run + 0.35 * sin(t * 15 - 1) * run).turn('ribbonR2', 0.35 * run + 0.35 * sin(t * 15 + 0.4) * run);
    r.turn('tail', 0.4 * run);
    switch (m.state) {
      case 'panicking':
        // Not panicking. Leaving, briskly, for unrelated reasons.
        r.turn('head', 0, sin(t * 26) * 0.5).pair('wing', -0.5, 0, 0.5 + 0.2 * sin(t * 30));
        break;
      case 'doomed':
        r.turn('head', -0.2).pair('wing', 0, 0, 0.1);
        break;
      case 'celebrating':
        // Back to the camera. One wing up. He has practised it.
        r.turn('hips', 0, PI * 0.8 * Math.min(1, m.age * 2)).turn('head', -0.1, -0.7 * Math.min(1, m.age * 2)).turn('wingR', -2.7, 0, -0.1).turn('ribbonL', 0.5 + 0.25 * sin(t * 6)).turn('ribbonR', 0.5 + 0.25 * sin(t * 6 + 1));
        break;
      case 'taunting':
        // Come here. Two talons.
        r.turn('wingR', -1.5, 0.2, 0).turn('wingR2', -0.4 + 0.5 * max(0, sin(t * 11))).turn('head', 0.1, 0, -0.16).turn('hips', 0, 0.35);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'cross') r.turn('wingL', -0.75 * k, 0, -0.62 * k).turn('wingR', -0.75 * k, 0, 0.62 * k).turn('wingL2', -0.5 * k, 0, -1.2 * k).turn('wingR2', -0.5 * k, 0, 1.2 * k).turn('head', 0.1 * k, 0.25 * k * sin(m.actT * 0.9));
    if (m.act === 'glance') r.turn('head', 0.05 * k, 0.95 * k * (sin(m.actT * 1.6) > 0 ? 1 : -1)).turn('chest', 0, 0.12 * k);
    if (m.act === 'cloak') r.pair('wing', -0.4 * k, 0, 1.25 * k * sin(Math.min(PI, m.actT * 2))).turn('ribbonL', 0.8 * k * sin(m.actT * 5)).turn('ribbonR', 0.8 * k * sin(m.actT * 5 + 0.7));
    if (m.act === 'lean') r.turn('hips', 0, 0, 0.2 * k).turn('spine', 0, 0, -0.1 * k).turn('legR', 0, 0, 0.25 * k).turn('head', 0, 0, -0.12 * k).turn('wingR', 0, 0, -0.5 * k).turn('wingR2', 0, 0, 1.3 * k);
    if (m.act === 'flick') r.turn('wingL', -2.0 * k, 0, 0.7 * k).turn('wingL2', -0.8 * k + sin(m.actT * 9) * 0.3 * k).turn('head', 0, 0.3 * k, 0.12 * k);
  },
};

export const vexMoves: Repertoire = {
  tumble: 0,
  gait({ b, t }, { run, state, age }) {
    // Barely touches the ground on principle.
    b.lift = 0.05 * run;
    if (state === 'sprinting') {
      b.pitch = 0.26;
      b.lift = 0.1 + 0.025 * sin(t * 9);
    }
    if (state === 'dashing') {
      b.spin = TAU * out(Math.min(1, age / 0.2));
      b.tall = 0.8;
      b.lift = 0.12;
    }
  },
  slip: {
    length: 1.3,
    play({ t, r, b, side, face, cue, once }) {
      // The recovery is flawless. A full turn in the air, arms out, one foot down.
      if (t < 0.5) {
        const q = out(seg(t, 0, 0.42));
        b.spin = side * TAU * 2 * q;
        b.lift = 0.85 * arc(seg(t, 0.03, 0.44));
        b.tall = 1 + 0.1 * sin(q * PI);
        b.pitch = -0.2 * sin(q * PI);
        r.pair('wing', 0, 0, 1.5 * sin(seg(t, 0, 0.5) * PI * 0.75)).turn('legL', -0.2 * q).turn('legR', 0.9 * q).turn('shinR', 1.2 * q);
        face('smug', 0, 0);
        return;
      }
      if (t < 0.74) {
        // Holds it. Nods.
        r.pair('wing', 0, 0, 1.2).turn('legR', 0.7).turn('shinR', 1.1).turn('head', 0.2 * sin(seg(t, 0.52, 0.72) * PI), side * 0.3);
        if (t > 0.5) once('tap', () => cue('thump', 0.3));
        face('smug', 0, 0);
        return;
      }
      // The banana had a second half.
      const fall = inn(seg(t, 0.74, 0.86));
      b.pitch = 1.62 * fall;
      b.lay = 1;
      b.lift = 0.3 * arc(seg(t, 0.74, 0.86));
      r.pair('wing', 0, 0, 1.2 * (1 - fall)).pair('leg', 0.5 * sin(seg(t, 0.8, 1.05) * PI));
      face(t < 0.8 ? 'scared' : 'bored', t < 0.8 ? 1.8 : 0, 0);
      if (t >= 0.86) {
        once('slam', () => cue('slam', 1.2));
        const hit = exp(-(t - 0.86) * 13);
        b.tall = 1 - 0.24 * hit;
        b.wide = 1 + 0.4 * hit;
        r.turn('ribbonL', -1.3).turn('ribbonR', -1.3);
      }
      const rise = seg(t, 1.1, 1.3);
      b.pitch *= 1 - out(rise);
    },
  },
  land: {
    length: 1.05,
    play({ t, r, b, power, side, face, cue, once }) {
      // One knee, one wing, head down. Rooftops are for this.
      once('slam', () => cue('slam', Math.min(1.35, power + 0.3)));
      const down = 1 - seg(t, 0.62, 0.8);
      r.shift('hips', 0, -0.34 * down, 0).turn('hips', 0.55 * down, side * 0.3 * down).turn('legL', -1.55 * down).turn('shinL', 1.6 * down).turn('legR', 0.75 * down).turn('shinR', 1.0 * down);
      r.turn('wingR', -0.9 * down, 0, 0.2 * down).turn('wingL', 1.5 * down, 0, 0.8 * down).turn('head', t < 0.4 ? 0.5 : mix(0.5, -0.7, out(seg(t, 0.4, 0.55))) * down);
      r.turn('ribbonL', 1.1 * down).turn('ribbonR', 1.2 * down);
      b.tall = 1 - 0.12 * exp(-t * 14);
      face(t < 0.42 ? 'bored' : 'smug', 0, 0);
      // It was too hard a landing for that knee.
      if (t > 0.68) {
        const q = t - 0.68;
        b.roll = side * 0.3 * exp(-q * 5) * sin(q * 26);
        r.turn('legL', -0.9 * exp(-q * 5)).turn('shinL', 1.1 * exp(-q * 5));
        face('strain', 0.5, 0);
      }
    },
  },
  reel: {
    length: 0.95,
    play({ t, r, b, side, power, face, cue, once }) {
      // The head goes. The rest of him has chosen not to be involved.
      const e = Math.min(1.3, 0.7 + power);
      const snap = t < 0.05 ? t / 0.05 : t < 0.36 ? 1 : 1 - out(seg(t, 0.36, 0.7));
      r.turn('head', -0.2 * snap, side * 1.5 * snap * e, side * 0.35 * snap).turn('neck', 0, side * 0.4 * snap);
      r.turn('ribbonL', 1.4 * exp(-t * 3)).turn('ribbonR', 1.4 * exp(-t * 3));
      b.ahead = -0.3 * out(seg(t, 0, 0.16)) * (1 - seg(t, 0.5, 0.9));
      b.pitch = -0.26 * snap * e;
      r.turn('legR', 0.7 * snap).turn('shinR', 0.4 * snap);
      // Turns back slowly. You are now on a list.
      face(t < 0.14 ? 'ouch' : t < 0.4 ? 'dead' : 'angry', t < 0.14 ? 1.6 : 0, t < 0.14 ? 1 : 0);
      if (power > 0.8 && t > 0.2) once('s', () => cue('stars', 1));
    },
  },
  fly({ t, r, b, side, going }) {
    // A dart, turning about its own length, eyes front. It would be dignified if it were on purpose.
    const k = seg(t, 0, 0.1);
    b.pitch = (abs(going) < PI / 2 ? 1 : -1) * 1.35 * k;
    b.spin = side * t * 24;
    b.tall = 1 + 0.12 * k;
    r.pair('wing', 0.15, 0, -0.05 + 0.02 * cos(t * 40)).pair('leg', 0.1).turn('head', -0.4 * k);
    r.turn('ribbonL', 0.9 * k).turn('ribbonR', 0.9 * k).turn('ribbonL2', 0.7 * sin(t * 19)).turn('ribbonR2', 0.7 * sin(t * 19 + 1));
  },
  strike({ r, b, face }, s) {
    const w = out(s.wind);
    const live = s.through > 0;
    const thr = out(s.through);
    // Holds the finish. The finish is the point.
    const hold = s.rest < 0.55 ? 1 : 1 - out((s.rest - 0.55) / 0.45);
    b.tall = live ? 1 : 1 - 0.2 * w;
    b.spin = live ? mix(-1.7, s.id === 'bat' ? TAU + 0.9 : 1.1, thr) - (s.id === 'bat' ? TAU * seg(s.through, 0.99, 1) : 0) - (1 - hold) * 0.9 : -1.7 * w;
    if (live && s.through >= 1) b.spin = (s.id === 'bat' ? 0.9 : 1.1) * hold;
    b.ahead = live ? 0.46 * thr * hold : -0.12 * w;
    r.shift('hips', 0, live ? -0.2 * hold : -0.16 * w, 0).turn('legL', live ? -1.15 * hold : -0.4 * w).turn('shinL', live ? 0.9 * hold : 0.7 * w).turn('legR', live ? 0.95 * hold : 0.3 * w).turn('shinR', live ? 0.1 : 0.5 * w);
    r.turn('wingL', live ? 1.2 * hold : -0.4 * w, 0, live ? 0.7 * hold : 0.2 * w).turn('head', 0, live ? -0.8 * hold : 1.3 * w);
    r.turn('ribbonL', live ? 1.0 * hold : 0).turn('ribbonR', live ? 1.0 * hold : 0);
    face(live && s.rest > 0.1 ? 'bored' : 'angry', 0, 0);
  },
};
