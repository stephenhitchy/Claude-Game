/**
 * Films the real game, frame by frame, with its own sound. Needs ffmpeg.
 *   npm run film -- flowchart             a chain reaction from the tests
 *   npm run film -- round --seed=7        bots, from any seed
 *   npm run film -- walk                  idle, walk, attack:pan, damage, deaths:a,b,c
 * Options:
 *   --map=corner|strip      which street
 *   --van=0                 send the cash van at this second
 *   --music=0.6             how loud the band is; 0 for none
 *   --duck=2                drop the duck off the casino at this second (The Strip)
 *   --renderer=3d|2d|both   both puts the old view beside the new one
 *   --you=0                 one player's own camera; left out, the TV view
 *   --zoom=9.4              tiles from the top of the screen to the bottom
 *   --at=x,y,height,tall    hold the 3D camera there
 *   --look=x,y,zoom         hold the 2D camera there
 *   --still=0.5,2           write pictures at these seconds instead of a film
 *   --room=title|lobby|results --win=1  --size=1280x720 --seconds= --from= --speed= --fps= --chaos= --bare --out=
 * There is no graphics card here, so 3D films take about a second a frame.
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
const at = opt.at?.split(',').map(Number);
const [width = 1280, height = 720] = opt.size?.split('x').map(Number) ?? [];
const stills = opt.still?.split(',').map(Number);
const shot: Shot = {
  scene, params: chains[scene], seed: Number(opt.seed ?? 1), chaos: opt.chaos as Shot['chaos'], from: Number(opt.from ?? 0),
  seconds: stills ? Math.max(...stills) : Number(opt.seconds ?? 6), speed: Number(opt.speed ?? 1), fps: Number(opt.fps ?? 30), width, height,
  renderer: (opt.renderer ?? '3d') as Shot['renderer'], zoom: Number(opt.zoom ?? 9.4), bare: 'bare' in opt, room: opt.room as Shot['room'],
  ...(opt.you ? { you: Number(opt.you) } : {}),
  ...(opt.map ? { map: opt.map as Shot['map'] } : {}),
  ...(opt.music ? { music: Number(opt.music) } : {}),
  ...(opt.duck ? { duck: Number(opt.duck) } : {}),
  ...(opt.van ? { van: Number(opt.van) } : {}),
  ...(opt.win ? { win: Number(opt.win) } : {}),
  ...(look ? { look: { x: look[0]!, y: look[1]!, zoom: look[2]! } } : {}),
  ...(at ? { at: { x: at[0]!, y: at[1]!, z: at[2]!, tall: at[3]! } } : {}),
};
const out = opt.out ?? `${scene.replaceAll(/\W+/g, '-')}.${stills ? 'jpg' : 'mp4'}`;

const bundle = await build({ entryPoints: [new URL('./film/page.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife', define: { 'process.env.MODELS': '"/models"' } });
const css = `@font-face{font-family:Anton;src:url(/fonts/anton.woff)}`;
const server = createServer((req, res) => {
  if (req.url === '/page.js') return res.end(bundle.outputFiles[0]!.text);
  if (/^\/(models|fonts)\/[\w.-]+$/.test(req.url ?? '')) return res.end(readFileSync(new URL(`../public${req.url}`, import.meta.url)));
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html><style>${css}</style><script src="/page.js"></script>`);
}).listen(0);
await once(server, 'listening');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
page.on('pageerror', (e) => console.error(e.message));
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 800)));
await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
type Film = { film: { open(s: Shot): Promise<void>; frame(): string; audio(): Promise<string> } };
await page.evaluate((s) => (window as unknown as Film).film.open(s), shot);
const frame = () => page.evaluate(() => (window as unknown as Film).film.frame());
const jpeg = (f: string) => Buffer.from(f.split(',')[1]!, 'base64');
const frames = Math.max(1, Math.round((shot.seconds / shot.speed) * shot.fps));

if (stills) {
  const wanted = new Map(stills.map((s, i) => [Math.max(1, Math.round((s / shot.speed) * shot.fps)), i]));
  for (let i = 1; i <= frames; i++) {
    const f = await frame();
    const n = wanted.get(i);
    if (n !== undefined) writeFileSync(stills.length > 1 ? out.replace(/(\.\w+)$/, `-${n}$1`) : out, jpeg(f));
  }
  console.log(`${out}: ${stills.length} pictures`);
} else {
  const silent = join(tmpdir(), `film-${process.pid}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(shot.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < frames; i++) if (!ff.stdin.write(jpeg(await frame()))) await once(ff.stdin, 'drain');
  ff.stdin.end();
  await once(ff, 'close');
  const pcm = join(tmpdir(), `film-${process.pid}.pcm`);
  writeFileSync(pcm, Buffer.from(await page.evaluate(() => (window as unknown as Film).film.audio()), 'base64'));
  await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }), 'close');
  rmSync(silent);
  rmSync(pcm);
  console.log(`${out}: ${(frames / shot.fps).toFixed(1)} seconds`);
}
await browser.close();
server.close();
