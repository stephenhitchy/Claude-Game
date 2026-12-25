import type { Persona } from '../personas.ts';
import type { Repertoire } from '../stunts.ts';
import { arc, boing, inn, mix, out, seg, TAU } from '../ease.ts';

/** Big Tony. Everything he does, he does twice: once himself, and once the belly. */
const { sin, cos, max, min, abs, exp, PI } = Math;
const wobble = (t: number, k = 5, w = 22) => exp(-t * k) * sin(t * w);

export const tony: Persona = {
  tall: 1.72,
  thick: 0.52,
  sway: 1.3,
  grip: { y: 0.74, r: 0.9, size: 1.2 },
  stride: 0.78,
  hat: { bone: 'head', y: 1.71, z: 0.0, size: 0.8 },
  shades: { z: 0.07, size: 1.05 },
  face: { open: 0.68, brow: 0, tilt: 0.05 },
  acts: ['pat', 'chain', 'comb', 'laugh', 'point', 'pat'],
  every: 2.3,
  dangles: [
    { bone: 'belly', stiff: 95, damp: 3.2, pull: 0.62, limit: 0.42 },
    { bone: 'chain', stiff: 70, damp: 3, pull: 0.9, limit: 0.7 },
    { bone: 'medal', stiff: 60, damp: 2.4, pull: 1.5, limit: 1.2 },
    { bone: 'coatL', stiff: 80, damp: 5, pull: 0.9, limit: 0.7 },
    { bone: 'coatR', stiff: 80, damp: 5, pull: 0.9, limit: 0.7 },
    { bone: 'crest', stiff: 320, damp: 9, pull: 0.3, limit: 0.3 },
    { bone: 'tuftL', stiff: 180, damp: 6, pull: 0.5, limit: 0.5 },
    { bone: 'tuftR', stiff: 180, damp: 6, pull: 0.5, limit: 0.5 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    r.pair('wing', -0.06, 0, 0.2 + 0.02 * sin(t * 1.4)).pair('wing', 0, 0, 0).turn('wingL2', -0.25).turn('wingR2', -0.25);
    r.size('belly', 1 + 0.014 * sin(t * 1.5)).turn('head', -0.06, 0.05 * sin(t * 0.6));
    // The feet do all the work. The rest is freight.
    r.turn('legL', sin(step) * 1.25 * run).turn('legR', -sin(step) * 1.25 * run).turn('footL', max(0, -sin(step)) * 0.6 * run).turn('footR', max(0, sin(step)) * 0.6 * run);
    r.shift('belly', 0, -cos(step * 2 - 0.9) * 0.07 * run, 0).turn('belly', cos(step * 2 - 0.9) * 0.12 * run, 0, sin(step - 0.8) * 0.16 * run);
    r.turn('hips', 0.05 * run, sin(step) * 0.14 * run, sin(step) * 0.12 * run).turn('chest', 0, -sin(step) * 0.16 * run, -sin(step) * 0.08 * run);
    r.turn('wingL', -sin(step) * 0.7 * run, 0, 0.4 * run).turn('wingR', sin(step) * 0.7 * run, 0, -0.4 * run).turn('wingL2', -0.7 * run).turn('wingR2', -0.7 * run);
    switch (m.state) {
      case 'panicking':
        r.pair('wing', -0.4, 0, 1.6 + sin(t * 29) * 0.4).turn('belly', 0, 0, sin(t * 21) * 0.3);
        break;
      case 'doomed':
        r.pair('wing', -0.9, 0, 0.6).turn('head', -0.25);
        break;
      case 'celebrating':
        r.pair('wing', 0, 0, 2.2 + sin(t * 9) * 0.3).turn('hips', 0, sin(t * 4.5) * 0.7, sin(t * 9) * 0.16).shift('belly', 0, sin(t * 18) * 0.07, 0).turn('head', -0.3);
        break;
      case 'taunting':
        // Presents the belly.
        r.turn('spine', -0.34).shift('belly', 0, sin(t * 21) * 0.09, 0.06).pair('wing', -0.3, 0, 1.2).turn('wingL2', -1.1).turn('wingR2', -1.1).turn('head', -0.2, sin(t * 6) * 0.2);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'pat') r.turn('wingR', -0.95 * k, 0, 0.75 * k).turn('wingR2', -0.9 * k + abs(sin(m.actT * 7)) * 0.35 * k).shift('belly', 0, -wobble((m.actT * 2.23) % 1, 5, 26) * 0.06 * k, 0).turn('head', 0.2 * k);
    if (m.act === 'chain') r.turn('wingL', -1.35 * k, 0, -0.55 * k).turn('wingL2', -1.5 * k, 0, sin(m.actT * 15) * 0.14 * k).turn('medal', -0.5 * k, sin(m.actT * 15) * 0.5 * k).turn('head', 0.34 * k, 0.14 * k);
    if (m.act === 'comb') r.turn('wingR', -2.6 * k, 0, 0.2 * k).turn('wingR2', -0.9 * k + sin(m.actT * 5) * 0.4 * k).turn('head', -0.14 * k, sin(m.actT * 5) * 0.12 * k);
    if (m.act === 'laugh') r.turn('head', -0.35 * k).turn('jaw', (0.5 + 0.4 * sin(m.actT * 24)) * k).shift('belly', 0, sin(m.actT * 24) * 0.045 * k, 0).shift('chest', 0, sin(m.actT * 24 + 1) * 0.02 * k, 0).pair('wing', -0.7 * k, 0, -0.2 * k);
    if (m.act === 'point') r.turn('wingR', -1.6 * k, 0.3 * k, 0).turn('wingR2', 0.2 * k + abs(sin(m.actT * 6)) * 0.16 * k).turn('head', 0, -0.2 * k, 0.1 * k).turn('jaw', 0.3 * k * abs(sin(m.actT * 9)));
  },
};

export const tonyMoves: Repertoire = {
  tumble: 0.75,
  gait({ t, b, r }, { run, step, state, age }) {
    b.lift = 0.06 * run * abs(cos(step));
    b.tall = 1 - 0.07 * run * cos(step * 2);
    b.wide = 1 + 0.045 * run * cos(step * 2);
    if (state === 'sprinting') {
      // Past a certain speed it is no longer up to him.
      const k = min(1, age * 1.4);
      b.pitch = 0.2 * k;
      b.roll = 0.13 * k * sin(t * 13);
      r.pair('wing', 0, 0, 1.4 * k + sin(t * 26) * 0.5 * k);
    }
    if (state === 'dashing') {
      b.pitch = TAU * min(1, age / 0.2);
      b.tall = 0.86;
      r.size('head', 0.9).pair('wing', 0, 0, -0.3);
    }
  },
  slip: {
    length: 1.25,
    play({ t, r, b, side, face, cue, once }) {
      // It takes a while for all of him to leave the ground.
      const go = out(seg(t, 0, 0.18));
      const up = out(seg(t, 0.14, 0.36));
      const drop = inn(seg(t, 0.44, 0.58));
      b.pitch = -1.62 * go;
      b.lift = 0.95 * up * (1 - drop);
      b.lay = 1;
      r.turn('legL', -1.4 * go + sin(t * 44) * 0.6 * (1 - drop)).turn('legR', -1.4 * go - sin(t * 44) * 0.6 * (1 - drop));
      r.pair('wing', 0, 0, 1.7 + sin(t * 32) * 0.5 * (1 - drop)).shift('belly', 0, 0, 0.22 * up * (1 - drop) - 0.18 * drop);
      face(t < 0.5 ? 'scared' : 'ouch', 1.4, 1);
      if (t >= 0.58) {
        once('slam', () => cue('slam', 1.45));
        const q = t - 0.58;
        // First the floor, then the belly, arriving separately.
        const hit = exp(-q * 12);
        b.tall = 1 - 0.34 * hit;
        b.wide = 1 + 0.3 * hit;
        r.shift('belly', 0, 0.16 * wobble(q, 3.4, 24), 0.24 * wobble(q, 3.4, 24)).size('belly', 1 + 0.14 * wobble(q, 3.6, 24));
        b.roll = side * 0.5 * wobble(q, 3, 11);
        b.lift = 0.16 * arc(seg(t, 0.62, 0.8));
        if (t > 0.8) once('t', () => cue('thump', 0.7));
        face('dizzy', 0.5, 0.8);
        const rise = seg(t, 0.98, 1.25);
        b.pitch *= 1 - boing(rise, 2.4);
      }
    },
  },
  land: {
    length: 1.2,
    play({ t, r, b, power, side, going, face, cue, once }) {
      // Lands on the belly. Rocks on it. Considers staying.
      const p = min(1.45, power + 0.35);
      once('slam', () => cue('slam', p));
      const front = abs(going) < PI / 2 ? 1 : -1;
      b.pitch = front * (1.5 + 0.5 * wobble(t, 2.6, 13));
      b.lay = 1;
      const hit = exp(-t * 10);
      b.tall = 1 - 0.3 * hit;
      b.wide = 1 + 0.34 * hit;
      b.lift = 0.34 * p * arc(seg(t, 0.06, 0.34)) + 0.1 * arc(seg(t, 0.34, 0.5));
      if (t > 0.34) once('t', () => cue('thump', 0.9));
      r.pair('leg', front * 1.1 + sin(t * 30) * 0.7).pair('wing', 0, 0, 1.6 + sin(t * 27) * 0.4).shift('belly', 0, 0, 0.2 * wobble(t, 3, 24)).turn('head', -0.7 * front);
      face(t < 0.4 ? 'ouch' : 'strain', 0.9, 0.9);
      const rise = seg(t, 0.86, 1.2);
      b.pitch *= 1 - boing(rise, 2);
      b.roll = side * 0.3 * sin(rise * PI);
    },
  },
  reel: {
    length: 0.95,
    play({ t, r, b, side, power, face, cue, once }) {
      // A slow-motion punch in the gut. Ripples start at the medal and go out.
      const e = min(1.4, 0.7 + power);
      const w = wobble(t, 3, 27) * e;
      b.tall = 1 + 0.12 * w;
      b.wide = 1 - 0.16 * w;
      b.pitch = -0.36 * sin(seg(t, 0, 0.55) * PI) * e;
      b.roll = side * 0.3 * wobble(t, 3, 12) * e;
      r.shift('belly', side * 0.12 * wobble(t, 2.6, 19) * e, 0.12 * w, 0.2 * w).size('belly', 1 + 0.2 * w).turn('belly', 0, side * 0.5 * wobble(t, 2.6, 19));
      r.turn('head', 0, side * 0.9 * exp(-t * 4), side * 0.6 * wobble(t, 3, 15)).turn('jaw', 0.8 * exp(-t * 3)).pair('wing', 0, 0, 1.3 * exp(-t * 3));
      face('ouch', 1.2 * exp(-t * 4), 1);
      if (t > 0.14) once('s', () => cue('stars', 1));
    },
  },
  fly({ t, r, b }) {
    // Like a bus that has been thrown.
    r.pair('wing', 0, 0, 1.7 + sin(t * 36) * 0.7).turn('legL', sin(t * 40) * 1.3).turn('legR', -sin(t * 40) * 1.3);
    r.shift('belly', 0, 0.12 * sin(t * 19), 0.1 * cos(t * 19)).size('belly', 1.08 + 0.1 * sin(t * 19));
    b.tall = 1 - 0.08 * sin(t * 19);
    b.wide = 1 + 0.08 * sin(t * 19);
  },
  strike({ r, b, face }, s) {
    const w = out(s.wind);
    const live = s.through > 0;
    const thr = out(s.through);
    const back = 1 - out(s.rest);
    // Belly goes back. Belly comes through. The weapon is a formality.
    const g = live ? mix(-0.24, 0.42, thr) * back : -0.24 * w;
    r.shift('belly', 0, 0, g).size('belly', live ? 1 + 0.2 * thr * back : 1 - 0.1 * w).turn('spine', live ? -0.4 * thr * back : 0.2 * w);
    b.spin = live ? mix(-1.1, 1.3, thr) * back : -1.1 * w;
    b.ahead = live ? 0.3 * thr * back : -0.14 * w;
    b.lift = live ? 0.1 * arc(s.through) : 0;
    b.wide = live ? 1 + 0.1 * back : 1 - 0.05 * w;
    r.turn('legL', live ? -0.8 * thr * back : 0.4 * w).turn('legR', live ? 0.7 * thr * back : -0.3 * w);
    if (s.id === 'wing') r.size('wingR', live ? 1 + 0.9 * back : 1);
    face('angry', 0.2 * w, live ? back : 0.3 * w);
  },
};
