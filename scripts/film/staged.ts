import { Street } from '../../tests/helpers/street.ts';
import type { Input } from '../../src/shared/sim/movement.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import type { ChaosWorld } from '../../src/shared/sim/chaos/world.ts';

/**
 * One moment at a time, in a real round with real rules: only where people
 * stand and what they press is decided here. `npm run film -- staged:eyes`.
 * Unlike the scenes in studio.ts, nothing in these is acted.
 */
export interface Staged {
  street: Street;
  inputs(tick: number): Record<number, Partial<Input>>;
}
type Act = Record<number, Partial<Input>>;
const { attack, interact, item } = BUTTON;

/** `n` owls, everybody else's deliveries cancelled. */
function scene(n: number, set: (s: Street) => void, act: (t: number, w: ChaosWorld) => Act): () => Staged {
  return () => {
    const s = new Street({ real: true, slots: Array.from({ length: n }, (_, i) => i), seed: 7 });
    set(s);
    return { street: s, inputs: (i) => act(i / 30, s.w) };
  };
}
/** Held for a tenth of a second from `at`. */
const tap = (t: number, at: number, button: number): number => (t >= at && t < at + 0.1 ? button : 0);
/** Something that happens once. */
function once(at: number, go: (w: ChaosWorld) => void): (t: number, w: ChaosWorld) => void {
  let done = false;
  return (t, w) => {
    if (done || t < at) return;
    done = true;
    go(w);
  };
}

export const STAGED: Record<string, () => Staged> = {
  /** A vending machine, then a mailbox, get ideas. */
  eyes: scene(4, (s) => {
    s.put(0, 13.6, 1.8); s.put(1, 11, 7.5); s.put(2, 13, 8); s.put(3, 9.4, 5.2); s.give(0, 'eyes'); s.give(3, 'eyes');
  }, (t) => ({ 0: { aim: -0.9, buttons: tap(t, 0.2, attack) }, 1: { x: t > 1.5 ? -0.6 : 0, y: 0 }, 3: { aim: -1.9, buttons: tap(t, 1.4, attack) } })),
  /** On a car, then on somebody. */
  balloons: scene(4, (s) => {
    s.put(0, 9, 3.6); s.put(1, 8.2, 5.4); s.put(2, 12, 8); s.put(3, 6, 8); s.give(0, 'balloons');
  }, (t) => ({ 0: { aim: t < 0.8 ? 0.4 : 2.1, buttons: tap(t, 0.2, attack) | tap(t, 1.1, attack) } })),
  /** Drinks it, picks up a car, throws the car. */
  big: scene(4, (s) => {
    s.put(0, 9.3, 5.5); s.put(1, 12, 9); s.put(2, 13, 7); s.put(3, 6, 8); s.give(0, 'drink');
  }, (t) => ({ 0: { aim: 1, buttons: tap(t, 0.2, item) | tap(t, 1.2, interact) | tap(t, 2.4, attack) } })),
  /** Eight owls and one dance floor. */
  disco: scene(8, (s) => {
    s.put(0, 6, 9.4); s.put(1, 9.5, 7); s.put(2, 10.6, 7.6); s.put(3, 10, 8.4); s.put(4, 8.8, 7.8); s.put(5, 11.3, 6.6); s.put(6, 9.4, 6.1); s.put(7, 12.6, 8.4); s.give(0, 'disco');
  }, (t) => ({ 0: { aim: -0.45, buttons: tap(t, 0.2, attack) } })),
  /** Fishing for a person, then for a wall. */
  rope: scene(4, (s) => {
    s.put(0, 4.4, 7); s.put(1, 9.5, 7); s.put(2, 13, 9.3); s.put(3, 7, 11.6); s.give(0, 'plunger'); s.give(2, 'plunger');
  }, (t) => ({ 0: { aim: 0, buttons: tap(t, 0.3, attack) }, 2: { aim: -1.35, buttons: tap(t, 1.6, attack) } })),
  /** One of each tier, called in at once. */
  drop: scene(4, (s) => {
    s.put(0, 6, 7); s.put(1, 12, 7); s.put(2, 9, 10); s.put(3, 7, 11.6);
  }, ((order) => (t, w) => (order(t, w), {}))(once(0.2, (w) => {
    w.supply.order('eyes', 9, 7.4); w.supply.order('mic', 6.4, 9.4); w.supply.order('plunger', 11.6, 9.3); w.supply.order('duck', 13.6, 7.4); w.supply.order('pan', 9.4, 5.4);
  }))),
  /** Sung at a shop front, and the people over it have work in the morning. */
  noise: scene(4, (s) => {
    s.put(0, 9, 6.2); s.put(1, 8.6, 3.9); s.put(2, 7.6, 4.2); s.put(3, 7, 9); s.give(0, 'mic'); s.w.block.noise(9, 1, 8, -1);
  }, (t) => ({ 0: { aim: -Math.PI / 2, buttons: tap(t, 0.3, attack) | tap(t, 1.8, attack) } })),
  /** A lid comes off, and somebody was not looking. */
  hole: scene(4, (s) => {
    s.put(0, 9.6, 7.9); s.put(1, 9.2, 9.6); s.put(2, 6.4, 8.4); s.put(3, 8, 3.8);
  }, ((bang) => (t, w) => (bang(t, w), { 0: { aim: 0, x: t > 1.2 && t < 2.2 ? 1 : 0 }, 1: { x: t > 2.6 && t < 3.9 ? 0.9 : 0, y: t > 2.6 && t < 3.9 ? -0.44 : 0 } }))(once(0.3, (w) => w.addBlast(12.2, 7.6, 2, 1, -1, 'duck')))),
  /** A fire next to things that burn, and a lamp down beside a hydrant. */
  fire: scene(4, (s) => {
    s.put(0, 8.4, 9.4); s.put(1, 10.9, 10.4); s.put(2, 6.6, 11.4); s.put(3, 12.8, 9);
    s.w.spawn('trash', 7.8, 10.6, 0, -1); s.w.spawn('trash', 10.6, 11, 0, -1); s.w.spawn('table', 9.6, 9.6, 0, -1);
  }, ((go) => (t, w) => (go(t, w), { 1: { x: t > 2 && t < 2.6 ? -1 : 0, y: 0 } }))(once(0.3, (w) => w.addZone('fire', 9.1, 10, 1.1, 6, -1)))),
  shock: scene(4, (s) => {
    s.put(0, 13.4, 6.4); s.put(1, 15.4, 6); s.put(2, 14.6, 3.7); s.put(3, 16.6, 5.2); s.give(0, 'duck');
    s.w.spawn('mailbox', 15.6, 5.6, 0, -1);
  }, (t) => ({ 0: { aim: -1, buttons: tap(t, 0.2, attack), x: t > 0.6 && t < 1.4 ? -1 : 0 } })),
  /** Picking up what is lying about, and landing on people. */
  hands: scene(4, (s) => {
    s.put(0, 8.1, 4.4); s.put(1, 12.4, 5.6); s.put(2, 6, 10.6); s.put(3, 7.6, 8.2);
  }, ((up) => (t, w) => (up(t, w), { 0: { aim: 0.3, buttons: tap(t, 0.2, interact) | tap(t, 1.3, attack) }, 2: { aim: -0.95, buttons: tap(t, 2.05, attack) } }))(once(1.7, (w) => (w.fighters.get(2)!.body.vz = 9.5)))),
};
