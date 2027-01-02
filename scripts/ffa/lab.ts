/**
 * Hundreds of whole matches between hunting computer players, one line of JSON for each, so that two sets of rules can be
 * compared match by match. Uses every core.
 *   npm run lab -- name=A players=2,4,6,8 rounds=32 hits=1 trial=none
 *   npm run lab -- name=B players=4,8 rounds=32 hits=1.25
 *   npm run lab -- name=X players=4 rounds=16 tuning='{"damage":{"lance":225}}' stock='{"atOnce":{"sniper":1}}'
 *   npx tsx scripts/ffa/lab-report.ts A B        what they say, side by side
 *   npm run lab -- name=Y players=4 rounds=12 trial=well shelves=both trades=1     the supply trial, with people who trade up
 * Other options: roster=all, limit=10, seconds=360, tipsy=1.3, from=0 (which match to begin at), out=folder.
 */
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ShelfId, TrialId } from '../../src/shared/sim/ffa/trials.ts';
import { play, type Setup } from './match.ts';

const args = Object.fromEntries(process.argv.slice(2).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])) as Record<string, string | undefined>;
const num = (k: string, d: number) => Number(args[k] ?? d);
const base: Omit<Setup, 'players' | 'n'> = {
  hits: num('hits', 1), trial: (args.trial ?? 'none') as TrialId, roster: args.roster === 'all' ? 'all' : 'c1', limit: num('limit', 10), seconds: num('seconds', 360), tipsy: num('tipsy', 1.3), shelves: (args.shelves ?? 'usual') as ShelfId, trades: args.trades === '1',
  ...(args.tuning ? { tuning: JSON.parse(args.tuning) as Setup['tuning'] & object } : {}), ...(args.stock ? { stock: JSON.parse(args.stock) as Setup['stock'] & object } : {}), ...(args.rules ? { rules: JSON.parse(args.rules) as Setup['rules'] & object } : {}),
};
const jobs = (args.players ?? '4,8').split(',').flatMap((p) => Array.from({ length: num('rounds', 16) }, (_, i) => ({ players: Number(p), n: num('from', 0) + i })));

if (args.part) {
  const [mine, of] = args.part.split('/').map(Number) as [number, number];
  jobs.forEach((j, i) => { if (i % of === mine) process.stdout.write(`${JSON.stringify(play({ ...base, ...j }))}\n`); });
} else {
  const folder = args.out ?? path.join(tmpdir(), 'lab');
  mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `${args.name ?? 'run'}.jsonl`);
  const to = createWriteStream(file, { flags: args.add ? 'a' : 'w' });
  const cores = num('cores', Math.max(1, cpus().length));
  // The long ones first and dealt out, so that nobody is left with all of the eights.
  jobs.sort((a, b) => b.players - a.players);
  const self = fileURLToPath(import.meta.url);
  const codes = await Promise.all(Array.from({ length: cores }, (_, i) => new Promise<number>((done) => {
    const c = spawn(process.execPath, [...process.execArgv, self, ...process.argv.slice(2).filter((a) => !a.startsWith('part=')), `part=${i}/${cores}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    c.stdout.pipe(to, { end: false });
    c.on('close', (code) => done(code ?? 1));
  })));
  to.end();
  console.log(file, codes.some((c) => c) ? 'SOMETHING WENT WRONG' : `${jobs.length} matches`);
  process.exitCode = codes.some((c) => c) ? 1 : 0;
}
