/** --check measures the playable map without overwriting the archived Phase A comparison. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { weapon } from '../../src/shared/sim/chaos/weapons.ts';
import { study as bend } from './grove-bend.ts';
import { study as ravine } from './grove-ravine.ts';
import { study as crown } from './grove-crown.ts';
import { measure, reference } from './grove-measure.ts';
import { roomAt, type Study } from './types.ts';

const dir = 'docs/bellcap-hollow/';
function analyse(study: Study) {
  const { grid, rays, issues, ...stats } = measure(study);
  const { map, rooms } = study;
  const { w, d, pads, food, feast, spawns, layout, name } = map;
  console.log(name, { ...stats, samples: grid.length, pieces: layout.length });
  assert.deepEqual(issues, [], name + ' has invalid placements');
  assert(Number.isFinite(stats.p95) && stats.area > 0);
  if (study === bend) {
    assert.equal(stats.both, 0, 'One spot can watch both the prize and the full heal');
    assert.equal(stats.high, 0, 'Canopy can see the cave prize');
  }
  if (study !== reference) {
    assert(spawns.length >= 20 && map.holes.length > 0);
    assert(stats.control <= 5 && stats.spawnPairs / (spawns.length * (spawns.length - 1) / 2) <= 0.12);
    const starts = spawns.map(([x,y,z = 0]) => roomAt(study, x,y,z)?.id);
    assert(!starts.includes(undefined), name + ' has an unnamed spawn');
    for (const id of new Set(starts)) {
      assert(starts.filter(r => r === id).length <= 2, name + ' has too many starts in ' + id);
    }
  }
  return {
    name, stats, w, d, pads, food, feast, spawns,
    rooms: rooms.map(({ name, level, at }) => ({ name, level, at })),
    shapes: layout.filter(p => p.size && p.look !== 'pad' && p.look !== 'med').map(p => ({
      x: p.x, y: p.y, z: p.z ?? 0, ...p.size, round: p.round, slope: p.slope,
      look: p.look, spring: p.spring,
    })),
    grid: grid.map(([x,y,z,view]) => [x,y,z,Math.round(view * 1000) / 1000]), rays,
  };
}
if (process.argv.includes('--check')) {
  analyse(bend);
  process.exit(0);
}
const { stats, spawns } = analyse(reference);
const studies = [bend, ravine, crown].map(analyse);
const ranges = (['aurum','lance','sniper','maul'] as const).map(id => [weapon(id).name,weapon(id).range]);
const data = 'const survey = ' + JSON.stringify({ studies, baseline: { name: 'Dead Letter', stats, spawns }, ranges }) + ';\n';
writeFileSync(dir + 'data.js', data);
if (process.argv.includes('--portable')) {
  const page = readFileSync(dir + 'index.html', 'utf8')
    .replace('<script src="data.js"></script>', () => '<script>' + data + '</script>')
    .replaceAll(/(creek|geode|caps)\.png/g, file => 'data:image/png;base64,' + readFileSync(dir + file).toString('base64'));
  writeFileSync('after-hours-bellcap-hollow.html', page);
}
