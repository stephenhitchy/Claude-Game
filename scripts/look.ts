/**
 * One picture of any models from the props file, from any side. For looking at something while it is being made.
 *   npm run look -- umbrella_open:0:0.4 trolley:-0.8:0.3 --out=/tmp/look.jpg      name, turn and tilt in radians
 */
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url).pathname;
const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'look.jpg';
const shots = args.filter((a) => !a.startsWith('--')).map((a) => a.split(':')).map(([name = '', turn = '0.5', tilt = '0.35']) => [name, Number(turn), Number(tilt)] as const);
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
const all = await page.evaluate((s) => (window as unknown as { look(n: number, s: unknown): Promise<string[]> }).look(480, s), shots);
await browser.close();
server.close();
const dir = mkdtempSync(join(tmpdir(), 'look-'));
all.forEach((url, i) => writeFileSync(join(dir, `${String(i).padStart(2, '0')}.jpg`), Buffer.from(url.split(',')[1]!, 'base64')));
const wide = Math.min(4, shots.length);
spawnSync('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', join(dir, '%02d.jpg'), '-vf', `tile=${wide}x${Math.ceil(shots.length / wide)}`, '-frames:v', '1', '-q:v', '3', out], { stdio: 'inherit' });
rmSync(dir, { recursive: true });
console.log(out);
