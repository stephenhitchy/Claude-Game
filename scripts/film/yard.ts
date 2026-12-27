import { Street } from '../../tests/helpers/street.ts';
import { aloft, BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { ChaosWorld, Fighter } from '../../src/shared/sim/chaos/world.ts';
import type { MapId } from '../../src/shared/sim/chaos/maps.ts';
import type { Staged } from './staged.ts';

/**
 * What terrain is for, one thing at a time, on the test yard. Real rules: only
 * the buttons are decided here. tests/unit/demo.test.ts plays every one of them
 * and checks that what it is called is what happens, so a film cannot lie.
 *   npm run film -- staged:climb --you=0
 *   npm run portable                       all of them, and a playable yard, in one file
 */
type Act = Record<number, Partial<Input>>;
const { attack, interact, jump } = BUTTON;

/** Walks somebody through a list of things to do, by where they are and not by the clock. */
class Script {
  private i = 0;
  private since = 0;
  constructor(private readonly slot: number, private readonly steps: ReadonlyArray<(me: Fighter, t: number, w: ChaosWorld) => Partial<Input> | null>) {}
  /** A step that returns null is finished. */
  next(w: ChaosWorld): Partial<Input> {
    const me = w.fighters.get(this.slot)!;
    while (this.i < this.steps.length) {
      const out = this.steps[this.i]!(me, this.since, w);
      if (out) {
        this.since += 1 / 30;
        return out;
      }
      this.i++;
      this.since = 0;
    }
    return {};
  }
}
export const towards = (me: Fighter, x: number, y: number): { x: number; y: number; aim: number } => {
  const [dx, dy] = [x - me.body.x, y - me.body.y];
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d, aim: Math.atan2(dy, dx) };
};
export type Step = (me: Fighter, t: number, w: ChaosWorld) => Partial<Input> | null;
export const go = (x: number, y: number, near = 0.3): Step => (me) => (Math.hypot(x - me.body.x, y - me.body.y) < near ? null : towards(me, x, y));
export const wait = (s: number, o: Partial<Input> = {}): Step => (_me, t) => (t >= s ? null : o);
/** Jumps, keeps going that way, and holds on to the button for as long as it is told. */
export const leap = (x: number, y: number, hold = 0.1): Step => (me, t) => (t > 0.15 && !aloft(me.body) ? null : { ...(Math.hypot(x - me.body.x, y - me.body.y) < 0.15 ? {} : towards(me, x, y)), buttons: t < hold ? jump : 0 });
export const press = (button: number, aim: number): Step => (_me, t) => (t >= 0.12 ? null : { aim, buttons: button });

/** `from` is how much of the round to skip, for things that run on the clock. */
export function on(map: MapId, n: number, set: (s: Street) => void, scripts: Record<number, Step[]>, o: { from?: number; seed?: number; gigs?: boolean } = {}): () => Staged {
  return () => {
    const s = new Street({ real: true, map, gigs: o.gigs ?? false, slots: Array.from({ length: n }, (_, i) => i), seed: o.seed ?? 7 });
    if (o.from) s.run(o.from);
    for (let i = 0; i < n; i++) s.put(i, 1.5 + i * 0.9, 12.2);
    s.events.length = 0;
    set(s);
    const acts = Object.entries(scripts).map(([slot, steps]) => [Number(slot), new Script(Number(slot), steps)] as const);
    return { street: s, inputs: () => Object.fromEntries(acts.map(([slot, a]) => [slot, a.next(s.w)])) as Act };
  };
}

const yard = (n: number, set: (s: Street) => void, scripts: Record<number, Step[]>) => on('yard', n, set, scripts);

export const YARD_SCENES: Record<string, () => Staged> = {
  /** Up a ramp, on foot, on to the roof. */
  ramp: yard(3, (s) => {
    s.put(0, 3.6, 3); s.put(1, 5.4, 3.6); s.put(2, 8.2, 3.5);
  }, { 0: [wait(0.4), go(4.1, 1.6), go(9.6, 1.6), go(10.6, 2.3), wait(3)] }),
  /** The road, a parked car, a container, and the container on top of that. */
  climb: yard(3, (s) => {
    s.put(0, 13.6, 11.2); s.put(1, 12, 10.6); s.put(2, 12.2, 6.6);
  }, { 0: [wait(0.4), go(13.6, 10.2, 0.15), leap(13.6, 8.7), wait(0.35), leap(15.7, 9.3), wait(0.35), leap(15.9, 7.1), wait(3)] }),
  /** Somebody upstairs, and somebody walking about underneath them. */
  under: yard(3, (s) => {
    s.put(0, 7.6, 5); s.put(1, 10.2, 3.7, 100, 2.4); s.put(2, 12.8, 4.6);
  }, { 0: [wait(0.3), go(10.2, 5), wait(0.8), go(12.6, 5.7)], 1: [go(10.2, 5), wait(1), go(10.2, 6.4), wait(2)], 2: [wait(1.2), go(10.2, 4.4), go(8, 4.4)] }),
  /** Off the highest thing there is, wings out, for as long as they last. */
  glide: yard(3, (s) => {
    s.put(0, 13, 0.8, 100, 4.9); s.put(1, 8, 5.6); s.put(2, 15, 6);
  }, { 0: [wait(0.8), leap(6.6, 6, 3), wait(2)] }),
  /** All of them at once, up and up again. Eight ways of making a scene about it. */
  panic: yard(8, (s) => {
    for (let i = 0; i < 8; i++) s.put(i, 1.6 + i * 1.02, 6.4);
  }, Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, [wait(0.5 + i * 0.12, { aim: Math.PI / 4 }), press(jump, Math.PI / 4), wait(0.3), press(jump, Math.PI / 4), wait(1.4), press(jump, Math.PI / 4), wait(0.3), press(jump, Math.PI / 4), wait(3)]]))),
  /** A jump that was never going to make it, and the second thoughts that did. Then the one without the second thoughts. */
  rescue: yard(3, (s) => {
    s.put(0, 11.4, 2.5, 100, 2.4); s.put(1, 12.4, 2.5, 100, 2.4); s.put(2, 7, 7.2);
  }, {
    0: [wait(0.6), go(10.8, 3.4), (me, t) => (t > 0.15 && !aloft(me.body) ? null : { ...towards(me, 10.4, 9), buttons: t < 0.08 || (t > 0.62 && t < 1.4) ? jump : 0 }), wait(3)],
  }),
  /** What the platforms look like from the street: something on every one of them, somebody helping themselves, and the wait. */
  shop: on('corner', 2, (s) => {
    s.put(0, 5, 7.2, 150); s.put(1, 13.4, 9.6);
    (['eyes', 'bat', 'plunger', 'mic'] as const).forEach((id, i) => s.w.supply.fill(s.w.supply.pads[i]!, i, id));
    s.w.supply.idle = false;
  }, { 0: [wait(1.6, { aim: 0 }), go(9, 7, 0.2), wait(1.6, { aim: 0.6 }), go(11.2, 10.4), wait(6, { aim: 0.2 })] }),
  /** The tall one by the gate, a bat, and somebody standing where it says not to. */
  stack: yard(4, (s) => {
    s.put(0, 22.5, 6.6); s.put(1, 17.25, 3.25); s.put(2, 19.1, 6.9); s.put(3, 15.2, 5.2); s.give(1, 'bat');
    (s.w.machines.works as unknown as { gates: Array<{ g: { slow?: number }; hp: number }> }).gates.find((g) => g.g.slow)!.hp = 5;
  }, { 0: [wait(5.4, { aim: -2.62 }), go(21, 6.4, 0.2), leap(19, 6), wait(3)], 1: [wait(0.8, { aim: 0 }), press(attack, 0), wait(6)], 2: [wait(6)], 3: [wait(5)] }),
  /** One bat, one edge, and a long time to think about it. Off the corner, off a tower, and into the canal. */
  over: on('corner', 3, (s) => {
    s.put(0, 9.6, 12.2, 100); s.put(1, 9.6, 11.25); s.put(2, 11.4, 9.6); s.give(1, 'bat'); s.give(2, 'pan');
  }, { 1: [wait(0.9, { aim: Math.PI / 2 }), press(attack, Math.PI / 2), wait(6, { aim: Math.PI / 2 })] }),
  tower: on('penthouse', 3, (s) => {
    s.put(0, 35.2, 18.6, 100); s.put(1, 34.25, 18.6); s.put(2, 31.6, 17); s.give(1, 'bat');
  }, { 1: [wait(0.9, { aim: 0 }), press(attack, 0), wait(6, { aim: 0 })] }),
  splash: on('canal', 3, (s) => {
    s.put(0, 10, 27.1, 100, 2); s.put(1, 10, 26.15, 100, 2); s.put(2, 12, 25, 100, 2); s.give(1, 'bat');
  }, { 1: [wait(0.9, { aim: Math.PI / 2 }), press(attack, Math.PI / 2), wait(6, { aim: Math.PI / 2 })] }),
  /** Off the roof, and on to somebody. */
  flop: yard(4, (s) => {
    s.put(0, 12.6, 1.7, 100, 2.4); s.put(1, 12.6, 4.6); s.put(2, 13.4, 5.2); s.put(3, 15.4, 5.4);
  }, { 0: [wait(0.5, { aim: Math.PI / 2 }), (me, t) => (t > 0.3 ? null : { ...towards(me, 12.6, 4.6), buttons: t < 0.1 ? jump : 0 }), press(attack, Math.PI / 2), wait(3)] }),
  /** A bin, from the road to the roof. A table, from the roof to the road. */
  toss: yard(4, (s) => {
    s.put(0, 5.6, 5.9); s.put(1, 10.2, 5.9, 100, 2.4); s.put(2, 10.2, 2.4, 100, 2.4); s.put(3, 12.9, 4.9); s.w.spawn('trash', 6.2, 5.9, 0, -1);
  }, {
    0: [wait(0.3, { aim: 0 }), press(interact, 0), wait(0.7, { aim: 0 }), press(attack, 0), wait(2)],
    2: [wait(1.9, { aim: 0 }), press(interact, -0.3), wait(0.8, { aim: 0.74 }), press(attack, 0.74), wait(2)],
  }),
  /** Four legs, two people on top, and two underneath with bats. */
  collapse: yard(4, (s) => {
    s.put(0, 9.4, 8.4, 100, 2.4); s.put(1, 10.9, 9, 100, 2.4); s.put(2, 7.85, 10.1); s.put(3, 12.6, 10.1); s.give(2, 'bat'); s.give(3, 'bat');
  }, {
    0: [wait(0.8), go(9.8, 8.8)],
    2: [wait(0.5, { aim: -0.25 }), press(attack, -0.25), wait(1.1, { aim: -0.25 }), press(attack, -0.25), wait(3, { aim: -0.25 })],
    3: [wait(1, { aim: -2.9 }), press(attack, -2.9), wait(1.1, { aim: -2.9 }), press(attack, -2.9), wait(3, { aim: -2.9 })],
  }),
  /** Up in the lift, and off along the roof. */
  lift: yard(3, (s) => {
    s.put(0, 15, 3.6); s.put(1, 15.2, 1.6, 100, 0.25); s.put(2, 12.4, 4.6);
  }, { 0: [(_me, t, w) => (t < 0.2 || w.floorAt(14.95, 1.7, 9) > 0.3 ? {} : null), go(14.9, 1.8), wait(3.6), go(12, 2.3)] }),
  /** Four people stand still for one bat. */
  homer: yard(4, (s) => {
    s.put(0, 2.4, 5.4); s.put(1, 3.3, 5.05, 70); s.put(2, 9, 7); s.put(3, 6.4, 3.9); s.give(0, 'bat');
  }, { 0: [wait(0.7, { aim: -0.05 }), press(attack, -0.05), wait(3)] }),
  /** A frying pan, from underneath. */
  uppercut: yard(4, (s) => {
    s.put(0, 7, 5.8); s.put(1, 7.9, 5.8, 45); s.put(2, 10.2, 5, 100, 2.4); s.put(3, 5.4, 4.6); s.give(0, 'pan');
  }, { 0: [wait(0.7, { aim: 0 }), press(attack, 0), wait(3)] }),
  /** A rubber duck, among friends. */
  boom: yard(5, (s) => {
    s.put(0, 3, 6.2); s.put(1, 11.2, 4.9, 60); s.put(2, 12.7, 5.3, 40); s.put(3, 11.9, 6.4); s.put(4, 10.2, 4.6, 100, 2.4); s.give(0, 'duck');
  }, { 0: [wait(0.5, { aim: 0 }), press(attack, 0), wait(4)] }),
};
