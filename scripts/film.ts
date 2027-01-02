/**
 * Films the real game, frame by frame, with its own sound. Needs ffmpeg.
 *   npm run film -- flowchart             a chain reaction from the tests
 *   npm run film -- round --seed=7        bots, from any seed
 *   npm run film -- staged:eyes           one weapon or one corner of the street, with the real rules (staged.ts, yard.ts)
 *   npm run film -- walk                  idle, walk, attack:pan, damage, deaths:a,b,c
 * Options:
 *   --map=casino            which map, by its id (MAPS.md)
 *   --trial=well            for `ffa`: the owner's fourteen items, with a trial on (none, heavy, well: COMBAT_C1.md)
 *   --van=0                 send the cash van at this second
 *   --music=0.6             how loud the band is; 0 for none
 *   --duck=2                drop the duck off the casino at this second (The Strip)
 *   --players=8             how many bots
 *   --measure=1             no film: every so many seconds, how well you can see yourself
 *   --time                  no film: how long a frame takes, to compare two builds
 *   --renderer=3d|2d|both   both puts the old view beside the new one
 *   --you=0                 one player's own camera; left out, the TV view
 *   --star=vex              who the first player is
 *   --camera=behind         from behind them (with --you), and --yaw= --pitch= in degrees to hold it there
 *   --zoom=7.8              tiles from the top of the screen to the bottom
 *   --show=clear            fewest, clear or full: how much smoke
 *   --at=x,y,height,tall    hold the 3D camera there
 *   --eye=x,y,height,yaw,pitch,fov  stand there with a horizon, in degrees (npm run previews)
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
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { ZOOMS } from '../src/client/render3d/view.ts';
import type { Shot } from './film/page.ts';
import { itemAudio } from './foley.mjs';

const [scene = 'flowchart', ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('='))) as Record<string, string | undefined>;
const chains = JSON.parse(readFileSync(new URL('../tests/fixtures/chains.json', import.meta.url), 'utf8')) as Record<string, Shot['params']>;
const look = opt.look?.split(',').map(Number);
const at = opt.at?.split(',').map(Number);
const eye = opt.eye?.split(',').map(Number);
const [width = 1280, height = 720] = opt.size?.split('x').map(Number) ?? [];
const stills = opt.still?.split(',').map(Number);
const shot: Shot = {
  scene, params: chains[scene], seed: Number(opt.seed ?? 1), chaos: opt.chaos as Shot['chaos'], from: Number(opt.from ?? 0),
  seconds: stills ? Math.max(...stills) : Number(opt.seconds ?? 6), speed: Number(opt.speed ?? 1), fps: Number(opt.fps ?? 30), width, height,
  renderer: (opt.renderer ?? '3d') as Shot['renderer'], zoom: Number(opt.zoom ?? ZOOMS.medium), ...(opt.show ? { show: opt.show as Shot['show'] } : {}), bare: 'bare' in opt, room: opt.room as Shot['room'],
  ...(opt.you ? { you: Number(opt.you) } : {}),
  ...(opt.star ? { star: opt.star } : {}),
  ...(eye ? { eye: { x: eye[0]!, y: eye[1]!, z: eye[2]!, yaw: eye[3]!, pitch: eye[4]!, fov: eye[5] ?? 58 } } : {}),
  ...(opt.camera ? { camera: opt.camera as Shot['camera'] } : {}),
  ...(opt.yaw ? { yaw: Number(opt.yaw) } : {}),
  ...(opt.pitch ? { pitch: Number(opt.pitch) } : {}),
  ...(opt.players ? { players: Number(opt.players) } : {}),
  ...(opt.map ? { map: opt.map as Shot['map'] } : {}),
  ...(opt.trial ? { trial: opt.trial as Shot['trial'] } : {}),
  ...(opt.music ? { music: Number(opt.music) } : {}),
  ...(opt.duck ? { duck: Number(opt.duck) } : {}),
  ...(opt.van ? { van: Number(opt.van) } : {}),
  ...(opt.win ? { win: Number(opt.win) } : {}),
  ...(look ? { look: { x: look[0]!, y: look[1]!, zoom: look[2]! } } : {}),
  ...(at ? { at: { x: at[0]!, y: at[1]!, z: at[2]!, tall: at[3]! } } : {}),
};
const out = opt.out ?? `${scene.replaceAll(/\W+/g, '-')}.${stills ? 'jpg' : 'mp4'}`;

const bundle = await build({ entryPoints: [fileURLToPath(new URL('./film/page.ts', import.meta.url))], bundle: true, write: false, format: 'iife', define: { __ITEM_AUDIO__: itemAudio, 'process.env.MODELS': '"/models"' } });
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
type Look = Record<'you' | 'size' | 'effects' | 'words' | 'wordsOnYou' | 'calls' | 'triangles', number> & { others: number | null };
type Film = { film: { open(s: Shot): Promise<void>; frame(): string; look(): Look | null; audio(): Promise<string> } };
await page.evaluate((s) => (window as unknown as Film).film.open(s), shot);
const frame = () => page.evaluate(() => (window as unknown as Film).film.frame());
const jpeg = (f: string) => Buffer.from(f.split(',')[1]!, 'base64');
const frames = Math.max(1, Math.round((shot.seconds / shot.speed) * shot.fps));

if ('time' in opt) {
  // How long a frame takes to draw here, in software. Only good for comparing two builds on one machine.
  const took: number[] = [];
  for (let i = 0; i < frames; i++) {
    const t = performance.now();
    await frame();
    took.push(performance.now() - t);
  }
  took.sort((a, b) => a - b);
  const at = (q: number) => Math.round(took[Math.floor(took.length * q)]!);
  console.log(`${out}: a frame takes ${at(0.5)} ms, one in twenty ${at(0.95)} ms`);
} else if (opt.measure) {
  const every = Math.max(1, Math.round(Number(opt.measure) * shot.fps));
  const seen: Array<Look & { t: number }> = [];
  for (let i = 1; i <= frames; i++) {
    await frame();
    const l = i % every === 0 ? await page.evaluate(() => (window as unknown as Film).film.look()) : null;
    if (l) seen.push({ t: Number(opt.from ?? 0) + i / shot.fps, ...l });
  }
  const of = (k: keyof Look) => seen.flatMap((s) => s[k] ?? []).toSorted((a, b) => a - b);
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
  const at = (v: number[], q: number) => v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? 0;
  const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
  const you = of('you');
  const sum = {
    samples: seen.length, youClear: pct(mean(you)), worstTenth: pct(at(you, 0.1)), halfHidden: pct(you.filter((v) => v < 0.5).length / Math.max(1, you.length)), yourHeight: pct(at(of('size'), 0.5)), othersClear: pct(mean(of('others'))),
    effects: pct(mean(of('effects'))), effectsWorst: pct(at(of('effects'), 0.95)), words: pct(mean(of('words'))), wordsWorst: pct(at(of('words'), 0.95)), wordsOnYou: pct(mean(of('wordsOnYou'))),
    calls: Math.round(mean(of('calls'))), triangles: `${(mean(of('triangles')) / 1e6).toFixed(2)}M`,
  };
  console.log(JSON.stringify(sum));
  if (opt.out) writeFileSync(out, JSON.stringify({ ...sum, seen }, null, 1));
} else if (stills) {
  const wanted = new Map(stills.map((s, i) => [Math.max(1, Math.round((s / shot.speed) * shot.fps)), i]));
  for (let i = 1; i <= frames; i++) {
    const f = await frame();
    const n = wanted.get(i);
    if (n !== undefined) writeFileSync(stills.length > 1 ? out.replace(/(\.\w+)$/, `-${n}$1`) : out, jpeg(f));
  }
  console.log(`${out}: ${stills.length} pictures`);
} else {
  const silent = join(tmpdir(), `film-${process.pid}.mp4`);
  const ffmpeg = process.env.FFMPEG || 'ffmpeg';
  const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(shot.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < frames; i++) if (!ff.stdin.write(jpeg(await frame()))) await once(ff.stdin, 'drain');
  ff.stdin.end();
  await once(ff, 'close');
  const pcm = join(tmpdir(), `film-${process.pid}.pcm`);
  writeFileSync(pcm, Buffer.from(await page.evaluate(() => (window as unknown as Film).film.audio()), 'base64'));
  await once(spawn(ffmpeg, ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }), 'close');
  rmSync(silent);
  rmSync(pcm);
  console.log(`${out}: ${(frames / shot.fps).toFixed(1)} seconds`);
}
await browser.close();
server.close();
