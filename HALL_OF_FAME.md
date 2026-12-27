# The Hall of Fame

Fourteen items that feel like the most famous weapons in games, and are not copies of them.

## What he asked for

On 27 December 2026, in his words:

> For the next items I want to think of the most iconic weapons in gaming history, like halos gravity hammer Spartan laser and sticky grenades, call of duty's intervention chopper gunner and nuke, Minecraft bow and potion of invisibility, Gary's mods magnum and the gun that lets you grab items and fling them, Fortnite's golden scar and shield pots, pummel party's spring loaded punch and bee hive. Can we add weapons that all have very similar mechanics / feelings to those weapons.

And two hours later, about the first version, which had joke names (a judge's gavel, a sticky bun, a vacuum cleaner):

> Can we have the ones that are references to the other games that i just asked you to add avoid the funny topic and have a more similar vibe to their original design? They should be cool more so than funny. This will create more unique item experience

**So these fourteen are serious.** Everything else on the street is a joke with physics. These are not, and that is what makes finding one an event. Keep it that way:

- Names, descriptions and kill lines are straight. No puns.
- Dark steel, clean edges, and something bright inside. One colour of light each.
- No comic words over a hit (`serious()` in `weapons.ts`; the hit carries `w`), and no gag knock-outs (`deaths.ts`).
- Sounds are heavy. AUDIO_EVENTS.md says so to ChatGPT.

**And they are ours.** How something plays belongs to nobody. Names, logos, shapes and sounds belong to the studios that made them, and the repository is public. So each one is our own design with our own name, and none should be moved closer to the real thing's looks.

## Which is which

| Ours | Id | Tier | Feels like | What had to be right |
| --- | --- | --- | --- | --- |
| Thunder Maul | `maul` | Epic | The gravity hammer | A slam that clears the ground, turns projectiles back, and launches you if you are in the air |
| Sunlance | `lance` | Legendary | The Spartan laser | Hold, a line everybody can see, then through everything |
| Comet Charge | `comet` | Uncommon | The sticky grenade | It sticks to people, and they know |
| Longwatch Rifle | `sniper` | Epic | The Intervention | Scope, one clean shot, the bolt, a trail in the air. A glint gives you away |
| Nightjar Gunship | `gunship` | Legendary | The chopper gunner | You leave your body and shoot from the sky |
| Zero Hour | `zerohour` | Legendary | The nuke | Ten seconds, everybody knows whose, and then nobody else |
| Moonstring Bow | `bow` | Common | The Minecraft bow | How long you hold it is how hard it hits |
| Veil Potion | `veil` | Rare | The invisibility potion | What you wear and hold still shows |
| Midnight Magnum | `magnum` | Rare | The magnum | Six, and each one matters |
| Graviton Caster | `graviton` | Rare | The gravity gun | Pull, hold, launch. Catches what is thrown at you |
| Aurum Rifle | `aurum` | Legendary | The golden SCAR | The one everybody wants when it lands |
| Aegis Flask | `aegis` | Uncommon | Shield potions | A second bar that goes first, and standing still to get it |
| Piston Fist | `piston` | Common | The spring punch | Reach, and a wall sends you the other way |
| Hornet Nest | `hive` | Uncommon | The bee hive | They go for whoever is nearest |

Numbers, counters and what is left for each: [ITEM_CATALOG.md](ITEM_CATALOG.md).

## Where it is

| What | File |
| --- | --- |
| Rifles, the magnum, the beam, the bow, what sticks | `src/shared/sim/chaos/guns.ts` |
| The Graviton Caster | `src/shared/sim/chaos/grip.ts` |
| The maul, the swarm, the shield, the veil, the gunship, Zero Hour | `src/shared/sim/chaos/legends.ts` |
| Models | `scripts/models/fame.ts` |
| Tracers, lightning, the shield, the gunship in the sky | `src/client/render3d/fame.ts` |
| Crosshair and scope | `src/client/render3d/sights.ts` |
| Icons, and the simple view | `src/client/render/fame.ts` |
| The gunship's sights and the countdown | `src/client/ui/Fame.tsx` |
| Tests | `tests/unit/fame.test.ts` |
| Scenes to film | `scripts/film/fame.ts` (`npm run film -- staged:maul --you=0 --camera=behind`) |

## Balance

Fast ones lean on people and slow ones throw them: a rifle that stunned nine times a second would be a leash. Only the Sunlance and Zero Hour may take more than a third of anybody's health at once, because they say so first (`health.test.ts`).
Zero Hour never comes in the first 45 seconds, never twice, and stops if whoever started it is knocked out.
Between computer players there are about 15 knock-outs a round with these in, and there were about 13 without (`npm run usage`). What people do with them, nobody knows yet.
