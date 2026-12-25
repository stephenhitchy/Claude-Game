import { deck } from '../audio.ts';
import { app } from '../store.ts';
import { LAYERS, perform, RATE, type Layer } from './compose.ts';
import { type Cue, desk, WALL } from './desk.ts';

interface Band {
  sources: AudioBufferSourceNode[];
  faders: Record<Layer, GainNode>;
  wall: BiquadFilterNode;
  out: GainNode;
}
let band: Band | null = null;
let practising = false;
let quiet = false;

/** Milliseconds of work at a time, so writing a song never costs anybody a frame. */
const BITE = 5;

/** Is there music at the moment? Sounds that imitate it stay out of its way. */
export const playing = (): boolean => band !== null && !app.get().settings.muted && app.get().settings.music > 0.01;

/** Works the tune out, a few notes between frames, then starts it. Safe to call as often as you like. */
export function rehearse(now = false): void {
  const d = deck();
  const { muted, music } = app.get().settings;
  if (band || practising || !d || (!now && (muted || music <= 0.01))) return;
  practising = true;
  const parts: Array<Float32Array<ArrayBuffer>> = [];
  let job = perform(LAYERS[0]);
  const work = () => {
    const until = performance.now() + BITE;
    do {
      const r = job.next();
      if (!r.done) continue;
      parts.push(r.value);
      if (parts.length === LAYERS.length) return start(parts);
      job = perform(LAYERS[parts.length]!);
    } while (now || performance.now() < until);
    setTimeout(work, 12);
  };
  work();
}

const PAN: Record<Layer, number> = { drums: 0, bass: 0, keys: -0.28, lead: 0.24, heat: 0.12 };

function start(parts: ReadonlyArray<Float32Array<ArrayBuffer>>): void {
  practising = false;
  const d = deck();
  if (!d) return;
  const { ctx } = d;
  const wall = ctx.createBiquadFilter();
  wall.type = 'lowpass';
  wall.Q.value = 0.4;
  wall.frequency.value = WALL;
  const out = ctx.createGain();
  out.gain.value = 0;
  wall.connect(out).connect(d.out);
  const at = ctx.currentTime + 0.06;
  const faders = {} as Band['faders'];
  const sources = LAYERS.map((l, i) => {
    const buffer = ctx.createBuffer(1, parts[i]!.length, RATE);
    buffer.copyToChannel(parts[i]!, 0);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const g = (faders[l] = ctx.createGain());
    g.gain.value = 0;
    const pan = ctx.createStereoPanner();
    pan.pan.value = PAN[l];
    src.connect(g).connect(pan).connect(wall);
    // All five on the same sample, or it is not a band.
    src.start(at);
    return src;
  });
  band = { sources, faders, wall, out };
}

/** Move the sliders. Call it whenever; it only ever glides. */
export function conduct(cue: Cue): void {
  if (!band) return;
  const d = deck()!;
  const t = d.ctx.currentTime;
  const k = desk(cue);
  // The round drops in; everything else drifts.
  const slow = cue.scene === 'playing' ? 0.05 : 0.35;
  for (const l of LAYERS) band.faders[l].gain.setTargetAtTime(k.levels[l], t, slow);
  band.wall.frequency.setTargetAtTime(Math.min(k.open, d.ctx.sampleRate * 0.45), t, cue.scene === 'playing' ? 0.07 : 0.22);
  band.out.gain.setTargetAtTime(quiet ? 0 : k.gain, t, 0.15);
  for (const s of band.sources) s.playbackRate.setTargetAtTime(k.rate, t, 0.25);
}

// Waiting in another tab for friends should not come with a bass line.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    quiet = document.hidden;
    const d = deck();
    if (band && d) band.out.gain.setTargetAtTime(quiet ? 0 : 0.7, d.ctx.currentTime, 0.12);
  });
}
