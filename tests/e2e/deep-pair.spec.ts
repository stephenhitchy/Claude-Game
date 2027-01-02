import { expect, test, type Locator, type Page } from 'playwright/test';
import { PLAYTEST } from '../../src/shared/sim/ffa/trials.ts';
import { SimClient } from '../helpers/client.ts';
import { createRoom, joinByLink, player, PORT, watchForErrors, witness } from './helpers.ts';

/**
 * Two people on two computers, in 3D, one looking from behind and one from above: a match of free-for-all on Dead Letter,
 * the same result on both screens, then the same again with nothing forgotten. (With no graphics card this says nothing about
 * speed.) Two more join over the wire so that there is something to score.
 */
test.skip(({ isMobile }) => isMobile, 'mouse and keyboard');
watchForErrors();
test.setTimeout(420_000);

const VIEW = { deep: 'low', viewport: { width: 720, height: 450 } } as const;
/**
 * Two of these on one machine with no graphics card would each wait for the other to finish drawing, for ever. So a frame a
 * second, with a rest in between, and the buttons are pressed without waiting for anything to stop moving.
 */
const gently = (page: Page) => page.addInitScript(() => {
  window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 1000);
  window.cancelAnimationFrame = (n) => window.clearTimeout(n);
});
const push = (l: Locator) => l.evaluate((b: HTMLElement) => b.click());
const hooked = (page: Page) => page.evaluate(() => (window as unknown as { afterHours: { gaze: { on: boolean } } }).afterHours.gaze.on);
const tally = (page: Page) => page.locator('.receipt ol li').evaluateAll((all) => all.map((li) => [li.querySelector('.who')!.firstChild!.textContent, li.querySelector('strong')!.textContent, li.querySelector('small')?.textContent].join(' | ')));
/** How many platforms this screen thinks there are, and how many of them it has drawn. */
const shelves = (page: Page) => page.evaluate(() => {
  const { stage } = (window as unknown as { afterHours: { stage: { map: { pads: unknown[] }; street: { pads: { stands: { count: number } } } } } }).afterHours;
  return [stage.map.pads.length, stage.street.pads.stands.count];
});
const files = (page: Page) => page.evaluate(() => Array.from(document.scripts, (s) => s.src).filter((s) => s.includes('/assets/')).sort());

test('two people finish a match on Dead Letter, see the same result, and play again with the same rules', async ({ browser }) => {
  const one = await player(browser, { ...VIEW, settings: { camera: 'behind' } });
  const two = await player(browser, { ...VIEW, settings: { camera: 'above' } });
  for (const page of [one, two]) await gently(page);
  const code = await createRoom(one, 'Priya');
  await joinByLink(two, code, 'Dizzy');
  await push(one.getByRole('button', { name: /^House rules/ }));
  await push(one.getByRole('radio', { name: 'Free-for-all', exact: true }));
  await push(one.getByRole('button', { name: 'Set up the Dead Letter playtest' }));
  await expect(one.getByRole('radio', { name: 'Two more', exact: true }), 'the supply trial comes with it').toHaveAttribute('aria-checked', 'true');
  // And one thing on top of it, by hand, on another page.
  await push(one.getByRole('tab', { name: 'Items' }));
  await push(one.getByRole('switch', { name: 'Frying Pan', exact: true }));
  await one.keyboard.press('Escape');
  const w = await witness(code);
  await w.until(() => w.room!.settings.off.length === PLAYTEST.off.length + 1, 'fourteen on, less one');
  const rules = JSON.stringify(w.room!.settings);
  expect(w.room!.settings).toMatchObject({ mode: 'ffa', map: 'deadletter', limit: 10, match: 360, hits: 1, trial: PLAYTEST.trial, shelves: 'more' });
  await expect(two.locator('.bill, .lobby').first()).toContainText('on trial');
  expect(await files(one), 'both of them are running the same build').toEqual(await files(two));

  const pals: SimClient[] = [];
  for (const n of ['Mabel', 'Turbo']) {
    const c = await SimClient.open(PORT, n);
    await c.join(code);
    c.ready();
    pals.push(c);
  }
  await push(two.getByRole('button', { name: "I'm ready" }));
  await push(one.getByRole('button', { name: /Start round/ }));

  for (const round of [1, 2]) {
    await w.until(() => w.room!.round === round && w.room!.phase === 'playing', `round ${round}`, 40_000);
    const stops = pals.map((c) => c.autopilot());
    for (const page of [one, two]) {
      await expect(page.locator('.kit')).toBeVisible({ timeout: 60_000 });
      await page.keyboard.down('KeyW');
    }
    await expect.poll(() => hooked(one), { message: 'one of them is behind her owl', timeout: 60_000 }).toBe(true);
    expect(await hooked(two), 'and the other is above').toBe(false);
    expect(w.room!.spare, 'the two extra platforms are out').toBe(true);
    await w.until(() => w.snaps.some((s) => s.pd?.length === 8), 'and the server is minding eight of them');
    for (const page of [one, two]) await expect.poll(() => shelves(page), { message: 'both screens have the same eight', timeout: 60_000 }).toEqual([8, 8]);
    for (const page of [one, two]) await expect(page.locator('.results')).toBeVisible({ timeout: 120_000 });
    for (const page of [one, two]) await page.keyboard.up('KeyW');
    stops.forEach((s) => s());
    const [a, b] = [await tally(one), await tally(two)];
    expect(a).toHaveLength(4);
    expect(a, 'the same names, scores, deaths and assists').toEqual(b);
    expect(await one.locator('.receipt h2').textContent()).toBe(await two.locator('.receipt h2').textContent());
    const r = w.room!.results!;
    expect(a.map((s) => s.split(' | ').slice(0, 2).join(' ')), 'and the ones the server has').toEqual(r.rows.map((x) => `${x.name} ${x.score}`));
    expect(JSON.stringify(w.room!.settings), 'nothing about the rules was forgotten').toBe(rules);
    expect(w.room!.map).toBe('deadletter');
    if (round === 1) await push(one.getByRole('button', { name: /^Play again/ }));
  }
  pals.forEach((c) => c.close());
  w.close();
});
