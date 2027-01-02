import { SNAPSHOT_EVERY } from '../shared/constants.ts';
import type { RoundEvent } from '../shared/sim/round.ts';
import { weapon, weaponFromCode, type WeaponId } from '../shared/sim/chaos/weapons.ts';
import type { OwlView } from './net/game.ts';

// Separate budgets so a platform refill cannot mask your own pickup.
export const menuMix = {
  'feel-page': [0.33, 0.045], 'feel-pick': [0.4, 0.06],
  'feel-on': [0.29, 0.035], 'feel-off': [0.31, 0.035],
} as const;
export const moveMix = {
  'feel-jump': [0.38, 0.14], 'feel-dash': [0.42, 0.13],
  'feel-flap': [0.47, 0.12], 'feel-land': [0.44, 0.12], 'feel-airdash': [0.46, 0.13],
} as const;
export const pickupMix = {
  'feel-coin': [0.31, 0.055], 'feel-bonus': [0.42, 0.12], 'feel-take': [0.54, 0.09],
  'feel-heal': [0.43, 0.18], 'feel-full': [0.5, 0.25],
  'feel-setdown': [0.36, 0.12], 'feel-release': [0.46, 0.12], 'feel-ready': [0.52, 0.12],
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

type Hand = Pick<OwlView, 'slot' | 'dead' | 'weapon' | 'charges' | 'reloadTicks'>;

// In FFA a primary stays in hand until a swap or a KO. Only a confirmed take
// distinguishes two rifles of the same kind, even when their magazines match.
export class Hands {
  private slot = -1;
  private take?: number;
  private tick = 0;
  private held: WeaponId | null = null;
  private taken: WeaponId | null = null;
  private reload = 0;
  private changedAt?: number;

  event(e: RoundEvent, me: number) {
    if (e.k !== 'take' || e.p !== me || me !== this.slot) return;
    const id = weaponFromCode(e.w);
    if (id && id !== 'wing' && weapon(id).slot === 'weapon') this.taken = id;
  }

  frame(o: Hand | undefined, take: number | undefined, tick: number | undefined, play: (cue: keyof typeof pickupMix) => void) {
    const taken = this.taken;
    this.taken = null;
    if (!o || o.dead > 0 || tick === undefined) {
      this.slot = -1;
      return;
    }
    const same = this.slot === o.slot && this.take === take && tick >= this.tick - SNAPSHOT_EVERY && tick - this.tick < 12;
    this.tick = tick;
    const reload = o.weapon === 'aurum' ? o.reloadTicks ?? 0 : 0;
    const equipped = taken !== null && taken === o.weapon;
    // Replay interpolates toward the next snapshot. Its hand can be visible a
    // snapshot before the matching take. Keep the old hand until the event.
    if (same && take !== undefined && !equipped && (this.held !== o.weapon || !!reload !== !!this.reload)) {
      this.changedAt ??= tick;
      if (tick - this.changedAt < SNAPSHOT_EVERY) return;
    }
    this.changedAt = undefined;
    if (same) {
      if (equipped && this.held) play('feel-setdown');
      if (reload && (equipped || !this.reload)) play('feel-release');
      // Only a refill clears the timer on the same rifle. Held fire can use
      // several rounds before the next frame on a slower machine.
      if (!equipped && this.reload && !reload && o.weapon === 'aurum' && o.charges > 0) play('feel-ready');
    }
    this.slot = o.slot;
    this.take = take;
    this.held = o.weapon;
    this.reload = reload;
  }
}

type Pose = {
  slot: number; dead: number; dash: boolean; stun: boolean; z: number; ground?: number;
  hopping?: boolean; flapped?: boolean; vz?: number; floating?: boolean; ride?: number; sidestep?: boolean;
};

// Sample the same view the renderer draws. Remember values, never a mutable pose.
export class Footwork {
  private slot = -1;
  private take?: number;
  private dash = false;
  private sidestep = false;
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
      // A ground dash can carry straight into an air dash between draws.
      if (o.dash && o.sidestep && !this.sidestep) play('feel-airdash');
      else if (o.dash && !this.dash) play('feel-dash');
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
    this.sidestep = o.dash && !!o.sidestep;
    this.up = up;
    this.flap = up && !!o.flapped;
  }
}
