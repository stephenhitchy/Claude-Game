import { movementAudio, playEvent, unlock } from '../../src/client/audio.ts';
import { conduct, rehearse } from '../../src/client/music/index.ts';
import type { WorldView } from '../../src/client/net/game.ts';
import { drawWeapon } from '../../src/client/render/gear.ts';
import { LocalRound, type Think } from '../../src/client/net/local.ts';
import { Stage } from '../../src/client/render/stage.ts';
import { Stage3 } from '../../src/client/render3d/stage3.ts';
import { app } from '../../src/client/store.ts';
import type { StageLike, StageSource } from '../../src/client/stageTypes.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { BIRD_IDS, colorHex, HAT_IDS, type Look, OWL_COLORS } from '../../src/shared/looks.ts';
import type { RoomView } from '../../src/shared/protocol.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import { CHAOS, type ChaosId } from '../../src/shared/sim/chaos/settings.ts';
import { type WeaponId, WEAPONS } from '../../src/shared/sim/chaos/weapons.ts';
import { phrase } from '../../src/shared/sim/chaos/words.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { DOOR } from '../../src/shared/sim/chaos/doorman.ts';
import { homeOf } from '../../src/shared/sim/homes.ts';
import { Loiterer } from '../../src/shared/sim/loiter.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { Hunter } from '../../src/shared/sim/ffa/hunter.ts';
import { trialRules, type TrialId } from '../../src/shared/sim/ffa/trials.ts';
import { sees } from '../../src/shared/sim/sight.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';
import { CHAINS, type Params } from '../../tests/helpers/chains.ts';
import { type Clarity, clarity } from './clarity.ts';
import { STAGED } from './staged.ts';
import { gaze } from '../../src/client/gaze.ts';
import { MEET_SCENES } from './meet.ts';
import { FAME_SCENES, KEPT_SCENES, OUT_SCENES } from './fame.ts';
import { FIGHT_SCENES } from './fights.ts';
import { OFFICE_SCENES } from './office.ts';
import { ROPE_SCENES } from './ropes.ts';
import { TRICK_SCENES } from './tricks.ts';
import { YARD_SCENES } from './yard.ts';
import { hire, STUDIO } from './studio.ts';
import { lanternTake, TAKES } from './lantern.ts';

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
  /** `both` puts the old view on the left and the new one on the right. */
  renderer: '3d' | '2d' | 'both';
  /** Who the first player is. Some of them are easier to see past than others. */
  star?: string;
  /** Follow this player, the way their own screen would. Left out, it is a TV. */
  you?: number;
  zoom: number;
  /** From behind them, looking where a person playing them would: the way they are going, or at whoever they are fighting. */
  camera?: 'behind' | 'above';
  /** Degrees, to hold it still. */
  yaw?: number;
  pitch?: number;
  show?: StageSource['show'];
  /** Hold the 3D camera here: x, y, height, and tiles from top to bottom. */
  at?: { x: number; y: number; z: number; tall: number };
  /** Stand here instead and look that way: x, y, height, then degrees round, down, and from top to bottom. */
  eye?: { x: number; y: number; z: number; yaw: number; pitch: number; fov: number };
  /** 2D camera, in tiles. */
  look?: { x: number; y: number; zoom: number };
  /** No words over the picture. */
  bare?: boolean;
  room?: 'title' | 'lobby' | 'results';
  /** The Strip only: the duck comes off the casino at this second. */
  duck?: number;
  /** Send the cash van at this second, whoever's turn it is. */
  van?: number;
  map?: MapId;
  trial?: TrialId;
  /** 0 to 1. 0 leaves only what happens on the street. */
  music?: number;
  /** How many people are playing. */
  players?: number;
  /** Results only: who won. */
  win?: number;
}
const NAMES = ['Stephen', 'Jake', 'Priya', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles'];
const RATE = 48_000;

let now = 0;
let lastCall = false;
/** Both renderers can be waiting for a frame at once. */
let pending: FrameRequestCallback[] = [];
performance.now = () => now;
window.requestAnimationFrame = (fn) => pending.push(fn);
window.cancelAnimationFrame = () => {};

let step: () => string;
let look: () => (Clarity & { calls: number; triangles: number }) | null = () => null;
let sound: OfflineAudioContext;
let playing: { s: AudioBufferSourceNode; end: number }[] = [];

async function open(shot: Shot): Promise<unknown> {
  // The same feathers in the same places, or no two pictures could be compared.
  Math.random = makeRng((shot.seed ?? 1) * 7919);
  // Give the game's own synthesiser an offline context that lives on our clock.
  sound = new OfflineAudioContext(2, Math.ceil((shot.seconds / shot.speed + 2) * RATE), RATE);
  Object.defineProperty(sound, 'currentTime', { get: () => now / 1000 });
  Object.defineProperty(sound, 'state', { get: () => 'running' });
  // The game loads recordings asynchronously, including the beds for this map.
  // Hold the film clock at zero until the actual decoder has finished.
  const decoding: Promise<AudioBuffer>[] = [];
  const decode = sound.decodeAudioData.bind(sound);
  sound.decodeAudioData = (...args) => {
    const pending = decode(...args);
    decoding.push(pending);
    return pending;
  };
  // Recordings end on our clock too, or only the first eight would ever play. Nothing is unplugged before the film is mixed.
  AudioNode.prototype.disconnect = () => {};
  const newSource = sound.createBufferSource.bind(sound);
  sound.createBufferSource = () => {
    const s = newSource();
    const start = s.start.bind(s), stop = s.stop.bind(s);
    const voice = { s, end: Infinity };
    s.start = (at = now / 1000, offset = 0, duration) => {
      start(at, offset, duration);
      const available = s.loop ? Infinity : (s.buffer?.duration ?? 0) - offset;
      voice.end = at + Math.min(duration ?? Infinity, available) / s.playbackRate.value;
      playing.push(voice);
    };
    s.stop = (at = now / 1000) => {
      stop(at);
      voice.end = Math.min(voice.end, at);
    };
    return s;
  };
  window.AudioContext = function () {
    return sound;
  } as unknown as typeof AudioContext;
  const { settings } = app.get();
  app.set({ settings: { ...settings, muted: false, volume: 1, effects: 1, crowd: 0.8, music: shot.music ?? 0.6 } });
  unlock();
  if (shot.music !== 0) rehearse(true);

  const [head = '', arg = ''] = shot.scene.split(':');
  const [name, birds] = head.split('@');
  hire(birds);
  const recipe = CHAINS[shot.scene]?.stage?.(shot.params!) ?? (name === 'staged' ? (FAME_SCENES[arg] ?? OUT_SCENES[arg] ?? KEPT_SCENES[arg] ?? FIGHT_SCENES[arg] ?? MEET_SCENES[arg] ?? OFFICE_SCENES[arg] ?? ROPE_SCENES[arg] ?? STAGED[arg] ?? TRICK_SCENES[arg] ?? YARD_SCENES[arg])!() : undefined);
  if (recipe) shot = { ...shot, map: recipe.street.w.map.id };
  const studio = STUDIO[name!]?.(arg);
  const lookOf = (slot: number): Look => (studio?.owls[slot] as Look | undefined) ?? (slot === 0 && shot.star ? { color: 'tomato', hat: 'none', bird: shot.star as Look['bird'] } : undefined) ?? { color: OWL_COLORS[(slot * 3) % OWL_COLORS.length]!.id, hat: HAT_IDS[1 + (slot % (HAT_IDS.length - 1))]!, bird: BIRD_IDS[slot % BIRD_IDS.length]! };
  let play: { step(dt: number): { world: WorldView; events: RoundEvent[] } };
  let slots = NAMES.slice(0, shot.players ?? NAMES.length).map((_n, i) => i);
  if (name === 'lantern') {
    const take = lanternTake(arg);
    shot = { ...shot, map: 'lantern' };
    slots = take.slots;
    play = new LocalRound(take.round, take.inputs);
  } else if (studio) {
    play = studio;
    slots = studio.owls.map((_o, i) => i);
  } else {
    let round: Mayhem | FreeForAll;
    let think: Think;
    if (recipe) {
      round = recipe.street.m;
      think = (_v, _l, _g, tick) => new Map(Object.entries(recipe.inputs(tick)).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }]));
      slots = round.scores().map((s) => s.slot);
    } else if (name === 'ffa') {
      const seed = shot.seed ?? 1;
      const match = (round = new FreeForAll({ slots, seed, map: (shot.map ??= 'deadletter'), humor: 'clean', ...(shot.trial ? { rules: trialRules(shot.trial) } : {}) }));
      const about = (x: number, y: number) => match.world.underfoot(x, y);
      const bots = slots.map((i) => new Hunter(i, (a, b) => sees(about, a, b), makeRng(seed * 31 + i), 1.1));
      for (const b of bots) b.pads = match.world.map.pads.map(([x, y, z = 0]) => [x, y, z + 0.2] as const);
      think = (view, loot, gear, _tick, ways, toys) => new Map(bots.map((b, i) => [i, b.think(view, loot, TICK_DT, gear, ways, toys)]));
    } else {
      const seed = shot.seed ?? 1;
      if (shot.room === 'lobby') {
        const idlers = slots.map((i) => new Loiterer(i, homeOf(i, slots.map((slot) => ({ slot, look: lookOf(slot) }))), makeRng(seed * 31 + i)));
        round = new Hangout({ slots, seed, map: shot.map });
        think = (view) => new Map(idlers.map((b, i) => [i, b.think(view, TICK_DT)]));
      } else {
        round = new Mayhem({ seconds: 60, slots, seed, map: shot.map, chaos: CHAOS[shot.chaos ?? 'party'].settings, humor: 'unfiltered' });
        const bots = slots.map((i) => new Bot(i, makeRng(seed * 31 + i)));
        think = (view, loot, gear, tick, ways, toys) => {
          if (shot.van !== undefined && tick === Math.round(shot.van * 30)) round.world.van.call(0, round.world.map.w * 0.45);
          if (shot.duck !== undefined && tick === Math.round(shot.duck * 30)) round.world.mascot.fall();
          return new Map(bots.map((b, i) => [i, b.think(view, loot, TICK_DT, gear, ways, toys)]));
        };
      }
    }
    play = new LocalRound<Mayhem | FreeForAll>(round, think);
  }
  const room = {
    code: 'FILM42', phase: shot.room === 'lobby' ? 'lobby' : shot.room === 'results' ? 'results' : 'playing', hostId: null, watchers: 0, round: 1, startsAt: 0, endsAt: null,
    // The winner is whoever `--win` says, and the rest follow in order.
    results: shot.room === 'results' ? { winners: [`p${shot.win ?? 1}`], rows: [shot.win ?? 1, ...slots.filter((x) => x !== (shot.win ?? 1))].map((x) => ({ id: `p${x}` })), awards: [], certificates: [], highlights: [] } : null,
    map: shot.map ?? 'corner',
    settings: { roundSeconds: 60, mode: name === 'lantern' || name === 'ffa' ? 'ffa' : 'mayhem', map: 'auto', chaos: 'party', tweaks: {}, humor: 'clean' },
    players: slots.map((slot) => ({ id: `p${slot}`, slot, name: studio ? '' : NAMES[slot]!, look: lookOf(slot), ready: true, online: true, wins: 0 })),
  } as unknown as RoomView;

  let view = play.step(0);
  for (let t = 0; t < (shot.from ?? 0); t += TICK_DT) view = play.step(TICK_DT);
  document.body.style.cssText = 'margin:0;background:#191a44;overflow:hidden';
  const both = shot.renderer === 'both';
  const wide = both ? shot.width / 2 : shot.width;
  const source = (): StageSource => ({
    scene: shot.room === 'title' ? 'title' : shot.room === 'lobby' ? 'lobby' : shot.you === undefined ? 'tv' : 'arena',
    calm: false, shake: 0.6, quality: 'high', zoom: shot.zoom, camera: shot.camera ?? 'above', show: shot.show ?? 'clear', shadows: 'high', bloom: true, room, you: shot.you === undefined ? null : `p${shot.you}`, world: () => view.world,
  });
  // Prime the listener once. Each renderer then follows its owl and camera
  // through movementAudio on every draw, including the Geode crossfade.
  movementAudio()(source(), view.world);
  await Promise.allSettled(decoding);
  sound.decodeAudioData = decode;
  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:absolute;left:0;top:0;width:${wide}px;height:${shot.height}px`;
    document.body.append(canvas);
    return canvas;
  };
  const stages: StageLike[] = [];
  const sheets: HTMLCanvasElement[][] = [];
  if (shot.renderer !== '3d') {
    const canvas = make();
    const flat = new Stage(canvas, source, () => {});
    if (shot.look) (flat as unknown as { target: () => unknown }).target = () => shot.look;
    stages.push(flat);
    sheets.push([canvas]);
  }
  if (shot.renderer !== '2d') {
    const canvas = make();
    const deep = await Stage3.open(canvas, source, () => {});
    deep.steady = true;
    // A film cannot start before the scenery has arrived.
    if (shot.map) await deep.ready(shot.map);
    if (shot.at) deep.hold = shot.at;
    if (shot.eye) deep.stand = { ...shot.eye, yaw: (shot.eye.yaw * Math.PI) / 180, pitch: (shot.eye.pitch * Math.PI) / 180, fov: (shot.eye.fov * Math.PI) / 180, dist: 11 };
    stages.push(deep);
    look = () => {
      const c = shot.you === undefined ? null : clarity(deep, shot.you);
      return c && { ...c, calls: deep.stats.calls, triangles: deep.stats.triangles };
    };
    const words = canvas.nextElementSibling as HTMLCanvasElement;
    words.style.cssText = canvas.style.cssText;
    // A picture of a place has no names over it and nobody going BONK.
    sheets.push(shot.eye && shot.bare ? [canvas] : [canvas, words]);
  }
  const out = document.createElement('canvas');
  out.width = shot.width;
  out.height = shot.height;
  const c = out.getContext('2d')!;
  const feed: Array<{ at: number; e: Extract<RoundEvent, { k: 'kill' }> }> = [];
  let headline: { at: number; text: string } | null = null;
  const called = (slot: number) => NAMES[slot] ?? 'Somebody';

  const hear = (e: RoundEvent) => {
    playEvent(e, shot.you ?? -1, shot.you === undefined, () => 4, false, room.map);
    if (e.k === 'lastcall') lastCall = true;
    if (e.k === 'say') headline = { at: now, text: e.line.replaceAll('{v}', called(e.v ?? -1)).replaceAll('{k}', called(e.o ?? -1)) };
    if (e.k === 'kill') feed.push({ at: now, e });
  };
  /** The game's own feed, near enough: who, with what, whom. */
  const killed = (e: Extract<RoundEvent, { k: 'kill' }>, y: number) => {
    const off = e.what === 'edge' || e.what === 'pit';
    const bits: Array<{ text?: string; color?: string; gear?: WeaponId; fell?: boolean }> = [];
    const tint = (slot: number) => `color-mix(in srgb, ${colorHex(lookOf(slot).color)} 62%, #fff)`;
    if (e.by >= 0 && e.by !== e.p) bits.push({ text: called(e.by), color: tint(e.by) });
    const how = off ? e.via : e.what;
    if (how && how in WEAPONS && how !== 'wing') bits.push({ gear: how as WeaponId });
    else if (how) bits.push({ text: how === 'wing' ? 'slap' : phrase(how).replace(/^(a|an|the|his|her) /, ''), color: '#c3cdf2' });
    if (off) bits.push({ fell: true });
    bits.push({ text: called(e.p), color: tint(e.p) });
    c.font = '700 19px "Fira Sans", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const wide = bits.map((b) => (b.text ? c.measureText(b.text).width : 30));
    let x = shot.width - 22 - wide.reduce((a, b) => a + b + 11, 0);
    c.fillStyle = e.p === shot.you ? 'rgba(120,18,48,.88)' : 'rgba(10,14,34,.78)';
    c.beginPath();
    c.roundRect(x - 13, y - 17, shot.width - 9 - (x - 13), 34, 5);
    c.fill();
    bits.forEach((b, i) => {
      if (b.text) {
        c.fillStyle = b.color!;
        c.fillText(b.text, x, y + 1);
      } else if (b.gear) {
        c.save();
        c.translate(x + 15, y);
        c.scale(21, 21);
        c.rotate(-0.7);
        c.translate(-0.45, 0);
        drawWeapon(c, b.gear, 0.4);
        c.restore();
      } else {
        c.strokeStyle = '#fff';
        c.lineWidth = 3.4;
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(x + 15, y - 11);
        c.lineTo(x + 15, y + 7);
        c.moveTo(x + 8, y);
        c.lineTo(x + 15, y + 8);
        c.lineTo(x + 22, y);
        c.stroke();
      }
      x += wide[i]! + 11;
    });
    c.textBaseline = 'alphabetic';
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
    playing = playing.filter(({ s, end }) => {
      if (end > now / 1000) return true;
      s.onended?.(new Event('ended'));
      s.onended = null;
      return false;
    });
    // By the results the round has stopped, and only the ending moves.
    view = shot.room === 'results' ? { ...view, events: [] } : play.step(shot.speed / shot.fps);
    // The staged scenes run on the older mode's street, which has coins in it. This map is never played for coins, so nobody should be shown any.
    if (shot.map === 'deadletter') (view.world as { loot: unknown[] }).loot = [];
    if (view.events.length) {
      for (const s of stages) s.onEvents(view.events, source());
      view.events.forEach(hear);
    }
    const mine = view.world.owls.find((o) => o.slot === shot.you);
    if (mine && shot.camera === 'behind') {
      const near = view.world.owls.filter((o) => o !== mine && o.dead <= 0).sort((a, b) => Math.hypot(a.x - mine.x, a.y - mine.y) - Math.hypot(b.x - mine.x, b.y - mine.y))[0];
      const v = Math.hypot(mine.vx, mine.vy);
      const want = shot.yaw !== undefined ? (shot.yaw * Math.PI) / 180 : near && Math.hypot(near.x - mine.x, near.y - mine.y) < 5 ? Math.atan2(near.y - mine.y, near.x - mine.x) : v > 1.5 && !mine.stun ? Math.atan2(mine.vy, mine.vx) : mine.stun ? gaze.yaw : mine.aim;
      // Nobody turns their head any faster than this.
      const by = Math.atan2(Math.sin(want - gaze.yaw), Math.cos(want - gaze.yaw));
      gaze.yaw += now < 80 ? by : by * (1 - Math.exp((-3.4 * shot.speed) / shot.fps));
      if (shot.pitch !== undefined) gaze.pitch = (shot.pitch * Math.PI) / 180;
    }
    conduct({
      scene: shot.room ?? 'playing', since: now / 1000, lastCall, inside: false, dead: (mine?.dead ?? 0) > 0,
      door: mine ? Math.hypot(mine.x - DOOR.x, mine.y - DOOR.y) : 6, heat: (view.world.prize?.[6] ?? 0) >= 2 || view.world.van?.[0] === 1,
    });
    const run = pending;
    pending = [];
    for (const f of run) f(now);
    c.fillStyle = '#191a44';
    c.fillRect(0, 0, shot.width, shot.height);
    sheets.forEach((s, i) => s.forEach((k) => c.drawImage(k, i * wide, 0, wide, shot.height)));
    if (both) {
      c.fillStyle = '#fff';
      c.fillRect(wide - 1, 0, 2, shot.height);
      words('Before', 20, 40, 26, '#fff', 'left');
      words('Now', wide + 20, 40, 26, '#fff', 'left');
    }
    if (!shot.bare) {
      feed.filter((f) => now - f.at < 5000).slice(-5).forEach((f, i) => killed(f.e, 34 + i * 38));
      if (headline && now - headline.at < 2300) words(headline.text, shot.width / 2, shot.height - 46, 34, '#ffd45c', 'center');
    }
    if (name === 'lantern' && !shot.bare) {
      const height = Math.round(shot.height * 0.066);
      c.fillStyle = 'rgba(7,18,26,.86)';
      c.fillRect(0, shot.height - height, shot.width, height);
      c.font = '600 ' + Math.round(height * 0.46) + 'px Arial';
      c.textAlign = 'left';
      c.fillStyle = '#fff7df';
      c.fillText(TAKES[arg as keyof typeof TAKES].name, height * 0.6, shot.height - height * 0.32);
      c.textAlign = 'right';
      c.fillStyle = '#a2ead8';
      c.fillText('LANTERN BEND    /    ' + (shot.camera === 'behind' ? 'BEHIND' : 'OVERHEAD'), shot.width - height * 0.6, shot.height - height * 0.32);
    }
    return out.toDataURL('image/jpeg', 0.92);
  };
  await document.fonts.load('20px Anton');
  await new Promise((r) => setTimeout(r, 50));
  return null;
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

Object.assign(window, { film: { open, frame: () => step(), look: () => look(), audio } });
