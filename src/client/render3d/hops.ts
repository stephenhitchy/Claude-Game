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
  /** The second jump, for the first `PANIC_FOR` seconds of it. */
  panic(m: Moment): void;
}
/** Kevin needs longer. */
export const PANIC_FOR = (bird: BirdId): number => (bird === 'kevin' ? 0.95 : 0.55);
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
    // One big gulp of air, and then it is mostly forehead.
    panic({ t, r, b, face }) {
      const k = Math.exp(-t * 5) * cos(t * 26);
      b.tall = 1 + 0.62 * k;
      b.wide = 1 - 0.36 * k;
      r.pair('wing', 0, 0, 1 + 0.9 * sin(t * 62)).turn('legL', 0.9 * k).turn('legR', 0.9 * k);
      face('scared', 0.9, 0.7);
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
    // That was the one flap. He would like it noted.
    panic({ t, r, b, face }) {
      const beat = t < 0.16 ? t / 0.16 : max(0, 1 - (t - 0.16) * 3.4);
      b.lift = 0.06 * beat;
      r.pair('wing', 0, 0, 0.2 + 1.35 * beat).turn('head', 0.34, t > 0.3 ? 0.5 : 0).turn('legL', 0.1).turn('legR', -0.1);
      face('bored', 0, 0.2 * beat);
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
    // Pull the cord. There is no cord. Pull it anyway.
    panic({ t, r, b, face }) {
      const k = min(1, t * 9);
      const billow = k * (1 + 0.12 * sin(t * 34));
      b.wide = 1 + 0.2 * k;
      b.roll = 0.16 * sin(t * 15);
      r.pair('wing', -0.4, 0, 2.3 * k).pair('coat', 0, 0, 1.3 * billow).turn('coatB', -1.3 * billow).turn('legL', 0.8 * sin(t * 27)).turn('legR', -0.8 * sin(t * 27)).turn('low_jaw', 0.9).turn('low_head', -0.3, 0.6 * sin(t * 19));
      face('scared', 1, 0.8);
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
    // Every muscle, in no order.
    panic({ t, r, b, face, cue, once }) {
      const flap = sin(t * 74);
      b.lift = 0.09 * flap;
      b.tall = 1 - 0.07 * flap;
      b.roll = 0.2 * sin(t * 21);
      r.pair('wing', 0, 0, 1.25 + 1.25 * flap).turn('belly', 0.42 * sin(t * 37)).turn('legL', 1.15 * sin(t * 41)).turn('legR', -1.15 * sin(t * 41)).turn('head', -0.45 + 0.14 * flap);
      face('strain', 1.2, 1);
      once(`sweat${floor(t * 14)}`, () => cue('sweat'));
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
    // She was always going to do that. There is a second pirouette.
    panic({ t, r, b, side, face }) {
      const k = min(1, t / 0.5);
      b.spin = side * TAU * 1.5 * (1 - (1 - k) ** 2);
      b.pitch = -0.4 * sin(k * PI);
      r.pair('wing', -0.5 * sin(k * PI), 0, 2.5 - 1.2 * k).pair('ribbon', -1.5, 0, 0.6 * sin(t * 24)).turn('head', -0.9 + 0.5 * k).turn('legL', -0.7).turn('shinL', 1.3).turn('legR', 1);
      face('scared', 0.5, 0.9);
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
    // The flap has happened. Kevin is about to find out.
    panic({ t, r, b, face }) {
      const late = max(0, t - 0.36);
      const k = min(1, late * 10);
      b.tall = 1 + 0.16 * k;
      b.roll = 0.2 * k * sin(late * 30);
      r.pair('wing', 0, 0, 0.3 + k * (1.3 + 1.1 * sin(late * 66))).turn('head', -0.3 * k, k * 0.9 * sin(late * 18)).turn('legL', k * 0.9 * sin(late * 40)).turn('legR', -k * 0.9 * sin(late * 40));
      if (k > 0) face('scared', 1.4 * k, k);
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
    // New hardware found.
    panic({ t, r, b, side, face, cue, once }) {
      const step = floor(t * 18);
      const s = side > 0 ? 1 : -1;
      b.roll = side * (step % 3 === 0 ? 0.4 : -0.2);
      b.lift = step % 2 ? 0.08 : 0;
      r.turn(side > 0 ? 'wingL' : 'wingR', 0, 0, s * (step % 2 ? 2.4 : 0.4)).turn(side > 0 ? 'wingR' : 'wingL', -2.2 * (step % 4) / 3, step % 3, -s * 1.7).turn('disk', 0, 0, step % 2 ? 0.7 : 0).turn('head', 0, (step % 4) * 0.5 - 0.7);
      face(step % 3 ? 'dizzy' : 'normal', 0.9, 0.6);
      once('one', () => cue('poof'));
      once(`p${floor(t * 5)}`, () => cue('poof'));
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
    // He is still composed. The tie has filed for separation.
    panic({ t, r, b, face }) {
      const k = Math.exp(-t * 3);
      b.pitch = 0.1 * k;
      r.pair('wing', 0, 0, 1.2 + 0.7 * sin(t * 24) * k).turn('tie', -2.5 + 0.9 * sin(t * 47), 0.8 * sin(t * 31), 1.4 * sin(t * 39)).turn('hood', -0.9 * k + 0.3 * sin(t * 43)).turn('head', 0.06).turn('legL', 0.2).turn('legR', -0.1);
      face('normal', t > 0.25 ? 0.3 : 0);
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
