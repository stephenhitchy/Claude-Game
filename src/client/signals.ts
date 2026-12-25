import type { RoundEvent } from '../shared/sim/round.ts';
import { RARITY, weapon, weaponFromCode, type Rarity, type WeaponId } from '../shared/sim/chaos/weapons.ts';
import type { OwlView } from './net/game.ts';
import type { ThingView } from './net/things.ts';

export interface Beacon {
  id: WeaponId;
  rarity: Rarity;
  color: string;
  x: number;
  y: number;
  /** The floor it will land on. */
  z: number;
  /** Seconds until it lands, and how many there were. */
  left: number;
  of: number;
}
export interface Rope {
  from: number;
  owl: number;
  thing: number;
  x: number;
  y: number;
  left: number;
}
export interface Note {
  x: number;
  y: number;
  z: number;
  a: number;
  t: number;
}

/** How long a delivery spends falling, once it has set off. */
const FALLS = 0.75;

/**
 * Things the server mentions once and a screen has to remember for a second
 * or two. Both views draw from the same list.
 */
export class Signals {
  beacons: Beacon[] = [];
  ropes: Rope[] = [];
  notes: Note[] = [];

  hear(e: RoundEvent, owls: readonly OwlView[]): void {
    if (e.k === 'drop') {
      const id = weaponFromCode(e.w);
      if (!id) return;
      const { rarity } = weapon(id);
      const left = e.ms / 1000 + FALLS;
      this.beacons.push({ id, rarity, color: RARITY[rarity].color, x: e.x / 100, y: e.y / 100, z: (e.z ?? 0) / 100, left, of: left });
      if (this.beacons.length > 12) this.beacons.shift();
    } else if (e.k === 'rope') {
      this.ropes = this.ropes.filter((r) => r.from !== e.p);
      this.ropes.push({ from: e.p, owl: e.o, thing: e.t, x: e.x / 100, y: e.y / 100, left: e.ms / 1000 });
    } else if (e.k === 'blare') {
      const o = owls.find((q) => q.slot === e.p);
      if (o) this.notes.push({ x: o.x, y: o.y, z: o.z, a: e.a / 100, t: 0 });
      if (this.notes.length > 6) this.notes.shift();
    }
  }
  update(dt: number): void {
    for (const b of this.beacons) b.left -= dt;
    for (const r of this.ropes) r.left -= dt;
    for (const n of this.notes) n.t += dt;
    this.beacons = this.beacons.filter((b) => b.left > 0);
    this.ropes = this.ropes.filter((r) => r.left > 0);
    this.notes = this.notes.filter((n) => n.t < 0.55);
  }
  clear(): void {
    this.beacons = [];
    this.ropes = [];
    this.notes = [];
  }

  /** Where the far end of a rope is now. Whatever it is stuck to may be moving. */
  end(r: Rope, owls: readonly OwlView[], things: readonly ThingView[] | null): { x: number; y: number; z: number } {
    const o = owls.find((q) => q.slot === r.owl);
    if (o) return { x: o.x, y: o.y, z: o.z + 0.6 };
    const t = things?.find((q) => q.id === r.thing);
    if (t && !t.fixed) return { x: t.x, y: t.y, z: t.z + 0.4 };
    return { x: r.x, y: r.y, z: 0.6 };
  }
}
