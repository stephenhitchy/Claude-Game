/**
 * Every shortcut on Dead Letter, forty times each, from a slightly different place at a slightly different moment. One
 * that works nine times in ten is a shortcut. One that works five times in ten is a bug (MAP_DESIGN_STANDARDS.md).
 *   npx tsx scripts/ffa/climbs.ts
 * A script presses the buttons, so this says that the shape allows it, and nothing about how it feels.
 */
import { C, F, G, M, S, U, W } from '../../src/shared/sim/chaos/deadletter.ts';
import { makeRng } from '../../src/shared/sim/rng.ts';
import { go, leap, on, type Step, wait } from '../film/yard.ts';
import type { Fighter } from '../../src/shared/sim/chaos/world.ts';

type At = readonly [number, number, number];
interface Climb { name: string; from: At; steps: Step[]; there: (f: Fighter) => boolean; secs?: number; needs?: string }
const near = (x: number, y: number, z: number, r = 1.2) => (f: Fighter) => Math.hypot(f.body.x - x, f.body.y - y) < r && Math.abs(f.body.z - z) < 0.3;
/** How far east the nearest parcel on the south side of the sorter is. */
const ahead = (me: Fighter, w: { solids: ReadonlyArray<{ kind: string }> }): number => {
  const at = (w.solids as ReadonlyArray<{ kind: string; x: number; y: number; w?: number; d?: number }>).filter((q) => q.kind === 'rect' && q.w === 1.2 && q.d === 1.2 && q.y > 16).map((q) => q.x + 0.6 - me.body.x);
  return at.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 99;
};
const CLIMBS: Climb[] = [
  { name: 'up the lockers, through the hole, into the break room', from: [1.7, 7.2, F], steps: [go(1.9, 5.5), leap(3.3, 5.5), wait(0.15), leap(4.5, 5.2), wait(0.15), leap(6.5, 4.6, 0.3)], there: (f) => f.body.z > M - 0.05 && f.body.x > 5.3 },
  { name: 'out of the west trench, over its side', from: [9, 14.8, U], steps: [leap(9, 17.4, 0.3)], there: (f) => f.body.z > F - 0.05 },
  { name: 'out of the south trench, over its side', from: [17.5, 20.5, U], steps: [leap(20.2, 20.5, 0.3)], there: (f) => f.body.z > F - 0.05 },
  { name: 'out of the Well, up its slope and on to the sorter', from: [17.5, 14.6, W], steps: [go(19.8, 16.8), go(20.4, 18)], there: (f) => f.body.z > S - 0.05 },
  { name: 'on to a parcel, from the belt it is on', from: [20, 18.5, S], secs: 12, steps: [
    // Against the belt until one is close, then up, and still going the same way.
    (me, _t, w) => (Math.abs(ahead(me, w) - 1.5) < 0.5 ? null : { ...(me.body.x < 21 ? { x: 1 } : { x: 0.55 }), y: Math.max(-1, Math.min(1, 18.5 - me.body.y)), dash: false }),
    (me, t, w) => (t > 1.4 ? null : { x: Math.max(-1, Math.min(1, (ahead(me, w) + 0.1) * 2)), y: 0, dash: false, buttons: t < 0.35 || (t > 0.5 && t < 0.6) ? 4 : 0 }),
  ], there: (f) => f.body.z > S + 1.5 },
  { name: 'yard to the main floor, through a trailer', from: [2.2, 27.6, G], steps: [go(5.4, 28.2), leap(5.5, 26.2, 0.2)], there: (f) => f.body.z > F - 0.05 },
  { name: 'crane walk, down on to the platform in the Well', from: [14.8, 13.4, C], steps: [go(15.2, 13.6), go(15.2, 15.3), go(17.2, 14.9, 0.4)], there: near(17.3, 14.9, W + 0.2, 0.9) },
  { name: 'west gallery, over the rail on to the sorter, or on to what is on it', from: [6.2, 18.9, M], steps: [go(7.4, 18.8), leap(11.4, 18.5, 0.3)], there: (f) => f.body.z < S + 1.7 && f.body.x > 10.1 },
  { name: 'from the scanner roof, through a window, into Control', from: [16.7, 11.4, F + 3.35], steps: [go(16, 10.6), leap(15.2, 6.6, 0.35)], there: (f) => f.body.z > M - 0.05 && f.body.y < 7.5, needs: 'the glass already broken' },
];
const { BUTTON } = await import('../../src/shared/sim/movement.ts');
for (const c of CLIMBS) {
  const rng = makeRng(77);
  let [good, best] = [0, 0];
  const times: number[] = [];
  for (let n = 0; n < 40; n++) {
    const jitter = () => (rng() - 0.5) * 0.5;
    const steps = c.steps.map((s): Step => (me, t, w) => { const o = s(me, t, w); return o && o.buttons === 4 ? { ...o, buttons: BUTTON.jump } : o; });
    const scene = on('deadletter', 1, (s) => s.put(0, c.from[0] + jitter(), c.from[1] + jitter(), 100, c.from[2]), { 0: [wait(0.1 + rng() * 2), ...steps, wait(20)] }, { seed: 7 + n })();
    const { m } = scene.street;
    if (c.needs) for (const t of m.world.things.values()) if (t.placed?.look === 'glass') m.world.machines.works.struck(t, 99, m.world.note('hit', 'bat', 0, -1));
    const f = m.world.fighters.get(0)!;
    const from = m.tickCount;
    for (let i = 0; i < (c.secs ?? 6) * 30; i++) {
      m.tick(new Map(Object.entries(scene.inputs(m.tickCount)).map(([k, v]) => [Number(k), { x: 0, y: 0, dash: false, ...v }])));
      best = Math.max(best, f.body.z);
      if (f.body.vz === 0 && c.there(f)) { good++; times.push((m.tickCount - from) / 30); break; }
    }
  }
  console.log(`${String(good).padStart(2)} of 40  ${c.name}${c.needs ? ` (${c.needs})` : ''}${times.length ? `, ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1)} s` : ''}`);
}
