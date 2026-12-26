/**
 * Opens a single-file build the way a person would and looks for signs of
 * life. The game: does it start, does a round run to its receipt, does being
 * knocked out look like it. The yard: does every scene play. And for both,
 * does anything complain.
 *   node scripts/portable/check.mjs after-hours.html [folder for pictures] ["The Penthouse,The Canal"]
 * The two maps are the one a desktop plays and the one a phone does.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const [file, pictures, maps = 'The Roost District,The Corner', quiet] = process.argv.slice(2);
const [big, small] = maps.split(',');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const problems = [];

/** Start a room, start a round, get hit until it is over. */
async function play(page, name, keep) {
  const said = [];
  let most = 0;
  let heavy = 0;
  await page.locator('canvas.city[data-renderer]').waitFor({ timeout: 180_000 });
  if ((await page.locator('canvas.city[data-renderer]').getAttribute('data-renderer')) !== '3d') problems.push(`${name}: it fell back to the flat view`);
  await keep('title');
  await page.getByPlaceholder('Your name').fill('Stephen');
  await page.getByRole('button', { name: 'Start a room' }).click();
  await page.getByRole('button', { name: 'House rules' }).click();
  await page.getByRole('radio', { name: name === 'desktop' ? big : small, exact: true }).click();
  if (quiet) {
    // The same round without the big events, to see what they cost.
    await page.getByRole('button', { name: 'Fine-tune the chaos' }).click();
    await page.getByLabel('Big events a round').fill('0');
    await page.keyboard.press('Escape');
  }
  await page.keyboard.press('Escape');
  await keep('lobby');
  await page.getByRole('button', { name: 'Start round' }).click();
  await page.locator('.kit').waitFor({ timeout: 90_000 });
  const got = {};
  const began = Date.now();
  // How it is going, half a minute at a time: where a slow run is slow is worth more than how slow it was.
  await page.evaluate(() => {
    window.drawn = 0;
    const count = () => (window.drawn++, requestAnimationFrame(count));
    count();
  });
  const pace = [];
  let mark = began;
  // Two hundred things and three quarters of a million triangles, drawn by a processor, take their time.
  const until = began + 900_000;
  // Nobody waits for the slowest screen for ever: after ninety seconds of results the room goes back to the lobby, film or no film.
  let home = false;
  while (Date.now() < until && !(await page.locator('.receipt').count())) {
    home = !!got.award && (await page.getByRole('button', { name: 'Start round' }).count()) > 0;
    if (home) break;
    // Whatever turns up, once each.
    for (const [what, css] of [['round', '.kit'], ['pickup', '.got'], ['down', '.out-is-down'], ['film', '.out-is-film'], ['back', '.out-is-back'], ['award', '.reel-bonus']]) {
      if (got[what] || !(await page.locator(css).count())) continue;
      got[what] = Math.round((Date.now() - began) / 1000);
      await keep(what);
    }
    const { calls = 0, triangles = 0 } = await page.evaluate(() => ({ ...window.afterHours.stage.stats }));
    heavy = Math.max(heavy, triangles);
    if (calls < 20) problems.push(`${name}: only ${calls} draw calls`);
    most = Math.max(most, calls);
    if (Date.now() - mark > 30_000) {
      const { n, where } = await page.evaluate(() => {
        const n = window.drawn;
        window.drawn = 0;
        return { n, where: ['reel-card', 'out-is-film', 'out-is-down', 'kit'].find((c) => document.querySelector(`.${c}`)) ?? 'nothing' };
      });
      pace.push(`${where} ${(((Date.now() - mark) / n) | 0)} ms ${calls}/${Math.round(triangles / 1000)}k`);
      mark = Date.now();
    }
    // Somebody has to go and look for trouble.
    if (name === 'desktop') await page.keyboard.press(['w', 'a', 's', 'd', 'j'][Math.floor(Math.random() * 5)], { delay: 350 });
    else await page.waitForTimeout(350);
  }
  said.push(...Object.entries(got).map(([k, s]) => `${k} at ${s} s`), `at most ${most} draw calls and ${Math.round(heavy / 1000)} thousand triangles`);
  if (home) said.push('back to the lobby before this machine had finished drawing the highlights');
  else if (!(await page.locator('.receipt').count())) problems.push(`${name}: the round never got to its receipt`);
  else await keep('receipt');
  console.log(`${name}, milliseconds a frame: ${pace.join(', ')}`);
  console.log(`${name}: played a round and saw ${said.join(', ')}. Problems so far: ${[...new Set(problems)].join('; ') || 'none'}`);
}

for (const [name, options] of [['desktop', { viewport: { width: 960, height: 600 } }], ['phone', { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }]]) {
  if (name === 'phone' && small === 'none') continue;
  const context = await browser.newContext(options);
  // The plainest picture, or a round is over before it has been drawn twice.
  if (!path.basename(file).includes('yard')) await context.addInitScript(() => localStorage.setItem('ah:settings', JSON.stringify({ quality: 'low', shadows: 'off', bloom: false })));
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`));
  await page.goto(pathToFileURL(path.resolve(file)).href);
  // A picture can take a minute where there is no graphics card. Not getting one is worth saying and not worth stopping for.
  const keep = (what) => pictures && page.screenshot({ path: `${pictures}/${name}-${what}.jpg`, type: 'jpeg', quality: 80, timeout: 90_000 }).catch(() => console.log(`${name}: no picture of ${what}`));
  if (!path.basename(file).includes('yard')) {
    await play(page, name, keep).catch((e) => problems.push(`${name}: ${String(e.message).split('\n')[0]}`));
    // Two rounds being drawn at once by one processor is a test of the processor.
    await context.close();
    continue;
  }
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
    if (name === 'desktop' || scene === 'play') await keep(scene);
  }
  // A round worked out in one go, and then its three awards. The first is watched to the points, the rest are skipped.
  await page.evaluate(() => window.yard.best());
  await page.locator('.reel-card h2').waitFor({ timeout: 240_000 });
  await page.locator('.reel-bonus').waitFor({ timeout: 240_000 });
  await keep('highlights');
  const calls = (await page.evaluate(() => window.yard.at())).calls;
  if (calls < 20) problems.push(`${name}, highlights: only ${calls} draw calls`);
  await page.getByRole('button', { name: 'Skip all' }).click();
  await page.waitForFunction(() => !window.yard.at().reel, null, { timeout: 60_000 });
  console.log(`${name}: ${scenes.length} scenes and a round, problems so far: ${problems.length}`);
}
await browser.close();
console.log(problems.length ? [...new Set(problems)].join('\n') : 'Nothing went wrong.');
process.exitCode = problems.length ? 1 : 0;
