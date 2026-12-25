import type { BirdId } from '../../shared/looks.ts';
import { TAU } from './ease.ts';
import type { Moment } from './stunts.ts';

/**
 * Leaving the ground on purpose. Everybody goes exactly as high, as far and as
 * slowly as everybody else; how they feel about it is their own affair.
 * `rise` is 1 on the way up and -1 on the way down.
 */
export interface Hop {
  jump(m: Moment, rise: number): void;
  glide(m: Moment): void;
}
const { sin, cos, max, min, abs, floor, PI } = Math;

export const HOPS: Record<BirdId, Hop> = {
  // Stretches out, then remembers it is round.
  mochi: {
    jump({ r, b, face }, rise) {
      b.tall = 1 + 0.34 * max(0, rise) - 0.16 * max(0, -rise);
      b.wide = 1 - 0.15 * max(0, rise) + 0.15 * max(0, -rise);
      r.pair('wing', 0, 0, 0.7 + 0.5 * rise).turn('legL', 0.5).turn('legR', 0.5);
      face('happy', 0.5, 0.5);
    },
    glide({ t, r, b, face }) {
      b.tall = 0.68 + 0.05 * sin(t * 11);
      b.wide = 1.42 - 0.06 * sin(t * 11);
      r.pair('wing', 0, 0, 1.35 + 0.5 * sin(t * 44));
      face('happy', 0.7, 0.7);
    },
  },
  // One flap. It is in his contract.
  greg: {
    jump({ r, b, face }, rise) {
      b.pitch = 0.1 * rise;
      r.pair('wing', 0, 0, 0.16).turn('head', 0.22).turn('legL', 0.12).turn('legR', -0.12);
      face('bored');
    },
    glide({ t, r, b, face }) {
      const beat = max(0, sin(t * 5.4)) ** 6;
      b.roll = 0.06 * sin(t * 2);
      r.pair('wing', 0, 0, 0.42 + 0.55 * beat).turn('head', 0.3 - 0.2 * beat).turn('spine', 0.12);
      face('bored', 0, 0.12 * beat);
    },
  },
  // The coat was always a parachute. The one underneath did not know.
  twoguys: {
    jump({ r, b, face }, rise) {
      b.tall = 1 + 0.12 * max(0, rise);
      r.pair('wing', 0, 0, 0.6 + 0.4 * rise).turn('head', -0.18 * rise).turn('low_head', 0.3 * rise).turn('low_jaw', 0.4).turn('legL', 0.4).turn('legR', -0.4);
      face('scared', 0.4, 0.3);
    },
    glide({ t, r, b, face }) {
      b.roll = 0.2 * sin(t * 2.6);
      b.wide = 1.1;
      r.pair('wing', -0.2, 0, 1.62 + 0.06 * sin(t * 30)).pair('coat', 0, 0, 0.95 + 0.08 * sin(t * 26)).turn('coatB', -0.9).turn('legL', 0.55 * sin(t * 8)).turn('legR', -0.55 * sin(t * 8)).turn('low_jaw', 0.7).turn('low_head', 0, 0.4 * sin(t * 6));
      face('happy', 0.6, 0.5);
    },
  },
  // Not built for this, and giving it everything.
  tony: {
    jump({ t, r, b, face }, rise) {
      b.wide = 1 + 0.07 * max(0, -rise);
      r.pair('wing', 0, 0, 1.1 + 0.6 * sin(t * 34)).turn('belly', 0.16 * rise).turn('legL', 0.5 * sin(t * 22)).turn('legR', -0.5 * sin(t * 22));
      face('strain', 0.3, 0.4);
    },
    glide({ t, r, b, face, cue, once }) {
      const flap = sin(t * 46);
      b.lift = 0.05 * flap;
      b.roll = 0.09 * sin(t * 13);
      r.pair('wing', 0, 0, 1.15 + 0.95 * flap).turn('belly', 0.2 * sin(t * 23)).turn('legL', 0.7 * sin(t * 25)).turn('legR', -0.7 * sin(t * 25)).turn('head', -0.25);
      face('scared', 1.1, 0.8);
      once(`sweat${floor(t * 6)}`, () => cue('sweat'));
    },
  },
  // Every kerb is a stage.
  vex: {
    jump({ t, r, b, side, face }, rise) {
      b.spin = side * TAU * min(1, t / 0.5) ** 0.7;
      b.tall = 1 + 0.1 * max(0, rise);
      r.pair('wing', 0, 0, 1.9 - 0.7 * min(1, t * 3)).turn('head', -0.3).turn('legR', -0.9).turn('shinR', 1.1);
      face('smug');
    },
    glide({ t, r, b, face }) {
      b.pitch = 0.55;
      b.roll = 0.16 * sin(t * 1.9);
      r.pair('wing', 0.15, 0, 1.55 + 0.05 * sin(t * 9)).pair('ribbon', -0.8, 0, 0.3 * sin(t * 12)).turn('head', -0.65, 0.3 * sin(t * 1.4)).turn('legL', 0.6).turn('legR', 0.75).turn('tail', -0.4);
      face('smug', 0, 0.35);
    },
  },
  // Has left the ground. Will be told shortly.
  kevin: {
    jump({ t, r, b, face }) {
      const late = max(0, t - 0.34);
      const k = min(1, late * 7);
      b.tall = 1 + 0.1 * k;
      r.pair('wing', 0, 0, k * (1.3 + 0.5 * sin(late * 40))).turn('head', -0.25 * k).turn('legL', 0.5 * k).turn('legR', -0.5 * k);
      if (k > 0) face('scared', 1.2 * k, 0.8 * k);
      else face('normal');
    },
    glide({ t, r, b, face }) {
      const late = max(0, t - 0.5);
      const k = min(1, late * 5);
      b.roll = 0.05 * sin(t * 3);
      r.pair('wing', 0, 0, 0.25 + k * (1.2 + 0.45 * sin(late * 30))).turn('head', 0, k * 0.7 * sin(late * 3));
      if (k > 0) face('scared', k, 0.6 * k);
      else face('normal');
    },
  },
  // This device can perform better.
  win98: {
    jump({ t, r, b, face }, rise) {
      const step = floor(t * 9) / 9;
      b.pitch = 0.12 * (step * 9 % 2 ? 1 : -1);
      r.pair('wing', 0, 0, 0.5 + 0.9 * max(0, floor(rise * 3) / 3)).turn('disk', 0, 0, 0.3);
      face('normal', 0, 0.2);
    },
    glide({ t, r, b, side, face, cue, once }) {
      // One of them works.
      const step = floor(t * 12);
      const jam = step % 7 < 3;
      const good = side > 0 ? 'wingL' : 'wingR';
      const bad = side > 0 ? 'wingR' : 'wingL';
      const s = side > 0 ? 1 : -1;
      r.turn(good, 0, 0, s * (step % 2 ? 1.75 : 1.1)).turn(bad, jam ? -0.9 : -1.6 * (step % 3), 0, -s * (jam ? 0.5 : 1.5)).turn('head', 0, step % 5 === 0 ? 0.6 : 0);
      b.roll = side * (jam ? 0.34 : 0.14);
      b.spin = jam ? 0 : side * 0.4 * (step % 4);
      face(jam ? 'dizzy' : 'normal', jam ? 0.8 : 0, 0.3);
      once(`jam${floor(t * 2.5)}`, () => cue('poof'));
    },
  },
  // He is composed. The tie has its own ideas, and goes first.
  pablo: {
    jump({ t, r, b, face }, rise) {
      b.pitch = -0.08 * rise;
      r.pair('wing', 0, 0, 0.35 + 0.3 * rise).turn('tie', -1.2 * max(0, -rise) + 0.3 * rise, 0, 0.5 * sin(t * 17)).turn('hood', -0.25 * max(0, -rise)).turn('legL', 0.3).turn('legR', -0.2);
      face('normal');
    },
    glide({ t, r, b, face }) {
      b.roll = 0.05 * sin(t * 2.2);
      r.pair('wing', 0, 0, 1.45 + 0.08 * sin(t * 7)).turn('tie', -1.7 + 0.35 * sin(t * 19), 0, 0.7 * sin(t * 13)).turn('hood', -0.5 + 0.1 * sin(t * 21)).turn('head', 0.1, 0.25 * cos(t * 1.1));
      face('bored');
    },
  },
};

/** Coming down on somebody, on purpose. This one is the same for all of them: arms out, belly first, no plan. */
export function belly({ t, r, b, face }: Moment): void {
  const k = min(1, t * 9);
  b.pitch = (PI / 2) * 0.94 * k;
  b.wide = 1 + 0.12 * k;
  b.tall = 1 - 0.06 * k;
  r.pair('wing', 0, 0, 1.55 * k).turn('legL', -0.35 * k + 0.2 * sin(t * 31)).turn('legR', -0.35 * k - 0.2 * sin(t * 31)).turn('head', -0.8 * k);
  face('happy', 0.9 * k, abs(k));
}
