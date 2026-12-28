/**
 * A tour in one file, on whatever opens it: the real rules, the real 3D view
 * and no server. Watch what each map does, one scene at a time, or play it against bots. Built by
 * `npm run portable`. For looking at things; the game itself is the server's.
 */
import './shelf.ts';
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
import { type MapId, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { MEET_SCENES } from '../film/meet.ts';
import { gaze } from '../../src/client/gaze.ts';
import { FAME_SCENES } from '../film/fame.ts';
import { FIGHT_SCENES } from '../film/fights.ts';
import { OFFICE_SCENES } from '../film/office.ts';
import { ROPE_SCENES } from '../film/ropes.ts';
import { TRICK_SCENES } from '../film/tricks.ts';
import { YARD_SCENES } from '../film/yard.ts';

/** name, what it shows, seconds, whose camera */
const SCENES: ReadonlyArray<readonly [string, string, number, number]> = [
  ['maul', 'Thunder Maul: one swing, and nobody is standing', 4, 0],
  ['lance', 'Sunlance: hold it, and then a straight line', 4.4, 0],
  ['comet', 'Comet Charge: it sticks to you', 4.4, 0],
  ['sniper', 'Longwatch Rifle: one clean shot', 4.2, 0],
  ['gunship', 'Nightjar Gunship: from the sky', 9.5, 0],
  ['zerohour', 'Zero Hour: ten seconds', 13.5, 0],
  ['bow', 'Moonstring Bow: hold it longer, hit harder', 5.8, 0],
  ['veil', 'Veil Potion: what you hold still shows', 5, 0],
  ['magnum', 'Midnight Magnum: six, and each one matters', 4.4, 0],
  ['graviton', 'Graviton Caster: take hold of something, and launch it', 4, 0],
  ['aurum', 'Aurum Rifle: the one everybody wants', 5, 0],
  ['aegis', 'Aegis Flask: a second bar, that goes first', 5, 0],
  ['piston', 'Piston Fist: from five metres away', 3.4, 0],
  ['hive', 'Hornet Nest: they go for whoever is nearest', 8, 0],
  ['dog', 'The Scrapyard: his name is Biscuit', 6, 0],
  ['fetch', 'The Scrapyard: throw him something and he is your dog', 6, 0],
  ['compactor', 'The Scrapyard: a frying pan goes in, and something worse comes out', 6, 0],
  ['magnet', 'The Scrapyard: you can always let go of it', 7, 1],
  ['ejector', 'The Scrapyard: do not sit in it', 4, 0],
  ['shredder', 'The Scrapyard: confidential', 4, 0],
  ['exit', 'Gate 13: doors to manual', 8, 1],
  ['engine', 'Gate 13: please stand behind the yellow line', 7, 0],
  ['tumble', 'High Noon: here it comes', 7, 1],
  ['bull', 'High Noon: it has thrown the mayor', 5, 1],
  ['train', 'High Noon: the train does not stop', 7, 0],
  ['roulette', 'All In: no more bets', 6, 1],
  ['pinball', 'All In: somebody has to be the ball', 7, 0],
  ['dice', 'All In: both of them are looking at you', 6, 1],
  ['walls', 'The Building Site: it is only plasterboard', 5, 0],
  ['digger', 'The Building Site: the driver is at lunch', 5, 0],
  ['loos', 'The Building Site: three doors, one toilet', 6, 0],
  ['cart', "Fool's Gold: mind the carts", 5.6, 0],
  ['hole', "Fool's Gold: nobody has found the bottom", 6, 1],
  ['cavein', "Fool's Gold: loud noises, underground, among barrels", 5.4, 3],
  ['hop', 'The Understory: over the river on mushrooms', 8, 0],
  ['vine', 'The Understory: a vine', 4, 0],
  ['boulder', 'The Understory: somebody stood on the wrong stone', 8, 0],
  ['flytrap', 'The Understory: a very large plant', 7, 0],
  ['chandelier', 'Quiet Hours: somebody has pulled the bell', 5, 1],
  ['ghost', 'Quiet Hours: the furniture has opinions', 5, 3],
  ['armor', 'Quiet Hours: there is nobody in there', 5, 0],
  ['dominoes', 'Quiet Hours: the library', 5, 1],
  ['geese', 'Any map, any time: a goose air strike', 12.4, 0],
  ['laser', 'Any map, any time: somebody has aimed the laser show', 9, 0],
  ['pigeons', 'Any map, any time: zombie pigeons', 13, 0],
  ['parcel', 'Any map, any time: a care package', 18, 0],
  ['slipper', 'Any map, any time: you woke his mother', 13.6, 0],
  ['board', 'The Penthouse: the high board, and everybody who was having a quiet swim', 5, 0],
  ['wave', 'The Penthouse: the wave machine, and no far side to the pool', 6, 1],
  ['toaster', 'The Penthouse: a toaster, in the pool', 5.6, 2],
  ['rotor', 'The Penthouse: a parked helicopter', 5, 0],
  ['awning', 'The Penthouse: the quick way up to the bar', 3.6, 0],
  ['fan', 'The Penthouse: hot air', 5, 3],
  ['bridge', 'The Canal: the bridge goes up for the barge', 7.4, 0],
  ['weir', 'The Canal: over the weir, and out of a pipe', 4.6, 0],
  ['sluice', 'The Canal: somebody has opened the lock', 5, 1],
  ['carousel', 'The Canal: faster', 6, 0],
  ['claw', 'The Corner: somebody has put a coin in', 6.4, 1],
  ['grate', 'The Corner: the night train, underneath', 4.4, 0],
  ['slots', 'The Strip: the slot machine', 4.4, 0],
  ['wheel', 'The Strip: twice round', 11, 0],
  ['wash', 'The Strip: it does not check that you are a car', 6, 0],
  ['lean', 'The Strip: the golden duck', 6, 0],
  ['ball', 'The Scrapyard: the wrecking ball', 6, 0],
  ['belt', 'The Scrapyard: the conveyor belt', 4.6, 1],
  ['bass', 'The Roost District: the bass', 5, 2],
  ['disco', 'The Roost District: mind the disco ball', 6, 1],
  ['valet', 'The Roost District: you asked for a car', 5, 0],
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

let round: LocalRound;
let world: WorldView | null = null;
let you = 0;
let left = 0;
/** Which scene, or -1 for playing. */
let on = 0;
let looping = true;
let room: RoomView;
const caption = (text: string) => ($('what').textContent = text);

function setRoom(slots: number[], map: MapId = 'yard'): void {
  room = {
    code: 'YARD', phase: 'playing', hostId: null, watchers: 0, round: 1, startsAt: 0, endsAt: null, results: null, map,
    settings: { roundSeconds: 60, mode: 'mayhem', map, chaos: 'party', tweaks: {}, humor: 'clean' },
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
  showing.reel = new Reel(tape, MAPS[full.map], full, results.highlights as never, false, {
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
  const r = new LocalRound(m, (v, loot, gear, _t, ways, toys) => new Map(bots.map((b, i) => [i, b.think(v, loot, TICK_DT, gear, ways, toys)])));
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
  const { street, inputs } = (FAME_SCENES[name] ?? FIGHT_SCENES[name] ?? MEET_SCENES[name] ?? OFFICE_SCENES[name] ?? ROPE_SCENES[name] ?? TRICK_SCENES[name] ?? YARD_SCENES[name])!();
  setRoom(street.m.scores().map((s) => s.slot), street.w.map.id);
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
  round = new LocalRound(m, (v, loot, gear, _t, ways, toys) => {
    mine = readInput(() => {
      const o = world?.owls.find((q) => q.slot === 0);
      return pointer.at && o && stage ? stage.aimAt(pointer.at.x, pointer.at.y, o) : null;
    });
    // Without a mouse, face where you are going.
    if (!pointer.at && (mine.x || mine.y)) mine = { ...mine, aim: Math.atan2(mine.y, mine.x) };
    return new Map(bots.map((b, i) => [i, i === 0 ? mine : b.think(v, loot, TICK_DT, gear, ways, toys)]));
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
/** The Hall of Fame is for looking along, so those are seen from over the shoulder. */
const behind = (): boolean => on >= 0 && SCENES[on]![0] in FAME_SCENES;
const live = (): StageSource => ({
  scene: 'arena', calm: false, shake: 0.6, quality: 'high', zoom: innerHeight > innerWidth ? ZOOMS.wide : ZOOMS.medium, camera: behind() ? 'behind' : 'above', show: 'clear', shadows: 'high', bloom: true, room, you: `p${you}`, world: () => world!,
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
    const me = behind() ? world.owls.find((o) => o.slot === you) : undefined;
    if (me) {
      const by = Math.atan2(Math.sin(me.aim - gaze.yaw), Math.cos(me.aim - gaze.yaw));
      gaze.yaw += by * (left > SCENES[on]![2] - 0.1 ? 1 : 1 - Math.exp(-dt / 300));
      gaze.pitch = 0.2;
    }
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
