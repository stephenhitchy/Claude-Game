import { makeRng } from '../../shared/sim/rng.ts';

/**
 * "Two Drink Minimum", the only record The Roost owns. Eight bars of D minor
 * at 108, written for this game and worked out here one sample at a time, so
 * there is nothing to download and nothing to license.
 *
 * Five layers of exactly the same length. They loop together, and the game
 * decides how much of each you hear (see index.ts). Notes that ring past the
 * end carry on at the beginning, so the join is not a join.
 */
export const RATE = 32_000;
/** Samples in a sixteenth note. A whole number, or five loops would drift apart. */
export const STEP = 4440;
export const BARS = 8;
export const LENGTH = STEP * 16 * BARS;
export const LAYERS = ['drums', 'bass', 'keys', 'lead', 'heat'] as const;
export type Layer = (typeof LAYERS)[number];

const { sin, exp, tanh, PI, min, max } = Math;
const TAU = PI * 2;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Every second sixteenth is late. How late is the difference between funk and a ringtone. */
const SWING = 0.17;
const when = (bar: number, step: number) => (bar * 16 + step + (step % 2 === 1 ? SWING : 0)) * STEP;

/** A sawtooth with its corners softened, so high notes do not fizz. */
function saw(p: number, dt: number): number {
  let v = 2 * p - 1;
  if (p < dt) {
    const t = p / dt;
    v -= t + t - t * t - 1;
  } else if (p > 1 - dt) {
    const t = (p - 1) / dt;
    v -= t * t + t + t + 1;
  }
  return v;
}

class Tape {
  readonly data = new Float32Array(LENGTH);
  /** Lay a sound down at `at`, wrapping round. `f` is given seconds since it started. */
  lay(at: number, secs: number, f: (t: number, i: number) => number): void {
    const n = Math.floor(secs * RATE);
    const from = Math.round(at);
    for (let i = 0; i < n; i++) {
      const k = (from + i) % LENGTH;
      this.data[k] = this.data[k]! + f(i / RATE, i);
    }
  }
  /** Repeats, quieter each time, landing off the beat. */
  echo(steps: number, k: number, times = 3): void {
    const dry = this.data.slice();
    for (let n = 1, g = k; n <= times; n++, g *= k) {
      const d = Math.round(steps * n * STEP);
      // Each repeat is a little duller than the last.
      let low = 0;
      const soft = 0.55 / n;
      for (let i = 0; i < LENGTH; i++) {
        low += (dry[i]! - low) * soft;
        const j = (i + d) % LENGTH;
        this.data[j] = this.data[j]! + low * g;
      }
    }
  }
}

/* ---------- the chords ---------- */

type Chord = { root: number; third: number; keys: readonly number[] };
const Dm: Chord = { root: 38, third: 3, keys: [53, 57, 60, 64] };
const G13: Chord = { root: 43, third: 4, keys: [53, 57, 59, 64] };
const Bb: Chord = { root: 34, third: 4, keys: [53, 57, 60, 62] };
const A7: Chord = { root: 33, third: 4, keys: [55, 61, 64, 72] };
export const CHANGES: readonly Chord[] = [Dm, Dm, G13, G13, Bb, A7, Dm, A7];

/* ---------- the band ---------- */

const KICKS = [[0, 6, 10], [0, 3, 10], [0, 6, 10], [0, 3, 8, 11]] as const;

function* drums(t: Tape): Generator<void> {
  const rnd = makeRng(108);
  const kick = (at: number, k: number) => t.lay(at, 0.34, (s) => {
    const p = 47 * s + (92 / 30) * (1 - exp(-30 * s));
    return k * (sin(TAU * p) * exp(-s * 9.5) * 0.95 + (s < 0.004 ? (1 - s / 0.004) * 0.3 : 0));
  });
  const snare = (at: number, k: number) => {
    let low = 0;
    let band = 0;
    t.lay(at, 0.24, (s) => {
      const n = rnd() * 2 - 1;
      // Something between a snare drum and somebody shutting a till.
      low += (n - low) * 0.42;
      band += (low - band) * 0.09;
      return k * ((low - band) * exp(-s * 21) * 0.85 + sin(TAU * (186 * s - 60 * s * s)) * exp(-s * 26) * 0.42);
    });
  };
  const hat = (at: number, k: number, open: boolean) => {
    let was = 0;
    let was2 = 0;
    t.lay(at, open ? 0.26 : 0.06, (s) => {
      const n = rnd() * 2 - 1;
      const v = n - 2 * was + was2;
      was2 = was;
      was = n;
      return k * v * 0.16 * exp(-s * (open ? 13 : 78));
    });
  };
  for (let bar = 0; bar < BARS; bar++) {
    for (const s of KICKS[bar % 4]!) kick(when(bar, s), s === 0 ? 1 : 0.8);
    snare(when(bar, 4), 0.8);
    snare(when(bar, 12), 0.85);
    for (const s of [7, 9, 15]) if ((bar + s) % 3) snare(when(bar, s), 0.13);
    for (let s = 0; s < 16; s++) hat(when(bar, s), s % 4 === 2 ? 0.62 : s % 2 ? 0.17 : 0.36, bar % 2 === 1 && s === 14);
    // Round the houses and back to the top.
    if (bar === BARS - 1) for (const [s, k] of [[13, 0.4], [14, 0.55], [15, 0.75]] as const) snare(when(bar, s), k);
    yield;
  }
}

/** [step, semitones above the root, length in steps, how hard]. T is the chord's third. */
const T = 99;
const LINES = [
  [[0, 0, 2.4, 1], [3, 12, 0.7, 0.8], [6, 10, 0.9, 0.75], [7, 12, 0.7, 0.85], [10, 0, 1.4, 0.95], [12, T, 0.9, 0.8], [13, 5, 0.9, 0.8], [14, 7, 1.5, 0.9]],
  [[0, 0, 1.6, 1], [2, 0, 0.5, 0.4], [3, 12, 0.7, 0.85], [6, 10, 1.2, 0.8], [8, 7, 0.9, 0.85], [10, 5, 0.9, 0.8], [11, T, 0.8, 0.75], [12, 0, 1.8, 0.95]],
] as const;

function* bass(t: Tape): Generator<void> {
  const pluck = (at: number, midi: number, steps: number, k: number) => {
    const f = hz(midi);
    const hold = (steps * STEP) / RATE;
    let p = 0;
    let [a, b] = [0, 0];
    t.lay(at, hold + 0.09, (s) => {
      p = (p + f / RATE) % 1;
      const raw = saw(p, f / RATE) * 0.62 + (p < 0.5 ? 0.34 : -0.34);
      // A filter that opens with the pluck and closes on the way out.
      const c = min(0.9, (150 + f * 1.4 + 1500 * k * exp(-s * 17)) * (TAU / RATE));
      a += c * (raw - a);
      b += c * (a - b);
      const env = min(1, s / 0.004) * exp(-s * 1.7) * (s > hold ? max(0, 1 - (s - hold) / 0.09) : 1);
      return tanh((b * 1.5 + sin(TAU * p) * 0.55) * 1.2) * env * k * 0.6;
    });
  };
  for (let bar = 0; bar < BARS; bar++) {
    const c = CHANGES[bar]!;
    for (const [s, up, len, k] of LINES[bar % 2]!) pluck(when(bar, s), c.root + (up === T ? c.third : up), len, k);
    // Lean into whatever comes next from a semitone below.
    if (bar % 2) pluck(when(bar, 15), CHANGES[(bar + 1) % BARS]!.root - 1 + (CHANGES[(bar + 1) % BARS]!.root < 36 ? 12 : 0), 0.8, 0.7);
    yield;
  }
}

function* keys(t: Tape): Generator<void> {
  /** An electric piano that has had drinks put on it. */
  const chord = (at: number, notes: readonly number[], steps: number, k: number) => {
    const hold = (steps * STEP) / RATE;
    notes.forEach((m, n) => {
      const f = hz(m);
      const late = n * 0.004 * RATE;
      t.lay(at + late, hold + 0.16, (s) => {
        const env = min(1, s / 0.003) * exp(-s * 2.6) * (s > hold ? max(0, 1 - (s - hold) / 0.16) : 1);
        const bark = 1.9 * k * exp(-s * 9) + 0.25;
        const trem = 1 - 0.16 * (0.5 + 0.5 * sin(TAU * 5.4 * s));
        return sin(TAU * f * s + bark * sin(TAU * f * s) + 0.35 * exp(-s * 30) * sin(TAU * f * 14 * s)) * env * trem * k * 0.15;
      });
    });
  };
  /** And a clavinet, mostly the damper. */
  const chip = (at: number, midi: number, k: number) => {
    const f = hz(midi);
    let p = 0;
    let [a, b] = [0, 0];
    t.lay(at, 0.12, (s) => {
      p = (p + f / RATE) % 1;
      const raw = saw(p, f / RATE) - saw((p + 0.22) % 1, f / RATE);
      a += 0.5 * (raw - a);
      b += 0.09 * (a - b);
      return (a - b) * exp(-s * 34) * k * 0.2;
    });
  };
  const RIFF = [[0, 62, 0.8], [2, 62, 0.35], [3, 65, 0.7], [6, 67, 0.8], [7, 68, 0.5], [8, 67, 0.45], [10, 65, 0.7], [12, 62, 0.4], [14, 60, 0.65], [15, 62, 0.75]] as const;
  for (let bar = 0; bar < BARS; bar++) {
    const { keys: notes } = CHANGES[bar]!;
    for (const [s, len, k] of bar % 2 ? ([[0, 3.4, 0.95], [6, 0.8, 0.7], [10, 0.7, 0.6], [11, 2.6, 0.8]] as const) : ([[2, 0.8, 0.7], [7, 3.2, 0.95], [13, 0.8, 0.65]] as const)) {
      chord(when(bar, s), notes, len, k);
      yield;
    }
    for (const [s, m, k] of RIFF) if ((bar * 7 + s) % 5 !== 1) chip(when(bar, s), m + (notes === A7.keys && m === 60 ? 1 : 0), k);
    yield;
  }
  t.echo(3, 0.2, 2);
}

/** [bar, step, note, length in steps]. Somebody out there is hooting along. */
const TUNE = [
  [0, 8, 69, 1.7], [0, 10, 74, 5], [1, 4, 72, 0.9], [1, 6, 69, 3],
  [2, 8, 71, 1.7], [2, 10, 74, 5], [3, 4, 76, 0.9], [3, 6, 74, 2], [3, 9, 71, 4],
  [4, 0, 74, 2.6], [4, 3, 77, 2.6], [4, 6, 76, 1.8], [4, 8, 74, 1.8], [4, 10, 72, 4],
  [5, 0, 73, 2.6], [5, 3, 76, 2.6], [5, 6, 79, 1.8], [5, 8, 82, 1.6], [5, 10, 81, 5],
  [6, 8, 69, 1.7], [6, 10, 74, 6], [7, 4, 72, 0.9], [7, 6, 69, 3.4], [7, 12, 64, 2],
] as const;

function* lead(t: Tape): Generator<void> {
  const rnd = makeRng(27);
  for (const [bar, step, midi, len] of TUNE) {
    const f = hz(midi);
    const hold = (len * STEP) / RATE;
    let p = 0;
    let air = 0;
    t.lay(when(bar, step), hold + 0.12, (s) => {
      // Scooped up into, like every hoot, and shaky once it is held.
      const bend = 1 - 0.09 * exp(-s * 26) + 0.007 * sin(TAU * 5.6 * s) * min(1, max(0, (s - 0.16) * 5));
      p += (f * bend) / RATE;
      air += (rnd() * 2 - 1 - air) * 0.16;
      const env = min(1, s / 0.035) * (0.75 + 0.25 * exp(-s * 5)) * (s > hold ? max(0, 1 - (s - hold) / 0.12) : 1);
      return (sin(TAU * p) + 0.24 * sin(TAU * 2 * p) + 0.1 * sin(TAU * 3 * p) + air * 0.5 * exp(-s * 9)) * env * 0.24;
    });
    yield;
  }
  t.echo(3, 0.42);
}

/** For when there is something to run at. Clockwork, cowbell and no patience. */
function* heat(t: Tape): Generator<void> {
  const rnd = makeRng(9);
  const block = (at: number, f: number, k: number) => t.lay(at, 0.09, (s) => k * (sin(TAU * f * s) + 0.4 * sin(TAU * f * 2.71 * s)) * exp(-s * 62) * 0.34);
  const bell = (at: number, k: number) => t.lay(at, 0.3, (s) => {
    const sq = (f: number) => (sin(TAU * f * s) > 0 ? 1 : -1);
    return k * (sq(562) + sq(845)) * exp(-s * 15) * 0.075;
  });
  const shake = (at: number, k: number) => {
    let was = 0;
    t.lay(at, 0.075, (s) => {
      const n = rnd() * 2 - 1;
      const v = n - was;
      was = n;
      return k * v * min(1, s / 0.018) * exp(-s * 44) * 0.2;
    });
  };
  const stab = (at: number, midi: number, k: number) => {
    const f = hz(midi);
    let [p, q, a, b] = [0, 0.3, 0, 0];
    t.lay(at, 0.24, (s) => {
      p = (p + f / RATE) % 1;
      q = (q + (f * 1.008) / RATE) % 1;
      const c = min(0.9, (500 + 3400 * exp(-((s - 0.05) ** 2) * 500)) * (TAU / RATE));
      a += c * (saw(p, f / RATE) + saw(q, f / RATE) - a);
      b += c * (a - b);
      return tanh(b) * min(1, s / 0.01) * exp(-s * 9) * k * 0.24;
    });
  };
  for (let bar = 0; bar < BARS; bar++) {
    for (let s = 0; s < 16; s++) {
      shake(when(bar, s), s % 4 === 0 ? 0.75 : 0.45);
      if (s % 2 === 0) block(when(bar, s), s % 4 ? 760 : 1010, s % 4 ? 0.7 : 1);
    }
    for (const s of [2, 6, 11, 14]) bell(when(bar, s), s === 11 ? 1 : 0.7);
    const { root } = CHANGES[bar]!;
    const top = (root % 12) + 60;
    for (const [s, up] of [[0, 0], [3, 0], [6, 3]] as const) stab(when(bar, s), top + up, s ? 0.75 : 1);
    if (bar % 2) for (const [i, s] of [12, 13, 14, 15].entries()) stab(when(bar, s), top + i * 2, 0.5 + i * 0.12);
    yield;
  }
}

const BAND: Record<Layer, (t: Tape) => Generator<void>> = { drums, bass, keys, lead, heat };
/** How loud each one is played, so that all five at once is a band and not an argument. */
const MIX: Record<Layer, number> = { drums: 0.62, bass: 0.62, keys: 0.8, lead: 0.62, heat: 0.5 };

/** Plays one layer. Yields after every few notes, so a browser can do something else in between. */
export function* perform(layer: Layer): Generator<void, Float32Array<ArrayBuffer>> {
  const t = new Tape();
  yield* BAND[layer](t);
  const g = MIX[layer];
  for (let i = 0; i < LENGTH; i++) t.data[i] = tanh(t.data[i]! * g);
  if (layer === 'bass' || layer === 'keys') {
    // Everything ducks for the kick drum. It is the bouncer of the rhythm section.
    for (let bar = 0; bar < BARS; bar++) for (const s of KICKS[bar % 4]!) {
      const at = Math.round(when(bar, s));
      for (let i = 0; i < 5200; i++) t.data[(at + i) % LENGTH]! *= 1 - 0.38 * min(1, i / 60) * exp(-i / 1500);
    }
  }
  return t.data as Float32Array<ArrayBuffer>;
}
