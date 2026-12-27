import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type Act, Ledger } from '../../src/shared/sim/ffa/blame.ts';

/** Slot 0 is who it happened to. 1, 2 and 3 are the usual suspects. */
const T = 3000;
const act = (by: number, ago: number, o: Partial<Act>): Act => ({ by, what: 'bat', hurt: 0, push: 0, tick: T - Math.round(ago * 30), world: false, ...o });
const after = (acts: Act[], end: Partial<Parameters<Ledger['rule']>[1]> = {}, stood?: number) => {
  const l = new Ledger();
  for (const a of acts.sort((p, q) => p.tick - q.tick)) l.note(0, a);
  if (stood !== undefined) l.steady(0, T - Math.round(stood * 30));
  return l.rule(0, { tick: T, by: -1, hands: [], what: 'edge', hurt: 0, edge: false, ...end });
};

describe('who gets the point', () => {
  test('a straight fight goes to whoever finished it', () => {
    const r = after([act(1, 0.5, { hurt: 56, what: 'magnum' })], { by: 1, hands: [1], what: 'magnum', hurt: 56 });
    assert.deepEqual([r.by, r.why, r.assists], [1, 'chain', []]);
  });

  test('a fall goes to whoever did the sending, not to whoever stung them on the way down', () => {
    const r = after([act(1, 2, { hurt: 24, push: 28 }), act(2, 0.4, { hurt: 12, push: 1, what: 'hive' })], { edge: true, by: 2, hands: [2] });
    assert.deepEqual([r.by, r.why, r.via], [1, 'sent', 'bat']);
  });

  test('two people sent them: the one who sent them harder, and the other one helped', () => {
    const r = after([act(1, 1.2, { hurt: 9, push: 7, what: 'wing' }), act(2, 0.9, { hurt: 24, push: 28 })], { edge: true });
    assert.equal(r.by, 2);
    const s = after([act(1, 1.2, { hurt: 24, push: 28 }), act(2, 0.9, { hurt: 9, push: 9, what: 'wing' })], { edge: true });
    assert.deepEqual([s.by, s.assists], [1, [2]]);
  });

  test('walking off by yourself a good while later is your own doing', () => {
    const r = after([act(1, 7, { hurt: 9, push: 7, what: 'wing' })], { edge: true }, 3);
    assert.deepEqual([r.by, r.why], [0, 'own']);
    assert.equal(after([], { edge: true }).by, 0);
  });

  test('a scratch does not finish what a falling pallet started', () => {
    const load = act(1, 1, { hurt: 130, push: 9, what: 'load', world: true });
    const r = after([load, act(2, 0, { hurt: 9, what: 'wing' })], { by: 2, hands: [2], what: 'wing', hurt: 9 });
    assert.deepEqual([r.by, r.why, r.via, r.assists], [1, 'weight', 'load', [2]]);
    // But somebody who has been at them all along has earned it.
    const s = after([load, act(2, 1.5, { hurt: 45 }), act(2, 0, { hurt: 9, what: 'wing' })], { by: 2, hands: [2], what: 'wing', hurt: 9 });
    assert.equal(s.by, 2);
    // And being shot dead from across the room was never a scratch.
    assert.equal(after([load, act(3, 0, { hurt: 56, what: 'magnum' })], { by: 3, hands: [3], what: 'magnum', hurt: 56 }).by, 3);
  });

  test('a wall, a fire or a belt with nobody in the chain goes to whoever put them there', () => {
    const r = after([act(1, 0.8, { push: 5, what: 'sorter', world: true })], { what: 'fire' });
    assert.deepEqual([r.by, r.why], [1, 'before']);
    assert.deepEqual([after([], { what: 'fire' }).by, after([], { what: 'fire' }).why], [-1, 'nobody']);
  });

  test('blowing yourself up when you were nearly done does not cheat anybody', () => {
    const r = after([act(1, 2, { hurt: 90, what: 'maul' })], { by: 0, hands: [0], what: 'duck', hurt: 74 });
    assert.deepEqual([r.by, r.why], [1, 'before']);
    assert.equal(after([act(1, 2, { hurt: 9, what: 'wing' })], { by: 0, hands: [0], what: 'duck', hurt: 74 }).by, 0);
  });

  test('everybody in a chain is remembered, and nobody is thanked for helping themselves', () => {
    const r = after([act(1, 0, { hurt: 60, what: 'barrel', world: true })], { by: 1, hands: [2, 0, 1], what: 'barrel', hurt: 60 });
    assert.deepEqual([r.by, r.assists], [1, [2]]);
  });

  test('nothing is held against anybody for long, and being carried is one thing and not thirty', () => {
    assert.equal(after([act(1, 9, { push: 30 })], { edge: true }).by, 0);
    const l = new Ledger();
    for (let i = 0; i < 300; i++) l.note(0, act(1, 0, { tick: T - 300 + i, push: 5, what: 'sorter', world: true }));
    assert.equal(l.rule(0, { tick: T, by: -1, hands: [], what: 'edge', hurt: 0, edge: true }).by, 1);
    assert.ok(((l as unknown as { acts: Map<number, Act[]> }).acts.get(0) ?? []).length === 1);
  });
});
