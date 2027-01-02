import { PowerAudio } from './powerAudio.ts';
import { gaze } from './gaze.ts';
import { detailCue, DetailAudio } from './detailAudio.ts';
import { actionPitch, standby, standbyCue } from './standbyAudio.ts';
import { Crossing, MapSound, hazardCue, hazardMix, toolCue, toolMix } from './mapAudio.ts';
import { Footwork, Hands, arrivalCue, pickupCue, menuMix, moveMix, pickupMix, stockMix } from './feedbackAudio.ts';
import type { StageSource } from './stageTypes.ts';
import type { WorldView } from './net/game.ts';
import { OwlAudio } from './owlAudio.ts';
import { impacts, machinery, environmentCue, hitMix } from './environmentAudio.ts';
import { ItemAudio, itemCue, SampleBank } from './itemAudio.ts';
import { THING_KINDS } from '../shared/sim/chaos/things.ts';
import { aimed, RARITIES, weapon, weaponFromCode, type DamageKind, type WeaponId } from '../shared/sim/chaos/weapons.ts';
import type { ActId, RoundEvent } from '../shared/sim/round.ts';
import { rumble } from './gamepad.ts';
import { app } from './store.ts';

/**
 * Short item recordings share the FX bus with the synthesised sounds. Browsers keep audio locked until a click; `unlock` handles that.
 *
 * Three channels: `fx` for things you can see, `crowd` for reactions and stings,
 * and `music`, which lives in music/.
 */
type Channel = 'fx' | 'crowd' | 'music';
let ctx: AudioContext | null = null;
let turning = { s: -1, t: -1000 };
const hands = new Hands();
let cast: OwlAudio | undefined;
export function playCast(...args: Parameters<OwlAudio['play']>) {
  return cast?.play(...args);
}
let power: PowerAudio | undefined;
let street: SampleBank<keyof typeof impacts> | undefined;
let machines: SampleBank<keyof typeof machinery> | undefined;
let menus: SampleBank<keyof typeof menuMix> | undefined;
let movement: SampleBank<keyof typeof moveMix> | undefined;
let pickups: SampleBank<keyof typeof pickupMix> | undefined;
let arrivals: SampleBank<keyof typeof stockMix> | undefined;
let locationAudio: MapSound | undefined;
let hazards: SampleBank<keyof typeof hazardMix> | undefined;
let tools: SampleBank<keyof typeof toolMix> | undefined;
let details: DetailAudio | undefined;
let latest: SampleBank<keyof typeof standby> | undefined;
let items: ItemAudio | undefined;
let master: GainNode | null = null;
/** Between everything and the speakers: ears that have just had something go off next to them. */
let ears: { low: BiquadFilterNode; lull: GainNode; street: GainNode; crowd: GainNode; ring: GainNode | null; was: string } | null = null;
const bus: Partial<Record<Channel, GainNode>> = {};

export function unlock(): void {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    const [low, lull, outside, crowd] = [ctx.createBiquadFilter(), ctx.createGain(), ctx.createGain(), ctx.createGain()];
    low.type = 'lowpass';
    low.frequency.value = 20000;
    low.Q.value = 0.4;
    ears = { low, lull, street: outside, crowd, ring: null, was: '' };
    master.connect(low).connect(lull).connect(limiter).connect(ctx.destination);
    crowd.connect(master);
    for (const ch of ['fx', 'crowd', 'music'] as const) {
      bus[ch] = ctx.createGain();
      bus[ch]!.connect(ch === 'fx' ? master : crowd);
    }
    items = new ItemAudio(ctx, bus.fx!);
    void items.load();
    const ambience = ctx.createGain();
    ambience.connect(ears.street).connect(bus.fx!);
    locationAudio = new MapSound(ctx, bus.fx!, bus.crowd!, ambience);
    power = new PowerAudio(ctx, bus.fx!, ambience);
    void power.load();
    hazards = new SampleBank(ctx, bus.fx!, hazardMix, 5);
    tools = new SampleBank(ctx, bus.fx!, toolMix, 5);
    void locationAudio.load();
    void hazards.load();
    void tools.load();
    details = new DetailAudio(ctx, bus.fx!);
    void details.load();
    latest = new SampleBank(ctx, bus.fx!, standby, 5);
    void latest.load();
    menus = new SampleBank(ctx, bus.fx!, menuMix, 3, true);
    movement = new SampleBank(ctx, bus.fx!, moveMix, 4);
    pickups = new SampleBank(ctx, bus.fx!, pickupMix, 5, true);
    arrivals = new SampleBank(ctx, bus.fx!, stockMix, 5, true);
    void menus.load();
    void movement.load();
    void pickups.load();
    void arrivals.load();
    street = new SampleBank(ctx, bus.fx!, impacts, 4);
    machines = new SampleBank(ctx, bus.fx!, machinery, 4, true);
    void street.load();
    void machines.load();
    cast = new OwlAudio(ctx, bus.crowd!);
    void cast.load();
    applyVolume();
    app.subscribe(applyVolume);
  }
  // Firefox rejects a pending resume when the page closes. Nothing to do about it.
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
function applyVolume(): void {
  if (!ctx || !master) return;
  const { volume, muted, effects, crowd, music } = app.get().settings;
  master.gain.setTargetAtTime(muted ? 0 : volume * 0.6, ctx.currentTime, 0.02);
  bus.fx!.gain.setTargetAtTime(effects, ctx.currentTime, 0.02);
  bus.crowd!.gain.setTargetAtTime(crowd, ctx.currentTime, 0.02);
  bus.music!.gain.setTargetAtTime(music, ctx.currentTime, 0.02);
}
/**
 * What Zero Hour does to everything else you can hear (render3d/doom.ts). `dread` turns the street and the band down as it gets
 * nearer, `hush` is the half second of nothing before it, and `since` is seconds after it: the blast itself comes through whole, and
 * then it is as if you were under water for a while. It moves faders and one filter. It plays nothing over anybody's recordings.
 */
export function muffle(dread: number, hush: number, since: number): void {
  if (!ctx || !ears || !ready()) return;
  const now = ctx.currentTime;
  const deaf = since > 0.45 && since < 5.5 ? (1 - (since - 0.45) / 5.05) ** 1.5 : 0;
  // Only when something has changed. Faders that are told the same thing sixty times a second start to crackle.
  const step = (v: number) => Math.round(v * 24);
  const key = `${step(dread)}/${step(hush)}/${step(deaf)}`;
  if (key === ears.was) return;
  ears.was = key;
  ears.street.gain.setTargetAtTime((1 - 0.8 * dread) * (1 - 0.6 * deaf), now, 0.09);
  ears.crowd.gain.setTargetAtTime((1 - 0.72 * dread) * (1 - 0.75 * deaf), now, 0.09);
  ears.lull.gain.setTargetAtTime(1 - 0.93 * hush, now, hush > 0.5 ? 0.035 : 0.004);
  ears.low.frequency.setTargetAtTime(20000 * (420 / 20000) ** deaf, now, 0.05);
  if (deaf <= 0.02) {
    ears.ring = null;
    return;
  }
  if (ears.ring) return;
  // Two thin notes, hardly there. ChatGPT is asked for a better one in AUDIO_EVENTS.md.
  const g = (ears.ring = ctx.createGain());
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.011, now + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
  g.connect(ears.lull);
  for (const hz of [3150, 4720]) {
    const o = ctx.createOscillator();
    o.frequency.value = hz;
    o.connect(g);
    o.start(now);
    o.stop(now + 4.5);
  }
}
/** Somewhere to plug a band in, once a click has unlocked the sound. */
export const deck = (): { ctx: AudioContext; out: AudioNode } | null => (ctx ? { ctx, out: bus.music! } : null);
const ready = () => ctx !== null && ctx.state === 'running';
/** A few percent either way, so nothing sounds copied and pasted. */
const vary = (n: number, by = 0.07) => n * (1 + (Math.random() * 2 - 1) * by);

/** Whose handle is squeaking, and when it next will. */
const squeaks = new Map<number, ReturnType<typeof setTimeout>>();

interface Tone {
  f: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  len?: number;
  gain?: number;
  attack?: number;
  /** Wobble in Hz, and how far it swings. */
  vib?: [number, number];
  ch?: Channel;
}
function tone({ f, to, type = 'triangle', at = 0, len = 0.12, gain = 0.3, attack = 0.008, vib, ch = 'fx' }: Tone): void {
  if (!ready()) return;
  const t = ctx!.currentTime + at;
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  if (vib) {
    const l = ctx!.createOscillator();
    const lg = ctx!.createGain();
    l.frequency.value = vib[0];
    lg.gain.value = vib[1];
    l.connect(lg).connect(o.frequency);
    l.start(t);
    l.stop(t + len);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus[ch]!);
  o.start(t);
  o.stop(t + len + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
interface Hiss {
  from: number;
  to: number;
  len: number;
  gain: number;
  at?: number;
  q?: number;
  type?: BiquadFilterType;
  ch?: Channel;
  attack?: number;
}
function hiss({ from, to, len, gain, at = 0, q = 0.9, type = 'bandpass', ch = 'fx', attack = 0.004 }: Hiss): void {
  if (!ready()) return;
  if (!noiseBuf) {
    noiseBuf = ctx!.createBuffer(1, ctx!.sampleRate * 2, ctx!.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx!.currentTime + at;
  const src = ctx!.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx!.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(bus[ch]!);
  src.start(t, Math.random(), len + 0.05);
}

/** Keeps a pile-up from becoming a wall of noise. */
const last: Record<string, number> = {};
function every(key: string, ms: number): boolean {
  const now = performance.now();
  if (now - (last[key] ?? -1e9) < ms) return false;
  last[key] = now;
  return true;
}

/** Struck metal: partials that do not belong together, ringing at their own pace. */
function clang(f: number, k: number, len = 0.9): void {
  [1, 2.76, 5.4, 8.93, 1.51].forEach((p, i) => tone({ f: f * p, type: 'sine', len: len / (1 + i * 0.55), gain: (0.34 * k) / (1 + i * 0.7), attack: 0.002, vib: [6 + i, f * p * 0.004] }));
  hiss({ from: 5200, to: 2600, len: 0.05, gain: 0.45 * k });
}
function squeak(f = 900, k = 0.2): void {
  const a = vary(f, 0.12);
  tone({ f: a, to: a * 1.6, type: 'square', len: 0.07, gain: k });
  tone({ f: a * 1.5, to: a * 0.9, type: 'square', at: 0.08, len: 0.09, gain: k * 0.9 });
}
/** A small owl with strong feelings. */
function scream(len = 0.55, k = 0.16): void {
  const f = vary(880, 0.18);
  tone({ f, to: f * 0.55, type: 'sawtooth', len, gain: k, vib: [17, 90] });
  tone({ f: f * 2.02, to: f * 1.05, type: 'square', len: len * 0.9, gain: k * 0.35, vib: [17, 160] });
}

// Each renderer owns one tracker. Replay cuts reset it through StageSource.take.
export function movementAudio() {
  const steps = new Footwork();
  const rail = new Crossing();
  let tracked: WorldView['map'];
  let track: Parameters<Crossing['update']>[0];
  const play = (key: keyof typeof moveMix) => {
    if (movement?.play(key)) return;
    if (key === 'feel-dash' || (key === 'feel-airdash' && !movement?.play('feel-dash'))) sfx.dash();
    if (key === 'feel-flap') sfx.flap(true);
  };
  return (src: StageSource, world: WorldView) => {
    const live = src.room?.phase === 'playing' && !src.film;
    const map = src.room && (live || src.film || src.room.phase === 'countdown') ? src.room.map : undefined;
    if (tracked !== world.map) {
      tracked = world.map;
      track = tracked?.id === 'desert' ? tracked.layout.find(p => p.look === 'cart' && p.path?.loop)?.path : undefined;
    }
    if (rail.update(map === 'desert' ? track : undefined, world.tick, src.take)) hazards?.play('map-train');
    const player = src.scene !== 'title' && (src.film || src.room?.phase !== 'results')
      ? src.room?.players.find(p => p.id === src.you) : undefined;
    const owl = player && world.owls.find(o => o.slot === player.slot);
    const yaw = src.camera === 'behind' && !src.film ? gaze.yaw : -Math.PI*.75;
    locationAudio?.update(map, live, owl, yaw, src.take);
    power?.frame(world.owls, yaw,
      [src.scene,src.take,src.room?.phase,!!src.film].join('/'));
    steps.frame(owl, src.take, play);
    hands.frame(src.room?.settings.mode === 'ffa' && (live || src.film) ? owl : undefined,
      src.take, world.tick, cue => pickups?.play(cue));
    const ground = src.scene === 'lobby' ? 'lobby' : live || src.film ? map : undefined;
    details?.frame(ground, live, src.take, owl, world, player?.look.bird);
  };
}

export const sfx = {
  tap: () => tone({ f: 520, to: 700, len: 0.06, gain: 0.14 }),
  /** The setup screen has a name for each thing it does, for whoever gives them sounds of their own (AUDIO_EVENTS.md). */
  page: () => { if (!menus?.play('feel-page')) sfx.tap(); },
  pick: () => { if (!menus?.play('feel-pick')) sfx.tap(); },
  toggle: (on: boolean) => { if (!menus?.play(on ? 'feel-on' : 'feel-off')) sfx.tap(); },
  ready: () => [523, 784].forEach((f, i) => tone({ f, at: i * 0.07, len: 0.14, gain: 0.22 })),
  join: () => [392, 523, 659].forEach((f, i) => tone({ f, at: i * 0.06, len: 0.12, gain: 0.18 })),
  /** Pitch climbs with your score, so a hot streak sounds like one. */
  grab: (score: number) => {
    const f = 440 * 2 ** (Math.min(score, 19) / 12);
    tone({ f, to: f * 1.5, type: 'square', len: 0.09, gain: 0.12 });
  },
  /** Coming down, about as long as it takes to land. */
  drop: (big: boolean) => {
    tone({ f: big ? 1500 : 1900, to: big ? 260 : 420, type: 'sine', len: 2.5, gain: 0.12, vib: [8, 26], attack: 0.3 });
    tone({ f: 90, to: 30, type: 'sine', at: 2.58, len: 0.4, gain: 0.8, attack: 0.002 });
    hiss({ from: 1600, to: 200, len: 0.2, gain: 0.5, at: 2.58, type: 'lowpass' });
  },
  /** Somebody held the ring. Coins, and a lot of them. */
  jackpot: (big: boolean, mine: boolean) => {
    const k = mine ? 1 : 0.55;
    [523, 659, 784, 1047, 1319, ...(big ? [1568, 2093] : [])].forEach((f, i) => tone({ f, at: i * 0.07, type: 'square', len: 0.22, gain: 0.11 * k }));
    for (let i = 0; i < (big ? 16 : 8); i++) tone({ f: vary(2700, 0.25), type: 'triangle', at: 0.3 + Math.random() * 0.8, len: 0.06, gain: 0.1 * k });
  },
  pie: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, at: i * 0.05, type: 'square', len: 0.12, gain: 0.1 })),
  /** The bouncer: a chest full of gravel, then a door in the shape of a wing. */
  door: (go: boolean, mine: boolean) => {
    const k = mine ? 1 : 0.6;
    if (!go) {
      tone({ f: 58, to: 104, type: 'sawtooth', len: 0.46, gain: 0.3 * k, attack: 0.05, vib: [31, 9] });
      return hiss({ from: 180, to: 620, len: 0.44, gain: 0.26 * k, attack: 0.2, type: 'lowpass' });
    }
    hiss({ from: 500, to: 3600, len: 0.16, gain: 0.55 * k });
    tone({ f: 130, to: 34, type: 'sine', at: 0.05, len: 0.34, gain: 0.95 * k, attack: 0.002 });
    hiss({ from: 2400, to: 260, len: 0.13, gain: 0.55 * k, at: 0.05, type: 'lowpass' });
    // And the hands, afterwards.
    [1.18, 1.38, 1.58].forEach((at) => hiss({ from: 2600, to: 1500, len: 0.07, gain: 0.14 * k, at }));
  },
  /** The cash van: a diesel with a cough, brakes, a boiling radiator, and a getaway. */
  van: (phase: number) => {
    if (phase === 0) {
      tone({ f: 46, to: 72, type: 'sawtooth', len: 1.9, gain: 0.3, attack: 0.5, vib: [23, 7] });
      return hiss({ from: 160, to: 520, len: 1.9, gain: 0.2, attack: 0.6, type: 'lowpass' });
    }
    if (phase === 1) {
      tone({ f: 1500, to: 820, type: 'sawtooth', len: 0.42, gain: 0.07, vib: [38, 60] });
      hiss({ from: 3200, to: 900, len: 0.5, gain: 0.32 });
      [0.5, 0.74, 1.06].forEach((at, i) => tone({ f: 88 - i * 14, to: 38, type: 'sawtooth', at, len: 0.15, gain: 0.26 }));
      hiss({ from: 5200, to: 2600, len: 1.5, gain: 0.13, at: 1.2, attack: 0.2 });
      return [0, 0.5, 1, 1.5].forEach((at) => [660, 550].forEach((f, i) => tone({ f, type: 'square', at: 1 + at + i * 0.22, len: 0.16, gain: 0.045 })));
    }
    if (phase === 3) {
      tone({ f: 60, to: 190, type: 'sawtooth', len: 1.3, gain: 0.3, attack: 0.05, vib: [27, 10] });
      tone({ f: 1100, to: 1700, type: 'sawtooth', len: 0.5, gain: 0.06, vib: [41, 70] });
      hiss({ from: 900, to: 3000, len: 0.6, gain: 0.26 });
      tone({ f: 120, to: 40, type: 'square', at: 1.05, len: 0.1, gain: 0.4 });
    }
  },
  /** The duck on the casino: bolts, then a pause, then no more pause. */
  duck: (phase: number) => {
    if (phase === 1 || phase === 2) {
      tone({ f: phase === 1 ? 150 : 110, to: phase === 1 ? 210 : 260, type: 'sawtooth', len: 0.8, gain: 0.12, vib: [21, 22], attack: 0.1 });
      for (let i = 0; i < phase * 2; i++) tone({ f: vary(2300, 0.2), type: 'triangle', at: 0.5 + i * 0.13, len: 0.08, gain: 0.12 });
      return;
    }
    if (phase === 3) {
      clang(180, 0.6, 1);
      return tone({ f: 1250, to: 190, type: 'sine', len: 1, gain: 0.2, vib: [9, 40] });
    }
    tone({ f: 74, to: 24, type: 'sine', len: 0.9, gain: 1, attack: 0.002 });
    hiss({ from: 900, to: 90, len: 0.7, gain: 0.8, type: 'lowpass' });
    clang(96, 0.9, 1.8);
    // It is, after all, a rubber duck at heart.
    tone({ f: 210, to: 400, type: 'square', at: 0.16, len: 0.2, gain: 0.2 });
    tone({ f: 390, to: 170, type: 'square', at: 0.38, len: 0.34, gain: 0.18 });
  },
  /** The doors go. Then everything that was behind them. */
  vault: () => {
    clang(210, 0.7, 0.9);
    clang(330, 0.4, 0.7);
    tone({ f: 120, to: 32, type: 'sine', len: 0.5, gain: 0.9, attack: 0.002 });
    for (let i = 0; i < 26; i++) tone({ f: vary(2900, 0.3), type: 'triangle', at: 0.1 + (i / 26) ** 1.6 * 1.2, len: 0.06, gain: 0.11 });
  },
  /** The door of The Roost, which wants oil, and what is behind it. */
  doorOpen: (band = false) => {
    tone({ f: 190, to: 320, type: 'sawtooth', len: 0.5, gain: 0.07, vib: [19, 16], attack: 0.05 });
    hiss({ from: 300, to: 2400, len: 1.6, gain: 0.22, attack: 0.3 });
    // The real thing is louder than an impression of it.
    if (band) return;
    [0.15, 0.61, 1.07, 1.53].forEach((at) => tone({ f: 118, to: 44, type: 'sine', at, len: 0.24, gain: 0.7, attack: 0.002 }));
    [262, 330, 392, 494].forEach((f, i) => tone({ f, at: 0.15 + i * 0.23, type: 'square', len: 0.16, gain: 0.05 }));
  },
  /** The same, through the wall. */
  bass: () => tone({ f: 92, to: 40, type: 'sine', len: 0.26, gain: 0.55, attack: 0.004 }),
  dash: () => hiss({ from: 700, to: 2600, len: 0.2, gain: 0.35 }),
  /** Three beats of somebody who was not built for this, and a remark. */
  flap: (me: boolean) => {
    const k = me ? 1 : 0.45;
    [0, 0.075, 0.15].forEach((at, i) => hiss({ from: vary(900), to: 260, len: 0.07, gain: (0.42 - i * 0.09) * k, at, q: 1.2 }));
    tone({ f: vary(520), to: 760, type: 'triangle', at: 0.02, len: 0.13, gain: 0.13 * k, vib: [34, 60] });
  },
  bump: () => {
    tone({ f: 190, to: 60, type: 'sine', len: 0.18, gain: 0.6 });
    hiss({ from: 1200, to: 300, len: 0.12, gain: 0.4 });
  },
  lose: () => tone({ f: 330, to: 140, type: 'sawtooth', len: 0.28, gain: 0.14 }),
  horn: () => [370, 466].forEach((f) => [0, 0.2].forEach((at) => tone({ f, at, type: 'square', len: 0.15, gain: 0.09 }))),
  tick: () => tone({ f: 587, len: 0.1, gain: 0.28 }),
  go: () => [587, 880].forEach((f) => tone({ f, len: 0.4, gain: 0.24 })),
  lastCall: () => [0, 0.16, 0.32].forEach((at) => tone({ f: 988, at, type: 'square', len: 0.12, gain: 0.1 })),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, at: i * 0.11, type: 'square', len: 0.2, gain: 0.11 })),
  end: () => [659, 587, 523].forEach((f, i) => tone({ f, at: i * 0.14, len: 0.26, gain: 0.2 })),

  /* ---------- Mayhem ---------- */

  swing: (id: string) => {
    // These make their own arrangements.
    if (id === 'mic' || id === 'plunger') return;
    if (id === 'eyes' || id === 'balloons') [500, 740].forEach((f, i) => tone({ f, to: f * 1.4, type: 'sine', at: i * 0.05, len: 0.09, gain: 0.2 }));
    else if (id === 'bat') hiss({ from: 260, to: 1500, len: 0.3, gain: 0.5, q: 1.6, at: 0.14, attack: 0.09 });
    else if (id === 'pan') hiss({ from: 700, to: 2100, len: 0.14, gain: 0.32, q: 1.4, at: 0.04 });
    else hiss({ from: 1100, to: 2600, len: 0.09, gain: 0.22 });
  },
  /** Something is on its way down. The better it is, the longer the whistle and the more of a chord there is under it. */
  stocked: (tier: number) => {
    if (tier < 2 || !every(`stocked-${tier}`, 900)) return;
    [523, 659, 784, 1047, 1319].slice(0, tier + 1).forEach((f, i) => tone({ f, type: tier > 3 ? 'square' : 'triangle', at: i * 0.075, len: 0.34, gain: tier > 3 ? 0.075 : 0.09 }));
    if (tier > 3) [262, 392, 523].forEach((f) => tone({ f, type: 'sawtooth', at: 0.42, len: 0.9, gain: 0.06, attack: 0.04, vib: [5, 4] }));
  },
  /** One held note. Not a good one. */
  sing: () => {
    [466, 587, 703].forEach((f) => tone({ f: vary(f, 0.03), to: f * 1.12, type: 'sawtooth', len: 0.75, gain: 0.13, vib: [7, 26], attack: 0.03 }));
    hiss({ from: 1800, to: 3600, len: 0.6, gain: 0.25, q: 3, attack: 0.05 });
  },
  plunge: () => {
    hiss({ from: 900, to: 2400, len: 0.12, gain: 0.3 });
    tone({ f: 170, to: 540, type: 'sine', at: 0.1, len: 0.11, gain: 0.5 });
  },
  /** Rubber, letting go. Pulled too hard it is a twang, and a miss is only a plop. */
  unplug: (why: number) => {
    if (why === 2 || why === 4) tone({ f: vary(210), to: 90, type: 'sawtooth', len: 0.34, gain: 0.16, vib: [27, 70] });
    tone({ f: vary(420), to: 140, type: 'sine', len: 0.07, gain: 0.5 });
    tone({ f: vary(300), to: 980, type: 'sine', at: 0.07, len: 0.06, gain: why === 7 ? 0.12 : 0.42 });
    if (why !== 7) hiss({ from: 2600, to: 600, len: 0.05, gain: 0.3, at: 0.07, attack: 0.001 });
  },
  /** Squeak, squeak, squeaksqueaksqueak. Until somebody lets go. */
  pump: (on: boolean, slot: number) => {
    clearTimeout(squeaks.get(slot));
    squeaks.delete(slot);
    if (!on) return;
    let n = 0;
    const next = () => {
      const f = 480 + n * 62;
      if (!details?.play('pump', .8, f/590)) tone({ f, to: f * (n % 2 ? 0.72 : 1.45), type: 'triangle', len: 0.07, gain: 0.15 });
      if (++n < 14) squeaks.set(slot, setTimeout(next, Math.max(55, 170 - n * 13)));
    };
    next();
  },
  jet: (k: number) => {
    hiss({ from: 5200, to: 1500, len: 0.16 + 0.22 * k, gain: 0.3 + 0.45 * k, q: 0.7, attack: 0.002 });
    tone({ f: 190 - 60 * k, to: 48, type: 'sine', len: 0.16, gain: 0.35 + 0.4 * k });
  },
  pop: () => {
    hiss({ from: 5200, to: 900, len: 0.05, gain: 0.8, attack: 0.001 });
    tone({ f: 900, to: 240, type: 'square', at: 0.02, len: 0.09, gain: 0.1 });
  },
  grow: () => tone({ f: 70, to: 330, type: 'sawtooth', len: 0.8, gain: 0.22, vib: [16, 14], attack: 0.05 }),
  shrink: () => tone({ f: 700, to: 90, type: 'sawtooth', len: 0.7, gain: 0.14, vib: [21, 60] }),
  gulp: () => [260, 180, 340].forEach((f, i) => tone({ f, to: f * 0.5, type: 'sine', at: i * 0.09, len: 0.12, gain: 0.5 })),
  flop: () => {
    tone({ f: 120, to: 30, type: 'sine', len: 0.32, gain: 1, attack: 0.002 });
    hiss({ from: 1500, to: 200, len: 0.16, gain: 0.9, type: 'lowpass', attack: 0.002 });
  },
  alarm: () => every('alarm', 260) && [880, 660].forEach((f, i) => tone({ f, type: 'square', at: i * 0.13, len: 0.12, gain: 0.045 })),
  /** A sash window, going up. */
  sash: () => {
    hiss({ from: 300, to: 1100, len: 0.3, gain: 0.4, q: 3 });
    tone({ f: 130, to: 90, type: 'square', at: 0.3, len: 0.07, gain: 0.25 });
    [330, 294, 247].forEach((f, i) => tone({ f, type: 'sawtooth', at: 0.42 + i * 0.13, len: 0.12, gain: 0.07, ch: 'crowd', vib: [9, 22] }));
  },
  toss: () => hiss({ from: 500, to: 1900, len: 0.16, gain: 0.3, q: 2 }),
  /** Fallback for a medical cross while recordings load. */
  munch: (big: boolean) => {
    (big ? [392, 523, 659, 784] : [523, 784]).forEach((f, i) => tone({ f, at: i * 0.07, len: 0.2, gain: 0.2 }));
  },
  /** Off the end of the street, getting smaller. */
  /** A whistle that goes down for as long as they do. Yours is the loud one. */
  over: (me: boolean) => {
    const k = me ? 1 : 0.42;
    tone({ f: 1500, to: 170, type: 'sine', len: 2.45, gain: 0.24 * k, vib: [6, 16] });
    if (me) hiss({ from: 300, to: 1500, len: 2.4, gain: 0.16, type: 'bandpass', q: 0.7 });
  },
  /** And the far end of it, from up here. */
  bottom: (me: boolean) => {
    const k = me ? 1 : 0.5;
    hiss({ from: 380, to: 90, len: 0.32, gain: 0.4 * k, type: 'lowpass', q: 0.5 });
    tone({ f: 96, to: 40, type: 'sine', len: 0.26, gain: 0.42 * k });
  },
  take: () => [660, 990].forEach((f, i) => tone({ f, at: i * 0.05, len: 0.08, gain: 0.16 })),

  hit: (kind: DamageKind, amount: number, near: boolean, sampled = false) => {
    if (!every(`hit-${kind}`, 45)) return;
    const k = Math.min(1.25, 0.5 + amount / 55) * (near ? 1 : 0.55);
    // Anything that really hurts is felt under the note as well as heard in it.
    if (amount >= 20 && kind !== 'blast' && kind !== 'burn') {
      tone({ f: 84, to: 27, type: 'sine', len: 0.3, gain: 0.85 * k, attack: 0.002 });
      hiss({ from: 420, to: 70, len: 0.13, gain: 0.8 * k, type: 'lowpass', q: 0.5, attack: 0.002 });
    }
    switch (kind) {
      case 'clang':
        if (!sampled) clang(vary(410, 0.12), k);
        break;
      case 'crack':
        // Wood on something soft: a snap, a knock, and a whistle leaving.
        if (!sampled) hiss({ from: 3200, to: 900, len: 0.06, gain: 0.9 * k });
        tone({ f: vary(420), to: 160, type: 'square', len: 0.07, gain: 0.3 * k });
        tone({ f: 130, to: 55, type: 'sine', len: 0.2, gain: 0.7 * k });
        tone({ f: vary(700), to: 2100, type: 'sine', at: 0.09, len: 0.62, gain: 0.13 * k, vib: [9, 40] });
        break;
      case 'slap':
        hiss({ from: 2400, to: 1300, len: 0.07, gain: 0.7 * k, q: 0.6 });
        break;
      case 'vehicle':
        tone({ f: 105, to: 32, type: 'sine', len: 0.34, gain: 0.95 * k });
        hiss({ from: 900, to: 160, len: 0.3, gain: 0.85 * k, type: 'lowpass' });
        [294, 370].forEach((f) => tone({ f, type: 'sawtooth', at: 0.05, len: 0.5, gain: 0.1 * k }));
        break;
      case 'crush':
        tone({ f: 90, to: 30, type: 'sine', len: 0.4, gain: 1 * k });
        [660, 520, 610, 400].forEach((f, i) => tone({ f: vary(f), type: 'sawtooth', at: 0.05 + i * 0.045, len: 0.1, gain: 0.1 * k }));
        break;
      case 'shock':
        for (let i = 0; i < 6; i++) tone({ f: vary(i % 2 ? 160 : 95, 0.3), type: 'sawtooth', at: i * 0.035, len: 0.04, gain: 0.26 * k });
        hiss({ from: 6000, to: 3000, len: 0.22, gain: 0.28 * k });
        break;
      case 'burn':
        hiss({ from: 5000, to: 1800, len: 0.4, gain: 0.28 * k, q: 0.5 });
        break;
      case 'bite':
        [0, 0.07].forEach((at) => hiss({ from: 1700, to: 500, len: 0.045, gain: 0.6 * k, at }));
        break;
      case 'wall':
        tone({ f: 150, to: 45, type: 'sine', len: 0.16, gain: 0.8 * k });
        squeak(500, 0.1);
        break;
      case 'blast':
        break; // the explosion speaks for itself
      default:
        // The classic cartoon bonk
        tone({ f: vary(520), to: 210, type: 'sine', len: 0.13, gain: 0.55 * k });
        tone({ f: vary(780), to: 300, type: 'triangle', len: 0.08, gain: 0.25 * k });
    }
  },
  boom: (near: boolean) => {
    if (!every('boom', 60)) return;
    const k = near ? 1 : 0.7;
    hiss({ from: 2400, to: 60, len: 0.95, gain: 1.1 * k, type: 'lowpass', q: 0.4 });
    tone({ f: 120, to: 24, type: 'sine', len: 0.7, gain: 1.1 * k });
    hiss({ from: 5200, to: 700, len: 0.12, gain: 0.7 * k });
    // Something small and rubber survives, briefly.
    if (Math.random() < 0.4) tone({ f: 1500, to: 380, type: 'square', at: 0.75, len: 0.3, gain: 0.06 });
  },
  boing: (big: boolean) => {
    if (!every('boing', 60)) return;
    tone({ f: vary(big ? 150 : 230, 0.1), to: big ? 420 : 380, type: 'sine', len: big ? 0.42 : 0.2, gain: big ? 0.42 : 0.2, vib: [22, 40] });
  },
  /** A whole owl arriving on a pavement. `n` is how hard. */
  thud: (n: number, near: boolean) => {
    if (n < 0.4 || !every('thud', 70)) return;
    const k = Math.min(1.2, n) * (near ? 1 : 0.45);
    tone({ f: vary(118, 0.12), to: 34, type: 'sine', len: 0.12 + n * 0.12, gain: 0.8 * k, attack: 0.002 });
    hiss({ from: 1100, to: 140, len: 0.1 + n * 0.06, gain: 0.6 * k, type: 'lowpass', q: 0.5, attack: 0.002 });
    // Followed by whatever was in its pockets.
    if (n > 1) [0.13, 0.21, 0.26].forEach((at) => hiss({ from: vary(1500, 0.4), to: 500, len: 0.03, gain: 0.16 * k, at }));
  },
  squeak: () => every('squeak', 90) && squeak(),
  clank: (what: string, force: number) => {
    if (!every(`clank-${what}`, 70)) return;
    const k = Math.min(1, force / 18);
    if (what === 'pan') clang(vary(620, 0.2), 0.55 * k, 0.45);
    else if (what === 'can') tone({ f: vary(1900, 0.2), to: 900, type: 'square', len: 0.05, gain: 0.12 * k });
    else if (what === 'trash') clang(vary(240, 0.2), 0.4 * k, 0.3);
    else if (what === 'tire') tone({ f: vary(150), to: 80, type: 'sine', len: 0.14, gain: 0.5 * k });
    else if (what === 'duck') squeak(760, 0.14 * k);
    else if (what === 'statue') {
      clang(vary(118, 0.1), 0.7 * k, 1.1);
      tone({ f: 82, to: 30, type: 'sine', len: 0.3, gain: 0.9 * k, attack: 0.002 });
      tone({ f: vary(230), to: 380, type: 'square', at: 0.05, len: 0.13, gain: 0.12 * k });
    }
    else {
      tone({ f: vary(170), to: 70, type: 'sine', len: 0.12, gain: 0.45 * k });
      hiss({ from: 900, to: 300, len: 0.07, gain: 0.25 * k });
    }
  },
  smash: (what: string) => {
    if (!every(`smash-${what}`, 60)) return;
    if (['window', 'vending', 'lamp', 'sign'].includes(what)) {
      hiss({ from: 7000, to: 3500, len: 0.3, gain: 0.55, type: 'highpass' });
      for (let i = 0; i < 9; i++) tone({ f: vary(2600, 0.4), type: 'triangle', at: Math.random() * 0.4, len: 0.09, gain: 0.09 });
    } else {
      for (let i = 0; i < 5; i++) hiss({ from: vary(1400, 0.4), to: 350, len: 0.07, gain: 0.45, at: i * 0.045 });
    }
    if (what === 'hydrant') hiss({ from: 900, to: 2600, len: 1.2, gain: 0.35, attack: 0.1 });
  },
  spray: () => every('spray', 300) && hiss({ from: 800, to: 3400, len: 0.5, gain: 0.35, attack: 0.05 }),
  slip: () => {
    // Up the slide whistle, a moment to reflect, and down it.
    const f = vary(420, 0.1);
    tone({ f, to: f * 3.8, type: 'sine', len: 0.32, gain: 0.24, vib: [14, 30] });
    tone({ f: f * 3.5, to: f * 0.45, type: 'sine', at: 0.38, len: 0.32, gain: 0.2, vib: [11, 24] });
  },

  /**
   * What the umbrella, the cart, the grapple and the bottle do besides hitting people. All of these are stand-ins, so that nothing is silent
   * while the real ones are being made. AUDIO_EVENTS.md says what each one is for.
   */
  act: (s: ActId, n: number, k: number, id: WeaponId | null = null) => {
    switch (s) {
      // The Hall of Fame (HALL_OF_FAME.md). Stand-ins as well, every one of them: heavy, and none of them a joke.
      case 'shot':
        if (id === 'gunship') {
          if (!every('cannon', 80)) return;
          tone({ f: vary(105), to: 34, type: 'sine', len: 0.2, gain: 0.62 * k });
          return hiss({ from: 2200, to: 180, len: 0.2, gain: 0.42 * k, type: 'lowpass' });
        }
        if (id === 'aurum') {
          if (!every('rifle', 70)) return;
          tone({ f: vary(230, 0.05), to: 70, type: 'triangle', len: 0.07, gain: 0.5 * k });
          hiss({ from: 5200, to: 700, len: 0.07, gain: 0.5 * k, attack: 0.002 });
          return hiss({ from: 900, to: 260, at: 0.03, len: 0.16, gain: 0.12 * k });
        }
        if (id === 'sniper') {
          hiss({ from: 8000, to: 180, len: 0.34, gain: 1 * k, attack: 0.002 });
          tone({ f: 170, to: 32, type: 'sine', len: 0.36, gain: 1 * k });
          // It comes back from the far side of town, and then there is the bolt.
          hiss({ from: 1000, to: 140, at: 0.12, len: 1.2, gain: 0.2 * k, attack: 0.1 });
          return [0.5, 0.72].forEach((at, i) => tone({ f: 1500 - i * 380, to: 700, at, type: 'square', len: 0.03, gain: 0.09 * k }));
        }
        tone({ f: vary(210, 0.05), to: 36, type: 'sine', len: 0.26, gain: 1 * k });
        hiss({ from: 6500, to: 260, len: 0.2, gain: 0.85 * k, attack: 0.002 });
        return hiss({ from: 800, to: 160, at: 0.08, len: 0.6, gain: 0.16 * k, attack: 0.06 });
      case 'scope':
        return every('scope', 200) ? hiss({ from: 1600, to: 3200, len: 0.05, gain: 0.12 * k }) : undefined;
      case 'charge':
        // Five steps up, over as long as it takes.
        tone({ f: 55, to: 110, type: 'sawtooth', len: n / 100, gain: 0.1 * k, attack: 0.2 });
        return [0, 1, 2, 3, 4].forEach((i) => tone({ f: 165 * 1.5 ** i, to: 180 * 1.5 ** i, type: 'sawtooth', at: (i * n) / 500, len: n / 480, gain: (0.035 + i * 0.013) * k, attack: 0.05 }));
      case 'beam':
        tone({ f: 1500, to: 70, type: 'sawtooth', len: 0.7, gain: 0.34 * k });
        tone({ f: 90, to: 26, type: 'sine', len: 0.9, gain: 1.1 * k });
        hiss({ from: 6000, to: 200, len: 0.8, gain: 0.7 * k });
        return hiss({ from: 700, to: 90, at: 0.3, len: 1.1, gain: 0.25 * k, type: 'lowpass' });
      case 'draw':
        return hiss({ from: 220, to: 700, len: Math.min(1, n / 100), gain: 0.11 * k, attack: 0.3 });
      case 'loose':
        tone({ f: 170 + n * 0.8, to: 90, type: 'triangle', len: 0.2, gain: (0.2 + n / 350) * k });
        return hiss({ from: 3200, to: 700, len: 0.2, gain: (0.12 + n / 700) * k });
      case 'stuck':
        clang(vary(900, 0.05), 0.35 * k, 0.16);
        hiss({ from: 2600, to: 5200, len: 1.5, gain: 0.09 * k, attack: 0.4 });
        return [0.3, 0.62, 0.9, 1.12, 1.28, 1.4, 1.5, 1.58].forEach((at) => tone({ f: 1760, at, type: 'sine', len: 0.045, gain: 0.13 * k }));
      case 'punch':
        if (id === 'graviton') {
          tone({ f: 90, to: 300, type: 'sine', len: 0.22, gain: 0.5 * k });
          return hiss({ from: 260, to: 2600, len: 0.34, gain: 0.6 * k });
        }
        hiss({ from: 3800, to: 600, len: 0.12, gain: 0.55 * k, attack: 0.002 });
        clang(vary(240, 0.05), 0.5 * k, 0.3);
        tone({ f: 130, to: 42, type: 'sine', len: 0.18, gain: 0.8 * k });
        // Wound back in.
        return hiss({ from: 700, to: 1900, at: 0.2, len: 0.34, gain: 0.14 * k });
      case 'slam':
        tone({ f: 100, to: 24, type: 'sine', len: 0.8, gain: 1.2 * k });
        hiss({ from: 5200, to: 90, len: 0.28, gain: 0.8 * k, attack: 0.002 });
        clang(130, 0.7 * k, 0.9);
        // The storm goes on for a moment after the hammer has stopped.
        hiss({ from: 420, to: 60, at: 0.15, len: 1.4, gain: 0.45 * k, type: 'lowpass', attack: 0.12 });
        return [0.06, 0.14, 0.24].forEach((at) => hiss({ from: 7000, to: 2400, at, len: 0.05, gain: 0.32 * k, attack: 0.002 }));
      case 'suck':
        if (!every('suck', 260)) return;
        tone({ f: 62, to: 92, type: 'sawtooth', len: 0.34, gain: 0.12 * k, attack: 0.08 });
        return hiss({ from: 1500, to: 380, len: 0.32, gain: 0.16 * k, attack: 0.08 });
      case 'grip':
        tone({ f: 220, to: 70, type: 'sine', len: 0.22, gain: 0.55 * k });
        return tone({ f: 74, type: 'sawtooth', at: 0.08, len: 0.7, gain: 0.1 * k, vib: [7, 5] });
      case 'fling':
        tone({ f: 70, to: 260, type: 'sine', len: 0.12, gain: 0.7 * k });
        tone({ f: 260, to: 34, type: 'sine', at: 0.1, len: 0.34, gain: 0.9 * k });
        return hiss({ from: 400, to: 4200, len: 0.3, gain: 0.7 * k });
      case 'gulp':
        [220, 330, 440, 660].forEach((f, i) => tone({ f, to: f * 1.02, at: i * 0.07, type: 'triangle', len: 0.42, gain: 0.13 * k, attack: 0.03 }));
        return hiss({ from: 900, to: 5200, len: 0.45, gain: 0.14 * k, attack: 0.2 });
      case 'pop':
        hiss({ from: 8000, to: 1600, len: 0.26, gain: 0.7 * k, attack: 0.002 });
        tone({ f: 520, to: 90, type: 'sawtooth', len: 0.3, gain: 0.22 * k });
        return [3100, 2500, 3700, 2100].forEach((f, i) => tone({ f, at: 0.03 + i * 0.035, type: 'sine', len: 0.12, gain: 0.08 * k }));
      case 'vanish':
        tone({ f: 660, to: 110, type: 'sine', len: 0.7, gain: 0.2 * k, attack: 0.05 });
        return hiss({ from: 5200, to: 300, len: 0.8, gain: 0.2 * k, attack: 0.08 });
      case 'seen':
        return hiss({ from: 300, to: 4200, len: 0.4, gain: 0.18 * k, attack: 0.2 });
      case 'swarm':
        hiss({ from: 2600, to: 400, len: 0.2, gain: 0.5 * k });
        return [112, 119, 171].forEach((f, i) => tone({ f, type: 'sawtooth', at: i * 0.05, len: 1.7, gain: 0.09 * k, attack: 0.25, vib: [17 + i * 5, 11] }));
      case 'sting':
        return tone({ f: 170, to: 260, type: 'sawtooth', len: 0.1, gain: 0.16 * k, vib: [34, 24] });
      case 'air':
        // Closer, and closer.
        return Array.from({ length: 22 }, (_, i) => hiss({ from: 210, to: 90, at: i * 0.075, len: 0.065, gain: Math.min(0.55, 0.06 + i * 0.026) * k, type: 'lowpass' }));
      case 'toll':
        // Two notes and nothing friendly about either. Higher for the last three.
        [n <= 3 ? 880 : 587, n <= 3 ? 880 : 440].forEach((f, i) => tone({ f, at: i * 0.17, type: 'square', len: 0.15, gain: 0.12 * k }));
        tone({ f: 55, type: 'sine', len: 0.4, gain: 0.5 * k });
        return n >= 10 ? tone({ f: 220, to: 660, type: 'sawtooth', at: 0.1, len: 0.8, gain: 0.12 * k, attack: 0.3 }) : undefined;
      case 'last':
        tone({ f: 64, to: 20, type: 'sine', len: 2.4, gain: 1.3 * k });
        hiss({ from: 7000, to: 40, len: 2.6, gain: 1.1 * k, type: 'lowpass', attack: 0.01 });
        return hiss({ from: 900, to: 60, at: 0.4, len: 2.6, gain: 0.5 * k, type: 'lowpass', attack: 0.3 });
      case 'open':
        hiss({ from: 500, to: 2600, len: 0.12, gain: 0.4 * k });
        return tone({ f: 210, to: 330, type: 'triangle', len: 0.1, gain: 0.3 * k });
      case 'shut':
        return hiss({ from: 2200, to: 500, len: 0.09, gain: 0.25 * k });
      case 'block':
        return tone({ f: 150 + vary(20), to: 90, type: 'triangle', len: 0.16, gain: 0.55 * k });
      case 'send':
        return tone({ f: 260, to: 760, type: 'triangle', len: 0.16, gain: 0.4 * k });
      case 'catch':
        return hiss({ from: 400, to: 900, len: 0.35, gain: 0.25 * k });
      case 'broke':
        hiss({ from: 3000, to: 300, len: 0.3, gain: 0.5 * k });
        return tone({ f: 420, to: 130, type: 'sawtooth', len: 0.28, gain: 0.25 * k });
      case 'board':
      case 'shove':
        return [0, 0.05, 0.1].forEach((at, i) => tone({ f: 1500 + i * 260, at, type: 'triangle', len: 0.06, gain: 0.16 * k }));
      case 'kick':
        return hiss({ from: 700, to: 1500, len: 0.14, gain: 0.32 * k });
      case 'scoop':
        [900, 1350, 1700].forEach((f, i) => tone({ f, at: i * 0.03, type: 'square', len: 0.07, gain: 0.12 * k }));
        return tone({ f: 170, to: 80, type: 'sine', len: 0.18, gain: 0.6 * k });
      case 'crash':
        hiss({ from: 5200, to: 700, len: 0.42, gain: Math.min(0.9, 0.35 + n / 2600) * k });
        return [1900, 1420, 2350, 1180].forEach((f, i) => tone({ f: vary(f, 0.08), at: i * 0.035, type: 'square', len: 0.12, gain: 0.13 * k }));
      case 'roll':
        return [0, 0.09, 0.2, 0.27].forEach((at) => tone({ f: vary(1700 + n * 0.5, 0.25), at: at * vary(1, 0.2), type: 'triangle', len: 0.03, gain: Math.min(0.07, 0.02 + n / 30000) * k }));
      case 'spin':
        return Array.from({ length: 7 }, (_, i) => tone({ f: 900 + 240 * Math.sin(i * 1.9), to: 1200, at: i * 0.07 * (1 + i * 0.12), type: 'triangle', len: 0.05, gain: (0.12 - i * 0.012) * k }));
      case 'sign':
        hiss({ from: 5200, to: 2400, len: 0.13, gain: 0.3 * k });
        return tone({ f: 190, to: 130, at: 0.14, type: 'triangle', len: 0.08, gain: 0.45 * k });
      case 'tag':
        tone({ f: 150, to: 80, type: 'triangle', len: 0.11, gain: 0.7 * k });
        return hiss({ from: 1800, to: 500, len: 0.07, gain: 0.4 * k });
      case 'return':
        tone({ f: 130, to: 70, type: 'triangle', len: 0.14, gain: 0.8 * k });
        return [660, 520, 780].forEach((f, i) => tone({ f, at: 0.09 + i * 0.075, type: 'square', len: 0.07, gain: 0.13 * k }));
      case 'post':
        hiss({ from: 400, to: 1800, len: 0.35, gain: 0.45 * k });
        return tone({ f: 200, to: 620, type: 'triangle', len: 0.3, gain: 0.35 * k });
      case 'lapse':
        return hiss({ from: 3200, to: 900, len: 0.14, gain: 0.2 * k });
      case 'mind':
        return tone({ f: 330, to: 470, type: 'sawtooth', len: 0.08, gain: 0.12 * k });
      case 'breath':
        return hiss({ from: 500, to: 1500, len: 0.26, gain: 0.16 * k, attack: 0.18 });
      case 'honk':
        tone({ f: 420, to: 300, type: 'sawtooth', len: 0.24, gain: 0.42 * k });
        return tone({ f: 636, to: 440, type: 'square', len: 0.22, gain: 0.16 * k });
      case 'nip':
        return tone({ f: 720, to: 380, type: 'square', len: 0.05, gain: 0.25 * k });
      case 'leave':
        [0, 0.19, 0.38].forEach((at) => hiss({ from: 700, to: 300, at, len: 0.12, gain: 0.3 * k }));
        return tone({ f: 380, to: 300, type: 'sawtooth', at: 0.1, len: 0.2, gain: 0.2 * k });
      case 'bail':
        return tone({ f: 380, to: 760, type: 'triangle', len: 0.12, gain: 0.25 * k });
      case 'hook':
        return tone({ f: 320, to: 120, type: 'square', len: 0.07, gain: 0.22 * k });
      case 'reel':
        return Array.from({ length: Math.min(9, 3 + Math.round(n / 120)) }, (_, i) => tone({ f: 640 + i * 70, at: i * 0.045, type: 'square', len: 0.025, gain: 0.1 * k }));
      case 'arrive':
        return tone({ f: 300, to: 620, type: 'triangle', len: 0.1, gain: 0.22 * k });
      default:
    }
  },

  /** Each death film gets its own closing note. */
  death: (anim: string, mine: boolean, voiced = false) => {
    const k = mine ? 1 : 0.6;
    switch (anim) {
      case 'horizon':
        if (!voiced) scream(0.9, 0.17 * k);
        tone({ f: 1500, to: 320, type: 'sine', at: 0.15, len: 1.05, gain: 0.13 * k });
        tone({ f: 3100, type: 'sine', at: 1.27, len: 0.5, gain: 0.16 * k, attack: 0.002 });
        break;
      case 'cliff':
        // Running, silence, then the drop.
        for (let i = 0; i < 6; i++) hiss({ from: 1500, to: 900, len: 0.03, gain: 0.16 * k, at: i * 0.08 });
        tone({ f: 1400, to: 170, type: 'sine', at: 1.5, len: 0.8, gain: 0.2 * k });
        break;
      case 'deflate': {
        tone({ f: 300, to: 900, type: 'sawtooth', len: 0.42, gain: 0.07 * k });
        tone({ f: 760, to: 210, type: 'sawtooth', at: 0.5, len: 1.4, gain: 0.13 * k, vib: [23, 190] });
        hiss({ from: 2600, to: 900, len: 1.4, gain: 0.12 * k, at: 0.5 });
        break;
      }
      case 'pancake':
        squeak(420, 0.12 * k);
        tone({ f: 240, to: 620, type: 'square', at: 1.3, len: 0.5, gain: 0.05 * k, vib: [30, 60] });
        break;
      case 'accordion':
        for (let i = 0; i < 4; i++) [262, 330, 392].forEach((f) => tone({ f: f * (i % 2 ? 0.94 : 1), type: 'sawtooth', at: 0.25 + i * 0.46, len: 0.3, gain: 0.045 * k, attack: 0.08 }));
        break;
      case 'timber':
        clang(330, 0.4 * k, 1.1);
        tone({ f: 110, to: 45, type: 'sine', at: 1.02, len: 0.2, gain: 0.6 * k });
        break;
      case 'corkscrew':
        tone({ f: 180, to: 900, type: 'sawtooth', len: 1, gain: 0.09 * k, vib: [30, 70] });
        break;
      case 'splat':
        tone({ f: 900, to: 260, type: 'square', at: 0.7, len: 1.1, gain: 0.04 * k, vib: [40, 40] });
        break;
      case 'soul':
      case 'abduction':
      case 'constellation':
        [523, 659, 784, 988].forEach((f, i) => tone({ f, type: 'sine', at: 0.4 + i * 0.13, len: 0.9, gain: 0.08 * k, vib: [5, 7], attack: 0.1 }));
        break;
      default:
        if (!voiced) scream(0.45, 0.13 * k);
    }
  },

  /* ---------- reactions ---------- */

  /** The street is watching from its windows. */
  gasp: () => {
    if (!every('crowd', 2600)) return;
    for (const f of [430, 560, 700]) hiss({ from: f, to: f * 1.5, len: 0.65, gain: 0.32, q: 7, ch: 'crowd', attack: 0.16, at: Math.random() * 0.06 });
  },
  laugh: () => {
    if (!every('crowd', 2600)) return;
    for (let v = 0; v < 5; v++) {
      const f = 210 + Math.random() * 260;
      for (let i = 0; i < 6; i++) tone({ f: vary(f, 0.05), to: f * 0.8, type: 'sawtooth', at: v * 0.05 + i * 0.13, len: 0.09, gain: 0.028, ch: 'crowd', attack: 0.02 });
    }
  },
  sad: () => {
    if (!every('sting', 3500)) return;
    [311, 294, 277, 233].forEach((f, i) => tone({ f, type: 'sawtooth', at: i * 0.27, len: i === 3 ? 0.9 : 0.25, gain: 0.09, ch: 'crowd', vib: i === 3 ? [6, 12] : undefined, attack: 0.03 }));
  },
  /** Everything stops for a moment, and then the news. */
  sting: () => {
    if (!every('sting', 3500) || !ready()) return;
    const g = bus.fx!.gain;
    const t = ctx!.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.04, t, 0.01);
    g.setTargetAtTime(app.get().settings.effects, t + 0.32, 0.05);
    [[98, 0.3], [92, 0.62], [73, 0.94]].forEach(([f, at]) =>
      [1, 1.5, 2].forEach((p) => tone({ f: f! * p, type: 'sawtooth', at: at!, len: at === 0.94 ? 1.1 : 0.26, gain: 0.13, ch: 'crowd', attack: 0.01 })),
    );
  },
  odd: () => [440, 554, 440, 622, 494, 740].forEach((f, i) => tone({ f, type: 'square', at: i * 0.07, len: 0.1, gain: 0.08, ch: 'crowd' })),
};

/** What one event in the round sounds like. `me` is your slot, or -1. */
/** Called while a ring is filling or being argued over. `k` is how full it is. */
export function playRing(k: number, state: 'fill' | 'fight'): void {
  if (state === 'fight') {
    if (every('ring', 300)) [196, 208].forEach((f) => tone({ f, type: 'square', len: 0.11, gain: 0.05 }));
  } else if (every('ring', 150 - k * 70)) tone({ f: 330 * 2 ** (k * 1.6), type: 'triangle', len: 0.07, gain: 0.1 + k * 0.08 });
}

/** Out of a pocket. What it does, it says for itself. */
const SIPPED: ReadonlySet<string> = new Set(['aegis', 'veil', 'gunship', 'zerohour']);
export function playEvent(e: RoundEvent, me: number, all: boolean, scoreOf: (slot: number) => number, voiced = false, map?: string): void {
  // The heavy layer sits underneath the weapon's own confirmed contact.
  if (map === 'deadletter' && locationAudio?.depot(e, me) && e.k !== 'hit') return;
  if (map === 'lantern' && locationAudio?.bell(e)) return;
  if (power?.play(e, me, all)) {
    if (e.k === 'act' && (e.s === 'slam' || e.s === 'beam' || e.s === 'last') && (e.p === me || e.o === me)) rumble(.5,140);
    return;
  }
  hands.event(e, me);
  const pickup = pickupCue(e, me, all);
  if (pickup) {
    const score = e.k === 'grab' && pickup === 'feel-coin' ? scoreOf(e.p) : 0;
    const pitch = 2 ** (Math.min(19, Math.max(0, score)) / 24);
    if (pickups?.play(pickup, 1, pitch)) return;
  }
  // Things that are pointed do not swish. They go off, and on your own screen that is on the click and not when the server has heard about it.
  if (e.k === 'swing') {
    const id = weaponFromCode(e.w);
    if (id && (aimed(id) || SIPPED.has(id))) {
      if (weapon(id).primary === 'shoot' && id !== 'piston') sfx.act('shot', 0, all || e.p === me ? 1 : 0.5, id);
      return;
    }
  }
  const arrival = arrivalCue(e);
  if (arrival && arrivals?.play(arrival)) return;
  const cue = itemCue(e);
  const involved = all || ('p' in e && e.p === me) || (e.k === 'hit' && e.by === me) || (e.k === 'stuck' && e.o === me);
  const env = environmentCue(e, map);
  const level = e.k === 'clank' ? Math.min(1, e.f / 1500) : involved || e.k === 'break' || e.k === 'gig' ? 1 : 0.58;
  if (e.k === 'break') {
    if (THING_KINDS[e.t] === 'swivel' && latest?.play('detail-chair-crash', .84, .82)) return;
    if (THING_KINDS[e.t] === 'honker' && latest?.play('detail-goose-leave', .8, 1.18)) return;
  }
  const accent = detailCue(e);
  if (accent && (e.k !== 'back' || involved)) {
    const pitch = e.k === 'jet' ? 1.18 - .34 * e.n / 100
      : e.k === 'fx' && e.id === 'boink' ? 1.37
      : e.k === 'swing' && weaponFromCode(e.w) === 'bat' ? .79 : 1;
    // Stop the charging sequence even when the jet recording wins.
    if (details?.play(accent, level, pitch)) {
      if (e.k === 'jet') sfx.pump(false,e.p);
      if (e.k !== 'hit') return;
    }
  }
  const focused = e.k === 'hit' && e.p === me && (e.m === 'object' || e.t !== undefined);
  const impact = e.k === 'hit' && env?.startsWith('hit-') ? hitMix(e, all || focused) : undefined;
  const heard = env && (env in machinery
    ? machines?.play(env as keyof typeof machinery)
    : street?.play(env as keyof typeof impacts, impact?.level ?? level, impact?.pitch ?? 1, focused));
  const sampled = cue && items?.play(cue, involved ? 1 : 0.58);
  switch (e.k) {
    case 'grab':
      if (e.v > 1) sfx.pie();
      else if (e.p === me || all) sfx.grab(scoreOf(e.p));
      break;
    case 'bump':
      sfx.bump();
      if (e.p === me && e.lost) sfx.lose();
      break;
    case 'taxi':
      if (!heard) sfx.bump();
      if (e.p === me) sfx.lose();
      break;
    case 'pie':
      if (!pickups?.play('feel-bonus',.57,1.3)) sfx.pie();
      break;
    case 'prize':
      sfx.drop(e.v >= 10);
      break;
    case 'capture':
      sfx.jackpot(e.v >= 10, e.p === me || all);
      break;
    case 'horn':
      sfx.horn();
      break;
    case 'lastcall':
      sfx.lastCall();
      break;
    case 'swing':
      sfx.swing(weaponFromCode(e.w) ?? 'wing');
      break;
    case 'toss':
      if (!sampled) sfx.toss();
      break;
    case 'ate':
      if (e.p === me || all) sfx.munch(e.s > 0);
      break;
    case 'take':
      if (e.p === me) sfx.take();
      break;
    case 'hit':
      if (!heard) sfx.hit(e.m as DamageKind, e.d, e.p === me || e.by === me, sampled);
      break;
    case 'duck':
      sfx.duck(e.s);
      break;
    case 'van':
      sfx.van(e.s);
      break;
    case 'door':
      sfx.door(e.s === 1, e.p === me || all);
      break;
    case 'boom':
      sfx.boom(true);
      break;
    case 'squeak':
      sfx.squeak();
      break;
    case 'clank':
      if (!heard) sfx.clank(THING_KINDS[e.t] ?? 'wall', e.f / 100);
      break;
    case 'break':
      if (THING_KINDS[e.t] === 'van') sfx.vault();
      else if (!heard) sfx.smash(THING_KINDS[e.t] ?? '');
      break;
    case 'spray':
      sfx.spray();
      break;
    case 'slip':
      sfx.slip();
      break;
    case 'kill':
      if (e.what === 'edge' || e.what === 'pit') {
        if (!heard) sfx.bottom(e.p === me || all);
        break;
      }
      sfx.death(e.anim, e.p === me || all, voiced);
      if (e.p === me && e.by === me) sfx.sad();
      else if (e.n >= 4) sfx.laugh();
      else if (e.f > 1500) sfx.gasp();
      break;
    case 'say':
      sfx.sting();
      break;
    case 'drop': {
      const id = weaponFromCode(e.w);
      if (id) sfx.stocked(RARITIES.indexOf(weapon(id).rarity));
      break;
    }
    case 'act': {
      if (e.s === 'shot' && weaponFromCode(e.w) !== 'gunship') break;
      const k = involved || e.o === me ? 1 : 0.45;
      // The same bottle, with the same recording. This time somebody is still attached to it.
      if (e.s === 'cling' && items?.play('soda', k)) break;
      const key = toolCue(e.s);
      const speed = Math.min(1, Math.max(0, (e.n ?? 0) / 1600));
      const pitch = actionPitch(e.s,e.n);
      const gain = e.s === 'roll' || e.s === 'crash' ? k * (.52 + speed * .48) : k;
      // The chair, the goose and the label have their own, and never anybody else's.
      const own = standbyCue(weaponFromCode(e.w), e.s);
      if (own !== undefined ? !own || !latest?.play(own, gain, pitch) : !key || !tools?.play(key, gain, pitch)) sfx.act(e.s, e.n ?? 0, e.s === 'toll' || e.s === 'last' ? 1 : k, weaponFromCode(e.w));
      if ((e.s === 'crash' || e.s === 'scoop' || e.s === 'block' || e.s === 'slam' || e.s === 'beam' || e.s === 'last') && (e.p === me || e.o === me)) rumble(0.5, 140);
      break;
    }
    case 'blare':
      if (!sampled) sfx.sing();
      break;
    case 'stuck':
      if (!sampled) sfx.plunge();
      break;
    case 'snap':
      sfx.unplug(e.why);
      break;
    case 'pump':
      sfx.pump(e.s === 1, e.p);
      break;
    case 'jet':
      sfx.pump(false, e.p);
      sfx.jet(e.n / 100);
      break;
    case 'window':
      if (!e.s) sfx.sash();
      break;
    case 'gig': {
      const key = hazardCue(e, map);
      // Keep the timed warnings audible over the mechanism.
      if (e.id === 'bridge' && e.s === 0) details?.play('gear', .55);
      if (e.id === 'pool' && e.s === 2) details?.play('zap', .48);
      // One lever turns the four sides of Dead Letter's sorter round, and that is one sound.
      const sorter = map === 'deadletter' && e.id === 'works', again = sorter && turning.s === e.s && performance.now() - turning.t < 100;
      if (sorter) turning = { s: e.s, t: performance.now() };
      if (!heard && !again && !(key && hazards?.play(key))) gig(sorter && e.s === 0 ? 'sorter' : e.id, e.s, e.n ?? 0);
      break;
    }
    case 'fx':
      if (e.id === 'boing' || e.id === 'boink') sfx.boing(e.id === 'boing');
      else if (e.id === 'clash') clang(vary(520, 0.1), 0.9, 0.7);
      else if (e.id === 'disco' && !sampled) sfx.odd();
      else if (e.id === 'pop') sfx.pop();
      else if (e.id === 'grow') sfx.grow();
      else if (e.id === 'shrink') sfx.shrink();
      else if (e.id === 'gulp') sfx.gulp();
      else if (e.id === 'flop') sfx.flop();
      else if (e.id === 'alarm') sfx.alarm();
      else if (e.id === 'over') sfx.over(e.p === me);
      break;
    case 'show':
      show(e.id, e.s, e.n);
      break;
    case 'odd':
      sfx.odd();
      break;
    default:
  }
}

/** The big events. A siren first, always, or nobody looks up. */
function show(id: string, s: number, n: number): void {
  if (s === 0) return [0, 0.62, 1.24].forEach((at) => tone({ f: 420, to: 760, type: 'sawtooth', at, len: 0.56, gain: 0.13, attack: 0.05 }));
  const honk = (at: number, f = 330) => {
    tone({ f: vary(f, 0.12), to: f * 0.72, type: 'sawtooth', at, len: 0.24, gain: 0.2, vib: [26, 30], attack: 0.01 });
    tone({ f: vary(f * 2.02, 0.1), to: f * 1.4, type: 'square', at, len: 0.16, gain: 0.05 });
  };
  switch (`${id}${s}`) {
    case 'geese1':
    case 'geese2':
      return [0, 0.21, 0.3, 0.62, 0.8, 1.15, 1.32, 1.7].forEach((at, i) => honk(at, 270 + (i % 3) * 60));
    case 'laser1':
      tone({ f: 1500, to: 110, type: 'sawtooth', len: 0.5, gain: 0.26 });
      return Array.from({ length: 9 }, (_, i) => i).forEach((i) => tone({ f: 88, to: 92, type: 'sawtooth', at: 0.3 + i, len: 1.05, gain: 0.13, vib: [14, 9], attack: 0.03 }));
    case 'pigeons1':
      return [0, 0.5, 1.1].forEach((at) => tone({ f: 250, to: 190, type: 'triangle', at, len: 0.4, gain: 0.26, vib: [24, 34], attack: 0.06 }));
    case 'pigeons2':
      if (n) return tone({ f: 120, to: 70, type: 'sawtooth', len: 1, gain: 0.34, vib: [19, 20], attack: 0.05 });
      if (!every('coo', 260)) return;
      return tone({ f: vary(270, 0.2), to: 190, type: 'triangle', len: 0.3, gain: 0.16, vib: [26, 40], attack: 0.04 });
    case 'parcel1':
      return hiss({ from: 500, to: 220, len: 3, gain: 0.18, attack: 0.8, type: 'lowpass' });
    case 'slipper1':
      // Footsteps, from upstairs of everything.
      return [0, 0.5].forEach((at) => tone({ f: 62, to: 34, type: 'sine', at, len: 0.3, gain: 0.8, attack: 0.004 }));
    case 'slipper2':
      hiss({ from: 5200, to: 700, len: 0.13, gain: 1, attack: 0.001 });
      tone({ f: 105, to: 26, type: 'sine', len: 0.62, gain: 1.2, attack: 0.002 });
      return tone({ f: 310, to: 90, type: 'square', len: 0.07, gain: 0.2 });
    default:
  }
}

/** What each street's own machinery sounds like. Which, how far it has got, and how it went. */
function gig(id: string, s: number, n: number): void {
  const notes = (fs: readonly number[], gap: number, type: OscillatorType = 'square', gain = 0.12, len = 0.1) => fs.forEach((f, i) => tone({ f, at: i * gap, type, len, gain }));
  switch (`${id}${s}`) {
    case 'coin0':
      return notes([988, 1319], 0.08, 'square', 0.12, 0.16);
    case 'claw0':
      // The tune it has been playing outside the arcade since 1994.
      return notes([659, 784, 880, 784, 659, 523, 587, 659], 0.13);
    case 'claw1':
      clang(420, 0.5, 0.3);
      return tone({ f: 180, to: 520, type: 'sawtooth', at: 0.1, len: 0.9, gain: 0.1, vib: [18, 12] });
    case 'claw2':
      return notes([523, 392, 262], 0.12, 'triangle', 0.24, 0.16);
    case 'claw3':
      return notes([330, 311, 294, 277], 0.17, 'square', 0.1, 0.18);
    case 'slots0':
      return Array.from({ length: 16 }, (_, i) => i).forEach((i) => tone({ f: 700 + (i % 4) * 160, at: i * 0.085, type: 'square', len: 0.05, gain: 0.09 }));
    case 'slots1':
      if (n === 0) return notes([311, 294, 277, 262], 0.22, 'sawtooth', 0.13, 0.26);
      if (n === 2) return [0, 0.62].forEach((at) => [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone({ f, at: at + i * 0.09, type: 'square', len: 0.12, gain: 0.13 })));
      return notes([784, 988, 1175], 0.08, 'square', 0.13, 0.13);
    case 'bass0':
      return [0, 0.2, 0.38, 0.52, 0.62, 0.69].forEach((at, i) => tone({ f: 58 + i * 14, to: 44, type: 'sawtooth', at, len: 0.12, gain: 0.4 }));
    case 'bass1':
      tone({ f: 70, to: 24, type: 'sine', len: 1.3, gain: 1.1, attack: 0.003 });
      tone({ f: 140, to: 40, type: 'sawtooth', len: 0.7, gain: 0.34, vib: [9, 30] });
      return hiss({ from: 260, to: 60, len: 0.6, gain: 0.8, type: 'lowpass', attack: 0.002 });
    case 'valet0':
      return [0, 0.3].forEach((at) => clang(1480, 0.28, 0.5 + at));
    case 'valet1':
      hiss({ from: 300, to: 2400, len: 0.7, gain: 0.34, attack: 0.1 });
      return tone({ f: 90, to: 260, type: 'sawtooth', len: 0.8, gain: 0.26, vib: [30, 14] });
    case 'door1':
      tone({ f: 190, to: 120, type: 'square', len: 0.05, gain: 0.12 });
      return tone({ f: 420, to: 560, type: 'sawtooth', at: 0.03, len: 0.13, gain: 0.05, vib: [22, 24] });
    case 'door2':
      return tone({ f: 130, to: 70, type: 'triangle', len: 0.09, gain: 0.3, attack: 0.002 });
    case 'slam0':
      tone({ f: 110, to: 40, type: 'sine', len: 0.22, gain: 0.9, attack: 0.001 });
      return hiss({ from: 900, to: 300, len: 0.12, gain: 0.5, attack: 0.001 });
    case 'floor0':
    case 'shelf0':
      return [0, 0.13, 0.22].forEach((at, i) => tone({ f: 260 + i * 40, to: 210 + i * 30, at, type: 'sawtooth', len: 0.11, gain: 0.1, vib: [30, 30] }));
    case 'floor1':
      hiss({ from: 2600, to: 500, len: 0.16, gain: 0.5, attack: 0.001 });
      return tone({ f: 340, to: 90, type: 'square', len: 0.12, gain: 0.2 });
    case 'house0':
      // Stone on stone, for about as long as it takes to wish you were somewhere else.
      tone({ f: 46, to: 34, type: 'sine', len: 3.4, gain: 0.9, attack: 0.4, vib: [7, 6] });
      hiss({ from: 160, to: 320, len: 3.2, gain: 0.6, type: 'lowpass', attack: 0.6 });
      return [0.3, 0.9, 1.6, 2.2].forEach((at, i) => tone({ f: 120 - i * 12, to: 70, at, type: 'sawtooth', len: 0.5, gain: 0.12, vib: [16, 12] }));
    case 'stack0':
      // Metal, thinking about it. Then a horn, because somebody has seen.
      [0, 0.5, 0.95, 1.3, 1.6, 1.85].forEach((at, i) => tone({ f: 190 - i * 14, to: 120 - i * 8, at, type: 'sawtooth', len: 0.34, gain: 0.16, vib: [23, 18] }));
      return [0.1, 0.7, 1.3].forEach((at) => tone({ f: 415, to: 415, at, type: 'square', len: 0.3, gain: 0.12 }));
    case 'stack1':
      return hiss({ from: 300, to: 1500, len: 0.95, gain: 0.35, attack: 0.5 });
    case 'landslide0':
      tone({ f: 70, to: 24, type: 'sine', len: 0.9, gain: 1, attack: 0.002 });
      [0, 0.06, 0.15, 0.27, 0.42].forEach((at) => tone({ f: 500 + at * 900, to: 120, at, type: 'square', len: 0.09, gain: 0.14 }));
      return hiss({ from: 1800, to: 160, len: 1.1, gain: 0.7, type: 'lowpass', attack: 0.002 });
    case 'topple0':
      tone({ f: 80, to: 30, type: 'sine', len: 0.4, gain: 1, attack: 0.002 });
      return hiss({ from: 700, to: 200, len: 0.5, gain: 0.5, type: 'lowpass', attack: 0.002 });
    case 'crack1':
      hiss({ from: 1200, to: 200, len: 0.6, gain: 0.6, type: 'lowpass', attack: 0.002 });
      return notes([392, 494, 587, 784, 988], 0.09, 'triangle', 0.18, 0.2);
    case 'crack3':
      return tone({ f: 150, to: 90, type: 'triangle', len: 0.08, gain: 0.4, attack: 0.001 });
    case 'plaster1':
      hiss({ from: 1800, to: 260, len: 0.3, gain: 0.7, type: 'lowpass', attack: 0.002 });
      return tone({ f: 130, to: 60, type: 'square', len: 0.1, gain: 0.3, attack: 0.001 });
    case 'plaster3':
      return tone({ f: 210, to: 120, type: 'triangle', len: 0.07, gain: 0.35, attack: 0.001 });
    case 'glass1':
      return Array.from({ length: 9 }, (_, i) => i).forEach((i) => tone({ f: vary(3000, 0.5), at: i * 0.035, type: 'triangle', len: 0.1, gain: 0.13 }));
    case 'lever0':
      return [0, 0.09].forEach((at, i) => clang(i ? 640 : 380, 0.2, 0.12 + at));
    case 'plate0':
      return tone({ f: 700, to: 300, type: 'square', len: 0.05, gain: 0.2 });
    case 'passage0':
      return tone({ f: 240, to: 900, type: 'sine', len: 0.24, gain: 0.3, vib: [14, 60] });
    case 'passage1':
      return tone({ f: 900, to: 420, type: 'sine', len: 0.26, gain: 0.26, vib: [14, 60] });
    case 'armor0':
      return [0, 0.12, 0.2, 0.26].forEach((at, i) => clang(700 + i * 140, 0.12, 0.08 + at));
    case 'armor1':
      hiss({ from: 400, to: 1600, len: 0.18, gain: 0.5, attack: 0.05 });
      return clang(260, 0.6, 0.6);
    case 'gale0':
      hiss({ from: 500, to: 3200, len: 0.35, gain: 0.35, attack: 0.25 });
      return hiss({ from: 2600, to: 300, len: 1, gain: 0.6, type: 'lowpass', attack: 0.01 });
    case 'gale1':
      return hiss({ from: 600, to: 1900, len: 1.3, gain: 0.36, attack: 0.3 });
    case 'bumper0':
    case 'bumper1':
      tone({ f: vary(1240, 0.12), type: 'triangle', len: 0.4, gain: 0.3, attack: 0.001 });
      return tone({ f: vary(2480, 0.12), type: 'sine', len: 0.3, gain: 0.16, attack: 0.001 });
    case 'target1':
      return notes([784, 988, 1319, 1568], 0.06, 'square', 0.12, 0.12);
    case 'vault0':
    case 'vault1':
      return clang(180, 0.7, 0.6);
    case 'spinner0':
      hiss({ from: 700, to: 2400, len: 0.1, gain: 0.5, attack: 0.03 });
      return tone({ f: 200, to: 60, type: 'square', at: 0.06, len: 0.16, gain: 0.5, attack: 0.001 });
    // Keep a warning while the depot recordings decode.
    case 'sorter0':
      return [0, 0.3, 0.6].forEach((at) => tone({ f: 466, to: 440, type: 'square', at, len: 0.18, gain: 0.1 }));
    case 'load0':
      return [0, 0.28, 0.52, 0.72].forEach((at) => tone({ f: vary(170, 0.2), to: 95, type: 'sawtooth', at, len: 0.2, gain: 0.14, vib: [23, 14] }));
    case 'load1':
      hiss({ from: 900, to: 70, len: 0.7, gain: 0.8, type: 'lowpass', attack: 0.001 });
      tone({ f: 88, to: 26, type: 'sine', len: 0.6, gain: 1, attack: 0.002 });
      return clang(150, 0.8, 0.5);
    case 'load2':
      return tone({ f: 60, to: 110, type: 'sawtooth', len: 1.4, gain: 0.08, attack: 0.3, vib: [11, 5] });
    case 'works1':
      hiss({ from: 300, to: 1800, len: 1.3, gain: 0.5, type: 'lowpass', attack: 0.3 });
      return tone({ f: 70, to: 180, type: 'sawtooth', len: 0.9, gain: 0.2, attack: 0.2 });
    case 'works2':
      return tone({ f: 170, to: 60, type: 'sawtooth', len: 0.7, gain: 0.16 });
    case 'press0':
      return [0, 0.3, 0.6].forEach((at) => tone({ f: 880, type: 'square', at, len: 0.14, gain: 0.12 }));
    case 'press1':
      hiss({ from: 2400, to: 200, len: 0.5, gain: 0.5, type: 'lowpass', attack: 0.001 });
      tone({ f: 70, to: 30, type: 'square', len: 0.35, gain: 0.8, attack: 0.001 });
      return tone({ f: 420, to: 90, type: 'sawtooth', at: 0.05, len: 0.4, gain: 0.2, vib: [31, 30] });
    case 'press2':
      return notes([523, 659, 784, 1047, 1319], 0.07, 'triangle', 0.22, 0.22);
    case 'press3':
      return tone({ f: 300, to: 900, type: 'sine', len: 0.09, gain: 0.4, attack: 0.001 });
    case 'dog0':
      return tone({ f: 92, to: 118, type: 'sawtooth', len: 0.75, gain: 0.34, attack: 0.08, vib: [27, 22] });
    case 'dog1':
      tone({ f: 340, to: 150, type: 'sawtooth', len: 0.12, gain: 0.45, attack: 0.002 });
      return tone({ f: 380, to: 160, type: 'sawtooth', at: 0.2, len: 0.12, gain: 0.4, attack: 0.002 });
    case 'dog2':
      return tone({ f: 260, to: 120, type: 'sine', len: 0.9, gain: 0.16, attack: 0.25 });
    case 'dog3':
      tone({ f: 420, to: 640, type: 'triangle', len: 0.1, gain: 0.35, attack: 0.004 });
      return tone({ f: 460, to: 760, type: 'triangle', at: 0.16, len: 0.14, gain: 0.35, attack: 0.004 });
    case 'dog4':
      return tone({ f: 900, to: 520, type: 'triangle', len: 0.13, gain: 0.3, attack: 0.003 });
    case 'magnet0':
      return tone({ f: 60, to: 122, type: 'sawtooth', len: 1.1, gain: 0.32, attack: 0.3, vib: [50, 6] });
    case 'magnet1':
      return [0, 0.05, 0.13, 0.2].forEach((at, i) => tone({ f: vary(700 + i * 190, 0.2), type: 'square', at, len: 0.18, gain: 0.2, attack: 0.001 }));
    case 'magnet2':
      return tone({ f: 130, to: 44, type: 'sawtooth', len: 0.5, gain: 0.3 });
    case 'wild0':
      hiss({ from: 200, to: 2400, len: 1.6, gain: 0.3, attack: 0.9 });
      return [0, 0.22, 0.44, 0.66, 0.88, 1.1].forEach((at, i) => tone({ f: 180 + i * 46, type: 'sawtooth', at, len: 0.2, gain: 0.16 }));
    case 'horn0':
      return [311, 392].forEach((f) => tone({ f, type: 'sawtooth', len: 0.9, gain: 0.22, attack: 0.02 }));
    case 'boulder0':
      return tone({ f: 48, to: 60, type: 'sawtooth', len: 1.1, gain: 0.5, attack: 0.2, vib: [17, 12] });
    case 'boulder1':
      return tone({ f: 120, to: 36, type: 'sine', len: 0.3, gain: 1, attack: 0.001 });
    case 'boulder2':
      tone({ f: 70, to: 24, type: 'sine', len: 0.7, gain: 1, attack: 0.002 });
      return hiss({ from: 500, to: 100, len: 0.9, gain: 0.7, type: 'lowpass', attack: 0.002 });
    case 'gas0':
      return hiss({ from: 5200, to: 3800, len: 1.4, gain: 0.24, q: 3, attack: 0.2 });
    case 'gas1':
      return hiss({ from: 300, to: 90, len: 0.8, gain: 0.8, type: 'lowpass', attack: 0.01 });
    case 'midnight0':
      return [0, 0.9, 1.8].forEach((at) => {
        tone({ f: 196, at, type: 'triangle', len: 1.6, gain: 0.4, attack: 0.002 });
        tone({ f: 392.5, at, type: 'sine', len: 1.1, gain: 0.2, attack: 0.002 });
      });
    case 'recital0':
      return [262, 330, 392, 523, 494, 392, 440, 349, 392, 330, 294, 262].forEach((f, i) => tone({ f, at: i * 0.12, type: 'triangle', len: 0.2, gain: 0.26, attack: 0.002 }));
    case 'cart0':
      clang(210, 0.7, 0.8);
      return [0, 0.07, 0.14, 0.21].forEach((at, i) => clang(520 - i * 60, 0.24, 0.24 + at));
    case 'ore0':
      return clang(vary(1150, 0.1), 0.3, 0.16);
    case 'ore1':
      clang(980, 0.3, 0.2);
      return notes([784, 988, 1319], 0.07, 'square', 0.13, 0.12);
    case 'ore2':
      clang(760, 0.4, 0.4);
      return [0, 0.6].forEach((at) => [659, 784, 988, 1319, 988, 1319, 1568].forEach((f, i) => tone({ f, at: at + i * 0.08, type: 'square', len: 0.12, gain: 0.13 })));
    case 'ore3':
      clang(300, 0.4, 0.3);
      return notes([294, 277, 262], 0.16, 'sawtooth', 0.12, 0.2);
    case 'cavein0':
      tone({ f: 62, to: 26, type: 'sawtooth', len: 1.6, gain: 0.5, vib: [13, 12] });
      return hiss({ from: 320, to: 90, len: 1.7, gain: 0.7, type: 'lowpass', attack: 0.15 });
    case 'bell0':
      return [0, 0.42].forEach((at, i) => tone({ f: i ? 494 : 622, at, type: 'triangle', len: 0.9, gain: 0.34, attack: 0.002 }));
    case 'chandelier0':
      return [0, 0.2, 0.36, 0.5, 0.62, 0.72].forEach((at, i) => tone({ f: 340 + i * 26, to: 260 + i * 22, at, type: 'sawtooth', len: 0.16, gain: 0.13, vib: [24, 30] }));
    case 'chandelier1':
      tone({ f: 80, to: 28, type: 'sine', len: 0.6, gain: 1, attack: 0.002 });
      hiss({ from: 7000, to: 2400, len: 1.1, gain: 0.6, attack: 0.002 });
      return Array.from({ length: 18 }, (_, i) => i).forEach((i) => tone({ f: vary(2900, 0.5), at: 0.02 + i * 0.045 * vary(1, 0.5), type: 'triangle', len: 0.12, gain: 0.13 * (1 - i / 22) }));
    case 'ghost0':
      // Nobody rehearsed this.
      return tone({ f: 300, to: 520, type: 'sine', len: 1.15, gain: 0.3, attack: 0.25, vib: [6, 36] });
    case 'ghost1':
      return tone({ f: 620, to: 180, type: 'triangle', len: 0.4, gain: 0.4, vib: [9, 40] });
    case 'flytrap0':
      tone({ f: 190, to: 60, type: 'square', len: 0.12, gain: 0.4, attack: 0.002 });
      return [0.3, 0.55, 0.8].forEach((at) => hiss({ from: 700, to: 300, at, len: 0.13, gain: 0.3, type: 'lowpass' }));
    case 'flytrap1':
      tone({ f: 120, to: 420, type: 'sawtooth', len: 0.22, gain: 0.24 });
      return hiss({ from: 1600, to: 500, len: 0.3, gain: 0.4, type: 'bandpass', q: 1.5 });
    case 'ball0':
      return clang(150, 0.7, 0.9);
    case 'ball1':
      tone({ f: 95, to: 30, type: 'sine', len: 0.34, gain: 1, attack: 0.002 });
      return clang(120, 0.6, 1.2);
    case 'pool1':
      return hiss({ from: 2600, to: 4200, len: 1.1, gain: 0.4, q: 5, type: 'bandpass' });
    case 'weir0':
      return hiss({ from: 1800, to: 300, len: 0.8, gain: 0.5, type: 'lowpass', q: 0.6 });
    case 'pool2':
      return [0, 0.16, 0.24, 0.42].forEach((at) => tone({ f: vary(1900, 0.2), at, type: 'square', len: 0.04, gain: 0.1 }));
    case 'splash0':
    case 'splash1':
      if (s) tone({ f: 120, to: 34, type: 'sine', len: 0.4, gain: 0.8, attack: 0.002 });
      return hiss({ from: s ? 3200 : 2400, to: 500, len: s ? 0.8 : 0.4, gain: s ? 0.7 : 0.3, type: 'lowpass', attack: 0.004 });
    case 'barge0':
      return [131, 165, 196].forEach((f) => tone({ f, type: 'sawtooth', len: 1.1, gain: 0.12, attack: 0.06 }));
    case 'barge1':
      tone({ f: 90, to: 36, type: 'sine', len: 0.4, gain: 1, attack: 0.002 });
      return clang(180, 0.4, 0.6);
    case 'bridge0':
      return [0, 0.55, 1.1].forEach((at) => clang(vary(880, 0.02), 0.2, 0.4 + at));
    default:
  }
}

/** Android only; iPhone Safari has no vibration support. */
export function buzz(ms: number): void {
  rumble(ms / 100, 60 + ms * 1.6);
  if (!app.get().settings.muted) navigator.vibrate?.(ms);
}
