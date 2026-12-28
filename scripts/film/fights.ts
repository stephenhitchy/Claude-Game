import { BUTTON } from '../../src/shared/sim/movement.ts';
import { TRIALS } from '../../src/shared/sim/ffa/trials.ts';
import type { Street } from '../../tests/helpers/street.ts';
import type { Staged } from './staged.ts';
import { go, on, press, type Step, towards, wait } from './yard.ts';

/**
 * Dead Letter, and what fighting in it can be: five things the building does to a fight, and four weapons as they are and
 * as the heavy trial has them. Real rules, and only the buttons are decided here (tests/unit/fights.test.ts plays them all, and
 * plays the first five again without the building's help, to show that it was the building).
 *   npm run film -- staged:cover --you=1
 */
const { attack, alt, jump } = BUTTON;
const { PI } = Math;
/** Keeps looking at somebody, and pulls the trigger every so often. */
const face = (who: number, secs: number, every = 0, from = 0.3): Step => (me, t, w) => {
  const o = w.fighters.get(who)!;
  return t > secs ? null : { aim: towards(me, o.body.x, o.body.y).aim, buttons: every && t > from && t % every < 0.07 ? attack : 0 };
};
/** Waits, facing somebody, and swings when they are near enough. */
const swat = (who: number, secs: number, near = 1.45): Step => (me, t, w) => {
  const o = w.fighters.get(who)!;
  const d = Math.hypot(o.body.x - me.body.x, o.body.y - me.body.y);
  return t > secs ? null : { aim: towards(me, o.body.x, o.body.y).aim, buttons: d < near && Math.floor(t * 30) % 8 < 2 ? attack : 0 };
};
const heavy = (s: Street): void => void (s.w.rules.tuning = TRIALS.heavy.tuning!);

/** The load comes down between them, and then it is something to stand behind. `pull` is whether anybody touches the lever. */
export const cover = (pull = true) => on('deadletter', 2, (s) => {
  s.put(0, 14.6, 21.1, 100, 1.9); s.give(0, 'magnum'); s.put(1, 17.4, 14.9, 100, 1.15); s.give(1, 'pan');
}, {
  0: [wait(0.8, { aim: -PI / 2 }), ...(pull ? [press(attack, -PI / 2)] : [wait(0.12)]), wait(1.1, { aim: -PI / 3 }), face(1, 4.4, 0.62, 0.2), wait(6, { aim: -PI / 3 })],
  1: [wait(1.1, { aim: PI / 2 }), go(18, 13.6, 0.2), wait(6, { aim: 2 })],
});
/** Backing away on a belt, and then the belt goes the other way. `pull` is somebody in Control. */
export const belts = (pull = true) => on('deadletter', 3, (s) => {
  s.put(0, 15.4, 5.9, 100, 5.5); s.put(1, 21, 18.8, 100, 2.18); s.put(2, 25.6, 18.6, 100, 1.9); s.give(2, 'bat'); s.give(1, 'magnum');
}, {
  0: [wait(0.3, { aim: PI / 2 }), ...(pull ? [press(attack, PI / 2)] : []), wait(9, { aim: PI / 2 })],
  1: [face(2, 1.9, 0.7), wait(8, { aim: 0 })],
  2: [swat(1, 9)],
});
/** Somebody standing about, and a rope between them and whatever happens to be going past. */
const tow = on('deadletter', 3, (s) => {
  s.put(0, 13.4, 21.4, 100, 1.9); s.give(0, 'plunger'); s.put(1, 14.6, 22.6, 100, 1.9); s.put(2, 7.6, 18.6, 100, 5.5);
}, { 0: [face(1, 0.9), (me, t, w) => (t > 0.07 ? null : { ...face(1, 1)(me, t, w)!, buttons: attack }), (me, t, w) => face(1, 9)(me, t, w)], 1: [wait(0.6, { aim: PI })] }, { from: 5.6 });
/** The load has been down for a while. It is about to go back up, and so is somebody else. */
const hoist = on('deadletter', 3, (s) => {
  s.put(0, 14.6, 13.2, 100, 0.95); s.give(0, 'plunger'); s.put(1, 17.5, 13.4, 100, 0.95); s.put(2, 20.7, 12.9, 100, 7.6);
  s.w.machines.cargo!.pull('load', -1);
  // It has been lying there. This is the end of that, and not the beginning.
  for (let i = 0; i < 180; i++) s.w.machines.cargo!.step();
}, { 0: [face(1, 1.1), wait(0.1, { aim: 0.36 }), press(attack, 0.36), wait(9, { aim: 0.4 })], 1: [wait(9, { aim: PI })] });
/** Somebody who has been hit a few times already, a bat, and a window. What is behind the window is the lever for the belt they were standing on. */
const AWAY = (247.5 * PI) / 180;
export const balcony = (hp = 60) => on('deadletter', 2, (s) => {
  s.put(1, 15, 17.6, hp, 2.18); s.put(0, 15 - Math.cos(AWAY) * 1.15, 17.6 - Math.sin(AWAY) * 1.15, 100, 2.18); s.give(0, 'bat');
}, {
  0: [wait(0.35, { aim: AWAY }), press(attack, AWAY), wait(9, { aim: -PI / 2 })],
  1: [(me, t) => (t > 1 && me.body.vz === 0 && me.body.stun <= 0 ? null : { aim: PI / 2 }), wait(0.5, { aim: PI / 2 }), (me, t) => (me.body.z < 5 || t > 3 ? null : go(15.3, 5.9, 0.25)(me, t, null!)), press(attack, PI / 2), wait(6, { aim: PI / 2 })],
});
/** Nobody with a long rifle and a balcony is looking straight down. */
const leapUp = on('deadletter', 2, (s) => {
  s.put(0, 9.6, 17, 100, 1.9); s.give(0, 'maul'); s.put(1, 6.5, 14.6, 100, 5.5); s.give(1, 'sniper');
}, {
  0: [wait(0.7, { aim: PI }), (me, t) => (t > 2.2 || (t > 1.2 && me.body.vz === 0) ? null : { ...(t > 0.35 ? towards(me, 6.6, 16.6) : { aim: PI }), buttons: (t < 0.1 ? jump : 0) | (t > 0.2 && t < 0.3 ? attack : 0) | (t > 1.2 ? jump : 0) }), go(6.5, 16, 0.3), face(1, 0.2), (me, t, w) => (t > 0.12 ? null : { ...face(1, 1)(me, t, w)!, buttons: attack }), wait(4)],
  1: [wait(9, { aim: 0.1, buttons: alt })],
});

/* ---------- the same buttons, twice ---------- */

const pair = (name: string, make: (more: (s: Street) => void) => () => Staged) => ({ [name]: make(() => {}), [`${name}-heavy`]: make(heavy) });
export const FIGHT_SCENES: Record<string, () => Staged> = {
  cover: cover(), belts: belts(), tow, hoist, balcony: balcony(), leapup: leapUp,
  /** Up, and then down, on top of somebody. */
  ...pair('plunge', (more) => on('deadletter', 2, (s) => {
    s.put(0, 3.4, 22.7, 100, 1.9); s.put(1, 7.6, 22.7, 100, 1.9); s.give(0, 'maul'); more(s);
  }, { 0: [wait(0.8, { aim: 0 }), (me, t) => (t > 0.3 && me.body.vz > 9 ? null : { ...towards(me, 7.6, 22.7), buttons: (t < 0.1 ? jump : 0) | (7.6 - me.body.x < 3 ? attack : 0) }), wait(5, { aim: 0 })] })),
  /** A second and a half of warning, all of it spent looking the other way. */
  ...pair('beam', (more) => on('deadletter', 2, (s) => {
    s.put(0, 5.4, 22.7, 100, 1.9); s.put(1, 12, 22.7, 100, 1.9); s.give(0, 'lance'); more(s);
  }, { 0: [wait(0.6, { aim: 0 }), (_me, t) => (t > 1.75 ? null : { aim: 0, buttons: attack }), wait(5, { aim: 0 })], 1: [wait(9, { aim: 1 })] })),
  /** It weighs what it weighs. */
  ...pair('barrel', (more) => on('deadletter', 2, (s) => {
    s.put(0, 4.6, 9.7, 100, 1.9); s.put(1, 9.8, 9.7, 100, 1.9); s.give(0, 'graviton'); more(s);
  }, { 0: [wait(0.5, { aim: 2.82 }), wait(0.9, { aim: 2.82, buttons: alt }), wait(0.9, { aim: 0, buttons: alt }), wait(0.12, { aim: 0, buttons: attack | alt }), wait(5, { aim: 0 })] })),
  /** In the air, where there is nothing to hold on to. */
  ...pair('jumper', (more) => on('deadletter', 2, (s) => {
    s.put(0, 3, 22.7, 100, 1.9); s.put(1, 12, 22.7, 100, 1.9); s.give(0, 'sniper'); more(s);
  }, { 0: [wait(0.5), (me, t, w) => (t > 0.55 ? null : { ...face(1, 2)(me, t, w)!, buttons: alt | (t > 0.46 ? attack : 0) }), wait(5, { aim: 0 })], 1: [wait(0.62), press(jump, PI), wait(6)] })),
};
