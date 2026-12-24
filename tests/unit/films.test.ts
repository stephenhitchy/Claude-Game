import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FILMS } from '../../src/client/render/deaths.ts';
import { HAT_IDS } from '../../src/shared/looks.ts';
import { DEATHS } from '../../src/shared/sim/chaos/deaths.ts';

/** A canvas that draws nothing but notices nonsense coordinates and unbalanced save/restore. */
function paper() {
  const seen = { calls: 0, depth: 0, bad: [] as string[] };
  const own: Record<string, unknown> = {};
  const c = new Proxy(own, {
    get(_t, key: string) {
      if (key in own) return own[key];
      return (...args: unknown[]) => {
        seen.calls++;
        if (key === 'save') seen.depth++;
        if (key === 'restore') seen.depth--;
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) seen.bad.push(`${key}(${args.join()})`);
        if (key.startsWith('create')) return { addColorStop() {} };
        if (key === 'measureText') return { width: 10 };
        return undefined;
      };
    },
    set(_t, key: string, value) {
      own[key] = value;
      return true;
    },
  });
  return { c: c as unknown as CanvasRenderingContext2D, seen };
}

// Node has no Path2D; what goes into one is checked in the browser tests.
Object.assign(globalThis, { Path2D: class { constructor() { return paper().c; } } });

describe('death animations', () => {
  test('everything the server can pick has a film, and every film can be picked', () => {
    assert.deepEqual([...new Set(DEATHS.map((d) => d.id))].toSorted(), Object.keys(FILMS).toSorted());
  });

  test('none of them outstays its welcome', () => {
    for (const [id, f] of Object.entries(FILMS)) assert.ok(f.length >= 1.5 && f.length <= 4.5, `${id} runs ${f.length}s`);
  });

  for (const [id, film] of Object.entries(FILMS)) {
    test(`${id} plays from start to finish in every hat`, () => {
      for (const [i, hat] of HAT_IDS.entries()) {
        const { c, seen } = paper();
        for (let t = 0; t <= film.length; t += 1 / 30) {
          film.draw({ c, t, color: '#ff5d8f', hat, dx: Math.cos(i), dy: Math.sin(i), z: i % 3, seed: i * 7919, sky: 6, floor: 4, calm: i % 2 === 1 });
          assert.equal(seen.depth, 0, `unbalanced save/restore at ${t.toFixed(2)}s`);
        }
        assert.deepEqual(seen.bad.slice(0, 3), []);
        if (id !== 'lens') assert.ok(seen.calls > 100);
      }
    });
  }
});
