import { expect, test, type Page } from 'playwright/test';
import type { Stage3 } from '../../src/client/render3d/stage3.ts';
import { ZOOMS } from '../../src/client/render3d/view.ts';
import { SimClient } from '../helpers/client.ts';
import { createRoom, pickMap, player, PORT, slotOf, watchForErrors, witness } from './helpers.ts';

/** The 3D view, in the real app, against the real server. */
watchForErrors();
type Hooked = Window & { afterHours: { stage: Stage3; gaze: { on: boolean; yaw: number; pitch: number } } };

const ready = (page: Page, kind = '3d') => expect(page.locator('canvas.city[data-renderer]')).toHaveAttribute('data-renderer', kind, { timeout: 60_000 });
/** How many clearly different colours are on the WebGL canvas. A blank one has very few. */
const colours = (page: Page) =>
  page.evaluate(() => new Promise<number>((done) => requestAnimationFrame(() => {
    const src = document.querySelector<HTMLCanvasElement>('canvas.city')!;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 90;
    const g = c.getContext('2d')!;
    // Read it in the same frame it was drawn: ours runs first.
    g.drawImage(src, 0, 0, 160, 90);
    const seen = new Set<number>();
    const d = g.getImageData(0, 0, 160, 90).data;
    for (let i = 0; i < d.length; i += 4) seen.add(((d[i]! >> 4) << 8) | ((d[i + 1]! >> 4) << 4) | (d[i + 2]! >> 4));
    done(seen.size);
  })));
const stats = (page: Page) => page.evaluate(() => ({ ...(window as unknown as Hooked).afterHours.stage.stats }));
/**
 * These two play a round, and a machine with no graphics card manages about
 * one frame a second at full size. A smaller window and patient waits keep
 * them about whether things work. They say nothing about speed.
 */
const SMALL = { deep: 'low', viewport: { width: 960, height: 600 } } as const;
async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Start round|Practice solo/ }).click();
  // At a few frames a second the countdown can come and go between two looks.
  await expect(page.locator('.kit')).toBeVisible({ timeout: 30_000 });
}

test('a match with other people plays in 3D, from the title to the results', async ({ browser }) => {
  test.slow();
  const page = await player(browser, SMALL);
  await page.goto('/');
  await ready(page);
  expect(await colours(page), 'the title street is drawn').toBeGreaterThan(60);
  await page.getByRole('radio', { name: 'Two Guys' }).click();
  await expect(page.locator('.bird-bio')).toContainText('Please stop asking');
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  const pals: SimClient[] = [];
  for (const n of ['Dizzy', 'Mabel', 'Turbo']) {
    const c = await SimClient.open(PORT, n);
    await c.join(code);
    c.ready();
    pals.push(c);
  }
  await expect(page.locator('.guest')).toHaveCount(4);
  expect(w.room!.players.find((p) => p.name === 'Priya')!.look.bird).toBe('twoguys');
  // Walking and swinging are checked in the lobby, which has no clock. A round here lasts 13 seconds, and
  // a machine drawing a frame every two can miss all of it.
  const slot = slotOf(w, 'Priya');
  await w.until(() => w.idling.length > 0, 'the street outside');
  const mine = () => w.idling.at(-1)!.p.find((r) => r[0] === slot)!;
  const from = mine();
  await page.keyboard.down('KeyS');
  await w.until(() => Math.hypot(mine()[1] - from[1], mine()[2] - from[2]) > 60, 'a walk', 30_000);
  await page.keyboard.up('KeyS');
  // The bouncer may have thrown her across the street, and nobody swings in mid-air. Ask again.
  const swung = () => w.idling.some((s) => s.e?.some((e) => e.k === 'swing' && e.p === slot));
  await expect(async () => {
    await page.mouse.click(500, 250);
    await expect.poll(swung, { timeout: 4000 }).toBe(true);
  }).toPass({ timeout: 40_000 });
  await start(page);
  const stops = pals.map((c) => c.autopilot());
  expect(await colours(page), 'the round is drawn').toBeGreaterThan(60);
  const s = await stats(page);
  expect(s.calls, 'draw calls').toBeLessThan(400);
  expect(s.triangles, 'triangles').toBeLessThan(3_500_000);
  await expect(page.locator('.receipt')).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('.receipt ol li')).toHaveCount(4);
  stops.forEach((f) => f());
  pals.forEach((c) => c.close());
  w.close();
});

test('the yard plays in 3D: floors, ramps, a lift, people on all of them, and the best of it afterwards', async ({ browser }) => {
  test.slow();
  const page = await player(browser, { ...SMALL, settings: { highlights: true } });
  await page.goto('/');
  await ready(page);
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  // The game's own regulars, because they think on the server's clock. Pretend players in this process barely move while a
  // machine without a graphics card is busy drawing, and then there is nothing to replay.
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'One more regular' }).click();
  await expect(page.locator('.guest')).toHaveCount(4);
  await pickMap(page, 'The Scrapyard');
  await expect.poll(() => w.room!.settings.map).toBe('yard');
  await start(page);
  expect(await colours(page), 'the yard is drawn').toBeGreaterThan(60);
  const s = await stats(page);
  expect(s.calls, 'draw calls').toBeLessThan(400);
  expect(s.triangles, 'triangles').toBeLessThan(3_500_000);
  // One award in full would take minutes at a frame a second. That it starts, and draws, and lets go, is the point.
  // Thirteen quiet seconds in a big yard go straight to the receipt, and rightly. Then play another.
  const card = page.locator('.reel-card');
  const quiet = page.getByRole('button', { name: 'Play again' });
  for (let i = 0; i < 3; i++) {
    await expect(card.or(quiet).first()).toBeVisible({ timeout: 90_000 });
    if (await card.isVisible()) break;
    await quiet.click();
  }
  await expect(card).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.reel.rolling')).toBeVisible({ timeout: 60_000 });
  expect(await colours(page), 'the replay is drawn').toBeGreaterThan(60);
  await page.getByRole('button', { name: 'Skip all' }).click();
  await expect(page.locator('.receipt')).toBeVisible({ timeout: 45_000 });
  w.close();
});

test('the mouse points where it looks like it points, at every desktop size', async ({ browser }) => {
  const page = await player(browser, { deep: 'low' });
  await page.goto('/');
  await ready(page);
  for (const [width, height] of [[1366, 768], [1920, 1080], [2560, 1440]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => (window as unknown as Hooked).afterHours.stage.lens.w), { timeout: 30_000 }).toBe(width);
    const worst = await page.evaluate(() => {
      const { stage } = (window as unknown as Hooked).afterHours;
      const { lens } = stage;
      const me = { x: 9, y: 6 };
      let bad = 0;
      for (let a = -3; a < 3; a += 0.4) {
        // Two tiles away at chest height, as the camera draws it.
        const p = lens.project(me.x + Math.cos(a) * 2, me.y + Math.sin(a) * 2, 0.55);
        const got = stage.aimAt(p.x, p.y, me);
        bad = Math.max(bad, Math.abs(Math.atan2(Math.sin(got - a), Math.cos(got - a))));
      }
      return bad;
    });
    expect(worst, `radians out at ${width}x${height}`).toBeLessThan(0.001);
  }
});

test('the wheel zooms your own camera, and the choice is kept', async ({ browser }) => {
  const page = await player(browser, SMALL);
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url()));
  await createRoom(page, 'Priya');
  await ready(page);
  // The wheel works from the countdown on, and a slow machine can spend a whole short round getting there.
  await page.getByRole('button', { name: 'Practice solo' }).click();
  const zoom = () => page.evaluate((usual) => (JSON.parse(localStorage.getItem('ah:settings')!) as { zoom?: number }).zoom ?? usual, ZOOMS.medium as number);
  const tall = () => page.evaluate(() => (window as unknown as Hooked).afterHours.stage.lens.shot.tall);
  await page.mouse.move(500, 300);
  await expect(async () => {
    await page.mouse.wheel(0, -120);
    await expect.poll(zoom, { timeout: 1200 }).toBeLessThan(ZOOMS.close + 0.4);
  }).toPass({ timeout: 30_000, intervals: [50] });
  await expect.poll(tall, { timeout: 25_000 }).toBeLessThan(ZOOMS.medium - 0.4);
  // Somebody alone is never going to The Strip, so nobody sends it to them.
  expect(sent.some((u) => u.includes('city.glb'))).toBe(true);
  expect(sent.filter((u) => u.includes('strip.glb'))).toEqual([]);
});

test('picture settings change the picture without a restart', async ({ browser }) => {
  // Five changes of picture, on a machine that draws one a second.
  test.slow();
  const page = await player(browser, { deep: 'high' });
  await page.goto('/');
  await ready(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Picture' }).click();
  await page.getByRole('radiogroup', { name: 'Shadows' }).getByRole('radio', { name: 'Off' }).click();
  await expect.poll(async () => (await stats(page)).triangles, { timeout: 20_000 }).toBeLessThan(700_000);
  await page.getByRole('radiogroup', { name: 'Camera distance' }).getByRole('radio', { name: 'Wide' }).click();
  await page.getByRole('radiogroup', { name: 'Effects on screen' }).getByRole('radio', { name: 'Fewest' }).click();
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('ah:settings')!) as { show: string }).show)).toBe('fewest');
  await page.getByRole('radiogroup', { name: 'Detail' }).getByRole('radio', { name: 'Low' }).click();
  expect(await colours(page)).toBeGreaterThan(40);
  await page.getByRole('radio', { name: 'Classic 2D' }).click();
  await ready(page, '2d');
  await page.getByRole('radio', { name: '3D' }).click();
  await ready(page, '3d');
  expect(await colours(page)).toBeGreaterThan(40);
});

test('without WebGL 2 the flat view takes over, and says so', async ({ browser }) => {
  const page = await player(browser, { deep: 'low' });
  // Three.js reports this itself, loudly. Everything else still counts.
  page.removeAllListeners('console');
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...a: unknown[]) {
      return kind.startsWith('webgl') ? null : (real as (...q: unknown[]) => unknown).call(this, kind, ...a);
    } as typeof real;
  });
  // It says so for a few seconds only, which a slow machine can spend looking at something else.
  const said = expect(page.getByText('could not run the 3D view')).toBeVisible({ timeout: 60_000 });
  await page.goto('/');
  await Promise.all([said, ready(page, '2d')]);
  await createRoom(page, 'Priya');
  await start(page);
  await expect(page.locator('.kit')).toBeVisible();
});

test('if the graphics card gives up mid-round, the round carries on', async ({ browser }) => {
  const page = await player(browser, { deep: 'low' });
  await createRoom(page, 'Priya');
  await ready(page);
  await start(page);
  page.removeAllListeners('console');
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>('canvas.city')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await ready(page, '2d');
  // A slow machine may only get here once the test's 13-second round is over. Either way nobody was thrown out.
  await expect(page.locator('.kit, .receipt').first()).toBeVisible();
  await expect(page.locator('.receipt')).toBeVisible({ timeout: 40_000 });
});

const gaze = (page: Page) => page.evaluate(() => ({ ...(window as unknown as Hooked).afterHours.gaze }));

test('from behind you: a click takes the mouse, the mouse turns you, and forward is the way you are facing', async ({ browser }) => {
  test.slow();
  const page = await player(browser, { ...SMALL, settings: { camera: 'behind' } });
  await page.goto('/');
  await ready(page);
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await expect.poll(async () => (await gaze(page)).on, { message: 'outside it is still from above' }).toBe(false);
  await pickMap(page, 'The Corner');
  await expect.poll(() => w.room!.settings.map).toBe('corner');
  await start(page);
  // A round here is 13 seconds, and the first frames in a new place can use up most of it. By then last call has something for whoever is
  // standing still, and she goes wherever that sends her. So the first round is for loading the place, and the second one counts.
  await page.getByRole('button', { name: /^Play again/ }).click({ timeout: 60_000 });
  await w.until(() => w.room!.round > 1 && w.room!.phase === 'playing' && w.snaps.at(-1)!.k < 300, 'a second round', 30_000);
  await expect.poll(async () => (await gaze(page)).on, { timeout: 20_000, intervals: [150] }).toBe(true);
  // Legs first, because they need the round.
  const slot = slotOf(w, 'Priya');
  await w.until(() => w.row(slot), 'somewhere to start from');
  const from = [...w.row(slot)!];
  const { yaw } = await gaze(page);
  await page.keyboard.down('KeyW');
  await w.until(() => Math.hypot(w.row(slot)![1]! - from[1]!, w.row(slot)![2]! - from[2]!) > 40, 'a walk', 12_000);
  const to = [...w.row(slot)!];
  await page.keyboard.up('KeyW');
  const way = Math.atan2(to[2]! - from[2]!, to[1]! - from[1]!);
  expect(Math.abs(Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw))), `went ${way.toFixed(2)}, facing ${yaw.toFixed(2)}`).toBeLessThan(0.9);
  // And a round of its own for the mouse, or what is left of this one may be over before the click.
  await page.getByRole('button', { name: /^Play again/ }).click({ timeout: 60_000 });
  await w.until(() => w.room!.round > 2 && w.room!.phase === 'playing' && w.snaps.at(-1)!.k < 300, 'a third round', 30_000);
  await expect.poll(async () => (await gaze(page)).on, { timeout: 20_000, intervals: [150] }).toBe(true);
  // Once a mouse is held, a pretend one goes there and straight back again, so the movement is handed over by hand, and all in one go.
  await page.mouse.click(480, 300);
  const turned = await page.evaluate(async () => {
    const { gaze: g } = (window as unknown as Hooked).afterHours;
    for (let i = 0; i < 100 && !document.pointerLockElement; i++) await new Promise((r) => setTimeout(r, 20));
    const was = g.yaw;
    // What a mouse says just after it is taken is not listened to, and how long that is depends on when the page next draws.
    for (let i = 0; i < 20 && g.yaw === was; i++) {
      await new Promise((r) => setTimeout(r, 150));
      for (let n = 0; n < 4; n++) window.dispatchEvent(new MouseEvent('mousemove', { movementX: 40, movementY: 5 }));
    }
    return { held: !!document.pointerLockElement, on: g.on, by: g.yaw - was };
  });
  expect(turned.held, 'the click took the mouse').toBe(true);
  if (turned.on) expect(Math.abs(turned.by), 'and the mouse turned her head').toBeGreaterThan(0.1);
  w.close();
});

test('from behind you with thumbs: one side walks, the other turns your head, and a tap is a swing', async ({ browser }) => {
  test.slow();
  const page = await player(browser, { ...SMALL, hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 }, settings: { camera: 'behind' } });
  await page.goto('/');
  await ready(page);
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await start(page);
  // Its first frames in a new place are its slowest, and nothing turns until one is drawn.
  await expect.poll(async () => (await gaze(page)).on, { timeout: 20_000, intervals: [150] }).toBe(true);
  const before = await gaze(page);
  // A finger, by hand: Playwright only taps.
  await page.evaluate(async () => {
    const zone = document.querySelector('[data-testid=touch]')!;
    const send = (type: string, x: number, y: number) => zone.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
    send('pointerdown', 620, 120);
    for (let i = 1; i <= 8; i++) send('pointermove', 620 + i * 9, 120);
    send('pointerup', 692, 120);
  });
  expect(Math.abs((await gaze(page)).yaw - before.yaw), 'a drag turns').toBeGreaterThan(0.2);
  const slot = slotOf(w, 'Priya');
  const swings = () => w.snaps.flatMap((s) => s.e ?? []).filter((e) => e.k === 'swing' && e.p === slot).length;
  const were = swings();
  await page.evaluate(() => {
    const zone = document.querySelector('[data-testid=touch]')!;
    const send = (type: string) => zone.dispatchEvent(new PointerEvent(type, { pointerId: 8, pointerType: 'touch', clientX: 560, clientY: 120, bubbles: true, cancelable: true }));
    send('pointerdown');
    send('pointerup');
  });
  await expect.poll(swings, { timeout: 20_000 }).toBeGreaterThan(were);
  w.close();
});
