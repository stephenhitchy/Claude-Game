import type { MapId } from '../shared/sim/chaos/maps.ts';
import { along, type Path } from '../shared/sim/chaos/things.ts';
import type { ActId, RoundEvent } from '../shared/sim/round.ts';
import { embeddedAudio } from './itemAudio.ts';

// Nominal gains on the FX channel. Only decode the street we are visiting.
export const beds = {
  corner: .16, strip: .14, district: .16, penthouse: .15, canal: .14, mine: .18,
  forest: .085, manor: .17, yard: .14, site: .13, airport: .16, desert: .16, casino: .095,
  // Nobody has recorded it yet, so it is quiet (AUDIO_EVENTS.md).
  deadletter: 0,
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

type Sound = { source: AudioBufferSourceNode; gain: GainNode };
export class MapSound {
  private readonly ctx: AudioContext;
  private readonly fx: AudioNode;
  private readonly crowd: AudioNode;
  private readonly clips = new Map<string, AudioBuffer>();
  private readonly data: Record<string, string>;
  private loop?: Sound;
  private speech?: Sound;
  private current?: MapId;
  private generation = 0;
  private next = Infinity;
  private line = 0;

  constructor(ctx: AudioContext, fx: AudioNode, crowd: AudioNode, data = embeddedAudio()) {
    this.ctx = ctx;
    this.fx = fx;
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
    await Promise.all(paKeys.map(async key => {
      const clip = await this.decode(key);
      if (clip) this.clips.set(key, clip);
    }));
  }
  private start(buffer: AudioBuffer, level: number, loop: boolean) {
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    source.loop = loop;
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + (loop ? .48 : .008));
    source.connect(gain).connect(loop ? this.fx : this.crowd);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (this.speech?.source === source) this.speech = undefined;
    };
    source.start(t);
    return { source, gain };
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
  update(map: MapId | undefined, live: boolean) {
    const now = this.ctx.currentTime;
    if (map !== this.current) {
      const gen = ++this.generation;
      this.retire(this.loop);
      this.loop = undefined;
      this.retire(this.speech);
      this.speech = undefined;
      this.current = map;
      this.next = Infinity;
      if (map) void this.decode('bed-' + map).then(clip => {
        if (clip && this.generation === gen) this.loop = this.start(clip, beds[map], true);
      });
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
    this.speech = this.start(clip, .78, false);
    this.line++;
    this.next = now + 43;
  }
}
