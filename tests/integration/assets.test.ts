import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { startServer } from '../../src/server/app.ts';

test('big files go out compressed to browsers that can read them, and plain to those that cannot', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'after-hours-'));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(path.join(dir, 'assets/models-1'), { recursive: true });
  const body = Buffer.from('owl '.repeat(5000));
  writeFileSync(path.join(dir, 'index.html'), '<!doctype html>');
  writeFileSync(path.join(dir, 'assets/models-1/greg.glb'), body);
  writeFileSync(path.join(dir, 'assets/models-1/greg.glb.br'), brotliCompressSync(body));
  const s = await startServer({ port: 0, clientDir: dir });
  t.after(() => s.close());
  // Not fetch(), which would quietly decompress it for us.
  const get = (url: string, enc: string) =>
    new Promise<{ status: number; headers: Record<string, unknown>; body: Buffer }>((done, fail) => {
      request({ port: s.port, path: url, headers: { 'accept-encoding': enc } }, (r) => {
        const parts: Buffer[] = [];
        r.on('data', (d: Buffer) => parts.push(d)).on('end', () => done({ status: r.statusCode!, headers: r.headers, body: Buffer.concat(parts) }));
      }).on('error', fail).end();
    });
  const small = await get('/assets/models-1/greg.glb', 'gzip, deflate, br');
  assert.equal(small.headers['content-encoding'], 'br');
  assert.equal(small.headers['content-type'], 'model/gltf-binary');
  assert.equal(small.headers.vary, 'Accept-Encoding');
  assert.match(String(small.headers['cache-control']), /immutable/);
  assert.ok(small.body.length < body.length / 10);
  assert.deepEqual(brotliDecompressSync(small.body), body);
  const plain = await get('/assets/models-1/greg.glb', 'gzip');
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.deepEqual(plain.body, body);
  assert.equal((await get('/assets/models-1/nobody.glb', 'br')).status, 404);
});
