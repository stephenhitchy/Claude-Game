import type { ChaosWorld, Fighter } from '../../src/shared/sim/chaos/world.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { Staged } from './staged.ts';
import { on, press, type Step, towards, wait } from './yard.ts';

/**
 * The Office Chair, the Return Label and the Emotional Support Goose, with the real rules. tests/unit/office.test.ts plays all of them.
 *   npm run film -- staged:meeting --you=0 --camera=behind
 */
const { attack, alt } = BUTTON;
const run = (x: number, y: number, s: number): Step => (me, t) => (t >= s ? null : towards(me, x, y));
const at = (slot: number) => (me: Fighter, w: ChaosWorld): number => Math.atan2(w.fighters.get(slot)!.body.y - me.body.y, w.fighters.get(slot)!.body.x - me.body.x);
const face = (slot: number, s: number): Step => (me, t, w) => (t >= s ? null : { aim: at(slot)(me, w) });

export const OFFICE_SCENES: Record<string, () => Staged> = {
  /** Somebody is asked to sit down. Then they are somebody else's problem. */
  meeting: on('corner', 3, (s) => {
    s.put(0, 3.6, 7.4); s.put(1, 7.2, 7.4); s.put(2, 12, 7.5); s.give(0, 'chair');
  }, { 0: [wait(0.6, { aim: 0 }), press(attack, 0), wait(3, { aim: 0 })], 1: [wait(5, { aim: Math.PI })] }),
  /** A chair, a microphone, and Newton. */
  solo: on('corner', 3, (s) => {
    s.put(0, 9.6, 8.2); s.put(1, 12.4, 8.2); s.put(2, 3.6, 8.3); s.give(0, 'chair');
  }, {
    0: [wait(0.4, { aim: 0 }), press(alt, 0), wait(0.5, { aim: 0 }), (_me, _t, w) => {
      const f = w.fighters.get(0)!;
      f.hand ??= { id: 'mic', charges: 4, mut: 'none' };
      return null;
    }, press(attack, 0), wait(1.6, { aim: 0 }), wait(2)],
  }),
  /** The bat goes exactly as far as it always does. It is only the direction. */
  refused: on('corner', 3, (s) => {
    s.put(0, 9, 7.6); s.put(1, 5.6, 7.6); s.put(2, 12.6, 10); s.give(0, 'label'); s.give(1, 'bat');
  }, { 0: [wait(0.3, { aim: Math.PI }), press(attack, Math.PI), wait(5, { aim: Math.PI })], 1: [wait(0.9, { aim: 0 }), run(7.7, 7.6, 0.6), press(attack, 0), wait(0.6, { aim: 0 }), wait(3)] }),
  /** Nobody sent the taxi. It is left with whoever is in. */
  neighbour: on('corner', 3, (s) => {
    s.put(0, 7, 5.85); s.put(1, 11.4, 7.9); s.put(2, 2.4, 10.2); s.give(0, 'label');
    s.w.taxi = { lane: 0, dir: 1, left: 1, cause: -1 };
  }, { 0: [wait(0.2, { aim: 1 }), press(attack, 1), wait(5, { aim: 1 })] }),
  /** One car, one label, one address. */
  delivery: on('corner', 3, (s) => {
    s.put(0, 10.4, 5.7); s.put(1, 6.4, 7.6); s.put(2, 16.4, 10.8); s.give(0, 'label');
  }, { 0: [wait(0.4, { aim: -1 }), press(alt, -1), wait(0.3, { aim: -1 }), face(1, 4)], 1: [wait(5)] }),
  /** It is here for you. It says so on the vest. */
  support: on('corner', 4, (s) => {
    s.put(0, 4, 7.4); s.put(1, 8.6, 6.8); s.put(2, 10.4, 9.2); s.put(3, 6.6, 10); s.give(0, 'goose'); s.give(1, 'pan');
  }, {
    0: [wait(0.5, { aim: 0 }), press(attack, 0), run(6, 8, 1.6), wait(1.4), run(4.4, 8.8, 1), wait(9)],
    1: [wait(1.6), run(12.8, 8.2, 1.6), run(8, 9.4, 1.6), run(12, 7, 1.6), wait(6)],
    2: [wait(3), run(5, 9.6, 1.6), run(12, 9.6, 2), wait(6)],
    3: [wait(2.4), run(10, 10.2, 1.5), wait(1), run(4, 10.2, 1.8), wait(6)],
  }, { seed: 11 }),
};
