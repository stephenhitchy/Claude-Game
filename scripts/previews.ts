/**
 * A picture of every map, for the screen where one is chosen: from a round between computer players, by the game's own
 * renderer, from somewhere with a view. They are in `public/previews`, and in the repository, because drawing them
 * takes minutes without a graphics card. Take a new one when a map changes enough for the old one to be a lie.
 *   npm run previews              all of them
 *   npm run previews -- yard      one, or a few with commas between
 *   npm run previews -- items     every item, by itself
 */
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { MAP_IDS, type MapId } from '../src/shared/sim/chaos/maps.ts';

/** Where to stand, how high, which way to look and how far down, how wide, and which round and when. */
const VIEWS: Record<MapId, { eye: readonly number[]; seed?: number; from?: number }> = {
  corner: { eye: [16.2, 11.4, 3.9, -150, 11, 56], from: 2.4 },
  strip: { eye: [25, 12, 5.4, -163, 13, 58] },
  yard: { eye: [26.4, 18.4, 5.8, -139, 12, 58] },
  district: { eye: [16.5, 25, 6.2, -118, 13, 58] },
  penthouse: { eye: [23, 20, 6.4, -142, 14, 58] },
  canal: { eye: [26.5, 21.5, 6, -141, 13, 58] },
  mine: { eye: [27.5, 21, 6, -139, 12, 58] },
  forest: { eye: [30, 24, 7.6, -138, 15, 58] },
  manor: { eye: [16.5, 15.4, 3.3, -90, 7, 60], from: 5.6, seed: 7 },
  deadletter: { eye: [17, 21.5, 7, -90, 14, 58] },
  lantern: { eye: [20.5, 36, 6.2, -65, 15, 66], from: 3.2 },
  site: { eye: [25.5, 20.5, 6.2, -138, 13, 58] },
  airport: { eye: [28.5, 21.5, 6.6, -141, 14, 58] },
  desert: { eye: [21.5, 16.5, 5.4, -141, 11, 58] },
  casino: { eye: [28, 24, 6.4, -138, 14, 58] },
};
const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(join(root, 'public/previews'), { recursive: true });
const webp = (from: string, to: string, scale: string, quality: number) => {
  const pack = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', from, '-vf', `scale=${scale}:flags=lanczos`, '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', to], { stdio: 'inherit' });
  rmSync(from);
  if (pack.status) process.exit(1);
  console.log(`${to.split('/').at(-1)}: ${Math.round(statSync(to).size / 1024)} KB`);
};
async function items(): Promise<void> {
  const bundle = await build({ entryPoints: [join(root, 'scripts/sheet/items.ts')], bundle: true, write: false, format: 'iife', define: { 'process.env.MODELS': '"/models"' } });
  const server = createServer((req, res) => {
    if (req.url === '/page.js') return res.end(bundle.outputFiles[0]!.text);
    if (/^\/models\/[\w.-]+$/.test(req.url ?? '')) return res.end(readFileSync(join(root, 'public', req.url!)));
    res.setHeader('Content-Type', 'text/html');
    res.end('<!doctype html><script src="/page.js"></script>');
  }).listen(0);
  await once(server, 'listening');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
  const all = await page.evaluate(() => (window as unknown as { items(n: number): Promise<Record<string, string>> }).items(512));
  for (const [id, url] of Object.entries(all)) {
    const png = join(tmpdir(), `item-${id}.png`);
    writeFileSync(png, Buffer.from(url.split(',')[1]!, 'base64'));
    webp(png, join(root, `public/previews/item-${id}.webp`), '192:192', 84);
  }
  await browser.close();
  server.close();
}
const asked = process.argv[2]?.split(',') ?? [];
if (!asked.length || asked.includes('items')) await items();
for (const id of asked.length ? asked.filter((a): a is MapId => a in VIEWS) : MAP_IDS) {
  const { eye, seed = 4, from = 6 } = VIEWS[id];
  const jpg = join(tmpdir(), `preview-${id}.jpg`);
  // Twice the size and then halved, which is what makes edges clean.
  const film = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/film.ts', 'round', `--map=${id}`, `--eye=${eye.join()}`, `--seed=${seed}`, `--from=${from}`, '--still=0.4', '--fps=5', '--bare', '--size=1600x900', `--out=${jpg}`], { cwd: root, stdio: 'inherit' });
  if (film.status) process.exit(1);
  webp(jpg, join(root, `public/previews/${id}.webp`), '800:450', 80);
}
