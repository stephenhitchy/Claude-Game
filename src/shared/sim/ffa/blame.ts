import { TICK_HZ } from '../../constants.ts';
import { NOBODY } from '../chaos/causes.ts';

/**
 * Who gets the point.
 *
 * The cause log (chaos/causes.ts) knows what led to what, and that answers most of it: whoever last acted in the chain
 * that ended in this. It has nothing to say about two chains at once, and that is where points go to the wrong person.
 * So everything anybody does to anybody is also written down here for a few seconds, with how much it hurt and how far it
 * sent them, and the few awkward cases are decided from that:
 *
 *   A fall.        Whoever did most of the sending. A sting on the way down is not sending.
 *   A scratch.     Finishing off somebody who has just had a load dropped on them is not what killed them.
 *   Their own hand. Blowing yourself up with somebody else's boot in your back is not a way of saying no.
 *   Nobody's hand. Whoever put them there, if that was a moment ago. Otherwise nobody, and nobody loses a point.
 */
export interface Act {
  by: number;
  what: string;
  /** Health taken. */
  hurt: number;
  /** Tiles a second they were sent at, or carried. */
  push: number;
  tick: number;
  /** Not a weapon in somebody's hand: machinery, a thrown thing, a bang, a wall. */
  world: boolean;
}
export type Why = 'chain' | 'sent' | 'before' | 'weight' | 'own' | 'nobody';
export interface Ruling {
  /** A slot, the victim's own, or -1. */
  by: number;
  assists: number[];
  why: Why;
  /** What the point was for, when it was not what they died of. */
  via: string;
}
export interface Final {
  tick: number;
  /** Whoever the cause log says, or -1. */
  by: number;
  /** Everybody in the chain. */
  hands: readonly number[];
  what: string;
  /** How much the last of it took. */
  hurt: number;
  /** Off the map, with nothing at the end of it. */
  edge: boolean;
}

const secs = (s: number) => s * TICK_HZ;
export const BLAME = {
  /** Nothing is held against anybody for longer than this. */
  remember: secs(8),
  /** Seconds for a push to be worth half as much. Falls take two and a half seconds, so this is on the generous side. */
  half: secs(2),
  /** Pushing somebody who has since stood still on their own two feet is worth this much of what it was. */
  settled: 0.2,
  /** A sending worth being called one, in tiles a second after all of the above. */
  sent: 1.6,
  /** What a point of damage is worth in tiles a second, when it comes to falls. */
  hurt: 0.03,
  /** Less than this, from somebody who has done no more than `little` lately, is a scratch. */
  scratch: 20,
  little: 40,
  lately: secs(4),
  /** What somebody else has to have just done for a scratch not to count. */
  weight: 60,
  fresh: secs(2.5),
  /** Helping. */
  help: 40,
  shove: 8,
} as const;

export class Ledger {
  private readonly acts = new Map<number, Act[]>();
  private readonly stood = new Map<number, number>();

  note(victim: number, a: Act): void {
    if (a.by === victim || a.by < 0) return;
    let list = this.acts.get(victim);
    if (!list) this.acts.set(victim, (list = []));
    while (list.length && (a.tick - list[0]!.tick > BLAME.remember || list.length > 40)) list.shift();
    // Being carried is one thing that goes on, not thirty a second.
    const same = a.hurt === 0 ? list.findLast((o) => o.by === a.by && o.what === a.what && o.hurt === 0) : undefined;
    if (same) Object.assign(same, { tick: a.tick, push: Math.max(same.push, a.push) });
    else list.push(a);
  }
  /** How much somebody took from them on this very tick. */
  last(victim: number, tick: number, by: number): number {
    return (this.acts.get(victim) ?? []).reduce((n, a) => n + (a.tick === tick && a.by === by ? a.hurt : 0), 0);
  }
  /** On their own two feet, going where they meant to. */
  steady(victim: number, tick: number): void {
    this.stood.set(victim, tick);
  }
  forget(victim: number): void {
    this.acts.delete(victim);
    this.stood.delete(victim);
  }

  /** The most of something, by whom, and what the biggest single piece of it was. */
  private most(list: readonly Act[], worth: (a: Act) => number): { by: number; n: number; what: string } {
    const sums = new Map<number, { n: number; top: number; what: string }>();
    for (const a of list) {
      const n = worth(a);
      if (n <= 0) continue;
      const s = sums.get(a.by) ?? { n: 0, top: 0, what: a.what };
      sums.set(a.by, { n: s.n + n, top: Math.max(s.top, n), what: n > s.top ? a.what : s.what });
    }
    let best = { by: NOBODY, n: 0, what: '' };
    for (const [by, s] of sums) if (s.n > best.n) best = { by, n: s.n, what: s.what };
    return best;
  }

  rule(victim: number, end: Final): Ruling {
    const list = (this.acts.get(victim) ?? []).filter((a) => end.tick - a.tick <= BLAME.remember);
    const stood = this.stood.get(victim) ?? -Infinity;
    const age = (a: Act) => end.tick - a.tick;
    const sending = (a: Act) => a.push * 2 ** (-age(a) / BLAME.half) * (a.tick < stood ? BLAME.settled : 1);
    const out = (by: number, why: Why, via = end.what): Ruling => ({ by, why, via, assists: this.helped(victim, by, list, end) });

    if (end.edge) {
      const m = this.most(list, (a) => sending(a) + a.hurt * BLAME.hurt * 2 ** (-age(a) / BLAME.half));
      if (m.n >= BLAME.sent) return out(m.by, 'sent', m.what);
      return end.by !== NOBODY && end.by !== victim ? out(end.by, 'chain') : out(victim, 'own');
    }
    if (end.by !== NOBODY && end.by !== victim) {
      const theirs = list.filter((a) => a.by === end.by && age(a) <= BLAME.lately).reduce((n, a) => n + a.hurt, 0);
      if (end.hurt < BLAME.scratch && theirs < BLAME.little) {
        const big = this.most(list.filter((a) => a.by !== end.by && a.world && age(a) <= BLAME.fresh), (a) => a.hurt);
        if (big.n >= BLAME.weight) return out(big.by, 'weight', big.what);
      }
      return out(end.by, 'chain');
    }
    // Nobody in the chain, or only themselves. Did somebody put them there, or nearly finish them first?
    const put = this.most(list.filter((a) => age(a) <= secs(3)), (a) => sending(a) + a.hurt * BLAME.hurt);
    if (end.by === NOBODY && put.n >= BLAME.sent) return out(put.by, 'before', put.what);
    const did = this.most(list.filter((a) => age(a) <= secs(5)), (a) => a.hurt);
    if (did.n >= BLAME.weight) return out(did.by, 'before', did.what);
    return end.by === victim ? out(victim, 'own') : out(NOBODY, 'nobody');
  }

  private helped(victim: number, by: number, list: readonly Act[], end: Final): number[] {
    const out = new Set(end.hands);
    const sums = new Map<number, number>();
    for (const a of list) {
      sums.set(a.by, (sums.get(a.by) ?? 0) + a.hurt);
      if (a.push >= BLAME.shove && end.tick - a.tick <= BLAME.lately) out.add(a.by);
    }
    for (const [slot, n] of sums) if (n >= BLAME.help) out.add(slot);
    out.delete(by);
    out.delete(victim);
    out.delete(NOBODY);
    return [...out];
  }
}
