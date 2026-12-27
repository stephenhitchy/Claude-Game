import { BUTTON } from '../../src/shared/sim/movement.ts';
import { MAPS } from '../../src/shared/sim/chaos/maps.ts';
import { along } from '../../src/shared/sim/chaos/things.ts';
import type { ChaosWorld, Fighter } from '../../src/shared/sim/chaos/world.ts';
import type { Staged } from './staged.ts';
import { on, press, type Step, towards, wait } from './yard.ts';

/**
 * Two plungers and a rope, one thing at a time, with the real rules. tests/unit/tether.test.ts plays all of them and
 * checks that what it is called is what happens.
 *   npm run film -- staged:tied --you=1
 */
const { attack, alt } = BUTTON;
/** At somebody, wherever they have got to. */
const at = (slot: number) => (me: Fighter, w: ChaosWorld): number => Math.atan2(w.fighters.get(slot)!.body.y - me.body.y, w.fighters.get(slot)!.body.x - me.body.x);
/** Pumps for that long, lets go, and watches. */
export const wash = (slot: number, secs = 1.2): Step => (me, t, w) => (t > secs + 0.25 ? null : { aim: at(slot)(me, w), buttons: t < secs ? alt : 0 });
const run = (x: number, y: number, s: number): Step => (me, t) => (t >= s ? null : towards(me, x, y));

export const ROPE_SCENES: Record<string, () => Staged> = {
  /** Two people who had never met, and somebody who thinks they should. */
  tied: on('corner', 4, (s) => {
    s.put(0, 3, 7.2); s.put(1, 7.6, 7.2); s.put(2, 9.6, 8.2); s.put(3, 6, 5.4); s.give(0, 'plunger');
  }, {
    0: [wait(0.7, { aim: 0 }), press(attack, 0), wait(1.2, { aim: 0 }), wash(1, 1), wait(3)],
    1: [wait(1.6), run(4, 6.2, 1.4), run(8, 9.6, 1.4), wait(2)],
    2: [wait(1.6), run(14, 8.6, 1.4), run(12, 5.6, 1.6), wait(2)],
  }),
  /** Nobody hails it. It stops for nobody. */
  taxi: on('corner', 4, (s) => {
    s.put(0, 2.6, 9); s.put(1, 7.6, 9); s.put(2, 14.4, 5.4); s.put(3, 9, 5.2); s.give(0, 'plunger');
    s.w.taxi = { lane: 0, dir: 1, left: 0.35, cause: -1 };
  }, {
    0: [(_me, _t, w) => ([...w.things.values()].some((q) => q.kind === 'taxi' && q.drive && q.x > 3.6) ? null : { aim: 0 }), press(attack, 0), wait(5, { aim: 0 })],
    1: [wait(3.2), run(9, 11, 2)],
  }),
  /** Attached to a machine, a storey up, that has somewhere to be. */
  gondola: on('strip', 3, (s) => {
    const g = MAPS.strip.layout.find((p) => p.look === 'gondola')!;
    s.put(1, g.x, g.y + 1.4); s.put(0, g.x - 4.4, g.y + 1.4); s.put(2, g.x + 3, g.y + 3); s.give(0, 'plunger');
  }, {
    0: [(_me, _t, w) => {
      // When one of them is on its way up.
      const near = MAPS.strip.layout.some((p) => p.look === 'gondola' && ((m) => (p.z ?? 0) + m.z < 1.6 && m.vz > 0.6)(along(p.path!, w.tick)));
      return near ? null : { aim: 0 };
    }, press(attack, 0), wait(7, { aim: -0.5 })],
  }),
  /** Caught, and then cleaned. */
  washed: on('corner', 3, (s) => {
    s.put(0, 4.2, 7.2); s.put(1, 9.4, 7.2); s.put(2, 14.5, 9.8); s.give(0, 'plunger');
  }, {
    0: [wait(0.6, { aim: 0 }), press(attack, 0), wait(0.7, { aim: 0 }), wash(1, 1.25), wait(0.35), wash(1, 1.25), wait(0.35), wash(1, 0.5), wait(2)],
    1: [wait(1.3), run(14, 9.6, 1), run(9, 11.6, 1.1), run(14, 5.4, 1), run(8, 4.4, 1.2)],
  }),
  /** From the ground, at somebody upstairs who thought they were out of it. */
  upstairs: on('yard', 3, (s) => {
    s.put(0, 11.2, 7.4); s.put(1, 11.2, 2.7, 100, 2.4); s.put(2, 13.4, 3.6, 100, 2.4); s.give(0, 'plunger');
  }, { 0: [wait(0.5, { aim: -Math.PI / 2 }), wash(1, 1.2), wait(0.4), press(attack, -Math.PI / 2), wait(2)] }),
};
