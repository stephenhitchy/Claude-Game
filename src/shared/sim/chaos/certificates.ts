import { TICK_HZ } from '../../constants.ts';
import type { Certificate } from '../round.ts';
import type { Announcer } from './humor.ts';
import { describe, phrase } from './words.ts';
import type { ChaosWorld, Death } from './world.ts';

const SILLY = new Set(['bun', 'bow', 'magnum', 'vacuum', 'stapler', 'glove', 'hive', 'news', 'swivel', 'chair', 'label', 'goose', 'rotor', 'signpost', 'raccoon', 'peel', 'can', 'duck', 'cone', 'trash', 'button', 'wing', 'fridge', 'boot', 'pot', 'toaster', 'piano', 'crate', 'hole', 'flop', 'soda', 'vending', 'dumpster', 'mailbox', 'disco', 'claw', 'bass', 'pool', 'weir', 'egg', 'laser', 'pigeon', 'slipper', 'boulder', 'armor', 'gas', 'shelf', 'door', 'press', 'dog', 'magnet', 'teeth', 'umbrella', 'basket', 'loo']);

/** A filing cabinet of deaths. Real numbers, unhelpful opinions. */
export function certify(d: Death, w: ChaosWorld, announcer: Announcer): Certificate {
  const f = d.victim;
  const chain = w.causes.chain(d.cause);
  const incident = w.causes.incident(d.cause);
  const starter = w.causes.starter(d.cause);
  const self = d.by === f.slot;
  const links = Math.max(0, chain.length - 1);
  const quick = (w.tick - f.bornAt) / TICK_HZ < 5;
  const dignity = Math.max(0, Math.min(100, 92 - links * 7 - (self ? 34 : 0) - (SILLY.has(d.what) ? 26 : 0) - (quick ? 14 : 0) - (starter === f.slot && !self ? 18 : 0)));
  const preventable = self
    ? announcer.pick(['Extremely', 'By doing nothing at all', 'Yes, and by one person'])
    : links >= 4
      ? announcer.pick(['By several people, at several points', 'In hindsight', 'Only by a physicist'])
      : announcer.pick(['Yes', 'By moving', 'With basic awareness', 'Not by this owl']);
  const remark =
    starter === f.slot && links >= 3 ? 'The deceased wrote, directed and starred in this.'
    : self ? announcer.pick(['No further suspects are being sought.', 'The deceased leaves behind one decision.'])
    : links >= 5 ? announcer.pick(['The investigator asked for a larger form.', 'Diagram attached. It did not help.'])
    : quick ? 'The hat was still warm from last time.'
    : (incident?.property ?? 0) > 8000 ? 'The street has retained a lawyer.'
    : announcer.pick(['Next of kin have been told. They laughed.', 'Case closed for lunch.', 'The loot is survived by everyone else.', 'Filed under: obviously.']);
  return {
    slot: f.slot,
    cause: phrase(d.what),
    by: d.by,
    starter,
    // The final blow is already on the form as the cause.
    factors: chain.slice(0, -1).slice(0, 9).map(describe),
    chain: links,
    distance: Math.round(Math.hypot(f.body.x - f.thrownFrom.x, f.body.y - f.thrownFrom.y) * 10) / 10,
    air: Math.round((f.airTicks / TICK_HZ) * 10) / 10,
    damage: f.lifeDamage,
    property: incident?.property ?? 0,
    hurt: incident?.hurt.size ?? 1,
    preventable,
    dignity,
    decision: f.decision,
    remark,
    tick: w.tick,
  };
}

/** How much this one deserves to be read aloud, and one day replayed. */
export const notability = (c: Certificate): number =>
  c.chain * 2 + (c.starter === c.slot ? 6 : 0) + (c.by === c.slot ? 3 : 0) + c.property / 2500 + c.distance / 4 + c.hurt * 1.5 + (100 - c.dignity) / 18;

export function mostNotable(all: readonly Certificate[], max = 6): Certificate[] {
  const each = new Map<number, number>();
  return all
    .toSorted((a, b) => notability(b) - notability(a) || a.tick - b.tick)
    .filter((c) => {
      const n = each.get(c.slot) ?? 0;
      each.set(c.slot, n + 1);
      return n < 2;
    })
    .slice(0, max);
}
