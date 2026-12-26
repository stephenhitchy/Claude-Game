import { TICK_DT } from '../../constants.ts';
import { NOBODY } from './causes.ts';
import type { ThingKind } from './things.ts';
import { RARITIES, RARITY, rarityOdds, weapon, weaponCode, WEAPON_IDS, type Mutation, type Rarity, type WeaponId } from './weapons.ts';
import type { ChaosWorld, Thing } from './world.ts';

export const SUPPLY_IDS = ['bare', 'scarce', 'balanced', 'generous', 'everywhere'] as const;
export type SupplyId = (typeof SUPPLY_IDS)[number];
interface Level {
  name: string;
  blurb: string;
  /** The most that may be lying about or on their way before nothing more is sent, for 2, 3, 4 ... 8 players. */
  most: readonly number[];
  /** Seconds between deliveries, at least and at most, for the same. */
  every: ReadonlyArray<readonly [number, number]>;
  /** Seconds one waits for somebody. The better ones wait longer. */
  waits: Record<Rarity, number>;
}
const WAITS: Record<Rarity, number> = { common: 16, uncommon: 18, rare: 20, epic: 24, legendary: 28 };
const PACE = [[8, 11], [6, 9], [6, 9], [5, 7], [5, 7], [4, 6], [4, 6]] as const;
const pace = (k: number) => PACE.map(([a, b]) => [a * k, b * k] as const);
/**
 * How many weapons there are. How good they are is `weirdness`, and nothing to do with this. Balanced is the owner's own table,
 * from playing: with eleven weapons lying about, everybody walked past ten of them to the one they liked.
 */
export const SUPPLY: Record<SupplyId, Level> = {
  bare: { name: 'Bare Knuckle', blurb: 'No weapons. Wings, chairs, bins and whatever else is not nailed down.', most: [0, 0, 0, 0, 0, 0, 0], every: PACE, waits: WAITS },
  scarce: { name: 'Scarce', blurb: 'One or two, and everybody saw it land.', most: [1, 1, 1, 2, 2, 2, 2], every: pace(1.7), waits: WAITS },
  balanced: { name: 'Balanced', blurb: 'Take what you can get. Make it work.', most: [2, 2, 3, 3, 4, 4, 5], every: PACE, waits: WAITS },
  generous: { name: 'Generous', blurb: 'There will be another one along in a moment.', most: [4, 4, 5, 6, 7, 7, 8], every: pace(0.6), waits: { common: 20, uncommon: 22, rare: 25, epic: 30, legendary: 36 } },
  everywhere: { name: 'Weapons Everywhere', blurb: 'You will trip over them.', most: [6, 7, 8, 8, 9, 10, 11], every: PACE.map(() => [2.3, 2.3] as const), waits: { common: 24, uncommon: 26, rare: 30, epic: 36, legendary: 45 } },
};
const at = <T>(list: readonly T[], players: number): T => list[Math.max(0, Math.min(list.length - 1, players - 2))]!;

/** What has just been has less of a chance of being next, and gets it back over this many deliveries. */
const FORGETS = 6;
/** What is left of its chances straight after, and for each one like it already on the street or in somebody's wings. */
const JUST_HAD = 0.12;
const ANOTHER = 0.45;
/** Tiles the same thing should not land within of where it landed last time, if there is anywhere else. */
const ELSEWHERE = 9;
/** Seconds before the same dumpster has another one in it. */
const REFILL = 45;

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

  /** How many deliveries ago each one last came. */
  private readonly ago = new Map<WeaponId, number>();
  private readonly drops: Array<{ id: WeaponId; x: number; y: number }> = [];
  private readonly emptied = new Map<number, number>();
  private sent = 0;

  get level(): Level {
    return SUPPLY[this.world.rules.supply ?? 'balanced'];
  }
  private get players(): number {
    let n = 0;
    for (const f of this.world.fighters.values()) if (!f.away) n++;
    return n;
  }
  /** Lying about, on their way down, in a crate, or announced. What is in somebody's wings is theirs. */
  get about(): number {
    let n = this.orders.length;
    for (const t of this.world.things.values()) if ((t.spec.weapon && t.fuse <= 0) || t.inside) n++;
    return n;
  }
  get most(): number {
    return this.world.rules.weapons ?? at(this.level.most, this.players);
  }

  step(): void {
    for (const o of [...this.orders]) {
      o.left -= TICK_DT;
      if (o.left > 0) continue;
      this.orders.splice(this.orders.indexOf(o), 1);
      this.arrive(o);
    }
    this.wait -= TICK_DT;
    if (this.wait > 0) return;
    // One at a time, and never sooner because several went at once: eight people helping themselves is not an emergency.
    const [lo, hi] = at(this.level.every, this.players);
    const { about } = this;
    // With nothing at all lying about it is nearer the short end.
    this.wait = lo === hi ? lo : lo + (hi - lo) * this.world.rng() * (about ? 1 : 0.4);
    if (about >= this.most) return;
    // Nobody has anything yet, so the first few come quicker.
    if (this.sent < this.most / 2) this.wait = Math.min(this.wait, 2.3);
    const id = this.pick();
    const spot = this.somewhere(id);
    if (spot) this.order(id, spot[0], spot[1], spot[2]);
  }

  /** How welcome one of these would be just now, 0 to 1 and a bit. */
  private novelty(id: WeaponId): number {
    const ago = this.ago.get(id);
    // Not seen at all tonight is better than not seen for a while, once there has been a while.
    let k = ago === undefined ? 1 + Math.min(0.5, this.sent * 0.05) : JUST_HAD + (1 - JUST_HAD) * Math.min(1, ago / FORGETS);
    for (const o of this.orders) if (o.id === id) k *= ANOTHER;
    for (const t of this.world.things.values()) if ((t.spec.weapon === id && t.fuse <= 0) || t.inside?.id === id) k *= ANOTHER;
    for (const f of this.world.fighters.values()) if (f.hand?.id === id || f.item?.id === id) k *= ANOTHER;
    return k;
  }
  /** What comes next: how good it is, then which, and both of them mind what has just been. */
  pick(): WeaponId {
    const { rng, chaos, rules } = this.world;
    const odds = rarityOdds(rules.luck ?? chaos.weirdness);
    // With no weirdness at all, nothing turns up that cannot be explained.
    const list = WEAPON_IDS.filter((id) => weapon(id).weight > 0 && (chaos.weirdness > 0 || weapon(id).category === 'standard'));
    const tiers = RARITIES.map((r, i) => {
      const of = list.filter((id) => weapon(id).rarity === r).map((id) => ({ id, w: weapon(id).weight * this.novelty(id) }));
      const [sum, full] = [of.reduce((n, o) => n + o.w, 0), of.reduce((n, o) => n + weapon(o.id).weight, 0)];
      // A shelf with one thing on it would otherwise be that thing, over and over. The root, because the odds are the host's and not this.
      return { of, sum, w: full ? odds[i]! * Math.sqrt(sum / full) : 0 };
    });
    let roll = rng() * tiers.reduce((n, t) => n + t.w, 0);
    const tier = tiers.find((t) => (roll -= t.w) < 0) ?? tiers[0]!;
    let from = rng() * tier.sum;
    return tier.of.find((o) => (from -= o.w) < 0)?.id ?? 'pan';
  }
  /** Not where the last one of these was, and not where the last one of anything was, if there is a choice. */
  private somewhere(id: WeaponId): [number, number, number] | null {
    const { world } = this;
    const room = Math.min(ELSEWHERE, Math.min(world.map.w, world.map.d) * 0.45);
    let best: [number, number, number] | null = null;
    let most = -1;
    for (let i = 0; i < 4; i++) {
      const spot = world.freeSpot(0.6, 2.5);
      if (!spot) continue;
      let k = 1;
      for (const [n, d] of this.drops.entries()) k = Math.min(k, Math.hypot(d.x - spot[0], d.y - spot[1]) / (d.id === id ? room : n === this.drops.length - 1 ? room * 0.5 : 0.01));
      if (k > most) [most, best] = [k, spot];
      if (k >= 1) break;
    }
    return best;
  }
  /** Something on a belt. It is one of the deliveries, and not as well as them. */
  feed(id: WeaponId, x: number, y: number, z: number): void {
    if (this.about >= this.most) return;
    this.order(id, x, y, z);
    this.wait = Math.max(this.wait, at(this.level.every, this.players)[0]);
  }
  /** Something out of a bin or a machine, if there is still something in there. */
  scrounge(from: Thing, x: number, y: number, z: number): Thing | null {
    const { tick } = this.world;
    if (this.level.most[0] === 0 || (this.emptied.get(from.id) ?? -Infinity) > tick) return null;
    this.emptied.set(from.id, tick + REFILL / TICK_DT);
    return this.unpack(this.pick(), 'none', x, y, z);
  }

  order(id: WeaponId, x: number, y: number, z = this.world.floorAt(x, y)): void {
    const { world } = this;
    const w = weapon(id);
    // Bigger, or three of it. Not everything makes sense in threes.
    const mut: Mutation = w.primary === 'swing' || w.primary === 'lob' ? (world.rng() < world.chaos.weirdness * 0.6 ? (world.rng() < 0.5 || w.category === 'questionable' ? 'giant' : 'triplets') : 'none') : 'none';
    const left = RARITY[w.rarity].warn;
    this.orders.push({ id, mut, x, y, z, left });
    this.sent++;
    for (const [k, n] of this.ago) this.ago.set(k, n + 1);
    this.ago.set(id, 0);
    this.drops.push({ id, x, y });
    if (this.drops.length > FORGETS) this.drops.shift();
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
  unpack(id: WeaponId, mut: Mutation, x: number, y: number, z: number): Thing | null {
    if (this.level.most[0] === 0) return null;
    const t = this.world.spawn(id as ThingKind, x, y, z, NOBODY);
    if (!t) return null;
    t.ttl = this.waits(id);
    t.mut = mut;
    return t;
  }
  waits(id: WeaponId): number {
    return this.level.waits[weapon(id).rarity];
  }
}
