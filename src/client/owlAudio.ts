import { BIRD_IDS, type BirdId } from '../shared/looks.ts';
import type { RoundEvent } from '../shared/sim/round.ts';
import { embeddedAudio } from './itemAudio.ts';

export const owlKeys = BIRD_IDS.flatMap(id => [id + '-hurt', id + '-out']);
type Player = { slot: number; look: { bird: BirdId } };
const priority = { taunt: 1, hurt: 2, fall: 3, out: 4 };
type Reaction = keyof typeof priority;

// Pick once per victim per packet. The bottom of a pit already has its own sting.
export function reactions(events: readonly RoundEvent[]) {
  const picks = new Map<number, Reaction>();
  for (const e of events) {
    if (!('p' in e) || e.p == null || e.p < 0) continue;
    let kind: Reaction | undefined;
    if (e.k === 'kill' && e.what !== 'pit' && e.what !== 'edge') kind = 'out';
    if (e.k === 'fx' && e.id === 'over') kind = 'fall';
    if (e.k === 'hit' && (e.d >= 12 || e.f >= 1600 || e.c)) kind = 'hurt';
    if (e.k === 'taunt') kind = 'taunt';
    const last = picks.get(e.p);
    if (kind && (!last || priority[kind] > priority[last])) picks.set(e.p, kind);
  }
  return [...picks].sort((a, b) => priority[b[1]] - priority[a[1]]);
}

export class OwlAudio {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly next = new Map<number, number>();
  private readonly ctx: AudioContext;
  private readonly out: AudioNode;
  private active = 0;
  private remote = 0;
  private replay = false;

  constructor(ctx: AudioContext, out: AudioNode) {
    this.ctx = ctx;
    this.out = out;
  }

  async load(data = embeddedAudio()): Promise<void> {
    await Promise.all(owlKeys.map(async key => {
      const wav = data[key];
      if (!wav) return;
      try {
        const bytes = Uint8Array.from(atob(wav), c => c.charCodeAt(0));
        this.buffers.set(key, await this.ctx.decodeAudioData(bytes.buffer));
      } catch { /* Keep the original effects if a clip is unavailable. */ }
    }));
  }

  play(events: readonly RoundEvent[], players: readonly Player[], focus: number, replay: boolean) {
    const handled = new Set<number>();
    const ctx = this.ctx;
    if (ctx.state !== 'running') return handled;
    if (this.replay !== replay) this.next.clear();
    this.replay = replay;
    const now = ctx.currentTime;
    for (const [slot, kind] of reactions(events)) {
      const bird = players.find(p => p.slot === slot)?.look.bird;
      if (!bird) continue;
      const long = kind === 'out' || kind === 'fall';
      const clip = this.buffers.get(bird + (long ? '-out' : '-hurt'));
      if (!clip) continue;
      // Don't substitute more generic screams when the mix is already busy.
      handled.add(slot);
      const local = slot === focus;
      if (this.active >= 3 || (!local && this.remote >= 2)) continue;
      if (!long && now < (this.next.get(slot) ?? 0)) continue;
      const source = ctx.createBufferSource();
      source.buffer = clip;
      const rate = (kind === 'taunt' ? 1.25 : kind === 'fall' ? 1.12 : 1) * (0.96 + Math.random() * 0.08);
      source.playbackRate.value = rate;
      if (kind === 'fall') source.playbackRate.exponentialRampToValueAtTime(0.68, now + clip.duration);
      const gain = ctx.createGain();
      gain.gain.value = (local ? 1 : focus < 0 ? 0.78 : 0.52) * (long ? 0.75 : 0.55);
      source.connect(gain).connect(this.out);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        this.active--;
        if (!local) this.remote--;
      };
      source.start(now);
      this.active++;
      if (!local) this.remote++;
      this.next.set(slot, now + (kind === 'taunt' ? 1.6 : long ? 1.2 : 0.65));
    }
    return handled;
  }
}
