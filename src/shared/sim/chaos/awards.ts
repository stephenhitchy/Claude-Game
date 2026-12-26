import type { SlotAward } from '../round.ts';
import type { Announcer, HumorId } from './humor.ts';
import { humorRank } from './humor.ts';
import { phrase } from './words.ts';
import type { FighterStats } from './world.ts';

/** Everything a round remembers about one owl. */
export interface Sheet extends FighterStats {
  slot: number;
  score: number;
  won: boolean;
  slicesLost: number;
  slicesStolen: number;
  /** Rings held to the end. */
  captures: number;
  /** Largest lead held, and largest gap ever faced. */
  bestLead: number;
  worstGap: number;
  /** Hit by something somebody threw or launched. */
  struck: number;
  /** Lowest dignity on any death certificate, 100 when never embarrassed. */
  dignity: number;
}

interface AwardSpec {
  id: string;
  /** Title per humor level; later levels fall back to earlier ones. */
  title: { clean: string; unfiltered?: string; dark?: string };
  /** Only offered from this level up. */
  from?: HumorId;
  /** Higher wins the award. Zero or less means not earned. */
  value(s: Sheet, all: readonly Sheet[]): number;
  line(s: Sheet, all: readonly Sheet[]): string;
}

const $ = (n: number) => `$${n.toLocaleString('en-US')}`;
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const obsession = (x: Sheet) => [...x.against.values()].reduce((m, a) => Math.max(m, a.kills), 0);
const accuracy = (x: Sheet) => (x.swings ? x.hits / x.swings : 0);
/**
 * Earned at `min`. Doing far more of it helps a little and then stops helping,
 * or the owl who broke the most cars would open every ceremony of every night.
 */
const over = (v: number, min: number) => (v >= min ? 1 + Math.min(0.45, (v / min - 1) * 0.3) : 0);

/** Every award reads recorded numbers. Best fit wins; one award per owl. */
export const AWARDS: readonly AwardSpec[] = [
  { id: 'choke', title: { clean: 'Generational Choke' }, value: (x) => (x.won ? 0 : over(x.bestLead, 6) * 1.1), line: (x) => `Was up by ${x.bestLead}. Was.` },
  { id: 'comeback', title: { clean: 'Comeback Kid' }, value: (x) => (x.won ? over(x.worstGap, 6) * 1.15 : 0), line: (x) => `Trailed by ${x.worstGap} and won anyway.` },
  { id: 'loop', title: { clean: 'Questionable Life Choices' }, value: (x) => over(x.suicides, 2), line: (x) => `Personally responsible for ${x.suicides} of their own deaths.` },
  { id: 'premature', title: { clean: 'Early Finisher', dark: 'Premature Detonation' }, from: 'unfiltered', value: (x) => (x.suicides >= 1 && x.blasts >= 1 ? 1 + x.suicides * 0.4 : 0), line: (x) => `${s(x.blasts, 'explosion')}. Not all of them timed well.` },
  { id: 'property', title: { clean: "Taxpayer's Nightmare" }, value: (x) => over(x.property, 9000), line: (x) => `${$(x.property)} in damage. Uninsured.` },
  { id: 'insurance', title: { clean: 'Insurance Liability' }, value: (x) => over(x.taxis + x.slips, 2), line: (x) => `${s(x.taxis, 'taxi')} and ${s(x.slips, 'banana peel')}. In that order, somehow.` },
  { id: 'villain', title: { clean: 'The Villain' }, value: (x) => over(x.slicesStolen, 5), line: (x) => `Knocked loose and pocketed ${x.slicesStolen} Hoot Loot that belonged to other people.` },
  { id: 'landlord', title: { clean: 'Landlord' }, value: (x) => over(x.captures, 2) * 1.15, line: (x) => `Held the ring ${times(x.captures)}. Rent is due.` },
  { id: 'robber', title: { clean: 'Unauthorised Withdrawal' }, value: (x) => over(x.robbed, 6) * 1.05, line: (x) => `Beat ${x.robbed} Hoot Loot out of a parked van.` },
  { id: 'bowler', title: { clean: 'Duck, Duck, Goose' }, value: (x) => over(x.bowled, 1) * 1.35, line: (x) => `Sent four metres of duck into ${x.bowled === 1 ? 'somebody they know' : `${x.bowled} people they know`}.` },
  { id: 'ducked', title: { clean: 'Did Not Duck' }, value: (x) => over(x.ducked, 2) * 1.2, line: (x) => `Met the duck ${times(x.ducked)}. It was the same duck.` },
  { id: 'disaster', title: { clean: 'Financial Disaster' }, value: (x) => over(x.slicesLost, 12), line: (x) => `Lost ${x.slicesLost} Hoot Loot over the night.` },
  { id: 'menace', title: { clean: 'Certified Menace' }, value: (x, all) => (x.kills === Math.max(...all.map((o) => o.kills)) ? over(x.kills, 4) : 0), line: (x) => `${s(x.kills, 'elimination')}, zero apologies.` },
  { id: 'streak', title: { clean: 'Public Enemy' }, value: (x) => over(x.bestStreak, 4) * 1.1, line: (x) => `${x.bestStreak} in a row without going down.` },
  { id: 'victim', title: { clean: 'Professional Victim' }, value: (x, all) => (x.deaths === Math.max(...all.map((o) => o.deaths)) ? over(x.deaths, 4) : 0), line: (x) => `Died ${times(x.deaths)}. Kept showing up.` },
  { id: 'armor', title: { clean: 'Plot Armor' }, value: (x, all) => (x.deaths === 0 && all.filter((o) => o.deaths > 0).length >= Math.max(1, all.length - 2) ? 1.6 : 0), line: () => 'Nobody can explain how this one survived.' },
  { id: 'built', title: { clean: 'Built Different' }, value: (x) => (x.deaths <= 1 ? over(x.taken, 130) : 0), line: (x) => `Absorbed ${Math.round(x.taken)} damage and asked for the bill.` },
  { id: 'restraining', title: { clean: 'Restraining Order' }, value: (x) => over(obsession(x), 3) * 1.1, line: (x) => `Went after the same owl ${times(obsession(x))}.` },
  { id: 'employee', title: { clean: 'Employee of the Month' }, value: (x) => over(x.assists, 4), line: (x) => `${s(x.assists, 'assist')}. Did the work, got none of the credit.` },
  { id: 'aim', title: { clean: 'Accuracy Is Optional' }, value: (x) => (x.swings >= 12 && accuracy(x) < 0.35 ? 1.2 + (0.35 - accuracy(x)) * 2 : 0), line: (x) => `Connected with ${Math.round(accuracy(x) * 100)}% of ${x.swings} attempts.` },
  { id: 'tease', title: { clean: 'All Talk', dark: 'Biggest Tease' }, value: (x) => over(x.taunts, 4), line: (x) => `Taunted ${times(x.taunts)}. Delivered less often.` },
  { id: 'struck', title: { clean: 'Human Backboard', unfiltered: 'Owl-Shaped Target', dark: 'Most Penetrated' }, value: (x) => over(x.struck, 5) * 0.9, line: (x) => `Personally stopped ${s(x.struck, 'flying object')}.` },
  { id: 'airborne', title: { clean: 'Frequent Flyer' }, value: (x) => over(x.airTicks / 30, 9), line: (x) => `Spent ${(x.airTicks / 30).toFixed(0)} seconds in the air. None of it planned.` },
  { id: 'movers', title: { clean: 'Moving Company' }, value: (x) => over(x.hurled, 4) * 1.15, line: (x) => `Threw ${x.hurled} pieces of the street. None of them were theirs.` },
  { id: 'noise', title: { clean: 'Noise Complaint' }, value: (x) => over(x.complaints, 2) * 1.25, line: (x) => `The neighbours have written ${x.complaints} letters and thrown several boots.` },
  { id: 'luggage', title: { clean: 'Checked Baggage' }, value: (x) => over(x.dragged, 14) * 1.25, line: (x) => `Went ${x.dragged.toFixed(0)} tiles on the end of a rope. Walked none of them.` },
  { id: 'hoisted', title: { clean: 'High Maintenance' }, value: (x) => over(x.hoisted, 4) * 1.2, line: (x) => `Got ${x.hoisted.toFixed(1)} tiles up while tied to something. It was not a balloon.` },
  { id: 'roped', title: { clean: 'Plausible Deniability' }, value: (x) => over(x.roped, 1) * 1.3, line: (x) => `${x.roped === 1 ? 'Somebody' : `${x.roped} people`} had an accident on the end of their rope. They were nowhere near it.` },
  { id: 'rigging', title: { clean: 'Creative Rigging' }, value: (x) => (x.oddest.rank >= 3 ? 0.95 + x.oddest.rank * 0.06 : 0), line: (x) => `Tied somebody to ${phrase(x.oddest.what)}. On purpose.` },
  { id: 'dancer', title: { clean: 'Did Not Ask to Dance' }, value: (x) => over(x.danced, 2) * 1.1, line: (x) => `Danced ${times(x.danced)}. Never once on purpose.` },
  { id: 'belly', title: { clean: 'Stuck the Landing' }, value: (x) => over(x.flops, 3) * 1.15, line: (x) => `Came down belly first ${times(x.flops)}. The street gave way before they did.` },
  { id: 'plumber', title: { clean: 'Knows the Pipes' }, value: (x) => over(x.sewers, 2) * 1.2, line: (x) => `Went through the sewer ${times(x.sewers)}. Smells like it.` },
  { id: 'button', title: { clean: 'Cannot Be Trusted With Buttons' }, value: (x) => over(x.presses, 3), line: (x) => `Pressed it ${times(x.presses)}. Learned nothing.` },
  { id: 'dignity', title: { clean: 'Most Embarrassing Exit' }, value: (x) => (x.dignity <= 15 ? 1.15 : 0), line: (x) => `The certificate lists remaining dignity as ${x.dignity}%.` },
  { id: 'pacifist', title: { clean: 'Participation Trophy' }, value: (x, all) => (x.score === 0 && x.kills === 0 && all.some((o) => o.score > 0) ? 0.95 : 0), line: () => 'No loot, no eliminations, perfect attendance.' },
];

export function chooseAwards(sheets: readonly Sheet[], level: HumorId, announcer: Announcer, max = 5): SlotAward[] {
  if (sheets.length < 2) return [];
  const rank = humorRank(level);
  const bids = AWARDS.filter((a) => humorRank(a.from ?? 'clean') <= rank).flatMap((a) => {
    // Among everything that was earned, luck decides. Nobody wants the same ceremony twice. The award is lucky,
    // not the owl, or the ones that everybody earns would have eight chances each.
    const luck = 0.7 + announcer.pick([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
    return sheets.map((x) => ({ a, x, v: a.value(x, sheets) * (luck + announcer.pick([0, 0.02, 0.04])) }));
  });
  bids.sort((p, q) => q.v - p.v);
  const out: SlotAward[] = [];
  const used = new Set<string>();
  const owls = new Set<number>();
  for (const { a, x, v } of bids) {
    if (v <= 0 || used.has(a.id) || owls.has(x.slot) || out.length >= max) continue;
    used.add(a.id);
    owls.add(x.slot);
    const title = (rank >= 2 ? a.title.dark : undefined) ?? (rank >= 1 ? a.title.unfiltered : undefined) ?? a.title.clean;
    out.push({ slot: x.slot, title, line: a.line(x, sheets) });
  }
  return out;
}
