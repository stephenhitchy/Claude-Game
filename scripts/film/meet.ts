import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { ChaosWorld, Fighter } from '../../src/shared/sim/chaos/world.ts';
import type { Staged } from './staged.ts';
import { on, press, type Step, towards, wait } from './yard.ts';

/**
 * Things meeting other things, one pair at a time, with the real rules. tests/unit/meet.test.ts plays all of them, and
 * tests/unit/sync.test.ts plays some of them over a bad connection.
 *   npm run film -- staged:shopping --you=0 --camera=behind
 */
const { attack, alt, jump } = BUTTON;
const at = (slot: number) => (me: Fighter, w: ChaosWorld): number => Math.atan2(w.fighters.get(slot)!.body.y - me.body.y, w.fighters.get(slot)!.body.x - me.body.x);
const run = (x: number, y: number, s: number): Step => (me, t) => (t >= s ? null : towards(me, x, y));
const hold = (button: number, aim: number, s: number, more: { x?: number; y?: number } = {}): Step => (_me, t) => (t >= s ? null : { aim, buttons: button, ...more });
/** Keeps an umbrella between itself and somebody. */
const guard = (slot: number, s: number): Step => (me, t, w) => (t >= s ? null : { aim: at(slot)(me, w), buttons: alt });
const tap = (button: number, aim: number): Step => press(button, aim);

export const MEET_SCENES: Record<string, () => Staged> = {
  /** One plunger, one roof. */
  hook: on('yard', 3, (s) => {
    s.put(0, 14.95, 5.05); s.put(1, 9.8, 4.4, 100, 2.4); s.put(2, 15.6, 7); s.give(0, 'plunger');
  }, { 0: [wait(0.5, { aim: Math.PI }), tap(alt, Math.PI), hold(0, Math.PI, 0.42), wait(0.5), hold(0, Math.PI, 0.2, { x: -0.6 }), wait(1.6)] }),
  /** Everything two people have, and one umbrella. */
  noentry: on('corner', 3, (s) => {
    s.put(0, 11, 8); s.put(1, 5.4, 8); s.put(2, 6.4, 10.6); s.give(0, 'umbrella'); s.give(1, 'pan'); s.give(2, 'duck');
  }, {
    0: [guard(1, 1.9), guard(2, 2.4), wait(2)],
    1: [wait(0.6), tap(alt, 0), wait(3)],
    2: [wait(1.7), tap(attack, -0.5), wait(3)],
  }),
  /** Down from somewhere high, slowly, past somebody who came down quickly. */
  drift: on('corner', 2, (s) => {
    s.put(0, 8, 8.4, 100, 6.4); s.put(1, 11.4, 9.4, 100, 6.4); s.give(0, 'umbrella');
  }, { 0: [(me, t) => (t > 3.6 || (t > 0.3 && me.body.z < 0.01) ? null : { aim: 0, x: 0.35, buttons: alt }), wait(1)], 1: [wait(4)] }),
  /** In, away, somebody on the front, and out before the end of the street. They stay in. */
  shopping: on('corner', 3, (s) => {
    s.put(0, 1.6, 7); s.put(1, 7.4, 7); s.put(2, 13, 10); s.give(0, 'trolley');
  }, { 0: [wait(0.5, { aim: 0 }), tap(attack, 0), (me, t) => (me.body.x > 12.4 || t > 4 ? null : { aim: 0 }), hold(jump, 0, 0.1), wait(3)] }),
  /** The same cart, and a bunch of balloons. */
  airmail: on('corner', 3, (s) => {
    s.put(0, 2, 8.1); s.put(1, 7.4, 9.8); s.put(2, 12, 10.6); s.give(0, 'trolley');
  }, { 0: [wait(0.4, { aim: 0 }), tap(attack, 0), wait(0.42, { aim: 0 }), (_me, _t, w) => {
    const f = w.fighters.get(0)!;
    if (!f.hand) f.hand = { id: 'balloons', charges: 3, mut: 'none' };
    return null;
  }, tap(alt, 0), hold(0, 0, 2.2, { x: -0.8, y: -0.7 }), wait(3)] }),
  /** Two people on a parked car, and one of them has balloons. */
  raft: on('corner', 3, (s) => {
    s.put(0, 11, 4.3, 100, 1.1); s.put(1, 11.7, 4.1, 100, 1.1); s.put(2, 9, 7.6); s.give(0, 'balloons');
  }, { 0: [wait(0.6, { aim: 1.4 }), tap(alt, 1.4), wait(2.1), hold(0, 1.4, 0.8, { y: 1 }), wait(3)] }),
  /** Two litres of propulsion. */
  fizz: on('corner', 3, (s) => {
    s.put(0, 2, 9.6); s.put(1, 9.6, 9.8); s.put(2, 13, 6.4); s.give(0, 'soda');
  }, { 0: [wait(0.5, { aim: 0 }), tap(alt, 0), hold(0, 0, 1.4), wait(2)] }),
  /** A shopping cart, a plunger and public transport. */
  tow: on('corner', 3, (s) => {
    s.put(0, 2.2, 8.4); s.put(1, 7.2, 8.4); s.put(2, 13.4, 9.6); s.give(0, 'plunger');
    const t = s.w.spawn('basket', 7.2, 8.4, 0, -1)!;
    t.a = 0;
    s.w.rides.board(s.owl(1), t);
    s.w.taxi = { lane: 0, dir: 1, left: 0.35, cause: -1 };
  }, { 0: [(_me, _t, w) => ([...w.things.values()].some((q) => q.kind === 'taxi' && q.drive && q.x > 3.4) ? null : { aim: 0 }), tap(attack, 0), wait(5, { aim: 0 })] }),
  /** It has eyes now, and it has been waiting for somebody. */
  occupied: on('desert', 3, (s) => {
    s.put(0, 33.7, 21.4); s.put(1, 31.4, 23.6); s.put(2, 29, 25.2); s.give(0, 'eyes');
  }, { 0: [wait(0.5, { aim: -0.4 }), tap(attack, -0.4), wait(7)], 1: [wait(1.4), run(27, 25, 1.4), run(30, 21.4, 1.4), wait(4)] }),
};
