import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Street } from '../helpers/street.ts';
import { BUTTON } from '../../src/shared/sim/movement.ts';
import { kindCode, type ThingKind } from '../../src/shared/sim/chaos/things.ts';
import { environmentCue, hitMix } from '../../src/client/environmentAudio.ts';

function throwAtOwl(kind: ThingKind, shield = false) {
  const street = new Street();
  street.put(0, 4, 7);
  street.put(1, 9, 7);
  const aim = () => ({ 1: { aim: Math.PI, buttons: BUTTON.alt } });
  if (shield) {
    street.give(1, 'umbrella');
    street.run(.15, aim);
  }
  const t = street.w.spawn(kind, 7.7, 7, .48, -1)!;
  t.vx = 18;
  return street.run(.22, shield ? aim : undefined);
}

test('the prop that lands travels in the hit event even if it breaks', () => {
  for (const [kind, key] of [
    ['can','hit-can'], ['plank','hit-wood'], ['tire','hit-rubber'], ['boot','hit-soft'],
    ['rock','hit-heavy'], ['fridge','hit-metal'], ['egg','hit-splat'], ['piano','env-piano'], ['car','env-car'],
  ] as const) {
    const hit = throwAtOwl(kind).of('hit').find(e => e.p === 1);
    assert.ok(hit, kind);
    assert.equal(hit.t, kindCode(kind));
    assert.equal(environmentCue(hit), key);
    assert.equal(environmentCue(JSON.parse(JSON.stringify(hit))), key);
  }
});
test('a deflected can makes a deflection, no owl impact', () => {
  const street = throwAtOwl('can', true);
  assert.ok(street.of('act').some(e => e.s === 'send'));
  assert.ok(!street.of('hit').some(e => e.p === 1));
});
test('old hits, big hits and existing weapon cues', () => {
  const e = { k:'hit', p:1, by:0, d:5, f:100, x:0,y:0,z:0,a:0,m:'object' } as const;
  assert.equal(environmentCue(e),'hit-bonk');
  assert.equal(environmentCue({...e,t:9999}),'hit-bonk');
  assert.equal(environmentCue({...e,m:'crack',t:kindCode('bat')}),undefined);
  assert.equal(environmentCue({...e,m:'clang',t:kindCode('pan')}),undefined);
  const big = hitMix({...e,d:70},true);
  assert.ok(big.pitch < hitMix(e,true).pitch);
  assert.ok(big.level > hitMix(e,true).level);
  assert.ok(hitMix(e,true).level > hitMix(e,false).level);
});
