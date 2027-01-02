/**
 * The range: one street, everything in the game in your hand, and nobody keeping score. For finding out whether a weapon is any
 * good to fire. The real rules, the real 3D view and the real sounds, with the cupboard left open.
 *   npm run portable -- --range
 */
import './shelf.ts';
import { unlock } from '../../src/client/audio.ts';
import { gaze, stickToWorld, turnBy } from '../../src/client/gaze.ts';
import type { WorldView } from '../../src/client/net/game.ts';
import { LocalRound } from '../../src/client/net/local.ts';
import type { StageSource } from '../../src/client/render/stage.ts';
import { Stage3 } from '../../src/client/render3d/stage3.ts';
import { ZOOMS } from '../../src/client/render3d/view.ts';
import { app } from '../../src/client/store.ts';
import type { RoomView } from '../../src/shared/protocol.ts';
import { BIRD_IDS, type BirdId, BIRDS, HAT_IDS, type Look, OWL_COLORS } from '../../src/shared/looks.ts';
import { TICK_DT } from '../../src/shared/constants.ts';
import { Bot } from '../../src/shared/sim/bot.ts';
import { type MapId, MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { CHAOS } from '../../src/shared/sim/chaos/settings.ts';
import { RARITY, weapon, WEAPON_IDS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const NAMES = ['You', 'Jake', 'Priya', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles', 'Dot', 'Moss', 'Beans', 'Olive'];
/** The ones worth looking at first, and then everybody else. */
const FIRST: WeaponId[] = ['magnum', 'lance', 'maul', 'zerohour', 'sniper', 'aurum', 'bow', 'graviton', 'comet', 'piston', 'hive', 'aegis', 'veil', 'gunship'];
const ALL = [...FIRST, ...WEAPON_IDS.filter((w) => !FIRST.includes(w) && w !== 'wing')];
const FEEDBACK = { Full: { shake: 0.8, gentle: false, calm: false }, Softer: { shake: 0.3, gentle: true, calm: false }, Off: { shake: 0, gentle: true, calm: true } } as const;
const SPEEDS = [1, 0.5, 0.25, 0.1] as const;
const SPOTS: ReadonlyArray<readonly [number, number]> = [[9.4, 7.4], [11.2, 8.4], [13, 7.2], [8.4, 9], [14.6, 8.6], [10.4, 6.4], [12.2, 9.6], [15.6, 7.4], [7.4, 6.4], [16.4, 9.2], [13.8, 10.2]];

const set = {
  held: 'magnum' as WeaponId,
  targets: 'still' as 'none' | 'still' | 'moving' | 'fighting',
  crowd: 4,
  /** How much of it they take before they go. */
  tough: 'weak' as 'one hit' | 'weak' | 'normal',
  ammo: true,
  quick: false,
  speed: 1 as (typeof SPEEDS)[number],
  feedback: 'Full' as keyof typeof FEEDBACK,
  behind: true,
  bird: 'vex' as BirdId,
  map: 'corner' as MapId,
  show: false,
};
let round: LocalRound;
let world: WorldView;
let bots: Bot[] = [];
let room: RoomView;
let stage: Stage3 | null = null;
/** Whatever is being pressed, by a thumb, a mouse, or the showcase. */
const doing = { x: 0, y: 0, buttons: 0, dash: false };
const { attack, alt, jump, item } = BUTTON;
const pocket = (id: WeaponId) => weapon(id).slot === 'item';

const lookOf = (slot: number): Look => (slot === 0 ? { color: 'tomato', hat: 'none', bird: set.bird } : { color: OWL_COLORS[(slot * 3) % OWL_COLORS.length]!.id, hat: HAT_IDS[1 + (slot % (HAT_IDS.length - 1))]!, bird: BIRD_IDS[slot % BIRD_IDS.length]! });
let take = 0;
function reset(): void {
  const slots = NAMES.slice(0, set.targets === 'none' ? 1 : set.crowd).map((_n, i) => i);
  const seed = Math.floor(Math.random() * 1e6);
  room = {
    code: 'RANGE', phase: 'playing', hostId: null, watchers: 0, round: 1, startsAt: 0, endsAt: null, results: null, map: set.map,
    settings: { roundSeconds: 60, mode: 'mayhem', map: set.map, chaos: 'party', tweaks: {}, humor: 'clean' },
    players: slots.map((slot) => ({ id: `p${slot}`, slot, name: NAMES[slot]!, look: lookOf(slot), ready: true, online: true, wins: 0 })),
  } as unknown as RoomView;
  app.set({ room });
  bots = slots.map((i) => new Bot(i, makeRng(seed + i)));
  const m = new Mayhem({ seconds: 3600, slots, seed, map: set.map, chaos: { ...CHAOS.party.settings, events: 0, shows: 0, malfunction: 0 }, humor: 'clean' });
  const me = m.world.fighters.get(0)!;
  if (set.map === 'corner') Object.assign(me.body, { x: 4.6, y: 7.7 });
  round = new LocalRound(m, (v, loot, gear, tick, ways, toys) => {
    cupboard(m);
    return new Map(slots.map((i) => [i, i === 0 ? mine() : set.targets === 'fighting' ? bots[i]!.think(v, loot, TICK_DT, gear, ways, toys) : idle(m, i, tick)]));
  });
  world = round.step(0).world;
  gaze.yaw = 0;
  gaze.pitch = 0.2;
  take++;
}
/** Nobody runs out of anything in here. */
function cupboard(m: Mayhem): void {
  const f = m.world.fighters.get(0)!;
  const id = set.held;
  if (f.dead > 0) f.dead = Math.min(f.dead, 0.4);
  f.hp = 300;
  if (pocket(id)) {
    f.hand = null;
    if (f.item?.id !== id || (set.ammo && f.item.charges < 1)) f.item = { id, charges: 1, mut: 'none' } as typeof f.item;
  } else if (f.hand?.id !== id || (set.ammo && f.hand.charges < 2)) f.hand = { id, charges: weapon(id).charges, mut: 'none' } as typeof f.hand;
  if (set.quick) f.cool = f.itemCool = 0;
  if (set.targets === 'fighting') return;
  for (const [slot, o] of m.world.fighters) if (slot) {
    o.hand = o.item = null;
    if (o.dead > 1.2) o.dead = 1.2;
  }
}
/** Somebody to shoot at, who puts up with it. */
const away = new Map<number, number>();
function idle(m: Mayhem, slot: number, tick: number): Input {
  const f = m.world.fighters.get(slot)!;
  const [hx, hy] = SPOTS[(slot - 1) % SPOTS.length]!;
  const t = tick * TICK_DT;
  const goal = set.targets === 'moving' ? { x: hx, y: hy + Math.sin(t * 1.1 + slot * 1.7) * 2.4 } : { x: hx, y: hy };
  const [dx, dy] = [goal.x - f.body.x, goal.y - f.body.y];
  const d = Math.hypot(dx, dy);
  // Hit for six, they get up, and walk back for more. If it was a long way, they are put back.
  const far = d > 1 ? (away.get(slot) ?? 0) + TICK_DT : 0;
  away.set(slot, far);
  if (set.map === 'corner' && (far > 4.5 || (f.dead <= 0 && f.bornAt === m.world.tick))) {
    Object.assign(f.body, { x: hx, y: hy, z: 0, vx: 0, vy: 0 });
    f.hp = 300;
    away.set(slot, 0);
  }
  const full = { 'one hit': 1, weak: 110, normal: 300 }[set.tough];
  if (f.dead <= 0) f.hp = f.hp > full ? full : far <= 0 ? Math.min(full, f.hp + 2) : f.hp;
  return { x: d > 0.25 ? dx / d : 0, y: d > 0.25 ? dy / d : 0, dash: false, aim: Math.PI };
}

/** What a demonstration of each of them looks like: how long, and what is held when. */
const TURNS: Partial<Record<WeaponId, { s: number; press(t: number): number; run?: number }>> = {
  lance: { s: 5.4, press: (t) => (t > 0.6 && t < 2.6 ? attack : 0) },
  bow: { s: 5, press: (t) => ((t % 1.6) > 0.3 && (t % 1.6) < 1.25 ? attack : 0) },
  sniper: { s: 5, press: (t) => (t > 0.5 && t < 4.2 ? alt | (t % 1.7 > 1.2 && t % 1.7 < 1.3 ? attack : 0) : 0) },
  aurum: { s: 4.4, press: (t) => (t > 0.5 && t < 1.4 ? attack : t > 1.9 && t < 3.6 ? attack | alt : 0) },
  maul: { s: 4.6, press: (t) => (t > 1.2 && t < 1.3 ? attack : t > 2.9 && t < 3 ? attack : 0), run: 1.05 },
  graviton: { s: 4.6, press: (t) => (t > 0.4 && t < 2.3 ? alt : t > 2.3 && t < 2.45 ? alt | attack : 0) },
  gunship: { s: 9.5, press: (t) => (t > 0.4 && t < 0.5 ? item : t > 1.6 ? attack : 0) },
  zerohour: { s: 19, press: (t) => (t > 0.4 && t < 0.5 ? item : 0) },
  aegis: { s: 3, press: (t) => (t > 0.4 && t < 0.5 ? item : 0) },
  veil: { s: 4, press: (t) => (t > 0.4 && t < 0.5 ? item : 0) },
};
const turn = { i: 0, t: 0 };
function mine(): Input {
  const me = world.owls.find((o) => o.slot === 0)!;
  if (set.show) {
    const id = ALL[turn.i % FIRST.length]!;
    if (set.held !== id) pick(id);
    const how = TURNS[id] ?? { s: 4, press: (t: number) => (t % 0.9 > 0.5 && t % 0.9 < 0.58 ? attack : 0) };
    turn.t += TICK_DT;
    if (turn.t > how.s) Object.assign(turn, { i: turn.i + 1, t: 0 });
    const foe = world.owls.filter((o) => o.slot && o.dead <= 0).toSorted((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    const aim = foe ? Math.atan2(foe.y - me.y, foe.x - me.x) : 0;
    const by = Math.atan2(Math.sin(aim - gaze.yaw), Math.cos(aim - gaze.yaw));
    gaze.yaw += by * 0.12;
    const back = me.x > 7 && !how.run;
    const go = how.run && foe && Math.hypot(foe.x - me.x, foe.y - me.y) > 1.9 ? 1 : 0;
    return { x: back ? -0.8 : go * Math.cos(aim), y: go * Math.sin(aim), dash: false, buttons: how.press(turn.t), aim };
  }
  const [x, y] = set.behind ? stickToWorld(doing.x, doing.y) : [(doing.x - doing.y) * Math.SQRT1_2 * -1, (doing.x + doing.y) * Math.SQRT1_2 * -1];
  const aim = stage && set.behind ? stage.aimAhead(me) : me.x || me.y ? gaze.yaw : 0;
  const { dash } = doing;
  doing.dash = false;
  // One button does it, wherever the thing is kept.
  const b = pocket(set.held) && doing.buttons & attack && !me.calling ? (doing.buttons & ~attack) | item : doing.buttons;
  return { x, y, dash, buttons: b, aim };
}

const source = (): StageSource => {
  const f = FEEDBACK[set.feedback];
  return { scene: 'arena', calm: f.calm, shake: f.shake, gentle: f.gentle, quality: 'high', zoom: ZOOMS.medium, camera: set.behind ? 'behind' : 'above', show: 'clear', shadows: 'high', bloom: true, room, you: 'p0', take, pace: set.speed, world: () => world };
};
function pick(id: WeaponId): void {
  set.held = id;
  $('what').textContent = weapon(id).name;
  $('hint').textContent = weapon(id).hint;
  for (const b of $('guns').children) b.classList.toggle('on', (b as HTMLElement).dataset.id === id);
}
/** Buttons that go round a few choices, and say which one they are on. */
function choice<T>(name: string, all: readonly T[], get: () => T, put: (v: T) => void, say: (v: T) => string = String): void {
  const b = document.createElement('button');
  const show = () => (b.innerHTML = `<i>${name}</i>${say(get())}`);
  b.onclick = () => {
    put(all[(all.indexOf(get()) + 1) % all.length]!);
    show();
  };
  show();
  $('set').append(b);
}
function act(name: string, fn: () => void): void {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = fn;
  $('set').append(b);
}
/** Some number of explosions, in front of you, all on the same tick. */
function bang(n: number): void {
  const w = round.round.world;
  const me = w.fighters.get(0)!;
  for (let i = 0; i < n; i++) {
    const a = gaze.yaw + (i - (n - 1) / 2) * 0.35;
    const t = w.spawn('comet', me.body.x + Math.cos(a) * (5 + (i % 3)), me.body.y + Math.sin(a) * (5 + (i % 3)), 0, 0);
    if (t) Object.assign(t, { fuse: 0.05 + i * 0.001 });
  }
}

function thumbs(): void {
  const pad = (id: string, move: (x: number, y: number, dx: number, dy: number) => void, end: () => void) => {
    const el = $(id);
    let [who, sx, sy, lx, ly] = [-1, 0, 0, 0, 0];
    el.addEventListener('pointerdown', (e) => {
      unlock();
      if (who >= 0) return;
      [who, sx, sy, lx, ly] = [e.pointerId, e.clientX, e.clientY, e.clientX, e.clientY];
      el.setPointerCapture(who);
      move(0, 0, 0, 0);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== who) return;
      move(e.clientX - sx, e.clientY - sy, e.clientX - lx, e.clientY - ly);
      [lx, ly] = [e.clientX, e.clientY];
    });
    for (const n of ['pointerup', 'pointercancel'] as const) el.addEventListener(n, (e) => {
      if (e.pointerId !== who) return;
      who = -1;
      end();
    });
  };
  pad('walk', (x, y) => {
    const d = Math.max(46, Math.hypot(x, y));
    [doing.x, doing.y] = [x / d, y / d];
  }, () => ([doing.x, doing.y] = [0, 0]));
  pad('turn', (_x, _y, dx, dy) => turnBy(dx, dy, 'thumb'), () => {});
  const press = (id: string, bit: number, look = false) => {
    const el = $(id);
    let [lx, ly] = [0, 0];
    el.addEventListener('pointerdown', (e) => {
      unlock();
      set.show = false;
      el.setPointerCapture(e.pointerId);
      [lx, ly] = [e.clientX, e.clientY];
      doing.buttons |= bit;
    });
    // Hold to fire and drag to aim, with the one thumb.
    if (look) el.addEventListener('pointermove', (e) => {
      if (!(doing.buttons & bit)) return;
      turnBy(e.clientX - lx, e.clientY - ly, 'thumb');
      [lx, ly] = [e.clientX, e.clientY];
    });
    for (const n of ['pointerup', 'pointercancel'] as const) el.addEventListener(n, () => (doing.buttons &= ~bit));
  };
  press('fire', attack, true);
  press('aim', alt, true);
  press('jump', jump);
  $('dash').addEventListener('pointerdown', () => (doing.dash = true));
}
function keys(): void {
  const down = new Set<string>();
  const walk = () => {
    const h = (a: string, b: string) => (down.has(a) || down.has(b) ? 1 : 0);
    doing.x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft');
    doing.y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp');
  };
  addEventListener('keydown', (e) => {
    down.add(e.code);
    walk();
    if (e.code === 'Space') doing.buttons |= jump;
    if (e.code === 'ShiftLeft') doing.dash = true;
    if (e.code === 'KeyR') reset();
    const n = Number(e.key);
    if (n >= 1 && n <= 9) pick(ALL[n - 1]!);
  });
  addEventListener('keyup', (e) => {
    down.delete(e.code);
    walk();
    if (e.code === 'Space') doing.buttons &= ~jump;
  });
  const view = $('view');
  addEventListener('mousemove', (e) => document.pointerLockElement && turnBy(e.movementX, e.movementY, 'mouse'));
  view.addEventListener('mousedown', (e) => {
    unlock();
    if (!document.pointerLockElement) return void view.requestPointerLock?.();
    doing.buttons |= e.button === 2 ? alt : attack;
  });
  addEventListener('mouseup', (e) => (doing.buttons &= ~(e.button === 2 ? alt : attack)));
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => {
    if (document.pointerLockElement) pick(ALL[(ALL.indexOf(set.held) + (e.deltaY > 0 ? 1 : ALL.length - 1)) % ALL.length]!);
  });
}

async function main(): Promise<void> {
  gaze.on = true;
  reset();
  for (const id of ALL) {
    const b = document.createElement('button');
    b.textContent = weapon(id).name;
    b.dataset.id = id;
    b.style.borderColor = RARITY[weapon(id).rarity].color;
    b.onclick = () => ((set.show = false), pick(id));
    $('guns').append(b);
  }
  pick('magnum');
  choice('Targets', ['still', 'moving', 'fighting', 'none'] as const, () => set.targets, (v) => ((set.targets = v), reset()));
  choice('They take', ['weak', 'one hit', 'normal'] as const, () => set.tough, (v) => (set.tough = v), (v) => ({ 'one hit': 'one hit', weak: 'a few hits', normal: 'as many as ever' })[v]);
  choice('Players', [2, 4, 8, 12] as const, () => set.crowd as 4, (v) => ((set.crowd = v), reset()));
  choice('Speed', SPEEDS, () => set.speed, (v) => (set.speed = v), (v) => (v === 1 ? 'normal' : `${v}x`));
  choice('Feedback', Object.keys(FEEDBACK) as Array<keyof typeof FEEDBACK>, () => set.feedback, (v) => (set.feedback = v));
  choice('Ammo', [true, false], () => set.ammo, (v) => (set.ammo = v), (v) => (v ? 'endless' : 'real'));
  choice('Cooldowns', [false, true], () => set.quick, (v) => (set.quick = v), (v) => (v ? 'off' : 'on'));
  choice('Owl', BIRD_IDS, () => set.bird, (v) => {
    set.bird = v;
    room = { ...room, players: room.players.map((p) => (p.slot ? p : { ...p, look: lookOf(0) })) };
  }, (v) => BIRDS.find((b) => b.id === v)!.name);
  choice('Camera', [true, false], () => set.behind, (v) => (set.behind = v), (v) => (v ? 'behind' : 'above'));
  choice('Map', Object.keys(MAPS) as MapId[], () => set.map, (v) => ((set.map = v), reset()), (v) => MAPS[v].name);
  act('Boom', () => bang(1));
  act('Six booms', () => bang(6));
  act('Last 3 seconds', () => {
    const { legends } = round.round.world;
    if (legends.last) legends.last.left = Math.min(legends.last.left, 3.1);
  });
  act('Show me all of them', () => {
    set.show = !set.show;
    Object.assign(turn, { i: 0, t: 0 });
  });
  act('Reset', reset);
  $('more').onclick = () => ($('set').hidden = !$('set').hidden);
  thumbs();
  keys();
  const frames: number[] = [];
  stage = await Stage3.open($<HTMLCanvasElement>('view'), source, (dt) => {
    frames.push(dt);
    if (frames.length > 180) frames.shift();
    const out = round.step((Math.min(dt, 100) / 1000) * set.speed);
    world = out.world;
    if (out.events.length) stage?.onEvents(out.events as RoundEvent[], source());
    if (round.over) reset();
  });
  $('wait').remove();
  setInterval(() => {
    if (frames.length < 20 || !stage) return;
    const sorted = frames.toSorted((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
    const { calls, triangles, cpu, relief } = stage.stats;
    const l = stage.load;
    $('rate').textContent = `${Math.round(1000 / mean)} fps, worst 1 in 100: ${sorted[Math.floor(sorted.length * 0.99)]!.toFixed(0)} ms. ${calls} draws, ${(triangles / 1000).toFixed(0)}k triangles, ${cpu.toFixed(1)} ms of script. ${l.bits} bits, ${l.smoke} smoke, ${l.scars} marks${relief ? `, eased off ${relief}` : ''}`;
  }, 500);
}
main().catch((e) => ($('wait').textContent = `This could not start: ${(e as Error).message}`));
