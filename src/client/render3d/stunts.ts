import type { BirdId } from '../../shared/looks.ts';
import type { WeaponId } from '../../shared/sim/chaos/weapons.ts';
import type { Mood } from '../render/owl.ts';
import { kevinMoves } from './cast/kevin.ts';
import { pabloMoves } from './cast/pablo.ts';
import { tonyMoves } from './cast/tony.ts';
import { vexMoves } from './cast/vex.ts';
import { win98Moves } from './cast/win98.ts';
import { arc, boing, inn, mix, out, seg, TAU } from './ease.ts';
import type { Rig } from './rig.ts';

/**
 * Big moments, performed on the live owl: slipping, flying, landing, getting
 * walloped and swinging back. Everyone does each of them differently, and that
 * is the point of this file.
 *
 * The body may leap, fold and spin as much as it likes around the spot where
 * the simulation says the owl is. The ring, the shadow and the hitbox stay
 * put, and control comes back exactly when the rules say it does: a stunt
 * that is still going when its owner wants to move is cut short.
 */
const { sin, cos, min, max, abs, PI, exp } = Math;
/** What a stunt does to the body as a whole. Added up, then applied by the actor about the owl's middle. */
export interface Body {
  /** Tiles off the ground, on top of whatever the simulation says. */
  lift: number;
  /** Radians. Pitch nods forward, roll tips to its left, spin turns on the spot. */
  pitch: number;
  roll: number;
  spin: number;
  /** Scale, up and sideways. */
  tall: number;
  wide: number;
  /** Tiles forward and left. */
  ahead: number;
  left: number;
  /** 0 to 1: rest on the ground when tipped over, not on an invisible stand. */
  lay: number;
  limp: number;
}
export const stillBody = (): Body => ({ lift: 0, pitch: 0, roll: 0, spin: 0, tall: 1, wide: 1, ahead: 0, left: 0, lay: 0, limp: 0 });

/** Things for the stage to put on screen where the owl is. */
export type CueKind = 'slam' | 'thump' | 'skid' | 'stars' | 'papers' | 'sweat' | 'poof' | 'flap';
export interface Moment {
  t: number;
  dt: number;
  r: Rig;
  b: Body;
  /** How hard, 0 to about 1.5. */
  power: number;
  /** 1 or -1, so two in a row do not match. */
  side: number;
  /** Which way it is travelling, seen from its own front: 0 ahead, PI backward. */
  going: number;
  calm: boolean;
  face(m: Mood, wide?: number, jaw?: number): void;
  cue(k: CueKind, n?: number): void;
  once(name: string, fn: () => void): void;
}
export interface Stunt {
  length: number;
  play(m: Moment): void;
}
export interface Strike {
  id: WeaponId;
  wind: number;
  through: number;
  rest: number;
}
export interface Repertoire {
  slip: Stunt;
  land: Stunt;
  reel: Stunt;
  /** Every frame in the air. `t` counts from take-off. */
  fly(m: Moment): void;
  /** How fast it goes end over end. */
  tumble: number;
  strike(m: Moment, s: Strike): void;
  /** What the whole body does while simply getting about. `run` is 0 to 1, `step` is the stride in radians. */
  gait?(m: Moment, g: { run: number; step: number; state: string; age: number }): void;
}

/* ---------- Mochi: a ball, and it knows it ---------- */

const mochi: Repertoire = {
  tumble: 1.75,
  slip: {
    length: 1.15,
    play({ t, r, b, side, face, cue, once }) {
      // Both feet go. For a moment it is a spinning top, and quite good at it.
      const top = seg(t, 0, 0.42);
      b.spin = side * TAU * 2.6 * out(top);
      b.lift = 0.55 * arc(seg(t, 0.02, 0.5));
      b.roll = side * 0.45 * sin(top * PI);
      b.tall = 1 + 0.28 * sin(top * PI);
      b.wide = 1 - 0.14 * sin(top * PI);
      r.pair('wing', 0, 0, 1.9 * sin(top * PI)).turn('legL', -1.3 * top).turn('legR', -1.3 * top).turn('footL', -0.8 * top).turn('footR', -0.8 * top);
      face('scared', 1.4, 1);
      // Then it is just a ball.
      if (t > 0.5) {
        const q = seg(t, 0.5, 1.0);
        b.pitch = -TAU * out(q);
        b.lay = 0;
        const hop = t < 0.68 ? 0 : t < 0.86 ? 0.3 * arc(seg(t, 0.68, 0.86)) : 0.12 * arc(seg(t, 0.86, 1.0));
        b.lift = hop;
        const hits = [0.5, 0.68, 0.86, 1.0];
        hits.forEach((h, i) => {
          const s = seg(t, h, h + 0.16);
          if (s > 0 && s < 1) {
            const k = (0.62 - i * 0.14) * (1 - s) * cos(s * 7);
            b.tall *= 1 - k;
            b.wide *= 1 + k * 0.62;
          }
          if (t >= h) once(`b${i}`, () => cue(i ? 'thump' : 'slam', 1 - i * 0.28));
        });
        r.pair('wing', 0, 0, 0.7);
        face('ouch', 0.6, 1);
      }
    },
  },
  land: {
    length: 0.95,
    play({ t, r, b, power, side, face, cue, once }) {
      // A bouncy castle's worth of landings.
      const p = min(1.3, power);
      const beats: Array<[number, number, number]> = [[0, 0.3, 0.62 * p], [0.3, 0.52, 0.32 * p], [0.52, 0.68, 0.13 * p]];
      for (const [i, [a, z, h]] of beats.entries()) {
        if (t >= a) once(`l${i}`, () => cue(i ? 'thump' : 'slam', p * (1 - i * 0.35)));
        if (t < a || t >= z) continue;
        const k = seg(t, a, z);
        b.lift = h * arc(max(0, (k - 0.22) / 0.78));
        const flat = k < 0.22 ? (0.72 - i * 0.2) * p * cos((k / 0.22) * PI * 0.5) : -0.3 * sin(((k - 0.22) / 0.78) * PI);
        b.tall = 1 - min(0.78, flat);
        b.wide = 1 + max(-0.2, flat * 0.7);
        b.spin = side * i * 0.8;
      }
      if (t > 0.68) {
        const q = seg(t, 0.68, 0.95);
        const j = exp(-q * 4) * sin(q * 22) * 0.18;
        b.tall = 1 + j;
        b.wide = 1 - j * 0.7;
      }
      r.pair('wing', 0, 0, 1.4 * (1 - seg(t, 0.4, 0.8))).pair('leg', 0, 0, 0.5 * (1 - seg(t, 0.3, 0.7)));
      face(t < 0.4 ? 'ouch' : 'dizzy', 0.7, 1);
    },
  },
  reel: {
    length: 0.75,
    play({ t, r, b, side, power, face, cue, once }) {
      // Slapped like a jelly. The wobble goes on longer than the pain.
      const e = exp(-t * 4.2) * min(1.4, 0.7 + power);
      b.tall = 1 + e * sin(t * 34) * 0.42;
      b.wide = 1 - e * sin(t * 34) * 0.3;
      b.roll = side * e * sin(t * 17) * 0.7;
      b.spin = side * TAU * out(seg(t, 0, 0.45));
      r.turn('head', 0, 0, side * e * sin(t * 17 - 1.2) * 0.8).pair('wing', 0, 0, 1.7 * e);
      face('ouch', 1.3 * e, 1);
      if (t > 0.1) once('s', () => cue('stars', 1));
    },
  },
  fly({ t, r, b, dt, cue }) {
    // Tucked in. Nothing sticks out except the eyes.
    const k = seg(t, 0, 0.12);
    r.pair('wing', 0, 0, 0.35 - 0.3 * k).size('wingL', 1 - 0.45 * k).size('wingR', 1 - 0.45 * k).size('legL', 1 - 0.6 * k).size('legR', 1 - 0.6 * k);
    b.tall = 1 + 0.08 * sin(t * 40);
    if (Math.random() < dt * 20) cue('sweat', 1);
  },
  strike({ r, b, face }, s) {
    const w = out(s.wind);
    const live = s.through > 0;
    const back = 1 - out(s.rest);
    if (s.id === 'pan') {
      // Leaves the ground to do it. Comes down on the beat.
      b.lift = live ? 0.42 * (1 - out(s.through)) : 0.42 * w;
      b.pitch = live ? mix(-0.6, 0.75, out(s.through)) * back : -0.6 * w;
      b.tall = live ? 1 - 0.42 * out(s.through) * back : 1 + 0.32 * w;
      b.wide = live ? 1 + 0.3 * out(s.through) * back : 1 - 0.14 * w;
    } else if (s.id === 'bat') {
      // Winds up backwards, then goes round twice.
      b.spin = live ? mix(-1.9, TAU * 2, out(s.through * 0.72 + s.rest * 0.28)) : -1.9 * w;
      b.tall = live ? 1 + 0.16 * back : 1 - 0.38 * w;
      b.wide = live ? 1 + 0.1 * back : 1 + 0.24 * w;
      b.roll = live ? 0.25 * sin(s.rest * 14) * back : 0.2 * w;
      if (live) r.pair('wing', 0, 0, 1.5 * back);
    } else {
      b.ahead = live ? 0.34 * sin(s.through * PI * 0.5) * back : -0.16 * w;
      b.pitch = live ? 0.5 * back : -0.35 * w;
      r.size('wingR', live ? 1 + 1.5 * back : 1 + 0.4 * w);
    }
    face('angry', 0.35 * w, live ? 1.1 * back : 0.5 * w);
  },
};

/* ---------- Greg: long, limp, resigned ---------- */

const greg: Repertoire = {
  tumble: 0.85,
  slip: {
    length: 1.1,
    play({ t, r, b, side, calm, face, cue, once }) {
      const up = out(seg(t, 0.06, 0.3));
      const drop = inn(seg(t, 0.44, 0.56));
      // One shoe leaves first. The rest of him gets the memo.
      r.turn('legL', -2.0 * out(seg(t, 0, 0.12)) * (1 - seg(t, 0.8, 1))).turn('legR', -1.5 * out(seg(t, 0.07, 0.2)) * (1 - seg(t, 0.8, 1)));
      if (t < 0.5) {
        const wheel = t * 38;
        r.turn('wingL', sin(wheel) * 1.7, 0, 1.2 + cos(wheel) * 0.9).turn('wingR', sin(wheel + 2) * 1.7, 0, -1.2 - cos(wheel + 2) * 0.9);
      }
      b.pitch = -(PI / 2) * 1.06 * out(seg(t, 0.02, 0.34));
      b.lift = 1.25 * up * (1 - drop);
      b.lay = 1;
      b.roll = side * 0.14 * sin(t * 20) * (1 - drop);
      // Hang time. He uses it to look at you.
      if (t > 0.26 && t < 0.47) {
        r.turn('head', 0.55, side * 0.5);
        face('bored', 0, 0);
      } else face('scared', 1.3, 1);
      if (t > 0.3 && t < 0.4) once('p', () => cue('papers', 1));
      if (t >= 0.56) {
        once('slam', () => cue('slam', 1.25));
        const q = seg(t, 0.56, 0.78);
        b.lift = calm ? 0 : 0.34 * arc(q);
        const hit = exp(-(t - 0.56) * 13);
        b.tall = 1 - 0.3 * hit;
        b.wide = 1 + 0.55 * hit;
        b.limp = 1;
        r.pair('wing', 0, 0, 1.5);
        if (t > 0.78) once('again', () => cue('thump', 0.6));
        face('dead', 0, 0.9);
      }
      // Sits up all in one piece, like a drawbridge.
      const rise = seg(t, 0.86, 1.1);
      if (rise > 0) {
        b.pitch *= 1 - boing(rise);
        b.lift = 0;
        b.limp = 1 - rise;
      }
    },
  },
  land: {
    length: 1.1,
    play({ t, r, b, power, side, going, face, cue, once }) {
      // Face first. The legs carry on over the top, look around, and come back.
      const front = abs(going) < PI / 2 ? 1 : -1;
      once('slam', () => cue('slam', min(1.4, power + 0.25)));
      const hit = exp(-t * 11);
      b.pitch = front * (PI / 2) * 1.04;
      b.lay = 1;
      b.tall = 1 - 0.34 * hit;
      b.wide = 1 + 0.5 * hit;
      b.lift = 0.3 * min(1, power) * arc(seg(t, 0.07, 0.3));
      const scorpion = sin(seg(t, 0, 0.42) * PI);
      r.pair('leg', front * 2.1 * scorpion).pair('shin', front * 0.9 * scorpion).turn('spine', -0.5 * front * scorpion).turn('head', -0.7 * front * scorpion);
      b.limp = t < 0.42 ? 0.35 : 1;
      if (t > 0.3) once('t', () => cue('thump', 0.6));
      if (t < 0.34) cue('skid', 0.6);
      r.pair('wing', 0, 0, 1.3);
      face(t < 0.5 ? 'ouch' : 'dead', 0.4, 0.8);
      const rise = seg(t, 0.74, 1.1);
      if (rise > 0) {
        b.pitch *= 1 - boing(rise, 1.2);
        b.roll = side * 0.35 * sin(rise * PI);
        b.limp = 1 - rise;
        r.turn('head', 0.5 * (1 - rise));
        face('bored', 0, 0);
      }
    },
  },
  reel: {
    length: 0.85,
    play({ t, r, b, side, power, face, cue, once }) {
      // Goes round once on his heel. The head arrives a little after.
      const q = out(seg(t, 0, 0.5));
      b.spin = side * TAU * q;
      b.pitch = -0.55 * sin(seg(t, 0, 0.8) * PI) * min(1.3, 0.7 + power);
      r.turn('neck', 0, 0, side * 0.6 * exp(-t * 3) * sin(t * 15)).turn('head', 0, -side * 2.2 * (1 - q) * seg(t, 0, 0.08), side * 0.8 * exp(-t * 3) * sin(t * 15 - 0.9));
      r.turn('legR', -0.9 * sin(q * PI)).pair('wing', 0, 0, 1.7 * (1 - q) + 0.2);
      b.limp = 0.55 * (1 - seg(t, 0.45, 0.85));
      face(t < 0.35 ? 'ouch' : 'dizzy', 1.2 * (1 - q), 1);
      if (t > 0.12) once('s', () => cue('stars', 1));
    },
  },
  fly({ t, r, b, dt, cue }) {
    // Every limb files its own objection.
    b.limp = seg(t, 0, 0.05);
    b.tall = 1 + 0.16 * sin(min(1, t * 6) * PI);
    r.turn('spine', 0.35 * sin(t * 13)).turn('neck', 0.4 * sin(t * 13 - 0.8), 0, 0.3 * sin(t * 9)).turn('head', 0.6 * sin(t * 13 - 1.5), 0, 0.5 * sin(t * 9 - 0.8));
    if (Math.random() < dt * 9) cue('papers', 0.2);
  },
  strike({ r, b, face }, s) {
    const w = out(s.wind);
    const live = s.through > 0;
    const thr = out(s.through);
    const back = 1 - out(s.rest);
    if (s.id === 'bat') {
      // The bat is in charge of this. He goes where it goes.
      b.spin = live ? mix(-1.5, 2.6, thr) * back : -1.5 * w;
      b.pitch = live ? 0.55 * thr * back : -0.4 * w;
      b.roll = live ? -0.45 * thr * back : 0.3 * w;
      b.tall = live ? 1 + 0.12 * thr * back : 1 - 0.16 * w;
      r.turn('legL', live ? -0.9 * thr * back : 0).turn('legR', live ? 0.8 * thr * back : -1.5 * w).turn('shinR', live ? 0 : 1.5 * w);
      r.turn('head', 0, live ? -1.0 * thr * back : 1.3 * w);
    } else if (s.id === 'pan') {
      // Up, and down, like stamping a form.
      b.tall = live ? 1 - 0.26 * thr * back : 1 + 0.24 * w;
      b.wide = live ? 1 + 0.16 * thr * back : 1 - 0.1 * w;
      b.pitch = live ? 0.8 * thr * back : -0.6 * w;
      b.lift = live ? 0 : 0.16 * w;
      r.turn('legR', live ? 0.6 * thr * back : -0.7 * w);
    } else {
      b.spin = live ? mix(-0.9, 1.1, thr) * back : -0.9 * w;
      b.pitch = live ? 0.35 * back : -0.2 * w;
      r.size('wingR', live ? 1 + 0.8 * back : 1).turn('head', 0, 0, 0.3 * back);
    }
    b.limp = live ? 0.3 * back : 0;
    face(live && s.rest < 0.4 ? 'angry' : 'strain', 0.2 * w, live ? 0.7 * back : 0.2);
  },
};

/* ---------- Two Guys: a structural problem ---------- */

const twoguys: Repertoire = {
  tumble: 0.7,
  slip: {
    length: 1.2,
    play({ t, r, b, side, face, cue, once }) {
      // Lou goes. Ray has not been told.
      const go = out(seg(t, 0, 0.16));
      const fall = inn(seg(t, 0.46, 0.58));
      const back = boing(seg(t, 0.92, 1.2), 1.4);
      const gone = go * (1 - back);
      r.shift('hips', 0, -0.1 * gone, 0.95 * gone).turn('hips', -1.35 * gone);
      r.pair('leg', -1.1 * gone + 0.5 * sin(t * 40) * gone * (1 - fall));
      // So he stays exactly where he was, in the air, considering it.
      r.shift('spine', 0, (0.5 - 0.02 * sin(t * 30)) * gone * (1 - fall) - 0.5 * fall * (1 - back), -0.95 * gone).turn('spine', 1.35 * gone);
      if (t < 0.46) {
        r.turn('head', t < 0.24 ? 0 : 0.7, t < 0.24 ? 0 : side * 0.3).pair('wing', 0, 0, 1.25 + sin(t * 42) * 0.35);
        face(t < 0.24 ? 'normal' : 'scared', t < 0.24 ? 0 : 1.5, t < 0.24 ? 0 : 1);
        r.turn('low_jaw', 0.8);
      } else {
        if (t >= 0.58) once('slam', () => cue('slam', 1.2));
        const hit = exp(-max(0, t - 0.58) * 10) * seg(t, 0.56, 0.58);
        b.tall = 1 - 0.42 * hit;
        b.wide = 1 + 0.5 * hit;
        r.turn('coatL', 0, 0, 1.0 * hit).turn('coatR', 0, 0, -1.0 * hit).pair('wing', 0, 0, 1.3 * (1 - back));
        face('ouch', 0.5, 1);
        if (t > 0.92) once('fix', () => cue('poof', 1));
      }
      b.roll = side * 0.2 * sin(t * 16) * (1 - go * 0.6);
    },
  },
  land: {
    length: 1.15,
    play({ t, r, b, power, side, face, cue, once }) {
      // Two landings for the price of one.
      const p = min(1.2, power + 0.2);
      once('lou', () => cue('thump', p));
      if (t > 0.15) once('ray', () => cue('slam', p));
      const drop = 0.75 * p * (1 - inn(seg(t, 0, 0.15)));
      const hit = exp(-max(0, t - 0.15) * 9) * seg(t, 0.13, 0.16);
      r.shift('spine', 0, drop - 0.34 * hit, 0);
      b.tall = 1 - 0.4 * hit - 0.18 * exp(-t * 16);
      b.wide = 1 + 0.45 * hit;
      // Then the tower decides whether to stay up.
      const sway = exp(-max(0, t - 0.2) * 2.6) * sin(max(0, t - 0.2) * 13) * side;
      r.turn('hips', 0, 0, 0.16 * sway).turn('spine', 0, 0, 0.75 * sway).turn('chest', 0, 0, 0.45 * sway).turn('head', 0, 0, -0.9 * sway);
      r.pair('wing', 0, 0, 1.7 - 0.9 * seg(t, 0.6, 1.1)).turn('wingL', 0, 0, 0.7 * sway).turn('wingR', 0, 0, 0.7 * sway);
      r.pair('leg', 0, 0, 0.35 * (1 - seg(t, 0.7, 1)));
      r.turn('low_jaw', 0.8 * hit).turn('coatL', 0, 0, 0.9 * hit).turn('coatR', 0, 0, -0.9 * hit);
      face(t < 0.4 ? 'ouch' : 'scared', 1.1, 0.8);
    },
  },
  reel: {
    length: 0.85,
    play({ t, r, b, side, power, face, cue, once }) {
      // Ray folds back like a deck chair. Lou holds on.
      const e = exp(-t * 3) * min(1.35, 0.75 + power);
      const fold = sin(t * 13) * e;
      r.turn('spine', -1.7 * fold, 0, side * 0.5 * fold).turn('chest', -0.7 * fold).turn('head', 0.8 * sin(t * 13 - 1) * e);
      r.turn('low_head', 0.3 * fold, side * 0.5 * e).turn('low_jaw', 0.7 * e).pair('low_brow', 0, 0, -0.5 * e);
      r.pair('wing', -1.2 * e, 0, 1.5 * e).shift('spine', 0, 0.22 * e, 0);
      r.turn('legL', sin(t * 24) * 0.7 * e).turn('legR', -sin(t * 24) * 0.7 * e);
      b.roll = -side * 0.2 * fold;
      b.limp = 0.35 * e;
      face('ouch', 1.3 * e, 1);
      if (t > 0.12) once('s', () => cue('stars', 1));
    },
  },
  fly({ t, r, b, side }) {
    // The coat tries to be a parachute. The two of them try different things.
    const k = seg(t, 0, 0.14);
    r.shift('spine', 0, 0.62 * k + 0.1 * sin(t * 18), 0).turn('spine', 0.5 * sin(t * 11), side * 1.3 * sin(t * 7), 0.6 * sin(t * 9) * k);
    r.turn('hips', -0.4 * sin(t * 11), -side * 1.3 * sin(t * 7), 0).turn('low_head', 0.5 * sin(t * 15)).turn('low_jaw', 0.8);
    r.turn('coatL', 0, 0, 1.15 * k).turn('coatR', 0, 0, -1.15 * k).turn('coatB', -1.1 * k).pair('wing', 0, 0, 1.9 * k);
    r.turn('legL', sin(t * 34) * 1.2).turn('legR', -sin(t * 34) * 1.2);
    b.tall = 1 + 0.12 * k;
  },
  strike({ r, b, face }, s) {
    const w = out(s.wind);
    const live = s.through > 0;
    const thr = out(s.through);
    const back = 1 - out(s.rest);
    const big = s.id === 'bat' ? 1 : s.id === 'pan' ? 0.75 : 0.55;
    // Ray winds up like a corkscrew while Lou faces front, planted.
    const twist = live ? mix(-2.3, 2.5, thr) * back : -2.3 * w;
    r.turn('spine', live ? 0.45 * thr * back * big : -0.3 * w * big, twist * big).shift('spine', 0, live ? -0.05 : 0.14 * w * big, 0);
    r.turn('head', 0, -twist * big * 0.75).turn('coatL', 0, 0, live ? 0.8 * back : 0.2 * w).turn('coatR', 0, 0, live ? -0.8 * back : -0.2 * w);
    // Lou finds out where the swing went by being dragged after it.
    const late = live ? out(seg(s.through + s.rest * 3, 0.5, 2)) * back : 0;
    r.turn('hips', 0, late * 1.5 * big).turn('low_head', 0.2, -late * 0.8).pair('low_brow', 0, 0, 0.55).turn('low_jaw', live ? 0.7 * back : 0.1);
    r.turn('legL', live ? -0.8 * late : 0.35 * w).turn('legR', live ? 0.9 * late : -0.35 * w);
    b.tall = live ? 1 + 0.08 * back : 1 - 0.14 * w * big;
    b.roll = live ? -0.24 * thr * back * big : 0.16 * w * big;
    if (s.id === 'wing') r.size('wingR', live ? 1 + 0.6 * back : 1);
    face('angry', 0.2 * w, live ? 0.9 * back : 0.3 * w);
  },
};

export const STUNTS: Record<BirdId, Repertoire> = { mochi, greg, twoguys, tony: tonyMoves, vex: vexMoves, kevin: kevinMoves, win98: win98Moves, pablo: pabloMoves };
