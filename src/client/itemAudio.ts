import type { RoundEvent } from '../shared/sim/round.ts';
import { weaponFromCode } from '../shared/sim/chaos/weapons.ts';

// FX-bus gain, minimum seconds between copies. Separate cups can land on the same tick.
export const mix = {
  'pan-hit': [0.76, 0.07], bat: [0.95, 0.06], duck: [0.38, 0.24], button: [0.55, 0.1],
  'plunger-first': [0.47, 0.045], 'plunger-second': [0.42, 0.045], soda: [0.86, 0.13],
  mic: [0.34, 0.22], disco: [0.53, 0.2], balloons: [0.41, 0.12], eyes: [0.69, 0.12], drink: [0.73, 0.2],
} as const;
type Cue = keyof typeof mix;
declare const __ITEM_AUDIO__: Record<string, string>;

export function embeddedAudio(): Record<string, string> {
  return typeof __ITEM_AUDIO__ === 'undefined' ? {} : __ITEM_AUDIO__;
}

// Live and replay frames share these events. Never schedule a hit from the windup.
export function itemCue(e: RoundEvent): Cue | undefined {
  switch (e.k) {
    case 'hit': return e.m === 'clang' ? 'pan-hit' : e.m === 'crack' ? 'bat' : undefined;
    case 'toss': {
      const id = weaponFromCode(e.w);
      return id === 'soda' || id === 'duck' ? id : undefined;
    }
    case 'stuck': return e.n === 1 ? 'plunger-first' : 'plunger-second';
    case 'blare': return 'mic';
    case 'odd': return e.p >= 0 ? 'button' : undefined;
    case 'fx':
      if (e.id === 'grow') return 'drink';
      if (e.id === 'eyes' || e.id === 'balloons' || e.id === 'disco') return e.id;
  }
}

export class SampleBank<Key extends string> {
  private readonly levels: Record<Key, readonly [number, number]>;
  private readonly limit: number;
  private readonly fixed: boolean;
  private readonly buffers = new Map<Key, AudioBuffer>();
  private readonly next = new Map<Key, number>();
  // A focused victim can still hear the impact when remote debris uses every normal voice.
  private readonly focusedNext = new Map<Key, number>();
  private focusedVoices = 0;
  private voices = 0;
  private readonly ctx: AudioContext;
  private readonly out: AudioNode;

  constructor(ctx: AudioContext, out: AudioNode, levels: Record<Key, readonly [number, number]>, limit: number, fixed = false) {
    this.levels = levels;
    this.limit = limit;
    this.fixed = fixed;
    this.ctx = ctx;
    this.out = out;
  }

  async load(data: Record<string, string> = embeddedAudio()): Promise<void> {
    await Promise.all((Object.keys(this.levels) as Key[]).map(async id => {
      const wav = data[id];
      if (!wav) return;
      try {
        const bytes = Uint8Array.from(atob(wav), c => c.charCodeAt(0));
        this.buffers.set(id, await this.ctx.decodeAudioData(bytes.buffer));
      } catch {
        // Leave just this cue on its synthesised fallback.
      }
    }));
  }

  // true includes intentionally suppressed duplicates. Never queue late audio during decoding.
  play(id: Key, level = 1, pitch = 1, focused = false): boolean {
    const b = this.buffers.get(id);
    const ctx = this.ctx;
    if (!b || ctx.state !== 'running') return false;
    const now = ctx.currentTime;
    const full = focused ? this.focusedVoices >= 2 : this.voices >= this.limit;
    if (full || now < (this.focusedNext.get(id) ?? 0) || (!focused && now < (this.next.get(id) ?? 0))) return true;
    const [volume, gap] = this.levels[id];
    const source = ctx.createBufferSource();
    source.buffer = b;
    source.playbackRate.value = pitch * (this.fixed ? 1 : 0.97 + Math.random() * 0.06);
    const gain = ctx.createGain();
    gain.gain.value = volume * level;
    source.connect(gain).connect(this.out);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (focused) this.focusedVoices--;
      else this.voices--;
    };
    source.start(now);
    if (focused) this.focusedVoices++;
    else this.voices++;
    const cooldown = focused ? this.focusedNext : this.next;
    cooldown.set(id, now + gap);
    return true;
  }
}

export class ItemAudio extends SampleBank<Cue> {
  constructor(ctx: AudioContext, out: AudioNode) {
    super(ctx, out, mix, 8);
  }
}
