/**
 * Everywhere in the sorting hall that somebody can stand, hit with a bat in eight directions: how often does that put them
 * upstairs, on their feet or near enough? By how much health they had. The bat is not touched by any trial.
 *   npx tsx scripts/ffa/upstairs.ts
 */
import { press, on, wait } from '../film/yard.ts';
const { PI } = Math;
const probe = on('deadletter', 1, () => {}, {})().street.w;
const spots: Array<[number, number, number]> = [];
for (let x = 9; x < 26; x += 1.5) for (let y = 8.6; y < 23.5; y += 1.5) {
  const z = probe.floorAt(x, y, 2.5);
  if (z > 1.8 && z < 2.6 && probe.clear(x, y, 0.38, z)) spots.push([x, y, z]);
}
const best: string[] = [];
for (const hp of [100, 75, 50, 25]) {
  let [n, up, stay] = [0, 0, 0];
  for (const [x, y, z] of spots) for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4;
    const [bx, by] = [x - Math.cos(a) * 1.15, y - Math.sin(a) * 1.15];
    if (!probe.clear(bx, by, 0.38, z)) continue;
    const { street: s, inputs } = on('deadletter', 2, (q) => { q.put(1, x, y, hp, z); q.put(0, bx, by, 100, z); q.give(0, 'bat'); }, { 0: [press(1, a), wait(4, { aim: a })] })();
    let landed = 0;
    for (let i = 0; i < 80; i++) { s.run(1 / 30, () => inputs()); const b = s.owl(1).body; if (i > 12 && b.vz === 0 && b.z > 4.9) landed++; }
    if (s.owl(1).dead > 0 || !s.of('hit').length) continue;
    n++;
    if (landed) { up++; if (landed > 20) { stay++; if (hp >= 75) best.push(`${hp}% from ${x},${y} going ${Math.round((a * 180) / PI)}`); } }
  }
  console.log(`${hp}% health: ${n} hits, ${up} touched down upstairs (${Math.round((100 * up) / n)}%), ${stay} stayed there`);
}
console.log(best.slice(0, 16).join('\n'));
