import { TICK_HZ } from '../../constants.ts';
import type { Certificate, Highlight, HighlightId } from '../round.ts';
import { notability } from './certificates.ts';
import { phrase } from './words.ts';

/** What each of the three is worth. Added before anybody is told who won. */
export const HIGHLIGHT_BONUS = 2;
const secs = (s: number) => Math.round(s * TICK_HZ);
/** Damage counts as one burst for this long. */
const BURST = secs(2.2);
/** Knock-outs this close together are one piece of work. */
const SPREE = secs(3);
/** How much of a clip comes before and after the moment, and how long it may ever be. */
const [BEFORE, AFTER, LONGEST] = [secs(1.6), secs(1), secs(3.4)];

interface Moment {
  worth: number;
  /** The tick to slow down on. */
  at: number;
  from: number;
  to: number;
  /** The other person in the picture, or -1. */
  other: number;
  line: string;
}
interface Film {
  /** The last couple of seconds of hurting people, for finding the best couple. */
  burst: Array<{ tick: number; n: number; other: number }>;
  damage: Moment[];
  spree: number[];
  kill: Moment[];
  death: Moment[];
}
export interface Sums {
  slot: number;
  score: number;
  dealt: number;
  kills: number;
  deaths: number;
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** Close enough together to be the same film twice. */
const same = (a: { at: number }, b: { at: number }) => Math.abs(a.at - b.at) < secs(2.5);

/** Keeps the best two that are not the same moment. */
function keep(list: Moment[], m: Moment): void {
  const i = list.findIndex((o) => same(o, m));
  if (i >= 0) {
    if (list[i]!.worth >= m.worth) return;
    list.splice(i, 1);
  }
  list.push(m);
  list.sort((a, b) => b.worth - a.worth);
  list.length = Math.min(2, list.length);
}

/**
 * Remembers the best two moments of each kind for each owl, and nothing else: a round
 * of any length costs the same. What it keeps is ticks. The pictures are
 * whatever each browser already has.
 */
export class Highlights {
  private readonly films = new Map<number, Film>();

  private film(slot: number): Film {
    let f = this.films.get(slot);
    if (!f) this.films.set(slot, (f = { burst: [], damage: [], spree: [], kill: [], death: [] }));
    return f;
  }
  forget(slot: number): void {
    this.films.delete(slot);
  }

  hurt(tick: number, by: number, victim: number, n: number): void {
    if (by < 0 || by === victim || n <= 0) return;
    const f = this.film(by);
    f.burst = f.burst.filter((h) => tick - h.tick < BURST);
    f.burst.push({ tick, n, other: victim });
    const worth = f.burst.reduce((sum, h) => sum + h.n, 0);
    const big = f.burst.reduce((a, b) => (b.n > a.n ? b : a));
    const people = new Set(f.burst.map((h) => h.other)).size;
    keep(f.damage, {
      worth, at: big.tick, from: Math.min(f.burst[0]!.tick - secs(0.8), big.tick - BEFORE), to: tick + AFTER, other: big.other,
      line: people > 1 ? `${Math.round(worth)} of it right here, to ${people} people.` : `${Math.round(worth)} of it right here, to {${big.other}}.`,
    });
  }

  /** `c` is the certificate: it has already worked out how silly this was. */
  died(tick: number, by: number, c: Certificate, what: string): void {
    const silly = notability(c) + c.air * 2;
    const mine = this.film(c.slot);
    const line = by === c.slot ? 'This one was their own doing.' : by >= 0 ? `This one was {${by}}, with ${phrase(what)}.` : `This one was ${phrase(what)}.`;
    keep(mine.death, { worth: silly, at: tick, from: tick - BEFORE, to: tick + AFTER, other: by === c.slot ? -1 : by, line });
    if (by < 0 || by === c.slot) return;
    const f = this.film(by);
    f.spree = f.spree.filter((t) => tick - t < SPREE);
    f.spree.push(tick);
    const n = f.spree.length;
    // Two at once beats anything one can do.
    keep(f.kill, {
      worth: n * 40 + Math.min(30, silly), at: tick, from: Math.min(f.spree[0]! - secs(0.8), tick - BEFORE), to: tick + AFTER, other: c.slot,
      line: n > 1 ? `${n} of them right here.` : `This one is {${c.slot}}, with ${phrase(what)}.`,
    });
  }

  /** In the order they are shown. The one everybody is waiting for is last. */
  pick(all: readonly Sums[], end: number): Highlight[] {
    if (all.length < 2) return [];
    const best = (value: (s: Sums) => number, tie: (s: Sums) => number) => all.toSorted((a, b) => value(b) - value(a) || tie(b) - tie(a) || a.slot - b.slot)[0]!;
    const out: Highlight[] = [];
    const add = (id: HighlightId, s: Sums, value: number, moments: Moment[] | undefined, line: (m: Moment) => string) => {
      const moment = moments?.find((m) => !out.some((h) => same(h, m))) ?? moments?.[0];
      if (value < 1 || !moment) return;
      const to = Math.min(end, moment.to);
      out.push({ id, slot: s.slot, value, bonus: HIGHLIGHT_BONUS, at: moment.at, from: Math.max(0, moment.from, to - LONGEST), to, other: moment.other, line: line(moment) });
    };
    // The last one shown gets first pick of the film. Among equals: whoever hit harder, and the poorer one.
    const top = best((s) => s.kills, (s) => s.dealt);
    add('kills', top, top.kills, this.films.get(top.slot)?.kill, (m) => `${plural(top.kills, 'knock-out')}. ${m.line}`);
    const hard = best((s) => Math.round(s.dealt), (s) => s.kills);
    add('damage', hard, Math.round(hard.dealt), this.films.get(hard.slot)?.damage, (m) => `${Math.round(hard.dealt)} damage. ${m.line}`);
    const down = best((s) => s.deaths, (s) => -s.score);
    add('deaths', down, down.deaths, this.films.get(down.slot)?.death, (m) => `Knocked out ${times(down.deaths)}. ${m.line}`);
    out.reverse();
    return out;
  }
}
