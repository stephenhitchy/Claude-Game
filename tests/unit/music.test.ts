import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHANGES, LAYERS, LENGTH, perform, STEP } from '../../src/client/music/compose.ts';
import { type Cue, desk } from '../../src/client/music/desk.ts';

const play = (l: (typeof LAYERS)[number]) => {
  const g = perform(l);
  let bites = 0;
  for (;;) {
    const r = g.next();
    if (r.done) return { data: r.value, bites };
    bites++;
  }
};
const db = (x: Float32Array) => 20 * Math.log10(Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length));

test('five parts of one song: the same length, loud enough, never too loud, and in small bites', () => {
  const sum = new Float32Array(LENGTH);
  for (const l of LAYERS) {
    const { data, bites } = play(l);
    assert.equal(data.length, LENGTH, l);
    assert.ok(data.every(Number.isFinite), `${l} has a hole in it`);
    assert.ok(db(data) > -36 && db(data) < -16, `${l} plays at ${db(data).toFixed(1)} dB`);
    assert.ok(bites >= 8, `${l} would hold up a frame`);
    data.forEach((v, i) => (sum[i]! += v));
  }
  const peak = sum.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak < 1.6, `all together it peaks at ${peak.toFixed(2)}`);
});

test('the join is not a join: notes ring on past the end', () => {
  for (const l of ['bass', 'keys', 'lead'] as const) {
    const { data } = play(l);
    let worst = 0;
    for (let i = 1; i < LENGTH; i++) worst = Math.max(worst, Math.abs(data[i]! - data[i - 1]!));
    assert.ok(Math.abs(data[0]! - data[LENGTH - 1]!) <= worst, `${l} clicks every eight bars`);
  }
});

test('the same tune every time, on every computer', () => {
  assert.deepEqual(play('drums').data.slice(0, 4000), play('drums').data.slice(0, 4000));
});

test('the tune fits the chords: no held note is a semitone from what the piano is playing under it', () => {
  // Listen for the strongest pitch in the middle of each long note, and check it against the chord.
  const { data } = play('lead');
  for (const [bar, step, midi] of [[0, 10, 74], [2, 10, 74], [4, 10, 72], [5, 10, 81], [6, 10, 74]] as const) {
    const at = (bar * 16 + step + 2) * STEP;
    const power = (m: number) => {
      const w = (2 * Math.PI * 440 * 2 ** ((m - 69) / 12)) / 32_000;
      let [re, im] = [0, 0];
      for (let i = 0; i < STEP * 2; i++) {
        re += data[at + i]! * Math.cos(w * i);
        im += data[at + i]! * Math.sin(w * i);
      }
      return re * re + im * im;
    };
    assert.ok(power(midi) > power(midi - 2) * 4 && power(midi) > power(midi + 2) * 4, `bar ${bar + 1} is not playing ${midi}`);
    const chord = CHANGES[bar]!;
    for (const k of chord.keys) assert.notEqual((((midi - k) % 12) + 12) % 12, 1, `${midi} grinds against ${k} in bar ${bar + 1}`);
  }
});

const cue = (c: Partial<Cue>): Cue => ({ scene: 'playing', door: 6, heat: false, lastCall: false, dead: false, inside: false, since: 30, ...c });
test('where you are decides what you hear', () => {
  const far = desk(cue({ scene: 'lobby', door: 12 }));
  const near = desk(cue({ scene: 'lobby', door: 1 }));
  const round = desk(cue({}));
  assert.ok(far.open < 400 && near.open > far.open * 3 && round.open > near.open * 4, 'a wall, a door, and the street');
  assert.ok(desk(cue({ dead: true })).open < 500, 'being flattened muffles it');
  assert.equal(desk(cue({ since: 5 })).levels.lead, 0, 'the tune waits its turn');
  assert.equal(round.levels.heat, 0);
  assert.ok(desk(cue({ heat: true })).levels.heat > 0.5, 'something to fight over');
  const last = desk(cue({ lastCall: true }));
  assert.ok(last.rate > 1.1 && last.levels.heat === 1, 'faster, higher and more of it');
  assert.equal(round.rate, 1);
  assert.ok(desk(cue({ scene: 'results', inside: true })).open > 10_000 && desk(cue({ scene: 'results' })).open < 500, 'only the winner hears it properly');
});
