import type { Persona } from '../personas.ts';
import type { Rig } from '../rig.ts';
import type { Repertoire } from '../stunts.ts';
import { arc, boing, mix, out, seg, TAU } from '../ease.ts';

/**
 * Pablo. Two performances at once: the suit, which always arrives second, and
 * the pigeon inside it, who would like everybody to stay calm.
 */
const { sin, cos, max, min, abs, exp, floor, PI } = Math;
/** A pigeon holds its head still and lets the body catch up, then moves it all at once. */
const peck = (step: number) => {
  const k = (((step / PI) % 1) + 1) % 1;
  return k < 0.22 ? k / 0.22 : 1 - (k - 0.22) / 0.78;
};

export const pablo: Persona = {
  tall: 1.62,
  thick: 0.38,
  sway: 1.1,
  grip: { y: 0.64, r: 0.8, size: 1 },
  stride: 0.72,
  hat: { bone: 'hood', y: 1.55, z: -0.03, size: 0.88 },
  shades: { z: 0.05, size: 0.62 },
  face: { open: 0.95, brow: 0.006, tilt: -0.14 },
  acts: ['check', 'straighten', 'peck', 'hide', 'hoo', 'check'],
  every: 2.0,
  dangles: [
    { bone: 'hood', stiff: 58, damp: 3.2, pull: 0.85, limit: 0.5 },
    { bone: 'tuftL', stiff: 70, damp: 3, pull: 0.9, limit: 0.8 },
    { bone: 'tuftR', stiff: 50, damp: 2.4, pull: 1.3, limit: 1.1 },
    { bone: 'tie', stiff: 90, damp: 3, pull: 1.2, limit: 0.9 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    // Eyes everywhere. The hood follows when it gets the message.
    const glance = 0.55 * sin(floor(t * 0.9) * 7.7) * (1 - run);
    const late = 0.55 * sin(floor(t * 0.9 - 0.35) * 7.7) * (1 - run);
    r.turn('head', 0, glance).turn('hood', 0, late * 0.5).pair('wing', 0, 0, -0.16 + 0.03 * sin(t * 2.6)).size('spine', 1 + 0.014 * sin(t * 3.4));
    const p = peck(step);
    r.shift('head', 0, 0, (p * 0.17 - 0.05) * run).shift('hood', 0, 0.03 * run * abs(sin(step)), -0.05 * run).turn('hood', -0.16 * run - 0.12 * run * p, 0, 0.14 * sin(step - 0.9) * run);
    r.turn('legL', sin(step) * 1.2 * run).turn('legR', -sin(step) * 1.2 * run).turn('footL', max(0, -sin(step)) * 0.8 * run).turn('footR', max(0, sin(step)) * 0.8 * run);
    r.turn('hips', 0.12 * run, sin(step) * 0.16 * run, sin(step) * 0.17 * run).pair('wing', 0.2 * run, 0, 0.5 * run + 0.2 * sin(step * 2) * run).turn('tail', -0.2 * run + 0.25 * cos(step * 2) * run);
    switch (m.state) {
      case 'panicking':
      case 'doomed':
        // Goes in. Nobody home. Just an owl.
        r.shift('head', 0, -0.13, -0.16).turn('hood', 0.3 + sin(t * 50) * 0.04, sin(t * 23) * 0.2).pair('wing', -0.7, 0, -0.1);
        break;
      case 'celebrating':
        r.pair('wing', 0, 0, 1.5 + sin(t * 30) * 0.7).shift('hips', 0, abs(sin(t * 8)) * 0.22, 0).turn('hood', 0, t * 7 % TAU).shift('head', 0, 0.02, 0.08);
        break;
      case 'taunting':
        // Hoo. Very convincing.
        r.pair('wing', 0, 0, 1.5).turn('hood', 0, (sin(t * 5) > 0 ? 1 : -1) * 1.4).shift('head', 0, 0, 0.1).turn('jaw', sin(t * 10) > 0 ? 0.8 : 0);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'check') r.turn('head', 0, 0.85 * k * (sin(m.actT * 5) > 0 ? 1 : -1)).shift('head', 0, 0, 0.09 * k).turn('spine', 0.14 * k);
    if (m.act === 'straighten') r.pair('wing', -2.5 * k, 0, 0.2 * k).turn('hood', 0, 0.5 * k * sin(m.actT * 6), 0.16 * k * sin(m.actT * 9));
    if (m.act === 'peck') r.turn('spine', 0.75 * k).turn('hips', 0.4 * k).shift('head', 0, 0, 0.16 * k * abs(sin(m.actT * 9))).turn('head', 0.3 * k * abs(sin(m.actT * 9))).turn('tail', -0.6 * k);
    if (m.act === 'hide') r.shift('head', 0, -0.13 * k, -0.17 * k).turn('hood', 0.2 * k);
    if (m.act === 'hoo') r.shift('head', 0, 0.01, 0.08 * k).turn('jaw', 0.9 * k * (sin(m.actT * 6) > 0 ? 1 : 0)).pair('wing', 0, 0, 0.8 * k).turn('hood', -0.2 * k);
  },
};

/** The hood facing the wrong way. The pigeon breathes in so as not to show. */
const twist = (r: Rig, yaw: number, x = 0, z = 0) => r.turn('hood', x, yaw, z).shift('head', 0, -0.02 * (1 - cos(yaw)), -0.075 * (1 - cos(yaw)));
export const pabloMoves: Repertoire = {
  tumble: 1.0,
  gait({ t, b, r }, { run, step, state, age }) {
    b.lift = 0.05 * run * abs(cos(step));
    if (state === 'sprinting') {
      // Forgets himself. Wings go like a pigeon's. Remembers.
      const real = sin(t * 2.3) > 0;
      b.lift += real ? 0.16 + 0.05 * sin(t * 40) : 0;
      b.pitch = 0.28;
      if (real) r.pair('wing', 0, 0, 1.3 + sin(t * 44) * 0.9);
    }
    if (state === 'dashing') {
      b.pitch = 0.6;
      b.lift = 0.25 * arc(min(1, age / 0.22));
      r.pair('wing', 0, 0, 1.4 + sin(age * 60) * 1.0);
    }
  },
  slip: {
    length: 1.25,
    play({ t, r, b, side, face, cue, once }) {
      // The pigeon goes up. The suit goes round. They meet on the ground.
      const q = out(seg(t, 0, 0.55));
      b.spin = side * TAU * 1.5 * q;
      b.lift = 0.8 * arc(seg(t, 0.02, 0.56));
      b.pitch = -1.55 * seg(t, 0.12, 0.5);
      twist(r, -side * PI * 3 * q).shift('hood', 0, 0.26 * arc(seg(t, 0.05, 0.6)), 0).pair('wing', 0, 0, 1.4 + sin(t * 46) * 1.1).turn('legL', -1.2 * q + sin(t * 40) * 0.5).turn('legR', -1.2 * q - sin(t * 40) * 0.5);
      face('scared', 1.8, 1.2);
      if (t >= 0.56) {
        once('slam', () => cue('slam', 1.1));
        const h = t - 0.56;
        b.lay = 1;
        b.pitch = -1.55;
        b.spin = side * PI;
        b.lift = 0.22 * arc(seg(t, 0.58, 0.76));
        b.tall = 1 - 0.28 * exp(-h * 12);
        b.wide = 1 + 0.24 * exp(-h * 12);
        // Head on backwards. Nobody saw.
        const fix = boing(seg(t, 0.88, 1.06), 2.2);
        twist(r, side * PI * (1 - fix)).shift('hood', 0, 0.12 * exp(-h * 8), 0).pair('wing', t > 0.8 ? -2.4 : 0, 0, t > 0.8 ? 0.2 : 1.6);
        if (t > 0.6) once('f', () => cue('poof', 0.6));
        face(t < 0.8 ? 'ouch' : 'scared', 0.8, 0.4);
        const rise = out(seg(t, 1.06, 1.25));
        b.pitch *= 1 - rise;
        b.spin = mix(side * PI, side * TAU, rise);
      }
    },
  },
  land: {
    length: 1.15,
    play({ t, r, b, power, side, face, cue, once }) {
      // The suit comes down over him like a dropped tent.
      once('slam', () => cue('slam', min(1.3, power + 0.3)));
      const down = 1 - boing(seg(t, 0.72, 0.98), 1.6);
      b.tall = 1 - 0.46 * down * (1 - 0.3 * exp(-t * 9) * cos(t * 34));
      b.wide = 1 + 0.3 * down;
      r.shift('hood', 0, -0.2 * down + 0.4 * arc(seg(t, 0, 0.26)), 0.04 * down).turn('hood', 0.34 * down, side * 0.6 * down, side * 0.2 * down * sin(t * 21)).shift('head', 0, -0.05 * down, -0.12 * down).pair('wing', 0, 0, 1.3 * down).pair('leg', 0, 0, 0.9 * down);
      // Something is moving about in there.
      if (t > 0.3 && t < 0.72) r.shift('spine', 0.05 * sin(t * 40), 0.04 * sin(t * 53), 0).turn('chest', 0, 0.3 * sin(t * 31), 0.2 * sin(t * 37));
      if (t > 0.72) once('out', () => cue('poof', 0.7));
      if (t > 0.72) r.shift('head', 0, 0.02, 0.14 * (1 - seg(t, 0.95, 1.15)));
      face(t < 0.3 ? 'ouch' : 'scared', 1, t > 0.72 ? 1 : 0.2);
    },
  },
  reel: {
    length: 0.95,
    play({ t, r, b, side, power, face, cue, once }) {
      // The big head goes round. The small one goes 'oh no'.
      const e = min(1.4, 0.7 + power);
      const spin = out(seg(t, 0, 0.5));
      twist(r, side * (TAU + PI) * spin * (t < 0.62 ? 1 : 0) + (t >= 0.62 ? side * PI * (1 - boing(seg(t, 0.62, 0.86), 2)) : 0), -0.2 * exp(-t * 5)).shift('hood', 0, 0.24 * e * arc(seg(t, 0, 0.3)), 0);
      b.pitch = -0.4 * e * exp(-t * 4);
      b.roll = side * 0.35 * e * exp(-t * 3) * cos(t * 15);
      b.lift = 0.2 * e * arc(seg(t, 0, 0.24));
      r.pair('wing', 0, 0, 1.6 * exp(-t * 2.4) + 0.4 * sin(t * 40) * exp(-t * 3)).turn('jaw', 1.1 * exp(-t * 3)).turn('tie', 0, 0, 5 * t * exp(-t * 2));
      if (t > 0.1) once('s', () => cue('stars', 1));
      if (t < 0.02) once('p', () => cue('poof', 0.7));
      face('scared', 1.7 * exp(-t * 2.5), 1);
    },
  },
  fly({ t, r, b, going }) {
    // He can actually fly. This is the worst possible time to be asked about it.
    b.pitch = (abs(going) < PI / 2 ? 1 : -1) * 0.5;
    r.pair('wing', 0, 0, 1.2 + sin(t * 58) * 1.3).pair('leg', 0.9).turn('hood', -0.7, 0, 0.3 * sin(t * 16)).shift('hood', 0, 0.12, -0.12).shift('head', 0, 0.02, 0.14).turn('tail', 0.6);
    b.tall = 1.08;
  },
  strike({ t, r, b, face }, s) {
    const live = s.through > 0;
    const w = out(s.wind);
    const thr = out(s.through);
    const back = 1 - out(s.rest);
    // Eyes shut. Swings with everything. Is swung by it.
    b.spin = live ? mix(-1.3, 1.9, thr) * back : -1.3 * w;
    b.lift = live ? 0.2 * arc(s.through) : 0.05 * w;
    b.roll = live ? -0.32 * thr * back : 0.2 * w;
    b.pitch = live ? 0.3 * thr * back : -0.24 * w;
    b.ahead = live ? 0.24 * thr * back : 0;
    r.turn('hood', live ? 0.3 * back : -0.3 * w, live ? -1.5 * thr * back : 0.8 * w).shift('head', 0, live ? 0 : -0.06 * w, live ? 0.1 * back : -0.1 * w).turn('legL', live ? -1.0 * back : 0).turn('legR', live ? 0.9 * back : 0).turn('wingL', 0, 0, live ? 1.7 * back : 0.4 * w + 0.1 * sin(t * 50));
    face(live ? 'ouch' : 'strain', 0, live ? 1.1 * back : 0.2);
  },
};
