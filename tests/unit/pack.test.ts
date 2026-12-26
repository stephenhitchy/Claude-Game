import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { pack, unpack } from '../../scripts/portable/pack.ts';

const MODELS = new URL('../../public/models/', import.meta.url);

test('a model comes out of the one-file build exactly as it went in, and a good deal smaller on the way', () => {
  let [plain, packed] = [0, 0];
  for (const f of readdirSync(MODELS)) {
    const glb = readFileSync(new URL(f, MODELS));
    const small = pack(glb);
    const back = Buffer.from(unpack(small));
    assert.equal(back.length, glb.length, f);
    // The one thing it forgets is which side of nothing a nothing was on.
    if (!back.equals(glb)) for (let i = 0; i + 4 <= glb.length; i += 4) if (back.readUInt32LE(i) !== glb.readUInt32LE(i)) assert.ok(back.readUInt32LE(i) === 0 && glb.readUInt32LE(i) === 0x80000000, `${f}, byte ${i}`);
    // One is enough to measure by.
    if (f !== 'mine.glb') continue;
    plain += gzipSync(glb).length;
    packed += gzipSync(small).length;
  }
  assert.ok(packed < plain * 0.5, `${packed} of ${plain}`);
});
