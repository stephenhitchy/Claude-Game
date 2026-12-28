import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CODE_ALPHABET, isCode, NAME_MAX, normalizeCode } from '../../src/shared/constants.ts';
import { ClientMessage } from '../../src/shared/protocol.ts';
import { configFromEnv, DEFAULT_CONFIG } from '../../src/server/config.ts';
import { Bucket, KeyedLimiter } from '../../src/server/limits.ts';
import { cleanName, makeCode, uniqueName } from '../../src/server/names.ts';

describe('room codes', () => {
  test('are six unambiguous characters and avoid codes in use', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      const c = makeCode((x) => seen.has(x));
      assert.ok(isCode(c), c);
      assert.ok(!seen.has(c));
      seen.add(c);
    }
    assert.ok(!/[01ILOUV]/.test(CODE_ALPHABET));
  });
  test('typed codes survive lower case, spaces and dashes', () => {
    assert.equal(normalizeCode(' k7q-x2m '), 'K7QX2M');
  });
});

describe('names', () => {
  test('are trimmed, capped and stripped of invisible characters', () => {
    assert.equal(cleanName('  Sam \n  the   man '), 'Sam the man');
    assert.equal(cleanName('\u202Eevil\u200B'), 'evil');
    assert.equal(cleanName('   '), 'Night Owl');
    assert.equal([...cleanName('x'.repeat(60))].length, NAME_MAX);
    assert.equal(cleanName('🦉'.repeat(40)), '🦉'.repeat(NAME_MAX));
  });
  test('duplicates get a number and stay within the limit', () => {
    assert.equal(uniqueName('Sam', ['Priya']), 'Sam');
    assert.equal(uniqueName('Sam', ['sam', 'Sam 2']), 'Sam 3');
    assert.ok(uniqueName('x'.repeat(NAME_MAX), ['x'.repeat(NAME_MAX)]).length <= NAME_MAX);
  });
});

describe('rate limits', () => {
  test('a bucket allows its burst, then refills at its rate', () => {
    const b = new Bucket(10, 5, 0);
    assert.equal([...Array(8)].filter(() => b.take(0)).length, 5);
    assert.equal(b.take(50), false);
    assert.equal(b.take(200), true);
  });
  test('idle keys are forgotten', () => {
    const k = new KeyedLimiter(1, 2);
    k.take('a', 0);
    k.sweep(100);
    assert.equal(k.size, 1);
    k.sweep(5000);
    assert.equal(k.size, 0);
  });
});

describe('message validation', () => {
  const ok = (m: unknown) => ClientMessage.safeParse(m).success;
  test('accepts a real input and rejects tampered ones', () => {
    const base = { t: 'input', s: 1, x: 0.5, y: -1, d: 1 };
    assert.ok(ok(base));
    assert.ok(ok({ ...base, b: 127 }));
    assert.ok(!ok({ ...base, b: 128 }));
    assert.ok(!ok({ ...base, b: 64, charges: 32 }));
    assert.ok(!ok({ ...base, b: 64, reloadAt: 0 }));
    assert.ok(!ok({ ...base, x: 5 }));
    assert.ok(!ok({ ...base, x: null }));
    assert.ok(!ok({ ...base, d: 7 }));
    assert.ok(!ok({ ...base, s: -1 }));
  });
  test('there is no way to state a position, score or win', () => {
    assert.ok(!ok({ t: 'input', s: 1, x: 0, y: 0, d: 0, px: 9, py: 9 }));
    assert.ok(!ok({ t: 'input', s: 1, x: 0, y: 0, d: 0, score: 99 }));
    for (const t of ['score', 'position', 'finish', 'snap', 'win']) assert.ok(!ok({ t, value: 1 }));
  });
  test('rejects junk', () => {
    for (const j of [null, 1, 'x', [], {}, { t: 'ready' }, { t: 'settings', roundSeconds: 1 }]) assert.ok(!ok(j));
  });
});

test('proxy headers are only trusted when hosted behind one', () => {
  assert.equal(configFromEnv({}).trustProxy, false);
  assert.equal(configFromEnv({ RENDER: 'true' }).trustProxy, true);
  assert.equal(configFromEnv({ FORCE_ROUND_SECONDS: 'abc' }).forceRoundSeconds, null);
  assert.deepEqual(configFromEnv({}), DEFAULT_CONFIG, 'limits are on unless a test turns them off');
});
