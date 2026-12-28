/**
 * Draws a map that is in the game: a plan of each height, two sections, and what `npm run ffa` counted on top of them. It reads the
 * same layout the server does, so a plan cannot disagree with the place.
 *   npx tsx scripts/ffa/plans.ts deadletter docs/dead-letter [bench.json ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { MAPS, type MapId } from '../../src/shared/sim/chaos/maps.ts';
import type { Placed } from '../../src/shared/sim/chaos/things.ts';

const [id = 'deadletter', to = 'docs/dead-letter', ...files] = process.argv.slice(2);
const map = MAPS[id as MapId];
const { w: W, d: D, layout } = map;
const { pads, food, feast } = map;
const [U, G, WELL, F, S, M, C] = [0, 0.9, 0.95, 1.9, 2.18, 5.5, 7.6];

const INK = '#eef3f2', DIM = '#9fb0ba', NIGHT = '#121b29', AMBER = '#f0b23a', HEAL = '#6fe0a4', GUN = '#7fd0e2', RED = '#ff7a6e';
const n = (v: number) => +v.toFixed(2);
const rect = (x: number, y: number, X: number, Y: number, fill: string, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(X - x)}" height="${n(Y - y)}" fill="${fill}" ${more}/>`;
const text = (x: number, y: number, s: string, size = 0.8, fill = INK, more = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" ${more}>${s}</text>`;
const halo = `paint-order="stroke" stroke="${NIGHT}" stroke-width=".24" stroke-linejoin="round"`;
const page = (w: number, h: number, body: string, label: string, x = -0.6, y = -0.6) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${n(w)} ${n(h)}" role="img" aria-label="${label}" font-family="system-ui, sans-serif" font-weight="600">
<defs><pattern id="st" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6d7f8c"/><path d="M0 0H.5" stroke="${NIGHT}" stroke-width=".12"/></pattern><pattern id="sv" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6d7f8c"/><path d="M0 0V.5" stroke="${NIGHT}" stroke-width=".12"/></pattern></defs>
${body}</svg>\n`;
type Part = { p: Placed; x: number; y: number; X: number; Y: number; z: number; t: number };
const parts: Part[] = layout.filter((p) => p.size && p.look !== 'pad' && p.look !== 'med' && !p.path?.loop).map((p) => { const { w, d, h } = p.size!; return { p, x: p.x - w / 2, y: p.y - d / 2, X: p.x + w / 2, Y: p.y + d / 2, z: p.z ?? 0, t: (p.z ?? 0) + h }; });

/** What counts as each height: the floors that belong to it, and how high up it is cut through. */
const LEVELS = [
  { name: 'Low: the Well, the trenches and the yard', lo: -0.1, hi: 1.4, cut: 1.7, fill: '#3d4f5e' },
  { name: 'The main floor and the sorter', lo: 1.6, hi: 3, cut: 3.3, fill: '#4b5a66' },
  { name: 'Upstairs', lo: 5, hi: 6, cut: 6.6, fill: '#5d707f' },
  { name: 'The crane walk', lo: 7, hi: 8.4, cut: 9, fill: '#6b7f8e' },
] as const;
const at = (z: number) => (z < 1.5 ? 0 : z < 4.5 ? 1 : z < 7 ? 2 : 3);
const NAMES: ReadonlyArray<readonly [number, string, number, number, number?]> = [
  [0, 'THE WELL', 14.9, 13.2, 0.7], [0, 'WEST TRENCH', 7.6, 12.9, 0.62], [0, 'EAST TRENCH', 25.8, 12.9, 0.62], [0, 'SOUTH TRENCH', 17.5, 19.6, 0.55], [0, 'YARD', 13.9, 28, 0.85], [0, 'ramp up', 32.2, 22.5, 0.55],
  [1, 'LOCKERS', 4, 7, 0.75], [1, 'HAND SORTING', 14.4, 6.2, 0.75], [1, 'CUSTOMS', 26, 6.6, 0.9], [1, 'WORKSHOP', 5.4, 17.8, 0.62], [1, 'SORTING HALL', 17.5, 21.6, 0.95], [1, 'PLANT', 30.9, 15.5, 0.8], [1, 'scanner', 16.7, 9.5, 0.55], [1, 'lift', 14.75, 1.8, 0.6], [1, 'overflow, out', 30.6, 10.2, 0.5], [1, 'trailer', 5.5, 24.8, 0.55], [1, 'trailer', 22, 24.7, 0.55],
  [2, 'BREAK ROOM', 5.4, 1.2, 0.8], [2, 'hole down', 4.15, 4.5, 0.5], [2, 'CONTROL', 17.4, 3.9, 1], [2, 'WEST GALLERY', 5.9, 16.2, 0.62], [2, 'EAST GALLERY', 26.8, 11.6, 0.62], [2, 'lift', 14.75, 1.8, 0.6],
  [3, 'CRANE WALK', 16.4, 13.2, 0.8], [3, 'load', 17.5, 15.45, 0.6],
];
const LEVERS = layout.filter((p) => p.kind === 'lever');
const cross = (x: number, y: number, r: number) => `<path d="M${n(x - r / 3)} ${n(y - r)}h${n((2 * r) / 3)}v${n((2 * r) / 3)}h${n((2 * r) / 3)}v${n((2 * r) / 3)}h${n((-2 * r) / 3)}v${n((2 * r) / 3)}h${n((-2 * r) / 3)}v${n((-2 * r) / 3)}h${n((-2 * r) / 3)}v${n((-2 * r) / 3)}h${n((2 * r) / 3)}Z" fill="${HEAL}" stroke="${NIGHT}" stroke-width=".1"/>`;
function shapes(l: number, line = false): string {
  const L = LEVELS[l]!;
  let o = '';
  if (!line) {
    o += rect(0, 0, W, D, '#1a2430');
    for (const b of parts) if (b.t < L.lo && b.t > 0.4 && !b.p.slope) o += rect(b.x, b.y, b.X, b.Y, b.t > 1.6 ? '#263543' : '#1f2b38');
    if (l === 0) o += rect(3, 13.6, 27.6, 16, LEVELS[0].fill) + rect(16.2, 15.6, 18.8, 24, LEVELS[0].fill);
    for (const b of parts) if (!b.p.slope && b.t >= L.lo && b.t <= L.hi && b.p.look !== 'belt') o += rect(b.x, b.y, b.X, b.Y, l === 0 && b.t > 0.4 ? '#4a5e6e' : L.fill);
  }
  for (const b of parts) if (b.p.look === 'belt' && at(b.t) === l) {
    o += rect(b.x, b.y, b.X, b.Y, line ? 'none' : '#1c2025', `stroke="${AMBER}" stroke-width=".1"`);
    const v = b.p.belt!, X = !!v.x, k = Math.sign(v.x || v.y);
    if (!line) for (let c = (X ? b.x : b.y) + 0.9; c < (X ? b.X : b.Y) - 0.4; c += 1.6) { const q = X ? (b.y + b.Y) / 2 : (b.x + b.X) / 2; o += `<path d="M${X ? `${n(c - 0.25 * k)} ${n(q - 0.4)}L${n(c + 0.2 * k)} ${n(q)}L${n(c - 0.25 * k)} ${n(q + 0.4)}` : `${n(q - 0.4)} ${n(c - 0.25 * k)}L${n(q)} ${n(c + 0.2 * k)}L${n(q + 0.4)} ${n(c - 0.25 * k)}`}" fill="none" stroke="${AMBER}" stroke-width=".16"/>`; }
  }
  for (const b of parts) if (b.p.slope) {
    // A ramp is as low as one end and as high as the other, and is drawn on both.
    const { x: sx, y: sy } = b.p.slope, X = !!sx, k = Math.sign(sx || sy), rise = Math.abs(sx || sy) * (X ? b.X - b.x : b.Y - b.y);
    const lo = b.z, hi = lo + rise;
    if (at(lo) !== l && at(hi) !== l) continue;
    o += rect(b.x, b.y, b.X, b.Y, line ? 'none' : X ? 'url(#sv)' : 'url(#st)', 'stroke="#c4d0d6" stroke-width=".07"');
    const [cx, cy, r] = [(b.x + b.X) / 2, (b.y + b.Y) / 2, Math.min(0.9, (X ? b.X - b.x : b.Y - b.y) / 2 - 0.15)];
    if (!line) o += X ? `<path d="M${n(cx - r * k)} ${n(cy)}H${n(cx + r * k)}m${n(-0.35 * k)} -.35l${n(0.35 * k)} .35l${n(-0.35 * k)} .35" fill="none" stroke="${INK}" stroke-width=".13"/>` : `<path d="M${n(cx)} ${n(cy - r * k)}V${n(cy + r * k)}m-.35 ${n(-0.35 * k)}l.35 ${n(0.35 * k)}l.35 ${n(-0.35 * k)}" fill="none" stroke="${INK}" stroke-width=".13"/>`;
  }
  for (const b of parts) {
    if (b.p.slope || b.p.look === 'belt' || b.p.kind === 'lift') continue;
    if (b.z > L.cut || b.t < L.hi + 0.15) { if (l >= 1 && b.t > L.hi && b.t < L.cut && b.z >= L.lo && b.z < L.cut) o += rect(b.x, b.y, b.X, b.Y, '#c79a5b', `stroke="${NIGHT}" stroke-width=".06"`); continue; }
    if (b.t < L.cut && b.z < L.lo) continue;
    if (l === 0 && b.t < 2.2 && b.z < 0.1) continue; // The main floor, seen from the side.
    const thin = Math.min(b.X - b.x, b.Y - b.y) <= 0.5;
    o += b.p.look === 'glass' ? rect(b.x, b.y, b.X, b.Y, '#bfe9f2') : rect(b.x, b.y, b.X, b.Y, thin ? '#d5dee2' : '#c79a5b', `stroke="${NIGHT}" stroke-width=".05"`);
  }
  if (l === 1 || l === 2) o += rect(13.6, 0.65, 15.9, 2.95, line ? 'none' : '#1c2025', `stroke="${GUN}" stroke-width=".12" stroke-dasharray=".3 .2"`);
  if (l === 3) o += rect(16.6, 14.55, 18.4, 16.35, 'none', `stroke="${RED}" stroke-width=".14" stroke-dasharray=".3 .2"`);
  o += rect(0, 0, W, D, 'none', 'stroke="#d5dee2" stroke-width=".16"');
  if (l === 0) o += `<path d="M28.4 28.85H31" stroke="${RED}" stroke-width=".5"/>` + (line ? '' : text(26.6, 28.1, 'gap, out', 0.55, RED, halo));
  if (l === 1) o += `<path d="M33.85 10.6V12.4" stroke="${RED}" stroke-width=".5"/>`;
  return o;
}
function plan(l: number): string {
  let o = rect(-0.6, -0.6, W + 0.6, D + 0.6, NIGHT) + shapes(l);
  for (const [k, t, x, y, z = 1] of NAMES) if (k === l) o += text(x, y, t, z, INK, halo + (t.includes('GALLERY') ? ` transform="rotate(-90 ${x} ${y})"` : ''));
  if (l === 1) layout.filter((p) => p.path?.loop).forEach((_, i) => { const [x, y] = [[13.5, 11.5], [20.9, 11.5], [23.5, 15.2], [17.9, 18.5], [11.5, 16.6]][i % 5]!; o += rect(x! - 0.6, y! - 0.6, x! + 0.6, y! + 0.6, '#c9a06a', `stroke="${NIGHT}" stroke-width=".08"`); });
  for (const p of LEVERS) if (at(p.z ?? 0) === l) o += `<rect x="${n(p.x - 0.42)}" y="${n(p.y - 0.42)}" width=".84" height=".84" rx=".2" fill="${RED}" stroke="${NIGHT}" stroke-width=".1"/>` + text(p.x, p.y + 0.03, p.pulls === 'load' ? 'L' : 'S', 0.6, NIGHT);
  map.spawns.forEach(([x, y, z = 0], i) => { if (at(z) === l) o += `<circle cx="${x}" cy="${y}" r=".46" fill="${INK}"/>` + text(x, y + 0.02, `${i + 1}`, 0.55, NIGHT); });
  pads.forEach(([x, y, z = 0], i) => { if (at(z) === l) o += i ? `<path d="M${x} ${n(y - 0.85)}L${n(x + 0.85)} ${y}L${x} ${n(y + 0.85)}L${n(x - 0.85)} ${y}Z" fill="${GUN}" stroke="${NIGHT}" stroke-width=".1"/>` + text(x, y + 0.03, `W${i}`, 0.58, NIGHT) : `<path d="${Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.5 : 1.15; return `${k ? 'L' : 'M'}${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`; }).join('')}Z" fill="${AMBER}" stroke="${NIGHT}" stroke-width=".1"/>`; });
  for (const [x, y, z = 0] of food) if (at(z) === l) o += cross(x, y, 0.72);
  if (feast && at(feast[2] ?? 0) === l) o += `<circle cx="${feast[0]}" cy="${feast[1]}" r="1.25" fill="none" stroke="${HEAL}" stroke-width=".16"/>` + cross(feast[0], feast[1], 0.9);
  return o;
}
LEVELS.forEach((l, i) => writeFileSync(`${to}/plan-${i}.svg`, page(W + 1.2, D + 1.2, plan(i), `Floor plan. ${l.name}`)));

/* ---------- sections ---------- */
function section(axis: 'x' | 'y', cut: number, label: string, notes: ReadonlyArray<readonly [number, number, string, number?]>, owls: ReadonlyArray<readonly [number, number]>): string {
  const long = axis === 'x' ? D : W, top = 13.2, y = (z: number) => n(top - z);
  let o = rect(-1.2, -1.4, long + 1.6, top + 2.2, NIGHT) + rect(-1.2, top, long + 1.6, top + 2.2, '#26323d');
  for (const b of [...parts].sort((a, c) => a.z - c.z)) {
    const [a, A, q, Q] = axis === 'x' ? [b.y, b.Y, b.x, b.X] : [b.x, b.X, b.y, b.Y];
    if (cut < q || cut > Q) continue;
    if (b.p.slope) {
      const k = axis === 'x' ? b.p.slope.y : b.p.slope.x, side = axis === 'x' ? b.p.slope.x : b.p.slope.y;
      const z0 = b.t + side * (cut - q), z1 = z0 + k * (A - a);
      o += `<path d="M${n(a)} ${y(z0)}L${n(A)} ${y(z1)}L${n(A)} ${y(Math.max(0, z1 - 0.3))}L${n(a)} ${y(Math.max(0, z0 - 0.3))}Z" fill="#8fa3b0"/>`;
      continue;
    }
    const fill = b.p.look === 'belt' ? AMBER : b.p.look === 'glass' ? '#bfe9f2' : b.p.kind === 'lift' ? GUN : b.z < 0.1 ? '#5b6872' : b.t - b.z > 1.4 && Math.min(b.X - b.x, b.Y - b.y) > 0.5 ? '#a07a45' : '#c4d0d6';
    o += rect(a, top - b.t, A, top - b.z, fill);
  }
  const load = axis === 'x' ? 15.45 : 17.5;
  o += `<path d="M${load} 0V${y(C)}" stroke="${DIM}" stroke-width=".08"/>` + rect(load - 0.9, top - C, load + 0.9, top - C + 1.95, '#a07a45', `stroke="${RED}" stroke-width=".12"`);
  for (const [x, z] of owls) o += `<ellipse cx="${x}" cy="${y(z + 0.9)}" rx=".42" ry=".9" fill="${INK}"/><rect x="${n(x - 0.4)}" y="${y(z + 1.3)}" width=".8" height="1.3" fill="none" stroke="${RED}" stroke-width=".09"/>`;
  for (const [z, t] of [[U, 'Trench 0'], [G, 'Yard 0.9'], [F, 'Floor 1.9'], [M, 'Upstairs 5.5'], [C, 'Crane 7.6']] as const) o += `<path d="M${long + 0.2} ${y(z)}h.7" stroke="${DIM}" stroke-width=".07"/>` + text(long + 1.1, top - z, t, 0.85, DIM, 'style="text-anchor:start"');
  for (const [x, z, t, s = 1] of notes) o += text(x, top - z, t, s, INK, halo);
  return page(long + 7.8, top + 3.2, o, label, -1, -1);
}
writeFileSync(`${to}/section-ns.svg`, section('x', 17.5, 'Section from north to south through the middle', [[3, 8.4, 'Control'], [3.6, 4.4, 'Hand sorting'], [11.4, 6, 'Scanner', 0.8], [20.4, 9.4, 'Sorting hall'], [14.7, -0.8, 'The Well'], [20.4, -0.8, 'South trench'], [26.8, -0.8, 'Yard'], [11.6, 8.5, 'Crane', 0.8], [15.5, 9, 'Load', 0.8]], [[5.4, M], [14.6, WELL], [13.4, C], [20.6, U], [26.6, G]]));
writeFileSync(`${to}/section-ew.svg`, section('y', 14.8, 'Section from west to east through the middle', [[2.4, 9.4, 'Workshop'], [20.8, 9.6, 'Sorting hall'], [31, 9.4, 'Plant'], [17.5, -0.8, 'The Well'], [7, -0.8, 'West trench'], [25.6, -0.8, 'East trench'], [6, 6.6, 'Gallery', 0.8], [26.8, 6.6, 'Gallery', 0.8], [15.3, 8.4, 'Load', 0.8]], [[8, U], [14.8, WELL], [31, F]]));

/* ---------- what was counted ---------- */
interface Bench { players: number; rounds: number; cell: number; cols: number; rows: number; heat: Record<'stay' | 'died' | 'shot', number[][]>; maps: Record<string, Record<string, number>> }
// One hue, light where there is most, on the dark plan.
const STEPS = ['#1d3a4d', '#235a73', '#2c7f9c', '#4aa6c0', '#86cbdb', '#d2f0f5'];
if (files.length) {
  const all = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as Bench);
  const { cols, rows, cell } = all[0]!;
  const sum = (k: 'stay' | 'died' | 'shot', l: number) => Array.from({ length: cols * rows }, (_, i) => all.reduce((t, b) => t + (b.heat[k][l]![i] ?? 0), 0));
  const soft = (g: number[]) => g.map((_, i) => { const [x, y] = [i % cols, Math.floor(i / cols)]; let t = 0, m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const [X, Y] = [x + a, y + b]; if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue; const k = a && b ? 0.5 : a || b ? 0.75 : 1.5; t += g[Y * cols + X]! * k; m += k; } return t / m; });
  const LEVEL = [[0, 1], [2], [3]] as const, TITLE = ['The ground, the Well and the trenches', 'Upstairs', 'The crane walk'];
  const under = (l: number) => LEVEL[l]!.map((k) => shapes(k, true)).join('').replace(/fill="#(d5dee2|c79a5b|bfe9f2)"/g, 'fill="#8fa3b0"');
  const sheet = (l: number, body: string, label: string) => page(W + 1.2, D + 1.2, rect(-0.6, -0.6, W + 0.6, D + 0.6, NIGHT) + body, `${label}. ${TITLE[l]}`);
  /** One rectangle for each run of the same shade, so that a picture is tens of kilobytes and not hundreds. */
  const paint = (g: number[], top: number, steps: readonly string[]): string => {
    const shade = (i: number) => (g[i]! < top * 0.02 ? -1 : Math.min(5, Math.floor((g[i]! / top) ** 0.7 * 6)));
    let o = '';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols;) {
      const c = shade(y * cols + x), from = x;
      while (x < cols && shade(y * cols + x) === c) x++;
      if (c >= 0) o += rect(from * cell, y * cell, x * cell + 0.02, y * cell + cell + 0.02, steps[c]!);
    }
    return o;
  };
  const most = (k: 'stay' | 'shot') => { const all = [0, 1, 2].flatMap((l) => soft(sum(k, l))).filter((v) => v > 0).sort((a, b) => a - b); return all[Math.floor(all.length * 0.985)]!; };
  const WARM = ['#3a2f2a', '#5c4429', '#85602a', '#b4822e', '#dcab4d', '#f6dc9b'];
  for (let l = 0; l < 3; l++) {
    writeFileSync(`${to}/moves-${l}.svg`, sheet(l, paint(soft(sum('stay', l)), most('stay'), STEPS) + `<g opacity=".5">${under(l)}</g>`, 'Where hunting computer players spent their time'));
    const out = sum('died', l).map((v, i) => (v ? `<circle cx="${n((i % cols + 0.5) * cell)}" cy="${n((Math.floor(i / cols) + 0.5) * cell)}" r="${n(0.14 + 0.1 * Math.sqrt(v))}" fill="${RED}"/>` : '')).join('');
    writeFileSync(`${to}/fights-${l}.svg`, sheet(l, paint(soft(sum('shot', l)), most('shot'), WARM) + `<g opacity=".5">${under(l)}</g><g stroke="${NIGHT}" stroke-width=".08">${out}</g>`, 'Where people were standing when they hit somebody, and red dots where somebody went out'));
  }
  // Every place to start, and how often each was used.
  const count = (k: 'startsAt' | 'backsAt') => { const t = map.spawns.map((_, i) => all.reduce((a, b) => a + (b.maps[k]?.[i] ?? b.maps[k]?.[String(i)] ?? 0), 0)); const s = t.reduce((a, b) => a + b, 0) || 1; return t.map((v) => (100 * v) / s); };
  const [first, back] = [count('startsAt'), count('backsAt')], fair = 100 / map.spawns.length;
  let o = rect(-0.6, -0.6, W + 0.6, D + 0.6, NIGHT) + `<g opacity=".45">${under(0)}</g>`;
  map.spawns.forEach(([x, y, z = 0], i) => { const up = z > 4; o += `<circle cx="${x}" cy="${y}" r="${n(0.75 * Math.sqrt(first[i]! / fair))}" fill="none" stroke="${INK}" stroke-width=".14"/><circle cx="${x}" cy="${y}" r="${n(0.75 * Math.sqrt(back[i]! / fair))}" fill="${up ? AMBER : GUN}" fill-opacity=".75"/>` + text(x, y + 1.45, `${Math.round(first[i]!)} / ${Math.round(back[i]!)}%`, 0.6, INK, halo); });
  writeFileSync(`${to}/starts.svg`, page(W + 1.2, D + 1.2, o, 'How often each starting place was used: rings for the opening, solid for coming back. Amber is upstairs'));
}
console.log('drawn', to);
