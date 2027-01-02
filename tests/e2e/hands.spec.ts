import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from 'playwright/test';
import { type GameServer, startServer } from '../../src/server/app.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { TAKE } from '../../src/shared/sim/chaos/reach.ts';
import { AURUM, weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { KEYMAP } from '../../src/client/keymap.ts';
import type { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { aloft, BUTTON } from '../../src/shared/sim/movement.ts';
import { createRoom, houseRule, joinByLink, pickMap, player, watchForErrors } from './helpers.ts';

/**
 * Two people on two computers reach for the same Sunlance. Real keys and a real mouse in two separate browsers, the real server
 * in between, and the built client on both ends. The one thing that is arranged is where everybody stands: this file runs the
 * server itself, so that it can put them there and then look at what the server thinks they are holding. (The flat view: no
 * graphics card here.)
 */
test.skip(({ isMobile }) => isMobile, 'mouse and keyboard');
watchForErrors();
test.setTimeout(240_000);

const PORT = 4174;
const [PX, PY] = MAPS.deadletter.pads[0]!;
let server: GameServer;
test.beforeAll(async () => {
  server = await startServer({ port: PORT, clientDir: path.resolve('dist/client'), config: { countdownMs: 1500, maxConnsPerIp: 100, createBurst: 100, lookupBurst: 100 } });
});
test.afterAll(() => server.close());

const match = () => ([...server.lobby.rooms.values()][0] as unknown as { round: FreeForAll }).round;
const owl = (slot: number): Fighter => match().world.fighters.get(slot)!;
function put(slot: number, x: number, y: number): Fighter {
  const f = owl(slot);
  const z = match().world.floorAt(x, y, 1.9);
  Object.assign(f.body, { x, y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
  f.peak = f.stood = z;
  f.safe = 0;
  return f;
}
const lying = () => [...match().world.things.values()].filter((t) => t.spec.weapon && t.pad < 0);
/** What this screen says its owl is holding. */
const shown = async (page: Page) => [await page.locator('.arms-name strong').textContent(), await page.locator('.disc-hand em').textContent()];
const agrees = (page: Page, slot: number) =>
  expect.poll(async () => JSON.stringify(await shown(page)), { message: 'the screen and the server agree about what is in their wings' }).toBe(JSON.stringify([weapon(owl(slot).hand!.id).name, owl(slot).hand!.id === 'aurum' ? String(owl(slot).hand!.charges) : '∞']));

// Identify the embedded bytes before decode detaches the buffer. Count actual
// starts on each client, including whether the hall was started as a loop.
const cues = ['bed-deadletter', 'map-well', 'feel-setdown', 'feel-airdash', 'feel-release', 'feel-ready',
  'bed-lantern', 'bed-geode', 'map-bellcap'] as const;
type Cue = typeof cues[number];
async function listen(pages: Page[]) {
  const clips = cues.map(name => ({
    name, data: readFileSync(path.resolve('src/client/foley', name + (name.startsWith('bed-') ? '.mp3' : '.wav')), 'base64'),
  }));
  for (const page of pages) await page.addInitScript(files => {
    const samples = files.map(({ name, data }) => ({ name, bytes: atob(data) }));
    const names = new WeakMap<AudioBuffer, string>();
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (data, success, failure) {
      const sample = samples.find(({ bytes }) => bytes.length === data.byteLength && new Uint8Array(data).every((b, i) => b === bytes.charCodeAt(i)));
      const result = decode.call(this, data, success, failure);
      if (sample) void result.then(buffer => names.set(buffer, sample.name), () => {});
      return result;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      const name = this.buffer && names.get(this.buffer);
      if (!name) return;
      const key = 'data-starts-' + name + (this.loop ? '-loop' : '');
      const root = document.documentElement;
      root.setAttribute(key, String(Number(root.getAttribute(key)) + 1));
    };
  }, clips);
}
const plays = (page: Page, cue: Cue, count = 1) =>
  expect.poll(async () => Number(await page.locator('html').getAttribute('data-starts-' + cue + (cue.startsWith('bed-') ? '-loop' : ''))), { message: cue }).toBe(count);

test('two browsers contest a pickup, swap a used weapon, fire at once, watch what is left expire, and play again', async ({ browser }) => {
  const at = { baseURL: `http://localhost:${PORT}`, viewport: { width: 1366, height: 768 } };
  // One of them has been in Settings, and takes things with F and dashes with C.
  const pages = [await player(browser, at), await player(browser, { ...at, settings: { keymap: KEYMAP, keys: { interact: ['KeyF'], dash: ['KeyC'] } } })];
  await listen(pages);
  const [take, dash] = [['KeyE', 'KeyF'], ['ShiftLeft', 'KeyC']];
  const code = await createRoom(pages[0]!, 'Priya');
  await joinByLink(pages[1]!, code, 'Dizzy');
  await pages[0]!.getByRole('button', { name: /^House rules/ }).click();
  await pages[0]!.getByRole('radio', { name: 'Free-for-all', exact: true }).click();
  await pages[0]!.getByRole('button', { name: 'Set up the Dead Letter playtest' }).click();
  await pages[0]!.keyboard.press('Escape');
  await pages[1]!.getByRole('button', { name: "I'm ready" }).click();
  await pages[0]!.getByRole('button', { name: /Start round/ }).click();
  for (const p of pages) await expect(p.locator('.kit')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => match().tickCount).toBeGreaterThan(10);

  /* Both of them within reach of the gold platform, from opposite sides, with something part used. */
  const { world } = match();
  world.supply.idle = true;
  for (const t of [...world.things.values()]) if (t.spec.weapon) world.remove(t);
  put(0, PX + 1.05, PY).hand = { id: 'bat', charges: 5, mut: 'none' };
  put(1, PX - 1.05, PY).hand = { id: 'pan', charges: 3, mut: 'none' };
  const lance = world.supply.fill(world.supply.pads[0]!, 0, 'lance')!;
  const full = lance.charges;
  for (const [i, p] of pages.entries()) {
    const words = p.getByTestId('reach');
    await expect(words).toContainText('Sunlance');
    await expect(words).toContainText('Unlimited uses');
    await expect(words).toContainText(i ? 'swap Frying Pan for' : 'swap Baseball Bat for');
    await expect(words.locator('kbd')).toHaveText(i ? 'F' : 'E');
    // Looking away from each other, so that nobody is in anybody's way.
    await p.mouse.move(i ? 200 : 1160, 120);
    await agrees(p, i);
    await plays(p, 'bed-deadletter');
    await plays(p, 'map-well');
  }

  const swings = [owl(0).stats.swings, owl(1).stats.swings];
  /* E on both at once, and the trigger straight after it, held down. */
  await Promise.all(pages.map(async (p, i) => {
    await p.keyboard.press(take[i]!);
    await p.mouse.down();
  }));
  await expect.poll(() => [0, 1].filter((s) => owl(s).hand?.id === 'lance').length, { message: 'one of them has it' }).toBe(1);
  const won = owl(0).hand?.id === 'lance' ? 0 : 1;
  const lost = 1 - won;
  const left: WeaponId = won ? 'pan' : 'bat';
  expect(owl(lost).hand!.id, 'and the other one still has theirs').toBe(won ? 'bat' : 'pan');
  expect([owl(0).carry, owl(1).carry], 'nobody is carrying anything about').toEqual([-1, -1]);
  await expect.poll(() => owl(won).stats.swings, { message: 'the press that came straight after E is a beam', timeout: 8000 }).toBe(swings[won]! + 1);
  await pages[won]!.waitForTimeout(1500);
  expect(owl(won).stats.swings, 'one hold, one beam').toBe(swings[won]! + 1);
  expect(owl(won).hand!.charges).toBe(full);
  for (const p of pages) await p.mouse.up();
  await agrees(pages[won]!, won);
  await agrees(pages[lost]!, lost);
  await plays(pages[won]!, 'feel-setdown');
  await plays(pages[lost]!, 'feel-setdown', 0);

  /* Again, and the other one takes what was put down, with what was in it. */
  for (const t of lying()) world.remove(t);
  put(won, PX + 2.6, PY).hand = { id: left, charges: 2, mut: 'none' };
  const again = world.spawn('magnum', PX + 3.4, PY, owl(won).body.z, -1)!;
  await expect(pages[won]!.getByTestId('reach')).toContainText('Magnum');
  put(lost, PX + 2.6, PY + 1.1);
  const had = { ...owl(lost).hand! };
  await pages[won]!.keyboard.press(take[won]!);
  await expect.poll(() => owl(won).hand?.id).toBe('magnum');
  expect(world.things.has(again.id)).toBe(false);
  expect(lying().map((t) => [t.spec.weapon, t.charges])).toEqual([[left, 2]]);
  const words = pages[lost]!.getByTestId('reach');
  await expect(words).toHaveAttribute('data-weapon', left);
  await expect(words).toHaveAttribute('data-uses', 'unlimited');
  await pages[lost]!.keyboard.press(take[lost]!);
  await expect.poll(() => [owl(lost).hand?.id, owl(lost).hand?.charges], { message: 'the enemy has it now' }).toEqual([left, 2]);
  await agrees(pages[lost]!, lost);
  await agrees(pages[won]!, won);

  /* And nobody wants what they put down for it. */
  const [old] = lying();
  expect([old!.spec.weapon, old!.charges]).toEqual([had.id, had.charges]);
  const since = old!.until - TAKE.lasts * 30;
  await expect(words, 'somebody standing over it can see that it is there').toHaveAttribute('data-weapon', had.id);
  await expect.poll(() => world.things.has(old!.id), { timeout: 8000, intervals: [20] }).toBe(false);
  expect(world.tick - since, 'four seconds, with somebody standing over it').toBeLessThan(TAKE.lasts * 30 + 12);
  await expect(words, 'and the screen has noticed').toHaveCount(0);

  /* Up, and sideways. */
  put(won, 12, 26);
  put(lost, 4, 27.5);
  const p = pages[won]!;
  await p.keyboard.down('KeyD');
  await p.keyboard.press('Space', { delay: 60 });
  await expect.poll(() => aloft(owl(won).body)).toBe(true);
  await p.keyboard.press(dash[won]!);
  await expect.poll(() => owl(won).body.dashed, { intervals: [10], message: 'a dash, in the air' }).toBe(true);
  await p.keyboard.up('KeyD');
  expect(owl(won).flop, 'and not a dive').toBe(-1);
  await plays(p, 'feel-airdash');
  await plays(pages[lost]!, 'feel-airdash', 0);

  /* To the end of it, and round again. */
  world.hurt(owl(lost), { amount: 999, kind: 'slap', cause: world.note('swing', 'bat', won, -1), dx: 1, dy: 0, knock: 1, lift: 1, stun: 0.1, key: 'end' });
  (match() as unknown as { totalTicks: number }).totalTicks = match().tickCount + 20;
  for (const q of pages) await expect(q.locator('.results')).toBeVisible({ timeout: 30_000 });
  const was = match();
  await pages[0]!.getByRole('button', { name: /^Play again/ }).click();
  await expect.poll(() => match() !== was && match().tickCount > 10 && 'limit' in match(), { timeout: 30_000 }).toBe(true);
  for (const [i, q] of pages.entries()) {
    await expect(q.locator('.kit')).toBeVisible({ timeout: 20_000 });
    await expect(q.locator('.arms-name strong')).toHaveText('Bare wing');
    expect(owl(i).hand).toBeNull();
  }
  expect(lying().filter((t) => t.until >= 0), 'nothing is left over').toEqual([]);
  // The same button, the same rule, in the second match.
  match().world.supply.idle = true;
  const f = put(0, 8, 26);
  f.hand = { id: 'bat', charges: 4, mut: 'none' };
  match().world.spawn('sniper', 9.05, 26, f.body.z, -1);
  await expect(pages[0]!.getByTestId('reach')).toContainText('swap Baseball Bat for');
  await pages[0]!.keyboard.press('KeyE');
  await expect.poll(() => owl(0).hand?.id).toBe('sniper');
  await agrees(pages[0]!, 0);

  // Start with two rounds so the test crosses both reload paths in a few seconds.
  const host = pages[0]!;
  for (const t of lying()) match().world.remove(t);
  match().world.spawn('aurum', 9.05, 26, f.body.z, -1)!.charges = 2;
  await expect(host.getByTestId('reach')).toContainText('2/32');
  await expect.poll(() => match().world.tick - f.took).toBeGreaterThan(12);
  await host.keyboard.press('KeyE');
  await expect.poll(() => f.hand?.id).toBe('aurum');
  await agrees(host, 0);
  const fired = f.stats.swings;
  await host.mouse.down();
  await expect(host.locator('.arms-name')).toContainText('Reloading');
  await expect(host.locator('.disc-hand em')).toHaveText('0');
  // Two rounds were left. The third shot proves held fire resumed after the automatic reload.
  await expect.poll(() => f.stats.swings, { intervals: [50] }).toBeGreaterThan(fired + 2);
  await host.mouse.up();
  // The server can still be finishing a shot after mouse.up(). Compare the HUD to the settled magazine.
  await expect.poll(() => !(f.buttons & BUTTON.attack) && !f.swing && f.cool <= 0).toBe(true);
  expect(f.hand!.charges).toBeGreaterThan(0);
  expect(f.hand!.charges).toBeLessThan(AURUM.magazine);
  await agrees(host, 0);
  await plays(host, 'feel-release');
  await plays(host, 'feel-ready');
  await host.keyboard.press('KeyR');
  await expect(host.locator('.arms-name')).toContainText('Reloading');
  await expect(host.locator('.disc-hand em')).toHaveText(String(AURUM.magazine));
  await expect(host.locator('.arms-name')).not.toContainText('Reloading');
  await agrees(host, 0);
  await plays(host, 'feel-release', 2);
  await plays(host, 'feel-ready', 2);
  await plays(pages[1]!, 'feel-release', 0);
  await plays(pages[1]!, 'feel-ready', 0);
});

test('two players enter Lantern Bend and hear one shared launch from a real jump', async ({ browser }) => {
  const at = { baseURL: `http://localhost:${PORT}`, viewport: { width: 1366, height: 768 } };
  const host = await player(browser, at), guest = await player(browser, at);
  await listen([host, guest]);
  const code = await createRoom(host, 'Priya');
  await houseRule(host, 'Free-for-all');
  await pickMap(host, 'Lantern Bend');
  await host.getByRole('button', { name: /^House rules/ }).click();
  await host.getByRole('button', { name: 'Set up the Lantern Bend playtest' }).click();
  await host.keyboard.press('Escape');
  await joinByLink(guest, code, 'Dizzy');
  await expect(guest.locator('.bill-where strong')).toHaveText('Lantern Bend');
  await guest.getByRole('button', { name: "I'm ready" }).click();
  await host.getByRole('button', { name: /Start round/ }).click();
  for (const page of [host, guest]) {
    await expect(page.locator('.kit')).toBeVisible({ timeout: 20_000 });
    await plays(page, 'bed-lantern');
    await plays(page, 'bed-geode');
    await plays(page, 'bed-deadletter', 0);
    await plays(page, 'map-bellcap', 0);
  }
  const { world } = (server.lobby.rooms.get(code) as unknown as { round: FreeForAll }).round;
  expect(world.map.id).toBe('lantern');
  const cap = world.map.layout.find(p => p.spring && !p.z)!;
  const z = cap.size!.h;
  const f = world.fighters.get(0)!;
  Object.assign(f.body, { x: cap.x, y: cap.y, z, floor: z, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
  f.peak = f.stood = z;
  await host.keyboard.down('Space');
  try {
    await expect.poll(() => f.body.z, { intervals: [50] }).toBeGreaterThan(3.6);
  } finally {
    await host.keyboard.up('Space');
  }
  await plays(host, 'map-bellcap');
  await plays(guest, 'map-bellcap');
});
