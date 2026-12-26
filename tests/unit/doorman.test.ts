import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TICK_HZ } from '../../src/shared/constants.ts';
import { DOOR } from '../../src/shared/sim/chaos/doorman.ts';
import { CHAOS, MAYHEM_RULES } from '../../src/shared/sim/chaos/settings.ts';
import { Hangout } from '../../src/shared/sim/hangout.ts';
import { DOORSTEP } from '../../src/shared/sim/homes.ts';
import { Mayhem } from '../../src/shared/sim/mayhem.ts';
import { BUTTON, type Input } from '../../src/shared/sim/movement.ts';
import type { RoundEvent } from '../../src/shared/sim/round.ts';

const still: Input = { x: 0, y: 0, dash: false };
/** A quiet street: no traffic, no surprises, nobody hidden behind a spawn shield. */
function street(slots: number[], seed = 3) {
  const m = new Mayhem({ seconds: 60, slots, seed, chaos: CHAOS.competitive.settings, rules: { ...MAYHEM_RULES, spawnShield: 0 }, humor: 'clean' });
  m.world.taxiIn = Infinity;
  const events: RoundEvent[] = [];
  const run = (seconds: number, inputs: Record<number, Input> = {}) => {
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      m.tick(new Map(slots.map((s) => [s, inputs[s] ?? still])));
      events.push(...(m.snapshot(false).e ?? []));
    }
  };
  const put = (slot: number, x: number, y: number) => Object.assign(m.world.fighters.get(slot)!.body, { x, y, vx: 0, vy: 0 });
  return { m, events, run, put, f: (slot: number) => m.world.fighters.get(slot)! };
}
const doors = (events: RoundEvent[]) => events.filter((e) => e.k === 'door');

test('nobody walks through the bouncer', () => {
  const s = street([0]);
  s.put(0, DOOR.x, 3);
  s.run(1.2, { 0: { x: 0, y: -1, dash: false } });
  assert.ok(s.f(0).body.y > DOOR.y + 0.9, `stopped at ${s.f(0).body.y.toFixed(2)}`);
});

test('hanging about in the doorway gets you a warning, then the road', () => {
  const s = street([0], 5);
  s.put(0, DOOR.x + 0.2, DOOR.y + 1.1);
  s.run(2);
  assert.deepEqual(doors(s.events), [], 'he is patient, for him');
  s.run(1.6);
  const [warn, throwing] = doors(s.events);
  assert.deepEqual([warn, throwing], [{ k: 'door', s: 0, p: 0 }, { k: 'door', s: 1, p: 0 }]);
  s.run(1.5);
  assert.ok(s.f(0).body.y > 4, `landed at ${s.f(0).body.y.toFixed(1)}`);
  // It lands among the coins, which heal. What he did is what counts.
  const stung = s.events.reduce((n, e) => n + (e.k === 'hit' && e.p === 0 ? e.d : 0), 0);
  assert.ok(stung >= 15 && stung < 40, `it stings: ${stung}`);
});

test('walking past is not a crime', () => {
  const s = street([0]);
  s.put(0, 1.4, 2.4);
  s.run(1.2, { 0: { x: 1, y: 0, dash: false } });
  s.run(4);
  assert.deepEqual(doors(s.events), []);
});

test('he forgives one slap and not two', () => {
  const s = street([0]);
  s.put(0, DOOR.x, DOOR.y + 1.15);
  const hit: Input = { ...still, aim: -Math.PI / 2, buttons: BUTTON.attack };
  s.run(0.1, { 0: hit });
  s.run(0.5);
  assert.equal(doors(s.events).length, 0);
  s.run(0.1, { 0: hit });
  s.run(0.9);
  assert.equal(doors(s.events).length, 2);
});

test('whoever knocks you into him gets the credit for what he does about it', () => {
  const s = street([0, 1]);
  s.put(1, DOOR.x, 2.6);
  s.put(0, DOOR.x, 3.5);
  s.f(1).hp = 12;
  // A shove from the street side sends the other one straight at the door.
  s.m.world.hurt(s.f(1), { amount: 1, kind: 'slap', cause: s.m.world.causes.add('swing', 'wing', 0, -1, s.m.world.tick), dx: 0, dy: -1, knock: 13, lift: 2, stun: 0.8, key: 'w0' });
  s.run(2);
  const kill = s.events.find((e) => e.k === 'kill');
  assert.ok(kill && kill.k === 'kill', 'it was too much');
  assert.equal(kill.p, 1);
  assert.equal(kill.by, 0);
});

test('the lobby starts with everybody out of his reach, and coins never land behind him', () => {
  for (const [x, y] of DOORSTEP) assert.ok(Math.hypot(x - DOOR.x, y - DOOR.y) > 1.7, `${x}, ${y}`);
  const h = new Hangout({ slots: [0, 1, 2, 3, 4, 5, 6, 7], seed: 1 });
  const events: RoundEvent[] = [];
  for (let i = 0; i < 8 * TICK_HZ; i++) {
    h.tick(new Map());
    events.push(...(h.snapshot(false).e ?? []));
  }
  assert.deepEqual(doors(events), []);
  for (let seed = 0; seed < 30; seed++) {
    const m = new Mayhem({ seconds: 60, slots: [0], seed });
    for (let i = 0; i < 20 * TICK_HZ; i++) m.tick(new Map());
    for (const [, x, y] of m.snapshot(true).l!) assert.ok(Math.hypot(x / 100 - DOOR.x, y / 100 - DOOR.y) > 0.9);
  }
});
