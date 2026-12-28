/**
 * What each weapon does to one person standing still, measured on the rules and not read off a table: one hit of each sort,
 * how far it sends them, what a wall three tiles behind them adds, how many it takes, and how soon somebody who never
 * missed would be done. On open ground, with free-for-all's own rules.
 *   npx tsx scripts/ffa/arsenal.ts [trial=heavy] [hits=1.25] [json=out.json]
 */
import { writeFileSync } from 'node:fs';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { block } from '../../src/shared/sim/chaos/build.ts';
import { NOBODY } from '../../src/shared/sim/chaos/causes.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import type { ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { AURUM, weapon, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FreeForAll } from '../../src/shared/sim/ffa/round.ts';
import { TRIALS, type TrialId } from '../../src/shared/sim/ffa/trials.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))) as Record<string, string | undefined>;
const trial = TRIALS[(args.trial ?? 'none') as TrialId], hits = Number(args.hits ?? 1);
const { attack, alt, item } = BUTTON;

/** A very large car park with one wall in it. */
Object.assign(MAPS.corner, { w: 120, d: 60, layout: [block(70, 20, 70.4, 40, 6, 'grey', '#888888')], pads: [], food: [], feast: undefined, spawns: [[10, 30], [20, 30], [10, 40], [20, 40]], shut: true });
class Bench {
  readonly m = new FreeForAll({ slots: [0, 1], seed: 3, map: 'corner', humor: 'clean', rules: { damage: hits, ...(trial.tuning ? { tuning: trial.tuning } : {}) } });
  readonly a = this.m.world.fighters.get(0)!;
  readonly b = this.m.world.fighters.get(1)!;
  put(f: Fighter, x: number, y: number, z = 0): void {
    Object.assign(f.body, { x, y, z, floor: 0, vx: 0, vy: 0, vz: 0, stun: 0, hop: false });
    f.peak = f.stood = z;
    f.safe = 0;
    f.thrown = -1;
  }
  give(id: WeaponId): void {
    const { charges } = weapon(id);
    const h = { id, charges, mut: 'none' as const };
    if (weapon(id).slot === 'item') this.a.item = h;
    else this.a.hand = h;
  }
  tick(input: Partial<Input>): void {
    this.m.tick(new Map([[0, { x: 0, y: 0, dash: false, aim: 0, ...input }]]));
  }
}
interface Way {
  id: WeaponId; how: string;
  /** How far away they are, how high off the ground, and which way they face. */
  d: number; up?: number; back?: boolean;
  /** Which buttons, `t` ticks in. */
  press: (t: number) => number;
  from?: number;
  /** One shot or swing, and how long before the next, in seconds. */
  every: number;
  throws?: ThingKind;
}
const tap = (b: number) => (t: number) => (t < 2 ? b : 0);
const held = (secs: number, b: number, then = 0) => (t: number) => (t < secs * TICK_HZ ? b : t < secs * TICK_HZ + 2 ? then : 0);
const g = (id: WeaponId) => weapon(id).cooldown + weapon(id).windup;
const launch = (k: ThingKind): Way => ({ id: 'graviton', how: `launches a ${k}`, d: 6, press: () => 0, every: 1.4, throws: k });
const WAYS: Way[] = [
  { id: 'wing', how: 'slap', d: 1, press: tap(attack), every: g('wing') },
  { id: 'bat', how: 'from the front', d: 1.3, press: tap(attack), every: g('bat') },
  { id: 'bat', how: 'from behind, or in the air', d: 1.3, back: true, press: tap(attack), every: g('bat') },
  { id: 'pan', how: 'from the front', d: 1.2, press: tap(attack), every: g('pan') },
  { id: 'pan', how: 'from behind, or in the air', d: 1.2, back: true, press: tap(attack), every: g('pan') },
  { id: 'piston', how: 'punch', d: 4, press: tap(attack), every: g('piston') },
  { id: 'plunger', how: 'cup on somebody', d: 5, press: tap(attack), every: g('plunger') },
  { id: 'bow', how: 'a snapped shot, 0.2 s', d: 7, press: held(0.2, attack), every: 0.42 },
  { id: 'bow', how: 'a full draw, 0.85 s', d: 7, press: held(0.9, attack), every: 1.07 },
  { id: 'comet', how: 'on the wall beside them', d: 5, press: tap(attack), every: g('comet') },
  { id: 'comet', how: 'stuck to them', d: 5, press: tap(attack), every: g('comet') },
  { id: 'magnum', how: 'body', d: 7, press: tap(attack), every: g('magnum') },
  { id: 'magnum', how: 'in the air', d: 7, up: 1.2, press: tap(attack), every: g('magnum') },
  { id: 'aurum', how: 'each round, steadied', d: 6, press: tap(attack | alt), every: g('aurum') },
  { id: 'sniper', how: 'from the hip', d: 9, press: tap(attack), every: g('sniper') },
  { id: 'sniper', how: 'through the scope', d: 20, press: held(0.4, alt, alt | attack), every: 1.45 },
  { id: 'sniper', how: 'through the scope, in the air', d: 20, up: 1.2, press: held(0.4, alt, alt | attack), every: 1.45 },
  { id: 'maul', how: 'at the rim', d: 4.1, press: tap(attack), every: g('maul') },
  { id: 'maul', how: 'halfway out', d: 2.6, press: tap(attack), every: g('maul') },
  { id: 'maul', how: 'right underneath it', d: 1.2, press: tap(attack), every: g('maul') },
  { id: 'maul', how: 'from the air, on top of them', d: 0.6, from: 1.6, press: tap(attack), every: 1.7 },
  { id: 'lance', how: 'the beam', d: 9, press: held(1.7, attack), every: 2.4 },
  { id: 'graviton', how: 'with nothing in it', d: 1.6, press: tap(attack), every: g('graviton') },
  launch('cone'), launch('trash'), launch('table'), launch('mailbox'), launch('barrel'), launch('vending'), launch('duck'),
];

const X = 40, Y = 30;
/** One go at it. `wall` puts them three tiles in front of one. */
function once(w: Way, wall: boolean): { hit: number; all: number; far: number; high: number } {
  const s = new Bench();
  const beside = w.how.includes('beside');
  const at = wall ? 67 : beside ? 69.2 : X;
  s.put(s.a, at - w.d, Y, w.from ?? 0);
  s.put(s.b, at, beside ? Y + 1.3 : Y, w.up ?? 0);
  s.b.body.a = w.back ? 0 : Math.PI;
  s.give(w.id);
  const hurt: Array<{ d: number; what: string }> = [];
  let far = 0, high = 0, n = 0;
  if (w.throws) {
    const { world } = s.m;
    const t = world.spawn(w.throws, at - w.d + 1.6, Y, 0.6, -1)!;
    Object.assign(t, { hover: 0, dirty: true, cause: world.note('swing', 'graviton', 0, NOBODY) });
    s.a.grip = t.id;
    for (let i = 0; i < 6; i++) s.tick({});
  }
  for (let t = 0; t < 7 * TICK_HZ; t++) {
    // Kept in the air, or kept standing, until it arrives.
    if (!n && w.up) Object.assign(s.b.body, { z: w.up, vz: 0 });
    if (!n && w.from && t < 12) Object.assign(s.a.body, { z: w.from, vz: 0 });
    if (!n) s.b.body.a = w.back ? 0 : Math.PI;
    // Always as good as new, because the more of somebody is gone the further they go.
    s.b.hp = s.m.world.rules.health;
    s.tick({ buttons: w.throws ? (t < 2 ? attack : 0) : w.press(t) });
    for (const e of s.m.snapshot(false).e ?? []) if (e.k === 'hit' && e.p === 1) { hurt.push({ d: e.d, what: e.m }); n++; }
    if (n) { far = Math.max(far, Math.hypot(s.b.body.x - at, s.b.body.y - Y)); high = Math.max(high, s.b.body.z); }
  }
  const all = hurt.reduce((a, b) => a + b.d, 0);
  const first = hurt.filter((h) => h.what !== 'wall').reduce((a, b) => a + b.d, 0);
  return { hit: first, all, far, high };
}
const rows = WAYS.map((w) => {
  const [open, wall] = [once(w, false), once(w, true)];
  const n = open.hit > 0 ? Math.ceil(300 / open.hit) : Infinity;
  const { charges, windup } = weapon(w.id);
  const load = w.id === 'aurum' ? AURUM.magazine : weapon(w.id).slot === 'item' ? charges : Infinity;
  const lead = w.id === 'lance' ? 1.5 : w.id === 'bow' ? w.every - 0.22 : w.id === 'sniper' && w.how !== 'from the hip' ? 0.2 : w.id === 'comet' ? 0.1 + 1.7 : w.throws ? 0.6 : windup;
  return { id: w.id, name: weapon(w.id).name, how: w.how, hit: open.hit, share: Math.round(open.hit / 3), wall: wall.all, far: +open.far.toFixed(1), high: +open.high.toFixed(1), hits: n, ideal: +(lead + (n - 1) * w.every + (w.id === 'aurum' ? Math.floor((n - 1) / load) * AURUM.reload : 0)).toFixed(1), load, whole: Number.isFinite(load) ? Math.round(open.hit * load / (weapon(w.id).costs ?? 1)) : null };
});
console.log(`${trial.name}, hits x${hits}. 300 health, standing still.\n`);
console.log('                                                  one hit  % of 300  + a wall   thrown  up    to finish   perfect   mag/use   per mag');
for (const r of rows) console.log(`${r.name.padEnd(20)} ${r.how.padEnd(30)} ${String(r.hit).padStart(5)}  ${String(r.share).padStart(5)}%  ${String(r.wall).padStart(8)}  ${r.far.toFixed(1).padStart(6)}  ${r.high.toFixed(1).padStart(4)}  ${String(r.hits).padStart(6)}  ${r.ideal.toFixed(1).padStart(8)} s  ${String(r.load).padStart(5)}  ${String(r.whole ?? '—').padStart(6)}`);
if (args.json) writeFileSync(args.json, JSON.stringify(rows, null, 1));
