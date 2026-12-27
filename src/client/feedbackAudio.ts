import type { RoundEvent } from '../shared/sim/round.ts';
import { weapon, weaponFromCode } from '../shared/sim/chaos/weapons.ts';

// Separate budgets so a platform refill cannot mask your own pickup.
export const menuMix = {
  'feel-page': [0.33, 0.045], 'feel-pick': [0.4, 0.06],
  'feel-on': [0.29, 0.035], 'feel-off': [0.31, 0.035],
} as const;
export const moveMix = {
  'feel-jump': [0.38, 0.14], 'feel-dash': [0.42, 0.13],
  'feel-flap': [0.47, 0.12], 'feel-land': [0.44, 0.12],
} as const;
export const pickupMix = {
  'feel-coin': [0.31, 0.055], 'feel-bonus': [0.42, 0.12], 'feel-take': [0.54, 0.09],
  'feel-heal': [0.43, 0.18], 'feel-full': [0.5, 0.25],
} as const;
export const stockMix = {
  'feel-common': [0.13, 1.25], 'feel-uncommon': [0.16, 1.25], 'feel-rare': [0.23, 0.9],
  'feel-epic': [0.31, 1.1], 'feel-legendary': [0.27, 1.8],
} as const;
export const feedbackKeys = Object.keys({ ...menuMix, ...moveMix, ...pickupMix, ...stockMix });

export function arrivalCue(e: RoundEvent): keyof typeof stockMix | undefined {
  // Airborne deliveries announce their ETA. They haven't touched a platform.
  if (e.k !== 'drop' || e.ms !== 0) return;
  const id = weaponFromCode(e.w);
  if (id && id !== 'wing') return `feel-${weapon(id).rarity}`;
}

export function pickupCue(e: RoundEvent, me: number, all: boolean): keyof typeof pickupMix | undefined {
  switch (e.k) {
    case 'take': return e.p === me ? 'feel-take' : undefined;
    case 'ate': return e.p === me || all ? (e.s > 0 ? 'feel-full' : 'feel-heal') : undefined;
    case 'grab': return e.v > 1 ? 'feel-bonus' : e.p === me || all ? 'feel-coin' : undefined;
  }
}

type Pose = {
  slot: number; dead: number; dash: boolean; stun: boolean; z: number; ground?: number;
  hopping?: boolean; flapped?: boolean; vz?: number; floating?: boolean; ride?: number;
};

// Sample the same view the renderer draws. Remember values, never a mutable pose.
export class Footwork {
  private slot = -1;
  private take?: number;
  private dash = false;
  private flap = false;
  private up = false;
  private jumped = false;

  frame(o: Pose | undefined, take: number | undefined, play: (cue: keyof typeof moveMix) => void) {
    if (!o || o.dead > 0) {
      this.slot = -1;
      return;
    }
    const up = o.z - (o.ground ?? 0) > 0.12;
    const same = this.slot === o.slot && this.take === take;
    if (!same || o.stun || o.floating || o.ride) this.jumped = false;
    if (same && !o.stun && !o.floating && !o.ride) {
      if (o.dash && !this.dash) play('feel-dash');
      if (up && o.flapped && !this.flap) play('feel-flap');
      if (up && !this.up && o.hopping && !o.flapped && (o.vz ?? 0) > 0) {
        play('feel-jump');
        this.jumped = true;
      }
      if (!up && this.up && this.jumped && (o.vz ?? 0) <= 0 && o.z >= (o.ground ?? 0) - 0.05) play('feel-land');
    }
    if (!up) this.jumped = false;
    this.slot = o.slot;
    this.take = take;
    this.dash = o.dash;
    this.up = up;
    this.flap = up && !!o.flapped;
  }
}
