import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from 'playwright/test';
import { PROTOCOL_VERSION } from '../../src/shared/constants.ts';
import { SimClient } from '../helpers/client.ts';

export const PORT = 4173;

/** Uncaught errors and console errors from every page in the current test. */
const problems: string[] = [];
export const contexts: BrowserContext[] = [];
/**
 * Playwright screenshots a page as it closes by injecting a <style> tag. Our
 * security policy blocks that, and Safari's engine logs it as an error, so
 * stop listening just before closing. Everything earlier still counts.
 */
export async function finish(ctx: BrowserContext): Promise<void> {
  for (const p of ctx.pages()) {
    p.removeAllListeners('console');
    p.removeAllListeners('pageerror');
  }
  await ctx.close();
}
/** Call once per spec file: closes every page and fails on any error it logged. */
export function watchForErrors(): void {
  test.afterEach(async () => {
    const seen = problems.splice(0);
    await Promise.all(contexts.splice(0).map(finish));
    expect(seen, 'errors logged by the page').toEqual([]);
  });
}
/**
 * Pages use the flat view unless a test asks for `deep`. These machines have
 * no graphics card, so 3D runs at a few frames a second here and would make
 * every test about rules and menus a test of patience. `deep.spec.ts` covers
 * the 3D view itself.
 */
export async function player(browser: Browser, opts: BrowserContextOptions & { deep?: 'low' | 'high'; settings?: object } = {}): Promise<Page> {
  const { deep, settings: more, ...rest } = opts;
  const ctx = await browser.newContext(rest);
  // The highlights have a test of their own. Every other test is waiting for what comes after them.
  // The camera behind you has a test of its own too, and these know where the mouse points from overhead.
  const settings = { highlights: false, camera: 'above', ...(!deep ? { renderer: '2d' } : deep === 'low' ? { quality: 'low', shadows: 'off', bloom: false } : {}), ...more };
  await ctx.addInitScript((mine) => {
    const s = JSON.parse(localStorage.getItem('ah:settings') ?? '{}') as object;
    localStorage.setItem('ah:settings', JSON.stringify({ ...mine, ...s }));
  }, settings);
  contexts.push(ctx);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`uncaught: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  return page;
}
export async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto('/');
  await page.getByPlaceholder('Your name').fill(name);
  await page.getByRole('button', { name: 'Start a room' }).click();
  const code = await page.locator('.stub-code strong').textContent();
  expect(code).toMatch(/^[2-9A-Z]{6}$/);
  await expect(page).toHaveURL(new RegExp(`/${code}$`));
  return code!;
}
export async function joinByLink(page: Page, code: string, name: string): Promise<void> {
  await page.goto(`/${code.toLowerCase()}`);
  await page.getByPlaceholder('Your name').fill(name);
  await page.getByRole('button', { name: 'Join room' }).click();
  await expect(page.locator('.stub-code strong')).toHaveText(code);
}
/** The host changes something on one page of the setup screen, and shuts it again. */
export async function houseRule(page: Page, ...names: string[]): Promise<void> {
  await page.getByRole('button', { name: /^House rules/ }).click();
  for (const name of names) await page.getByRole('radio', { name, exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
/** The host picks a map from its picture. */
export async function pickMap(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: /^Change map/ }).click();
  await page.getByRole('radio', { name, exact: true }).click();
  await expect(page.locator('.map-big h3')).toHaveText(name);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.bill-where strong')).toHaveText(name);
}
/** Watches the room over the network, to check what the server really saw. */
export async function witness(code: string): Promise<SimClient> {
  const w = await SimClient.open(PORT, 'witness');
  w.send({ t: 'watch', v: PROTOCOL_VERSION, code });
  await w.until(() => w.room, 'watching');
  return w;
}
export const slotOf = (w: SimClient, name: string) => w.room!.players.find((p) => p.name === name)!.slot;
export const at = (w: SimClient, slot: number) => w.row(slot)!.slice(1, 3) as [number, number];
