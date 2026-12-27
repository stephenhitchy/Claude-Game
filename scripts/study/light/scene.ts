/**
 * The recommended layout as boxes, dressed for a lighting study (ART_DIRECTION.md). Not the game's renderer, and nothing in the game uses it.
 * Writes text: B x0 y0 z0 x1 y1 z1 material r g b light. `shot.sh` does the rest.
 */
import { C, F, M, S, study } from '../deadletter.ts';
import { writeFileSync } from 'node:fs';
const out: string[] = [];
const hex = (h: string) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2).toFixed(4)).join(' ');
const MAT = { concrete: 0, steel: 1, yellow: 2, container: 3, belt: 4, card: 5, glass: 6, wall: 7, light: 8, wood: 9, asphalt: 10, grate: 11, hazard: 12, plain: 13 };
const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: keyof typeof MAT, col = '#808080', e = 0) => { if (x1 > x0 && y1 > y0 && z1 > z0) out.push(`B ${[x0, y0, z0, x1, y1, z1].map((n) => n.toFixed(3)).join(' ')} ${MAT[m]} ${hex(col)} ${e}`); };
const NAVY = '#26364a', STEEL = '#465563', WORN = '#777871', YEL = '#e5a52d', RED = '#b93432', FLUO = '#dce7e5', CY = '#58b6cb', SOD = '#e4833d', WARM = '#ffd6a0';
const view = process.argv[2]!;
/* the rules' own boxes */
for (const p of study.map.layout) {
  const { w, d, h } = p.size!; const [x0, y0, z0] = [p.x - w / 2, p.y - d / 2, p.z ?? 0], [x1, y1] = [x0 + w, y0 + d]; let z1 = z0 + h;
  if (p.slope) {
    const n = 14, along = p.slope.x ? 'x' : 'y', k = p.slope.x || p.slope.y, len = along === 'x' ? w : d;
    for (let i = 0; i < n; i++) { const a = (i / n) * len, b = ((i + 1) / n) * len, t = z0 + h + k * (a + b) / 2 + 0.02; const lo = Math.max(z0 < 0.5 && len < 4 ? 0 : t - 0.24, 0);
      along === 'x' ? B(x0 + a, y0, lo, x0 + b, y1, t, 'grate', STEEL) : B(x0, y0 + a, lo, x1, y0 + b, t, 'grate', STEEL); }
    if (along === 'x') for (const y of [y0, y1 - 0.06]) for (let i = 0; i < 7; i++) { const a = (i / 7) * len, t = z0 + h + k * (a + len / 14); B(x0 + a, y, t + 0.85, x0 + a + len / 7, y + 0.06, t + 0.95, 'yellow', YEL); }
    else for (const x of [x0, x1 - 0.06]) for (let i = 0; i < 7; i++) { const a = (i / 7) * len, t = z0 + h + k * (a + len / 14); B(x, y0 + a, t + 0.85, x + 0.06, y0 + a + len / 7, t + 0.95, 'yellow', YEL); }
    continue;
  }
  if (p.round) { const good = p.look === 'pad', r = w / 2, lit = p.look === 'med' ? '#5fe0a0' : p.x === study.map.pads[0]![0] ? '#ffb52e' : CY;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * r; const c = Math.sqrt(r * r - a * a); B(p.x - c, p.y - a - r / 5, z0, p.x + c, p.y - a, z1, 'steel', NAVY); B(p.x - c, p.y + a, z0, p.x + c, p.y + a + r / 5, z1, 'steel', NAVY); }
    void good; B(p.x - r * 0.62, p.y - r * 0.62, z1, p.x + r * 0.62, p.y + r * 0.62, z1 + 0.02, 'light', lit, p.x === study.map.pads[0]![0] ? 8 : 1.6); continue; }
  if (p.look === 'glass') { B(x0, p.y - 0.03, z0, x1, p.y + 0.03, z1, 'glass', '#cfe6e4'); for (const x of [x0, (x0 + x1) / 2 - 0.03, x1 - 0.06]) B(x, p.y - 0.06, z0, x + 0.06, p.y + 0.06, z1, 'steel', NAVY); continue; }
  if (p.look === 'belt') { B(x0, y0, z0, x1, y1, z1, 'belt', '#1d2023'); const lx = w > d;
    if (lx) for (const y of [y0 - 0.05, y1 - 0.1]) B(x0, y, z0 - 0.1, x1, y + 0.15, z1 + 0.09, 'yellow', YEL); else for (const x of [x0 - 0.05, x1 - 0.1]) B(x, y0, z0 - 0.1, x + 0.15, y1, z1 + 0.09, 'yellow', YEL); continue; }
  const look = p.look;
  if (look === 'stone') { B(x0, y0, z0, x1, y1, z1, 'concrete', WORN); continue; }
  if (look === 'bridge') { B(x0, y0, z0, x1, y1, z1, z1 > 5.5 ? 'yellow' : 'steel', z1 > 5.5 ? YEL : '#3b4855'); continue; }
  if (look === 'wall') { if (h > 5 || z0 > 4) B(x0, y0, z0, x1, y1, z1, 'wall', '#55616b'); else B(x0, y0, z0, x1, y1, z1, 'wall', '#5b6770'); continue; }
  if (h > 2.3 && Math.max(w, d) > 3 && y0 > 23.9) { B(x0, y0, z0, x1, y1, z1, y0 > 28 ? 'steel' : 'container', y0 > 28 ? '#2d3944' : x0 < 10 ? '#7c2f2c' : '#33536b'); continue; }
  if (z0 > 4 && h < 1.2) { B(x0, y0, z0, x1, y1, z1, 'steel', '#2d3a48'); for (let i = 0; i < 3; i++) { const a = x0 + 0.25 + i * 0.75; B(a, y1 - 0.45, z1, a + 0.55, y1 - 0.38, z1 + 0.38, 'steel', '#15191d'); B(a + 0.03, y1 - 0.47, z1 + 0.03, a + 0.52, y1 - 0.45, z1 + 0.35, 'light', i === 1 ? '#e8a13a' : CY, 0.9); } continue; }
  B(x0, y0, z0, x1, y1, z1, h > 1.5 ? 'container' : 'wood', h > 1.5 ? (x0 < 10 ? '#8a6a2a' : '#3c5a6e') : '#8a6d49');
}
/* rails round the edges people can fall from */
const rail = (x0: number, y0: number, x1: number, y1: number, z: number) => { const X = x1 - x0 > y1 - y0, len = X ? x1 - x0 : y1 - y0; for (const t of [0.5, 1]) B(x0, y0, z + t - 0.06, X ? x1 : x0 + 0.06, X ? y0 + 0.06 : y1, z + t, 'yellow', YEL); for (let i = 0; i <= Math.round(len / 1.5); i++) { const a = Math.min(len - 0.06, (i * len) / Math.round(len / 1.5)); B(x0 + (X ? a : 0), y0 + (X ? 0 : a), z, x0 + (X ? a : 0) + 0.06, y0 + (X ? 0 : a) + 0.06, z + 1, 'yellow', YEL); } };
rail(7.94, 7.8, 7.94, 13.6, M); rail(25, 8, 25, 10, M); rail(25, 14, 25, 17, M); rail(22.6, 7.64, 25, 7.64, M); rail(8, 13.8, 25, 13.8, C); rail(8, 15.64, 25, 15.64, C);
/* girders under the crane, columns, trusses, roof */
for (const y of [13.8, 15.4]) B(6.2, y, C - 0.75, 26.8, y + 0.3, C - 0.25, 'yellow', YEL);
for (const [x, y] of [[9.1, 9.1], [25.6, 9.1], [9.1, 20], [25.4, 19.6]] as const) { B(x - 0.22, y - 0.22, F, x + 0.22, y + 0.22, 11.4, 'steel', STEEL); B(x - 0.3, y - 0.3, F, x + 0.3, y + 0.3, F + 1.2, 'hazard', YEL); }
for (let y = 3; y < 24; y += 3.5) { B(0, y - 0.12, 10.9, 34, y + 0.12, 11.1, 'steel', '#36424e'); B(0, y - 0.12, 9.7, 34, y + 0.12, 9.85, 'steel', '#36424e'); for (let x = 0.6; x < 34; x += 1.7) B(x, y - 0.06, 9.8, x + 0.1, y + 0.06, 11, 'steel', '#36424e'); }
const sky = view !== 'yard';
for (let x = 0; x < 34; x += 8.5) { B(x, 0, 12, x + 6.2, 24, 12.2, 'wall', '#39434c'); B(x + 6.2, 0, 12, x + 8.5, 6, 12.2, 'wall', '#39434c'); B(x + 6.2, 6, 12, x + 8.5, 18, 12.05, 'glass', '#9fc0d8'); B(x + 6.2, 18, 12, x + 8.5, 24, 12.2, 'wall', '#39434c'); }
B(-0.3, -0.3, 0, 0, 24, 12, 'wall', '#4c5761'); B(-0.3, -0.3, 0, 34, 0, 12, 'wall', '#4c5761');
/* parcels: on the belt, in the well, on the floor */
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const parcel = (x: number, y: number, z: number, s = 0.5 + rnd() * 0.5) => { const [w, d, h] = [s * (0.8 + rnd() * 0.5), s * (0.8 + rnd() * 0.5), s * (0.6 + rnd() * 0.5)]; B(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h, 'card', ['#a57c4f', '#94693f', '#b08a5c', '#c9c2b4'][Math.floor(rnd() * 4)]); };
for (const x of [11.3, 13.2, 19.8, 21.4]) parcel(x, 11.5, S); for (const y of [13.2]) parcel(23.5, y, S); for (const x of [22.2, 19.6, 17.1, 14]) parcel(x, 18, S); for (const y of [14.4, 16.8]) parcel(11.5, y, S);
for (let i = 0; i < 26; i++) { const x = 12.9 + rnd() * 9.2, y = 12.9 + rnd() * 3.8; if (Math.hypot(x - 17.5, y - 14.8) > 1.7 && !(x > 21 && y > 13.6)) parcel(x, y, 0, 0.35 + rnd() * 0.55); }
for (const [x, y, z] of [[10, 21.6, 2.2], [10.9, 21.4, 2.2], [24.6, 21, 2.2], [24.8, 22, 2.2], [14.2, 23.2, F], [22.3, 23.3, F], [26.1, 23.2, F], [9, 23.1, F], [12.2, 26.4, 1.9], [2.4, 25.4, 0], [14.9, 28, 0]] as const) parcel(x, y, z);
/* a rack of sacks along the north wall of the hall, a board, signs */
for (const x of [12.9, 19.1]) { B(x, 8.2, F, x + 2, 8.7, F + 2.4, 'steel', NAVY); for (let i = 0; i < 6; i++) parcel(x + 0.35 + (i % 3) * 0.62, 8.62, F + 0.2 + Math.floor(i / 3) * 1.1, 0.5); }
B(8.17, 11.9, 2.4, 8.22, 13.1, 3.6, 'light', RED, 0.35); B(8.17, 16.5, 2.5, 8.22, 18.1, 3.4, 'light', '#c8d2cc', 0.3);
/* the forklift, in the hall by the dock door */
const fork = (x: number, y: number, z: number) => { B(x, y, z + 0.25, x + 1.9, y + 1.1, z + 0.95, 'yellow', YEL); B(x, y, z + 0.95, x + 0.6, y + 1.1, z + 1.25, 'steel', '#23282d'); for (const [a, b] of [[0.35, 0], [0.35, 1.02], [1.75, 0], [1.75, 1.02]] as const) B(x + a, y + b, z + 1, x + a + 0.08, y + b + 0.08, z + 2.35, 'steel', '#23282d'); B(x + 0.3, y, z + 2.35, x + 1.9, y + 1.1, z + 2.43, 'steel', '#23282d'); for (const b of [0.15, 0.8]) { B(x + 1.95, y + b, z + 0.05, x + 2.08, y + b + 0.14, z + 3, 'steel', '#30373d'); B(x + 2.08, y + b, z + 0.1, x + 3.1, y + b + 0.16, z + 0.17, 'steel', '#6b7680'); } for (const a of [0.15, 1.35]) for (const b of [-0.06, 0.94]) B(x + a, y + b, z, x + a + 0.45, y + b + 0.2, z + 0.5, 'belt', '#121315'); B(x + 0.9, y + 0.45, z + 2.43, x + 1.05, y + 0.6, z + 2.55, 'light', SOD, 14); };
if (view === 'yard') fork(14.6, 24.3, 0); else fork(9.6, 22.3, F);
/* lights: high-bay sodium over the hall, tubes in the offices, cold in the yard, one work lamp in the well */
const lamp = (x: number, y: number, z: number, c: string, e: number, w = 0.5, d = 0.5) => { B(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + 0.04, 'light', c, e); B(x - w / 2 - 0.08, y - d / 2 - 0.08, z + 0.05, x + w / 2 + 0.08, y + d / 2 + 0.08, z + 0.3, 'steel', '#23282d'); };
for (const [x, y] of [[12, 10], [23, 10], [12.4, 20.6], [22.6, 20.6]] as const) lamp(x, y, 8.8, WARM, 78, 0.8, 0.8);
for (const x of [10.6, 15.2, 19.8]) lamp(x, 3.2, M + 2.75, FLUO, 13, 1.9, 0.22); lamp(4, 4, M + 2.7, FLUO, 7, 1.6, 0.22);
for (const [x, y] of [[4, 4], [11, 3], [16.5, 6], [24, 5], [31, 4]] as const) lamp(x, y, 4.02, FLUO, x > 20 ? 7 : 10, 1.6, 0.2);
lamp(30.5, 9, 6, CY, 16, 1.4, 0.2); lamp(30.6, 16, 6, CY, 9, 1.4, 0.2); lamp(4, 11, 4.02, SOD, 14, 0.4, 0.4); lamp(3, 21, 6, SOD, 12, 0.5, 0.5);
B(14.86, 12.82, 2.9, 15.6, 12.86, 3.0, 'light', WARM, 30); B(17.8, 12.82, 2.9, 18.54, 12.86, 3.0, 'light', WARM, 30);
for (const x of [15.6, 16.7, 17.8]) lamp(x, 11.5, 3.75, '#ff5a45', 5, 0.5, 0.1);
/* the scanner's own light, both ends */
B(14.78, 10.55, 3.3, 14.8, 12.45, 3.36, 'light', RED, 26); B(18.6, 10.55, 3.3, 18.62, 12.45, 3.36, 'light', RED, 26);
/* the storm, through the skylights and the high window */
for (let x = 0; x < 34; x += 8.5) B(x + 6.3, 6.2, 13.2, x + 8.4, 17.8, 13.25, 'light', '#8fb4d8', 5);
/* yard: masts, door lights, ground, what is beyond */
for (const x of [2.4, 11.8, 17.5, 28]) lamp(x, 24.5, 5.4, '#ffa45c', 60, 0.8, 0.4);
for (const [x, c] of [[5.5, '#57d67a'], [22, RED]] as const) B(x - 1.95, 24.16, 3.2, x - 1.75, 24.2, 3.4, 'light', c, 12);
B(-40, -40, -0.2, 70, 29, -0.001, 'asphalt', '#34373a');
B(-40, 29, -12, 70, 80, -11.8, 'asphalt', '#22262a');
for (let i = 0; i < 26; i++) { const x = -34 + i * 4 + rnd() * 2, y = 52 + rnd() * 16, h = 2 + rnd() * 16; B(x, y, -12, x + 3 + rnd() * 3, y + 5, h - 6, 'wall', '#2a333c'); for (let k = 0; k < 4; k++) B(x + 0.4 + rnd() * 2, y - 0.03, h - 8 - rnd() * 6, x + 0.9 + rnd() * 2.2, y, h - 7.6 - rnd() * 6 + 0.3, 'light', rnd() < 0.7 ? WARM : FLUO, 1.6); }
B(34, -40, -12, 70, 29, -0.1, 'plain', '#15191d');
B(9, 27.6, 0, 9.2, 27.8, 7.4, 'steel', NAVY); lamp(9.1, 27.2, 7.4, '#bcd6ea', 130, 0.9, 0.4); B(30, 28.2, 0, 30.2, 28.4, 7.4, 'steel', NAVY); lamp(30.1, 27.6, 7.4, '#bcd6ea', 130, 0.9, 0.4);
/* who is in it: model x y z facing */
const owls: Record<string, string[]> = {
  hall: ['O vex 20.4 20.2 1 VIEW', 'O tony 14.6 18 1.28 0.9', 'O greg 15.2 14.9 6.7 1.2', 'O kevin 16.4 6.6 4.6 1.4'],
  well: ['O greg 23.5 15.7 1.28 VIEW', 'O vex 15.4 14 0 0.1', 'O tony 13.4 18.1 1.28 -0.5', 'O mochi 7.4 13.2 4.6 0.1'],
  yard: ['O tony 15.7 26.3 0 VIEW', 'O vex 9 25 0 0.6', 'O greg 12 26.5 1.9 0.2'],
  control: ['O mochi 16.1 5.7 4.6 VIEW', 'O vex 20.6 14.7 6.7 -2.2', 'O tony 13 18.2 1.28 -1.2'],
};
out.push(...(owls[view] ?? []), 'P aurum 17.5 14.8 0.75 0.6');
if (view === 'board') {
  out.length = 0;
  B(-10, -10, -0.2, 20, 10, 0, 'concrete', WORN);
  const row = [['concrete', WORN], ['wall', '#5b6770'], ['steel', STEEL], ['yellow', YEL], ['hazard', YEL], ['container', '#7c2f2c'], ['container', '#33536b'], ['belt', '#1d2023'], ['card', '#a57c4f'], ['wood', '#8a6d49'], ['grate', STEEL]] as const;
  row.forEach(([m, c], i) => B(i * 1.25, -0.5, 0, i * 1.25 + 1.05, 0.5, 1.7, m, c));
  B(-6, -4, 7, 4, -1, 7.05, 'light', '#a9c4de', 5); B(9, 1, 6, 12, 3.5, 6.05, 'light', WARM, 16); B(2, 3, 6, 5, 5, 6.05, 'light', WARM, 9);
}
writeFileSync(process.argv[3]!, out.join('\n') + '\n');
console.log(view, out.length, 'pieces', sky);
