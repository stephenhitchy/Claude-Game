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
  /* Dead Letter, which is a greybox: the shapes and the rules are real, and nothing else is. */
  /** Somebody has gone down for the good one. Somebody else is standing next to a lever. */
  load: on('deadletter', 4, (s) => {
    s.put(0, 20.7, 12.9, 100, 7.6); s.put(1, 14.4, 17.9, 100, 2.18); s.put(2, 7.5, 18.7, 100, 5.5); s.put(3, 9.6, 15, 100, 0);
  }, { 0: [wait(1.7, { aim: PI * 0.75 }), press(attack, 0), wait(9, { aim: PI * 0.75 })], 1: [wait(0.3), go(15.4, 16.2), go(17.3, 14.9, 0.25), wait(9, { aim: 0 })] }),
  /** The belts go one way until somebody would rather they did not. The parcels have no opinion. */
  sorter: on('deadletter', 4, (s) => {
    s.put(0, 25.9, 18.7, 100, 1.9); s.put(1, 13.2, 11.5, 100, 2.18); s.put(2, 23.5, 15.4, 100, 2.18); s.put(3, 7.5, 18.9, 100, 5.5);
  }, { 0: [wait(2.6, { aim: -PI / 2 }), press(attack, -PI / 2), wait(9, { aim: -PI / 2 })], 1: [wait(12, { aim: 0 })], 2: [wait(12, { aim: PI / 2 })] }),
  /** Up the lockers, through the ceiling, up to the crane, onto the load, and down on top of it all. No stairs. */
  lockers: on('deadletter', 3, (s) => {
    s.put(0, 1.7, 7.2, 100, 1.9); s.put(1, 17.6, 14.75, 100, 1.15); s.put(2, 21, 21, 100, 1.9);
  }, { 0: [wait(0.4), go(1.9, 5.5), leap(3.3, 5.5), wait(0.15), leap(4.5, 5.2), wait(0.15), leap(6.5, 4.6, 0.3), go(7, 7), go(5.7, 9), go(5.5, 18.6), go(7.1, 18.6), go(7.1, 13.3), go(16.6, 13.2), go(17.5, 15.3), wait(0.5, { aim: PI / 2 }), go(15.2, 15.4), wait(3)] }),
  /** It comes up behind the windows, where nobody at the windows is looking. */
  freight: on('deadletter', 3, (s) => {
    s.put(0, 14.7, 4.4, 100, 1.9); s.put(1, 15.2, 7, 100, 5.5); s.put(2, 20, 19.8, 100, 1.9); s.give(0, 'bat');
  }, { 0: [(me, _t, w) => (w.solids.some((q) => q.kind === 'rect' && q.w === 2.3 && (q.z ?? 0) < 1.95 && (q.vel?.z ?? 1) === 0) || me.body.y < 3 ? null : { aim: -PI / 2 }), go(14.75, 1.8, 0.2), (me) => (me.body.z > 5.4 ? null : { aim: PI / 2 }), go(14.9, 5.6, 0.4), press(attack, PI / 2), wait(4, { aim: PI / 2 })], 1: [wait(20, { aim: PI / 2 })] }),
  /** There is a gap in the fence. There is nothing on the other side of it. */
  fence: on('deadletter', 3, (s) => {
    s.put(0, 29.6, 25, 100, 0.9); s.put(1, 29.7, 27.6, 100, 0.9); s.put(2, 23, 26, 100, 1.9); s.give(0, 'bat');
  }, { 0: [wait(0.7, { aim: PI / 2 }), go(29.7, 26.3, 0.25), press(attack, PI / 2), wait(5, { aim: PI / 2 })] }),
  /** They go round, and they have never once stopped. */
  cart: on('mine', 5, (s) => {
    s.put(0, 15.4, 4.7); s.put(1, 7.5, 4.7, 100, 0.95); s.put(2, 17.6, 6.8); s.put(3, 21, 8.6); s.put(4, 12.4, 7);
  }, { 0: [wait(1.4), wait(3)], 2: [wait(0.6, { aim: PI }), wait(4)] }),
  /** Nobody has found the bottom. Several have looked. */
  hole: on('mine', 4, (s) => {
    s.put(0, 12.4, 14.2); s.put(1, 13.3, 14.2); s.put(2, 16.8, 12.4, 100, 0.14); s.put(3, 22.8, 13);
  }, { 0: [wait(0.8, { aim: 0 }), press(attack, 0), wait(4)], 2: [wait(2.2), go(16.8, 17.6), wait(2)] }),
  /** Loud noises, underground, among barrels. */
  cavein: on('mine', 5, (s) => {
    s.put(0, 30.6, 5.6); s.put(1, 28.6, 4.6); s.put(2, 29, 2.2); s.put(3, 31.6, 2.4); s.put(4, 27.6, 4);
  }, { 0: [wait(0.7, { aim: -PI / 2 + 0.3 }), press(attack, -PI / 2 + 0.3), wait(0.4), press(attack, -PI / 2 + 0.3), wait(0.4), press(attack, -PI / 2 - 0.4), wait(4)] }),
  /** There is a log. Nobody is using the log. */
  hop: on('forest', 4, (s) => {
    s.put(0, 7.4, 17); s.put(1, 3.6, 12.4, 100, 0.14); s.put(2, 20.6, 13.6); s.put(3, 16.4, 11.4);
  }, { 0: [wait(0.5), (me, t) => (t > 0.2 ? null : { ...towards(me, 10.7, 17), buttons: jump }), over(10.7, 17), over(15.8, 18.7), over(20, 18.4), go(22.2, 14.6), wait(3)] }),
  /** It has been here longer than the path has. */
  flytrap: on('forest', 4, (s) => {
    s.put(0, 14.4, 5.6); s.put(1, 9.2, 7.8); s.put(2, 11.6, 9.6 - 1.2); s.put(3, 16.6, 6.2 + 1.4);
  }, { 0: [wait(0.6), go(12.2, 6.7, 0.2), wait(5)], 1: [wait(3.6), go(11.2, 6.7, 0.2), wait(3)] }),
  /** Three tiers, forty candles and one nail. */
  chandelier: on('manor', 6, (s) => {
    s.put(0, 13, 9.5); s.put(1, 18, 10.4); s.put(2, 17, 11.4); s.put(3, 19.2, 11.2); s.put(4, 18.4, 9.6); s.put(5, 18.6, 1.6, 100, 2.6);
  }, { 0: [wait(0.7, { aim: -PI / 2 }), press(attack, -PI / 2), wait(4)] }),
  /** The first owner would like a word. */
  ghost: on('manor', 5, (s) => {
    s.put(0, 27.6, 5.8); s.put(1, 26, 3.6); s.put(2, 31, 5.2); s.put(3, 26.6, 6.6); s.put(4, 30, 7);
  }, {}, { gigs: true, from: 6, seed: 27 }),
  /** The night train goes under the corner every thirteen seconds. */
  grate: on('corner', 4, (s) => {
    s.put(0, 6.1, 11.1); s.put(1, 6.8, 11.2); s.put(2, 4.4, 11.6); s.put(3, 8.4, 10.4); s.w.spawn('trash', 6.4, 10.9, 0, -1);
  }, { 0: [wait(4)], 2: [wait(1.9), go(6.4, 11.1)] }, { from: 4.6 }),
  /** Somebody puts a coin in. Somebody else is the prize. */
  claw: on('corner', 4, (s) => {
    s.put(0, 1.7, 12.3); s.put(1, 5.2, 10.6); s.put(2, 9, 11.2); s.put(3, 8.6, 9.4);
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
    s.put(0, 5.7, 9.3, 100, 2.6); s.put(1, 9.9, 11.3, 100, 0.04); s.put(2, 10.7, 10.3, 100, 0.04); s.put(3, 9.2, 10.6, 100, 0.04); s.put(4, 13.6, 6.4, 100, 0.9);
  }, { 0: [wait(0.5), go(8.5, 9.35), (_me, t) => (t > 0.9 ? null : { buttons: jump }), (me, t) => (t > 1.6 ? null : { ...towards(me, 11.4, 10.8) }), wait(3)] }),
  /** It says not to on the sign. */
  toaster: on('penthouse', 5, (s) => {
    s.put(0, 9.4, 6.4, 100, 0.9); s.put(1, 13.2, 10.4, 100, 0.04); s.put(2, 14.6, 9.6, 100, 0.04); s.put(3, 9.8, 10.8, 100, 0.04); s.put(4, 6.4, 8.6, 100, 0.9);
  }, { 0: [wait(0.5, { aim: PI / 2 }), press(interact, PI / 2), wait(0.8, { aim: 1.1 }), press(attack, 1.1), wait(4)] }),
  /** The quick way up to the bar. */
  awning: on('penthouse', 4, (s) => {
    s.put(0, 29.6, 7.4, 100, 1.2); s.put(1, 27, 12.6, 100, 2.6); s.put(2, 31, 11.4, 100, 2.6); s.put(3, 27.6, 6.4, 100, 1.2);
  }, { 0: [wait(0.6), leap(29.6, 9.4, 0.2), (_me, t) => (t > 0.12 ? null : {}), (me, t) => (t > 1.6 ? null : { ...towards(me, 29.4, 12), buttons: t < 0.5 ? jump : 0 }), wait(2)] }),
  /** Forty floors of kitchens have to breathe out somewhere. */
  fan: on('penthouse', 4, (s) => {
    s.put(0, 2, 10.4); s.put(1, 3.2, 8.2); s.put(2, 3.8, 12.6); s.put(3, 2, 12.4);
  }, { 0: [wait(1), go(2, 12.3, 0.15), wait(1.4), go(2, 15.4, 0.4)] }),
  /** In at one end and out at the other. */
  weir: on('canal', 4, (s) => {
    s.put(0, 29.6, 12.4, 100, 0.04); s.put(1, 3.4, 8, 100, 1.2); s.put(2, 31.8, 11.4, 100, 0.04); s.put(3, 9.6, 6.2, 100, 1.2);
  }, {}),
  /** The bridge goes up, the barge goes under, and nobody was asked. */
  bridge: on('canal', 6, (s) => {
    s.put(0, 11.3, 11, 100, 1.6); s.put(1, 12.1, 13, 100, 1.6); s.put(2, 4.6, 11.9, 100, 1.05); s.put(3, 9, 6.6, 100, 1.2); s.put(4, 10.6, 12.2, 100, 0.04); s.put(5, 15.4, 8, 100, 1.2);
  }, { 4: [go(6.4, 12), wait(4)] }, { from: 2.4 }),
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
    s.put(0, 9.6, 6, 100, 1.2); s.put(1, 13.4, 7.4, 100, 1.2); s.put(2, 9.6, 3.4, 100, 1.2); s.put(3, 13.2, 5.8, 100, 1.2); s.put(4, 11.6, 2.6, 100, 1.2); s.give(0, 'bat'); s.owl(0).hand!.charges = 99;
    s.w.shows.start('parcel');
    Object.assign(s.w.shows.now!, { x: 11.2, y: 6.2 });
  }, { 0: [wait(8), go(10, 6.2, 0.12), ...Array.from({ length: 16 }, (): Step => (me, t, w) => {
    // It slides when it is hit, so go after it.
    const box = [...w.things.values()].find((q) => q.kind === 'parcel');
    return t > 0.6 || !box ? null : { ...towards(me, box.x, box.y), buttons: t < 0.1 ? attack : 0 };
  })] }),
  slipper: on('penthouse', 6, (s) => {
    s.put(0, 11.4, 13.9, 100, 0.9); s.put(1, 13.4, 13.9, 100, 0.9); s.put(2, 9.4, 5.4, 100, 0.9); s.put(3, 16, 13.8, 100, 0.9); s.put(4, 12, 18.6); s.put(5, 7.2, 11, 100, 0.9);
    s.w.shows.start('slipper');
  }, { 0: [wait(3.6), go(16, 13.9), go(10.4, 13.9), go(16, 13.9), go(10.4, 13.9), go(15.6, 13.9)] }),

  /* ---------- rooms, and what is wrong with them ---------- */
  /** One bookcase takes the rest with it. */
  dominoes: on('manor', 4, (s) => {
    s.put(0, 0.9, 8.3); s.put(1, 7.4, 8); s.put(2, 5.8, 8.8); s.put(3, 5, 5.4);
  }, { 0: [wait(0.6, { aim: 0 }), ...[0, 1, 2].flatMap(() => [press(attack, 0), wait(0.45)]), wait(3)] }),
  /** There is nobody in there. */
  armor: on('manor', 4, (s) => {
    const suit = s.w.map.layout.find((p) => p.kind === 'armor')!;
    const a = suit.turn ?? 0;
    s.put(0, suit.x + Math.cos(a) * 3.6, suit.y + Math.sin(a) * 3.6, 100, suit.z ?? 0); s.put(1, 11, 10); s.put(2, 14, 10); s.put(3, 16, 13);
  }, { 0: [wait(0.8), (me, t, w) => { const p = w.map.layout.find((q) => q.kind === 'armor')!; return t > 0.5 ? null : towards(me, p.x, p.y); }, wait(4)] }),
  /** It belongs in a museum. */
  boulder: on('forest', 4, (s) => {
    s.put(0, 26.8, 6.4 - 0.4); s.put(1, 22.2, 5.2); s.put(2, 24.6, 9.5); s.put(3, 26.4, 14.6);
  }, { 0: [wait(0.5), go(26.8, 5.3, 0.2), wait(6)], 1: [wait(1.9), go(22.2, 9.4), go(26.6, 9.6), go(26.8, 13)] }),
  /** Over the river, on something that is holding on to something. */
  vine: on('forest', 3, (s) => {
    s.put(0, 6.6, 7.4); s.put(1, 9.2, 7.4); s.put(2, 5, 16);
  }, { 0: [wait(0.6), go(6.6, 8.4, 0.2), (me, t) => (t > 0.2 ? null : { ...towards(me, 6.6, 9.4), buttons: jump }), wait(4)] }),
  /** The pool goes all the way to the edge. So does the wave. */
  wave: on('penthouse', 6, (s) => {
    s.put(0, 14.2, 6.1, 100, 0.9); s.put(1, 12.4, 9.4, 100, 0.04); s.put(2, 13.8, 11.4, 100, 0.04); s.put(3, 11.2, 10.8, 100, 0.04); s.put(4, 16, 9.2, 100, 0.04); s.put(5, 10.4, 6.4, 100, 0.9);
  }, { 0: [wait(1, { aim: PI / 2 }), press(attack, PI / 2), wait(6)] }),
  /** It is only parked. */
  rotor: on('penthouse', 5, (s) => {
    s.put(0, 27.6, 4.6, 100, 1.2); s.put(1, 31.6, 5.4, 100, 1.2); s.put(2, 29.4, 6.8, 100, 1.2); s.put(3, 30, 2.4, 100, 1.2); s.put(4, 30.4, 11.6, 100, 2.6);
  }, {}, { from: 12 }),
  /** One lever, one lock, no water. */
  sluice: on('canal', 5, (s) => {
    s.put(0, 17, 23.1, 100, 1.2); s.put(1, 15.6, 15.2, 100, 1.2); s.put(2, 16, 20.6, 100, 0.04); s.put(3, 18.6, 15.2, 100, 1.2); s.put(4, 19.2, 18, 100, 0.04);
  }, { 0: [wait(0.8, { aim: PI / 2 }), press(attack, PI / 2), wait(6)] }),
  /** Faster, please. */
  carousel: on('canal', 5, (s) => {
    s.put(0, 29.4, 6.6, 100, 1.2); s.put(1, 33.1, 2.2, 100, 1.35); s.put(2, 34.8, 4.4, 100, 1.35); s.put(3, 32.4, 5.8, 100, 1.35); s.put(4, 28.2, 3.8, 100, 1.2);
  }, { 0: [wait(1.6, { aim: -PI / 2 }), press(attack, -PI / 2), wait(5)] }),
  /** In the show home, everything is plasterboard. */
  walls: on('site', 5, (s) => {
    s.put(0, 22.6, 17.4); s.put(1, 21.7, 17.5); s.put(2, 27, 18); s.put(3, 21, 20); s.put(4, 17.9, 19.6); s.give(0, 'bat'); s.owl(0).hand!.charges = 99;
  }, { 0: [wait(0.9, { aim: PI }), press(attack, PI), wait(1, { aim: PI }), go(23.6, 17.9), wait(0.2, { aim: 0 }), (_me, t) => (t > 0.5 ? null : { x: 1, y: 0.05, dash: t < 0.1, aim: 0 }), wait(3)] }),
  /** The driver is at lunch. */
  digger: on('site', 5, (s) => {
    s.put(0, 13.4, 20.4); s.put(1, 10.6, 23.4); s.put(2, 8.8, 21.4); s.put(3, 12.4, 18); s.put(4, 11, 20.8, 100, 0.44);
  }, {}, { from: 10 }),
  /** Three doors, one toilet. */
  loos: on('site', 3, (s) => {
    s.put(0, 9.8, 15.4); s.put(1, 11.4, 15); s.put(2, 12.6, 17.4);
  }, { 0: [wait(0.5), (me, t) => (t > 5.5 ? null : me.body.y > 26 ? {} : me.body.x < 7.8 ? towards(me, 6.3, 21.4) : me.body.x < 14 ? towards(me, 8.6, 12.9) : towards(me, 25.6, 24.3))] }),
  /** It is only held up by the one string. */
  disco: on('district', 6, (s) => {
    s.put(0, 1.6, 28.6, 100, 1.2); s.put(1, 11.6, 26.4); s.put(2, 8.6, 27.4, 100, 0.14); s.put(3, 13.6, 25.4); s.put(4, 6.4, 25, 100, 0); s.put(5, 11, 22.4);
  }, { 0: [wait(0.9, { aim: PI }), press(attack, PI), wait(6)] }),
  /** Doors to manual. */
  exit: on('airport', 6, (s) => {
    s.put(0, 17.4, 15.8, 100, 1.6); s.put(1, 8.6, 17.4, 100, 1.6); s.put(2, 14, 17.2, 100, 1.6); s.put(3, 11.4, 17.4, 100, 1.6); s.put(4, 19.6, 23); s.put(5, 11.4, 20, 100, 1.6);
  }, { 0: [wait(1, { aim: 0 }), press(attack, 0), wait(8)] }, { from: 6 }),
  /** Please stand behind the yellow line. */
  engine: on('airport', 5, (s) => {
    s.put(0, 16.4, 21.4); s.put(1, 7.6, 21); s.put(2, 17.2, 20.6); s.put(3, 14.8, 24.4); s.put(4, 11.2, 23.6, 100, 1.6);
  }, {}, { from: 7.6 }),
  /** Same time as the wind. They have an understanding. */
  tumble: on('desert', 5, (s) => {
    s.put(0, 14.4, 9.6, 100, 0.03); s.put(1, 2.6, 10.9, 100, 0.03); s.put(2, 6.4, 11, 100, 0.03); s.put(3, 15.4, 13.4); s.put(4, 9.4, 13.2);
  }, {}, { from: 8 }),
  /** It has thrown the mayor. */
  bull: on('desert', 5, (s) => {
    s.put(0, 10.2, 6.4); s.put(1, 8.8, 6.4, 100, 0.75); s.put(2, 5.4, 6.8); s.put(3, 6.4, 5.2); s.put(4, 9, 1.4, 100, 2.4);
  }, { 0: [wait(1.4, { aim: -PI / 2 }), press(attack, -PI / 2), wait(5)] }),
  /** It does not stop. It has never stopped. */
  train: on('desert', 5, (s) => {
    s.put(0, 21, 21.9); s.put(1, 27, 22.4); s.put(2, 19.6, 19.6); s.put(3, 23.2, 23.4); s.put(4, 12, 20);
  }, { 4: [wait(1.4), go(12, 21.8), wait(3)] }),
  /** No more bets. */
  roulette: on('casino', 6, (s) => {
    s.put(0, 9.9, 11, 100, 0); s.put(1, 7.8, 12.4, 100, 0.22); s.put(2, 4.4, 14.6, 100, 0.22); s.put(3, 4, 10.8, 100, 0.22); s.put(4, 6.4, 10, 100, 0.22); s.put(5, 11.4, 14.6);
  }, { 0: [wait(1.6, { aim: -PI / 2 }), press(attack, -PI / 2), wait(6)] }),
  /** Somebody has to be the ball. */
  pinball: on('casino', 4, (s) => {
    s.put(0, 17, 18.9, 100, 0.05); s.put(1, 21.9, 27.6, 100, 0.05); s.put(2, 14, 21.8, 100, 0.05); s.put(3, 11.4, 20);
  }, { 0: [wait(0.5), (_me, t) => (t > 6 ? null : { x: 0.2, y: 1 })], 2: [wait(1), (_me, t) => (t > 6 ? null : { x: 0.7, y: -0.6 })] }),
  /** Both sixes, until they stop. */
  dice: on('casino', 5, (s) => {
    s.put(0, 24, 14.8); s.put(1, 30, 11.4, 100, 0.9); s.put(2, 32.4, 10.8, 100, 0.9); s.put(3, 34.6, 16.4); s.put(4, 27.6, 14.6);
  }, { 0: [wait(0.8, { aim: -PI / 2 }), press(attack, -PI / 2), wait(6)] }),
  /** It does not check that you are a car. */
  wash: on('strip', 4, (s) => {
    s.put(0, 21.4, 15.1); s.put(1, 20.4, 14.6); s.put(2, 29, 14.4); s.put(3, 19.4, 15.6);
  }, { 0: [wait(0.5), go(23.4, 15.1), wait(4)], 1: [wait(1.4), go(23.4, 15.3), wait(4)] }),
  /** His name is Biscuit. */
  dog: on('yard', 5, (s) => {
    s.put(0, 14.8, 19.2); s.put(1, 16.8, 24, 100, 0.22); s.put(2, 10.4, 19.6); s.put(3, 15.6, 16.6); s.put(4, 8.4, 18.6);
  }, { 1: [wait(0.6), go(17, 24.2), wait(0.1, { aim: 0.5 }), press(attack, 0.5), wait(6)] }, { from: 1 }),
  /** Anything will do. A pan will do. */
  fetch: on('yard', 4, (s) => {
    s.put(0, 11.3, 20.4); s.put(1, 14.6, 17); s.put(2, 14.8, 19.6); s.put(3, 9, 18.2); s.give(0, 'pan');
  }, { 0: [wait(0.9, { aim: -PI / 2 }), press(BUTTON.alt, -PI / 2), wait(6)] }, { from: 1 }),
  /** In: a frying pan. Out: something worse. */
  compactor: on('yard', 5, (s) => {
    s.put(0, 29.6, 19.4); s.put(1, 31.4, 20); s.put(2, 26.2, 16.6); s.put(3, 28.8, 21.6); s.put(4, 27.6, 18.8); s.give(0, 'pan');
  }, { 0: [wait(0.4), go(30.4, 15.6), wait(8)] }, { from: 7.2 }),
  /** You can always let go of it. */
  magnet: on('yard', 5, (s) => {
    s.put(0, 20.9, 8.5); s.put(1, 25.8, 9.6); s.put(2, 26.8, 8.2); s.put(3, 24.6, 7); s.put(4, 23, 9.8); s.give(1, 'pan'); s.give(2, 'mic'); s.give(3, 'bat');
  }, { 0: [wait(0.8, { aim: -PI / 2 }), press(attack, -PI / 2), wait(8)] }, { from: 3 }),
  /** Do not sit in it. */
  ejector: on('yard', 4, (s) => {
    s.put(0, 4.8, 17); s.put(1, 5.4, 18.4); s.put(2, 6.4, 16); s.put(3, 1.6, 14.6);
  }, { 0: [wait(0.6), (me, t) => (me.body.z > 2 ? null : { ...towards(me, 2.5, 17), buttons: t < 0.1 ? BUTTON.jump : 0 }), wait(5)] }),
  /** Confidential. */
  shredder: on('yard', 5, (s) => {
    s.put(0, 19.4, 23.7); s.put(1, 27.6, 21.4); s.put(2, 23.2, 25.4); s.put(3, 31.4, 24); s.put(4, 20.6, 22.2); s.give(1, 'mic');
  }, { 0: [wait(0.5), go(22, 23.7), wait(5)], 1: [wait(2.6, { aim: PI }), wait(3)] }),
  /** Twice round. The view is good and the way down is quick. */
  wheel: on('strip', 5, (s) => {
    s.put(0, 3.4, 17.6); s.put(1, 5.4, 17); s.put(2, 6.6, 13.2); s.put(3, 8.4, 13); s.put(4, 4.3, 18.4, 100, 0.16);
  }, { 0: [wait(0.2), (me) => (me.body.z > 0.2 && me.body.x < 1.9 ? null : towards(me, 1.45, gondolaY(me))), (me) => (me.body.z > 5.2 ? null : {}), leap(6.4, 14, 1.4), wait(2)] }),
};
/** Where the lowest seat is, near enough to walk on to. */
function gondolaY(me: { body: { x: number; y: number } }): number {
  return Math.max(15.6, Math.min(17.7, me.body.y));
}
