/**
 * What `npm run lab` found, side by side.
 *   npx tsx scripts/ffa/lab-report.ts A B C            the match, by number of players
 *   npx tsx scripts/ffa/lab-report.ts A B weapons=8    weapon by weapon, with so many players
 *   npx tsx scripts/ffa/lab-report.ts A B json=x.json  everything, for a page to draw
 * in=folder says where they are. Names are what `name=` was. Matches with the same number and number of players are the same
 * draw, so `±` on a difference is from the pairs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WEAPONS, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { POWER } from '../../src/shared/sim/ffa/trials.ts';
import type { Row } from './match.ts';

const names = process.argv.slice(2).filter((a) => !a.includes('='));
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split('='))) as Record<string, string | undefined>;
const folder = args.in ?? path.join(tmpdir(), 'lab');
const load = (n: string): Row[] => readFileSync(path.join(folder, `${n}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row).sort((a, b) => a.players - b.players || a.n - b.n);

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: readonly number[]) => (a.length ? sum(a) / a.length : NaN);
const median = (a: readonly number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN; };
const at = (a: readonly number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? NaN; };
/** Half of a 95% interval on the mean. */
const give = (a: readonly number[]) => (a.length > 1 ? 1.96 * Math.sqrt(sum(a.map((x) => (x - mean(a)) ** 2)) / (a.length - 1) / a.length) : NaN);
const kills = (r: Row) => r.outs.filter((o) => o.by >= 0 && o.by !== o.p).length;
const pace = (r: Row) => kills(r) / r.players / (r.secs / 60);

type Line = [name: string, value: (rs: Row[]) => number, digits?: number, unit?: string];
/** A fight worth the name: somebody lost at least a sixth of a full bar. */
const fights = (r: Row) => r.duels.filter((d) => Math.max(d.toFirst, d.toSecond) >= 50);
const settled = (r: Row) => fights(r).filter((d) => d.end === 'first' || d.end === 'second');
/** Everybody's own string of knock-outs (k) and deaths (d), cut into lives. */
const lives = (r: Row) => r.order.flatMap((o) => o.split('d').map((l) => l.length));
const power = (e: { w: string }) => (POWER as readonly string[]).includes(e.w);
const winner = (r: Row) => r.scores.indexOf(Math.max(...r.scores));
const LINES: Line[] = [
  ['matches', (rs) => rs.length, 0],
  ['how long, minutes', (rs) => mean(rs.map((r) => r.secs)) / 60, 2],
  ['ended by reaching ten', (rs) => 100 * mean(rs.map((r) => +r.reached)), 0, '%'],
  ['needed sudden death', (rs) => 100 * mean(rs.map((r) => +r.sudden)), 0, '%'],
  ['eliminations, each, a minute', (rs) => mean(rs.map(pace)), 2],
  ['   give or take', (rs) => give(rs.map(pace)), 2],
  ['first sight of somebody, s (median)', (rs) => median(rs.flatMap((r) => r.met.filter((m) => m >= 0))), 1],
  ['first damage in the match, s (median)', (rs) => median(rs.map((r) => r.first)), 1],
  ['first blow to elimination, s (median)', (rs) => median(rs.flatMap((r) => settled(r).map((d) => d.secs))), 1],
  ['time to do something about it, s (median)', (rs) => median(rs.flatMap((r) => r.outs.map((o) => o.had))), 1],
  ['   eliminations inside one second', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.had < 1)))), 1, '%'],
  ['   from full, by one blow', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.had < 0.1)))), 1, '%'],
  ['fights that both walked away from', (rs) => 100 * mean(rs.flatMap((r) => fights(r).map((d) => +(d.end === 'apart')))), 0, '%'],
  ['fights with an answer in them', (rs) => 100 * mean(rs.flatMap((r) => fights(r).map((d) => +(d.toFirst >= 12)))), 0, '%'],
  ['settled fights won by whoever was hit first', (rs) => 100 * mean(rs.flatMap((r) => settled(r).map((d) => +(d.end === 'second')))), 0, '%'],
  ['a life, s (median)', (rs) => median(rs.flatMap((r) => r.outs.map((o) => o.life))), 1],
  ['deaths within 4 s of coming back', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.life < 4)))), 1, '%'],
  ['weapons picked up, each, a minute', (rs) => mean(rs.map((r) => r.equips.length / r.players / (r.secs / 60))), 2],
  ['time with bare wings', (rs) => 100 * mean(rs.map((r) => r.bare / r.alive)), 0, '%'],
  ['damage from one pick-up (mean)', (rs) => mean(rs.flatMap((r) => r.equips.map((e) => e.dealt))), 0],
  ['eliminations from one pick-up (mean)', (rs) => mean(rs.flatMap((r) => r.equips.map((e) => e.kills))), 2],
  ['pick-ups still loaded when they died', (rs) => 100 * mean(rs.flatMap((r) => r.equips.map((e) => +(e.end === 'died')))), 0, '%'],
  ['eliminations: the weapon itself', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.by >= 0 && o.direct)))), 0, '%'],
  ['   the building or a thing, sent by a weapon', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.by >= 0 && !o.direct && !!o.w)))), 0, '%'],
  ['   the building, by a lever', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.by >= 0 && !o.direct && !o.w)))), 1, '%'],
  ['   nobody\'s doing but their own', (rs) => 100 * mean(rs.flatMap((r) => r.outs.map((o) => +(o.by < 0 || o.by === o.p)))), 1, '%'],
  ['with a power weapon in hand', (rs) => 100 * mean(rs.flatMap((r) => r.outs.filter((o) => o.by >= 0).map((o) => +o.power))), 0, '%'],
  ['power weapons taken, each, a match: the winner', (rs) => mean(rs.map((r) => r.equips.filter((e) => power(e) && e.slot === winner(r)).length)), 2],
  ['   and everybody else', (rs) => mean(rs.map((r) => r.equips.filter((e) => power(e) && e.slot !== winner(r)).length / (r.players - 1))), 2],
  ['time with a power weapon in somebody\'s wings', (rs) => mean(rs.map((r) => (100 * sum(r.equips.filter(power).map((e) => e.secs))) / r.secs / r.players)), 1, '%'],
  ['trips to the gold platform that paid, a minute', (rs) => mean(rs.map((r) => r.equips.filter((e) => e.good).length / (r.secs / 60))), 2],
  ['changes of leader', (rs) => mean(rs.map((r) => r.leads)), 1],
  ['first place, points', (rs) => mean(rs.map((r) => Math.max(...r.scores))), 1],
  ['last place, points', (rs) => mean(rs.map((r) => Math.min(...r.scores))), 1],
  ['won by who was in front at half time', (rs) => 100 * mean(rs.filter((r) => { const m = Math.max(...r.half); return r.half.filter((h) => h === m).length === 1; }).map((r) => +(r.half.indexOf(Math.max(...r.half)) === winner(r)))), 0, '%'],
  ['points after half time: the bottom half', (rs) => mean(rs.flatMap((r) => split(r).low)), 2],
  ['   and the top half', (rs) => mean(rs.flatMap((r) => split(r).high)), 2],
  ['another before dying, after one', (rs) => { const l = rs.flatMap(lives).filter((n) => n > 0); return 100 * mean(l.map((n) => +(n > 1))); }, 0, '%'],
  ['best run in a match', (rs) => mean(rs.map((r) => Math.max(...lives(r)))), 1],
  ['time upstairs or higher', (rs) => 100 * mean(rs.map((r) => sum(Object.entries(r.rooms).filter(([k]) => ['control', 'break', 'wgal', 'egal', 'crane'].includes(k)).map(([, v]) => v)) / r.alive)), 1, '%'],
];
function split(r: Row): { low: number[]; high: number[] } {
  const order = r.half.map((h, i) => [h, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const more = order.map((i) => r.scores[i]! - r.half[i]!);
  const n = Math.floor(order.length / 2);
  return { low: more.slice(0, n), high: more.slice(-n) };
}

interface Arm { id: string; took: number; share: number; secs: number; dealt: number; own: number; kills: number; env: number; perTake: number; perLife: number; rate: number; used: number; all: number; big: [number, number, number] }
function arms(rs: Row[]): Arm[] {
  const outs = rs.flatMap((r) => r.outs.filter((o) => o.by >= 0 && o.by !== o.p));
  const ids = (Object.keys(WEAPONS) as WeaponId[]).filter((id) => id === 'wing' || rs.some((r) => r.equips.some((e) => e.w === id)));
  const held = sum(rs.map((r) => r.alive));
  const each = sum(rs.map((r) => r.players * r.secs / 60));
  return ids.map((id) => {
    const q = rs.flatMap((r) => r.equips.filter((e) => e.w === id));
    const mine = outs.filter((o) => o.w === id);
    const [own, led] = [0, 1].map((i) => sum(rs.map((r) => r.damage[id]?.[i as 0 | 1] ?? 0))) as [number, number];
    const secs = id === 'wing' ? sum(rs.map((r) => r.bare)) : sum(q.map((e) => e.secs));
    const big = [0, 1, 2].map((i) => sum(rs.map((r) => r.big[id]?.[i as 0 | 1 | 2] ?? 0))) as [number, number, number];
    return { id, took: q.length / each, share: 100 * secs / held, secs: q.length ? mean(q.map((e) => e.secs)) : 0, dealt: own + led, own: 100 * own / Math.max(1, own + led), kills: 100 * mine.length / outs.length, env: 100 * mean(mine.map((o) => +!o.direct)), perTake: mean(q.map((e) => e.dealt)), perLife: mean(q.map((e) => e.kills)), rate: (own + led) / (secs / 60), used: 100 * mean(q.filter((e) => Number.isFinite(e.attacks)).map((e) => +(e.attacks > 0))), all: mine.length, big };
  }).sort((a, b) => b.kills - a.kills);
}

const data = names.map((n) => ({ name: n, rows: load(n) }));
const sizes = [...new Set(data.flatMap((d) => d.rows.map((r) => r.players)))].sort((a, b) => a - b);
const cell = (v: number, digits = 1, unit = '') => (Number.isFinite(v) ? `${v.toFixed(digits)}${unit}` : '-').padStart(9);
if (args.weapons) {
  const p = Number(args.weapons);
  for (const d of data) {
    console.log(`\n${d.name}, ${p} players\n${''.padEnd(20)} taken/min  held%   secs  dmg/take  elim/take  dmg/min held  fired%  elim%  by building%  >=50% >=70% >=100%`);
    for (const a of arms(d.rows.filter((r) => r.players === p))) console.log(`${WEAPONS[a.id as WeaponId].name.padEnd(20)} ${a.took.toFixed(2).padStart(8)} ${a.share.toFixed(1).padStart(6)} ${a.secs.toFixed(1).padStart(6)} ${cell(a.perTake, 0)} ${cell(a.perLife, 2)}  ${cell(a.rate, 0)}  ${cell(a.used, 0)} ${a.kills.toFixed(1).padStart(6)} ${cell(a.env, 0)}      ${a.big.map((b) => String(b).padStart(5)).join(' ')}`);
  }
} else {
  for (const p of sizes) {
    const cols = data.map((d) => ({ name: d.name, rs: d.rows.filter((r) => r.players === p) })).filter((c) => c.rs.length);
    console.log(`\n${p} PLAYERS`.padEnd(50) + cols.map((c) => c.name.padStart(9)).join(' '));
    for (const [name, value, digits, unit] of LINES) console.log(name.padEnd(48) + cols.map((c) => cell(value(c.rs), digits, unit)).join(' '));
    const [base, ...more] = cols;
    for (const c of more) {
      const pairs = c.rs.flatMap((r) => { const b = base!.rs.find((q) => q.n === r.n); return b ? [pace(r) - pace(b)] : []; });
      if (pairs.length > 1) console.log(`   ${c.name} against ${base!.name}, eliminations each a minute: ${mean(pairs) >= 0 ? '+' : ''}${mean(pairs).toFixed(2)} ± ${give(pairs).toFixed(2)}`);
    }
  }
}
if (args.json) writeFileSync(args.json, JSON.stringify(data.map((d) => ({ name: d.name, sizes: sizes.map((p) => { const rs = d.rows.filter((r) => r.players === p); return { players: p, lines: Object.fromEntries(LINES.map(([k, f]) => [k.trim(), +f(rs).toFixed(3)])), first: at(rs.map((r) => r.first), 0.9), weapons: arms(rs) }; }) })), null, 1));
