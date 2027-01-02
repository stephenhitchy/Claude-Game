/**
 * Films the built game being played: the real server, the real client with everything on the screen, real keys. Everybody's clock is
 * held still between one frame and the next, so that a machine with no graphics card can take as long as it likes over each of them
 * and the film still runs at the right speed. `npm run build` first. Needs ffmpeg. There is no sound: that is what `npm run film` is for.
 *   npm run record -- hands --out=hands.mp4          E into a charged shot, a dodge in the air, and somebody taking what was put down
 *   npm run record -- rounds --out=rounds.mp4        from nothing to the workshop, its clock, the hall, customs and a swap
 *   npm run record -- hands --still=1,4.2            pictures at those seconds instead
 *   npm run record -- hands --dry                    no picture: who is where, on the rules alone, in a second
 * Options: --size=1280x720 (the window), --scale=0.75 (how much of that to draw), --fps=30, --quality=low|medium|high, --camera=above
 *
 * Where people stand and what they press is written down below, so any film from here is a staged one and should say so.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from 'playwright';
import { SimClient } from '../tests/helpers/client.ts';
import type { ChaosWorld, Fighter } from '../src/shared/sim/chaos/world.ts';
import { stickToWorld } from '../src/client/gaze.ts';
import { FreeForAll } from '../src/shared/sim/ffa/round.ts';
import { PLAYTEST, type ShelfId, trialRules } from '../src/shared/sim/ffa/trials.ts';
import { aloft, BUTTON, type Input, NO_INPUT } from '../src/shared/sim/movement.ts';
import type { WeaponId } from '../src/shared/sim/chaos/weapons.ts';

const [name = 'hands', ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('='))) as Record<string, string | undefined>;
const [width = 1280, height = 720] = opt.size?.split('x').map(Number) ?? [];
const [scale, fps] = [Number(opt.scale ?? 0.75), Number(opt.fps ?? 30)];

/** What the person at the keyboard is doing. `yaw` and `pitch` are where they are looking, in degrees. */
interface Hands { keys: string[]; mouse?: boolean; yaw: number; pitch?: number }
interface Scene {
  seconds: number;
  /** How many ticks after a parcel goes past the same place it starts, so that none of them is in front of the camera when it matters. */
  phase?: number;
  /** Platforms fill by themselves, and this many of them, this fast. Otherwise nothing turns up that was not put there. */
  shelves?: ShelfId;
  /** Slot 0 is the browser. Everybody else is on the end of a wire. */
  players: string[];
  set(w: ChaosWorld, put: (slot: number, x: number, y: number) => Fighter): void;
  you(t: number, me: Fighter, w: ChaosWorld): Hands;
  them(slot: number, t: number, f: Fighter, w: ChaosWorld): Partial<Input>;
}
const give = (f: Fighter, id: WeaponId, charges: number): void => { f.hand = { id, charges, mut: 'none' }; };
const to = (f: Fighter, x: number, y: number): Partial<Input> => {
  const [dx, dy] = [x - f.body.x, y - f.body.y];
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d, aim: Math.atan2(dy, dx) };
};

const SCENES: Record<string, () => Scene> = {
  hands: () => {
    let armed = -1;
    let hopped = -1;
    let fired = -1;
    let swung = -1;
    let seen = -1;
    return {
      seconds: 6.6, phase: 26, players: ['Stephen', 'Priya', 'Turbo', 'Mabel'],
      set(w, put) {
        // An arm's length and a bit to the side of the gold platform, which used to be too far.
        give(put(0, 18.62, 14.85), 'bat', 5);
        // Where the crosshair is, and not where the owl is: the camera looks over a shoulder.
        put(1, 13.4, 14.25);
        put(2, 17.7, 19.6);
        put(3, 30, 28);
        w.supply.fill(w.supply.pads[0]!, 0, 'lance');
      },
      you(t, me, w) {
        const turbo = w.fighters.get(2)!;
        const keys: string[] = [];
        // E, and the trigger straight after it, and held.
        if (t >= 1.3 && t < 1.42) keys.push('KeyE');
        if (fired < 0 && me.hand?.id === 'lance' && me.hand.charges === 4) fired = t;
        const mouse = t >= 1.42 && (fired < 0 || t < fired + 0.2);
        // Back out of the way, a little to the left, still looking the same way.
        if (fired >= 0 && t > fired + 0.35 && hopped < 0) {
          if (me.body.x < 20.5) keys.push('KeyS');
          if (me.body.y < 15.3) keys.push('KeyA');
        }
        // He has it, and he is coming.
        if (seen < 0 && turbo.hand) seen = t;
        if (hopped < 0 && seen >= 0 && t >= seen + 0.32) hopped = t;
        if (hopped >= 0 && t < hopped + 0.75) keys.push('KeyD');
        if (hopped >= 0 && t < hopped + 0.1) keys.push('Space');
        if (hopped >= 0 && t >= hopped + 0.2 && t < hopped + 0.28) keys.push('ShiftLeft');
        // Eyes on whoever has the bat now.
        const s = hopped < 0 ? 0 : Math.max(0, Math.min(1, (t - hopped - 0.3) / 0.6));
        const want = (Math.atan2(turbo.body.y - me.body.y, turbo.body.x - me.body.x) * 180) / Math.PI;
        // Until the shot, a shade to the left of straight ahead, which is where the crosshair finds somebody.
        const straight = fired < 0 || t < fired + 0.4 ? 174 : Math.min(180, 174 + (t - fired - 0.4) * 20);
        const off = ((want - straight + 540) % 360) - 180;
        return { keys, mouse, yaw: straight + off * s * s * (3 - 2 * s), pitch: 13 };
      },
      them(slot, t, f, w) {
        const me = w.fighters.get(0)!;
        if (slot === 1) return { aim: 0 };
        if (slot !== 2 || fired < 0 || t < fired + 0.1) return { aim: -Math.PI / 2 };
        const bat = [...w.things.values()].find((q) => q.until >= 0);
        if (!f.hand && bat) return f.body.y > 16.4 ? to(f, 17.7, 15.9) : to(f, bat.x, bat.y);
        if (armed < 0 && f.hand) armed = t;
        const near = Math.hypot(me.body.x - f.body.x, me.body.y - f.body.y);
        const go = to(f, me.body.x, me.body.y);
        if (armed < 0) return {};
        // A moment to admire it, and then one good swing at where they are.
        if (t < armed + 0.35) return { aim: go.aim };
        if ((near < 2.5 && swung < 0) || f.swing) {
          if (swung < 0) swung = t;
          return { ...go, buttons: BUTTON.attack };
        }
        return swung < 0 || t > swung + 1 ? go : { aim: go.aim };
      },
    };
  },
};
/** The last of the four seconds, from close to. */
SCENES.fade = () => ({
  seconds: 5.4, players: ['Stephen', 'Priya'],
  set(w, put) {
    give(put(0, 8, 26), 'bat', 5);
    put(1, 30, 28);
    const t = w.spawn('sniper', 8.6, 26.3, w.fighters.get(0)!.body.z, -1)!;
    t.charges = 3;
  },
  you: (t) => ({ keys: t >= 0.3 && t < 0.4 ? ['KeyE'] : t > 0.5 && t < 0.85 ? ['KeyS', 'KeyD'] : [], yaw: 0, pitch: 24 }),
  them: () => ({}),
});
/** From nothing, by way of the workshop and its clock, across the hall to customs, and a swap. The two platforms of the supply trial. */
SCENES.rounds = () => {
  let yaw = 72;
  let took = -1;
  let there = -1;
  let wound = false;
  let hop = -1;
  return {
    seconds: 12.6, shelves: 'both', players: ['Stephen', 'Priya', 'Turbo', 'Mabel'],
    set(w, put) {
      put(0, 2.2, 13.4);
      // Out of the way, in the yard and the plant room.
      put(1, 29.4, 28);
      put(2, 12, 28);
      put(3, 32.6, 22);
      const { pads } = w.supply;
      for (const p of pads) Object.assign(p, { thing: -1, left: 30 });
      Object.assign(pads[6]!, { left: 9 });
      Object.assign(pads[0]!, { left: 14 });
      w.supply.fill(pads[7]!, 7, 'bow');
      w.supply.fill(pads[4]!, 4, 'bat');
      w.supply.dirty = true;
    },
    you(t, me, w) {
      const { pads } = w.supply;
      // Somebody had what was here a few seconds ago, so the clock starts part of the way round.
      if (!wound && t > 0.25) {
        wound = true;
        Object.assign(pads[6]!, { left: 3.6 });
        w.supply.dirty = true;
      }
      const { x, y, z } = me.body;
      const [first, last] = [pads[6]!, pads[7]!];
      if (took < 0 && me.hand) took = t;
      const aim = took < 0 || t < took + 0.35 ? first : last;
      const left = Math.hypot(aim.x - x, aim.y - y);
      const step = w.ways!.next([x, y, z], [aim.x, aim.y, aim.z]);
      const keys: string[] = [];
      const want = (Math.atan2((left < 2 || !step ? aim.y : step.y) - y, (left < 2 || !step ? aim.x : step.x) - x) * 180) / Math.PI;
      const off = ((want - yaw + 540) % 360) - 180;
      if (left > 0.5) yaw += Math.max(-4.5, Math.min(4.5, off * 0.16));
      if (aim === first) {
        // Up to the edge of it, and wait there to see what it will be.
        if (left > (first.thing >= 0 ? 0.4 : 1.5)) keys.push('KeyW');
      } else if (there < 0) {
        if (Math.abs(off) < 50) keys.push('KeyW');
        if (Math.abs(off) > 14) keys.push(off > 0 ? 'KeyD' : 'KeyA');
        if (step?.jump && hop < 0 && !aloft(me.body)) hop = t;
        if (left < 0.9) there = t;
      }
      if (hop >= 0 && t < hop + 0.12) keys.push('Space');
      if (hop >= 0 && t > hop + 0.6) hop = -1;
      if (there >= 0 && t > there + 0.5 && t < there + 0.6) keys.push('KeyE');
      return { keys, yaw, pitch: aim === first && left < 3 ? 24 : 15 };
    },
    them: () => ({}),
  };
};
const scene = SCENES[name]!();

const place = (w: ChaosWorld) => (slot: number, x: number, y: number): Fighter => {
  const f = w.fighters.get(slot)!;
  const z = w.floorAt(x, y, 1.9);
  Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
  f.peak = f.stood = z;
  f.safe = 0;
  return f;
};
const say = (f: Fighter) => `${f.body.x.toFixed(1)},${f.body.y.toFixed(1)},${f.body.z.toFixed(1)} ${f.hand?.id ?? '-'}${f.hand?.charges ?? ''} hp${f.hp}${aloft(f.body) ? ' air' : ''}${f.body.dash > 0 ? ' DASH' : ''}${f.draw > 0 ? ' draw' : ''}${f.swing ? ' swing' : ''}`;

if ('dry' in opt) {
  const m = new FreeForAll({ slots: scene.players.map((_, i) => i), seed: 5, map: 'deadletter', humor: 'clean', rules: trialRules(PLAYTEST.trial), shelves: scene.shelves ?? 'usual' });
  m.world.supply.idle = !scene.shelves;
  for (let i = 0; i < (scene.phase ?? 0); i++) m.tick(new Map());
  scene.set(m.world, place(m.world));
  const keys = { KeyE: BUTTON.interact, Space: BUTTON.jump } as Record<string, number>;
  let was: string[] = [];
  for (let i = 0; i < scene.seconds * 30; i++) {
    const h = scene.you(i / 30, m.world.fighters.get(0)!, m.world);
    const on = (k: string) => (h.keys.includes(k) ? 1 : 0);
    const yaw = (h.yaw * Math.PI) / 180;
    const [x, y] = stickToWorld(on('KeyD') - on('KeyA'), on('KeyS') - on('KeyW'), yaw);
    const buttons = h.keys.reduce((n, k) => n | (keys[k] ?? 0), h.mouse ? BUTTON.attack : 0);
    const acts = new Map<number, Input>([[0, { x, y, aim: yaw, buttons, dash: h.keys.includes('ShiftLeft') && !was.includes('ShiftLeft') }]]);
    was = h.keys;
    for (let s = 1; s < scene.players.length; s++) acts.set(s, { ...NO_INPUT, ...scene.them(s, i / 30, m.world.fighters.get(s)!, m.world) });
    m.tick(acts);
    const heard = (m.snapshot(false).e ?? []).flatMap((e) => (e.k === 'hit' ? [`${e.by} hits ${e.p} for ${e.d}`] : e.k === 'take' ? [`${e.p} takes`] : e.k === 'act' && e.s === 'beam' ? ['beam'] : []));
    if (i % 3 === 0 || heard.length) console.log((i / 30).toFixed(2), [...m.world.fighters.values()].slice(0, 3).map(say).join(' | '), heard.join(', '));
  }
  process.exit(0);
}

/* Everybody's idea of what time it is, from here on. */
let now = Date.now();
const real = Date.now.bind(Date);
let running = real();
Date.now = () => (running ? now + real() - running : now);
const freeze = (at: number) => { now = at; running = 0; };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const { startServer } = await import('../src/server/app.ts');
const server = await startServer({ port: 0, clientDir: path.resolve('dist/client'), config: { countdownMs: 1200, maxConnsPerIp: 100, createBurst: 100, lookupBurst: 100 } });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
await context.addInitScript((s) => {
  localStorage.setItem('ah:settings', JSON.stringify(s));
  // One picture for every frame of the film, once the clock is ours. Until then, one now and again.
  const w = window as unknown as { frames: FrameRequestCallback[]; film?: (dt: number) => void };
  w.frames = [];
  let mine = false;
  window.requestAnimationFrame = (f) => {
    w.frames.push(f);
    if (!mine) setTimeout(() => { if (!mine) for (const g of w.frames.splice(0)) g(performance.now()); }, 250);
    return w.frames.length;
  };
  window.cancelAnimationFrame = () => {};
  w.film = () => {
    mine = true;
    for (const g of w.frames.splice(0)) g(performance.now());
  };
}, { highlights: false, camera: opt.camera ?? 'behind', quality: opt.quality ?? 'medium', ...(opt.renderer ? { renderer: opt.renderer } : {}), shadows: 'low', bloom: true });
const page: Page = await context.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.clock.install({ time: Date.now() });
await page.goto(`http://localhost:${server.port}/`);
const push = (role: 'button' | 'radio', n: RegExp | string) => page.getByRole(role, { name: n, exact: typeof n === 'string' }).evaluate((b: HTMLElement) => b.click());
await page.getByPlaceholder('Your name').fill(scene.players[0]!);
await push('button', 'Start a room');
const code = (await page.locator('.stub-code strong').textContent())!;
const others: SimClient[] = [];
for (const n of scene.players.slice(1)) {
  const c = await SimClient.open(server.port, n);
  await c.join(code);
  c.ready();
  others.push(c);
}
const room = [...server.lobby.rooms.values()][0]! as unknown as { round: FreeForAll; settings: object; phase: string };
Object.assign(room.settings, { mode: 'ffa', map: 'deadletter', off: PLAYTEST.off, limit: PLAYTEST.limit, match: PLAYTEST.match, trial: PLAYTEST.trial, shelves: scene.shelves ?? 'usual' });
await push('button', /Start round/);
while (room.phase !== 'playing') await pause(50);
const match = () => room.round;
const w = match().world;
w.supply.idle = !scene.shelves;
const put = place(w);
/** Everybody where they start, and nothing lying about but what they start with. */
const stage = () => {
  for (const t of [...w.things.values()]) if (t.spec.weapon) w.remove(t);
  scene.set(w, put);
};
stage();
// The scenery takes a while to get here, and nothing starts without it.
await page.locator('.kit').waitFor({ state: 'visible', timeout: 120_000 });
for (let i = 0; i < 240 && !(await page.evaluate(() => (window as unknown as { afterHours?: { gaze: { on: boolean } } }).afterHours?.gaze.on)); i++) await pause(500);
await pause(3000);
// The first click is for the mouse, and not for whoever is in front of it.
await page.mouse.click(width / 2, height / 2);
await pause(3000);
// Both clocks stop, and they stop as far apart as they were, or the page would think that it had missed something.
let [apart, best] = [0, Infinity];
for (let i = 0; i < 40 && best > 12; i++) {
  const before = Date.now();
  const theirs = await page.evaluate(() => Date.now());
  const took = Date.now() - before;
  if (took < best) [apart, best] = [theirs - before - took / 2, took];
  await pause(60);
}
for (let ahead = 300, done = false; !done; ahead += 700) {
  const at = (await page.evaluate(() => Date.now())) + ahead;
  done = await page.clock.pauseAt(at).then(() => true, () => false);
  if (done) freeze(at - apart);
}
// The server may have got a little further than that already, and would wait for the film to catch up.
(room as unknown as { nextTickAt: number }).nextTickAt = now;
// One parcel after another, 7.6 tiles apart, at 3.4 tiles a second.
const gap = (7.6 / 3.4) * 30;
if (scene.phase !== undefined) while (Math.abs((w.tick % gap) - scene.phase) > 0.6) match().tick(new Map());
stage();
for (const f of w.fighters.values()) f.hp = w.rules.health;

const cdp = await context.newCDPSession(page);
const frames = Math.round(scene.seconds * fps);
const down = new Set<string>();
let ticks = match().tickCount;
/** Everybody else's buttons, once for every tick there is about to be. */
const wires = (t: number) => others.forEach((c, i) => {
  const f = w.fighters.get(i + 1)!;
  const act = { ...NO_INPUT, ...(f.dead > 0 ? {} : scene.them(i + 1, t, f, w)) };
  c.input(act.x, act.y, act.dash, act.aim ?? f.aim, act.buttons ?? 0);
});
async function frame(i: number): Promise<Buffer> {
  const t = i / fps;
  const h = scene.you(t, w.fighters.get(0)!, w);
  const want = new Set(h.keys);
  for (const k of [...down]) if (k !== 'mouse' && !want.has(k)) { await page.keyboard.up(k); down.delete(k); }
  for (const k of want) if (!down.has(k)) { await page.keyboard.down(k); down.add(k); }
  if (!!h.mouse !== down.has('mouse')) {
    if (h.mouse) { await page.mouse.down(); down.add('mouse'); } else { await page.mouse.up(); down.delete('mouse'); }
  }
  wires(t);
  now += 1000 / fps;
  // The server's own timer does the rest. It has its own idea of when, so wait until it has.
  const due = ticks + Math.floor(((i + 1) * 30) / fps);
  for (let n = 0; n < 60 && match().tickCount < due; n++) await pause(5);
  await pause(8);
  await page.clock.runFor(1000 / fps);
  await page.evaluate(({ yaw, pitch, dt }) => {
    const { gaze } = (window as unknown as { afterHours: { gaze: { yaw: number; pitch: number } } }).afterHours;
    gaze.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    gaze.pitch = pitch;
    (window as unknown as { film(dt: number): void }).film(dt);
    // What the stylesheet animates goes by our clock too.
    for (const a of document.getAnimations() as Array<Animation & { at?: number }>) {
      a.at = (a.at ?? 0) + dt;
      const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity);
      if (a.at >= end) a.finish();
      else { a.pause(); a.currentTime = a.at; }
    }
  }, { yaw: (h.yaw * Math.PI) / 180, pitch: ((h.pitch ?? 15) * Math.PI) / 180, dt: 1000 / fps });
  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  return Buffer.from(shot.data, 'base64');
}

const stills = opt.still?.split(',').map((s) => Math.round(Number(s) * fps));
const out = opt.out ?? `${name}.${stills ? 'jpg' : 'mp4'}`;
const ff = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const said = performance.now();
for (let i = 0; i < (stills ? Math.max(...stills) + 1 : frames); i++) {
  const jpeg = await frame(i);
  if (stills?.includes(i)) writeFileSync(out.replace(/(\.\w+)$/, `-${(i / fps).toFixed(1)}$1`), jpeg);
  if (ff && !ff.stdin.write(jpeg)) await once(ff.stdin, 'drain');
  if (opt.log) {
    if (i % 3 === 0) console.log((i / fps).toFixed(1), match().tickCount, [...w.fighters.values()].slice(0, 3).map(say).join(' | '));
  }
}
if (ff) {
  ff.stdin.end();
  await once(ff, 'close');
}
console.log(`${out}: ${stills ? `${stills.length} pictures` : `${(frames / fps).toFixed(1)} seconds`}, ${Math.round((performance.now() - said) / 1000)} seconds to take`);
others.forEach((c) => c.close());
await browser.close();
await server.close();
process.exit(0);
