import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { CHAINS, type Params } from '../helpers/chains.ts';

const saved = JSON.parse(readFileSync(new URL('../fixtures/chains.json', import.meta.url), 'utf8')) as Record<string, Params>;

describe('chain reactions nobody scripted', () => {
  for (const [id, recipe] of Object.entries(CHAINS)) {
    test(`${id}: ${recipe.story}`, () => {
      const p = saved[id];
      assert.ok(p, `No saved setup. Run: npm run chains -- ${id}`);
      const e = recipe.play(p);
      const told = e.certs.map((c) => `owl ${c.slot}: ${[...c.factors, c.cause].join(' > ')}`).join('\n');
      assert.equal(recipe.ok(e), 1, `The physics changed, so this setup no longer works. Run: npm run chains\n${told}`);
    });
  }

  test('the same setup always ends the same way', () => {
    const run = () => JSON.stringify(CHAINS.bathtime!.play(saved.bathtime!).certs);
    assert.equal(run(), run());
  });
});
