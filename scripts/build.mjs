import { itemAudio } from './foley.mjs';
// Bundles the browser client and the Node server into dist/. No config files:
// everything about the build is in this one script.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';
import * as esbuild from 'esbuild';

export const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist');
const client = path.join(out, 'client');

export const clientOptions = {
  absWorkingDir: root,
  entryPoints: { app: 'src/client/main.tsx', styles: 'src/client/styles.css' },
  bundle: true,
  format: 'esm',
  // Each renderer is its own download, fetched only when it is used.
  splitting: true,
  chunkNames: '[name]-[hash]',
  jsx: 'automatic',
  // iPhones on iOS 16.4 and later, and the matching desktop browsers.
  target: ['es2022', 'safari16.4', 'chrome111', 'firefox115'],
  external: ['/fonts/*'],
  define: { __ITEM_AUDIO__: itemAudio, 'process.env.NODE_ENV': '"production"', 'process.env.MODELS': '"/models"' },
  minify: true,
  sourcemap: true,
  outdir: path.join(client, 'assets'),
  entryNames: '[name]-[hash]',
  metafile: true,
};
export const serverOptions = {
  absWorkingDir: root,
  entryPoints: { index: 'src/server/index.ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  packages: 'external',
  sourcemap: true,
  outdir: path.join(out, 'server'),
};

/** Write index.html with the hashed file names esbuild just produced. */
export async function writeHtml(metafile) {
  const files = Object.keys(metafile.outputs).map((f) => path.basename(f));
  const pick = (re) => `/assets/${files.find((f) => re.test(f))}`;
  const html = (await readFile(path.join(root, 'index.html'), 'utf8'))
    .replace('%JS%', pick(/^app-.*\.js$/))
    .replace('%CSS%', pick(/^styles-.*\.css$/));
  await writeFile(path.join(client, 'index.html'), html);
}

/** Compress once, here, as small as it goes. The server only has to pick the right file. */
async function squeeze(dir) {
  const pack = promisify(brotliCompress);
  const files = (await readdir(dir, { recursive: true })).filter((f) => /\.(js|css|glb)$/.test(f));
  await Promise.all(files.map(async (f) => {
    const raw = await readFile(path.join(dir, f));
    const br = await pack(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
    await writeFile(path.join(dir, `${f}.br`), br);
    console.log(`${f.padEnd(34)} ${(raw.length / 1024).toFixed(0).padStart(6)} KB ${(br.length / 1024).toFixed(0).padStart(6)} KB sent`);
  }));
}

export async function build() {
  await rm(out, { recursive: true, force: true });
  await mkdir(client, { recursive: true });
  const models = path.join(root, 'public/models');
  await cp(path.join(root, 'public'), client, { recursive: true, filter: (f) => f !== models });
  // Named by content, so browsers may keep them for ever and still get new ones.
  const hash = createHash('sha256');
  for (const f of (await readdir(models)).toSorted()) hash.update(await readFile(path.join(models, f)));
  const shelf = `assets/models-${hash.digest('hex').slice(0, 10)}`;
  await cp(models, path.join(client, shelf), { recursive: true });
  const [web] = await Promise.all([
    esbuild.build({ ...clientOptions, define: { ...clientOptions.define, 'process.env.MODELS': `"/${shelf}"` } }),
    esbuild.build(serverOptions),
  ]);
  await writeHtml(web.metafile);
  await squeeze(path.join(client, 'assets'));
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) await build();
