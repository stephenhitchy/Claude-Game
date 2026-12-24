import { LIMITS } from './settings.ts';

export type CauseKind =
  | 'throw' | 'swing' | 'kick' | 'press' | 'drop' | 'dash'
  | 'hit' | 'blast' | 'break' | 'spray' | 'bounce' | 'slip' | 'crash' | 'shock' | 'burn' | 'bite' | 'event';

export interface Cause {
  id: number;
  parent: number;
  kind: CauseKind;
  /** The player who chose to do this, or -1 when it simply followed. */
  by: number;
  /** What did it: a thing, weapon or zone id, used for wording. */
  what: string;
  /** What it was done to, when that is worth saying. */
  to: string;
  /** Which owl was the projectile, or was on the receiving end; -1 if none. */
  owl: number;
  tick: number;
  depth: number;
  /** First link of the chain. Damage and destruction are totalled there. */
  root: number;
}
export const NOBODY = -1;

/** Running totals for everything that grew out of one first act. */
export interface Incident {
  root: number;
  victims: Set<number>;
  hurt: Set<number>;
  property: number;
  depth: number;
  announced: number;
}

/**
 * A bounded family tree of everything that happened. Each event points at the
 * one that led to it, so "who started this?" is a walk up the tree. The oldest
 * entries are forgotten; a chain that outlives its history starts afresh.
 */
export class CauseLog {
  private readonly ring: Array<Cause | undefined> = new Array(LIMITS.causes);
  private readonly incidents = new Map<number, Incident>();
  private next = 0;

  add(kind: CauseKind, what: string, by: number, parent: number, tick: number, to = '', owl: number = NOBODY): number {
    let p = this.get(parent);
    if (p && p.depth >= LIMITS.chainDepth) {
      // Full: aftershocks share the last link, and a new deliberate act starts a new chain.
      if (by === NOBODY) return p.id;
      p = undefined;
    }
    const id = this.next++;
    const c: Cause = { id, parent: p ? p.id : NOBODY, kind, by, what, to, owl, tick, depth: p ? p.depth + 1 : 0, root: p ? p.root : id };
    const old = this.ring[id % LIMITS.causes];
    if (old && old.root === old.id) this.incidents.delete(old.id);
    this.ring[id % LIMITS.causes] = c;
    const inc = this.incidents.get(c.root);
    if (inc) inc.depth = Math.max(inc.depth, c.depth);
    return id;
  }

  get(id: number): Cause | undefined {
    if (id < 0) return undefined;
    const c = this.ring[id % LIMITS.causes];
    return c && c.id === id ? c : undefined;
  }

  /** From the first act to this one, oldest first. */
  chain(id: number): Cause[] {
    const out: Cause[] = [];
    for (let c = this.get(id); c && out.length < 40; c = this.get(c.parent)) out.push(c);
    return out.reverse();
  }

  depth(id: number): number {
    return this.get(id)?.depth ?? 0;
  }
  /** Too many links already: let things settle instead of setting off more. */
  spent(id: number): boolean {
    return this.depth(id) >= LIMITS.chainDepth;
  }

  /** The most recent player whose deliberate act led here, or -1. */
  credit(id: number): number {
    for (let c = this.get(id); c; c = this.get(c.parent)) if (c.by !== NOBODY) return c.by;
    return NOBODY;
  }
  /** The player who set the whole thing off, or -1. */
  starter(id: number): number {
    return this.chain(id).find((c) => c.by !== NOBODY)?.by ?? NOBODY;
  }
  /** Everyone who had a hand in it. */
  hands(id: number): number[] {
    return [...new Set(this.chain(id).filter((c) => c.by !== NOBODY).map((c) => c.by))];
  }

  incident(id: number): Incident | null {
    const c = this.get(id);
    if (!c) return null;
    let i = this.incidents.get(c.root);
    if (!i) this.incidents.set(c.root, (i = { root: c.root, victims: new Set(), hurt: new Set(), property: 0, depth: c.depth, announced: 0 }));
    i.depth = Math.max(i.depth, c.depth);
    return i;
  }

  get size(): number {
    return Math.min(this.next, LIMITS.causes);
  }
}
