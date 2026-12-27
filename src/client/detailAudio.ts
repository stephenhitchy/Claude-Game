import type { BirdId } from '../shared/looks.ts';
import { ZONE_KINDS, type RoundEvent, type ZoneRow } from '../shared/sim/round.ts';
import { THING_KINDS } from '../shared/sim/chaos/things.ts';
import { weaponFromCode } from '../shared/sim/chaos/weapons.ts';
import type { OwlView, WorldView } from './net/game.ts';
import { embeddedAudio, SampleBank } from './itemAudio.ts';

// Keep the material under each foot. Loud surfaces leave less space for the costume.
export const shoes = {
  'step-mochi': [.091,.105], 'step-greg': [.104,.105],
  'step-twoguys': [.105,.105], 'step-tony': [.106,.105],
  'step-vex': [.081,.105], 'step-kevin': [.075,.105],
  'step-win98': [.097,.105], 'step-pablo': [.087,.105],
} as const satisfies Record<`step-${BirdId}`, readonly [number, number]>;

export function shoeMix(bird: BirdId, pitch: number, surface: string) {
  const left = pitch < 1;
  // One of Kevin's feet has its own ideas. Mochi squeaks more softly on alternate steps.
  const rate = bird === 'kevin' ? (left ? .81 : 1.18) : pitch;
  const accent = (bird === 'mochi' || bird === 'twoguys') && !left ? .52 : 1;
  const volume = surface === 'stomp' ? .32 : surface === 'wet' ? .48 : surface === 'tap' ? 1 : .74;
  return { key: `step-${bird}` as const, rate, level: volume * accent };
}

// Reserve separate voices for small details so a pile-up never steals a weapon hit.
export const details = {
  ...shoes,
  loo: [.44,.45], basket: [.45,.25], zap: [.33,.19], spray: [.25,.35], skid: [.26,.38],
  steam: [.18,.32], fizzle: [.22,.27], crumble: [.37,.24], yolk: [.43,.1], poof: [.14,.22],
  party: [.28,.38], spent: [.24,.15], back: [.36,.4], flap: [.22,.1], whoosh: [.22,.09],
  plop: [.29,.15], slap: [.42,.12], twang: [.37,.14], release: [.32,.11], jet: [.45,.1],
  pump: [.13,.05], boing: [.39,.17], clash: [.37,.13], gulp: [.3,.22], pop: [.34,.15],
  goose: [.41,1.3], coo: [.28,.6], slipper: [.59,.5], quack: [.32,.25], boom: [.58,.18],
  gear: [.29,.36], bell: [.4,.6], door: [.32,.22], shut: [.37,.17], rumble: [.37,.45],
  yip: [.32,.65], clink: [.26,.25], latch: [.3,.13], reel: [.23,.35], whistle: [.24,.26],
  splash: [.36,.2], clang: [.28,.14], metal: [.25,.17], tin: [.26,.12], stone: [.34,.2],
  stomp: [.25,.14], wood: [.125,.12], grit: [.135,.12], tap: [.115,.12], wet: [.16,.14],
  rope: [.16,.35], drop: [.23,.24], shrink: [.26,.32], scuff: [.22,.14], skitter: [.21,.25],
} as const;
export type Detail = keyof typeof details;
const accents: Partial<Record<string, Detail>> = {
  snap:'spent', party:'party', poof:'poof', fizzle:'fizzle', yolk:'yolk', skid:'skid',
  crumble:'crumble', steam:'steam', plop:'plop', flop:'slap', gulp:'gulp', clash:'clash',
  boing:'boing', boink:'boing', pop:'pop', shrink:'shrink',
};
const scenic: Partial<Record<string, Detail>> = {
  door0:'latch', shelf1:'crumble', shelf2:'shut', floor2:'wood', glass3:'clink',
  vault2:'shut', target3:'tin', target2:'latch', crack2:'stone', plaster2:'drop',
  door1:'door', door2:'shut', slam0:'shut', shelf0:'door', floor1:'rumble',
  lever0:'latch', plate0:'latch', passage1:'release', armor0:'metal', armor1:'clang',
  claw0:'gear', claw1:'reel', claw2:'latch', claw3:'metal', magnet3:'fizzle',
  bell0:'bell', chandelier0:'clink', chandelier1:'clang', press1:'stomp',
  dog3:'yip', dog4:'yip', boulder0:'rumble', boulder1:'stone', boulder2:'crumble',
  cart0:'basket', ore0:'tin', ore1:'clang', ore2:'metal', ore3:'stone',
  vault0:'gear', vault1:'metal', cavein0:'rumble', gas0:'steam', gas1:'boom',
  splash0:'splash', splash1:'splash', weir0:'spray', weir1:'plop', pool0:'fizzle', magnet2:'metal',
  plaster3:'crumble', crack3:'stone', works2:'stone', ball1:'clang',
  spinner0:'skitter', bumper0:'boing', bumper1:'boing', valet1:'skid',
};
export function detailCue(e: RoundEvent): Detail | undefined {
  switch (e.k) {
    case 'hit': return e.m === 'slap' ? 'slap' : e.m === 'shock' ? 'zap' : undefined;
    case 'zap': return 'zap';
    case 'back': return 'back';
    case 'spray': return 'spray';
    case 'slip': return 'scuff';
    case 'squeak': return 'quack';
    case 'boom': return 'boom';
    case 'snap': return e.why === 2 || e.why === 4 ? 'twang' : e.why === 7 ? 'plop' : 'release';
    case 'jet': return 'jet';
    case 'toss': {
      const weapon = weaponFromCode(e.w);
      if (weapon === 'soda' || weapon === 'duck') return;
      return weapon === 'disco' ? 'whistle' : 'whoosh';
    }
    case 'window': return e.s ? 'whoosh' : 'latch';
    case 'fx': return accents[e.id];
    case 'gig': return scenic[e.id + e.s];
    case 'show':
      if (e.s === 1 || e.s === 2) {
        if (e.id === 'geese') return 'goose';
        if (e.id === 'pigeons' && (e.s === 1 || !e.n)) return 'coo';
        if (e.id === 'slipper' && e.s === 2) return 'slipper';
      }
      break;
    case 'swing':
      switch (weaponFromCode(e.w)) {
        case 'wing': return 'flap';
        case 'bat': case 'pan': return 'whoosh';
      }
      break;
    case 'break':
      switch (THING_KINDS[e.t]) {
        case 'loo': return 'loo';
        case 'basket': case 'trolley': return 'basket';
        case 'can': case 'toaster': case 'pot': case 'mailbox': case 'trash': return 'tin';
        case 'barrel': case 'fridge': case 'dumpster': case 'gate': case 'armor': return 'metal';
        case 'statue': case 'planter': case 'rock': case 'boulder': case 'ore': return 'stone';
        case 'ticket': case 'parcel': case 'boot': case 'cone': return 'drop';
      }
      break;
    case 'clank':
      if (e.f < 450) break;
      switch (THING_KINDS[e.t]) {
        case 'can': case 'pot': case 'toaster': return 'tin';
        case 'basket': case 'trash': case 'mailbox': return 'skitter';
        case 'armor': case 'fridge': case 'barrel': return 'metal';
        case 'rock': case 'ore': case 'boulder': return 'stone';
      }
  }
}

type Pose = Pick<OwlView,'slot'|'x'|'y'|'vx'|'vy'|'z'|'ground'|'vz'|'dead'|'dash'|'stun'|'seated'|'ride'|'gliding'|'floating'|'big'|'giant'|'sheltered'|'fizzing'|'carry'|'ticking'>;
export function texture(o: Pose, zones: readonly ZoneRow[], map: string) {
  const h = o.z - (o.ground ?? 0);
  const speed = Math.hypot(o.vx,o.vy,o.vz ?? 0);
  const flying = o.gliding || o.floating || o.ride || o.fizzing || (h > .3 && o.sheltered);
  const wind = flying || (h > .65 && speed > 6) ? Math.min(1,.24 + speed / 23) : 0;
  let fire = 0, water = 0, wet = false;
  for (const [,k,x,y,r,,z] of zones) {
    const kind = ZONE_KINDS[k];
    if (kind !== 'fire' && kind !== 'geyser' && kind !== 'puddle') continue;
    const d = Math.hypot(x/100-o.x,y/100-o.y,((z ?? 0)/100-o.z)*1.8) - r/100;
    const proximity = Math.min(1,Math.max(0,1-d/5));
    if (kind === 'fire') fire = Math.max(fire,proximity);
    if (kind === 'geyser') water = Math.max(water,proximity);
    if (d <= 0 && kind === 'puddle') wet = true;
  }
  const step: Detail = wet ? 'wet' : o.big || o.giant ? 'stomp' :
    ['desert','yard','mine','forest','site'].includes(map) ? 'grit' :
    ['manor','canal'].includes(map) ? 'wood' : 'tap';
  const walking = Math.abs(h) < .08 && !flying && !o.seated && !o.stun && !o.dash && speed > .45;
  return { wind, fire, water, step, walking };
}

export class Stride {
  private slot = -1;
  private x = 0;
  private y = 0;
  private distance = 0;
  private foot = false;
  update(o?: Pose) {
    const d = o && o.slot === this.slot ? Math.hypot(o.x-this.x,o.y-this.y) : Infinity;
    this.slot = o?.slot ?? -1;
    this.x = o?.x ?? 0;
    this.y = o?.y ?? 0;
    if (d >= 1.4) {
      this.distance = 0;
      this.foot = false;
      return;
    }
    this.distance += d;
    if (this.distance < (o?.big || o?.giant ? 1.48 : .94)) return;
    this.distance = 0;
    this.foot = !this.foot;
    return this.foot ? .935 : 1.065;
  }
}

export const layers = ['wind','fire','water','plane','siren','cat','owl','frog','glass','stonefall'] as const;
type Layer = typeof layers[number];
type Sound = { node: AudioBufferSourceNode; gain: GainNode };
const distant: Record<string, Layer[]> = {
  airport:['plane','siren','plane'], penthouse:['plane','siren','glass'], corner:['cat','siren','plane'],
  strip:['siren','glass','cat'], district:['plane','cat','siren'], yard:['cat','plane'],
  site:['siren','plane'], forest:['owl','frog'], canal:['frog','plane','siren'],
  manor:['owl','cat'], mine:['stonefall'], desert:['owl','plane'], casino:['glass','plane'],
};
export const distantKeys = layers.slice(3);
export const detailFiles = [...Object.keys(details),...layers].map(k=>'detail-'+k);

export class DetailAudio {
  private readonly ctx: AudioContext;
  private readonly fx: AudioNode;
  private readonly samples: SampleBank<Detail>;
  private readonly buffers = new Map<Layer, AudioBuffer>();
  private readonly loops = new Map<Layer, Sound>();
  private readonly stride = new Stride();
  private lastMap?: string;
  private lastTake?: number;
  private next = Infinity;
  private index = 0;
  private far?: Sound;
  private tight = false;
  private focus = -1;
  private carried = -1;
  private riding = false;
  private pulse = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private checked = -1;
  constructor(ctx: AudioContext, fx: AudioNode) {
    this.ctx = ctx;
    this.fx = fx;
    this.samples = new SampleBank(ctx,fx,details,7);
  }
  async load(data = embeddedAudio()) {
    const clips: Record<string,string> = {};
    for (const key of Object.keys(details)) clips[key] = data['detail-'+key] ?? '';
    await Promise.all([this.samples.load(clips), ...layers.map(async key => {
      const bytes = data['detail-'+key];
      if (!bytes) return;
      try {
        this.buffers.set(key,await this.ctx.decodeAudioData(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer));
      } catch { /* A failed texture leaves the existing map bed in place. */ }
    })]);
  }
  play(id: Detail, level = 1, rate = 1, focused = false) {
    return this.samples.play(id,level,rate,focused);
  }
  private start(key: Layer, loop: boolean) {
    const b = this.buffers.get(key);
    if (!b) return;
    const node = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    node.buffer = b;
    node.loop = loop;
    gain.gain.value = 0;
    node.connect(gain);
    const pan = !loop && this.ctx.createStereoPanner?.();
    if (pan) {
      const side = this.index % 2 ? -.58 : .58;
      pan.pan.setValueAtTime(side,this.ctx.currentTime);
      pan.pan.linearRampToValueAtTime(-side,this.ctx.currentTime+b.duration);
      gain.connect(pan).connect(this.fx);
    } else gain.connect(this.fx);
    node.onended = () => {
      if (this.far?.node === node) this.far = undefined;
      node.disconnect();
      gain.disconnect();
      if (pan) pan.disconnect();
    };
    node.start();
    return {node,gain};
  }
  private fade(v?: Sound) {
    if (!v) return;
    const t = this.ctx.currentTime;
    v.gain.gain.setTargetAtTime(0,t,.036);
    v.node.stop(t+.2);
  }
  private loop(key: Layer, volume: number, rate = 1) {
    let v = this.loops.get(key);
    if (volume < .004) {
      this.fade(v);
      this.loops.delete(key);
      return;
    }
    if (!v) {
      v = this.start(key,true);
      if (!v) return;
      this.loops.set(key,v);
    }
    v.gain.gain.setTargetAtTime(volume,this.ctx.currentTime,.075);
    v.node.playbackRate.setTargetAtTime(rate,this.ctx.currentTime,.09);
  }
  private reset() {
    for (const v of this.loops.values()) this.fade(v);
    this.loops.clear();
    this.fade(this.far);
    this.far = undefined;
    this.stride.update();
    this.tight = false;
    this.focus = -1;
    this.pulse = 0;
    this.checked = -1;
    clearTimeout(this.timer);
  }
  frame(map: string | undefined, live: boolean, take: number | undefined, o: Pose | undefined, world: Pick<WorldView,'zones'|'ropes'>, bird?: BirdId) {
    const t = this.ctx.currentTime;
    if (map !== this.lastMap || take !== this.lastTake) {
      this.reset();
      this.lastMap = map;
      this.lastTake = take;
      this.index = 0;
      this.next = t + (map === 'airport' ? 13 : 9);
    }
    if (!map || this.ctx.state !== 'running') return;
    if (!live && this.far) {
      this.fade(this.far);
      this.far = undefined;
    }
    const sequence = distant[map];
    if (live && sequence && t >= this.next) {
      const key = sequence[this.index % sequence.length]!;
      this.far = this.start(key,false);
      if (this.far) this.far.gain.gain.setTargetAtTime(key === 'plane' ? .126 : .072,t,.13);
      this.next = t + [24,31,27][this.index % 3]!;
      this.index++;
    }
    if (t-this.checked < .04 && this.checked >= 0) return;
    this.checked = t;
    const active = o && o.dead <= 0 ? o : undefined;
    const carried = active?.carry ?? -1;
    if (active && active.slot === this.focus) {
      if (carried >= 0 && carried !== this.carried) this.play('drop',.8,1.25);
      if (active.ride && !this.riding) this.play('reel',.78,1.12);
      if (active.ticking && t >= this.pulse) {
        this.play('latch',.72,1.4);
        this.pulse = t + .39;
      }
    }
    this.focus = active?.slot ?? -1;
    this.carried = carried;
    this.riding = !!active?.ride;
    const state = active && texture(active,world.zones,map);
    const pitch = this.stride.update(state?.walking ? active : undefined);
    if (state && pitch) {
      const shoe = bird && shoeMix(bird, pitch, state.step);
      const layered = shoe && this.play(shoe.key, shoe.level, shoe.rate, true);
      this.play(state.step, layered && state.step === 'tap' ? .72 : 1, pitch);
    }
    const tight = !!active && !!world.ropes?.some(r=>r.state === 2 && r.taut > .64 &&
      (r.a.owl === active.slot || r.b.owl === active.slot));
    if (tight && !this.tight) this.play('rope');
    this.tight = tight;
    const wind = state?.wind ?? 0;
    this.loop('wind',wind*.255,.78+wind*.51);
    this.loop('fire',(state?.fire ?? 0)*.22);
    this.loop('water',(state?.water ?? 0)*.135);
    // A destroyed renderer or hidden tab must never leave wind playing.
    clearTimeout(this.timer);
    if (this.loops.size || this.far) this.timer = setTimeout(()=>this.reset(),550);
  }
}
