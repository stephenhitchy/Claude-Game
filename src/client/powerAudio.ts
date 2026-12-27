import { serious, weaponFromCode } from '../shared/sim/chaos/weapons.ts';
import { THING_KINDS } from '../shared/sim/chaos/things.ts';
import type { RoundEvent } from '../shared/sim/round.ts';
import { embeddedAudio } from './itemAudio.ts';

// Level before the effects slider. Short, repeated rifle reports leave room for contact.
export const powerLevels = {
  magnum:.79, sniper:.89, aurum:.46, gunship:.41, scope:.24,
  windup:.35, slam:.91, charge:.35, beam:.86, draw:.24, loose:.82, arrow:.42,
  throw:.32, fuse:.37, blast:.82, piston:.66, pull:.18, grip:.34, fling:.69, pulse:.48,
  shield:.45, shatter:.55, vanish:.43, seen:.39, swarm:.105, sting:.33, rotor:.15,
  toll:.49, zero:.95, strike:.41, pierce:.39, burn:.4, critical:.49,
} as const;
type Cue = keyof typeof powerLevels;
type Point = {x:number; y:number; z:number};
type Owl = Point & {slot:number};
const actions: Record<string, Partial<Record<string,Cue>>> = {
  sniper:{scope:'scope'}, aurum:{scope:'scope'}, lance:{charge:'charge',beam:'beam'},
  bow:{draw:'draw',loose:'loose'}, comet:{stuck:'fuse'}, piston:{punch:'piston'},
  maul:{slam:'slam'}, graviton:{suck:'pull',grip:'grip',fling:'fling',punch:'pulse'},
  aegis:{gulp:'shield',pop:'shatter'}, veil:{vanish:'vanish',seen:'seen'},
  hive:{swarm:'swarm',sting:'sting'}, gunship:{air:'rotor',shot:'gunship'},
  zerohour:{toll:'toll',last:'zero'},
};

export function powerCue(e: RoundEvent): Cue | undefined {
  if (e.k === 'boom' && THING_KINDS[e.t] === 'comet') return 'blast';
  if (e.k === 'clank' && THING_KINDS[e.t] === 'arrow') return 'arrow';
  if (!('w' in e) || typeof e.w !== 'number') return;
  const id = weaponFromCode(e.w);
  if (!id || !serious(id)) return;
  if (e.k === 'act') return actions[id]?.[e.s];
  if (e.k === 'swing') {
    if (id === 'magnum' || id === 'sniper' || id === 'aurum') return id;
    if (id === 'maul') return 'windup';
    if (id === 'hive' || id === 'comet') return 'throw';
  }
  if (e.k === 'hit') {
    if (e.c) return 'critical';
    if (id === 'lance' || id === 'comet' || id === 'graviton' || id === 'zerohour') return 'burn';
    if (id === 'maul' || id === 'piston') return 'strike';
    return 'pierce';
  }
}

export function placement(ear: Point | undefined, at: Point | undefined, yaw: number) {
  if (!ear || !at) return {pan:0, gain:1};
  const dx = at.x-ear.x, dy = at.y-ear.y;
  const side = dy*Math.cos(yaw) - dx*Math.sin(yaw);
  return {pan:.79*Math.tanh(side/6), gain:1/(1+.065*Math.max(0,Math.hypot(dx,dy,at.z-ear.z)-3))};
}

type Voice = {source:AudioBufferSourceNode; amp:GainNode; key:string; rank:number; cue:Cue};
const major = new Set<Cue>(['magnum','sniper','slam','beam','blast','fling','piston','zero']);
const looped = new Set<Cue>(['rotor','swarm']);
const interruptible = new Set<Cue>(['draw','charge','fuse','windup','pull','rotor','swarm','toll']);
const fixed = new Set<Cue>([...interruptible,'scope','zero']);
export class PowerAudio {
  private buffers = new Map<Cue,AudioBuffer>();
  private active = new Set<Voice>();
  private owls: readonly Owl[] = [];
  private yaw = 0;
  private cut?: string;
  private ctx:AudioContext;
  private fx:AudioNode;
  private bed:GainNode;
  constructor(ctx:AudioContext, fx:AudioNode, bed:GainNode) {
    this.ctx=ctx;
    this.fx=fx;
    this.bed=bed;
  }
  async load(data=embeddedAudio()) {
    await Promise.all((Object.keys(powerLevels) as Cue[]).map(async cue=>{
      const wav=data['power-'+cue];
      if (!wav) return;
      try {
        const bytes=Uint8Array.from(atob(wav),c=>c.charCodeAt(0));
        this.buffers.set(cue, await this.ctx.decodeAudioData(bytes.buffer));
      } catch { /* Original event fallback stays available. */ }
    }));
  }
  frame(owls:readonly Owl[], yaw:number, cut:string) {
    if (this.cut !== undefined && cut !== this.cut) {
      for (const voice of this.active) this.fade(voice);
      const g=this.bed.gain, now=this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(1,now,.02);
    }
    this.cut=cut;
    this.owls=owls;
    this.yaw=yaw;
  }
  private fade(v:Voice) {
    const t=this.ctx.currentTime;
    v.amp.gain.cancelScheduledValues(t);
    v.amp.gain.setTargetAtTime(0,t,.006);
    v.source.stop(t+.032);
    this.active.delete(v);
  }
  play(e:RoundEvent, me:number, all:boolean):boolean {
    const ctx=this.ctx;
    if (ctx.state !== 'running') return false;
    const actor='p' in e ? e.p : undefined;
    const weapon='w' in e && typeof e.w==='number' ? weaponFromCode(e.w) : null;
    const key=actor+'/'+weapon;
    const lapse=e.k==='act' && e.s==='lapse' && serious(weapon);
    const cue=powerCue(e);
    if (lapse || cue==='beam' || cue==='loose' || cue==='slam' || cue==='grip' || cue==='zero' || e.k==='kill') {
      for (const v of this.active) {
        if (!interruptible.has(v.cue)) continue;
        if (e.k==='kill' ? v.key.startsWith(actor+'/') && ['charge','draw','windup','pull'].includes(v.cue) : v.key===key) this.fade(v);
      }
      if (lapse) return true;
    }
    if (!cue) return false;
    const buffer=this.buffers.get(cue);
    if (!buffer) return false;
    const global=cue==='toll'||cue==='zero';
    const local=me>=0 && (actor===me || (e.k==='hit' && e.by===me) || (e.k==='act' && e.o===me));
    const warning=cue==='charge'||cue==='fuse';
    const rank=global ? 5 : warning ? 4 : local ? 3 : major.has(cue) ? 2 : 1;
    // Never let a distant automatic burst take the last local or warning voice.
    const cap=rank>=3 ? 16 : 10;
    if (this.active.size>=cap) {
      let low:Voice|undefined;
      for (const v of this.active) if (!low || v.rank<low.rank) low=v;
      if (!low || low.rank>rank || (low.rank===rank && rank<3)) return true;
      this.fade(low);
    }
    const ear=this.owls.find(o=>o.slot===me);
    // Beam/punch endpoints describe the target. Their launch belongs at the wielder.
    const point=(e.k==='hit'||e.k==='clank'||e.k==='boom'||e.k==='act' && !['beam','punch'].includes(e.s))
      ? {x:e.x/100,y:e.y/100,z:(e.z??0)/100} : this.owls.find(o=>o.slot===actor);
    const space=placement(global ? undefined : ear,point,this.yaw);
    const level=global ? 1 : Math.max(warning ? .65 : 0,local ? 1 : all ? .76 : .69*space.gain);
    const now=ctx.currentTime;
    const source=ctx.createBufferSource(), amp=ctx.createGain();
    source.buffer=buffer;
    source.loop=looped.has(cue);
    const n=e.k==='act' ? e.n : undefined;
    const strength=cue==='loose' ? .62+.38*(n??100)/100 : e.k==='hit' ? .72+.28*Math.min(1,e.d/65) : 1;
    source.playbackRate.value=fixed.has(cue) ? 1 : (1.02-Math.random()*.04)*(cue==='loose' ? strength**.32 : 1);
    amp.gain.value=powerLevels[cue]*level*strength;
    source.connect(amp);
    const pan=space.pan && ctx.createStereoPanner?.();
    if (pan) {
      pan.pan.value=space.pan;
      amp.connect(pan).connect(this.fx);
    } else amp.connect(this.fx);
    const v={source,amp,key,rank,cue};
    this.active.add(v);
    source.onended=()=>{
      this.active.delete(v);
      source.disconnect();
      amp.disconnect();
      if (pan) pan.disconnect();
    };
    source.start(now);
    if (source.loop) {
      const end=now+Math.max(.15,Math.min(10,(n??(cue==='rotor'?900:750))/100));
      amp.gain.setTargetAtTime(0,end-.12,.024);
      source.stop(end);
    }
    if (major.has(cue) && (local || global || space.gain>.68)) {
      // Duck ambience only. Preserve player voices, incoming hazards and the effects slider.
      const g=this.bed.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(.52,now,.009);
      g.setTargetAtTime(1,now+.105,.103);
    }
    return true;
  }
}
