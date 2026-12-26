/**
 * Plays part of a round on each map in a real browser, in the flat view: the
 * whole client and server, without Three.js or the internet. It finds pages
 * that break. It says nothing about the 3D view: check.mjs does that, on GitHub.
 *   npm run flat                              every map
 *   npm run flat -- "All In,The Canal"        only those
 * CHROME=/usr/bin/google-chrome uses a browser that is already installed.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '../..');
mkdirSync(path.join(root, 'films'), { recursive: true });
const file = path.join(root, 'films/after-hours-flat.html');
execFileSync('node', ['scripts/portable.mjs', '--flat', `--out=${file}`], { cwd: root, stdio: 'inherit' });

const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
const wrong = [];
page.on('pageerror', (e) => wrong.push(e.stack.slice(0, 600)));
const open = async () => {
  await page.goto(pathToFileURL(file).href);
  await page.locator('canvas.city[data-renderer]').waitFor({ timeout: 30_000 });
  await page.getByPlaceholder('Your name').fill('Tester');
  await page.getByRole('button', { name: 'Start a room' }).click();
  await page.getByRole('button', { name: 'House rules' }).click();
};
let maps = process.argv[2]?.split(',');
if (!maps) {
  await open();
  const street = page.getByRole('radiogroup', { name: 'Street' });
  maps = (await street.getByRole('radio').allInnerTexts()).map((s) => s.trim()).filter((s) => s !== 'Auto');
}
for (const map of maps) {
  const before = wrong.length;
  await open();
  await page.getByRole('radio', { name: map, exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.locator('.kit').waitFor({ timeout: 20_000 });
  const keys = ['w', 'a', 's', 'd', 'j', ' '];
  for (let i = 0; i < 40; i++) await page.keyboard.press(keys[(i * 5 + (i >> 2)) % keys.length], { delay: 350 });
  await page.screenshot({ path: path.join(root, `films/flat-${map.replaceAll(/\W/g, '')}.jpg`), type: 'jpeg', quality: 80 });
  console.log(`${map}: ${wrong.length === before ? 'nothing went wrong' : wrong.slice(before).join('\n')}`);
}
await browser.close();
process.exitCode = wrong.length ? 1 : 0;
