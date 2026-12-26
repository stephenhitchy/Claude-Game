import { expect, test } from 'playwright/test';
import { weaponCode } from '../../src/shared/sim/chaos/weapons.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import { at, contexts, createRoom, finish, houseRule, joinByLink, player, slotOf, watchForErrors, witness } from './helpers.ts';

watchForErrors();

test('two friends play a whole round and go back to the lobby', async ({ browser, isMobile }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await houseRule(host, 'Classic');
  await joinByLink(guest, code, 'Sam');
  await expect(host.locator('.guest')).toHaveCount(2);

  // The host cannot start until Sam is ready, and is told who is holding things up.
  await expect(host.getByRole('button', { name: 'Start round' })).toBeDisabled();
  await expect(host.getByText('Waiting for Sam')).toBeVisible();
  await guest.getByRole('button', { name: "I'm ready" }).click();
  const w = await witness(code);
  await host.getByRole('button', { name: 'Start round' }).click();
  for (const p of [host, guest]) await expect(p.locator('.countdown strong')).toBeVisible();
  await w.phase('playing');

  // Real controls move the right owl on the server.
  const slot = slotOf(w, 'Priya');
  const from = at(w, slot);
  if (isMobile) {
    const zone = host.getByTestId('touch');
    const ev = (type: string, x: number, y: number) =>
      zone.dispatchEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true });
    await ev('pointerdown', 90, 600);
    await ev('pointermove', 90, 660);
    await host.waitForTimeout(700);
    await ev('pointerup', 90, 660);
  } else {
    await host.keyboard.down('KeyS');
    await host.waitForTimeout(700);
    await host.keyboard.up('KeyS');
  }
  const to = at(w, slot);
  // Down on the screen is +x and +y together in the world.
  expect(to[0] - from[0]).toBeGreaterThan(80);
  expect(to[1] - from[1]).toBeGreaterThan(40);

  for (const p of [host, guest]) await expect(p.locator('.receipt h2')).toBeVisible({ timeout: 20_000 });
  expect(await host.locator('.receipt h2').textContent()).toBe(await guest.locator('.receipt h2').textContent());
  await expect(guest.getByText('Priya picks what happens next.')).toBeVisible();
  await host.getByRole('button', { name: 'Back to lobby' }).click();
  await expect(guest.getByRole('button', { name: "I'm ready" })).toBeVisible();
  w.close();
});

test('dash works from the thumb button and the shift key', async ({ browser, isMobile }) => {
  const page = await player(browser);
  const code = await createRoom(page, 'Solo');
  const w = await witness(code);
  await page.getByRole('button', { name: 'Practice solo' }).click();
  await w.phase('playing');
  if (isMobile) {
    const box = (await page.getByTestId('dash').boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } else await page.keyboard.press('ShiftLeft');
  await w.until(() => w.snaps.some((s) => s.p[0]![7] > 0), 'a dash cooldown on the server');
  w.close();
});

test('thumbs can pick things up, throw what they are holding, and use what is in the pocket', async ({ browser, isMobile }) => {
  test.skip(!isMobile, 'a keyboard has keys for these');
  const page = await player(browser);
  let seen = 0;
  // Told that she has a bat and an energy drink. What the server hears back is what matters here.
  let gear = false;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const server = ws.connectToServer();
    ws.onMessage((text) => {
      const m = JSON.parse(String(text)) as { t: string; b?: number };
      if (m.t === 'input') seen |= m.b ?? 0;
      server.send(text);
    });
    server.onMessage((text) => {
      const m = JSON.parse(String(text)) as { t: string; q?: number[][] };
      if (gear && m.t === 'snap') for (const row of m.q ?? []) [row[4], row[6]] = [weaponCode('bat'), weaponCode('drink') * 10 + 1];
      ws.send(JSON.stringify(m));
    });
  });
  await createRoom(page, 'Priya');
  await page.getByRole('button', { name: 'Practice solo' }).click();
  await expect(page.locator('.kit')).toBeVisible({ timeout: 20_000 });
  const spare = page.locator('.spare');
  await expect(spare).toHaveText('Grab');
  await spare.tap({ force: true });
  await expect.poll(() => seen & BUTTON.interact).toBeTruthy();
  gear = true;
  await expect(spare).toHaveText('Throw');
  await spare.tap({ force: true });
  await expect.poll(() => seen & BUTTON.alt).toBeTruthy();
  await page.locator('.pocket').tap({ force: true });
  await expect.poll(() => seen & BUTTON.item).toBeTruthy();
});

test('reloading mid-round puts you back in your own seat', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  await guest.getByRole('button', { name: "I'm ready" }).click();
  await host.getByRole('button', { name: 'Start round' }).click();
  await expect(guest.locator('.countdown')).toBeVisible();
  await expect(guest.locator('.countdown')).toBeHidden({ timeout: 8000 });
  await guest.reload();
  await expect(guest.locator('.clock')).toBeVisible();
  await expect(guest.locator('.scores li.mine')).toContainText('Sam');
  await expect(guest.locator('.scores li')).toHaveCount(2);
});

test('a dropped connection heals by itself', async ({ browser }) => {
  const page = await player(browser);
  const cut: Array<() => void> = [];
  await page.routeWebSocket('**/ws', (ws) => {
    const server = ws.connectToServer();
    cut.push(() => {
      // The page's end first: it is still sending, and the stand-in socket complains if its other half goes early.
      void ws.close().then(() => server.close());
    });
  });
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  cut.at(-1)!();
  await w.until(() => w.room!.players[0]!.online === false, 'offline');
  await w.until(() => w.room!.players[0]!.online === true, 'back online', 8000);
  await expect(page.getByText('Connection lost')).toBeHidden();
  expect(w.room!.players).toHaveLength(1);
  expect(cut.length).toBeGreaterThan(1);
  w.close();
});

test('opening the room in a second tab moves you there', async ({ browser }) => {
  const one = await player(browser);
  const ctx = one.context();
  const code = await createRoom(one, 'Priya');
  const two = await ctx.newPage();
  await two.goto(`/${code}`);
  await expect(two.locator('.guest')).toHaveCount(1);
  await expect(one.getByText('Playing in another tab')).toBeVisible();
  await one.getByRole('button', { name: 'Play here instead' }).click();
  await expect(two.getByText('Playing in another tab')).toBeVisible();
  await expect(one.locator('.guest')).toHaveCount(1);
});

test('dead links and wrong codes explain themselves', async ({ browser }) => {
  const page = await player(browser);
  await page.goto('/ZZZZZZ');
  await expect(page.getByRole('alert')).toContainText('There is no room ZZZZZZ');
  await page.getByPlaceholder('Room code').fill('yyy yyy');
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('There is no room YYYYYY');
  await expect(page.getByRole('button', { name: 'Start a room' })).toBeEnabled();
});

test('the TV page shows the code, then the round', async ({ browser }) => {
  const host = await player(browser);
  const code = await createRoom(host, 'Priya');
  const tv = await player(browser, { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  await tv.goto(`/tv/${code}`);
  await expect(tv.locator('.tv-code')).toHaveText(code);
  await expect(tv.locator('.qr')).toBeVisible();
  await host.getByRole('button', { name: 'Practice solo' }).click();
  await expect(tv.locator('.hud-tv .clock')).toBeVisible();
  await expect(tv.getByTestId('dash')).toHaveCount(0);
});

test('host tools: change an owl, hand over, and remove', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  await guest.locator('.guest.mine').click();
  await guest.getByRole('dialog').getByPlaceholder('Your name').fill('Sammy');
  await guest.getByRole('button', { name: 'Done' }).click();
  await host.getByRole('button', { name: /^Sammy/ }).click();
  await host.getByRole('button', { name: 'Remove from room' }).click();
  await expect(guest.getByRole('alert')).toContainText('The host removed you');
  await expect(host.locator('.guest')).toHaveCount(1);
});

const SIZES = [
  ['iPhone SE', 320, 568],
  ['iPhone 8', 375, 667],
  ['iPhone 14', 390, 664],
  ['iPhone 14 sideways', 844, 340],
  ['iPhone SE sideways', 667, 331],
  ['iPad', 768, 1024],
  ['iPad sideways', 1024, 768],
  ['laptop', 1366, 768],
] as const;

test('nothing important is cut off at any common size', async ({ browser, isMobile }) => {
  test.skip(!isMobile, 'sizes are covered once');
  test.setTimeout(400_000);
  for (const [label, width, height] of SIZES) {
    const page = await player(browser, { viewport: { width, height } });
    // Retried, because panels and the countdown animate into place.
    const inside = (sel: string) =>
      expect(async () => {
        const b = (await page.locator(sel).first().boundingBox())!;
        expect(b, 'on the page').not.toBeNull();
        expect(b.x, 'left').toBeGreaterThanOrEqual(-0.5);
        expect(b.y, 'top').toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.width, 'right').toBeLessThanOrEqual(width + 0.5);
        expect(b.y + b.height, 'bottom').toBeLessThanOrEqual(height + 0.5);
      }, `${label}: ${sel}`).toPass({ timeout: 3000 });
    await page.goto('/');
    for (const s of ['.picker input', '.btn-main', '.code-input', '.join .btn', '.corner button:visible']) await inside(s);
    // Thumb-sized targets.
    for (const b of await page.locator('button:visible').all()) {
      const box = (await b.boundingBox())!;
      expect(Math.min(box.width, box.height), `${label}: ${await b.getAttribute('aria-label')}`).toBeGreaterThanOrEqual(28);
    }
    await createRoom(page, 'A name with W');
    for (const s of ['.stub-code strong', '.stub .btn', '.guest', '.flyer .btn', '.btn-main', '.go p']) await inside(s);
    await page.getByRole('button', { name: 'Practice solo' }).click();
    for (const s of ['.clock', '.scores', '.countdown strong']) await inside(s);
    await expect(page.locator('.countdown')).toBeHidden({ timeout: 8000 });
    for (const s of ['.clock', '[data-testid=dash]']) await inside(s);
    await expect(page.locator('.receipt')).toBeVisible({ timeout: 20_000 });
    for (const s of ['.receipt h2', '.again .btn-main']) await inside(s);
    contexts.splice(contexts.indexOf(page.context()), 1);
    await finish(page.context());
  }
});
