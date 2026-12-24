// Rebuilds on save. The server restarts when shared or server code changes.
import { spawn } from 'node:child_process';
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { clientOptions, root, writeHtml } from './build.mjs';

const client = path.join(root, 'dist/client');
await mkdir(client, { recursive: true });
await cp(path.join(root, 'public'), client, { recursive: true });
const ctx = await esbuild.context({
  ...clientOptions,
  minify: false,
  entryNames: '[name]-dev',
  plugins: [{ name: 'html', setup: (b) => b.onEnd((r) => (r.metafile && !r.errors.length ? writeHtml(r.metafile) : undefined)) }],
});
await ctx.watch();
const server = spawn('npx', ['tsx', 'watch', '--clear-screen=false', 'src/server/index.ts'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, CLIENT_DIR: client },
});
server.on('exit', (code) => process.exit(code ?? 0));
