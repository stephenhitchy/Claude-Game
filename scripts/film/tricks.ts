import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { Staged } from './staged.ts';
import { go, leap, on, press, towards, wait } from './yard.ts';

/**
 * What each street does that no other street does, one thing at a time. Real
 * rules, like the yard's scenes, and checked the same way (tests/unit/demo.test.ts).
 *   npm run film -- staged:claw --you=1
 *   npm run portable -- --yard       a tour of all of them, in one file
 */
const { attack, interact, jump } = BUTTON;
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
  /** The high board, held down, and everybody who was having a quiet swim. */
  board: on('penthouse', 5, (s) => {
    s.put(0, 19.2, 10.4, 100, 2.6); s.put(1, 13.4, 9.6, 100, 0.04); s.put(2, 14.6, 11.4, 100, 0.04); s.put(3, 12.2, 10.8, 100, 0.04); s.put(4, 11.4, 6.8, 100, 0.9);
  }, { 0: [wait(0.5), go(16.4, 10.4), (_me, t) => (t > 0.9 ? null : { buttons: jump }), (me, t) => (t > 1.6 ? null : { ...towards(me, 13.6, 10.4) }), wait(3)] }),
  /** It says not to on the sign. */
  toaster: on('penthouse', 5, (s) => {
    s.put(0, 9.3, 6.4, 100, 0.9); s.put(1, 12, 9.4, 100, 0.04); s.put(2, 13.6, 10.8, 100, 0.04); s.put(3, 10.8, 11, 100, 0.04); s.put(4, 6.4, 8.6, 100, 0.9);
  }, { 0: [wait(0.5, { aim: PI / 2 }), press(interact, PI / 2), wait(0.8, { aim: 1.1 }), press(attack, 1.1), wait(4)] }),
  /** The quick way up to the bar. */
  awning: on('penthouse', 4, (s) => {
    s.put(0, 23.2, 6.4); s.put(1, 21.6, 1.8, 100, 2.5); s.put(2, 24.4, 1.6, 100, 2.5); s.put(3, 21, 7.4);
  }, { 0: [wait(0.6), leap(23.2, 4.1, 0.2), (_me, t) => (t > 0.12 ? null : {}), (me, t) => (t > 1.6 ? null : { ...towards(me, 23, 1.6), buttons: t < 0.5 ? jump : 0 }), wait(2)] }),
  /** Forty floors of kitchens have to breathe out somewhere. */
  fan: on('penthouse', 4, (s) => {
    s.put(0, 23.4, 7.4); s.put(1, 21, 9.6); s.put(2, 25, 7); s.put(3, 23.3, 9.2);
  }, { 0: [wait(1), go(23.4, 9.2, 0.15), wait(1.4), go(22.6, 14, 0.4)] }),
  /** In at one end and out at the other. */
  weir: on('canal', 4, (s) => {
    s.put(0, 21.4, 12.8, 100, 0.04); s.put(1, 3.4, 6.4, 100, 1.2); s.put(2, 24.6, 10.6, 100, 0.04); s.put(3, 6, 5, 100, 1.2);
  }, {}),
  /** The bridge goes up, the barge goes under, and nobody was asked. */
  bridge: on('canal', 6, (s) => {
    s.put(0, 13.4, 11.4, 100, 1.6); s.put(1, 14.2, 13.4, 100, 1.6); s.put(2, 4.6, 12.4, 100, 1.05); s.put(3, 10.6, 7.6, 100, 1.2); s.put(4, 12.6, 12.6, 100, 0.04); s.put(5, 17.4, 8, 100, 1.2);
  }, { 4: [go(7.4, 12.5), wait(4)] }, { from: 2.4 }),
};
