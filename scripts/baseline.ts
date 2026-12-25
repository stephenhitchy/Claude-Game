/**
 * The same four fights every time, from one player's own screen: 2, 4 and 8
 * players on The Corner, and 8 on The Strip. Run it before and after a change
 * to how the game looks, then compare. Needs ffmpeg only for the clip.
 *   npm run baseline -- before            pictures and numbers into ./baseline/before
 *   npm run baseline -- after eight       only that fight
 * Options: --size=1366x768  --stills  --numbers  --clip
 * The numbers say what covers what. They say nothing about speed.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const FIGHTS = {
  two: { map: 'corner', players: 2, seed: 5, stills: [6.4, 19.3, 21.6], clip: [18, 6] },
  four: { map: 'corner', players: 4, seed: 13, stills: [5, 14.2, 15.2], clip: [12.6, 6] },
  eight: { map: 'corner', players: 8, seed: 11, stills: [6, 9.2, 10], clip: [7.4, 6] },
  strip: { map: 'strip', players: 8, seed: 5, stills: [5, 15.9, 18.5], clip: [14.4, 6] },
} as const;

const args = process.argv.slice(2);
const [name = 'now', ...only] = args.filter((a) => !a.startsWith('--'));
const has = (k: string) => args.some((a) => a.startsWith(`--${k}`));
const size = args.find((a) => a.startsWith('--size='))?.slice(7) ?? '1366x768';
const every = !has('stills') && !has('numbers') && !has('clip');
const dir = join('baseline', name);
mkdirSync(dir, { recursive: true });
const film = (...a: string[]) => {
  const r = spawnSync('node_modules/.bin/tsx', ['scripts/film.ts', 'round', '--you=0', ...a], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  return r.stdout.trim();
};
for (const [id, f] of Object.entries(FIGHTS)) {
  if (only.length && !only.includes(id)) continue;
  const base = [`--map=${f.map}`, `--players=${f.players}`, `--seed=${f.seed}`];
  if (every || has('numbers')) {
    const out = join(dir, `${id}.json`);
    film(...base, '--from=2', '--seconds=24', '--fps=10', '--measure=0.5', '--size=640x360', '--music=0', `--out=${out}`);
    const { seen: _seen, ...sum } = JSON.parse(readFileSync(out, 'utf8')) as Record<string, unknown>;
    console.log(id, JSON.stringify(sum));
  }
  if (every || has('stills')) {
    // Join a couple of seconds early, so the smoke and the camera have settled in.
    const from = f.stills.map((t) => Math.max(0, t - 2.5));
    f.stills.forEach((t, i) => film(...base, `--from=${from[i]}`, `--still=${(t - from[i]!).toFixed(2)}`, '--fps=15', `--size=${size}`, '--music=0', `--out=${join(dir, `${id}-${i}.jpg`)}`));
    console.log(id, `${f.stills.length} pictures`);
  }
  if (has('clip')) console.log(film(...base, `--from=${f.clip[0]}`, `--seconds=${f.clip[1]}`, '--fps=24', '--size=960x540', `--out=${join(dir, `${id}.mp4`)}`));
}
