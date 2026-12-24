// Bundles the browser client and the Node server into dist/. No config files:
// everything about the build is in this one script.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as esbuild from 'esbuild';

export const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist');
const client = path.join(out, 'client');

export const clientOptions = {
  absWorkingDir: root,
  entryPoints: { app: 'src/client/main.tsx', styles: 'src/client/styles.css' },
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  // iPhones on iOS 16.4 and later, and the matching desktop browsers.
  target: ['es2022', 'safari16.4', 'chrome111', 'firefox115'],
  external: ['/fonts/*'],
  define: { 'process.env.NODE_ENV': '"production"' },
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

export async function build() {
  await rm(out, { recursive: true, force: true });
  await mkdir(client, { recursive: true });
  await cp(path.join(root, 'public'), client, { recursive: true });
  const [web] = await Promise.all([esbuild.build(clientOptions), esbuild.build(serverOptions)]);
  await writeHtml(web.metafile);
  for (const [f, o] of Object.entries(web.metafile.outputs)) {
    if (!f.endsWith('.map')) console.log(`${path.basename(f).padEnd(24)} ${(o.bytes / 1024).toFixed(1)} KB`);
  }
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) await build();
