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
export async function player(browser: Browser, opts: BrowserContextOptions = {}): Promise<Page> {
  const ctx = await browser.newContext(opts);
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
/** Watches the room over the network, to check what the server really saw. */
export async function witness(code: string): Promise<SimClient> {
  const w = await SimClient.open(PORT, 'witness');
  w.send({ t: 'watch', v: PROTOCOL_VERSION, code });
  await w.until(() => w.room, 'watching');
  return w;
}
export const slotOf = (w: SimClient, name: string) => w.room!.players.find((p) => p.name === name)!.slot;
export const at = (w: SimClient, slot: number) => w.row(slot)!.slice(1, 3) as [number, number];
