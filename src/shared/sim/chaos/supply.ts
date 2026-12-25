import { TICK_DT } from '../../constants.ts';
import { NOBODY } from './causes.ts';
import type { ThingKind } from './things.ts';
import { RARITIES, RARITY, rarityOdds, weapon, weaponCode, WEAPON_IDS, type Mutation, type Rarity, type WeaponId } from './weapons.ts';
import type { ChaosWorld } from './world.ts';

/** Seconds between deliveries, while there is room for one. */
const EVERY = 2.3;
/** Seconds that a good weapon waits for somebody. The better ones wait longer. */
const WAITS: Record<Rarity, number> = { common: 24, uncommon: 26, rare: 30, epic: 36, legendary: 45 };

interface Order {
  id: WeaponId;
  mut: Mutation;
  x: number;
  y: number;
  z: number;
  left: number;
}

/**
 * Where weapons come from. Every one is announced before it arrives, on the
 * spot where it will land, for longer the better it is. Ordinary ones fall out
 * of the sky. Epic and legendary ones come in a crate, which is a real object:
 * it can be hit out of the air, and it can land on you.
 */
export class Supply {
  /** Seconds until the next one is ordered. */
  wait = 1;
  readonly orders: Order[] = [];
  constructor(private readonly world: ChaosWorld) {}

  step(): void {
    for (const o of [...this.orders]) {
      o.left -= TICK_DT;
      if (o.left > 0) continue;
      this.orders.splice(this.orders.indexOf(o), 1);
      this.arrive(o);
    }
    this.wait -= TICK_DT;
    if (this.wait > 0) return;
    this.wait = EVERY;
    const { world } = this;
    let about = this.orders.length;
    for (const t of world.things.values()) if ((t.spec.weapon && t.fuse <= 0) || t.kind === 'crate') about++;
    if (about >= (world.rules.weapons ?? 4 + Math.ceil(world.fighters.size * 0.8))) return;
    const spot = world.freeSpot(0.6, 2.5);
    if (spot) this.order(this.pick(), spot[0], spot[1], spot[2]);
  }

  /** What comes next. The tier first, then something from it. */
  pick(): WeaponId {
    const { rng, chaos, rules } = this.world;
    const odds = rarityOdds(rules.luck ?? chaos.weirdness);
    let roll = rng() * odds.reduce((a, b) => a + b, 0);
    const tier = RARITIES[Math.max(0, odds.findIndex((o) => (roll -= o) < 0))]!;
    // With no weirdness at all, nothing turns up that cannot be explained.
    const pool = WEAPON_IDS.filter((id) => weapon(id).rarity === tier && weapon(id).weight > 0 && (chaos.weirdness > 0 || weapon(id).category === 'standard'));
    let at = rng() * pool.reduce((n, id) => n + weapon(id).weight, 0);
    return pool.find((id) => (at -= weapon(id).weight) < 0) ?? 'pan';
  }

  order(id: WeaponId, x: number, y: number, z = this.world.floorAt(x, y)): void {
    const { world } = this;
    const w = weapon(id);
    // Bigger, or three of it. Not everything makes sense in threes.
    const mut: Mutation = w.primary === 'swing' || w.primary === 'lob' ? (world.rng() < world.chaos.weirdness * 0.6 ? (world.rng() < 0.5 || w.category === 'questionable' ? 'giant' : 'triplets') : 'none') : 'none';
    const left = RARITY[w.rarity].warn;
    this.orders.push({ id, mut, x, y, z, left });
    world.emit({ k: 'drop', w: weaponCode(id), x: Math.round(x * 100), y: Math.round(y * 100), ...(z > 0.05 ? { z: Math.round(z * 100) } : {}), ms: Math.round(left * 1000) });
  }

  private arrive(o: Order): void {
    const { world } = this;
    const { rarity } = weapon(o.id);
    if (rarity === 'epic' || rarity === 'legendary') {
      const c = world.spawn('crate', o.x, o.y, o.z + 12, NOBODY);
      if (!c) return;
      c.inside = { id: o.id, mut: o.mut };
      c.vz = -8;
      return;
    }
    const t = this.unpack(o.id, o.mut, o.x, o.y, o.z + 9);
    if (t) t.vz = -5;
  }

  /** The weapon itself, on the street or on its way there. */
  unpack(id: WeaponId, mut: Mutation, x: number, y: number, z: number) {
    const t = this.world.spawn(id as ThingKind, x, y, z, NOBODY);
    if (!t) return null;
    t.ttl = WAITS[weapon(id).rarity];
    t.mut = mut;
    return t;
  }
}
