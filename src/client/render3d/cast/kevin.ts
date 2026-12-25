import type { Persona } from '../personas.ts';
import type { Repertoire } from '../stunts.ts';
import { arc, boing, out, seg, TAU } from '../ease.ts';

/** Kevin. News reaches him late, and then all of it reaches him at once. */
const { sin, cos, max, min, abs, exp, floor, PI } = Math;
/** Holds a value, then snaps to another one. Nothing about Kevin eases. */
const jerk = (t: number, rate: number, seed = 0) => sin(floor(t * rate) * 12.9898 + seed * 78.233);

export const kevin: Persona = {
  tall: 1.82,
  thick: 0.4,
  sway: 1.5,
  grip: { y: 0.66, r: 0.76, size: 1.05 },
  stride: 0.9,
  hat: { bone: 'head', y: 1.79, z: 0.15, size: 0.78 },
  shades: { z: 0.06, size: 1.05 },
  face: { open: 1.05, brow: 0.012, tilt: -0.05 },
  acts: ['stare', 'twitch', 'owlspin', 'forget', 'chase', 'honk'],
  every: 1.7,
  dangles: [
    // A neck that was not consulted about the head.
    { bone: 'neck', stiff: 60, damp: 2.4, pull: 0.55, limit: 0.5 },
    { bone: 'neck2', stiff: 44, damp: 1.9, pull: 0.8, limit: 0.7 },
    { bone: 'ring', stiff: 46, damp: 2.2, pull: 1.1, limit: 0.5 },
    { bone: 'tongue', stiff: 60, damp: 2, pull: 2, limit: 1.4 },
    { bone: 'tuftL', stiff: 120, damp: 3, pull: 1.1, limit: 0.9 },
    { bone: 'tuftR', stiff: 90, damp: 2.4, pull: 1.3, limit: 1.1 },
    { bone: 'crest', stiff: 200, damp: 3, pull: 1, limit: 0.9 },
    { bone: 'tail', stiff: 140, damp: 4, pull: 0.8, limit: 0.7 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    r.pair('wing', 0, 0, 0.1).turn('head', 0.05 * jerk(t, 0.9), 0.35 * jerk(t, 0.7, 1) * (1 - run), 0.3 * jerk(t, 0.55, 2)).turn('wingR2', -0.5 + 0.2 * jerk(t, 1.3, 3));
    r.turn('tongue', 0.15 * sin(t * 2.2), 0, 0.3 * sin(t * 1.4));
    // Each leg has its own idea of the stride. One wing is on strike.
    r.turn('legL', sin(step) * 1.5 * run - 0.2 * run).turn('legR', sin(step * 1.5 + 1.1) * 0.75 * run, 0, -0.4 * run * max(0, sin(step)));
    r.turn('footL', max(0, -sin(step)) * 1.1 * run);
    r.turn('hips', 0.14 * run, sin(step * 0.5) * 0.45 * run, sin(step) * 0.26 * run).turn('chest', 0, -0.4 * sin(step * 0.5) * run);
    r.turn('wingL', -2.7 * run, 0, 0.35 * run + sin(step * 2) * 0.4 * run).turn('wingR', 0.7 * run, 0, -0.1 * run).turn('head', -0.2 * run, 0, sin(step * 0.75) * 0.5 * run);
    r.turn('neck', 0.22 * run + 0.06 * sin(t * 1.3), 0, 0.12 * sin(t * 0.9) + 0.3 * sin(step * 0.75 - 0.5) * run).turn('neck2', -0.3 * run * sin(step), 0, -0.1 * sin(t * 0.9 - 0.8) + 0.35 * sin(step * 0.75 - 1.4) * run);
    r.shift('ring', 0, 0.05 * sin(step * 2) * run, 0).turn('ring', 0, t * 0.9 * run, 0.18 * sin(step) * run);
    switch (m.state) {
      case 'panicking':
      case 'doomed':
        // Has not noticed.
        r.turn('head', 0, 0.4, 0.3).shift('hips', 0, 0, 0);
        break;
      case 'celebrating':
        r.turn('hips', 0, t * 9).turn('head', 0, -t * 15).pair('wing', 0, 0, 1.5 + 0.9 * jerk(t, 11)).shift('hips', 0, 0.2 * abs(sin(t * 8)), 0);
        break;
      case 'taunting':
        r.turn('head', 0, t * 14).turn('wingL', -2.6).turn('legR', -1.1, 0, -0.3).turn('ring', 0, -t * 10).shift('ring', 0, 0.12 * sin(t * 9), 0);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'stare') r.turn('neck', 0, 0, 0.35 * k).turn('neck2', 0, 0, 0.4 * k);
    if (m.act === 'stare') r.turn('head', 0, 0.6 * k, 1.1 * k);
    if (m.act === 'twitch') r.turn('head', 0, jerk(t, 14, 4) * 0.5 * k, jerk(t, 14, 5) * 0.4 * k).turn('wingL', 0, 0, max(0, jerk(t, 12, 6)) * 1.2 * k).turn('legR', max(0, jerk(t, 9, 7)) * -0.8 * k);
    if (m.act === 'owlspin') r.turn('head', 0, TAU * 2 * seg(m.actT, 0.2, 1.4));
    if (m.act === 'forget') r.turn('wingL', -1.7 * k, 0, 0.2 * k).turn('head', 0.3 * k, 0.6 * k * sin(m.actT * 2), -0.4 * k);
    if (m.act === 'chase') r.turn('hips', 0, 0.9 * k * jerk(t, 2.4, 8)).turn('head', 0.2 * k, 1.5 * k, 0).turn('tail', 0, 0.7 * k * sin(t * 20));
    if (m.act === 'honk') r.turn('jaw', k * (sin(m.actT * 10) > 0.2 ? 1.1 : 0)).turn('head', -0.35 * k * max(0, sin(m.actT * 10))).size('ring', 1 + 0.12 * k * max(0, sin(m.actT * 10)));
  },
};

export const kevinMoves: Repertoire = {
  tumble: 1.2,
  gait({ t, b }, { run, step, state, age }) {
    b.lift = 0.12 * run * max(0, sin(step * 1.5));
    b.roll = 0.14 * run * sin(step * 0.75);
    if (state === 'sprinting') {
      // Sideways, like a crab that has heard some news.
      b.spin = 0.75 * sin(t * 1.7);
      b.pitch = 0.2;
    }
    if (state === 'dashing') {
      b.roll = TAU * min(1, age / 0.2);
      b.lift = 0.2;
    }
  },
  slip: {
    length: 1.2,
    play({ t, r, b, side, face, cue, once }) {
      // The legs leave. Kevin stays exactly where he is and looks at you.
      if (t < 0.3) {
        const q = seg(t, 0, 0.1);
        r.turn('legL', -1.5 * q).turn('legR', 1.5 * q).turn('head', 0, 0.3 * side, 0.4 * side * q).shift('ring', 0, 0.02 * sin(t * 50), 0);
        b.lift = 0.12 * q;
        face('bored', 0.5, 0);
        return;
      }
      // Then the information arrives.
      const go = seg(t, 0.3, 0.74);
      b.lift = 1.0 * arc(seg(t, 0.3, 0.76));
      b.pitch = TAU * out(go) * 1.25;
      b.roll = side * 0.9 * sin(go * PI);
      r.pair('wing', 0, 0, 1.6 + 1.0 * jerk(t, 30)).turn('legL', 1.6 * jerk(t, 28, 1)).turn('legR', 1.6 * jerk(t, 28, 2)).turn('head', 0, t * 30);
      face('scared', 2, 1.2);
      if (t >= 0.75) {
        once('slam', () => cue('slam', 1.1));
        const q = t - 0.75;
        // Lands on the ring, which has opinions about that.
        b.pitch = PI / 2;
        b.lay = 0.75;
        b.roll = 0;
        b.lift = 0.42 * arc(seg(t, 0.77, 0.95)) + 0.16 * arc(seg(t, 0.95, 1.07));
        b.tall = 1 - 0.24 * exp(-q * 12);
        r.size('ring', 1 + 0.35 * exp(-q * 8) * abs(cos(q * 20))).turn('head', -0.8, 0.5 * side, 0.7 * side).pair('leg', 0.6 * jerk(t, 20, 3)).pair('wing', 0, 0, 1.5);
        if (t > 0.95) once('t', () => cue('thump', 0.5));
        face('happy', 0.4, 0.5);
        b.pitch *= 1 - boing(seg(t, 1.05, 1.2), 1.5);
      }
    },
  },
  land: {
    length: 1.15,
    play({ t, r, b, power, side, face, cue, once }) {
      // Head first, like a lawn dart. Stays planted. Legs run anyway.
      const p = min(1.4, power + 0.3);
      once('slam', () => cue('slam', p));
      if (t < 0.7) {
        b.pitch = PI + 0.22 * exp(-t * 4) * sin(t * 34);
        b.roll = side * 0.16 * exp(-t * 3) * sin(t * 27);
        b.lift = -0.16;
        b.tall = 1 - 0.3 * exp(-t * 12);
        r.turn('legL', sin(t * 38) * 1.2).turn('legR', -sin(t * 38) * 1.2).pair('wing', 0, 0, 0.7 + 0.2 * jerk(t, 14)).shift('ring', 0, 0.3 * exp(-t * 6) * abs(sin(t * 20)) + 0.12, 0);
        r.turn('neck', 0, 0, 0.6 * exp(-t * 4) * sin(t * 30)).turn('neck2', 0, 0, -0.8 * exp(-t * 4) * sin(t * 30));
        face('normal', 0.6, 0);
        return;
      }
      const q = seg(t, 0.7, 0.98);
      if (t > 0.72) once('pop', () => cue('poof', 0.8));
      b.pitch = PI + PI * out(q);
      b.lift = 0.6 * arc(q);
      if (t > 0.98) once('t', () => cue('thump', 0.5));
      b.tall = 1 - 0.25 * exp(-max(0, t - 0.98) * 14) * (t > 0.98 ? 1 : 0);
      r.pair('wing', 0, 0, 1.8 * (1 - q)).turn('head', 0, side * TAU * q);
      face('happy', 0.8, 0.8);
    },
  },
  reel: {
    length: 1.0,
    play({ t, r, b, side, power, face, cue, once }) {
      // Hit now. Hurts later.
      const e = min(1.4, 0.7 + power);
      if (t < 0.34) {
        b.roll = side * 0.1 * exp(-t * 9) * sin(t * 40);
        r.turn('head', 0, 0, 0.25 * side);
        face('normal', 0.3, 0);
        return;
      }
      const q = t - 0.34;
      once('late', () => cue('stars', 1));
      const s = exp(-q * 3.2);
      b.lift = 0.6 * e * arc(seg(t, 0.34, 0.62));
      b.spin = side * TAU * out(seg(t, 0.34, 0.76));
      b.tall = 1 + 0.35 * s * sin(q * 26);
      b.wide = 1 - 0.18 * s * sin(q * 26);
      r.turn('neck', 0.9 * s * sin(q * 17), 0, 0.9 * s * cos(q * 17)).turn('neck2', 1.0 * s * sin(q * 17 - 1), 0, 1.0 * s * cos(q * 17 - 1));
      r.turn('head', 0, -side * 14 * out(seg(t, 0.34, 0.9)), 0.4 * s * sin(q * 33)).pair('wing', 0, 0, 2.3 * s).turn('tongue', -1.2 * s).turn('legL', 1.2 * s * sin(q * 40)).turn('legR', -1.2 * s * sin(q * 40)).size('eyeL', 1 + 0.5 * s).size('eyeR', 1 + 1.1 * s);
      face('scared', 2 * s, 1.3 * s);
    },
  },
  fly({ t, r, b, side }) {
    // Swimming. It is what the ring is for.
    b.pitch = 1.25;
    b.roll = side * t * 6;
    r.turn('wingL', -2.4 + 1.3 * sin(t * 17), 0, 0.5).turn('wingR', -2.4 - 1.3 * sin(t * 17), 0, -0.5).turn('legL', 0.8 * sin(t * 34)).turn('legR', -0.8 * sin(t * 34)).turn('head', -0.9, 0.6 * sin(t * 8));
    r.turn('neck', -0.5, 0, 0.5 * sin(t * 13)).turn('neck2', -0.5, 0, 0.6 * sin(t * 13 - 1.2));
    r.turn('ring', 0, t * 18).size('ring', 1.1);
  },
  strike({ t, r, b, side, face }, s) {
    const live = s.through > 0;
    const w = out(s.wind);
    const thr = out(s.through);
    const back = 1 - out(s.rest);
    // Winds up the wrong way, then goes round one time more than anybody asked for.
    b.spin = live ? -1.2 * side * back + TAU * side * thr * (s.rest > 0 ? 0 : 1) : -1.2 * side * w;
    b.lift = live ? 0.22 * arc(s.through) : 0.1 * w;
    b.roll = live ? -0.4 * back : 0.4 * w;
    b.pitch = live ? 0.24 * back : -0.2 * w;
    r.turn('legR', live ? 1.3 * back : 0, 0, live ? -0.5 * back : 0).turn('head', live ? 0 : 0.2 * w, live ? 2.6 * back : 1.8 * w, 0).turn('wingL', -2.5 * w, 0, 0.8 * jerk(t, 18));
    r.shift('ring', 0, live ? 0.22 * back : 0, 0);
    // Looking at something else entirely.
    face(live ? 'happy' : 'normal', live ? 0.7 : 0, live ? 1 : 0);
  },
};
