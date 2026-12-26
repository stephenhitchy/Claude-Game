import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { Staged } from './staged.ts';
import { go, leap, on, press, type Step, towards, wait } from './yard.ts';

/**
 * What each street does that no other street does, one thing at a time. Real
 * rules, like the yard's scenes, and checked the same way (tests/unit/demo.test.ts).
 *   npm run film -- staged:claw --you=1
 *   npm run portable -- --yard       a tour of all of them, in one file
 */
const { attack, interact, jump } = BUTTON;
const { PI } = Math;

/** Keeps heading for a place until it is underneath. Whoever holds jump gets the whole of the bounce. */
const over = (x: number, y: number, near = 0.7): Step => (me) => (Math.hypot(x - me.body.x, y - me.body.y) < near && me.body.vz <= 0 && me.body.z < 1.3 ? null : { ...(Math.hypot(x - me.body.x, y - me.body.y) < 0.25 ? {} : towards(me, x, y)), buttons: me.body.vz > 2 || me.body.z < 1.6 ? jump : 0 });

export const TRICK_SCENES: Record<string, () => Staged> = {
  /** They go round, and they have never once stopped. */
  cart: on('mine', 5, (s) => {
    s.put(0, 14.2, 5.9); s.put(1, 8.7, 5.9, 100, 0.95); s.put(2, 16.6, 4.4); s.put(3, 21, 11.4); s.put(4, 22.6, 5.2);
  }, { 0: [wait(1.4), wait(3)], 2: [wait(0.6, { aim: PI }), wait(4)] }),
  /** Nobody has found the bottom. Several have looked. */
  hole: on('mine', 4, (s) => {
    s.put(0, 9.3, 10.4); s.put(1, 10.15, 10.4); s.put(2, 13.9, 10.4, 100, 0.14); s.put(3, 21.8, 9.4);
  }, { 0: [wait(0.8, { aim: 0 }), press(attack, 0), wait(4)], 2: [wait(2.2), go(13.9, 5.6), wait(2)] }),
  /** Loud noises, underground, among barrels. */
  cavein: on('mine', 5, (s) => {
    s.put(0, 6.4, 6.9); s.put(1, 4.2, 10); s.put(2, 5, 8); s.put(3, 6.9, 11.2); s.put(4, 2, 9.2);
  }, { 0: [wait(0.7, { aim: PI / 2 }), press(attack, PI / 2), wait(0.4), press(attack, PI / 2), wait(4)] }),
  /** There is a log. Nobody is using the log. */
  hop: on('forest', 4, (s) => {
    s.put(0, 9, 15); s.put(1, 4.1, 12.4, 100, 0.14); s.put(2, 26.4, 14.8); s.put(3, 13.4, 6.4);
  }, { 0: [wait(0.5), (me, t) => (t > 0.2 ? null : { ...towards(me, 9, 11.6), buttons: jump }), over(9, 11.6), over(12.7, 10), over(16.4, 11.7), over(20.3, 10.2), over(24, 11.6), go(26, 14.8), wait(3)] }),
  /** It has been here longer than the path has. */
  flytrap: on('forest', 4, (s) => {
    s.put(0, 17.4, 16.2); s.put(1, 12.2, 16); s.put(2, 14.8, 18.4); s.put(3, 19.4, 15.2);
  }, { 0: [wait(0.6), go(15.3, 15.7, 0.2), wait(5)], 1: [wait(3.6), go(13.9, 15.7, 0.2), wait(3)] }),
  /** Three tiers, forty candles and one nail. */
  chandelier: on('manor', 6, (s) => {
    s.put(0, 18.3, 8.5); s.put(1, 13.5, 10.4); s.put(2, 12.4, 11.4); s.put(3, 15.8, 12.2); s.put(4, 11, 8.6); s.put(5, 9.4, 1.6, 100, 2.4);
  }, { 0: [wait(0.7, { aim: -PI / 2 }), press(attack, -PI / 2), wait(4)] }),
  /** The first owner would like a word. */
  ghost: on('manor', 5, (s) => {
    s.put(0, 22.7, 7.6); s.put(1, 20.4, 7.4); s.put(2, 25.2, 6.6); s.put(3, 21.6, 2.2); s.put(4, 24.8, 2.2);
  }, {}, { gigs: true, from: 6, seed: 8 }),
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
  /* ---------- the big ones, each on a different map ---------- */
  geese: on('district', 6, (s) => {
    s.put(0, 9, 26); s.put(1, 11.4, 24); s.put(2, 6.8, 27.6); s.put(3, 13, 28); s.put(4, 8.4, 23.4); s.put(5, 16, 22.4);
    s.w.shows.start('geese');
    Object.assign(s.w.shows.now!, { x: 9.4, y: 26, a: -0.3 });
  }, { 0: [wait(2.2), go(6, 21.6)], 5: [wait(2.6), go(8, 21)] }),
  laser: on('strip', 5, (s) => {
    s.put(0, 9, 7.2); s.put(1, 11.6, 9.4); s.put(2, 6.2, 10.4); s.put(3, 14.4, 5.8); s.put(4, 8.6, 4);
    s.w.shows.start('laser');
    Object.assign(s.w.shows.now!, { x: 9.4, y: 7 });
  }, { 0: [wait(2), go(15, 7.4), go(20, 8.2), go(26, 6)] }),
  pigeons: on('corner', 4, (s) => {
    s.put(0, 8.6, 7); s.put(1, 12.4, 6.4); s.put(2, 5, 9.8); s.put(3, 14, 10); s.give(0, 'bat'); s.owl(0).hand!.charges = 99;
    s.w.shows.start('pigeons');
  }, { 0: [wait(3.4), ...Array.from({ length: 16 }, (_, i): Step => (_me, t) => (t > 0.75 ? null : { aim: i * 1.9, buttons: t < 0.1 ? attack : 0 }))] }),
  parcel: on('canal', 5, (s) => {
    s.put(0, 13.4, 6.8, 100, 1.2); s.put(1, 16.4, 6.9, 100, 1.2); s.put(2, 8.4, 6.2, 100, 1.2); s.put(3, 15.6, 5, 100, 1.2); s.put(4, 12.4, 5, 100, 1.2); s.give(0, 'bat'); s.owl(0).hand!.charges = 99;
    s.w.shows.start('parcel');
    Object.assign(s.w.shows.now!, { x: 14.9, y: 6.8 });
  }, { 0: [wait(8), go(13.7, 6.8, 0.12), ...Array.from({ length: 16 }, (): Step => (me, t, w) => {
    // It slides when it is hit, so go after it.
    const box = [...w.things.values()].find((q) => q.kind === 'parcel');
    return t > 0.6 || !box ? null : { ...towards(me, box.x, box.y), buttons: t < 0.1 ? attack : 0 };
  })] }),
  slipper: on('penthouse', 6, (s) => {
    s.put(0, 12.4, 14.4, 100, 0.9); s.put(1, 14, 15.2, 100, 0.9); s.put(2, 10, 5.4, 100, 0.9); s.put(3, 17.4, 14, 100, 0.9); s.put(4, 12, 18.6); s.put(5, 6.4, 9, 100, 0.9);
    s.w.shows.start('slipper');
  }, { 0: [wait(3.6), go(16.6, 14.6), go(10, 14.2), go(16.6, 14.4), go(10, 14.2), go(16, 14.4)] }),
};
