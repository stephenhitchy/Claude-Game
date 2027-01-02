/**
 * What `npm run lab` found about getting hold of a weapon: how long it takes after the first arrival and after each one since,
 * who never did, what they were doing meanwhile, and what became of what they got.
 *   npx tsx scripts/ffa/supply-report.ts A B C D players=4 in=folder
 * The first name is what the others are measured against, match by match. A wait that ends in a death or the whistle is a wait
 * that was cut short and not a short wait, so the times are Kaplan-Meier, and "never" is when more than that many never did.
 */
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { POWER } from '../../src/shared/sim/ffa/trials.ts';
import type { Life, Row } from './match.ts';

const names = process.argv.slice(2).filter((a) => !a.includes('='));
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split('='))) as Record<string, string | undefined>;
const players = Number(args.players ?? 4);
const load = (n: string): Row[] => readFileSync(path.join(args.in ?? path.join(tmpdir(), 'lab'), `${n}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row).filter((r) => r.players === players).sort((a, b) => a.n - b.n);
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: readonly number[]) => (a.length ? sum(a) / a.length : NaN);
const quantile = (a: readonly number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? NaN; };
const give = (a: readonly number[]) => (a.length > 1 ? 1.96 * Math.sqrt(sum(a.map((x) => (x - mean(a)) ** 2)) / (a.length - 1) / a.length) : NaN);

/** When this share of them had one, counting whoever died or ran out of time first as still waiting at that moment. */
export function waited(lives: readonly Life[], q: number): number {
  const all = lives.map((l) => ({ t: l.first ?? l.secs, got: l.first !== null })).sort((a, b) => a.t - b.t || +b.got - +a.got);
  let [left, still] = [all.length, 1];
  for (const { t, got } of all) {
    if (got) still *= 1 - 1 / left;
    left--;
    if (still <= 1 - q + 1e-9) return t;
  }
  return Infinity;
}
const first = (rs: Row[]) => rs.flatMap((r) => r.lives.filter((l) => l.k === 0));
const later = (rs: Row[]) => rs.flatMap((r) => r.lives.filter((l) => l.k > 0));
const all = (rs: Row[]) => rs.flatMap((r) => r.lives);
const died = (rs: Row[]) => all(rs).filter((l) => l.end === 'died');
const bare = (rs: Row[]) => sum(all(rs).map((l) => l.bare));
const equips = (rs: Row[]) => rs.flatMap((r) => r.equips);
const pct = (a: number, b: number) => (100 * a) / Math.max(1e-9, b);
const has = (id: string) => (POWER as readonly string[]).includes(id);
/** How many different weapons it is as good as, if they all turned up as often as each other. */
const variety = (ids: readonly string[]) => { const c = new Map<string, number>(); for (const i of ids) c.set(i, (c.get(i) ?? 0) + 1); return Math.exp(-sum([...c.values()].map((n) => (n / ids.length) * Math.log(n / ids.length)))); };
const shareBy = (ls: readonly Life[], secs: number) => pct(ls.filter((l) => l.first !== null && l.first <= secs).length, ls.filter((l) => l.first !== null || l.end === 'died' || l.secs >= secs).length);

const LINES: Array<readonly [string, (rs: Row[]) => number, number?, string?]> = [
  ['matches', (rs) => rs.length, 0],
  ['lives', (rs) => all(rs).length, 0],
  ['FIRST ARRIVAL: median wait for a weapon, s', (rs) => waited(first(rs), 0.5), 1],
  ['   nine in ten had one by, s', (rs) => waited(first(rs), 0.9), 1],
  ['   the longest, s', (rs) => Math.max(...first(rs).map((l) => l.first ?? l.secs)), 1],
  ['   between the first and the last in a match, s', (rs) => mean(rs.map((r) => { const f = r.lives.filter((l) => l.k === 0).map((l) => l.first ?? l.secs); return Math.max(...f) - Math.min(...f); })), 1],
  ['AFTER A DEATH: median wait, s', (rs) => waited(later(rs), 0.5), 1],
  ['   nine in ten had one by, s', (rs) => waited(later(rs), 0.9), 1],
  ['   the longest, s', (rs) => Math.max(...later(rs).map((l) => l.first ?? l.secs)), 1],
  ['   had one within 5 s', (rs) => shareBy(later(rs), 5), 0, '%'],
  ['   waited over 10 s', (rs) => pct(later(rs).filter((l) => (l.first ?? l.secs) > 10).length, later(rs).length), 1, '%'],
  ['deaths with nothing in their wings', (rs) => pct(died(rs).filter((l) => !l.armed).length, died(rs).length), 1, '%'],
  ['   and never had anything that life', (rs) => pct(died(rs).filter((l) => l.first === null).length, died(rs).length), 1, '%'],
  ['time without a weapon', (rs) => mean(rs.map((r) => pct(r.bare, r.alive))), 1, '%'],
  ['   of which: on the way to one', (rs) => pct(sum(all(rs).map((l) => l.seek)), bare(rs)), 0, '%'],
  ['   fighting or chasing somebody', (rs) => pct(sum(all(rs).map((l) => l.fight)), bare(rs)), 0, '%'],
  ['   getting better', (rs) => pct(sum(all(rs).map((l) => l.heal)), bare(rs)), 0, '%'],
  ['   the rest', (rs) => pct(sum(all(rs).map((l) => l.idle)), bare(rs)), 0, '%'],
  ['   and there was nothing to have anywhere', (rs) => pct(sum(all(rs).map((l) => l.none)), bare(rs)), 1, '%'],
  ['   and there was one in plain sight, 12 tiles', (rs) => pct(sum(all(rs).map((l) => l.saw)), bare(rs)), 0, '%'],
  ['   and there was one within reach', (rs) => pct(sum(all(rs).map((l) => l.beside)), bare(rs)), 1, '%'],
  ['set out for one, each life', (rs) => mean(all(rs).map((l) => l.tries)), 2],
  ['   came to nothing: somebody else had it', (rs) => pct(sum(all(rs).map((l) => l.lost)), sum(all(rs).map((l) => l.tries))), 1, '%'],
  ['   a fight got in the way', (rs) => pct(sum(all(rs).map((l) => l.broke)), sum(all(rs).map((l) => l.tries))), 1, '%'],
  ['   gave up', (rs) => pct(sum(all(rs).map((l) => l.gave)), sum(all(rs).map((l) => l.tries))), 1, '%'],
  ['weapons taken, each, a minute', (rs) => mean(rs.map((r) => r.equips.length / r.players / (r.secs / 60))), 2],
  ['   swapped for another', (rs) => pct(equips(rs).filter((e) => e.end === 'swapped').length, equips(rs).length), 1, '%'],
  ['   swapped without being used once', (rs) => pct(equips(rs).filter((e) => e.end === 'swapped' && !e.attacks).length, equips(rs).length), 1, '%'],
  ['   never used at all', (rs) => pct(equips(rs).filter((e) => !e.attacks).length, equips(rs).length), 1, '%'],
  ['   attacks with each (median)', (rs) => quantile(equips(rs).map((e) => e.attacks), 0.5), 0],
  ['   picked up off the floor, not a platform', (rs) => pct(equips(rs).filter((e) => e.pad < 0).length, equips(rs).length), 1, '%'],
  ['different weapons each of them used', (rs) => mean(rs.flatMap((r) => Array.from({ length: r.players }, (_, i) => new Set(r.equips.filter((e) => e.slot === i && e.attacks).map((e) => e.w)).size))), 1],
  ['variety of everything taken (13 is all alike)', (rs) => variety(equips(rs).map((e) => e.w)), 1],
  ['ordinary platforms with something on them', (rs) => mean(rs.map((r) => pct(r.stocked, r.shelves))), 0, '%'],
  ['gold: taken, a match', (rs) => mean(rs.map((r) => r.taken[0]!)), 1],
  ['   something on it', (rs) => mean(rs.map((r) => pct(r.gold, r.secs))), 0, '%'],
  ['   stood there before somebody took it, s (median)', (rs) => quantile(rs.flatMap((r) => r.stood), 0.5), 1],
  ['time with a power weapon in their wings', (rs) => mean(rs.map((r) => pct(sum(r.equips.filter((e) => has(e.w)).map((e) => e.secs)), r.secs * r.players))), 1, '%'],
  ['   two or more of them about at once', (rs) => mean(rs.map((r) => pct(sum(r.strong.slice(2)), r.secs))), 1, '%'],
  ['eliminations with a power weapon in hand', (rs) => pct(rs.flatMap((r) => r.outs).filter((o) => o.by >= 0 && o.power).length, rs.flatMap((r) => r.outs).filter((o) => o.by >= 0).length), 1, '%'],
  ['the Aurum: taken, a match', (rs) => mean(rs.map((r) => r.equips.filter((e) => e.w === 'aurum').length)), 1],
  ['   time with one in their wings', (rs) => mean(rs.map((r) => pct(sum(r.equips.filter((e) => e.w === 'aurum').map((e) => e.secs)), r.secs * r.players))), 1, '%'],
  ['   eliminations with it', (rs) => pct(rs.flatMap((r) => r.outs).filter((o) => o.w === 'aurum').length, rs.flatMap((r) => r.outs).length), 1, '%'],
  ['eliminations, each, a minute', (rs) => mean(rs.map((r) => r.outs.filter((o) => o.by >= 0 && o.by !== o.p).length / r.players / (r.secs / 60))), 2],
  ['deaths within 4 s of arriving', (rs) => pct(died(rs).filter((l) => l.secs < 4 && l.k > 0).length, died(rs).length), 1, '%'],
  ['ended by reaching the limit', (rs) => 100 * mean(rs.map((r) => +r.reached)), 0, '%'],
  ['how long, minutes', (rs) => mean(rs.map((r) => r.secs)) / 60, 2],
];
const data = names.map((name) => ({ name, rs: load(name) }));
const cell = (v: number, d = 1, u = '') => (v === Infinity ? 'never' : Number.isFinite(v) ? `${v.toFixed(d)}${u}` : '-').padStart(11);
console.log(`\n${players} PLAYERS`.padEnd(53) + data.map((d) => d.name.padStart(11)).join(''));
for (const [n, f, d, u] of LINES) console.log(n.padEnd(52) + data.map((x) => cell(f(x.rs), d, u)).join(''));

/** One number a match, so that the same draw can be set against itself. */
const PAIRED: Array<readonly [string, (r: Row) => number, string]> = [
  ['mean wait after a death, s', (r) => { const l = r.lives.filter((q) => q.k > 0); return mean(l.map((q) => q.first ?? q.secs)); }, 's'],
  ['mean wait at the start, s', (r) => mean(r.lives.filter((q) => q.k === 0).map((q) => q.first ?? q.secs)), 's'],
  ['time without a weapon', (r) => pct(r.bare, r.alive), 'pt'],
  ['deaths with nothing in their wings', (r) => { const l = r.lives.filter((q) => q.end === 'died'); return pct(l.filter((q) => !q.armed).length, l.length); }, 'pt'],
  ['eliminations, each, a minute', (r) => r.outs.filter((o) => o.by >= 0 && o.by !== o.p).length / r.players / (r.secs / 60), ''],
  ['time with a power weapon', (r) => pct(sum(r.equips.filter((e) => has(e.w)).map((e) => e.secs)), r.secs * r.players), 'pt'],
];
const [base, ...more] = data;
for (const c of more) {
  console.log(`\n${c.name} against ${base!.name}, the same ${c.rs.length} draws`);
  for (const [n, f, u] of PAIRED) {
    const gaps = c.rs.flatMap((r) => { const b = base!.rs.find((q) => q.n === r.n); return b ? [f(r) - f(b)] : []; }).filter(Number.isFinite);
    console.log(`   ${n.padEnd(38)} ${mean(gaps) >= 0 ? '+' : ''}${mean(gaps).toFixed(2)} ${u} ± ${give(gaps).toFixed(2)}`);
  }
}
if (args.spots) for (const d of data) {
  const by = new Map<string, Life[]>();
  for (const l of all(d.rs)) by.set(l.spot, [...(by.get(l.spot) ?? []), l]);
  console.log(`\n${d.name}: by where they arrived (median wait, arrivals, died within 4 s)`);
  for (const [spot, ls] of [...by].filter(([, l]) => l.length >= 5).sort((a, b) => waited(a[1], 0.5) - waited(b[1], 0.5))) console.log(`   ${spot.padEnd(18)} ${cell(waited(ls, 0.5))} s ${String(ls.length).padStart(5)} ${String(ls.filter((l) => l.end === 'died' && l.secs < 4).length).padStart(4)}`);
  console.log(`   taken from each platform, a match: ${d.rs[0]!.taken.map((_, i) => mean(d.rs.map((r) => r.taken[i]!)).toFixed(1)).join(', ')}`);
}
