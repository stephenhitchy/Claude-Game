import type { BirdId } from '../../shared/looks.ts';
import type { AnimState } from '../render/animator.ts';
import type { Mood } from '../render/owl.ts';
import { kevin } from './cast/kevin.ts';
import { pablo } from './cast/pablo.ts';
import { tony } from './cast/tony.ts';
import { vex } from './cast/vex.ts';
import { win98 } from './cast/win98.ts';
import type { Dangle, Rig } from './rig.ts';

/** What a persona may react to. Everything is already smoothed. */
export interface Motion {
  t: number;
  dt: number;
  state: AnimState;
  /** Seconds in this state. */
  age: number;
  mood: Mood;
  /** 0 standing, 1 flat out. */
  run: number;
  /** Radians through the stride, driven by distance and not by time. */
  step: number;
  /** Local acceleration, forward and to the left. */
  push: number;
  side: number;
  /** -1 wound up, +1 followed through. */
  swing: number;
  /** 1 the moment something hurts, fading to 0. */
  ouch: number;
  leading: boolean;
  /** Which bit of business is on, and how far into it (0-1-0). */
  act: string;
  actK: number;
  actT: number;
  calm: boolean;
}
export interface Persona {
  /** Top of the head, for hats, labels and tears. Tiles. */
  tall: number;
  /** Half its depth, so it can lie down properly. */
  thick: number;
  /** How much it leans into starts and stops. */
  sway: number;
  /** Where weapons sit: height, and distance out from the middle. */
  grip: { y: number; r: number; size: number };
  /** Tiles covered by one full stride. */
  stride: number;
  hat: { bone: string; y: number; z: number; size: number; rx?: number };
  /** Multiplies the paint. White birds need the night taken into account. */
  tone?: string;
  /** Extra moonlight, for anyone who dresses to match the night: paint brightness, then the rim. */
  lit?: readonly [number, number];
  /** Sunglasses: how far in front of the eyes, and any extra size. */
  shades: { z: number; size: number };
  /** Pose changes a second, for anyone who cannot afford more. */
  frames?: number;
  /** Everyday face. */
  face: { open: number; brow: number; tilt: number; lift?: number };
  acts: readonly string[];
  /** Seconds between bits of business. */
  every: number;
  dangles: readonly Dangle[];
  pose(r: Rig, m: Motion): void;
}

const { sin, cos, max, min, abs, PI } = Math;
const bump = (k: number) => sin(min(1, max(0, k)) * PI);

const mochi: Persona = {
  tall: 1.12,
  thick: 0.44,
  sway: 0.75,
  grip: { y: 0.5, r: 0.72, size: 0.95 },
  stride: 0.95,
  hat: { bone: 'head', y: 1.02, z: -0.02, size: 0.92 },
  tone: '#d6cde6',
  shades: { z: 0.13, size: 0.95 },
  face: { open: 0.95, brow: 0.01, tilt: -0.1 },
  acts: ['bounce', 'sniff', 'peek', 'plop', 'wiggle'],
  every: 2.6,
  dangles: [
    { bone: 'crest', stiff: 190, damp: 6, pull: 0.9, limit: 0.7 },
    { bone: 'tuftL', stiff: 260, damp: 8, pull: 0.5, limit: 0.5 },
    { bone: 'tuftR', stiff: 260, damp: 8, pull: 0.5, limit: 0.5 },
    { bone: 'scarf', stiff: 120, damp: 5, pull: 1.1, limit: 0.9 },
    { bone: 'tail', stiff: 260, damp: 7, pull: 0.5, limit: 0.5 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    // The waddle: the whole snowball rolls from foot to foot.
    r.turn('hips', 0.06 * run, sin(step) * 0.16 * run, sin(step) * 0.2 * run);
    r.shift('hips', 0, abs(cos(step)) * 0.075 * run, 0);
    r.turn('spine', 0, 0, -sin(step) * 0.07 * run);
    r.turn('head', -0.05 * run, -sin(step) * 0.12 * run, -sin(step) * 0.08 * run);
    r.turn('legL', sin(step) * 0.95 * run).turn('legR', -sin(step) * 0.95 * run);
    r.turn('footL', max(0, -sin(step)) * 0.5 * run).turn('footR', max(0, sin(step)) * 0.5 * run);
    r.pair('wing', 0, 0, 0.12 + run * (0.55 + 0.3 * sin(step * 2)) + 0.03 * sin(t * 2.4));
    // Breathing: small, quick, slightly worried.
    r.size('spine', 1 + 0.012 * sin(t * 3.1));
    // Every so often the feet lose track of each other.
    if (m.state === 'sprinting' || m.state === 'running') {
      const trip = bump(((t * 0.21) % 1) * 9);
      r.turn('hips', trip * 0.55).shift('hips', 0, trip * 0.1, 0).pair('wing', 0, 0, trip * 1.3);
    }
    switch (m.state) {
      case 'panicking':
      case 'doomed':
        r.shift('hips', sin(t * 71) * 0.014, 0, cos(t * 63) * 0.014).turn('head', 0.1, sin(t * 58) * 0.05);
        r.pair('wing', -0.5, 0, 0.5);
        break;
      case 'hurtLight':
      case 'hurtHeavy':
        r.turn('head', -0.35 * m.ouch).pair('wing', 0, 0, 0.9 * m.ouch);
        break;
      case 'attacking': {
        // Something happens behind the eyes.
        const k = min(1, m.age * 9);
        r.size('head', 1 + 0.16 * k).turn('spine', 0.18 * m.swing, m.swing * 0.35).pair('brow', 0, 0, 0.75 * k).turn('jaw', 0.9 * k);
        r.shift('browL', 0, -0.055 * k, 0.03 * k).shift('browR', 0, -0.055 * k, 0.03 * k);
        break;
      }
      case 'celebrating':
        r.shift('hips', 0, abs(sin(t * 7)) * 0.26, 0).turn('hips', 0, t * 3.2 % (PI * 2)).pair('wing', 0, 0, 1.2 + sin(t * 26) * 0.4);
        break;
      case 'taunting':
        // A shimmy. It has been practising.
        r.turn('hips', 0, 0, sin(t * 13) * 0.24).turn('head', 0, sin(t * 6.5) * 0.35).pair('wing', 0, 0, 0.9);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'bounce') r.shift('hips', 0, abs(sin(m.actT * 9)) * 0.09 * k, 0).pair('wing', 0, 0, 0.5 * k);
    if (m.act === 'sniff') r.turn('head', -0.32 * k, sin(m.actT * 2.4) * 0.3 * k).shift('head', 0, sin(m.actT * 19) * 0.006 * k, 0);
    if (m.act === 'peek') r.turn('spine', 0, 0.75 * k * sin(m.actT * 1.9)).turn('head', 0.05 * k, 0.5 * k * sin(m.actT * 1.9 + 0.4), 0.2 * k);
    if (m.act === 'plop') r.shift('hips', 0, -0.1 * k, 0).turn('legL', -1.1 * k).turn('legR', -1.1 * k).turn('head', 0, 0, sin(m.actT * 1.7) * 0.14 * k);
    if (m.act === 'wiggle') r.turn('tail', 0, sin(m.actT * 22) * 0.6 * k).turn('hips', 0, sin(m.actT * 11) * 0.12 * k);
  },
};

const greg: Persona = {
  tall: 1.7,
  thick: 0.2,
  sway: 1,
  grip: { y: 0.86, r: 0.62, size: 1.05 },
  stride: 1.25,
  hat: { bone: 'head', y: 1.62, z: 0.08, size: 0.72 },
  shades: { z: 0.055, size: 1.12 },
  face: { open: 0.4, brow: 0, tilt: -0.22 },
  acts: ['watch', 'sigh', 'tie', 'comb', 'watch', 'shift'],
  every: 2.2,
  dangles: [
    { bone: 'tie', stiff: 90, damp: 5, pull: 0.8, limit: 1.1 },
    { bone: 'tie2', stiff: 60, damp: 3.6, pull: 1.0, limit: 1.3 },
    { bone: 'coatL', stiff: 130, damp: 7, pull: 0.55, limit: 0.6 },
    { bone: 'coatR', stiff: 130, damp: 7, pull: 0.55, limit: 0.6 },
    { bone: 'crest', stiff: 170, damp: 4, pull: 0.9, limit: 1.4 },
    { bone: 'tuftL', stiff: 150, damp: 6, pull: 0.5, limit: 0.7 },
    { bone: 'tuftR', stiff: 150, damp: 6, pull: 0.5, limit: 0.7 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    // Posture by forty years of spreadsheets.
    r.turn('spine', 0.09).turn('chest', 0.17 + 0.014 * sin(t * 1.5)).turn('neck', 0.26).turn('head', -0.36 + 0.02 * sin(t * 0.7));
    r.pair('wing', 0.1, 0, 0.09 + 0.012 * sin(t * 1.5)).pair('wing', 0, 0, 0).turn('wingL2', -0.14).turn('wingR2', -0.14);
    // A shuffle that becomes, under protest, a run.
    const swing = 0.62 * run;
    r.turn('legL', sin(step) * swing - 0.06 * run).turn('legR', -sin(step) * swing - 0.06 * run);
    r.turn('shinL', max(0, sin(step - 1.2)) * 1.05 * run).turn('shinR', max(0, -sin(step - 1.2)) * 1.05 * run);
    r.turn('footL', -max(0, sin(step - 1.2)) * 0.4 * run).turn('footR', -max(0, -sin(step - 1.2)) * 0.4 * run);
    r.shift('hips', 0, -0.035 * run + abs(cos(step)) * 0.06 * run, 0).turn('hips', 0.1 * run, sin(step) * 0.13 * run, cos(step) * 0.03 * run);
    r.turn('chest', 0.12 * run, -sin(step) * 0.2 * run).turn('head', -0.18 * run, sin(step) * 0.08 * run);
    // Arms trail behind, because nobody told them.
    r.turn('wingL', 0.5 * run - sin(step) * 0.42 * run).turn('wingR', 0.5 * run + sin(step) * 0.42 * run);
    r.turn('wingL2', -0.35 * run).turn('wingR2', -0.35 * run);
    if (m.state === 'sprinting') r.pair('wing', 0.35, 0, 0.35 + 0.2 * sin(step * 2));
    switch (m.state) {
      case 'panicking':
        r.pair('wing', -1.9, 0, 0.35 + sin(t * 23) * 0.2).turn('wingL2', -0.8).turn('wingR2', -0.8).turn('spine', -0.2);
        break;
      case 'doomed':
        // Acceptance arrives quickly. He was expecting this.
        r.turn('chest', -0.1).turn('head', 0.3).pair('wing', 0, 0, 0.35);
        break;
      case 'hurtLight':
        // Not angry. Just disappointed.
        r.turn('head', 0.12, 0.7 * bump(m.age * 1.6)).turn('chest', 0.1);
        break;
      case 'hurtHeavy':
        r.turn('spine', -0.5 * m.ouch).turn('head', -0.4 * m.ouch).pair('wing', -0.7 * m.ouch, 0, 0.8 * m.ouch);
        break;
      case 'attacking':
        r.turn('spine', 0.26 * m.swing, m.swing * 0.5).turn('head', 0.12, -m.swing * 0.3).turn('legL', -0.25).turn('legR', 0.3);
        break;
      case 'celebrating': {
        // One small fist. That is the celebration.
        const k = bump(((t * 0.4) % 1) * 1.7);
        r.turn('wingR', -2.2 * k, 0, -0.2 * k).turn('wingR2', -1.1 * k + sin(t * 16) * 0.14 * k).turn('head', 0.1 * k);
        break;
      }
      case 'taunting': {
        const k = bump(m.age * 0.9);
        r.pair('wing', -0.35 * k, 0, 0.75 * k).turn('wingL2', -1.0 * k).turn('wingR2', -1.0 * k).turn('head', 0, 0, 0.3 * k).shift('chest', 0, 0.03 * k, 0);
        break;
      }
      default:
    }
    const k = m.actK;
    if (m.act === 'watch') {
      r.turn('wingL', -1.05 * k, 0, 0.1 * k).turn('wingL2', -1.25 * k, 0, -0.75 * k);
      r.turn('head', 0.42 * k, 0.42 * k).turn('neck', 0.08 * k).turn('chest', 0.06 * k, 0.1 * k);
      // The shake of the wrist, in case time was stuck.
      if (m.actT > 1.1 && m.actT < 1.5) r.turn('wingL2', 0, 0, sin(m.actT * 60) * 0.2);
    }
    if (m.act === 'sigh') r.shift('chest', 0, 0.035 * sin(m.actT * 2.6) * k, 0).turn('chest', -0.16 * sin(m.actT * 2.6) * k).turn('head', 0.2 * k * (m.actT > 1.2 ? 1 : -0.4)).pair('wing', 0, 0, 0.1 * sin(m.actT * 2.6) * k);
    if (m.act === 'tie') r.turn('wingR', -1.15 * k, 0, 0.2 * k).turn('wingR2', -1.5 * k, 0, 0.9 * k + sin(m.actT * 14) * 0.1 * k).turn('head', -0.18 * k, sin(m.actT * 5) * 0.16 * k);
    if (m.act === 'comb') r.turn('wingR', -2.5 * k, 0, 0.35 * k).turn('wingR2', -1.0 * k, 0, 0.7 * k + sin(m.actT * 8) * 0.3 * k).turn('head', 0.1 * k, 0, -0.14 * k);
    if (m.act === 'shift') r.turn('hips', 0, 0, sin(m.actT * 2) * 0.09 * k).turn('spine', 0, 0, -sin(m.actT * 2) * 0.12 * k).turn('head', 0, sin(m.actT * 1.2) * 0.6 * k);
  },
};

const twoguys: Persona = {
  tall: 1.95,
  thick: 0.3,
  sway: 1.35,
  grip: { y: 1.0, r: 0.72, size: 1.1 },
  stride: 0.98,
  hat: { bone: 'hat', y: 1.95, z: 0.02, size: 0.75 },
  shades: { z: 0.06, size: 1.08 },
  // Not much room for eyebrows under that hat.
  face: { open: 0.92, brow: 0, tilt: 0, lift: 0.25 },
  acts: ['argue', 'point', 'tash', 'argue', 'swap', 'peek'],
  every: 1.8,
  dangles: [
    { bone: 'coatL', stiff: 80, damp: 5, pull: 0.8, limit: 0.7 },
    { bone: 'coatR', stiff: 80, damp: 5, pull: 0.8, limit: 0.7 },
    { bone: 'coatB', stiff: 80, damp: 5, pull: 0.8, limit: 0.8 },
    { bone: 'belt', stiff: 60, damp: 3.4, pull: 1.2, limit: 1.2 },
    { bone: 'hat', stiff: 200, damp: 6, pull: 0.45, limit: 0.45 },
    { bone: 'tash', stiff: 260, damp: 5, pull: 0.6, limit: 0.6 },
    { bone: 'spine', stiff: 44, damp: 2.6, pull: 0.34, limit: 0.42 },
    { bone: 'chest', stiff: 60, damp: 3, pull: 0.2, limit: 0.3 },
    { bone: 'wingL2', stiff: 90, damp: 4, pull: 0.8, limit: 1 },
    { bone: 'wingR2', stiff: 90, damp: 4, pull: 0.8, limit: 1 },
  ],
  pose(r, m) {
    const { t, run, step } = m;
    // Never entirely balanced. Lou shifts, Ray corrects, Ray overcorrects.
    const w = 0.055 + 0.07 * run;
    // Ray looks up at you from under the brim, chin first. The hat sits back so you can tell.
    r.turn('head', -0.3).turn('hat', -0.34);
    r.turn('low_head', 0, 0, sin(t * 2.1) * w * 0.5).turn('spine', 0.03 * sin(t * 1.3), 0, sin(t * 2.1 - 0.9) * w * 1.3).turn('chest', 0, 0, -sin(t * 2.1 - 1.5) * w * 0.9).turn('head', 0, 0, -sin(t * 2.1 - 2) * w * 0.7);
    r.pair('wing', 0.02, 0, 0.1 + 0.03 * sin(t * 2.1));
    // Downstairs is running. Upstairs is a passenger.
    r.turn('legL', sin(step) * 0.95 * run).turn('legR', -sin(step) * 0.95 * run);
    r.turn('footL', max(0, -sin(step)) * 0.5 * run).turn('footR', max(0, sin(step)) * 0.5 * run);
    r.shift('hips', 0, abs(cos(step)) * 0.075 * run, 0).turn('hips', 0.12 * run, sin(step) * 0.12 * run, sin(step) * 0.07 * run);
    r.shift('spine', 0, abs(cos(step - 0.8)) * 0.05 * run, 0).turn('spine', -0.14 * run, 0, -sin(step - 0.7) * 0.16 * run).turn('head', 0.05 * run);
    r.pair('wing', 0.2 * run, 0, 0.5 * run + 0.2 * run * sin(step * 2));
    // Lou squints and mutters whenever nobody is looking.
    r.turn('low_jaw', 0.16 * max(0, sin(t * 7)) * (sin(t * 0.8) > 0.3 ? 1 : 0));
    switch (m.state) {
      case 'panicking':
        // They disagree about which way to run.
        r.turn('spine', 0, sin(t * 9) * 0.9).turn('low_head', 0, -sin(t * 9) * 0.6).pair('wing', -1.4, 0, 0.9 + sin(t * 27) * 0.3);
        break;
      case 'doomed':
        r.turn('head', 0.55).turn('low_head', -0.5).pair('wing', 0, 0, 1.2);
        break;
      case 'hurtLight':
      case 'hurtHeavy':
      case 'stunned':
        r.turn('spine', -0.4 * m.ouch, 0, sin(t * 17) * 0.4 * m.ouch).turn('chest', 0, 0, cos(t * 15) * 0.3 * m.ouch).shift('spine', 0, 0.12 * m.ouch, 0).pair('wing', -0.6 * m.ouch, 0, 1.2 * m.ouch);
        break;
      case 'launched':
        // A gap appears where there should not be a gap.
        r.shift('spine', 0, 0.22, 0).pair('wing', 0, 0, 1.4);
        break;
      case 'attacking':
        r.turn('spine', 0.2 * m.swing, m.swing * 0.75).turn('low_head', 0.15, -m.swing * 0.3).pair('low_brow', 0, 0, 0.5);
        break;
      case 'celebrating':
        r.pair('wing', 0, 0, 2.3 + sin(t * 14) * 0.25).shift('spine', 0, abs(sin(t * 6)) * 0.14, 0).turn('low_head', 0.12).turn('head', -0.2, sin(t * 3) * 0.3).turn('jaw', 0.5);
        break;
      case 'taunting':
        r.turn('spine', 0, sin(t * 5) * 0.7).turn('low_head', 0, -sin(t * 5) * 0.8).turn('wingR', -1.5, 0.3, 0).turn('wingR2', -0.3 + sin(t * 14) * 0.3);
        break;
      default:
    }
    const k = m.actK;
    if (m.act === 'argue') {
      const ray = sin(m.actT * 2.3) > 0;
      r.turn('spine', 0.24 * k).turn('head', 0.6 * k, 0, 0.1 * k).turn('low_head', -0.34 * k);
      r.turn(ray ? 'jaw' : 'low_jaw', 0.55 * k * max(0, sin(m.actT * 19)));
      r.turn('wingR', -0.9 * k, 0, 0).turn('wingR2', (-0.5 + (ray ? sin(m.actT * 12) * 0.4 : 0)) * k);
    }
    if (m.act === 'point') r.turn('wingR', -1.55 * k, 0.4 * k).turn('wingR2', -0.05 * k).turn('spine', 0, 0.2 * k).turn('head', 0, -0.2 * k).turn('low_head', 0, sin(m.actT * 3) * 0.5 * k);
    if (m.act === 'tash') r.turn('wingR', -1.7 * k, 0, 0.35 * k).turn('wingR2', -1.35 * k, 0, 0.8 * k).turn('tash', 0, 0, sin(m.actT * 16) * 0.16 * k).turn('head', -0.1 * k);
    if (m.act === 'swap') r.shift('hips', 0, -0.05 * k, 0).turn('low_head', 0, 0, 0.22 * k * sin(m.actT * 5)).shift('spine', 0.05 * k * sin(m.actT * 5), 0.05 * k, 0).pair('wing', 0, 0, 0.9 * k);
    if (m.act === 'peek') r.turn('low_head', 0, sin(m.actT * 2.2) * 0.75 * k).turn('coatL', 0, 0, 0.35 * k).turn('coatR', 0, 0, -0.35 * k);
  },
};

export const PERSONAS: Record<BirdId, Persona> = { mochi, greg, twoguys, tony, vex, kevin, win98, pablo };
