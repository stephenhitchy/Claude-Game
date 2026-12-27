import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weaponCode, type WeaponId } from '../../src/shared/sim/chaos/weapons.ts';
import { kindCode } from '../../src/shared/sim/chaos/things.ts';
import type { ActId, RoundEvent } from '../../src/shared/sim/round.ts';
import { placement, PowerAudio, powerCue, powerLevels } from '../../src/client/powerAudio.ts';

const act=(id:WeaponId,s:ActId,p=1):RoundEvent=>({k:'act',s,w:weaponCode(id),p,x:0,y:0,z:0});
const swing=(id:WeaponId,p=1):RoundEvent=>({k:'swing',p,w:weaponCode(id),a:0});
const samples=Object.fromEntries(Object.keys(powerLevels).map(id=>{
  const file='power-'+id;
  const b=readFileSync(new URL('../../src/client/foley/'+file+'.wav',import.meta.url));
  return [file,b.toString('base64')];
}));
test('power bank is mono PCM with distinct samples and bounded size',()=>{
  const clips=Object.values(samples);
  assert.equal(new Set(clips).size,33);
  let bytes=0;
  for(const clip of clips) {
    const b=Buffer.from(clip,'base64');
    bytes+=b.length;
    assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.readUInt16LE(22),1);
    assert.equal(b.readUInt32LE(24),24000);
    assert.ok(b.subarray(44).some(Boolean));
  }
  assert.ok(bytes<1200000);
});
test('fire locally on swing only, except for the independently firing gunship',()=>{
  for(const id of ['magnum','sniper','aurum'] as const) {
    assert.equal(powerCue(swing(id)),id);
    assert.equal(powerCue(act(id,'shot')),undefined);
  }
  assert.equal(powerCue(act('gunship','shot')),'gunship');
  assert.equal(powerCue(swing('bat')),undefined);
  assert.equal(powerCue(act('graviton','punch')),'pulse');
  assert.equal(powerCue(act('piston','punch')),'piston');
  assert.equal(powerCue({k:'boom',x:0,y:0,r:300,t:kindCode('comet')}),'blast');
  assert.equal(powerCue({k:'clank',x:0,y:0,z:0,f:100,t:kindCode('arrow')}),'arrow');
  const hit={k:'hit',p:1,by:2,x:0,y:0,z:0,m:'crack',d:70,f:1300,a:0} as const;
  assert.equal(powerCue(hit),undefined);
  assert.equal(powerCue({...hit,w:weaponCode('maul')}),'strike');
  assert.equal(powerCue({...hit,w:weaponCode('magnum'),c:1}),'critical');
});
test('pan follows the listener and turning reverses sides',()=>{
  const ear={x:0,y:0,z:0}, at={x:0,y:10,z:0};
  assert.ok(placement(ear,at,0).pan>0);
  assert.ok(placement(ear,at,Math.PI).pan<0);
  assert.ok(placement(ear,at,0).gain>placement(ear,{...at,z:20},0).gain);
});
async function setup() {
  const starts:number[]=[],stops:number[]=[],duck:number[]=[];
  const node={connect(){return node;},disconnect(){}};
  const gain={value:1,cancelScheduledValues(){},setTargetAtTime(){}};
  const ctx={currentTime:0,state:'running',decodeAudioData:async()=>({}),
    createGain:()=>({...node,gain:{...gain}}),
    createBufferSource:()=>{
      const id=starts.length;
      return {...node,playbackRate:{value:1},start:()=>starts.push(id),stop:()=>stops.push(id)};
    }};
  const bed={gain:{...gain,setTargetAtTime:(v:number)=>duck.push(v)}};
  const bank=new PowerAudio(ctx as unknown as AudioContext,node as unknown as AudioNode,bed as unknown as GainNode);
  assert.equal(bank.play(swing('magnum'),1,false),false);
  await bank.load(samples);
  bank.frame([],0,'a');
  return {bank,starts,stops,duck};
}
test('cancel a single owner, fade the other on fire, clear loops at a cut',async()=>{
  const {bank,stops,duck}=await setup();
  bank.play(act('lance','charge'),1,false);
  bank.play(act('lance','charge',2),1,false);
  bank.play(act('lance','lapse',2),1,false);
  assert.deepEqual(stops,[1]);
  bank.play(act('lance','beam'),1,false);
  assert.deepEqual(stops,[1,0]);
  assert.deepEqual(duck,[.52,1]);
  bank.play(act('gunship','air'),1,false);
  bank.frame([],0,'b');
  assert.equal(stops.at(-1),3);
});
test('remote burst saturation leaves space for warnings and local fire',async()=>{
  const {bank,starts}=await setup();
  for(let i=0;i<25;i++) bank.play(swing('aurum',3),1,false);
  assert.equal(starts.length,10);
  bank.play(act('lance','charge',3),1,false);
  bank.play(swing('magnum'),1,false);
  assert.equal(starts.length,12);
});
