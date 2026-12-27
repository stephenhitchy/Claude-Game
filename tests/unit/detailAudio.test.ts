import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detailCue, detailFiles, distantKeys, DetailAudio, Stride, texture } from '../../src/client/detailAudio.ts';
import { kindCode } from '../../src/shared/sim/chaos/things.ts';
import { weaponCode } from '../../src/shared/sim/chaos/weapons.ts';

const pose = { x: 1, y: 2, vx: 4, vy: 0, z: 0, dead: 0, ticking: false, giant: false, stun: false, dash: false, slot: 1 };
test('wind follows real height, speed and flight states, including gentle glides', () => {
  const air = (p: Partial<Parameters<typeof texture>[0]>) => texture({...pose,...p},[],'strip').wind;
  assert.equal(air({z:4,ground:4,vx:10}),0);
  assert.equal(air({z:.11,vz:8}),0);
  assert.ok(air({gliding:true,z:1}) > 0);
  assert.ok(air({z:2,vz:-15}) > air({z:2,vz:-6}));
  assert.equal(air({z:3,vz:100}),1);
});
test('fire, water and footsteps respect floors, puddles and the nearest source', () => {
  const a = texture(pose,[[1,3,100,200,90,0],[2,3,900,200,90,0],[3,1,100,200,90,0],[4,0,400,200,90,0]],'mine');
  assert.equal(a.fire,1);
  assert.equal(a.step,'wet');
  assert.ok(a.water>0 && a.water<1);
  const b = texture({...pose,z:5,ground:5},[[1,3,100,200,90,0,0]],'mine');
  assert.equal(b.fire,0);
  assert.equal(b.step,'grit');
  assert.equal(texture({...pose,seated:true},[],'manor').walking,false);
});
test('stride is distance based, alternates feet and resets at teleports and cuts', () => {
  const s = new Stride();
  const at = (x:number) => s.update({...pose,x});
  assert.equal(at(0),undefined);
  assert.equal(at(.5),undefined);
  assert.equal(at(1),.935);
  assert.equal(at(2),1.065);
  assert.equal(at(11),undefined);
  s.update();
  assert.equal(at(12),undefined);
});
test('recordings for equipment and street events stay separate', () => {
  const prop = { k:'break', x:0,y:0,z:0,a:0,id:1 } as const;
  assert.equal(detailCue({...prop,t:kindCode('basket')}),'basket');
  assert.equal(detailCue({...prop,t:kindCode('loo')}),'loo');
  assert.equal(detailCue({...prop,t:kindCode('piano')}),undefined);
  assert.equal(detailCue({k:'swing',p:0,a:0,w:weaponCode('wing')}),'flap');
  assert.equal(detailCue({k:'snap',p:0,x:0,y:0,z:0,why:4}),'twang');
  assert.equal(detailCue({k:'fx',x:0,y:0,id:'snap'}),'spent');
  assert.equal(detailCue({k:'fx',x:0,y:0,id:'disco'}),undefined);
});
test('every detail recording exists once, with long distance cues compressed', () => {
  assert.equal(new Set(detailFiles).size,detailFiles.length);
  for (const key of detailFiles) {
    const mp3 = distantKeys.some(n=>key==='detail-'+n);
    const b=readFileSync(new URL('../../src/client/foley/'+key+(mp3?'.mp3':'.wav'),import.meta.url));
    assert.ok(b.length>1000);
    assert.equal(b.toString('ascii',0,4)==='RIFF',!mp3);
  }
});
test('single wind loop follows speed, stops at touchdown and never starts a flyover in replay', async () => {
  const starts: boolean[] = [];
  let stops=0;
  const param = {value:0,setTargetAtTime(){}};
  const ctx = {
    currentTime:0,state:'running',decodeAudioData:async()=>({duration:5}),
    createGain:()=>({gain:param,connect(){}}),
    createBufferSource:()=>({loop:false,playbackRate:param,connect(){},start(){starts.push(this.loop)},stop(){stops++}}),
  };
  const a = new DetailAudio(ctx as unknown as AudioContext,{} as AudioNode);
  await a.load({'detail-wind':'AA==','detail-plane':'AA=='});
  const frame = (t:number,z:number,live:boolean) => {
    ctx.currentTime=t;
    a.frame('airport',live,1,{...pose,z,vx:12},{zones:[]});
  };
  frame(0,2,false);
  frame(1,3,false);
  frame(14,0,false);
  assert.deepEqual(starts,[true]);
  assert.equal(stops,1);
  frame(15,0,true);
  assert.deepEqual(starts,[true,false]);
  a.frame(undefined,false,2,undefined,{zones:[]});
  assert.equal(stops,2);
});

test('hazard warnings keep their original timing, empty magnets and drained pools audibly fizzle', () => {
  const gig = (id:string,s:number) => detailCue({k:'gig',id,s,x:0,y:0,z:0});
  assert.equal(gig('pool',2),undefined);
  assert.equal(gig('bridge',0),undefined);
  assert.equal(gig('pool',0),'fizzle');
  assert.equal(gig('magnet',3),'fizzle');
  assert.equal(gig('weir',1),'plop');
});
