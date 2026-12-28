import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTION_IDS, actionOf, bind, type Bindings, KEYMAP, keysOf, rekey } from '../../src/client/keymap.ts';

const after = (keys: Bindings) => rekey({ keys })!.keys as Bindings;
const does = (code: string, keys: Bindings) => actionOf(code, keys);

test('Space jumps and Shift dashes, for anybody who never chose otherwise', () => {
  assert.equal(does('Space', {}), 'jump');
  assert.equal(does('ShiftLeft', {}), 'dash');
  assert.deepEqual(after({}), {});
  // Space, picked by hand for what Space already did.
  assert.deepEqual(after({ dash: ['Space'] }), {});
});

test('what somebody chose stays where they put it, and nothing is left without a key', () => {
  const mine = after({ dash: ['KeyF'], taunt: ['KeyG'] });
  assert.equal(does('KeyF', mine), 'dash');
  assert.equal(does('KeyG', mine), 'taunt');
  assert.equal(does('Space', mine), 'jump');
  // Shift already means something here, so dash goes somewhere free.
  const busy = after({ item: ['ShiftLeft'] });
  assert.equal(does('ShiftLeft', busy), 'item');
  assert.ok(keysOf('dash', busy)[0] !== 'ShiftLeft' && does(keysOf('dash', busy)[0]!, busy) === 'dash');
  // And Space already attacks.
  const odd = after({ attack: ['Space'], dash: ['ControlLeft'] });
  assert.equal(does('Space', odd), 'attack');
  assert.equal(does('ControlLeft', odd), 'dash');
  assert.equal(does(keysOf('jump', odd)[0]!, odd), 'jump');
  for (const k of [{}, mine, busy, odd]) for (const a of ACTION_IDS) assert.equal(does(keysOf(a, k)[0]!, k), a, `${a} still works`);
});

test('it happens once, and survives nonsense', () => {
  const once = rekey({ keys: { dash: ['KeyF'] }, volume: 0.3 } as { keys: Bindings; volume: number; keymap?: number })!;
  assert.equal(once.keymap, KEYMAP);
  assert.equal(once.volume, 0.3);
  assert.equal(rekey(once), once);
  assert.equal(rekey(null), null);
  assert.deepEqual(rekey({ keys: { dash: 'Space' as unknown as string[], jump: [3 as unknown as string] } })!.keys, {});
  const swapped = bind(after({}), 'dash', 'Space');
  assert.equal(does('Space', swapped), 'dash');
});

test('R reloads unless the player already picked R for something else', () => {
  assert.equal(does('KeyR', {}), 'reload');
  const keys = rekey({ keymap: 2, keys: { taunt: ['KeyR'], dash: ['Space'], jump: ['KeyF'] } })!.keys;
  assert.equal(does('KeyR', keys), 'taunt');
  assert.equal(does('Space', keys), 'dash');
  assert.equal(does('KeyF', keys), 'jump');
  assert.equal(does(keysOf('reload', keys)[0]!, keys), 'reload');
});
