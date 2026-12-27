/**
 * Character sheets for judging a design: who they are together, from every
 * side, as cut-out shapes, and what their faces can do.
 *   npm run sheet                 all four, into ./sheets
 *   npm run sheet -- silhouettes --out=/tmp
 * The black shapes must be recognisable with no labels. That is the test
 * a new bird has to pass before anybody paints it.
 */
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import type { Sheet } from './sheet/page.ts';

const SIZES: Record<Sheet, [number, number]> = { cast: [1500, 1060], turns: [1500, 2700], silhouettes: [1500, 2700], faces: [1600, 2300] };
const args = process.argv.slice(2);
const item = args.find((a) => a.startsWith('--item='))?.slice(7);
const ko = args.find((a) => a.startsWith('--ko='))?.slice(5);
const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'sheets';
const wanted = (Object.keys(SIZES) as Sheet[]).filter((k) => args.includes(k) || !args.some((a) => a in SIZES));
mkdirSync(out, { recursive: true });
const bundle = await build({ entryPoints: [new URL(ko ? './sheet/falls.ts' : item ? './sheet/poses.ts' : './sheet/page.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife', define: { 'process.env.MODELS': '"/models"' } });
const css = ['anton', 'fira-700'].map((f) => `@font-face{font-family:${f === 'anton' ? 'Anton' : "'Fira Sans';font-weight:700"};src:url(/fonts/${f}.woff)}`).join('');
const server = createServer((req, res) => {
  if (req.url === '/page.js') return res.end(bundle.outputFiles[0]!.text);
  if (/^\/(models|fonts)\/[\w.-]+$/.test(req.url ?? '')) return res.end(readFileSync(new URL(`../public${req.url}`, import.meta.url)));
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html><style>${css}</style><script src="/page.js"></script>`);
}).listen(0);
await once(server, 'listening');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
if (item) {
  // Everybody holding one thing, and using it: npm run sheet -- --item=maul [--from=degrees] [--who=vex,tony] [--at=0,0.2,0.4]
  const opt = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
  const url = await page.evaluate((o) => (window as unknown as { poses(o: object): Promise<string> }).poses(o), { item, from: Number(opt('from', '200')), who: opt('who', 'greg,vex,tony,mochi').split(','), at: opt('at', '').split(',').filter(Boolean).map(Number), cell: Number(opt('cell', '300')) });
  writeFileSync(join(out, `${item}.jpg`), Buffer.from(url.split(',')[1]!, 'base64'));
  console.log(join(out, `${item}.jpg`));
  wanted.length = 0;
}
if (ko) {
  // Knocked out by each of these, from the side: npm run sheet -- --ko=maul,comet [--who=vex] [--at=0.1,0.4] [--seed=1] [--wall=7]
  const opt = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
  const url = await page.evaluate((o) => (window as unknown as { falls(o: object): Promise<string> }).falls(o), { what: ko.split(','), who: opt('who', 'vex').split(','), at: opt('at', '0.05,0.2,0.4,0.6,0.85,1.15,1.6,2.1,2.5').split(',').map(Number), cell: Number(opt('cell', '180')), seed: Number(opt('seed', '1')), wall: Number(opt('wall', '7')) });
  writeFileSync(join(out, 'knockouts.jpg'), Buffer.from(url.split(',')[1]!, 'base64'));
  console.log(join(out, 'knockouts.jpg'));
  wanted.length = 0;
}
for (const kind of wanted) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(`http://localhost:${(server.address() as { port: number }).port}/`);
  const [w, h] = SIZES[kind];
  const url = await page.evaluate(([k, x, y]) => (window as unknown as { sheet(k: string, w: number, h: number): Promise<string> }).sheet(k as string, x as number, y as number), [kind, w, h] as const);
  writeFileSync(join(out, `${kind}.png`), Buffer.from(url.split(',')[1]!, 'base64'));
  console.log(join(out, `${kind}.png`));
  await page.close();
}
await browser.close();
server.close();
