import type { ChaosWorld, Fighter } from '../../src/shared/sim/chaos/world.ts';
import { FFA_RULES } from '../../src/shared/sim/ffa/rules.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { Staged } from './staged.ts';
import { on, press, type Step, towards, wait } from './yard.ts';

/**
 * The Hall of Fame, with the real rules. tests/unit/fame.test.ts plays all of them.
 *   npm run film -- staged:maul --you=0 --camera=behind
 */
const { attack, alt, item } = BUTTON;
const { PI, atan2 } = Math;
const run = (x: number, y: number, s: number): Step => (me, t) => (t >= s ? null : towards(me, x, y));
const at = (slot: number) => (me: Fighter, w: ChaosWorld): number => atan2(w.fighters.get(slot)!.body.y - me.body.y, w.fighters.get(slot)!.body.x - me.body.x);
const face = (slot: number, s: number): Step => (me, t, w) => (t >= s ? null : { aim: at(slot)(me, w) });
/** Held down, pointed at somebody. */
const hold = (buttons: number, slot: number, s: number): Step => (me, t, w) => (t >= s ? null : { aim: at(slot)(me, w), buttons });
const keep = (buttons: number, aim: number, s: number): Step => (_me, t) => (t >= s ? null : { aim, buttons });


export const FAME_SCENES: Record<string, () => Staged> = {
  /** Three of them, and one swing. */
  maul: on('corner', 4, (s) => {
    s.put(0, 4, 7.6); s.put(1, 8.6, 7); s.put(2, 9.2, 8.4); s.put(3, 8, 8.9); s.give(0, 'maul');
  }, { 0: [wait(0.5, { aim: 0 }), run(7, 7.8, 0.75), press(attack, 0), wait(3, { aim: 0 })] }),
  /** A second and a half, and then a straight line. */
  lance: on('corner', 3, (s) => {
    s.put(0, 3, 7.6); s.put(1, 9.5, 7.7); s.put(2, 13, 7.5); s.give(0, 'lance');
  }, { 0: [wait(0.5, { aim: 0 }), hold(attack, 1, 1.9), wait(3, { aim: 0 })] }),
  /** Stuck. */
  comet: on('corner', 3, (s) => {
    s.put(0, 3.4, 7.6); s.put(1, 8, 7.6); s.put(2, 12, 8.6); s.give(0, 'comet');
  }, { 0: [wait(0.5, { aim: 0 }), press(attack, 0), wait(4, { aim: 0 })], 1: [wait(1.4, { aim: PI }), run(11.6, 8.5, 1.4), wait(4)] }),
  sniper: on('corner', 3, (s) => {
    s.put(0, 1.8, 7.6); s.put(1, 15.4, 8.2); s.put(2, 12, 10.6); s.give(0, 'sniper');
  }, { 0: [wait(0.6, { aim: 0.05 }), hold(alt, 1, 1.1), hold(alt | attack, 1, 0.1), hold(alt, 1, 0.8), wait(2, { aim: 0.05 })] }),
  gunship: on('corner', 4, (s) => {
    s.put(0, 2.2, 10.8); s.put(1, 9.2, 7.6); s.put(2, 10.8, 8.4); s.put(3, 13.4, 7.4);
    s.owl(0).item = { id: 'gunship', charges: 1, mut: 'none' };
  }, {
    0: [wait(0.4, { aim: -0.4 }), press(item, -0.4), wait(0.9, { aim: -0.4 }), (_me, t, w) => {
      if (t > 7) return null;
      const spot = [...w.things.values()].find((q) => q.kind === 'chopper');
      const o = [1, 2, 3].map((k) => w.fighters.get(k)!).find((f) => f.dead <= 0);
      if (!spot || !o) return { aim: -0.4 };
      const [dx, dy] = [o.body.x - spot.x, o.body.y - spot.y];
      const d = Math.hypot(dx, dy);
      return { x: d > 0.3 ? dx / d : 0, y: d > 0.3 ? dy / d : 0, aim: atan2(dy, dx), buttons: d < 1.6 ? attack : 0 };
    }, wait(2)],
    1: [wait(2), run(15, 9, 1.6), run(5, 8.8, 2)], 2: [wait(2.2), run(6, 9, 1.4), run(14, 9.8, 2)], 3: [wait(2.4), run(16, 10, 1.4), run(9, 9.8, 2)],
  }),
  /** Ten seconds. */
  zerohour: on('corner', 4, (s) => {
    s.put(0, 5, 7.8); s.put(1, 9.4, 7.4); s.put(2, 10.6, 9); s.put(3, 13.4, 7.8);
    s.owl(0).item = { id: 'zerohour', charges: 1, mut: 'none' };
  }, { 0: [wait(0.3, { aim: 0 }), press(item, 0), wait(12, { aim: 0 })] }),
  bow: on('corner', 3, (s) => {
    s.put(0, 2.8, 7.6); s.put(1, 9.5, 7.7); s.put(2, 13, 9.4); s.give(0, 'bow');
  }, { 0: [wait(0.4, { aim: 0 }), hold(attack, 1, 1.1), face(1, 0.5), hold(attack, 1, 1), face(1, 0.5), hold(attack, 2, 1), face(2, 3)] }),
  /** Gone, until it is too late. */
  veil: on('corner', 2, (s) => {
    s.put(0, 3, 7.8); s.put(1, 9.4, 7.8); s.give(0, 'pan');
    s.owl(0).item = { id: 'veil', charges: 1, mut: 'none' };
  }, { 0: [wait(0.4, { aim: 0 }), press(item, 0), wait(1, { aim: 0 }), run(8.4, 7.8, 1.15), press(attack, 0), wait(3, { aim: 0 })] }),
  magnum: on('corner', 3, (s) => {
    s.put(0, 3.2, 7.6); s.put(1, 8.4, 7.6); s.put(2, 11.6, 9); s.give(0, 'magnum');
  }, { 0: [wait(0.5, { aim: 0 }), hold(attack, 1, 0.1), face(1, 0.62), hold(attack, 1, 0.1), face(1, 0.62), hold(attack, 2, 0.1), face(2, 0.62), hold(attack, 2, 0.1), face(2, 3)] }),
  /** Taken hold of, and launched. */
  graviton: on('corner', 3, (s) => {
    s.put(0, 4, 7.7); s.put(1, 12.4, 7.7); s.put(2, 14.4, 9.6); s.give(0, 'graviton'); s.w.spawn('trash', 7.6, 7.7, 0, -1);
  }, { 0: [wait(0.5, { aim: 0 }), keep(alt, 0, 1.6), keep(alt | attack, 0, 0.1), wait(3, { aim: 0 })] }),
  aurum: on('corner', 3, (s) => {
    s.put(0, 3.2, 7.6); s.put(1, 9, 7.7); s.put(2, 12.6, 9); s.give(0, 'aurum');
  }, { 0: [wait(0.5, { aim: 0 }), hold(attack | alt, 1, 1.7), hold(attack | alt, 2, 1.6), face(2, 2)], 1: [wait(0.8), run(9.4, 9.4, 0.8), run(9.2, 6.6, 1.2)] }),
  aegis: on('corner', 2, (s) => {
    s.put(0, 6, 7.8); s.put(1, 9.6, 7.8); s.give(1, 'pan');
    s.owl(0).item = { id: 'aegis', charges: 2, mut: 'none' };
  }, { 0: [wait(0.3, { aim: 0 }), press(item, 0), wait(6, { aim: 0 })], 1: [wait(2.1, { aim: PI }), run(7.1, 7.8, 0.6), press(attack, PI), wait(3, { aim: PI })] }),
  /** Five metres away. */
  piston: on('corner', 3, (s) => {
    s.put(0, 5, 7.7); s.put(1, 9.4, 7.7); s.put(2, 14, 9.6); s.give(0, 'piston');
  }, { 0: [wait(0.5, { aim: 0 }), press(attack, 0), wait(3, { aim: 0 })] }),
  hive: on('corner', 4, (s) => {
    s.put(0, 3.4, 7.7); s.put(1, 9, 7.7); s.put(2, 10.6, 8.8); s.put(3, 12.6, 7.2); s.give(0, 'hive');
  }, { 0: [wait(0.4, { aim: 0 }), press(attack, 0), wait(8, { aim: 0 })], 1: [wait(1.4), run(15, 8, 1.6), run(7, 9.6, 2.4), run(14, 10.4, 2)], 2: [wait(1.6), run(14, 10, 1.2), run(8, 10.4, 2), run(3, 9, 2)], 3: [wait(1.8), run(16, 9.4, 1.5), run(10, 7, 2)] }),
};
/** The same again, with nobody but the first of them in any condition to survive it: what each one does to whoever it finishes. */
const CLEAR: Record<string, readonly (readonly [number, number, number])[]> = { sniper: [[1, 7, 7.7], [2, 13, 4.2]], piston: [[1, 7.6, 7.7], [2, 3, 11.4]], zerohour: [[0, 9.6, 12.2], [1, 7.4, 8.6], [2, 9.9, 8.2], [3, 12.2, 8.8]] };
export const OUT_SCENES: Record<string, () => Staged> = Object.fromEntries(Object.entries(FAME_SCENES).map(([id, make]) => [`out-${id}`, () => {
  const s = make();
  // Room to go somewhere.
  for (const [slot, x, y] of CLEAR[id] ?? []) s.street.put(slot, x, y);
  for (const f of s.street.w.fighters.values()) if (f.slot) f.hp = 6;
  return s;
}]));
/** And again by free-for-all's rules, where nothing in anybody's hand is ever used up: `ffa-comet`, `ffa-out-comet`. */
export const KEPT_SCENES: Record<string, () => Staged> = Object.fromEntries(Object.entries({ ...FAME_SCENES, ...OUT_SCENES }).map(([id, make]) => [`ffa-${id}`, () => {
  const s = make();
  Object.assign(s.street.w.rules, FFA_RULES);
  return s;
}]));
