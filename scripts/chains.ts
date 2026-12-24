/**
 * Searches for chain reactions: tries setups until the physics tells the
 * story, then saves the numbers for tests/unit/chains.test.ts.
 *   npm run chains              only the ones that no longer work
 *   npm run chains -- litter    look for a new one of these
 *   npm run chains -- --show    print what happens in the saved ones
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { makeRng } from '../src/shared/sim/rng.ts';
import { CHAINS, type Ending, type Params } from '../tests/helpers/chains.ts';

const FILE = new URL('../tests/fixtures/chains.json', import.meta.url);
const args = process.argv.slice(2);
const show = args.includes('--show');
const only = args.filter((a) => !a.startsWith('--'));
const minutes = Number(args.find((a) => a.startsWith('--minutes='))?.split('=')[1] ?? 10);
let saved: Record<string, Params> = {};
try {
  saved = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Params>;
} catch {
  /* the first run starts with nothing */
}
const tell = (e: Ending) => {
  for (const c of e.certs.toSorted((a, b) => b.chain - a.chain).slice(0, 2)) console.log(`   owl ${c.slot}: ${[...c.factors, c.cause].join(' > ')}`);
};

for (const [id, recipe] of Object.entries(CHAINS)) {
  if (only.length && !only.includes(id)) continue;
  if (saved[id] && !only.length) {
    const e = recipe.play(saved[id]);
    if (recipe.ok(e) === 1) {
      console.log(`${id}: still works`);
      if (show) tell(e);
      continue;
    }
  }
  if (show) continue;
  console.log(`${id}: searching for ${recipe.story}`);
  const r = makeRng(Date.now() % 1e9);
  const until = performance.now() + minutes * 60_000;
  let best: Params | null = null;
  let score = 0;
  let stale = 0;
  let tries = 0;
  while (performance.now() < until) {
    tries++;
    const p = recipe.guess(r, best, score);
    const e = recipe.play(p);
    const s = recipe.ok(e);
    if (s > score) {
      [best, score, stale] = [p, s, 0];
      if (s < 1) console.log(`   ${Math.round(s * 100)}% after ${tries} tries`);
    } else if (best && ++stale > (score > 0.5 ? 6000 : 1200)) [best, score, stale] = [null, 0, 0];
    if (s === 1) break;
  }
  if (score === 1) {
    saved[id] = Object.fromEntries(Object.entries(best!).map(([k, v]) => [k, v]));
    writeFileSync(FILE, `${JSON.stringify(saved, null, 2)}\n`);
    console.log(`   found after ${tries} tries`);
    tell(recipe.play(best!));
  } else console.log(`   nothing in ${minutes} minutes (${tries} tries). Run it again, or loosen the recipe.`);
}
