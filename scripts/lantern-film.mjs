/**
 * node scripts/lantern-film.mjs --dry
 * node scripts/lantern-film.mjs --out=films/lantern.mp4
 * node scripts/lantern-film.mjs --repeat=creek-above,stair-above
 * Requires ffmpeg on PATH or the FFMPEG environment variable. The shots run
 * from the same seed and controls for both viewpoints, including the duel.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tsImport } from 'tsx/esm/api';

const { TAKES, lanternTake } = await tsImport('./film/lantern.ts', import.meta.url);
const args = process.argv.slice(2);
const value = (flag, fallback) => args.find(a => a.startsWith('--' + flag + '='))?.split('=')[1] ?? fallback;
const out = resolve(value('out', 'films/lantern.mp4'));
const fps = Number(value('fps', 15));
const folder = join(dirname(out), basename(out, '.mp4') + '-takes');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const takes = Object.entries(TAKES);

// Don't label a shot as a traversal after a map change that broke it.
for (const [key, { seconds }] of takes) {
  const { round, inputs } = lanternTake(key);
  const owl = round.world.fighters.get(0).body;
  let spring = false;
  for (let tick = 0; tick < Math.round(seconds * 30); tick++) {
    round.tick(inputs());
    round.snapshot(false);
    if (owl.vz > 15) spring = true;
  }
  console.log(key, 'ends at', [owl.x, owl.y, owl.z].map(x => x.toFixed(1)).join(', '));
  if (key === 'creek') assert(owl.x > 37 && owl.z === 0);
  if (key === 'stair') assert(owl.y < 23 && owl.z === 7.2);
  if (key === 'bell') assert(spring && owl.z === 7.2 && owl.y < 12);
  if (key === 'drop') {
    assert(owl.z === 0 && owl.y < 22);
    for (const slot of [1, 2]) assert(round.world.fighters.get(slot).hp < round.world.rules.health);
  }
}
if (args.includes('--dry')) process.exit(0);

function run(program, options) {
  const result = spawnSync(program, options, { stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(program + ' exited with status ' + result.status);
}

mkdirSync(folder, { recursive: true });
const clips = [];
const pictures = args.includes('--stills');
// Re-shoot only affected takes after a camera or readability adjustment.
const repeat = value('repeat', '').split(',').filter(Boolean);
for (const name of repeat) assert(takes.some(([key]) => ['above', 'behind'].some(camera => name === key + '-' + camera)), 'Unknown take ' + name);
for (const [key, { seconds, still }] of takes) {
  for (const camera of ['behind', 'above']) {
    const stem = key + '-' + camera;
    const target = join(folder, stem + '.mp4');
    const image = join(folder, stem + '.jpg');
    const spec = ['--import', 'tsx', 'scripts/film.ts', 'lantern:' + key, '--you=0', '--camera=' + camera,
      '--size=' + value('size', '960x540'), '--fps=' + fps, '--music=0', '--zoom=9.8',
      '--pitch=' + (key === 'drop' ? 34 : key === 'bell' ? 22 : 16)];
    if (pictures) {
      run(process.execPath, [...spec, '--from=' + Math.max(0, still - 1 / fps), '--still=0', '--out=' + image]);
      continue;
    }
    if (!repeat.length || repeat.includes(stem)) {
      run(process.execPath, [...spec, '--seconds=' + seconds, '--out=' + target]);
    }
    run(ffmpeg, ['-y', '-loglevel', 'error', '-ss', String(still), '-i', target, '-frames:v', '1', '-q:v', '2', image]);
    clips.push("file '" + basename(target) + "'");
  }
}
if (!pictures) {
  const list = join(folder, 'clips.ffconcat');
  writeFileSync(list, clips.join('\n') + '\n');
  run(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-i', list, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
  console.log('Combined film', out);
}
