/**
 * Draws the studies: a floor plan for each height, two sections, the routes, and what was measured on top of them. From the same
 * numbers the measuring uses, so a picture cannot disagree with a plan.
 *   npx tsx scripts/study/draw.ts docs/dead-letter [folder with the json from measure.ts]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { C, F, M, S, study } from './deadletter.ts';
import { study as kit } from './kitfix.ts';
import { study as loop } from './loop.ts';
import { study as cross } from './crossdock.ts';
import { study as stack } from './stack.ts';
import type { Placed } from '../../src/shared/sim/chaos/things.ts';
import type { Study } from './types.ts';

const [to = 'docs/dead-letter', data = '/tmp/st'] = process.argv.slice(2);
const INK = '#eef3f2', DIM = '#9fb0ba', NIGHT = '#121b29', AMBER = '#f0b23a', HEAL = '#6fe0a4', GUN = '#7fd0e2', RED = '#ff7a6e';
const n = (v: number) => +v.toFixed(2);
const rect = (x: number, y: number, X: number, Y: number, fill: string, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(X - x)}" height="${n(Y - y)}" fill="${fill}" ${more}/>`;
const text = (x: number, y: number, s: string, size = 0.8, fill = INK, more = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" ${more}>${s}</text>`;
const halo = `paint-order="stroke" stroke="${NIGHT}" stroke-width=".22" stroke-linejoin="round"`;
const page = (w: number, h: number, body: string, label: string, x = -0.6, y = -0.6) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${n(w)} ${n(h)}" role="img" aria-label="${label}" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="600">
<defs><pattern id="st" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6d7f8c"/><path d="M0 0H.5" stroke="${NIGHT}" stroke-width=".12"/></pattern><pattern id="sv" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6d7f8c"/><path d="M0 0V.5" stroke="${NIGHT}" stroke-width=".12"/></pattern><marker id="a" viewBox="0 0 6 6" refX="4.5" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="${INK}"/></marker></defs>
${body}</svg>\n`;
const box = (p: Placed) => { const { w, d, h } = p.size!; return { x: p.x - w / 2, y: p.y - d / 2, X: p.x + w / 2, Y: p.y + d / 2, z: p.z ?? 0, t: (p.z ?? 0) + h }; };

/* ---------- a plan ---------- */
type Marks = { pads?: boolean; spawns?: boolean; names?: boolean; rings?: boolean };
const NAMES: ReadonlyArray<readonly [number, string, number, number, number?]> = [
  [0, 'THE WELL', 17.5, 16.35, 0.75], [0, 'YARD', 9.2, 28.05], [0, 'WORKSHOP PIT', 6.6, 14.8, 0.7], [0, 'Trailer 1', 5.5, 24.8, 0.62], [0, 'Trailer 2', 22, 26, 0.62], [0, '|SOUTH TRENCH', 17.5, 20.6, 0.72],
  [1, 'LOCKERS', 4.9, 5.4, 0.9], [1, 'HAND SORTING', 13.4, 6.3], [1, 'CUSTOMS', 25.3, 3.6], [1, 'WORKSHOP', 5.25, 17.3, 0.8], [1, 'SORTING HALL', 12.6, 19.75, 0.85], [1, 'PLANT', 31, 9.4], [1, 'Scanner', 16.7, 9.55, 0.72],
  [2, 'BREAK ROOM', 4.6, 5.45, 0.85], [2, 'CONTROL', 15.2, 5.6], [2, '|WEST GALLERY', 5.2, 15.6, 0.8], [2, '|EAST GALLERY', 27.8, 11.4, 0.8],
  [3, 'CRANE', 12, 14.75],
];
const LEVELS = [
  { z: 0, name: 'Yard, Well and trenches', fill: '#33424f' }, { z: F, name: 'Main floor and sorter', fill: '#4b5a66' }, { z: M, name: 'Upstairs', fill: '#5d707f' }, { z: C, name: 'Crane', fill: '#8a6d24' },
] as const;
const level = (z: number) => (z < 0.6 ? 0 : z < 3 ? 1 : z < 5.6 ? 2 : 3);
function plan(s: Study, at: number, m: Marks = { pads: true, spawns: true, names: true, rings: true }, over = ''): string {
  const { w, d, layout, pads, food, feast, spawns } = s.map;
  let o = rect(-0.6, -0.6, w + 0.6, d + 0.6, NIGHT);
  const parts = layout.filter((p) => p.size && p.look !== 'pad' && p.look !== 'med').map((p) => ({ p, ...box(p) }));
  const L = LEVELS[at]!;
  // What is under it, faintly, so that a room upstairs can be placed.
  if (at > 0) { o += rect(0, 0, w, d, '#1a2634'); for (const b of parts) if (!b.p.slope && b.t < L.z - 0.4 && b.p.look !== 'stone' && b.t > F + 1) o += rect(b.x, b.y, b.X, b.Y, '#22313f'); if (at > 1) o += rect(12.5, 12.5, 22.5, 17, '#111923') + rect(10.5, 10.5, 24.5, 19, 'none', 'stroke="#3a4a57" stroke-width=".08"'); }
  else o += rect(0, 0, w, d, L.fill);
  if (at === 0) for (const b of parts) if (b.p.look === 'stone') o += rect(b.x, b.y, b.X, b.Y, b.y >= 24 ? '#4b5a66' : '#1a2634');
  if (at === 1) for (const b of parts) if (b.p.look === 'stone') o += rect(b.x, b.y, b.X + 0.02, b.Y + 0.02, L.fill);
  if (at > 1) for (const b of parts) if (!b.p.slope && Math.abs(b.t - L.z) < 0.05 && b.p.look !== 'stone' && b.p.look !== 'belt') o += rect(b.x, b.y, b.X, b.Y, L.fill, at === 3 ? `stroke="${AMBER}" stroke-width=".1"` : 'stroke="#8fa3b0" stroke-width=".08"');
  // Belts, with the way they run.
  if (at === 1) for (const b of parts) if (b.p.look === 'belt') { o += rect(b.x, b.y, b.X, b.Y, '#1c2025', `stroke="${AMBER}" stroke-width=".1"`); const v = b.p.belt!, k = Math.sign(v.x || v.y), X = !!v.x; for (let i = 0; i < Math.floor((X ? b.X - b.x : b.Y - b.y) / 1.6); i++) { const c = (X ? b.x : b.y) + 0.9 + i * 1.6, q = X ? (b.y + b.Y) / 2 : (b.x + b.X) / 2; o += `<path d="M${X ? `${n(c - 0.25 * k)} ${n(q - 0.4)}L${n(c + 0.25 * k)} ${n(q)}L${n(c - 0.25 * k)} ${n(q + 0.4)}` : `${n(q - 0.4)} ${n(c - 0.25 * k)}L${n(q)} ${n(c + 0.25 * k)}L${n(q + 0.4)} ${n(c - 0.25 * k)}`}" fill="none" stroke="${AMBER}" stroke-width=".16"/>`; } }
  // Slopes that start or end here.
  for (const b of parts) if (b.p.slope) { const X = !!b.p.slope.x, k = Math.sign(b.p.slope.x || b.p.slope.y), lo = b.z, hi = lo + Math.abs(b.p.slope.x || b.p.slope.y) * (X ? b.X - b.x : b.Y - b.y); if (level(lo) !== at && level(hi) !== at) continue; o += rect(b.x, b.y, b.X, b.Y, X ? 'url(#sv)' : 'url(#st)', 'stroke="#c4d0d6" stroke-width=".08"'); const [cx, cy] = [(b.x + b.X) / 2, (b.y + b.Y) / 2], r = (X ? b.X - b.x : b.Y - b.y) * 0.32; o += `<path d="M${n(cx - (X ? r * k : 0))} ${n(cy - (X ? 0 : r * k))}L${n(cx + (X ? r * k : 0))} ${n(cy + (X ? 0 : r * k))}" stroke="${INK}" stroke-width=".2" marker-end="url(#a)"/>`; }
  // Walls, cover and glass standing on this floor.
  for (const b of parts) {
    if (b.p.slope || b.p.look === 'stone' || b.p.look === 'belt') continue;
    const tall = b.t - L.z;
    if (b.p.look === 'glass' && b.t - b.z > 1 && level(b.z + 0.5) === at) { o += rect(b.x, b.y, b.X, b.Y, '#bfe9f2', 'stroke="#bfe9f2" stroke-width=".06"'); continue; }
    if (b.p.look === 'bridge' || b.z > L.z + 1 || tall < 0.5) continue;
    if (at === 0 && b.y < 23.9 && b.p.look !== 'container') continue;
    if (at === 0 && b.p.look === 'container' && b.y < 23.9 && b.z > 0.5) continue;
    if (at === 1 && b.z < 0.5 && b.p.look === 'container') continue;
    if (at === 0 && b.p.look === 'container' && b.z > 0.5 && b.y < 24) continue;
    if (at > 1 && b.z < L.z - 0.3 && b.t < 9) continue;
    if (at > 1 && b.z < L.z - 0.3) { o += rect(b.x, b.y, b.X, b.Y, '#33424f'); continue; }
    o += b.p.look === 'wall' ? rect(b.x, b.y, b.X, b.Y, '#d5dee2') : rect(b.x, b.y, b.X, b.Y, tall > 1.6 ? '#a4b2ba' : '#c79a5b', `stroke="${NIGHT}" stroke-width=".06"`);
  }
  o += rect(0, 0, w, d, 'none', 'stroke="#d5dee2" stroke-width=".18"');
  if (at === 0) o += `<path d="M28.4 29H31" stroke="${RED}" stroke-width=".5"/>` + text(29.7, 28.25, 'gap', 0.62, RED, halo);
  if (at === 1) o += `<path d="M34 10.6V12.4" stroke="${RED}" stroke-width=".5"/>` + text(31.2, 12.95, 'overflow, out', 0.6, RED, halo);
  o += over;
  if (m.names) for (const [l, t, x, y, z = 1] of NAMES) if (l === at) o += text(x, y, t.replace('|', ''), z, INK, halo + (t[0] === '|' ? ` transform="rotate(-90 ${x} ${y})"` : ''));
  if (m.rings) for (const [x, y, z = 0] of (s as { rings?: Array<readonly [number, number, number?]> }).rings ?? []) if (level(z) === at) o += `<circle cx="${x}" cy="${y}" r="1.55" fill="none" stroke="${RED}" stroke-width=".12" stroke-dasharray=".4 .3"/>`;
  if (m.spawns) spawns.forEach(([x, y, z = 0], i) => { if (level(z) === at) o += `<circle cx="${x}" cy="${y}" r=".5" fill="${INK}"/>` + text(x, y + 0.02, `${i + 1}`, 0.62, NIGHT); });
  if (m.pads) {
    pads.forEach(([x, y, z = 0], i) => { if (level(z) === at) o += i ? `<path d="M${x} ${y - 0.95}L${x + 0.95} ${y}L${x} ${y + 0.95}L${x - 0.95} ${y}Z" fill="${GUN}" stroke="${NIGHT}" stroke-width=".1"/>` + text(x, y + 0.03, `W${i}`, 0.66, NIGHT) : `<circle cx="${x}" cy="${y}" r="1.15" fill="${AMBER}" stroke="${NIGHT}" stroke-width=".1"/>` + `<path d="${Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 0.34 : 0.8; return `${k ? 'L' : 'M'}${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`; }).join('')}Z" fill="${NIGHT}"/>`; });
    const cross = (x: number, y: number, r: number) => `<path d="M${n(x - r / 3)} ${n(y - r)}h${n((2 * r) / 3)}v${n((2 * r) / 3)}h${n((2 * r) / 3)}v${n((2 * r) / 3)}h${n((-2 * r) / 3)}v${n((2 * r) / 3)}h${n((-2 * r) / 3)}v${n((-2 * r) / 3)}h${n((-2 * r) / 3)}v${n((-2 * r) / 3)}h${n((2 * r) / 3)}Z" fill="${HEAL}" stroke="${NIGHT}" stroke-width=".1"/>`;
    food.forEach(([x, y, z = 0]) => { if (level(z) === at) o += cross(x, y, 0.75); });
    if (feast && level(feast[2] ?? 0) === at) o += `<circle cx="${feast[0]}" cy="${feast[1]}" r="1.35" fill="none" stroke="${HEAL}" stroke-width=".16"/>` + cross(feast[0], feast[1], 0.95);
  }
  return o;
}
const { w: W, d: D } = study.map;
LEVELS.forEach((l, i) => writeFileSync(`${to}/plan-${i}.svg`, page(W + 1.2, D + 1.2, plan(study, i), `Floor plan, ${l.name}, ${l.z} tiles up`)));

/* ---------- the ways round ---------- */
const way = (pts: string, c: string, more = '') => `<path d="${pts}" fill="none" stroke="${c}" stroke-width=".42" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
writeFileSync(`${to}/routes.svg`, page(W + 1.2, D + 1.2, `<g opacity=".5">${plan(study, 1, {})}</g>`
  + way('M3.4 5.6H31V17H29.6V23.3H26V22.9H3.4Z', GUN) + way('M9.2 9.2H25.8V20.2H9.2Z', AMBER)
  + way('M2.1 22.9V28H32.4V22', '#c9b8ff') + way('M4.8 14.8H27.4M17.5 17.2V27.6', RED, 'stroke-dasharray=".1 .8"')
  + way('M1.4 19.6V13.1H6V1.6H21.4V5.6M21.4 5.6H27.6V22.4M7.1 19V14.1H25.9V10.4', '#ffffff', 'stroke-dasharray=".9 .7" opacity=".9"')
  + [['Hall', 17.5, 9.2, AMBER], ['Rooms', 14.5, 5.6, GUN], ['Yard', 11, 28, '#c9b8ff'], ['Trenches', 17.5, 24.4, RED], ['Upstairs', 13, 1.6, '#ffffff'], ['Crane', 17.5, 14, '#ffffff']].map(([t, x, y, c]) => text(x as number, y as number, t as string, 0.95, c as string, halo.replace('.22', '.4'))).join(''), 'The five ways round the map'));

/* ---------- sections ---------- */
function section(axis: 'x' | 'y', cut: number, label: string, notes: ReadonlyArray<readonly [number, number, string, number?]>, owls: ReadonlyArray<readonly [number, number]>): string {
  const long = axis === 'x' ? D : W, top = 12.6, y = (z: number) => n(top - z);
  let o = rect(-1.2, -1.4, long + 1.6, top + 2.2, NIGHT) + rect(-1.2, top, long + 1.6, top + 2.2, '#26323d');
  for (const p of [...study.map.layout].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
    if (!p.size) continue;
    const b = box(p), [a, A, q, Q] = axis === 'x' ? [b.y, b.Y, b.x, b.X] : [b.x, b.X, b.y, b.Y];
    if (cut < q || cut > Q) continue;
    if (p.slope) { const k = axis === 'x' ? p.slope.y : p.slope.x, side = axis === 'x' ? p.slope.x : p.slope.y; if (!k) { const t = b.z + p.size.h + side * (cut - q); o += rect(a, top - t, A, top - t + 0.25, '#8fa3b0'); continue; } const z0 = b.z + p.size.h, z1 = z0 + k * (A - a); o += `<path d="M${n(a)} ${y(z0)}L${n(A)} ${y(z1)}L${n(A)} ${y(Math.max(0, z1 - 0.3))}L${n(a)} ${y(Math.max(0, z0 - 0.3))}Z" fill="#8fa3b0"/>`; continue; }
    const fill = p.look === 'stone' ? '#5b6872' : p.look === 'belt' ? AMBER : p.look === 'glass' ? '#bfe9f2' : p.look === 'pad' ? (b.x > 16 && b.x < 18 && b.y > 13 ? AMBER : GUN) : p.look === 'med' ? HEAL : p.look === 'bridge' ? (b.t > 5.5 ? AMBER : '#8fa3b0') : p.look === 'wall' ? '#c4d0d6' : '#a07a45';
    o += rect(a, top - b.t, A, top - b.z, fill);
  }
  o += rect(-0.2, top - 12.3, axis === 'x' ? 24.1 : 34.1, top - 12, '#c4d0d6') + rect(-0.3, top - 12.3, 0, top, '#c4d0d6');
  // An owl is 1.1 tall to the rules and up to 2 to look at. The camera is 4.3 behind it.
  for (const [x, z] of owls) o += `<ellipse cx="${x}" cy="${y(z + 0.85)}" rx=".42" ry=".85" fill="${INK}"/><rect x="${n(x - 0.4)}" y="${y(z + 1.1)}" width=".8" height="1.1" fill="none" stroke="${RED}" stroke-width=".09"/>`;
  for (const [z, t] of [[0, 'Yard 0'], [F, 'Floor 1'], [M, 'Upstairs 4.6'], [C, 'Crane 6.7']] as const) o += `<path d="M${long + 0.2} ${y(z)}h.7" stroke="${DIM}" stroke-width=".07"/>` + text(long + 1.1, top - z, t, 0.95, DIM, 'style="text-anchor:start"');
  for (const [x, z, t, s = 1.12] of notes) o += text(x, top - z, t, s, INK, halo);
  return page(long + 7.8, top + 3.2, o, label, -1, -1);
}
writeFileSync(`${to}/section-ns.svg`, section('x', 17.5, 'Section from north to south through the middle', [[2.6, 6.5, 'Control'], [3.6, 2.9, 'Hand sorting'], [11.5, 4.7, 'Scanner'], [14.7, 9.2, 'Sorting hall'], [14.6, -0.8, 'The Well'], [20.8, -0.8, 'South trench'], [26.8, -0.8, 'Yard'], [17.3, 6.6, 'Crane'], [26.6, 5, 'Rain']], [[5.4, M], [13.6, 0], [15, C], [21.8, 0], [26.6, 0]]));
writeFileSync(`${to}/section-ew.svg`, section('y', 14.8, 'Section from west to east through the middle', [[3, 10.4, 'Workshop'], [17.5, 9.4, 'Sorting hall'], [30.6, 10.4, 'Plant'], [17.5, -0.8, 'The Well'], [6.4, -0.8, 'Workshop pit'], [6, 5.4, 'West gallery', 0.9], [26.8, 5.4, 'East gallery', 0.9], [13.4, 7.3, 'Crane']], [[4.6, 0], [14.6, 0], [11.5, S], [20.4, C], [30, F]]));

/* ---------- small ones, to compare ---------- */
function thumb(s: Study): string {
  const { w, d } = s.map; let o = rect(0, 0, w, d, '#2b3945');
  const parts = s.map.layout.filter((p) => p.size).map((p) => ({ p, ...box(p) })).sort((a, b) => a.t - b.t);
  for (const b of parts) { const z = b.t; if (b.p.look === 'pad' || b.p.look === 'med') continue;
    const fill = b.p.look === 'belt' ? '#1c2025' : b.p.look === 'wall' ? '#c4d0d6' : b.p.slope ? '#8fa3b0' : b.p.look === 'glass' ? '#bfe9f2' : b.p.look === 'container' ? '#a07a45' : z > 5.5 ? '#c08f2c' : z > 2.4 ? '#6f8493' : '#4b5a66';
    if (b.p.look === 'wall' && b.t > 9 && b.z > 4) continue;
    o += rect(b.x, b.y, b.X, b.Y, fill, b.p.look === 'belt' ? `stroke="${AMBER}" stroke-width=".18"` : z > 2.4 && !b.p.slope ? 'opacity=".82"' : ''); }
  s.map.pads.forEach(([x, y], i) => (o += `<circle cx="${x}" cy="${y}" r="${i ? 0.9 : 1.4}" fill="${i ? GUN : AMBER}" stroke="${NIGHT}" stroke-width=".25"/>`));
  for (const [x, y] of [...s.map.food, s.map.feast!]) o += `<path d="M${x - 0.9} ${y}h1.8M${x} ${y - 0.9}v1.8" stroke="${HEAL}" stroke-width=".7"/>`;
  return o;
}
for (const [id, s] of [['kit', kit], ['a', loop], ['b', cross], ['c', stack], ['d', study]] as const) writeFileSync(`${to}/concept-${id}.svg`, page(s.map.w + 1.2, s.map.d + 1.2, thumb(s), s.map.name));

/* ---------- what was measured ---------- */
// One hue, light where there is most of it, on the dark plan. Checked against the surface below it.
const STEPS = ['#1d3a4d', '#235a73', '#2c7f9c', '#4aa6c0', '#86cbdb', '#d2f0f5'];
const step = (k: number) => STEPS[Math.max(0, Math.min(5, Math.floor(k * 6)))]!;
const file = `${data}/fin.json`;
if (existsSync(file)) {
  const j = JSON.parse(readFileSync(file, 'utf8')) as { sight: { points: number[][] }; camera: { points: number[][] }; heat: { time: Record<string, number>; death: number[][]; kill: number[][] } };
  const bare = { pads: false, spawns: false, names: false, rings: false };
  const cells = (pts: number[][], at: number, val: (p: number[]) => number) => pts.filter((p) => (p[2]! < 0.6 ? at === 0 || at === 1 : level(p[2]!) === at)).map((p) => rect(p[0]! - 0.96, p[1]! - 0.96, p[0]! + 0.96, p[1]! + 0.96, step(val(p)))).join('');
  const lines = (at: number) => plan(study, at, bare).replace(/<rect[^>]*fill="(#4b5a66|#1a2634|#33424f|#5d707f|#22313f|#111923|#1c2025|url\(#s[tv]\))"[^>]*\/>/g, '');
  const over = (at: number, body: string) => `${rect(-0.6, -0.6, W + 0.6, D + 0.6, NIGHT)}${body}<g opacity=".55">${lines(at).replace(/^<rect[^>]*\/>/, '')}</g>`;
  for (const at of [1, 2]) {
    writeFileSync(`${to}/sight-${at}.svg`, page(W + 1.2, D + 1.2, over(at, cells(j.sight.points, at, (p) => p[3]! / 0.5)), 'How much of the map can be seen from each place'));
    writeFileSync(`${to}/camera-${at}.svg`, page(W + 1.2, D + 1.2, over(at, cells(j.camera.points, at, (p) => p[3]! / 4.31)), 'How much room the camera has in each place'));
  }
  const most = Object.values(j.heat.time).sort((a, b) => b - a)[Math.floor(Object.keys(j.heat.time).length * 0.04)]!;
  const time = Object.entries(j.heat.time).filter(([k]) => !k.endsWith(',2') && !k.endsWith(',1')).map(([k, v]) => { const [x, y] = k.split(',').map(Number); return rect(x!, y!, x! + 1.02, y! + 1.02, step(Math.sqrt(v / most))); }).join('');
  writeFileSync(`${to}/bots.svg`, page(W + 1.2, D + 1.2, over(1, time) + j.heat.death.filter((p) => p[2]! < 3).map((p) => { const [x, y] = [Math.min(W + 0.1, p[0]!), Math.min(D + 0.1, p[1]!)]; return `<path d="M${n(x - 0.3)} ${n(y - 0.3)}l.6 .6m0 -.6l-.6 .6" stroke="${RED}" stroke-width=".16"/>`; }).join(''), 'Where computer players spent their time and where they were knocked out'));
}
console.log('drawn');
