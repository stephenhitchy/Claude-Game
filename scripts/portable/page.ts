/**
 * The test yard in one file, on whatever opens it: the real rules, the real 3D
 * view and no server. Watch the demo scenes, or play it against bots. Built by
 * `npm run portable`. For looking at things; the game itself is the server's.
 */
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { bindControls, bindUi, pointer, queueDash, readInput, setTouchAttack, setTouchJump, stick, view as controls } from '../../src/client/input.ts';
import { LocalRound } from '../../src/client/net/local.ts';
import type { WorldView } from '../../src/client/net/game.ts';
import type { StageSource } from '../../src/client/render/stage.ts';
import { Stage3 } from '../../src/client/render3d/stage3.ts';
import { ZOOMS } from '../../src/client/render3d/view.ts';
import { Reel, type ReelCard, showing } from '../../src/client/reel.ts';
import { Tape } from '../../src/client/replay.ts';
import { app } from '../../src/client/store.ts';
import { Highlights } from '../../src/client/ui/Highlights.tsx';
import { BIRD_IDS, HAT_IDS, OWL_COLORS, type Look } from '../../src/shared/looks.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { CHAOS } from '../../src/shared/sim/chaos/settings.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import type { RoomView, Snapshot } from '../../src/shared/protocol.ts';
import type { RoundEvent, RoundSnapshot } from '../../src/shared/sim/round.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { YARD_SCENES } from '../film/yard.ts';

declare const MODELS_INLINE: boolean;
/** name, what it shows, seconds, whose camera */
const SCENES: ReadonlyArray<readonly [string, string, number, number]> = [
  ['ramp', 'Walking up a ramp', 3.6, 0],
  ['climb', 'A car, then a container, then the one on top', 4.6, 0],
  ['under', 'Walking underneath somebody', 4.6, 0],
  ['glide', 'Off the highest roof, gliding', 4.4, 0],
  ['flop', 'Belly flop from a roof', 4, 0],
  ['toss', 'Thrown up to the bridge, thrown down off the roof', 5, 3],
  ['collapse', 'Two bats, four legs, one platform', 4.6, 0],
  ['lift', 'The lift', 7, 0],
  ['homer', 'Baseball bat', 4, 1],
  ['uppercut', 'Frying pan', 4, 1],
  ['boom', 'Rubber duck', 4.6, 0],
];
const NAMES = ['You', 'Jake', 'Priya', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles'];
const lookOf = (slot: number): Look => ({ color: OWL_COLORS[(slot * 3) % OWL_COLORS.length]!.id, hat: HAT_IDS[1 + (slot % (HAT_IDS.length - 1))]!, bird: BIRD_IDS[slot % BIRD_IDS.length]! });
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

if (MODELS_INLINE) {
  // The models are further down this same file, packed. Hand them over as if they had been fetched.
  const real = window.fetch.bind(window);
  window.fetch = async (what, init) => {
    const url = what instanceof Request ? what.url : String(what);
    const name = /models\/(\w+)\.glb/.exec(url)?.[1];
    const packed = name && document.getElementById(`m-${name}`);
    if (!packed) return real(what, init);
    const raw = atob(packed.textContent.trim());
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': 'model/gltf-binary' } });
  };
}

let round: LocalRound;
let world: WorldView | null = null;
let you = 0;
let left = 0;
/** Which scene, or -1 for playing. */
let on = 0;
let looping = true;
let room: RoomView;
const caption = (text: string) => ($('what').textContent = text);

function setRoom(slots: number[]): void {
  room = {
    code: 'YARD', phase: 'playing', hostId: null, watchers: 0, round: 1, startsAt: 0, endsAt: null, results: null, map: 'yard',
    settings: { roundSeconds: 60, mode: 'mayhem', map: 'yard', chaos: 'party', tweaks: {}, humor: 'clean' },
    players: slots.map((slot) => ({ id: `p${slot}`, slot, name: NAMES[slot]!, look: lookOf(slot), ready: true, online: true, wins: 0 })),
  } as unknown as RoomView;
  app.set({ room });
}
/** What a server would have sent, kept the way a browser keeps it. */
let takes = 0;
function record(tape: Tape, m: Mayhem): (s: RoundSnapshot) => void {
  const r = ++takes;
  return (s) => tape.add(JSON.parse(JSON.stringify({ t: 'snap', r, k: m.tickCount, n: (m.tickCount * 1000) / 30, ...s })) as Snapshot);
}
const reelRoot = createRoot($('reel'));
/** The three awards of a round that has just finished, on the same screen the game uses. */
function showReel(m: Mayhem, tape: Tape, then: () => void): void {
  const rows = m.scores();
  const top = rows[0]!.score;
  const results = {
    rows: rows.map((s, i) => ({ ...s, id: `p${s.slot}`, name: NAMES[s.slot]!, look: lookOf(s.slot), place: i + 1 })),
    awards: [], winners: rows.filter((s) => s.score === top).map((s) => `p${s.slot}`), mode: 'mayhem', certificates: [], highlights: m.highlights(),
  };
  const full = { ...room, phase: 'results', results } as unknown as RoomView;
  $('touch').hidden = $('top').hidden = $('bar').hidden = true;
  showing.reel = new Reel(tape, MAPS.yard, full, results.highlights as never, false, {
    events: (e) => stage?.onEvents(e, source()),
    card: (card: ReelCard | null) => {
      reelRoot.render(card ? createElement(Highlights, { room: full, card, tv: false }) : null);
      if (card) return;
      showing.reel = null;
      $('top').hidden = $('bar').hidden = false;
      then();
      caption(`${results.winners.map((id) => results.rows.find((x) => x.id === id)!.name).join(' and ')} won that, with ${top}`);
    },
  });
}
/** A whole round between computer players, played in the time it takes to work it out, and then the best of it. */
function best(): void {
  showing.reel?.stop();
  on = -2;
  const slots = NAMES.map((_n, i) => i);
  setRoom(slots);
  const seed = Math.floor(Math.random() * 1e6);
  const bots = slots.map((i) => new Bot(i, makeRng(seed + i)));
  const m = new Mayhem({ seconds: 60, slots, seed, map: 'yard', chaos: CHAOS.party.settings, humor: 'clean' });
  const tape = new Tape();
  const keep = record(tape, m);
  keep(m.snapshot(true));
  const r = new LocalRound(m, (v, loot, gear, _t, ways) => new Map(bots.map((b, i) => [i, b.think(v, loot, TICK_DT, gear, ways)])));
  r.onTick = keep;
  while (!r.over) world = r.step(TICK_DT).world;
  round = r;
  left = 1e9;
  showReel(m, tape, () => ((looping = true), watch(0)));
}
function watch(i: number): void {
  showing.reel?.stop();
  on = i;
  const [name, text, seconds, who] = SCENES[i]!;
  const { street, inputs } = YARD_SCENES[name]!();
  setRoom(street.m.scores().map((s) => s.slot));
  round = new LocalRound(street.m, (_v, _l, _g, tick) => new Map(Object.entries(inputs(tick)).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }])));
  you = who;
  left = seconds;
  caption(text);
  $('touch').hidden = true;
}
function play(): void {
  showing.reel?.stop();
  on = -1;
  const slots = NAMES.map((_n, i) => i);
  setRoom(slots);
  const seed = Math.floor(Math.random() * 1e6);
  const bots = slots.map((i) => new Bot(i, makeRng(seed + i)));
  let mine: Input = { x: 0, y: 0, dash: false };
  const m = new Mayhem({ seconds: 60, slots, seed, map: 'yard', chaos: CHAOS.party.settings, humor: 'clean' });
  const tape = new Tape();
  const keep = record(tape, m);
  keep(m.snapshot(true));
  round = new LocalRound(m, (v, loot, gear, _t, ways) => {
    mine = readInput(() => {
      const o = world?.owls.find((q) => q.slot === 0);
      return pointer.at && o && stage ? stage.aimAt(pointer.at.x, pointer.at.y, o) : null;
    });
    // Without a mouse, face where you are going.
    if (!pointer.at && (mine.x || mine.y)) mine = { ...mine, aim: Math.atan2(mine.y, mine.x) };
    return new Map(bots.map((b, i) => [i, i === 0 ? mine : b.think(v, loot, TICK_DT, gear, ways)]));
  });
  round.onTick = keep;
  // Into the awards, and then straight into another.
  ended = () => showReel(m, tape, play);
  you = 0;
  left = 1e9;
  const thumbs = matchMedia('(pointer: coarse)').matches;
  $('touch').hidden = !thumbs;
  caption(thumbs ? 'Steer on the left. Hold Jump to glide.' : 'Space jumps, hold it to glide. Shift dashes. Click to swing. E picks up.');
  setTimeout(() => on < 0 && caption(''), 7000);
}

/** What to do once a round is over. */
let ended: () => void = () => {};
const live = (): StageSource => ({
  scene: 'arena', calm: false, shake: 0.6, quality: 'high', zoom: innerHeight > innerWidth ? ZOOMS.wide : ZOOMS.medium, show: 'clear', shadows: 'high', bloom: true, room, you: `p${you}`, world: () => world!,
});
const source = (): StageSource => (showing.reel ? showing.reel.source(live()) : live());
let stage: Stage3 | null = null;
const frames: number[] = [];

async function main(): Promise<void> {
  watch(0);
  world = round.step(0).world;
  bindUi(() => {});
  bindControls();
  addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (pointer.at = { x: e.clientX, y: e.clientY }));
  const bar = $('bar');
  SCENES.forEach(([name], i) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => ((looping = false), watch(i));
    bar.append(b);
  });
  $('play').onclick = play;
  $('best').onclick = best;
  $('all').onclick = () => ((looping = true), watch(0));
  stage = await Stage3.open($<HTMLCanvasElement>('view'), source, (dt) => {
    frames.push(dt);
    if (frames.length > 120) frames.shift();
    if (showing.reel) return showing.reel.step(Math.min(dt, 100) / 1000);
    if (on === -1 && round.over) return ended();
    const out = round.step(Math.min(dt, 100) / 1000);
    world = out.world;
    if (out.events.length) stage?.onEvents(out.events as RoundEvent[], source());
    left -= Math.min(dt, 100) / 1000;
    if (left <= 0) {
      if (on >= 0) watch(looping ? (on + 1) % SCENES.length : on);
    }
  });
  controls.slope = stage.slope;
  $('wait').remove();
  setInterval(() => {
    const sorted = frames.toSorted((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / (frames.length || 1);
    $('rate').textContent = frames.length < 30 ? '' : `${Math.round(1000 / mean)} fps, slowest 1 in 20: ${sorted[Math.floor(sorted.length * 0.95)]!.toFixed(0)} ms`;
  }, 1000);
  Object.assign(window, { yard: { stage, watch, play, best, scenes: SCENES.map((s) => s[0]), at: () => ({ on, left, owls: world!.owls.length, calls: stage!.stats.calls, reel: showing.reel?.take ?? 0 }) } });
}

/** One thumb steers, the other presses. */
function touchPad(): void {
  const pad = $('stick');
  let id = -1;
  let from = { x: 0, y: 0 };
  pad.addEventListener('pointerdown', (e) => {
    [id, from] = [e.pointerId, { x: e.clientX, y: e.clientY }];
    pad.setPointerCapture(id);
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const [dx, dy] = [(e.clientX - from.x) / 46, (e.clientY - from.y) / 46];
    const d = Math.max(1, Math.hypot(dx, dy));
    Object.assign(stick, { x: dx / d, y: dy / d, active: true });
  });
  const stop = () => ((id = -1), Object.assign(stick, { x: 0, y: 0, active: false }));
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);
  const hold = (name: string, down: () => void, up: () => void = () => {}) => {
    $(name).addEventListener('pointerdown', (e) => (e.preventDefault(), down()));
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $(name).addEventListener(k, up);
  };
  hold('jump', () => setTouchJump(true), () => setTouchJump(false));
  hold('swing', () => setTouchAttack(true), () => setTouchAttack(false));
  hold('dash', queueDash);
}
touchPad();
main().catch((e: unknown) => {
  $('wait').textContent = `This could not start the 3D view here. ${e instanceof Error ? e.message : String(e)}`;
  Object.assign(window, { yardFailed: String(e) });
});
