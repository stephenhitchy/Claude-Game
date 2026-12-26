import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { Staged } from './staged.ts';
import { go, on, press, wait } from './yard.ts';

/**
 * What each street does that no other street does, one thing at a time. Real
 * rules, like the yard's scenes, and checked the same way (tests/unit/demo.test.ts).
 *   npm run film -- staged:claw --you=1
 *   npm run portable -- --yard       a tour of all of them, in one file
 */
const { attack } = BUTTON;
const { PI } = Math;

export const TRICK_SCENES: Record<string, () => Staged> = {
  /** The night train goes under the corner every thirteen seconds. */
  grate: on('corner', 4, (s) => {
    s.put(0, 6.1, 11.1); s.put(1, 6.8, 11.2); s.put(2, 4.4, 11.6); s.put(3, 8.4, 10.4); s.w.spawn('trash', 6.4, 10.9, 0, -1);
  }, { 0: [wait(4)], 2: [wait(1.9), go(6.4, 11.1)] }, { from: 4.6 }),
  /** Somebody puts a coin in. Somebody else is the prize. */
  claw: on('corner', 4, (s) => {
    s.put(0, 1.7, 12.3); s.put(1, 5.2, 10.6); s.put(2, 7.6, 11.9); s.put(3, 8.6, 9.4);
  }, { 0: [wait(0.5, { aim: PI }), press(attack, PI), wait(6)] }),
  /** Three reels, and no refunds. */
  slots: on('strip', 4, (s) => {
    s.put(0, 19.6, 4.1); s.put(1, 21.6, 4.9); s.put(2, 17.6, 5.2); s.put(3, 20.4, 6.4);
  }, { 0: [wait(0.5, { aim: -PI / 2 }), press(attack, -PI / 2), wait(6)] }, { seed: 5 }),
  /** Four metres of golden duck, and somebody who will not leave it alone. */
  lean: on('strip', 4, (s) => {
    s.put(0, 14, 3.4); s.put(1, 15.6, 6); s.put(2, 12.4, 6.4); s.put(3, 17, 8);
    s.w.mascot.fall();
  }, {}),
  /** It was there first. */
  ball: on('yard', 4, (s) => {
    s.put(0, 5.4, 8.4); s.put(1, 1.6, 6.3); s.put(2, 9.2, 7.6); s.put(3, 11.2, 5.2, 100, 2.4);
  }, { 0: [wait(1), go(5.6, 6.1), wait(4)] }, { gigs: true, from: 2 }),
  /** Along the belt, and off the end of it. */
  belt: on('yard', 3, (s) => {
    s.put(0, 4.4, 11.4); s.put(1, 7.6, 12.5, 100, 0.26); s.put(2, 12.6, 10.4); s.w.spawn('trash', 5.6, 12.5, 0.3, -1);
  }, { 0: [wait(0.4), go(5.4, 12.5), wait(4)] }),
  /** Ask, and it plays. */
  bass: on('district', 6, (s) => {
    s.put(0, 3.8, 24.4); s.put(1, 7, 25); s.put(2, 8.6, 27.4); s.put(3, 10.6, 25.6); s.put(4, 8.4, 24); s.put(5, 15, 27);
  }, { 0: [wait(0.6), go(3.9, 23.6, 0.2), press(attack, PI), wait(4)] }),
  /** You asked for a car. */
  valet: on('district', 4, (s) => {
    s.put(0, 11.7, 14); s.put(1, 13.4, 15.4); s.put(2, 10, 16.4); s.put(3, 9, 19);
  }, { 0: [wait(0.5, { aim: -PI / 2 }), press(attack, -PI / 2), wait(5)] }),
};
