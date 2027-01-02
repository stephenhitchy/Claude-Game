import { TICK_DT } from '../../constants.ts';
import { NOBODY } from './causes.ts';
import type { ThingKind } from './things.ts';
import { PAD } from './pads.ts';
import { RARITIES, rarityOdds, weapon, weaponCode, WEAPON_IDS, type Mutation, type Rarity, type WeaponId } from './weapons.ts';
import type { ChaosWorld, Thing } from './world.ts';

export const SUPPLY_IDS = ['bare', 'scarce', 'balanced', 'generous', 'everywhere'] as const;
export type SupplyId = (typeof SUPPLY_IDS)[number];
interface Level {
  name: string;
  blurb: string;
  /** Seconds between somebody taking what is on a platform and there being something else on it. 0 for never anything. */
  back: number;
  /** Seconds one that was dropped waits for somebody else. The better ones wait longer. */
  waits: Record<Rarity, number>;
}
const WAITS: Record<Rarity, number> = { common: 16, uncommon: 18, rare: 20, epic: 24, legendary: 28 };
const longer = (k: number) => Object.fromEntries(RARITIES.map((r) => [r, Math.round(WAITS[r] * k)])) as Record<Rarity, number>;
/**
 * How soon there is another one. Where they are never changes (`pads.ts`), and how good they are is `weirdness`, and nothing
 * to do with this.
 */
export const SUPPLY: Record<SupplyId, Level> = {
  bare: { name: 'Bare Knuckle', blurb: 'The platforms are empty. Wings, chairs, bins and whatever else is not nailed down.', back: 0, waits: WAITS },
  scarce: { name: 'Scarce', blurb: 'A platform takes most of a minute to fill again. Everybody will be counting.', back: 45, waits: WAITS },
  balanced: { name: 'Balanced', blurb: 'Twenty seconds or so, and there is something else on it.', back: 18, waits: WAITS },
  generous: { name: 'Generous', blurb: 'There will be another one along in a moment.', back: 9, waits: longer(1.25) },
  everywhere: { name: 'Weapons Everywhere', blurb: 'You will trip over them.', back: 4, waits: longer(1.5) },
};
/** The good platform takes this much longer, and starts the round empty, so that there is a race for it. */
export const GOOD = { wait: 1.5, first: 12, least: 2 } as const;

/** What has just been has less of a chance of being next, and gets it back over this many deliveries. */
const FORGETS = 6;
/** What is left of its chances straight after, and for each one like it already on the street or in somebody's wings. */
const JUST_HAD = 0.12;
/** Nobody calls time in the first three quarters of a minute, or twice. */
const LATE = 45 * 30;
const ANOTHER = 0.45;
export interface Pad {
  x: number;
  y: number;
  /** The top of it, which is where the thing is. */
  z: number;
  good: boolean;
  /** The id of what is on it, or -1. */
  thing: number;
  /** Seconds until there is something. */
  left: number;
}

/**
 * Where weapons come from: platforms, always the same ones, always in the same places. One thing each. Take it, and there is
 * another one after a while. Nothing useful falls out of the sky any more, or out of a bin.
 */
export class Supply {
  /** How many each one has been since. */
  private readonly ago = new Map<WeaponId, number>();
  private sent = 0;
  private list: Pad[] | null = null;
  /** Something about them has changed since anybody was last told. */
  dirty = true;
  /** Nobody fills them. For tests about something else. */
  idle = false;
  constructor(private readonly world: ChaosWorld) {}

  get pads(): readonly Pad[] {
    return (this.list ??= this.world.map.pads.map(([x, y, z = 0], i) => ({ x, y, z: z + PAD.item.h, good: i === 0, thing: -1, left: i ? 0.4 + i * 0.3 : GOOD.first })));
  }
  get level(): Level {
    return SUPPLY[this.world.rules.supply ?? 'balanced'];
  }
  /** The most there may be on platforms at once. All of them, unless somebody has asked for a number. */
  get most(): number {
    return this.level.back === 0 || !this.choices.length ? 0 : Math.min(this.pads.length, this.world.rules.weapons ?? Infinity);
  }
  /** Has the host left this one switched on? */
  allows(id: WeaponId): boolean {
    return !this.world.rules.off?.includes(id);
  }
  /** Everything that may turn up tonight. With no weirdness at all, only what can be explained. */
  get choices(): WeaponId[] {
    const all = WEAPON_IDS.filter((id) => weapon(id).weight > 0 && this.allows(id) && (this.world.chaos.weirdness > 0 || weapon(id).category === 'standard'));
    // The bell: not early, not twice, and not two of them. Unless there is nothing else on, and then somebody asked for it.
    if (!all.includes('zerohour') || all.length === 1) return all;
    const { legends, tick, things, fighters } = this.world;
    const had = legends.rung || tick <= LATE || [...things.values()].some((t) => t.kind === 'zerohour') || [...fighters.values()].some((f) => f.item?.id === 'zerohour');
    return had ? all.filter((id) => id !== 'zerohour') : all;
  }
  /** Seconds between somebody taking what is on one and there being something else. The gold one keeps its own time if it has been given one. */
  private wait(good: boolean): number {
    const { refill, gold } = this.world.rules;
    const usual = refill ?? this.level.back;
    return good ? gold ?? usual * GOOD.wait : usual;
  }
  get about(): number {
    return this.pads.reduce((n, p) => n + (p.thing >= 0 ? 1 : 0), 0);
  }

  step(): void {
    const { most, world } = this;
    if (this.idle) return;
    // Switched off while everybody was standing round it, which only happens in the lobby.
    for (const p of this.pads) {
      const t = p.thing >= 0 ? world.things.get(p.thing) : undefined;
      if (!t?.spec.weapon || t.held >= 0 || this.allows(t.spec.weapon)) continue;
      world.remove(t);
      Object.assign(p, { thing: -1, left: 0.3 });
      this.dirty = true;
    }
    if (!most) return;
    this.pads.forEach((p, i) => {
      if (p.thing >= 0) {
        const t = world.things.get(p.thing);
        // Nothing moves it but somebody taking it.
        if (t && t.pad === i && t.held < 0) return void Object.assign(t, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 });
        p.thing = -1;
        p.left = this.wait(p.good);
        this.dirty = true;
        return;
      }
      p.left = Math.max(0, p.left - TICK_DT);
      if (p.left <= 0 && this.about < most) {
        const id = this.pick(p.good ? GOOD.least : 0, p.good);
        if (id) this.fill(p, i, id);
      }
    });
  }

  /** How welcome one of these would be just now, 0 to 1 and a bit. */
  private novelty(id: WeaponId): number {
    const ago = this.ago.get(id);
    // Not seen at all tonight is better than not seen for a while, once there has been a while.
    let k = ago === undefined ? 1 + Math.min(0.5, this.sent * 0.05) : JUST_HAD + (1 - JUST_HAD) * Math.min(1, ago / FORGETS);
    for (const t of this.world.things.values()) if (t.spec.weapon === id && t.fuse <= 0) k *= ANOTHER;
    for (const f of this.world.fighters.values()) if (f.hand?.id === id || f.item?.id === id) k *= ANOTHER;
    return k;
  }
  /** What this platform may have, which is everything that is on unless a trial says otherwise. An empty shelf beats the wrong thing on it. */
  private shelf(good: boolean): WeaponId[] {
    const { stock } = this.world.rules;
    const all = this.choices;
    if (!stock) return all;
    const only = good ? stock.premium : stock.ordinary;
    return all.filter((id) => (!only || only.includes(id)) && this.around(id) < (stock.atOnce?.[id] ?? Infinity));
  }
  /** How many of these there are, lying about or in somebody's wings. */
  private around(id: WeaponId): number {
    let n = 0;
    for (const t of this.world.things.values()) if (t.spec.weapon === id && t.fuse <= 0 && t.held < 0) n++;
    for (const f of this.world.fighters.values()) if (f.hand?.id === id || f.item?.id === id) n++;
    return n;
  }
  /** What comes next: how good it is, then which, and both of them mind what has just been. `least` is the worst it may be, if there is anything that good. Null if everything is switched off. */
  pick(least = 0, good = false): WeaponId | null {
    const { rng, chaos, rules } = this.world;
    const odds = rarityOdds(rules.luck ?? chaos.weirdness);
    const list = this.shelf(good);
    if (!list.length) return null;
    const best = Math.max(...list.map((id) => RARITIES.indexOf(weapon(id).rarity)));
    const floor = chaos.weirdness > 0 ? Math.min(least, best) : 0;
    const tiers = RARITIES.map((r, i) => {
      const of = list.filter((id) => weapon(id).rarity === r).map((id) => ({ id, w: weapon(id).weight * this.novelty(id) }));
      const [sum, full] = [of.reduce((n, o) => n + o.w, 0), of.reduce((n, o) => n + weapon(o.id).weight, 0)];
      // A shelf with one thing on it would otherwise be that thing, over and over. The root, because the odds are the host's and not this.
      return { of, sum, w: full && i >= floor ? Math.max(1e-6, odds[i]!) * Math.sqrt(sum / full) : 0 };
    });
    let roll = rng() * tiers.reduce((n, t) => n + t.w, 0);
    const tier = tiers.find((t) => t.w > 0 && (roll -= t.w) < 0) ?? tiers.findLast((t) => t.w > 0)!;
    let from = rng() * tier.sum;
    return tier.of.find((o) => (from -= o.w) < 0)?.id ?? tier.of.at(-1)!.id;
  }
  /** Puts one on a platform. */
  fill(p: Pad, i: number, id: WeaponId): Thing | null {
    const { world } = this;
    const w = weapon(id);
    // Bigger, or three of it. Not everything makes sense in threes.
    const may: readonly Mutation[] = w.muts ?? (w.primary === 'swing' || w.primary === 'lob' ? (w.category === 'questionable' ? ['giant'] : ['giant', 'triplets']) : []);
    let mut: Mutation = 'none';
    if (may.length && world.rng() < world.chaos.weirdness * 0.6) mut = may[Math.floor(world.rng() * may.length)]!;
    const t = world.spawn(id as ThingKind, p.x, p.y, p.z, NOBODY);
    if (!t) return null;
    Object.assign(t, { mut, pad: i, ttl: Infinity, floor: p.z, dirty: true });
    const more = world.rules.tuning?.ammo?.[id] ?? world.rules.ammo;
    if (!world.rules.arcade && more && w.damage > 0 && w.charges > 2) t.charges = Math.round(t.charges * more);
    p.thing = t.id;
    p.left = 0;
    this.dirty = true;
    this.sent++;
    for (const [k, n] of this.ago) this.ago.set(k, n + 1);
    this.ago.set(id, 0);
    world.emit({ k: 'drop', w: weaponCode(id), x: Math.round(p.x * 100), y: Math.round(p.y * 100), z: Math.round(p.z * 100), ms: 0 });
    return t;
  }
  /** Milliseconds until each of them has something, in the order the map lists them. Nothing at all if there never will be. */
  rows(full: boolean): number[] | null {
    if (!full && !this.dirty) return null;
    if (!full) this.dirty = false;
    return this.most ? this.pads.map((p) => (p.thing >= 0 ? 0 : Math.max(1, Math.round(p.left * 1000)))) : [];
  }

  /** The weapon itself, on the street or on its way there. */
  unpack(id: WeaponId, mut: Mutation, x: number, y: number, z: number): Thing | null {
    if (this.level.back === 0 || !this.allows(id)) return null;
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
