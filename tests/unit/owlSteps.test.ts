import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BIRD_IDS, type BirdId } from '../../src/shared/looks.ts';
import { DetailAudio, shoeMix } from '../../src/client/detailAudio.ts';

test('each owl has a different short mono step', () => {
  const samples = new Set<string>();
  for (const bird of BIRD_IDS) {
    const {key} = shoeMix(bird, 1, 'tap');
    const wav = readFileSync(new URL('../../src/client/foley/detail-' + key + '.wav', import.meta.url));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),24000);
    assert.ok(wav.length < 10000 && wav.subarray(44).some(Boolean));
    samples.add(wav.toString('base64'));
  }
  assert.equal(samples.size,BIRD_IDS.length);
});

const pose = {x:0,y:2,vx:4,vy:0,z:0,dead:0,ticking:false,giant:false,stun:false,dash:false,slot:1};
function walk(loaded = true) {
  const clock = {state:'running',currentTime:0};
  const bank = new DetailAudio(clock as unknown as AudioContext, {} as AudioNode);
  const calls: [string,number,boolean][] = [];
  bank.play = (key,level=1,_rate=1,focused=false) => {
    calls.push([key,level,focused]);
    return loaded || !key.startsWith('step-');
  };
  function frame(x:number, bird:BirdId, extra:Partial<typeof pose> = {}, take=1) {
    clock.currentTime += .2;
    bank.frame('lobby',false,take,{...pose,x,...extra},{zones:[]},bird);
  }
  return {calls,frame};
}

test('lobby contacts follow the selected bird and keep the ground audible', () => {
  const {calls,frame} = walk();
  frame(0,'mochi');
  frame(1,'mochi');
  frame(2,'greg');
  assert.deepEqual(calls,[['step-mochi',1,true],['tap',.72,false],['step-greg',1,true],['tap',.72,false]]);
  const fallback = walk(false);
  fallback.frame(0,'vex');
  fallback.frame(1,'vex');
  assert.deepEqual(fallback.calls.at(-1),['tap',1,false]);
});

test('no contact on airborne or inactive frames, teleports or replay cuts', () => {
  const {calls,frame} = walk();
  frame(0,'tony');
  frame(1,'tony',{z:.3});
  frame(2,'tony',{dash:true});
  frame(3,'tony',{dead:1});
  frame(4,'tony',{stun:true});
  frame(5,'tony');
  frame(12,'tony');
  frame(13,'tony',{},2);
  assert.equal(calls.length,0);
});

test('alternate feet vary and louder surfaces leave room for their own sounds', () => {
  assert.ok(shoeMix('kevin',.935,'tap').rate < .9);
  assert.ok(shoeMix('kevin',1.065,'tap').rate > 1.1);
  assert.ok(shoeMix('mochi',1.065,'tap').level < shoeMix('mochi',.935,'tap').level);
  for (const surface of ['wet','stomp','grit']) assert.ok(shoeMix('greg',1,surface).level < 1);
});
