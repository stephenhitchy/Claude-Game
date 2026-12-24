import { playEvent, unlock } from '../../src/client/audio.ts';
import { LocalRound, type Think } from '../../src/client/net/local.ts';
import { Stage } from '../../src/client/render/stage.ts';
import { app } from '../../src/client/store.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { HAT_IDS, OWL_COLORS } from '../../src/shared/looks.ts';
import type { RoomView } from '../../src/shared/protocol.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { CHAOS, type ChaosId } from '../../src/shared/sim/chaos/settings.ts';
import { phrase } from '../../src/shared/sim/chaos/words.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { CHAINS, type Params } from '../../tests/helpers/chains.ts';

/** Runs in a headless browser. scripts/film.ts drives it one frame at a time. */
export interface Shot {
  scene: string;
  params?: Params;
  seed?: number;
  chaos?: ChaosId;
  from?: number;
  seconds: number;
  speed: number;
  fps: number;
  width: number;
  height: number;
  /** Camera, in tiles. Left out, it shows the whole street as in a round. */
  look?: { x: number; y: number; zoom: number };
}
const NAMES = ['Stephen', 'Jake', 'Priya', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles'];
const RATE = 48_000;

let now = 0;
let pending: FrameRequestCallback | null = null;
performance.now = () => now;
window.requestAnimationFrame = (fn) => ((pending = fn), 1);
window.cancelAnimationFrame = () => {};

let step: () => string;
let sound: OfflineAudioContext;

async function open(shot: Shot): Promise<void> {
  // Give the game's own synthesiser an offline context that lives on our clock.
  sound = new OfflineAudioContext(2, Math.ceil((shot.seconds / shot.speed + 2) * RATE), RATE);
  Object.defineProperty(sound, 'currentTime', { get: () => now / 1000 });
  Object.defineProperty(sound, 'state', { get: () => 'running' });
  window.AudioContext = function () {
    return sound;
  } as unknown as typeof AudioContext;
  const { settings } = app.get();
  app.set({ settings: { ...settings, muted: false, volume: 1, effects: 1, crowd: 0.8 } });
  unlock();

  let round: Mayhem;
  let think: Think;
  const recipe = CHAINS[shot.scene]?.stage?.(shot.params!);
  if (recipe) {
    round = recipe.street.m;
    think = (_v, _l, _g, tick) => new Map(Object.entries(recipe.inputs(tick)).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }]));
  } else {
    const seed = shot.seed ?? 1;
    round = new Mayhem({ seconds: 60, slots: NAMES.map((_n, i) => i), seed, chaos: CHAOS[shot.chaos ?? 'party'].settings, humor: 'unfiltered' });
    const bots = NAMES.map((_n, i) => new Bot(i, makeRng(seed * 31 + i)));
    think = (view, loot, gear) => new Map(bots.map((b, i) => [i, b.think(view, loot, TICK_DT, gear)]));
  }
  const slots = round.scores().map((s) => s.slot);
  const room = {
    code: 'FILM42', phase: 'playing', hostId: null, watchers: 0, round: 1, startsAt: 0, endsAt: null, results: null,
    settings: { roundSeconds: 60, mode: 'mayhem', chaos: 'party', tweaks: {}, humor: 'clean' },
    players: slots.map((slot) => ({ id: `p${slot}`, slot, name: NAMES[slot]!, look: { color: OWL_COLORS[(slot * 3) % OWL_COLORS.length]!.id, hat: HAT_IDS[1 + (slot % (HAT_IDS.length - 1))]! }, ready: true, online: true, wins: 0 })),
  } as RoomView;

  const local = new LocalRound(round, think);
  let view = local.step(0);
  for (let t = 0; t < (shot.from ?? 0); t += TICK_DT) view = local.step(TICK_DT);
  document.body.style.cssText = 'margin:0;background:#22336a';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `display:block;width:${shot.width}px;height:${shot.height}px`;
  document.body.append(canvas);
  const source = () => ({ scene: 'arena' as const, calm: false, shake: 0.6, quality: 'high' as const, room, you: null, world: () => view.world });
  const stage = new Stage(canvas, source, () => {});
  if (shot.look) (stage as unknown as { target: () => unknown }).target = () => shot.look;
  const out = document.createElement('canvas');
  out.width = shot.width;
  out.height = shot.height;
  const c = out.getContext('2d')!;
  const feed: Array<{ at: number; who: string; joke: string }> = [];
  let headline: { at: number; text: string } | null = null;
  const name = (slot: number) => NAMES[slot] ?? 'Somebody';

  const hear = (e: RoundEvent) => {
    playEvent(e, -1, true, () => 4);
    if (e.k === 'say') headline = { at: now, text: e.line };
    if (e.k !== 'kill') return;
    const joke = (e.line ?? '').replaceAll('{v}', name(e.p)).replaceAll('{k}', name(e.by)).replaceAll('{w}', phrase(e.what));
    feed.push({ at: now, who: name(e.p), joke: joke.charAt(0).toUpperCase() + joke.slice(1) });
  };
  const words = (text: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign) => {
    c.font = `${size}px Anton`;
    c.textAlign = align;
    c.lineJoin = 'round';
    c.lineWidth = size * 0.28;
    c.strokeStyle = '#131c38';
    c.strokeText(text, x, y);
    c.fillStyle = fill;
    c.fillText(text, x, y);
  };

  step = () => {
    now += 1000 / shot.fps;
    view = local.step(shot.speed / shot.fps);
    if (view.events.length) {
      stage.onEvents(view.events, source());
      view.events.forEach(hear);
    }
    const run = pending;
    pending = null;
    run?.(now);
    c.drawImage(canvas, 0, 0, shot.width, shot.height);
    feed.filter((f) => now - f.at < 3600).slice(-4).forEach((f, i) => words(f.joke, shot.width - 22, 44 + i * 36, 23, '#fff', 'right'));
    if (headline && now - headline.at < 2300) words(headline.text, shot.width / 2, shot.height - 46, 36, '#ffd45c', 'center');
    return out.toDataURL('image/jpeg', 0.92);
  };
  await document.fonts.load('20px Anton');
  await new Promise((r) => setTimeout(r, 50));
}

/** The whole soundtrack, as 16-bit stereo samples in base64. */
async function audio(): Promise<string> {
  const buf = await sound.startRendering();
  const [l, r] = [buf.getChannelData(0), buf.getChannelData(1)];
  const pcm = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    pcm[i * 2] = Math.max(-1, Math.min(1, l[i]!)) * 32767;
    pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i]!)) * 32767;
  }
  let s = '';
  const bytes = new Uint8Array(pcm.buffer);
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}

Object.assign(window, { film: { open, frame: () => step(), audio } });
