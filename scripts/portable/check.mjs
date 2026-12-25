/**
 * Opens the single-file yard the way a person would and looks for signs of
 * life: does it start, does every scene play, does anything complain.
 *   node scripts/portable/check.mjs after-hours-yard.html [folder for pictures]
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [file, pictures] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const problems = [];
for (const [name, options] of [['desktop', { viewport: { width: 960, height: 600 } }], ['phone', { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }]]) {
  const page = await (await browser.newContext(options)).newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`));
  await page.goto(pathToFileURL(path.resolve(file)).href);
  await page.waitForFunction(() => window.yard || window.yardFailed, null, { timeout: 180_000 });
  const failed = await page.evaluate(() => window.yardFailed);
  if (failed) {
    problems.push(`${name}: ${failed}`);
    continue;
  }
  const scenes = await page.evaluate(() => window.yard.scenes);
  for (const [i, scene] of [...scenes, 'play'].entries()) {
    // The phone is the same scenes in a taller window: two of them and a round will do.
    if (name === 'phone' && i > 1 && scene !== 'play') continue;
    const before = await page.evaluate((n) => (n < 0 ? window.yard.play() : window.yard.watch(n), window.yard.at()), i < scenes.length ? i : -1);
    await page.waitForFunction((left) => window.yard.at().left < left - 0.6, before.left, { timeout: 120_000 });
    const now = await page.evaluate(() => window.yard.at());
    if (now.calls < 20) problems.push(`${name}, ${scene}: only ${now.calls} draw calls`);
    if (pictures && (name === 'desktop' || scene === 'play')) await page.screenshot({ path: `${pictures}/${name}-${scene}.jpg`, type: 'jpeg', quality: 80 });
  }
  // A round worked out in one go, and then its three awards. The first is watched to the points, the rest are skipped.
  await page.evaluate(() => window.yard.best());
  await page.locator('.reel-card h2').waitFor({ timeout: 60_000 });
  await page.locator('.reel-bonus').waitFor({ timeout: 240_000 });
  if (pictures) await page.screenshot({ path: `${pictures}/${name}-highlights.jpg`, type: 'jpeg', quality: 80 });
  const calls = (await page.evaluate(() => window.yard.at())).calls;
  if (calls < 20) problems.push(`${name}, highlights: only ${calls} draw calls`);
  await page.getByRole('button', { name: 'Skip all' }).click();
  await page.waitForFunction(() => !window.yard.at().reel, null, { timeout: 60_000 });
  console.log(`${name}: ${scenes.length} scenes and a round, problems so far: ${problems.length}`);
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'Nothing went wrong.');
process.exitCode = problems.length ? 1 : 0;
