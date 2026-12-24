/**
 * Films the real game, frame by frame, with its own sound. Needs ffmpeg.
 *   npm run film -- flowchart             a chain reaction from the tests
 *   npm run film -- round --seed=7        bots, from any seed
 * Options: --seconds= --from= --speed= --chaos= --look=x,y,zoom --out=
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import type { Shot } from './film/page.ts';

const [scene = 'flowchart', ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('='))) as Record<string, string | undefined>;
const chains = JSON.parse(readFileSync(new URL('../tests/fixtures/chains.json', import.meta.url), 'utf8')) as Record<string, Shot['params']>;
const look = opt.look?.split(',').map(Number);
const shot: Shot = {
  scene, params: chains[scene], seed: Number(opt.seed ?? 1), chaos: opt.chaos as Shot['chaos'], from: Number(opt.from ?? 0),
  seconds: Number(opt.seconds ?? 6), speed: Number(opt.speed ?? 1), fps: 30, width: 1280, height: 720,
  ...(look ? { look: { x: look[0]!, y: look[1]!, zoom: look[2]! } } : {}),
};
const out = opt.out ?? `${scene}.mp4`;

const bundle = await build({ entryPoints: [new URL('./film/page.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife' });
const css = `@font-face{font-family:Anton;src:url(/anton.woff)}`;
const server = createServer((req, res) => {
  if (req.url === '/page.js') return res.end(bundle.outputFiles[0]!.text);
  if (req.url === '/anton.woff') return res.end(readFileSync(new URL('../public/fonts/anton.woff', import.meta.url)));
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html><style>${css}</style><script src="/page.js"></script>`);
}).listen(0);
await once(server, 'listening');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
type Film = { film: { open(s: Shot): Promise<void>; frame(): string; audio(): Promise<string> } };
await page.evaluate((s) => (window as unknown as Film).film.open(s), shot);

const silent = join(tmpdir(), `film-${process.pid}.mp4`);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(shot.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.round((shot.seconds / shot.speed) * shot.fps);
for (let i = 0; i < frames; i += 10) {
  const batch = await page.evaluate((n) => Array.from({ length: n }, () => (window as unknown as Film).film.frame()), Math.min(10, frames - i));
  for (const f of batch) if (!ff.stdin.write(Buffer.from(f.split(',')[1]!, 'base64'))) await once(ff.stdin, 'drain');
}
ff.stdin.end();
await once(ff, 'close');
const pcm = join(tmpdir(), `film-${process.pid}.pcm`);
writeFileSync(pcm, Buffer.from(await page.evaluate(() => (window as unknown as Film).film.audio()), 'base64'));
await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }), 'close');
rmSync(silent);
rmSync(pcm);
await browser.close();
server.close();
console.log(`${out}: ${(frames / shot.fps).toFixed(1)} seconds`);
