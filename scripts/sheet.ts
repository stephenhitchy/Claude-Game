/**
 * Character sheets for judging a design: who they are together, from every
 * side, as cut-out shapes, and what their faces can do.
 *   npm run sheet                 all four, into ./sheets
 *   npm run sheet -- silhouettes --out=/tmp
 * The three black shapes must be recognisable with no labels. That is the test
 * a new bird has to pass before anybody paints it.
 */
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import type { Sheet } from './sheet/page.ts';

const SIZES: Record<Sheet, [number, number]> = { cast: [1600, 900], turns: [1500, 1200], silhouettes: [1500, 1200], faces: [1600, 940] };
const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'sheets';
const wanted = (Object.keys(SIZES) as Sheet[]).filter((k) => args.includes(k) || !args.some((a) => a in SIZES));
mkdirSync(out, { recursive: true });
const bundle = await build({ entryPoints: [new URL('./sheet/page.ts', import.meta.url).pathname], bundle: true, write: false, format: 'iife', define: { 'process.env.MODELS': '"/models"' } });
const css = ['anton', 'fira-700'].map((f) => `@font-face{font-family:${f === 'anton' ? 'Anton' : "'Fira Sans';font-weight:700"};src:url(/fonts/${f}.woff)}`).join('');
const server = createServer((req, res) => {
  if (req.url === '/page.js') return res.end(bundle.outputFiles[0]!.text);
  if (/^\/(models|fonts)\/[\w.-]+$/.test(req.url ?? '')) return res.end(readFileSync(new URL(`../public${req.url}`, import.meta.url)));
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html><style>${css}</style><script src="/page.js"></script>`);
}).listen(0);
await once(server, 'listening');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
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
