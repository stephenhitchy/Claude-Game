/**
 * Writes ITEM_CATALOG.md: the numbers out of the registry, the rest from `catalog/items.ts`, which is where to change the words.
 *   npm run catalog            write it
 *   npm run catalog -- check   say whether it is up to date (a test does this too)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THINGS } from '../src/shared/sim/chaos/things.ts';
import { RARITY, weapon, WEAPON_IDS, type WeaponId, type WeaponSpec } from '../src/shared/sim/chaos/weapons.ts';
import { ACTS } from '../src/shared/sim/round.ts';
import { AROUND, BUILT, COMBINATIONS, NEXT, PROPERTIES, PROPOSED } from './catalog/items.ts';
import { CANCELLED, ROSTER } from './catalog/roster.ts';

export const CATALOG = fileURLToPath(new URL('../ITEM_CATALOG.md', import.meta.url));
const n = (v: number) => String(Math.round(v * 100) / 100);
const row = (...c: readonly string[]) => `| ${c.join(' | ')} |`;
const table = (head: readonly string[], rows: ReadonlyArray<readonly string[]>) => [row(...head), row(...head.map(() => '---')), ...rows.map((r) => row(...r))].join('\n');

const mutations = (w: WeaponSpec) => (w.weight === 0 ? [] : w.muts ?? (w.primary === 'swing' || w.primary === 'lob' ? (w.category === 'questionable' ? ['giant'] : ['giant', 'triplets']) : [])).join(', ') || 'none';

/** Nobody is to spend an afternoon on something because a table said it was not finished. */
const left = (id: WeaponId, was: string) => ({ Retired: 'Nothing. It is retired', 'To be redesigned': `Nothing to it as it is: it is to become something else. Before that was decided: ${was}`, 'To be part of maps': `Nothing to it as an item. Before that was decided: ${was}` } as Record<string, string>)[ROSTER[id].plan] ?? was;

export function catalog(): string {
  const things = Object.entries(THINGS) as Array<[string, { mass: number; hp: number; weapon?: string }]>;
  const out: string[] = [];
  out.push(`# Every item there is, will be, and might be

The one list. **Made by \`npm run catalog\`**: the numbers come out of the registry, so they cannot go out of date, and a test fails if this file does. Change the words in \`scripts/catalog/items.ts\`.
**What becomes of each of them was settled by the owner on 27 December 2026: [WEAPON_ROSTER.md](WEAPON_ROSTER.md).** Read that before working on any item. The *Direction* column here comes out of \`scripts/catalog/roster.ts\`.
How things work is in WEAPONS.md. What makes a noise is in AUDIO_EVENTS.md. When it happens is in ROADMAP.md.

**Implemented**: in the game, finished, tested. **Partially implemented**: in the game, and part of what was asked for is not. **Approved**: the owner has said build it. **Proposed**: an idea that has been looked at. Nobody has said yes. **Cancelled**: he has said no.

${table(
  ['Item', 'Id', 'Rarity', 'Status', 'Direction'],
  [
    ...WEAPON_IDS.map((id) => [`**${weapon(id).name}**`, `\`${id}\``, id === 'wing' ? 'Always there' : RARITY[weapon(id).rarity].name, BUILT[id].status, ROSTER[id].plan]),
    ...NEXT.map((p) => [`**${p.name}**`, `\`${p.id}\` (kept for it)`, p.rarity, 'Approved, not started', '']),
    ...PROPOSED.map((p) => [p.name, `\`${p.id}\` (kept for it)`, p.rarity, CANCELLED.has(p.id) ? 'Cancelled' : 'Proposed', '']),
  ],
)}

In free-for-all, hand weapons last until a swap or death. The Aurum reloads from unlimited reserves. Charge counts below apply to legacy modes and consumables.

Damage is out of 300. Knockback is tiles a second along the ground, and up. The more hurt somebody is, the farther they go, up to 75% more.
Picking an item up (\`take\`) and a platform filling up (\`drop\`, one sound for each rarity) have ChatGPT's recordings for all of them, so *Audio events* only lists the rest.

# In the game`);
  for (const id of WEAPON_IDS) {
    const [w, b] = [weapon(id), BUILT[id]];
    out.push(`## ${w.name} (\`${id}\`)

*${w.description}*

${table(
  ['', ''],
  [
    ['Status', b.status],
    ['Direction', `**${ROSTER[id].plan}.** ${ROSTER[id].note}`],
    ['Rarity', id === 'wing' ? 'Always there. It is what you have when you have nothing' : `${RARITY[w.rarity].name}${w.category === 'questionable' ? ', and a Questionable Decision (never in Competitive)' : ''}`],
    ['Primary', b.primary],
    ['Secondary', b.secondary],
    ['Charges', Number.isFinite(w.charges) ? `${w.charges}${b.charges ? `. ${b.charges}` : ''}` : 'No end of them'],
    ['Damage', [`${n(w.damage)}`, w.thrown ? `${n(w.thrown)} thrown` : '', b.damage ?? ''].filter(Boolean).join('. ')],
    ['Knockback', [w.knockback || w.lift ? `${n(w.knockback)} along, ${n(w.lift)} up` : 'None of its own', b.knockback ?? ''].filter(Boolean).join('. ')],
    ['Cooldown', `${n(w.cooldown)} s, after a wind-up of ${n(w.windup)} s`],
    ['Mutations', mutations(w)],
    ['With the world', b.world],
    ['With other items', b.items],
    ['Counterplay', `${w.counterplay}${b.counter ? ` ${b.counter}` : ''}`],
    ['Animations', b.animations],
    ['Audio events', b.audio],
    ['Audio now', b.now],
    ['Left to do', left(id, b.left)],
  ],
)}`);
  }
  out.push(`# Things lying about that work like weapons

${table(['What', 'How it is used', 'What it does'], AROUND)}

Everything loose that can be knocked about, heaviest first (weight, then how much it takes to break): ${things
    .filter(([, t]) => !t.weapon && t.mass < 90)
    .sort((a, b) => b[1].mass - a[1].mass)
    .map(([k, t]) => `${k} ${n(t.mass)}/${Number.isFinite(t.hp) ? t.hp : 'never'}`)
    .join(', ')}.

# How things meet

He asked for "shared physical properties" and no pairs written by hand. This is where each property is, honestly:

${table(['Property', 'Where it is', 'State'], PROPERTIES)}

${table(['His examples', 'What happens', 'State'], COMBINATIONS)}

`);
  if (NEXT.length) out.push('# Approved, not started');
  for (const p of NEXT) out.push(`## ${p.name} (\`${p.id}\`)

*${p.line}*

${table(['', ''], [['Status', 'Approved, not started'], ['Rarity', p.rarity], ...p.rows])}`);
  const ideas = (list: typeof PROPOSED) => table(['Item', 'Rarity', 'What it would do', 'Already here', 'Work', 'Funny', 'Goes well with', 'What I said about it'], list.map((p) => [`**${p.name}**`, p.rarity, p.what, p.here, p.work, String(p.funny), p.withs, p.verdict]));
  out.push(`# Proposed

**Not approved, not started, and not mentioned in the new direction.** Each would have to answer the ten questions in WEAPON_ROSTER.md first. *Work* is how much there is to do next to what already exists: small is a day's checkpoint shared with others, medium is a checkpoint, large is more than one. *Funny* is out of five, and a guess, and was asked for when being funny was the point.

${ideas(PROPOSED.filter((p) => !CANCELLED.has(p.id)))}

# Cancelled

**The owner has called these off. No more time goes into them.** They are here so that nobody proposes them again as something new, and the ids stay kept.

${ideas(PROPOSED.filter((p) => CANCELLED.has(p.id)))}

There are ${ACTS.length} things in \`ACTS\` (\`round.ts\`) that a weapon can say it is doing. A new item adds its own there, and the sounds, the words and the replays follow.
`);
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n');
}

if (process.argv[1]?.endsWith('catalog.ts')) {
  if (process.argv[2] === 'check') {
    const same = readFileSync(CATALOG, 'utf8') === catalog();
    console.log(same ? 'ITEM_CATALOG.md is up to date' : 'ITEM_CATALOG.md is not up to date: npm run catalog');
    process.exit(same ? 0 : 1);
  }
  writeFileSync(CATALOG, catalog());
  console.log('wrote ITEM_CATALOG.md');
}
