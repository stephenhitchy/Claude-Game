import type { MapId } from '../shared/sim/chaos/maps.ts';
import { LOOP, S } from '../shared/sim/chaos/deadletter.ts';
import { GEODE_ROOF, LANTERN } from '../shared/sim/chaos/lantern.ts';
import { PLACES } from '../shared/sim/chaos/pads.ts';
import { along, type Path } from '../shared/sim/chaos/things.ts';
import { weaponFromCode } from '../shared/sim/chaos/weapons.ts';
import { POWER } from '../shared/sim/ffa/trials.ts';
import type { ActId, RoundEvent } from '../shared/sim/round.ts';
import { embeddedAudio } from './itemAudio.ts';
import { placement } from './powerAudio.ts';

// Nominal gains on the FX channel. Only decode the street we are visiting.
export const beds = {
  corner: .16, strip: .14, district: .16, penthouse: .15, canal: .14, mine: .18,
  forest: .085, manor: .17, yard: .14, site: .13, airport: .16, desert: .16, casino: .095,
  deadletter: .17, lantern: .135,
} as const satisfies Record<MapId, number>;
export const hazardMix = {
  'map-slots': [.45, .25], 'map-bark': [.43, .3], 'map-ghost': [.43, .3],
  'map-snap': [.56, .16], 'map-barge': [.43, .8], 'map-jet': [.46, .72],
  'map-magnet': [.55, .6], 'map-train': [.38, 3],
} as const;
export const toolMix = {
  'map-send': [.44, .09], 'map-catch': [.36, .3], 'map-kick': [.36, .16],
  'map-bail': [.37, .16], 'map-arrive': [.42, .15],
  'map-board': [.46, .14], 'map-roll': [.16, .32], 'map-scoop': [.6, .18],
  'map-crash': [.55, .27], 'map-umbrella': [.5, .09], 'map-shut': [.33, .09],
  'map-block': [.44, .08], 'map-broke': [.6, .2], 'map-hook': [.53, .12], 'map-reel': [.43, .23],
} as const;
export const paKeys = ['map-pa-engine', 'map-pa-goose'] as const;

// A separate voice for each mechanism. A burst of hits cannot take a warning's place.
export const depotMix = {
  'map-sorter': .57, 'map-reverse': .44, 'map-reset': .33,
  'map-creak': .35, 'map-load': .91, 'map-winch': .18,
  'map-well': .44, 'map-heavy': .43, 'map-hurt': .49,
} as const;
type DepotCue = keyof typeof depotMix;
type MapCue = DepotCue | `bell-${number}`;
const bells = LANTERN.filter(p => p.spring);
const belts = ['map-sorter', 'map-reverse', 'map-reset'] as const;
const cargo = ['map-creak', 'map-load', 'map-winch'] as const;
const [goldX, goldY] = PLACES.deadletter.items[0]!;
export function depotCue(e: RoundEvent, me: number): DepotCue | undefined {
  if (e.k === 'gig') {
    if (e.id === 'works') return belts[e.s];
    if (e.id === 'load') return cargo[e.s];
  }
  if (e.k === 'drop' && e.ms === 0 && e.x === Math.round(goldX * 100) && e.y === Math.round(goldY * 100)) {
    const id = weaponFromCode(e.w);
    if (id && POWER.includes(id)) return 'map-well';
  }
  if (e.k === 'hit' && e.d >= 150) return e.p === me ? 'map-hurt' : 'map-heavy';
}

type Ear = { x: number; y: number; z: number };
// Fade at the mouth, including the two recessed corners. Above the same
// planks the ridge is outdoors even when standing directly over the prize.
export function geodeMix(ear?: Ear) {
  if (!ear) return 0;
  let mix = 0;
  for (const roof of GEODE_ROOF) {
    const dx = Math.max(0, Math.abs(ear.x - roof.x) - roof.size!.w / 2);
    const dy = Math.max(0, Math.abs(ear.y - roof.y) - roof.size!.d / 2);
    mix = Math.max(mix, Math.min(1 - Math.hypot(dx, dy) / 3, roof.z! - ear.z));
  }
  return mix;
}
const center = { x: (LOOP[0][0] + LOOP[2][0]) / 2, y: (LOOP[0][1] + LOOP[2][1]) / 2, z: S };
export function sorterSpace(ear: Ear | undefined, yaw: number) {
  const { pan, gain } = placement(ear, center, yaw);
  // A broad source. Leave a little machinery in both ears even out in the yard.
  return { pan: pan * .65, gain: beds.deadletter * gain };
}

export function hazardCue(e: RoundEvent, map?: string): keyof typeof hazardMix | undefined {
  if (e.k !== 'gig') return;
  switch (e.id + e.s) {
    case 'slots0': return 'map-slots';
    case 'dog1': return 'map-bark';
    case 'magnet0': return 'map-magnet';
    case 'ghost0': return 'map-ghost';
    case 'flytrap0': return 'map-snap';
    case 'barge0': return 'map-barge';
    case 'gale1': if (map === 'airport') return 'map-jet'; break;
    case 'passage0': if (map === 'airport' && e.n === 0) return 'map-jet';
  }
}
export function toolCue(id: ActId): keyof typeof toolMix | undefined {
  switch (id) {
    case 'open': return 'map-umbrella';
    case 'board': case 'shove': return 'map-board';
    case 'send': case 'catch': case 'kick': case 'bail': case 'arrive':
    case 'roll': case 'scoop': case 'crash': case 'shut': case 'block':
    case 'broke': case 'hook': case 'reel': return `map-${id}`;
  }
}

// The lead car changes direction at each end of the railway. Ignore seeks and replay cuts.
export class Crossing {
  private previous = 0;
  private last?: number;
  private take?: number;
  update(path?: Path, tick?: number, take?: number) {
    const dir = path && tick !== undefined ? Math.sign(along(path, tick).vx) : 0;
    const turned = this.previous * dir < 0 && this.take === take && tick !== undefined &&
      this.last !== undefined && tick >= this.last && tick - this.last < 12;
    this.previous = dir;
    this.last = tick;
    this.take = take;
    return turned;
  }
}

type Sound = { source: AudioBufferSourceNode; gain: GainNode; pan?: StereoPannerNode; at: number };
export class MapSound {
  private readonly ctx: AudioContext;
  private readonly fx: AudioNode;
  private readonly ambience: AudioNode;
  private readonly crowd: AudioNode;
  private readonly active = new Map<MapCue, Sound>();
  private ear?: Ear;
  private yaw = 0;
  private take?: number;
  private readonly clips = new Map<string, AudioBuffer>();
  private readonly data: Record<string, string>;
  private loop?: Sound;
  private geode?: Sound;
  private speech?: Sound;
  private current?: MapId;
  private generation = 0;
  private next = Infinity;
  private line = 0;

  constructor(ctx: AudioContext, fx: AudioNode, crowd: AudioNode, ambience: AudioNode, data = embeddedAudio()) {
    this.ctx = ctx;
    this.fx = fx;
    this.ambience = ambience;
    this.crowd = crowd;
    this.data = data;
  }
  private async decode(key: string) {
    const wav = this.data[key];
    if (!wav) return;
    try {
      const bytes = Uint8Array.from(atob(wav), c => c.charCodeAt(0));
      return await this.ctx.decodeAudioData(bytes.buffer);
    } catch { return; }
  }
  async load() {
    await Promise.all([...paKeys, ...Object.keys(depotMix), 'map-bellcap'].map(async key => {
      const clip = await this.decode(key);
      if (clip) this.clips.set(key, clip);
    }));
  }
  private start(buffer: AudioBuffer, level: number, out: AudioNode, loop = false, cue?: MapCue): Sound {
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    const t = this.ctx.currentTime;
    const moving = loop && this.current === 'deadletter';
    const pan = moving || cue?.startsWith('bell-') ? this.ctx.createStereoPanner?.() : undefined;
    gain.gain.setValueAtTime(cue ? level : 0, t);
    if (!cue && !moving && this.current !== 'lantern') gain.gain.linearRampToValueAtTime(level, t + (loop ? .48 : .008));
    source.connect(gain).connect(pan ?? out);
    pan?.connect(out);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan?.disconnect();
      if (cue && this.active.get(cue)?.source === source) this.active.delete(cue);
      if (this.speech?.source === source) this.speech = undefined;
    };
    source.start(t);
    return { source, gain, pan, at: t };
  }
  bell(e: RoundEvent): boolean {
    if (this.current !== 'lantern' || e.k !== 'fx' || e.id !== 'boing' || this.ctx.state !== 'running') return false;
    const clip = this.clips.get('map-bellcap');
    if (!clip) return false;
    const at = { x: e.x / 100, y: e.y / 100, z: (e.z ?? 0) / 100 };
    const index = bells.findIndex(p => Math.hypot(p.x - at.x, p.y - at.y) < p.size!.w / 2 + 1 && Math.abs(p.z! - at.z) < 1);
    if (index < 0) return false;
    const cue: MapCue = `bell-${index}`;
    const playing = this.active.get(cue);
    if (playing && this.ctx.currentTime - playing.at < .09) return true;
    if (playing) this.retire(playing);
    const { gain, pan } = placement(this.ear, at, this.yaw);
    const voice = this.start(clip, .53 * gain, this.fx, false, cue);
    voice.pan?.pan.setValueAtTime(pan, voice.at);
    this.active.set(cue, voice);
    return true;
  }
  depot(e: RoundEvent, me: number): boolean {
    const cue = depotCue(e, me);
    if (!cue || this.ctx.state !== 'running') return false;
    const clip = this.clips.get(cue);
    if (!clip) return false;
    const playing = this.active.get(cue);
    // One lever produces four simultaneous belt events, including in replays.
    if (playing && (e.k !== 'hit' || this.ctx.currentTime - playing.at < .11)) return true;
    if (playing) this.retire(playing);
    const distant = e.k === 'hit' && e.p !== me && e.by !== me;
    this.active.set(cue, this.start(clip, depotMix[cue] * (distant ? .47 : 1), this.fx, false, cue));
    return true;
  }
  private retire(sound?: Sound) {
    if (!sound) return;
    const now = this.ctx.currentTime;
    const gain = sound.gain.gain;
    const level = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, now + .18);
    sound.source.stop(now + .2);
  }
  update(map: MapId | undefined, live: boolean, ear?: Ear, yaw = 0, take?: number) {
    const now = this.ctx.currentTime;
    if (map !== this.current || take !== this.take) {
      for (const sound of this.active.values()) this.retire(sound);
      this.active.clear();
      this.take = take;
    }
    if (map !== this.current) {
      const gen = ++this.generation;
      this.retire(this.loop);
      this.loop = undefined;
      this.retire(this.geode);
      this.geode = undefined;
      this.retire(this.speech);
      this.speech = undefined;
      this.current = map;
      this.next = Infinity;
      if (map) void this.decode('bed-' + map).then(clip => {
        if (clip && this.generation === gen) this.loop = this.start(clip, beds[map], this.ambience, true);
      });
      if (map === 'lantern') void this.decode('bed-geode').then(clip => {
        if (clip && this.generation === gen) this.geode = this.start(clip, 0, this.ambience, true);
      });
    }
    if (map === 'lantern') {
      this.ear = ear;
      this.yaw = yaw;
      const mix = this.geode ? geodeMix(ear) : 0;
      this.loop?.gain.gain.setTargetAtTime(beds.lantern * (1 - .8 * mix), now, .22);
      this.geode?.gain.gain.setTargetAtTime(.15 * mix, now, .22);
    }
    if (map === 'deadletter' && this.loop) {
      const space = sorterSpace(ear, yaw);
      this.loop.gain.gain.setTargetAtTime(space.gain, now, .09);
      this.loop.pan?.pan.setTargetAtTime(space.pan, now, .06);
    }
    if (map !== 'airport') return;
    if (!live) {
      this.retire(this.speech);
      this.speech = undefined;
      return;
    }
    if (this.next === Infinity) this.next = now + 5;
    if (now < this.next || this.ctx.state !== 'running') return;
    const clip = this.clips.get(paKeys[this.line % paKeys.length]!);
    if (!clip) return;
    this.speech = this.start(clip, .78, this.crowd);
    this.line++;
    this.next = now + 43;
  }
}
