import { expect, test, type Page } from 'playwright/test';
import { SimClient } from '../helpers/client.ts';
import { createRoom, houseRule, pickMap, player, PORT, slotOf, watchForErrors, witness } from './helpers.ts';

/** Free-for-all from the front door to the results, on the map made for it. */
test.skip(({ isMobile }) => isMobile, 'mouse and keyboard');
watchForErrors();

async function start(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Start round|Practice solo/ }).click();
  await expect(page.locator('.countdown')).toBeVisible();
  await expect(page.locator('.countdown')).toBeHidden({ timeout: 8000 });
}

test.setTimeout(150_000);
test('a match of free-for-all on Dead Letter, from the lobby to the results', async ({ browser }) => {
  const page = await player(browser);
  const code = await createRoom(page, 'Priya');
  await houseRule(page, 'Free-for-all', '10');
  await pickMap(page, 'Dead Letter');
  await expect(page.getByRole('button', { name: /^House rules/ })).toContainText('Free-for-all, first to 10');
  const others: SimClient[] = [];
  for (const name of ['Dizzy', 'Mabel', 'Turbo']) {
    const c = await SimClient.open(PORT, name);
    await c.join(code);
    c.ready();
    others.push(c);
  }
  const w = await witness(code);
  await start(page);
  const stops = others.map((c) => c.autopilot());

  // What there is to look at: you, the clock, whoever is in front, and nothing about money.
  await expect(page.locator('.match-mid')).toContainText('First to 10');
  await expect(page.getByRole('timer')).toHaveText(/^\d:\d\d$/);
  await expect(page.locator('.match-you')).toBeVisible();
  await expect(page.locator('.purse-n')).toHaveCount(0);
  await expect(page.locator('.minimap')).toHaveCount(0);
  const slot = slotOf(w, 'Priya');
  await w.until(() => w.snaps.some((s) => s.m?.[0] === 10), 'the limit, from the server');
  await w.until(() => (w.snaps.at(-1)!.q?.find((r) => r[0] === slot)?.[3] ?? 0) > 0, 'some health');
  expect(w.snaps.every((s) => !s.l?.length && !s.w), 'no coins and no ring').toBe(true);

  await page.keyboard.down('Tab');
  const board = page.getByRole('region', { name: 'Scoreboard' });
  await expect(board).toContainText('By the building');
  for (const name of ['Priya', 'Dizzy', 'Mabel', 'Turbo']) await expect(board).toContainText(name);
  await page.keyboard.up('Tab');
  await expect(board).toBeHidden();

  // The test server cuts every round short. Tied leaders may need the extra minute.
  await expect(page.locator('.results')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.results')).not.toContainText('Hoot Loot');
  stops.forEach((s) => s());
  others.forEach((c) => c.close());
  w.close();
});
