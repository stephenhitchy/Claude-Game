import { app } from './store.ts';

/**
 * Every sound is synthesised here, so there are no audio files to license or
 * download. Phones keep audio locked until a tap; `unlock` handles that.
 */
let ctx: AudioContext | null = null;
let out: GainNode | null = null;

export function unlock(): void {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    out.connect(limiter).connect(ctx.destination);
    applyVolume();
    app.subscribe(applyVolume);
  }
  if (ctx.state !== 'running') void ctx.resume();
}
function applyVolume(): void {
  const { volume, muted } = app.get().settings;
  if (out && ctx) out.gain.setTargetAtTime(muted ? 0 : volume * 0.6, ctx.currentTime, 0.02);
}

interface Tone {
  f: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  len?: number;
  gain?: number;
}
function tone({ f, to, type = 'triangle', at = 0, len = 0.12, gain = 0.3 }: Tone): void {
  if (!ctx || !out || ctx.state !== 'running') return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(len: number, from: number, to: number, gain: number, at = 0): void {
  if (!ctx || !out || ctx.state !== 'running') return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.9;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5, len + 0.05);
}

export const sfx = {
  tap: () => tone({ f: 520, to: 700, len: 0.06, gain: 0.14 }),
  ready: () => [523, 784].forEach((f, i) => tone({ f, at: i * 0.07, len: 0.14, gain: 0.22 })),
  join: () => [392, 523, 659].forEach((f, i) => tone({ f, at: i * 0.06, len: 0.12, gain: 0.18 })),
  /** Pitch climbs with your score, so a hot streak sounds like one. */
  grab: (score: number) => {
    const f = 440 * 2 ** (Math.min(score, 19) / 12);
    tone({ f, to: f * 1.5, type: 'square', len: 0.09, gain: 0.12 });
  },
  pie: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, at: i * 0.05, type: 'square', len: 0.12, gain: 0.1 })),
  dash: () => noise(0.2, 700, 2600, 0.35),
  bump: () => {
    tone({ f: 190, to: 60, type: 'sine', len: 0.18, gain: 0.6 });
    noise(0.12, 1200, 300, 0.4);
  },
  lose: () => tone({ f: 330, to: 140, type: 'sawtooth', len: 0.28, gain: 0.14 }),
  horn: () => [370, 466].forEach((f) => [0, 0.2].forEach((at) => tone({ f, at, type: 'square', len: 0.15, gain: 0.09 }))),
  tick: () => tone({ f: 587, len: 0.1, gain: 0.28 }),
  go: () => [587, 880].forEach((f) => tone({ f, len: 0.4, gain: 0.24 })),
  lastCall: () => [0, 0.16, 0.32].forEach((at) => tone({ f: 988, at, type: 'square', len: 0.12, gain: 0.1 })),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, at: i * 0.11, type: 'square', len: 0.2, gain: 0.11 })),
  end: () => [659, 587, 523].forEach((f, i) => tone({ f, at: i * 0.14, len: 0.26, gain: 0.2 })),
};

/** Android only; iPhone Safari has no vibration support. */
export function buzz(ms: number): void {
  if (!app.get().settings.muted) navigator.vibrate?.(ms);
}
