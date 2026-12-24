import { expect, test, type Page } from 'playwright/test';
import { SimClient } from '../helpers/client.ts';
import { createRoom, joinByLink, player, PORT, slotOf, watchForErrors, witness } from './helpers.ts';

/** A PC with a mouse and keyboard is the machine this game is made for. */
test.skip(({ isMobile }) => isMobile, 'mouse and keyboard');
watchForErrors();

/** Network players who fight like they mean it. */
async function rivals(code: string, n: number): Promise<{ all: SimClient[]; go(): void; close(): void }> {
  const all: SimClient[] = [];
  for (let i = 0; i < n; i++) {
    const c = await SimClient.open(PORT, ['Dizzy', 'Mabel', 'Turbo', 'Pickles', 'Gus', 'Waffles', 'Biscuit'][i]);
    await c.join(code);
    c.ready();
    all.push(c);
  }
  const stops: Array<() => void> = [];
  return { all, go: () => void stops.push(...all.map((c) => c.autopilot())), close: () => (stops.forEach((s) => s()), all.forEach((c) => c.close())) };
}
async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Start round|Practice solo/ }).click();
  // Seen first, or "hidden" would also be true before it appears.
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(page.locator('.countdown')).toBeHidden({ timeout: 8000 });
}

test('mouse aims and attacks; the keyboard dashes, taunts and shows scores', async ({ browser }) => {
  const page = await player(browser);
  const code = await createRoom(page, 'Priya');
  await page.getByRole('radio', { name: 'Competitive' }).click();
  const w = await witness(code);
  await start(page);
  const slot = slotOf(w, 'Priya');
  const mine = () => w.snaps.at(-1)!.q!.find((r) => r[0] === slot)!;
  const heard = (k: string) => w.snaps.some((s) => s.e?.some((e) => e.k === k && 'p' in e && e.p === slot));

  // Pointing left and right of the owl aims in different directions on the server.
  const size = page.viewportSize()!;
  await page.mouse.move(4, size.height / 2);
  await w.until(() => Math.cos(mine()[7] / 100 + Math.PI / 4) < -0.2, 'aiming left');
  await page.mouse.move(size.width - 4, size.height / 2);
  await w.until(() => Math.cos(mine()[7] / 100 + Math.PI / 4) > 0.2, 'aiming right');

  await page.mouse.click(size.width / 2, size.height / 2);
  await w.until(() => heard('swing'), 'a swing');
  await page.keyboard.press('Space');
  await w.until(() => w.snaps.some((s) => s.p.find((r) => r[0] === slot)![7] > 0), 'a dash');
  await page.keyboard.press('KeyT');
  await w.until(() => heard('taunt'), 'a taunt');

  await page.keyboard.down('Tab');
  await expect(page.locator('.board')).toContainText('Priya');
  await page.keyboard.up('Tab');
  await expect(page.locator('.board')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
  w.close();
});

test('keys can be changed, and stay changed', async ({ browser }) => {
  const page = await player(browser);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Controls' }).click();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.keyboard.press('KeyF');
  await expect(page.getByRole('button', { name: 'Dash: F' })).toBeVisible();
  // Taking a key from another action leaves that one unset instead of doubled up.
  await page.getByRole('button', { name: /^Taunt/ }).click();
  await page.keyboard.press('KeyF');
  await expect(page.getByRole('button', { name: 'Dash: Not set' })).toBeVisible();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.mouse.click(300, 300, { button: 'middle' });
  await expect(page.getByRole('button', { name: 'Dash: Middle click' })).toBeVisible();
  await page.getByRole('button', { name: /^Dash/ }).click();
  await page.keyboard.press('KeyG');
  await page.reload();
  const code = await createRoom(page, 'Priya');
  const w = await witness(code);
  await start(page);
  await page.keyboard.press('KeyG');
  await w.until(() => w.snaps.some((s) => s.p[0]![7] > 0), 'a dash on G');
  w.close();
});

test('the host picks the chaos and guests see it', async ({ browser }) => {
  const [host, guest] = [await player(browser), await player(browser)];
  const code = await createRoom(host, 'Priya');
  await joinByLink(guest, code, 'Sam');
  await host.getByRole('radio', { name: 'What The Hell' }).click();
  await host.getByRole('radio', { name: 'Clean' }).click();
  await expect(guest.getByRole('radio', { name: 'What The Hell' })).toHaveAttribute('aria-checked', 'true');
  await expect(guest.getByRole('radio', { name: 'Clean' })).toHaveAttribute('aria-checked', 'true');
  await expect(guest.getByRole('radio', { name: 'Party' })).toBeDisabled();
  await host.getByRole('button', { name: /fine-tune/i }).click();
  await host.getByLabel(/^Gravity/).fill('0.5');
  await expect(guest.getByRole('button', { name: /1 changed/ })).toBeVisible();
  await host.keyboard.press('Escape');
  await host.getByRole('radio', { name: 'Classic' }).click();
  await expect(guest.getByRole('radio', { name: 'What The Hell' })).toHaveCount(0);
});

for (const [width, height] of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440]] as const) {
  test(`eight players fit on a ${width}x${height} screen, from lobby to death certificate`, async ({ browser }) => {
    test.setTimeout(90_000);
    const page = await player(browser, { viewport: { width, height } });
    const inside = (sel: string, timeout = 4000) =>
      expect(async () => {
        const b = (await page.locator(sel).first().boundingBox({ timeout: 1000 }))!;
        expect(b, 'on the page').not.toBeNull();
        expect(Math.min(b.x, b.y), 'top left').toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.width, 'right').toBeLessThanOrEqual(width + 0.5);
        expect(b.y + b.height, 'bottom').toBeLessThanOrEqual(height + 0.5);
      }, sel).toPass({ timeout });
    const code = await createRoom(page, 'Priya');
    const others = await rivals(code, 7);
    await expect(page.locator('.guest')).toHaveCount(8);
    await page.getByRole('radio', { name: 'What The Hell' }).click();
    for (const s of ['.stub .btn', '.lobby-panel', '.go p']) await inside(s);
    if (height >= 768) {
      const spare = await page.locator('.list').evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(spare, 'the lobby needs no scrolling').toBeLessThanOrEqual(1);
    }
    await start(page);
    others.go();
    for (const s of ['.clock', '.scores', '.kit', '.hp']) await inside(s);
    // Looked for and measured in one go: the round may end right after a death.
    await inside('.feed li', 14_000);
    await expect(page.locator('.receipt')).toBeVisible({ timeout: 25_000 });
    for (const s of ['.receipt', '.again .btn-main']) await inside(s);
    await expect(page.locator('.receipt ol li')).toHaveCount(8);
    await page.getByRole('button', { name: /death certificate/ }).click();
    await expect(page.locator('.cert dl')).toContainText('Dignity left');
    await inside('.dialog');
    others.close();
  });
}
